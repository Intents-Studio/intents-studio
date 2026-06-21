# Router Route Selection — Multi-Candidate, Slippage, Dust Feasibility

**Date**: 2026-05-24
**File**: [`src/bot/CauldronRouter.ts`](../../cashtoken-relayer/src/bot/CauldronRouter.ts)
**Constants of interest**:
- `TX_FEE_PER_BYTE = 2n`
- `APPROX_SWAP_TX_FEE = 3000n`        (Cauldron pre-fill or post-fill tx)
- `DIRECT_FILL_TX_FEE = 2000n`        (the covenant fill tx itself)
- `MIN_DIRECT_TOKEN_BCH_DUST = 3500n` (a token UTXO must carry ≥ this many sats to be usable for a direct fill)

---

## What `quote()` returns

```ts
{
  profitable: boolean,
  routeType: 'DIRECT' | 'BCH_TO_TOKEN' | 'TOKEN_TO_BCH' | 'TOKEN_TO_TOKEN',
  netProfitSats: bigint,
  preFillTrade: TradeResult | null,    // cashlab trade for the BCH→Token swap
  postFillTrade: TradeResult | null,   // cashlab trade for the Token→BCH rebalance
  preFillTokenId: string | null,
  postFillTokenId: string | null,
  slippageBps: number,                 // 0 for DIRECT, otherwise marginal-vs-spot
  effectiveBps: number,                // profit / tradeValue × 10_000
  candidatesConsidered: number,        // how many routes were scored
  reason: string,                      // human-readable explanation incl. all candidates
}
```

If no route clears policy, `profitable: false` and `reason` describes WHY — including
the rejected candidate(s). That string lands in the bot-loop log and lets you debug
without re-running.

---

## The four intent shapes and how they route

| Intent | Sell side | Buy side | Routes considered | Notes |
|---|---|---|---|---|
| **BCH→BCH** | BCH | BCH | DIRECT only | Trivial; no quant needed. Always profitable. |
| **BCH→Token** | BCH | Token | DIRECT + CAULDRON pre-fill | The interesting case. Multi-candidate. |
| **Token→BCH** | Token | BCH | CAULDRON post-fill only | Pool required to convert received tokens back to BCH. |
| **Token→Token** | Token A | Token B | Two-hop (BCH→B pre-fill, A→BCH post-fill) | Worst slippage from either hop bounds acceptance. |

### BCH→Token in detail

Two candidates are scored:

**Candidate A — DIRECT (inventory fill)**
- Eligible if: `inventory ≥ price` AND there exists a single token UTXO with
  `tokens ≥ price` AND `sats ≥ MIN_DIRECT_TOKEN_BCH_DUST` (3500)
- Profit = `sellAmtBch − fairValue(price) − DIRECT_FILL_TX_FEE`
- Slippage = 0 (no pool touch)
- Why dust check? The covenant requires `tx.inputs.length == 2`, so the tx fee MUST
  come from the funding token UTXO's own BCH dust. UTXOs with only the libauth dust
  floor (~1000 sats) cannot cover ~2000-sat fees and would fail at broadcast.

**Candidate B — CAULDRON pre-fill swap**
- Eligible if: at least one Cauldron pool exists for the token
- Profit = `sellAmtBch − cauldronCost − DIRECT_FILL_TX_FEE`, where
  `cauldronCost = trade.summary.supply + trade.summary.trade_fee + APPROX_SWAP_TX_FEE`
- Slippage = `SpreadQuant.marginalPriceForTrade(pools, 'BCH', tokenId, price).slippageBps`

Both get `ProfitPolicy.evaluate()`. The function `pickBest()` then:

1. Filters accepted candidates
2. Sorts by `profitSats` descending
3. Returns the top accepted candidate
4. If none accepted: returns the *highest-profit* rejected candidate (so the
   `reason` string surfaces the most-informative failure, e.g. "slippage 580 bps > cap 500 bps"
   rather than the dumbest rejection)
5. Appends a one-line summary of ALL candidates: `[candidates: DIRECT[NO] +x | BCH_TO_TOKEN[OK] +y]`

This means even a "skip" decision tells you what else was considered, which is gold for
post-mortem debugging.

### Token→BCH and Token→Token

Both gate on Cauldron pool availability first (if no pools, they return `noRoute()` early —
chipnet has no Cauldron for non-EGGS/PUSD tokens). Then they construct the cashlab trade,
compute profit vs. the maker's BCH price, and evaluate.

Token→Token uses the **worse** of the two slippage values as its `slippageBps` — being
conservative on multi-hop routes.

---

## Execution path after a profitable quote

The bot loop (in [`src/index.ts`](../../cashtoken-relayer/src/index.ts)) does:

```
1. router.quote(solution, solverUtxos)                  → RouteQuote
2. if !quote.profitable → log [SKIP] + funding hint, continue
3. if Dutch auction:
     shouldFillNow(...) → maybe DEFER for next cycle
4. solution.predictedProfitSats = quote.netProfitSats   ← passed to executor
5. profitLedger.recordPredicted(...) + snapshot balanceBefore
6. if quote.preFillTrade:
     router.executePrefill(...) → broadcast swap, waitForUtxo
     re-check covenant still open (sniped?)
7. executor.execute(solution) → broadcast fill tx
8. if quote.postFillTrade:
     waitForUtxo(fill), re-fetch utxos, router.executeRebalance(...)
9. profitLedger.recordRealized(intentId, balanceAfter − balanceBefore)
10. broadcast WS event router:fill with all three txids + explorer URLs
```

### `executePrefill()` — what it does

- Reads all BCH UTXOs from the solver's wallet
- Wraps them as `SpendableCoin[]` for cashlab
- Constructs a `createTradeTx()` with two payout rules:
  - **FIXED** output: exact `demand` tokens to the relayer's P2PKH, with **5000 sats**
    of BCH dust (this is critical — see [`08-profit-address-segregation.md`](./08-profit-address-segregation.md)
    for why dust budget matters)
  - **CHANGE** output: everything else back to the relayer
- `verifyTradeTx(result)` runs cashlab's internal sanity checks
- `sendRawTransaction(txhex)` broadcasts; returns txid
- Bot loop then `waitForUtxo(txid, cashaddr || tokenaddr)` to confirm propagation
  before proceeding to the fill tx (covenant requires the funding UTXO to exist)

### `executeRebalance()` — symmetric, for Token→BCH

Inputs are token UTXOs only. Single CHANGE payout rule with
`add_change_to_txfee_when_bch_change_is_dust: true` so micro-amounts don't get stranded
on chain.

---

## The `dedupUtxos` helper in the bot loop

```ts
const solverUtxos = dedupUtxos([
  ...await provider.getUtxos(cashaddr),
  ...await provider.getUtxos(tokenaddr),
]);
```

Token UTXOs are reported by **both** the BCH-only cashaddr AND the token-aware tokenaddr.
Without dedup the same outpoint appears twice in `solverUtxos`; cashlab then constructs a
tx with the same `(txhash, index)` as two inputs and broadcast fails with:

```
Unable to verify transaction: the transaction attempts to spend the same outpoint in
multiple inputs.
```

`dedupUtxos` keys by `txid:vout` and keeps first-seen. Trivial fix; took an hour of
production-test debugging to discover.

---

## The token-UTXO reuse fix in the executor

[`DutchAuctionExecutor.ts`](../../cashtoken-relayer/src/bot/DutchAuctionExecutor.ts) used to
have **two** `tokenU` declarations:

1. One in the input-construction stage (picked the viable UTXO with enough dust)
2. One in the change-calculation stage (`buyTokenUtxos.find(...)` first match, ignoring viability)

The two could pick **different** UTXOs. The conservation check would then fail with:

```
Transaction violates token validation: the sum of fungible tokens in the transaction
outputs exceed that of the transaction inputs for a category. input amount: 500,
output amount: 1000
```

— because input UTXO was the 500-token pre-fill output but change math used the 1000-token
old UTXO's amount.

Fixed by hoisting `pickedTokenUtxo` to outer function scope and reusing it in change calc.
The executor now also runs a `viable` filter `(tokens ≥ price && sats ≥ MIN_DUST_SATS)`
and bails with a clear message if no viable UTXO exists (forcing the router to fall back to
Cauldron on the next cycle).

---

## Diagnosing route decisions in production

Every quote logs:

```
Route: BCH_TO_TOKEN | Profitable: true | profit=16623 (5358bps, slip 30bps) | BCH_TO_TOKEN: CAULDRON: cost=14377 sats (supply=14092+fee=42), slip=30bps  [candidates: DIRECT[NO] +-9223372036854775808s/-bps | BCH_TO_TOKEN[OK] +16623s/5358bps]
```

Read it left-to-right:
- `Route: BCH_TO_TOKEN` — winning route type
- `Profitable: true` — final policy verdict
- `profit=16623` — net profit in sats
- `(5358bps, slip 30bps)` — effective margin + Cauldron slippage
- After `|` — winning candidate's verbose breakdown (cost, supply, LP fee)
- `[candidates: ...]` — every candidate considered, with OK/NO and its profit/bps

If you see `[candidates: BCH_TO_TOKEN[NO] ...]` with a tight `slip` value, the slippage
cap fired. If you see DIRECT[NO] when you expect inventory, check `MIN_DIRECT_TOKEN_BCH_DUST`
against your token UTXOs' sats fields.

---

## Common pitfalls when extending

- **Don't change the order of route evaluation casually.** DIRECT is checked first
  because it requires no Cauldron round-trip (saves a tx + fee). Moving Cauldron first
  would always pick the swap path even when inventory exists.
- **Don't bypass `pickBest()` to return early.** The aggregate `[candidates: ...]` log
  line is the primary debugging tool — short-circuiting hides it.
- **Don't pre-fetch the pool list outside `quote()`.** Pool state moves on every block;
  the `30s` TTL inside `CauldronPoolCache` is the right cache horizon.
- **Don't hardcode TX_FEE_PER_BYTE inside SpreadQuant.** It's an *execution* concern,
  not a *quote* concern; passing it lets a future "high-fee burst" mode coexist with
  the same quant primitives.
