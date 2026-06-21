# Quant Modules — `SpreadQuant` + `ProfitPolicy`

**Date**: 2026-05-24
**Files**: [`src/bot/SpreadQuant.ts`](../../cashtoken-relayer/src/bot/SpreadQuant.ts) · [`src/bot/ProfitPolicy.ts`](../../cashtoken-relayer/src/bot/ProfitPolicy.ts)
**Tests**: [`test/quant_sanity.ts`](../../cashtoken-relayer/test/quant_sanity.ts) · [`test/policy_sanity.ts`](../../cashtoken-relayer/test/policy_sanity.ts)
**Depends on**: `@cashlab/cauldron` (`PoolV0` type only)

---

## Why these two modules exist

Before this sprint the router used a single hardcoded floor — `MIN_PROFIT_SATS = 10_000`
— to decide whether to fill. That breaks immediately in production:

- **Token-denominated trades have different sat-scales** — a 1k EGGS trade is worth ~18k
  sats; a 1k ParyonUSD trade is worth ~280k sats. A flat sats floor either accepts every
  EGGS trade or rejects every PUSD trade.
- **No slippage awareness** — the bot would happily route through a near-empty pool, pay
  10× spot, and still "make profit" on paper because the covenant overpays.
- **No way to express token-specific preferences** — stablecoins should trade on 10 bps;
  thin memecoins should require 100+ bps to cover the risk.

The fix splits the concern in two:

- **`SpreadQuant`** — pure math over `PoolV0[]`. No policy. Just "what does the pool say?"
- **`ProfitPolicy`** — pure decision. No math beyond ratios. Just "do we accept this quote?"

The router orchestrates both. Either can be swapped without touching the other.

---

## `SpreadQuant` API

All amounts are `bigint`. All prices are in a **fixed-point representation**:
`sats per 1 token unit × 1e8` (so 18.482 sats/token is `1_848_280_235`).

This avoids floating-point ever entering the routing path while preserving sub-sat
precision on small token amounts.

### `PRICE_SCALE: bigint`

Constant `100_000_000n` (= 1e8). Multiply a real-world rate by this to get FP, divide an
FP by this to recover the real rate (with bigint truncation).

### `spotPriceSatsPerToken(pools, tokenId): bigint`

Volume-weighted reserve ratio across **all pools** holding `tokenId`. Weight is each
pool's BCH reserve, so deep pools dominate the mid-price (a thin shitcoin pool can't
distort a stablecoin's spot).

```ts
spot = Σ (bch_reserve × bch_reserve / token_reserve) / Σ bch_reserve   × PRICE_SCALE
```

Returns `0n` if no pools exist for the token. Always non-negative.

### `fairValueSats(pools, tokenId, tokenUnits): bigint`

`tokenUnits × spotPriceSatsPerToken / PRICE_SCALE`. Used by the DIRECT-route candidate
to value the solver's own inventory at market — that valuation defines the spread the
DIRECT path is capturing vs. just sitting on the tokens.

### `marginalPriceForTrade(pools, supplyId, demandId, demand): MarginalQuote`

Quotes a single trade against the **deepest** matching pool (the router still uses
cashlab's `ExchangeLab` for multi-pool execution; this is just for slippage estimation
on the most representative pool).

Returns:

```ts
{
  effectivePriceSatsPerTokenFP: bigint,  // what the trade pays per unit, FP
  spotPriceSatsPerTokenFP: bigint,        // weighted spot, FP
  slippageBps: number,                    // (effective − spot)/spot × 10_000
  supplySats: bigint,                     // total sats spent (rounded up)
  insufficientLiquidity: boolean,         // true if R_token ≤ demand
}
```

Math (BCH→Token, with the 0.3 % LP fee from `FEE_NUM = 997n / FEE_DEN = 1000n`):

```
supply_in_sats = ceil( R_bch × demand × 1000 / ((R_token − demand) × 997) )
```

This is the standard CPMM inverse formula rearranged for the *input* given a target
output, with the fee applied to the input side. Token→BCH is symmetric.

### `computeSlippageBps(effectiveFP, spotFP): number`

Trivial: `Number((effective − spot) × 10_000 / spot)`. Returns 0 if spot is 0 or
effective ≤ spot.

---

## `ProfitPolicy` API

### `PolicyConfig`

```ts
{
  minAbsoluteSats: bigint;       // floor (covers fees + dust)
  minBps: number;                // margin floor as basis points
  maxSlippageBps: number;        // hard cap on Cauldron slippage
  perToken?: Record<tokenId, Partial<PolicyConfig>>;  // overrides
}
```

### `DEFAULT_POLICY`

```ts
minAbsoluteSats: 1500n   // covers ~3000 sats of round-trip fees
minBps:          30      // 0.30 %
maxSlippageBps:  500     // 5 %
```

Override any of these via env: `PROFIT_MIN_SATS`, `PROFIT_MIN_BPS`, `MAX_SLIPPAGE_BPS`.

### `loadPolicy(): PolicyConfig`

If `PROFIT_POLICY_FILE` env points at a JSON file, that file is merged onto `DEFAULT_POLICY`.
Example file format:

```json
{
  "minBps": 50,
  "perToken": {
    "00929d9c87328052fe88af118e5d7e29ec24a1771fa8e826bd7485ced761d17f": {
      "minBps": 10,
      "minAbsoluteSats": "500"
    }
  }
}
```

Bigints can be passed as JSON strings or numbers — `loadPolicy()` coerces them with
`BigInt(...)`.

### `evaluate(input, policy): EvalResult`

```ts
input  : { profitSats; tradeValueSats; slippageBps; tokenId? }
output : { acceptable: bool; reason: string; effectiveBps: number; appliedFloor: PolicyConfig }
```

Logic — must clear ALL three thresholds (with per-token override merged in first):

1. `profitSats >= floor.minAbsoluteSats` (or reject: "profit X < floor Y")
2. `effectiveBps >= floor.minBps`        (or reject: "margin X bps < floor Y bps")
3. `slippageBps <= floor.maxSlippageBps` (or reject: "slippage X bps > cap Y bps")

`effectiveBps = profitSats × 10_000 / tradeValueSats` (signed for negative profits).

---

## How the router consumes them

Inside [`CauldronRouter.quote()`](../../cashtoken-relayer/src/bot/CauldronRouter.ts):

```ts
// 1. Compute slippage from SpreadQuant for the Cauldron candidate
const marg = SpreadQuant.marginalPriceForTrade(relevantPools, 'BCH', tokenId, price);

// 2. Compute fair value from SpreadQuant for the DIRECT candidate
const fairValue = SpreadQuant.fairValueSats(relevantPools, tokenId, price);

// 3. For each candidate route, evaluate against ProfitPolicy
const r = Policy.evaluate({
  profitSats: profit,
  tradeValueSats: sellAmt,
  slippageBps: marg.slippageBps,
  tokenId,
}, this.policy);

// 4. Among ACCEPTED candidates, pick highest-profit; else surface best rejection
```

---

## Sanity verification

Run the live + synthetic test suite:

```bash
npm run test:policy     # 7 cases, pure
npm run test:quant      # hits chipnet pool indexer, slippage monotonicity asserts
```

Latest result snippets (from a real run):

```
EGGS spot:        18.48 sats/tok   (FP: 1_848_280_235)
trade=10:     supply=183 sats   slip=0 bps
trade=100:    supply=1828 sats  slip=0 bps
trade=1000:   supply=18331 sats slip=0 bps
trade=10000:  supply=189405    slip=247 bps
trade=100000: supply=2838809   slip=5359 bps   ← would be rejected by 500-bps cap

ParyonUSD spot:   2808 sats per 100 PUSD
trade=10:    slip=29 bps
trade=100:   slip=30 bps
trade=1000:  slip=39 bps
trade=10000: slip=134 bps
trade=100000: slip=1187 bps                    ← also rejected by 500-bps cap
```

Slippage growing monotonically with size is the asserted invariant — if you break the
CPMM formula derivation, this test fails immediately.

---

## When to extend

- **Add a new policy dimension** (e.g. max position size in a token) → edit `PolicyConfig`
  + `evaluate()` + the router's `pickBest()` site. Three places, all in pure modules.
- **Add a new quant primitive** (e.g. impermanent-loss estimate) → new pure function in
  `SpreadQuant.ts`, no router changes needed unless you wire it into a candidate.
- **Switch to a different price oracle** (e.g. an external feed instead of pool VWAP) →
  replace the `spotPriceSatsPerToken` implementation; signature stays the same.

---

## Anti-patterns to avoid

- ❌ Inline `BigInt(string)` math inside the router — leads to subtle precision bugs in
  ratios. Stick to `PRICE_SCALE` fixed-point.
- ❌ Floating-point conversion for "logging convenience" — fine in test output, NEVER on
  the decision path.
- ❌ Computing slippage against the wrong pool — always use the same pool set for
  marginal AND spot; otherwise the bps figure is meaningless.
- ❌ Caching `spot` for too long — pool state moves; recompute per-quote.
