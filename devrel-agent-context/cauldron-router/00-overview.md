# Cauldron Router — Devrel Context Index

**Last updated**: 2026-05-24
**Module owner**: `cashtoken-relayer/src/bot/`
**Status**: SHIPPED, live on chipnet, mainnet-ready

---

## What is this directory?

Everything a future engineer or agent needs to understand, extend, or debug the
production `CauldronRouter` and its surrounding quant/profit/scheduler stack inside
[`cashtoken-relayer`](../../cashtoken-relayer/).

The router lets the relayer **fill any liquid intent** even when its own wallet
doesn't hold the exact token the maker wants — it sources inventory from
Cauldron DEX, captures the bid-ask spread, and books the profit on chain.

---

## Reading order

| # | Doc | What it covers | Length |
|---|---|---|---|
| 01 | [research-notes](./01-research-notes.md) | Background: Cauldron DEX mechanics, `@cashlab` SDK surface, covenant constraints | ~180 lines |
| 02 | [implementation-plan](./02-implementation-plan.md) | Original implementation plan (now SHIPPED) | ~580 lines |
| 03 | [token-detail-page-plan](./03-token-detail-page-plan.md) | Separate UI concern — token detail page | ~580 lines |
| 04 | [quant-modules](./04-quant-modules.md) | `SpreadQuant` (spot/marginal/slippage) + `ProfitPolicy` (BPS thresholds) | new |
| 05 | [router-route-selection](./05-router-route-selection.md) | Multi-candidate evaluation, slippage guard, dust feasibility | new |
| 06 | [dutch-auction-scheduler](./06-dutch-auction-scheduler.md) | Patient defer logic, MTP workaround, staleness filter | new |
| 07 | [profit-ledger-and-metrics](./07-profit-ledger-and-metrics.md) | Predicted vs realized accounting, `/router/metrics` REST endpoint | new |
| 08 | [profit-address-segregation](./08-profit-address-segregation.md) | Splitting the captured spread into a separate output | new |
| 09 | [operational-runbook](./09-operational-runbook.md) | Env vars, deployment, monitoring, common errors, fixes | new |
| 10 | [e2e-spread-capture-test](./10-e2e-spread-capture-test.md) | The headline E2E test — design, self-fill economics, how to interpret pass/fail | new |

---

## Module map (where things live)

```
cashtoken-relayer/
├── src/
│   ├── config.ts                      ENV → typed config (PROFIT_MIN_*, RELAYER_PROFIT_ADDRESS, …)
│   ├── index.ts                       Fastify server + bot loop + /router/* endpoints
│   └── bot/
│       ├── CauldronPoolCache.ts       Riften Labs indexer client (mainnet + chipnet)
│       ├── CauldronRouter.ts          ★ multi-candidate routing + slippage + policy eval
│       ├── SpreadQuant.ts             ★ pure functions: spot, marginal, slippage, fair value
│       ├── ProfitPolicy.ts            ★ acceptance gate: floor sats + min bps + max slip + per-token override
│       ├── ProfitLedger.ts            ★ predicted vs realized accounting, /router/metrics source
│       ├── DutchAuctionScheduler.ts   ★ patient fill deferral + staleness filter
│       ├── DutchAuctionSolver.ts      determines current price (handles Dutch decay)
│       └── DutchAuctionExecutor.ts    constructs + broadcasts fill tx (with profit-address output)
└── test/
    ├── quant_sanity.ts                live pools → spot/marginal/slippage assertions
    ├── policy_sanity.ts               BPS / absolute / slippage / per-token edge cases
    ├── scheduler_sanity.ts            patient defer cases (clear edge, marginal, end-window)
    ├── e2e_cauldron_router.ts         pool cache + pause/resume API + chipnet direct fill
    ├── e2e_token_fills.ts             BCH→Token intent creation (legacy)
    └── e2e_spread_capture.ts          ★ headline test: real chipnet EGGS fill, value-delta proof
```

★ = built in the 2026-05-24 production sprint.

---

## At-a-glance: what changed in the 2026-05-24 sprint

1. **Quant layer** — pure SpreadQuant + ProfitPolicy modules; the router now expresses
   margin in basis points and rejects trades that exceed `MAX_SLIPPAGE_BPS`
2. **Multi-route selection** — for BCH→Token the router evaluates BOTH a DIRECT
   inventory fill and a CAULDRON pre-fill swap, scores each via policy, and picks the
   most profitable accepted candidate (or returns the most informative rejection)
3. **Dust feasibility check** — DIRECT route is skipped when no single token UTXO has
   ≥ `MIN_DIRECT_TOKEN_BCH_DUST` sats (covers the contract's 2-input fee constraint)
4. **Pre-fill dust budget** — `executePrefill()` now allocates 5,000 sats on token
   outputs so subsequent direct fills can pay their own fees
5. **Dutch auction patience** — `DutchAuctionScheduler.shouldFillNow()` defers fills
   whose projected profit at `now+30s` is strictly higher; ignores stale auctions
   (>1h past real-time end)
6. **UTXO dedup** — bot loop now dedupes by `txid:vout` before quoting, fixing a
   "same outpoint in multiple inputs" cashlab error
7. **Token UTXO reuse** — executor hoists the selected token UTXO so change-output
   math uses the SAME UTXO that was added as `input[1]` (fixing a conservation bug)
8. **Profit address segregation** — optional `RELAYER_PROFIT_ADDRESS` env routes
   the predicted-profit slice to a dedicated address for clean P&L accounting
9. **ProfitLedger + `/router/metrics`** — every fill snapshots wallet balance before
   and after; predicted vs realized + hit-rate + avg-slip exposed via REST
10. **`indexer.riften.net` + `indexer-chipnet.riften.net`** — switched from the
    unreachable `indexer.riftenlabs.com`; mainnet now serves 1,800+ pools, chipnet ~50

---

## Quick smoke test (no funds spent)

```bash
cd cashtoken-relayer
npm run test:policy      # pure unit-style
npm run test:scheduler   # pure unit-style
npm run test:quant       # hits chipnet pool indexer (read-only)
```

All three should pass green in <10s total.

For the live spread-capture test (spends ~3-5k sats per run), see
[`10-e2e-spread-capture-test.md`](./10-e2e-spread-capture-test.md).

---

## Glossary

| Term | Meaning |
|---|---|
| **DIRECT route** | Solver delivers tokens directly from its own wallet inventory |
| **CAULDRON pre-fill** | Solver buys the needed token from a Cauldron pool in a separate tx, THEN fills the intent |
| **TOKEN→BCH post-fill** | Solver fills the intent, receives tokens, sells them on Cauldron in a separate tx |
| **Spot price** | Volume-weighted reserve ratio across all pools for the token, fixed-point ×1e8 |
| **Marginal price** | Effective price including pool impact for a specific trade size |
| **Slippage bps** | `(marginal − spot) / spot × 10_000`, basis points above spot |
| **Predicted profit** | What the router's quote thinks the fill will net (in BCH sats) |
| **Realized profit** | What the wallet's balance actually changed by, measured pre/post fill |
| **MTP** | Median Time Past — Bitcoin's "current time" that lags real time by ~2 hours; covenant contracts use this for time math |
| **Self-fill** | Test mode where the relayer is both maker and solver |
