# BCH Intents Protocol — Quant Analytics System

## Overview

A standalone TypeScript service that aggregates all three relayers in real time,
computes profitability and capital metrics per intent, and uses the Claude API
to deliver structured financial analysis and reports.

---

## Relayer Sources

| Relayer | Port | Chain pair | Key endpoints |
|---------|------|-----------|---------------|
| cashtoken-relayer | 3005 | BCH ↔ CashTokens | `GET /intents`, `GET /health` |
| bsc-bch-server | 3007 | BSC ↔ BCH (ZK STARK) | `GET /solver`, `GET /orders` |
| sol-bch-zk-server | 3006 | Solana ↔ BCH (ZK FRI) | `GET /health`, `GET /solver` |

---

## Architecture

```
devrel-agent-context/quant/
├── src/
│   ├── aggregator/
│   │   ├── types.ts                  ← UnifiedIntent, CapitalSnapshot
│   │   ├── CashTokenAggregator.ts    ← polls :3005/intents + /health
│   │   ├── BscBchAggregator.ts       ← polls bsc-bch-server /solver + /orders
│   │   ├── SolBchAggregator.ts       ← polls sol-bch-zk-server /health + /solver
│   │   └── IntentAggregator.ts       ← merges all 3 into unified snapshot
│   ├── metrics/
│   │   ├── ProfitabilityEngine.ts    ← P&L per fill (spread - fees)
│   │   ├── CapitalTracker.ts         ← wallet balances across chains
│   │   └── LiquidityMonitor.ts       ← low-balance alerts
│   ├── ai/
│   │   └── ClaudeAnalyst.ts          ← Claude API financial analysis
│   ├── reports/
│   │   ├── ReportGenerator.ts        ← markdown + JSON report builder
│   │   └── Dashboard.ts              ← live terminal stats
│   ├── store/
│   │   └── QuantStore.ts             ← JSON persistence for fills, snapshots
│   └── index.ts                      ← scheduler + optional HTTP server
├── reports/                          ← generated output (gitignored)
├── .env.example
├── package.json
└── tsconfig.json
```

---

## Profitability Models

### cashtoken-relayer (BCH CashTokens)

Each fill is a 2-input, 3-output BCH transaction:

```
Solver pays:   currentPrice (sats or token units) → Maker
              + ~3000 sats tx fee
Solver gets:   sellAmount (token units or BCH)
```

**Dutch Auction P&L**
```
P&L = market_value(sellAmount) - currentPrice - txFee
Fill timing ratio = (now - startTime) / duration   [0=start, 1=end]
```

- Fill at ratio 0 → worst spread (price = startBuyAmount)
- Fill at ratio 1 → best spread (price = endBuyAmount = 50% of start)
- Optimal: fill as late as possible before another solver takes it

**Limit Order P&L**
```
P&L = market_value(sellAmount) - buyAmount - txFee
```
Always constant spread; fill any time before expiry.

### bsc-bch-server (BSC ↔ BCH ZK STARK)

```
BSC→BCH direction:
  Solver locks BCH on BCH side (buyAmount sats)
  Solver claims BNB/tokens on BSC (sellAmount, after ZK proof)
  P&L = USD(sellAmount) - USD(buyAmount) - BSC_gas_fee - BCH_tx_fee

BCH→BSC direction:
  Solver locks BNB/tokens on BSC (buyAmount)
  User reveals secret → solver claims BCH
  P&L = USD(buyAmount_claimed) - USD(locked) - fees
```

### sol-bch-zk-server (Solana ↔ BCH ZK FRI)

```
SOL→BCH direction:
  Solver pre-signs BCH tx → user funds SOL FRI escrow
  Solver claims SOL/USDC after proof verified
  P&L = USD(solAmount) - USD(bchAmount) - solana_tx_fee

BCH→SOL direction:
  User locks BCH in FRI covenant → solver fills SOL
  Solver claims BCH after Solana tx sig confirmed
  P&L = USD(bchReceived) - USD(solSent) - fees
```

---

## Capital Management

Track four capital pools and alert at configurable thresholds:

| Pool | Asset | Source | Alert threshold |
|------|-------|--------|----------------|
| BCH (cashtoken-relayer) | BCH sats | /health + UTXO scan | 500,000 sats |
| BCH (bsc-bch-server) | BCH sats | /solver.wallets.bch.balance | 500,000 sats |
| BCH (sol-bch-zk-server) | BCH sats | /health.networks.*.bch.balance | 500,000 sats |
| EVM (bsc-bch-server) | BNB/ETH | /solver.wallets.evm.balance | 0.05 BNB |
| Solana (sol-bch-zk-server) | SOL lamports | /health.networks.*.solana.balance | 0.1 SOL |

**Metrics:**
- `deployedCapital` — BCH locked in active intents (sum of sellAmounts)
- `availableCapital` — total balance − deployedCapital
- `utilizationRatio` — deployedCapital / totalCapital
- `capitalVelocity` — total volume filled / 24h

---

## Claude AI Analysis

`ClaudeAnalyst.ts` calls Claude `claude-sonnet-4-6` with a structured prompt:

**Input (JSON payload to Claude):**
```json
{
  "period": "last 24h",
  "fills": [
    { "relayer": "cashtoken", "pair": "TOKEN/BCH", "pnlSats": 4500, "fillRatio": 0.72, "type": "DUTCH_AUCTION" },
    ...
  ],
  "capital": {
    "bch_total": 25000000,
    "bch_deployed": 8000000,
    "utilizationRatio": 0.32,
    "solana_sol": 4.5
  },
  "pairStats": {
    "TOKEN/BCH": { "fills": 12, "totalPnlSats": 54000, "avgFillRatio": 0.68 }
  }
}
```

**Questions Claude answers:**
1. Which pairs have the highest P&L per fill? Are there patterns?
2. Are Dutch auctions being filled too early (leaving margin on the table)?
3. Is capital allocation optimal across chains given current flow?
4. Any concentration risk or liquidity concerns?
5. Recommended fill threshold adjustments.

**Output:** Structured markdown sections with numbered recommendations.

---

## Report Format

`reports/YYYY-MM-DD.md` generated daily at 00:00 UTC:

```markdown
# BCH Intents Quant Report — 2026-05-21

## Summary
- Total fills: 34 (cashtoken: 28, bsc-bch: 4, sol-bch: 2)
- Net P&L: +0.00183 BCH (+$1.10 USD)
- Capital utilization: 31.2%

## Capital Status
...

## Fill Performance
...

## AI Analysis (Claude)
...

## Alerts
...
```

---

## Scheduler

`index.ts` runs a polling loop every 30s:
1. Fetch snapshot from all 3 relayers
2. Diff against previous snapshot to detect new fills
3. Compute P&L for each new fill
4. Update capital tracker
5. Check liquidity thresholds → emit alerts
6. Every hour: persist snapshot to store
7. At midnight UTC: trigger full report + Claude analysis

Optional: `GET /quant/report` HTTP endpoint to pull latest report on demand.

---

## Implementation Phases

### Phase 1 — Aggregation (implement first)
- `aggregator/types.ts` — UnifiedIntent schema
- `aggregator/*Aggregator.ts` — 3 fetchers
- `aggregator/IntentAggregator.ts` — merge + diff
- `store/QuantStore.ts` — persistence

### Phase 2 — Metrics
- `metrics/ProfitabilityEngine.ts`
- `metrics/CapitalTracker.ts`
- `metrics/LiquidityMonitor.ts`

### Phase 3 — Reporting
- `reports/ReportGenerator.ts`
- `reports/Dashboard.ts`
- `index.ts` scheduler

### Phase 4 — AI Analysis
- `ai/ClaudeAnalyst.ts` — Claude API integration
- Wire into scheduled reports
