# Cauldron Router — Implementation Plan
**Date**: 2026-05-23 (drafted) — 2026-05-24 (shipped)
**Status**: **SHIPPED** — live and passing E2E on chipnet
**Target**: `cashtoken-relayer/src/bot/CauldronRouter.ts` (new module)

> **Post-implementation status** — All planned modules shipped plus a quant/policy/ledger/scheduler stack on top.
> See the companion docs in this directory for the production architecture:
>
> - [`04-quant-modules.md`](./04-quant-modules.md) — SpreadQuant + ProfitPolicy
> - [`05-router-route-selection.md`](./05-router-route-selection.md) — Multi-candidate routing + slippage
> - [`06-dutch-auction-scheduler.md`](./06-dutch-auction-scheduler.md) — Patient fill deferral
> - [`07-profit-ledger-and-metrics.md`](./07-profit-ledger-and-metrics.md) — Predicted vs realized
> - [`08-profit-address-segregation.md`](./08-profit-address-segregation.md) — Profit output split
> - [`09-operational-runbook.md`](./09-operational-runbook.md) — Env vars, deploy, monitoring
> - [`10-e2e-spread-capture-test.md`](./10-e2e-spread-capture-test.md) — Headline test walkthrough
>
> First real-money fill captured: pre-fill [`1edac93f`](https://chipnet.chaingraph.cash/tx/1edac93feb6464ea140993978d7bf27c5c71298b83051ccc0540f5cfda7511f8), fill [`5a409bcb`](https://chipnet.chaingraph.cash/tx/5a409bcbe4b9b4e395364462f65e09513610dad6ee082410b1ce9d66f662dd07), predicted +16,623 sats, server-ledger realized +36,378 sats.

---

## 1. Problem Statement

The current solver skips any intent where it doesn't hold the exact token inventory.
Example: user wants to swap BCH → MUSD, solver has BCH but not MUSD → intent skipped.

The Cauldron DEX holds deep liquidity pools for BCH↔CashToken pairs.
We can route the solver's BCH through Cauldron to acquire any required token JIT,
fill the intent, then rebalance back to BCH — capturing the Dutch Auction spread as profit.

---

## 2. System Overview (ASCII)

```
┌──────────────────────────────────────────────────────────────────────────┐
│                      INTENT SOLVER BOT LOOP                              │
│                                                                          │
│  ┌─────────┐    ┌─────────────┐    ┌───────────────┐    ┌────────────┐  │
│  │ Scanner │───▶│RelayerSolver│───▶│CauldronRouter │───▶│RelayerExec │  │
│  │(UTXOs)  │    │(price calc) │    │(route + check)│    │(fill tx)   │  │
│  └─────────┘    └─────────────┘    └───────────────┘    └────────────┘  │
│                        │                   │                   │         │
│                   AuctionSolution    RouteQuote +         TXID / null   │
│                   (price, params)    Go/No-Go             (broadcast)   │
│                                                                          │
│  ┌───────────────────────────────────────────────────────────────────┐  │
│  │                       CAULDRON LAYER                              │  │
│  │                                                                   │  │
│  │  IndexerClient ──▶ PoolV0[] ──▶ ExchangeLab ──▶ TradeTxResult    │  │
│  │  (Riften Labs)      (cache)     (@cashlab/cauldron)               │  │
│  └───────────────────────────────────────────────────────────────────┘  │
└──────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Intent Types & Routing Logic

### 3.1 Intent Type Matrix

```
┌──────────────┬──────────────┬──────────────────────────────────────────┐
│ Sell Token   │ Buy Token    │ Routing Strategy                         │
├──────────────┼──────────────┼──────────────────────────────────────────┤
│ BCH          │ TokenB       │ Pre-fill: BCH → TokenB (1 Cauldron tx)   │
│              │              │ Post-fill: none (solver receives BCH)    │
├──────────────┼──────────────┼──────────────────────────────────────────┤
│ TokenA       │ BCH          │ Pre-fill: none (solver already has BCH)  │
│              │              │ Post-fill: TokenA → BCH (1 Cauldron tx)  │
├──────────────┼──────────────┼──────────────────────────────────────────┤
│ TokenA       │ TokenB       │ Pre-fill: BCH → TokenB (1 Cauldron tx)   │
│              │              │ Post-fill: TokenA → BCH (1 Cauldron tx)  │
├──────────────┼──────────────┼──────────────────────────────────────────┤
│ BCH          │ BCH          │ Direct fill (no Cauldron needed)         │
└──────────────┴──────────────┴──────────────────────────────────────────┘

NOTE: Cauldron constraint — BCH must be ONE side of every trade.
      Token A → Token B is always 2 separate txs: A→BCH then BCH→B.
```

---

## 4. Detailed Flow Diagrams

### 4.1 BCH → TokenB Intent (most common case)

```
USER INTENT: Sell 0.5 BCH → Buy 50 MUSD

┌──────────────────────────────────────────────────────────────────────┐
│ STEP 1: Quote                                                        │
│                                                                      │
│  ExchangeLab.constructTradeBestRateForTargetDemand(                  │
│    'BCH', 'MUSD_CATEGORY', 50_000_000n units, pools, fee            │
│  )                                                                   │
│  → Quote: "Need 48,000,000 BCH sats to acquire 50 MUSD on Cauldron" │
│                                                                      │
│  Profitability check:                                                │
│    intent_fill_recv_BCH  = sellAmount (from covenant) = 50,000,000  │
│    cauldron_cost_BCH     = quote       =               48,000,000   │
│    cauldron_fee (0.3%)   =                                 144,000   │
│    net_profit_sats       = 50,000,000 - 48,000,000 - 144,000 sats  │
│                          = 1,856,000 sats ≈ 0.019 BCH ✓ PROFITABLE  │
└──────────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────────┐
│ STEP 2: Pre-fill — Cauldron Swap (separate tx)                       │
│                                                                      │
│  Inputs:  [Solver BCH UTXO]  [Cauldron Pool UTXO (BCH+MUSD)]       │
│  Outputs: [Solver MUSD UTXO] [Cauldron Pool UTXO (recreated)]       │
│           [Solver BCH change]                                        │
│                                                                      │
│  createTradeTx(poolTrades, solverUTXOs, payoutRules, null, feeRate) │
│  → broadcast → wait for confirmation                                 │
└──────────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────────┐
│ STEP 3: Fill Intent (existing executor path)                         │
│                                                                      │
│  Input 0: DutchAuctionSwap covenant UTXO (holds 0.5 BCH)            │
│  Input 1: Solver MUSD UTXO (acquired in Step 2)                     │
│                                                                      │
│  Output 0: Maker's address ← 50 MUSD (satisfy covenant)             │
│  Output 1: Solver's address ← 0.5 BCH (relayer profit)              │
│                                                                      │
│  contract.unlock.fill(relayerPk, sigTemplate)                       │
│  → broadcast                                                         │
└──────────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────────┐
│ STEP 4: Post-fill (none needed)                                      │
│  Solver received BCH directly → no rebalance required               │
└──────────────────────────────────────────────────────────────────────┘

Net result: +1,856,000 sats profit (≈ 0.019 BCH)
```

---

### 4.2 TokenA → BCH Intent

```
USER INTENT: Sell 50 MUSD → Buy 0.48 BCH

┌──────────────────────────────────────────────────────────────────────┐
│ STEP 1: Quote (post-fill rebalance check)                            │
│                                                                      │
│  ExchangeLab.constructTradeBestRateForTargetSupply(                  │
│    'MUSD_CATEGORY', 'BCH', sellAmount, pools, fee                   │
│  )                                                                   │
│  → Quote: "Selling 50 MUSD on Cauldron yields 48,500,000 sats"      │
│                                                                      │
│  Profitability check:                                                │
│    fill_cost_BCH      = currentPrice (to give maker) = 48,000,000   │
│    cauldron_sell_BCH  = rebalance receipt             = 48,500,000   │
│    cauldron_fee       =                                    145,500   │
│    net_profit_sats    = 48,500,000 - 48,000,000 - 145,500          │
│                       = 354,500 sats ✓ PROFITABLE                   │
└──────────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────────┐
│ STEP 2: Pre-fill (none)                                              │
│  Solver already has BCH to fund the fill                             │
└──────────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────────┐
│ STEP 3: Fill Intent                                                  │
│                                                                      │
│  Input 0: LimitOrderSwap covenant UTXO (holds 50 MUSD token)        │
│  Input 1: Solver BCH UTXO                                            │
│                                                                      │
│  Output 0: Maker's address ← 0.48 BCH                               │
│  Output 1: Solver's address ← 50 MUSD (the sell token)              │
└──────────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────────┐
│ STEP 4: Post-fill Rebalance — Cauldron Swap                         │
│                                                                      │
│  Input 0: Solver MUSD UTXO (received in Step 3)                     │
│  Input 1: Cauldron Pool UTXO (BCH+MUSD)                             │
│                                                                      │
│  Output 0: Solver BCH ← 48,500,000 sats                             │
│  Output 1: Cauldron Pool UTXO (recreated with updated reserves)     │
└──────────────────────────────────────────────────────────────────────┘

Net result: +354,500 sats profit
```

---

### 4.3 TokenA → TokenB Intent (two-hop routing)

```
USER INTENT: Sell 50 MUSD → Buy 100 FURU tokens

┌──────────────────────────────────────────────────────────────────────┐
│ STEP 1: Quote (two-hop path)                                         │
│                                                                      │
│  Hop 1 cost: BCH → FURU (acquire 100 FURU)                          │
│    ExchangeLab.constructTradeBestRateForTargetDemand(                │
│      'BCH', 'FURU_CATEGORY', 100n, pools                            │
│    )                                                                 │
│    → Cost: 25,000,000 sats BCH                                       │
│                                                                      │
│  Hop 2 receipt: MUSD → BCH (sell 50 MUSD)                           │
│    ExchangeLab.constructTradeBestRateForTargetSupply(                │
│      'MUSD_CATEGORY', 'BCH', 50n, pools                             │
│    )                                                                 │
│    → Receipt: 26,500,000 sats BCH                                    │
│                                                                      │
│  Net profit:                                                         │
│    cauldron_sell_BCH = 26,500,000                                    │
│    cauldron_buy_BCH  = 25,000,000                                    │
│    total_fees        = 79,500 + 75,000 = 154,500 sats               │
│    net_profit        = 26,500,000 - 25,000,000 - 154,500            │
│                      = 1,345,500 sats ✓ PROFITABLE                  │
└──────────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────────┐
│ STEP 2: Pre-fill — BCH → FURU (Cauldron tx 1)                       │
│                                                                      │
│  Inputs:  [Solver BCH UTXO]  [FURU/BCH Pool UTXO]                  │
│  Outputs: [Solver FURU UTXO (100 units)] [Pool UTXO (recreated)]    │
│           [Solver BCH change]                                        │
└──────────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────────┐
│ STEP 3: Fill Intent                                                  │
│                                                                      │
│  Input 0: DutchAuctionSwap covenant (holds 50 MUSD)                 │
│  Input 1: Solver FURU UTXO (100 units acquired in Step 2)           │
│                                                                      │
│  Output 0: Maker ← 100 FURU                                         │
│  Output 1: Solver ← 50 MUSD (captured from covenant)               │
└──────────────────────────────────────────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────────────────────────────┐
│ STEP 4: Post-fill Rebalance — MUSD → BCH (Cauldron tx 2)            │
│                                                                      │
│  Inputs:  [Solver MUSD UTXO (50 units)] [MUSD/BCH Pool UTXO]       │
│  Outputs: [Solver BCH ← 26,500,000 sats] [Pool UTXO (recreated)]   │
└──────────────────────────────────────────────────────────────────────┘

Net result: +1,345,500 sats profit
```

---

## 5. Module Architecture

### 5.1 New Files

```
cashtoken-relayer/
└── src/
    └── bot/
        ├── CauldronRouter.ts        ← NEW: core routing module
        ├── CauldronPoolCache.ts     ← NEW: indexer fetch + caching
        ├── DutchAuctionSolver.ts    ← MODIFY: add profitability gate
        ├── DutchAuctionExecutor.ts  ← MODIFY: call router pre/post fill
        └── types/
            └── cauldron.ts          ← NEW: shared types
```

### 5.2 CauldronRouter Public Interface

```typescript
export interface RouteQuote {
  profitable: boolean;
  netProfitSats: bigint;
  preFillTrade: TradeResult | null;    // null if solver has inventory
  postFillTrade: TradeResult | null;   // null if no rebalance needed
  preFillTokenId: string | null;       // what to acquire
  postFillTokenId: string | null;      // what to sell
}

export class CauldronRouter {
  constructor(
    private poolCache: CauldronPoolCache,
    private minProfitSats: bigint = 10_000n  // min spread to bother
  ) {}

  // Quote: is this intent profitable to route through Cauldron?
  async quote(solution: AuctionSolution, solverUTXOs: UTXO[]): Promise<RouteQuote>

  // Execute pre-fill swap (acquire buyToken)
  async executePrefill(quote: RouteQuote, solverUTXOs: UTXO[], provider): Promise<string>

  // Execute post-fill rebalance (sell received sellToken)
  async executeRebalance(quote: RouteQuote, solverUTXOs: UTXO[], provider): Promise<string>
}
```

### 5.3 CauldronPoolCache Public Interface

```typescript
export class CauldronPoolCache {
  private pools: PoolV0[] = [];
  private lastFetch: number = 0;
  private TTL_MS = 30_000;  // 30s cache (1 BCH block ≈ 10min, pool state stable)

  constructor(private indexerBaseUrl: string) {}

  async getPools(): Promise<PoolV0[]>  // returns cached or fresh

  getPoolsForPair(supplyId: string, demandId: string): PoolV0[]
}
```

---

## 6. Integration Point in Bot Loop

### Current bot loop (index.ts):
```typescript
// Current (simplified):
const solution = solver.solve(utxo);
if (solution) {
  const txid = await executor.execute(solution);
}
```

### Modified bot loop with router:
```typescript
const solution = solver.solve(utxo);
if (!solution || solution.isExpired) {
  if (solution?.isExpired) await executor.execute(solution);  // refund
  continue;
}

// Check if solver has inventory, or can route via Cauldron
const solverUTXOs = await provider.getUtxos(relayerAddr);
const quote = await router.quote(solution, solverUTXOs);

if (!quote.profitable) {
  log(`Skipping — not profitable after Cauldron fees`);
  continue;
}

// Pre-fill: acquire buyToken if needed
if (quote.preFillTrade) {
  const preTxid = await router.executePrefill(quote, solverUTXOs, provider);
  await waitForConfirmation(preTxid);  // wait 1 BCH block
}

// Fill the intent
const fillTxid = await executor.execute(solution);

// Post-fill: rebalance received sellToken back to BCH
if (quote.postFillTrade && fillTxid) {
  const freshUTXOs = await provider.getUtxos(relayerAddr);
  await router.executeRebalance(quote, freshUTXOs, provider);
}
```

---

## 7. Profitability Gate (detailed)

### Minimum profit threshold
```typescript
const MIN_PROFIT_SATS = 10_000n;   // ~$0.003 at $30/BCH — covers gas + risk

function isIntentProfitable(
  intentSpread: bigint,      // solver's gain from fill (in BCH sats)
  cauldronCostBCH: bigint,   // BCH spent on pre-fill Cauldron swap
  cauldronReceiptBCH: bigint,// BCH received from post-fill Cauldron swap
  preFillFee: bigint,        // Cauldron 0.3% fee on pre-fill
  postFillFee: bigint,       // Cauldron 0.3% fee on post-fill  
  txFees: bigint             // miner fees for extra Cauldron txs (~3000 sats each)
): boolean {
  const netProfit = intentSpread
    + cauldronReceiptBCH
    - cauldronCostBCH
    - preFillFee
    - postFillFee
    - txFees;
  return netProfit >= MIN_PROFIT_SATS;
}
```

### Dutch Auction spread calculation
```typescript
// The spread is: how much the covenant pays the solver vs market rate
// If the auction price has decayed BELOW Cauldron market rate → no profit
// If auction price is ABOVE market rate → positive spread available

const auctionPrice = solution.currentPrice;        // what maker is paying
const cauldronPrice = quote.preFillTrade?.rate;    // current market via Cauldron
const spread = auctionPrice - cauldronPrice;       // solver's raw profit
```

---

## 8. Transaction Sequencing & Confirmation

### Why we must wait for pre-fill confirmation

The fill covenant requires the relayer's input 1 to be a UTXO that EXISTS on-chain.
The Cauldron swap output cannot be used as input until it has ≥1 confirmation.

```
┌────────────────────────────────────────────────────────────┐
│                  TIMING DIAGRAM                            │
│                                                            │
│  t=0    BCH block N                                        │
│         ├── Cauldron pre-fill tx broadcast                 │
│                                                            │
│  t+10m  BCH block N+1 ✓ (Cauldron tx confirmed)           │
│         ├── Executor reads new UTXO (Solver has TokenB)   │
│         ├── Fill tx broadcast                              │
│                                                            │
│  t+20m  BCH block N+2 ✓ (Fill tx confirmed)               │
│         ├── Solver now holds sellToken                     │
│         ├── Rebalance tx broadcast (TokenA → BCH)         │
│                                                            │
│  t+30m  BCH block N+3 ✓ (Rebalance confirmed)             │
│         └── Solver BCH balance restored                    │
└────────────────────────────────────────────────────────────┘

Total cycle: ~30 minutes for 2-hop Token→Token intent
Total cycle: ~20 minutes for BCH→Token or Token→BCH intent
```

### Race condition protection
During the 10-min wait for confirmation, the intent may be filled by another solver.
The router must check if the covenant UTXO still exists before broadcasting the fill tx.

```typescript
// After pre-fill confirmed, re-verify intent is still open:
const covenantUtxos = await provider.getUtxos(solution.utxo.address);
if (covenantUtxos.length === 0) {
  log(`Intent ${solution.utxo.address} already filled by another solver`);
  // The pre-fill Cauldron swap is now an unplanned inventory acquisition
  // Solver holds the token — will be used for the next matching intent
  return;
}
```

---

## 9. Inventory Management Strategy

### Solver BCH float requirement
The router requires the solver to maintain a BCH float for pre-fill swaps.
Recommended minimum:

```
BCH float = max_expected_intent_size × (1 + cauldron_slippage)
           = 1 BCH × 1.05 = 1.05 BCH minimum
```

### Token inventory caching (optimization)
If the solver frequently fills MUSD intents, it should maintain a MUSD buffer.
The router should track token fill frequency and suggest pre-positioning.

```typescript
// Future optimization: inventory pre-positioning
// After 5+ BCH→MUSD fills in 24h, pre-buy MUSD worth 0.5 BCH
// This eliminates the 10-min pre-fill confirmation wait
```

---

## 10. Implementation Phases

### Phase 1: Pool Discovery + Quoting (no execution)
- Implement `CauldronPoolCache` (fetch + cache `PoolV0[]`)
- Implement `CauldronRouter.quote()` (read-only, just calculate profitability)
- Wire into solver loop: log opportunities but don't act

**Deliverable**: Bot logs "Would route BCH→MUSD for +15,000 sats profit" on each block

---

### Phase 2: Direct Inventory Fills (Token→BCH and BCH→Token)
- Implement `router.executePrefill()` for BCH→Token case
- Implement `router.executeRebalance()` for Token→BCH case
- Implement confirmation wait loop
- Implement covenant re-verification after wait

**Deliverable**: Solver auto-acquires tokens and fills BCH↔Token intents via Cauldron

---

### Phase 3: Two-Hop Token→Token Routing
- Chain `executePrefill` + fill + `executeRebalance` for TokenA→TokenB intents
- Handle failed fills (Cauldron swap succeeded but intent was taken) — hold inventory

**Deliverable**: Solver fills ALL liquid intent types regardless of starting inventory

---

### Phase 4: Multi-Pool Aggregation + Slippage Control
- Use multi-pool `PoolV0[]` in `constructTradeBestRateForTargetDemand`
- Split large fills across multiple pools to minimize slippage
- Add max slippage guard: abort if effective rate is >2% worse than quote

**Deliverable**: Optimal routing across all Cauldron pools, slippage-protected

---

## 11. Key Dependencies

```json
{
  "dependencies": {
    "@cashlab/common": "latest",
    "@cashlab/cauldron": "latest"
  }
}
```

**Indexer endpoint**: Riften Labs Indexer (confirm URL from their dev docs or community)  
Likely: `https://indexer.riftenlabs.com/cauldron/` or `https://api.cauldron.quest/pools/`

---

## 12. Open Questions

| # | Question | Priority |
|---|----------|----------|
| 1 | What is the exact Riften Labs Indexer API base URL and `/cauldron/` endpoint format? | HIGH |
| 2 | Does `createTradeTx` return a raw hex tx or a signed tx object? How to broadcast via Electrum? | HIGH |
| 3 | What `SpendableCoin` format does `@cashlab/cauldron` expect for solver UTXOs? | HIGH |
| 4 | What is `PayoutRule` format for directing Cauldron swap proceeds? | HIGH |
| 5 | Can Cauldron swaps be chained with unconfirmed UTXOs (0-conf)? | MEDIUM |
| 6 | What is the typical BCH block time and confirmation requirement for Electrum? | MEDIUM |
| 7 | Should we implement pre-positioning for frequently filled token pairs? | LOW |

---

## 13. Risk Analysis

```
┌─────────────────────────────────────────────────────────────────────┐
│                        RISK MATRIX                                  │
│                                                                     │
│  RISK                          LIKELIHOOD   IMPACT   MITIGATION    │
│  ─────────────────────────────────────────────────────────────────  │
│  Intent filled during wait     HIGH         MEDIUM   Re-verify     │
│  (another solver beats us)                           before fill   │
│                                                                     │
│  Cauldron pool price moves     MEDIUM       MEDIUM   Re-quote      │
│  between quote and execution                         at execution  │
│                                                                     │
│  Pool has insufficient         LOW          HIGH     Check pool    │
│  liquidity for fill size                             depth first   │
│                                                                     │
│  Pre-fill succeeds but fill    LOW          MEDIUM   Hold tokens   │
│  tx fails (network error)                            for next fill │
│                                                                     │
│  Indexer API downtime          LOW          HIGH     Fallback to   │
│                                                      direct fills  │
│                                                      only          │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 14. Success Metrics

| Metric | Target |
|--------|--------|
| Fill rate (% of profitable intents filled) | > 80% (up from ~30%) |
| Average net profit per fill (via routing) | > 5,000 sats |
| Pre-fill confirmation wait | < 12 minutes (1 BCH block) |
| Rebalance execution rate | 100% (never leave orphan tokens) |
| Cauldron pool API uptime dependency | Fallback to inventory-only mode |
