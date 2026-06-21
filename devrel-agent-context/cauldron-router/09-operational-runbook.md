# Operational Runbook — CauldronRouter in Production

**Date**: 2026-05-24
**Audience**: Anyone running the relayer on chipnet or mainnet

---

## TL;DR — start the relayer

```bash
cd cashtoken-relayer

# Minimum (chipnet, dev)
PORT=3050 \
SLEEP_MS=4000 \
RELAYER_PRIVATE_KEY_WIF=cT… \
npm start

# Production (mainnet, with profit segregation + tighter policy)
NETWORK=mainnet \
PORT=3005 \
SLEEP_MS=10000 \
MAINNET_PRIVATE_KEY_WIF=L… \
RELAYER_PROFIT_ADDRESS=bitcoincash:q… \
PROFIT_MIN_SATS=5000 \
PROFIT_MIN_BPS=50 \
MAX_SLIPPAGE_BPS=200 \
npm start
```

Healthcheck:

```bash
curl -s http://localhost:3050/health
# {"status":"ok","network":"chipnet","watching":45,"activeIntents":65,"routerPaused":false,"cauldronPools":1819}
```

Metrics:

```bash
curl -s http://localhost:3050/router/metrics | jq
```

Pause/resume routing (router pauses; scanner keeps logging opportunities):

```bash
curl -X POST http://localhost:3050/router/pause
curl -X POST http://localhost:3050/router/resume
curl -X POST http://localhost:3050/router/refresh-pools
```

---

## Environment variables (full list)

| Var | Default | What it does | When to change |
|---|---|---|---|
| `NETWORK` | `chipnet` | Selects default network for new intents | Set to `mainnet` for live operation |
| `PORT` | `3005` | Fastify HTTP port | Conflict resolution |
| `SLEEP_MS` | `10000` | Bot loop sleep between full scans | Lower for tests (4000); raise for low-volume mainnet |
| `RELAYER_PRIVATE_KEY_WIF` | unset | Chipnet wallet WIF | Always set; or use WALLET_PATH |
| `MAINNET_PRIVATE_KEY_WIF` | unset | Mainnet wallet WIF | Required for mainnet fills |
| `WALLET_PATH` | `../contracts-bch-swap/wallet.json` | Fallback wallet JSON | If not using env WIF |
| `WATCH_ADDRESSES` | unset | Comma-list of additional addresses to scan | Manual seeding |
| `CAULDRON_INDEXER_URL` | `https://indexer.riften.net` (mainnet default) | Override pool source | Test forks |
| `CAULDRON_CHIPNET_INDEXER_URL` | `https://indexer-chipnet.riften.net` | Override chipnet pool source | Test forks |
| `PROFIT_MIN_SATS` | `1500` | Absolute profit floor | Tighten on mainnet (e.g. 5000) |
| `PROFIT_MIN_BPS` | `30` | Margin floor in basis points (0.30%) | Tighten on mainnet (50–100) |
| `MAX_SLIPPAGE_BPS` | `500` | Reject quotes whose Cauldron slippage exceeds this | Tighten on liquid pairs (100–200) |
| `PROFIT_POLICY_FILE` | unset | JSON file with per-token overrides | Use for asset-specific tuning |
| `RELAYER_PROFIT_ADDRESS` | unset | Address that receives the predicted-profit slice on each fill | Always set in production |
| `CAULDRON_MIN_PROFIT_SATS` | `10000` (legacy) | Old single-floor constant — **superseded by PROFIT_MIN_*** | Ignore on new deploys |

---

## Profile presets

### Chipnet dev
```
PROFIT_MIN_SATS=1500
PROFIT_MIN_BPS=30
MAX_SLIPPAGE_BPS=500
SLEEP_MS=4000
```
Wide policy; fast loop; tolerates slippage. Good for finding/fixing bugs.

### Mainnet conservative
```
PROFIT_MIN_SATS=5000
PROFIT_MIN_BPS=50
MAX_SLIPPAGE_BPS=200
SLEEP_MS=10000
```
Only fills with ≥0.5% edge and ≤2% slippage. Few fills, high quality.

### Mainnet aggressive
```
PROFIT_MIN_SATS=2000
PROFIT_MIN_BPS=15
MAX_SLIPPAGE_BPS=400
SLEEP_MS=6000
```
Catches thinner spreads; faster cadence. More volume, more variance, more risk.

---

## Bot loop log decoding

A profitable fill looks like:

```
✅ Match found at bchtest:p0…
   Type: DUTCH_AUCTION
   Price: 500 sats/units
   UTXO token: BCH
   Route: BCH_TO_TOKEN | Profitable: true | profit=16623 (5358bps, slip 30bps) | BCH_TO_TOKEN: CAULDRON: cost=14377 sats (supply=14092+fee=42), slip=30bps  [candidates: DIRECT[NO] +-… | BCH_TO_TOKEN[OK] +16623s/5358bps]
   [SCHED] auction near deadline (-95s MTP slack)
[CauldronRouter] Pre-fill swap: 1edac93f…
   Pre-fill tx: 1edac93f…
   Explorer:    https://chipnet.chaingraph.cash/tx/1edac93f…
Executing Swap for bchtest:p0…
   Relayer Address:       bchtest:qq…
   Relayer Token Address: bchtest:zq…
   …
✅ Swap Executed! TXID: 5a409bcb…
   Fill tx:  5a409bcb…
   Explorer: https://chipnet.chaingraph.cash/tx/5a409bcb…
   [LEDGER] predicted=16623 realized=36378 delta=11884bps
```

A deferred Dutch auction:

```
   Route: BCH_TO_TOKEN | Profitable: true | profit=1700 (200bps, slip 30bps) | …
   [DEFER] defer 30s: projected +800 sats more (curr=1700, proj=2500)
```

A skipped intent (no inventory + no pool):

```
   Route: DIRECT | Profitable: false | profit=0 (0bps, slip 0bps) | No 00929d9c… token inventory (0/1000 units) and no Cauldron pools — fund relayer token address with this token to enable direct fills
   [SKIP] No 00929d9c… token inventory (0/1000 units) and no Cauldron pools — …
   [INFO] To enable direct fills for token 00929d9c87…:
          Send the token to relayer token address: bchtest:zq…
```

A stale-auction skip:

```
   Route: BCH_TO_TOKEN | Profitable: true | …
   [DEFER] auction stale (real time: 55220s past end)
```

---

## Failure modes & fixes

### `EADDRINUSE: address already in use 0.0.0.0:3050`

Old server still bound. Kill the holder:

```bash
netstat -ano | grep ":3050.*LISTENING" | awk '{print $5}' | head -1 | xargs -I {} taskkill //F //PID {}
```

(or on Linux: `lsof -i :3050 | awk 'NR>1 {print $2}' | xargs kill -9`)

### `Cannot resolve host: indexer.riftenlabs.com`

You're on the old hostname. The shipped code defaults to `indexer.riften.net` /
`indexer-chipnet.riften.net`. If you've set `CAULDRON_INDEXER_URL` to the dead one,
unset it.

### `Unable to verify transaction: ... spend the same outpoint in multiple inputs`

`dedupUtxos()` is missing somewhere. Confirm `solverUtxos` in `index.ts` runs through
`dedupUtxos([...cashaddr, ...tokenaddr])` before being passed to `router.quote()`.

### `Transaction violates token validation: ... input amount: 500, output amount: 1000`

The executor's change calculation picked a different token UTXO than its input stage.
Confirm `pickedTokenUtxo` is hoisted to outer function scope and reused in both
input AND change sections of `execute()`.

### `Not enough sats for fee: have 31259, need 31602 + fee. Token UTXO needs more BCH.`

The chosen token UTXO has insufficient BCH dust to cover the tx fee. Two possible
fixes:

1. Increase `MIN_DIRECT_TOKEN_BCH_DUST` in `CauldronRouter.ts` (then router rejects
   DIRECT route, forces Cauldron)
2. Bump the pre-fill dust allocation in `CauldronRouter.executePrefill()` from `5000n`
   to a higher value, so freshly-minted token UTXOs carry more dust

The router-level fix is preferred — it solves both old and new UTXOs.

### `{"statusCode":500,"error":"Internal Server Error","message":"Do not know how to serialize a BigInt"}`

`/router/metrics` returned a bigint. Ensure `ProfitLedger.serialize()` is called on
each record in `metrics().recentFills` and the top-level sums are `.toString()`'d.

### Bot keeps trying the same old auctions and never reaches new ones

Stale-auction filter not working. Check `MAX_STALE_PAST_END_SEC` in
`DutchAuctionScheduler.ts` (default 3600n). The filter uses **real time**, not MTP —
if you converted to MTP, fresh auctions get wrongly skipped (MTP shift of 7200s).

### Relayer balance drains rapidly with no fills marked

Pre-fill broadcasts succeeded but fill broadcasts failed silently. Check
`executor_debug.log` for cashscript validation errors. The most common is the
token-conservation issue (see above).

---

## Monitoring checklist

For a production deployment:

- ✅ Alert if `cauldronPools` from `/health` drops to 0 (indexer down)
- ✅ Alert if `hitRate` from `/router/metrics` drops below 0.8
- ✅ Alert if `avgDeltaBps` exceeds 5000 (predicted vs realized drift)
- ✅ Watch relayer BCH balance — if it falls below 10× sellAmount typical, refill
- ✅ Watch profit address balance — if monotonic up, the bot is healthy
- ✅ Log retention: `relayer_out.log` rotation (Fastify doesn't rotate by default)

---

## Deploy checklist

Before going live on mainnet:

1. [ ] `NETWORK=mainnet` set
2. [ ] `MAINNET_PRIVATE_KEY_WIF` set, key sourced from secure store (NOT in shell history)
3. [ ] `RELAYER_PROFIT_ADDRESS` set to a non-relayer-derived address
4. [ ] Policy tightened: `PROFIT_MIN_SATS=5000+`, `MAX_SLIPPAGE_BPS=200`
5. [ ] `SLEEP_MS=10000+` to avoid Electrum rate limits
6. [ ] Mainnet wallet funded with at least 10× expected `sellAmount` per fill
7. [ ] Smoke test: `curl /health` → returns `cauldronPools > 0`
8. [ ] Smoke test: `curl /router/status` → returns `paused: false`
9. [ ] Optional: `curl -X POST /router/pause` until you're ready to start filling
10. [ ] Monitor logs for `[LEDGER] predicted=… realized=…` lines on first few fills

---

## Recovery procedures

### Stuck pre-fill output (relayer holds tokens nobody filled an intent for)

These accumulate naturally and become inventory the DIRECT route will use on future
matching intents. No action needed unless inventory grows beyond risk tolerance, in
which case run a manual `executeRebalance()`-equivalent — sell back to BCH via
Cauldron using a one-off script.

### Wallet compromised

1. Pause routing: `curl -X POST /router/pause`
2. Stop the relayer process
3. Drain profit address to cold storage
4. Rotate `RELAYER_PRIVATE_KEY_WIF`
5. Update `WATCH_ADDRESSES` (intents tied to the compromised key are abandoned)
6. Restart with new key

### Pool-cache desync

Force-refresh: `curl -X POST /router/refresh-pools` — returns current pool counts
from both indexers.

If both still return 0, indexer is down. Either:
- Wait for indexer recovery
- Self-host an indexer (see Riften Labs docs)
- Set `routerPaused: true` and run with DIRECT-only inventory until pools recover

---

## Where to look next

- **Architecture**: [`05-router-route-selection.md`](./05-router-route-selection.md)
- **Profit accounting**: [`07-profit-ledger-and-metrics.md`](./07-profit-ledger-and-metrics.md)
- **E2E test reference**: [`10-e2e-spread-capture-test.md`](./10-e2e-spread-capture-test.md)
- **Original plan (now SHIPPED)**: [`02-implementation-plan.md`](./02-implementation-plan.md)
