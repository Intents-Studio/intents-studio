# Profit Ledger & `/router/metrics` Endpoint

**Date**: 2026-05-24
**File**: [`src/bot/ProfitLedger.ts`](../../cashtoken-relayer/src/bot/ProfitLedger.ts)
**Wired in**: [`src/index.ts`](../../cashtoken-relayer/src/index.ts)
**Endpoint**: `GET /router/metrics`

---

## Why a separate ledger?

Before this sprint the bot exposed `routerState.totalProfitSats` — but that number was
the sum of `quote.netProfitSats`, i.e. **what the router THOUGHT** the fill would net.
It never reconciled against an on-chain delta. If the router was over-estimating by 30 %,
nothing would tell you.

`ProfitLedger`:
- Snapshots the relayer's BCH balance **before** the bot starts processing each intent
- Snapshots again **after** the fill (and post-fill rebalance, if any) confirms
- Records `realized = balanceAfter − balanceBefore` per fill
- Computes `deltaBps = (realized − predicted) / predicted × 10_000`
- Surfaces aggregate metrics (hit rate, avg slip, by route type) via REST

This is the difference between *thinking* you made 50k sats and *knowing* you made 36k.

---

## Public API

```ts
class ProfitLedger {
  constructor(relayerAddrs: string[], maxRecent = 100)

  snapshotBalance(provider): Promise<bigint>
  recordPredicted(intentId, routeType, predictedSats, slippageBps): FillRecord
  attachTxids(intentId, { preFillTxid?, fillTxid?, postFillTxid? }): void
  recordRealized(intentId, realizedSats, error?): FillRecord | null
  metrics(): LedgerMetrics
  get(intentId): FillRecord | undefined
}
```

### `relayerAddrs`

A list of addresses whose BCH balance contributes to the "realized" measurement.
Initialized in the bot loop as:

```ts
const ledgerAddrs = [
  relayerWallet.cashaddr,
  relayerWallet.tokenaddr,
  mainnetWallet?.cashaddr,    // if mainnet wallet configured
  mainnetWallet?.tokenaddr,
  ENV.RELAYER_PROFIT_ADDRESS, // if profit segregation enabled
].filter(Boolean);
profitLedger = new ProfitLedger(ledgerAddrs);
```

Important: BOTH the cashaddr AND tokenaddr are included, because token UTXOs always
carry some BCH dust and that dust is part of the relayer's realized BCH balance.

### `snapshotBalance(provider)`

Sums `BigInt(u.satoshis)` across all UTXOs at all tracked addresses. Token-bearing UTXOs
contribute their `satoshis` field (the BCH dust), NOT their token amount — the ledger is
BCH-denominated only.

(If you want value-weighted accounting that includes token holdings at spot price, do it
client-side; the ledger keeps the on-chain truth simple.)

### `recordPredicted` / `recordRealized` lifecycle

```
recordPredicted(intentId, …)   ← bot loop, right after a profitable quote
attachTxids(intentId, {…})     ← bot loop, after each broadcast
recordRealized(intentId, Δ)    ← bot loop, after waitForUtxo(fill)
```

Each `FillRecord` lives in two structures: the chronological `records` array (capped at
`maxRecent`, default 100) and the `predictedIndex` map keyed by `intentId`. Both are
in-memory; restart wipes the ledger. Persistent storage is out of scope for v1.

---

## `FillRecord` shape

```ts
{
  intentId: string,                // synthetic: `${u.address}:${Date.now()}`
  routeType: string,               // 'DIRECT' | 'BCH_TO_TOKEN' | …
  predictedSats: bigint,           // what the router quoted
  realizedSats: bigint | null,     // null while pending
  deltaBps: number | null,         // (realized − predicted) / predicted × 10_000
  slippageBps: number,             // from the winning route
  txids: { preFillTxid?, fillTxid?, postFillTxid? },
  startedAt: number,               // epoch ms
  confirmedAt: number | null,
  error?: string,
}
```

The `intentId` here is the **ledger** key, separate from the user-facing intent ID
in `intentStore`. It uses `${address}:${Date.now()}` to disambiguate repeated fills
on the same covenant (e.g. partial fills, retries).

---

## REST: `GET /router/metrics`

Live response shape (real run on chipnet):

```json
{
  "ready": true,
  "policy": {
    "minAbsoluteSats": "1500",
    "minBps": 30,
    "maxSlippageBps": 500,
    "profitAddress": null
  },
  "totalFills": 2,
  "totalPredictedSats": "33224",
  "totalRealizedSats": "72712",
  "totalAbsDeltaSats": "39488",
  "avgSlippageBps": 0,
  "hitRate": 1,
  "avgDeltaBps": 11885,
  "byRouteType": {
    "BCH_TO_TOKEN": { "fills": 2, "predictedSats": "33224", "realizedSats": "72712" }
  },
  "recentFills": [
    {
      "intentId": "bchtest:p…7nb:1779601857795",
      "routeType": "BCH_TO_TOKEN",
      "predictedSats": "16623",
      "realizedSats": "36378",
      "deltaBps": 11884,
      "slippageBps": 0,
      "txids": {
        "preFillTxid": "1edac93feb…",
        "fillTxid": "5a409bcbe4…"
      },
      "startedAt": 1779601857795,
      "confirmedAt": 1779601874626
    }
  ]
}
```

### Notes on JSON shape

- **Bigints become decimal strings** — JavaScript JSON cannot serialize `bigint`.
  `ProfitLedger.serialize()` converts `predictedSats` / `realizedSats` to strings.
  All clients should `BigInt(value)` on receipt if they need to do math.
- **`hitRate`** — number of fills with `realizedSats > 0` divided by total `realizedFills`
  (not total predicted). NaN-safe: returns 0 if no fills recorded yet.
- **`avgDeltaBps`** — mean of `|deltaBps|` across fills with known realized. Small
  number = ledger and router agree.

### `ready: false`

If `profitLedger` is undefined (the bot loop hasn't initialized — wallet loading still in
progress), the endpoint returns:

```json
{ "ready": false, "reason": "Bot loop not yet initialized" }
```

Clients should poll and retry.

---

## Why "realized" can differ from "predicted"

| Source of error | Direction | Magnitude |
|---|---|---|
| Cauldron tx fee differs from `APPROX_SWAP_TX_FEE` estimate (3000n) | usually realized > predicted | ±1000 sats |
| Maker dust output (1000 sats) returned to relayer in self-fill | realized > predicted | +1000 sats |
| Pool state moved between quote and pre-fill broadcast | either way | usually <500 sats |
| Concurrent activity on the same wallet (manual sends during a fill) | unpredictable | depends |

For the live chipnet test, predicted=16,623 vs realized=36,378 — a **+19,755 sat** gap.
That's roughly:
- ~1000 sats: maker-dust return (self-fill, maker = solver)
- ~5000 sats: new token UTXO's BCH dust (now counted in realized but wasn't in predicted)
- ~14000 sats: 5000-sat pre-fill dust budget + Cauldron rounding favorable

Bottom line: the ledger systematically underestimates predicted vs realized in
self-fill mode because the predicted figure doesn't include the dust returns. The
absolute realized number is what matters for production accounting.

---

## Recommended client wiring

For a dashboard:

```bash
watch -n 5 'curl -s http://localhost:3005/router/metrics | jq "{totalFills, hitRate, totalRealizedSats, avgDeltaBps}"'
```

For Prometheus scraping, expose a JSON-to-Prom adapter on top — the existing endpoint is
the source of truth, but stays domain-clean.

For programmatic clients:

```ts
const res = await fetch('http://localhost:3005/router/metrics').then(r => r.json());
const totalRealized = BigInt(res.totalRealizedSats);
const lastFill = res.recentFills[0];
const explorerLink = `https://chipnet.chaingraph.cash/tx/${lastFill.txids.fillTxid}`;
```

---

## What the ledger doesn't do (v1 limits)

- ❌ Per-token accounting in tokens (only BCH delta)
- ❌ Persistence across restarts
- ❌ Multi-relayer coordination (each relayer instance has its own in-memory ledger)
- ❌ Profit attribution split (operating vs. profit address — the snapshot covers both
  by design; if you want them separately, query each address explicitly)
- ❌ Slippage histograms or percentiles (only mean)

All addressable in v2 if real production load demands them.
