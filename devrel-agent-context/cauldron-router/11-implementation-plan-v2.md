# Implementation Plan v2 — Precision Ledger + Router Dashboard

**Date**: 2026-05-24
**Status**: APPROVED, ready to implement
**Supersedes**: parts of [`02-implementation-plan.md`](./02-implementation-plan.md) related to monitoring

---

## Goals (decided)

1. **Drop libauth-decode profit measurement.** Same accuracy is available for free by instrumenting the tx builders. Decode only earns its keep as an offline audit cross-check.
2. **Measure tokens, not just BCH.** Every BCH→Token fill leaves the relayer with new tokens; BCH-only ledger understates real edge. Add per-token deltas + a derived `realizedValueSats`.
3. **Ship a Cauldron Router dashboard** in `bchintents-explorer` — pause/resume/refresh + bento metrics + step-by-step trade flow timeline.
4. **Auth-gate mutating endpoints, fix intent-id linkage, persist the ledger.** No new feature work depends on a polluted ledger.

---

## Ship order — 4 small PRs

```
PR 1  ▶  Foundations         (1-2 hrs)   intentId + JSON persistence + auth gate
PR 2  ▶  Precision ledger    (3-4 hrs)   FillDelta instrumentation + token deltas
PR 3  ▶  Dashboard           (4-6 hrs)   RouterPage in bchintents-explorer
PR 4  ▶  Audit tool          (2 hrs, optional)  offline libauth cross-check
```

PR 1 unblocks both PR 2 and PR 3. PR 2 and PR 3 are independent and can land in parallel.

---

## PR 1 — Foundations: intentId linkage, persistence, auth

**Why first**: PR 2's `FillDelta` design and PR 3's dashboard timeline both need stable `intentId` keys and a ledger that survives restarts. The auth gate is trivial and prevents a public dashboard from accidentally exposing pause/resume to the internet.

### 1A. Real intent-id in `FillRecord`

**File**: `cashtoken-relayer/src/bot/ProfitLedger.ts`
- Add `userIntentId?: string` to `FillRecord` (the user-facing `intent_…` id from `intentStore`).
- Keep the synthetic `${address}:${ts}` as the ledger key (still useful for repeated fills on the same covenant), but record both.

**File**: `cashtoken-relayer/src/index.ts` bot loop
- After `markIntentDone()` returns the matched `StoredIntent`, call `profitLedger.attachUserIntentId(ledgerKey, storedIntent.id)`.
- WS event `router:fill` already includes `intentId`; verify it carries the user-facing id, not the ledger key. Fix if not.

### 1B. JSON-file persistence

**File**: `cashtoken-relayer/src/bot/ProfitLedger.ts`
- Add `constructor(addrs, opts: { maxRecent?, persistencePath? })`.
- `save()` writes the records array (with bigints serialized to strings) atomically: `fs.writeFileSync(tmp, json); fs.renameSync(tmp, path)`.
- Call `save()` from `recordRealized()` (the only state transition that matters for accounting).
- `load()` reads on startup; if the file is missing or malformed, log a warning and start fresh.

**File**: `cashtoken-relayer/src/config.ts`
- New env: `PROFIT_LEDGER_FILE` (default `./profit-ledger.json`).

**File**: `cashtoken-relayer/.gitignore`
- Add `profit-ledger.json` (and any per-network variants).

### 1C. Auth gate on mutating router endpoints

**File**: `cashtoken-relayer/src/index.ts`
- Add `ENV.ROUTER_ADMIN_KEY` (env var, no default — when unset, mutating endpoints reject all requests).
- Add a Fastify `preHandler` hook that 401s any `POST /router/*` whose `x-router-key` header doesn't match `ROUTER_ADMIN_KEY`.
- Read endpoints (`GET /router/status`, `GET /router/metrics`) stay open.

**File**: `cashtoken-relayer/src/config.ts`
- Export `ENV.ROUTER_ADMIN_KEY` (optional string).

### Tests

- Add `test/ledger_persistence.ts` — sanity: write a record, restart-equivalent (new ProfitLedger instance pointing at same file), assert records load.
- `curl -X POST http://localhost:3050/router/pause` with no header → expect 401.
- `curl -X POST -H 'x-router-key: $KEY' http://localhost:3050/router/pause` → expect `{ paused: true }`.

### Files touched
- `src/bot/ProfitLedger.ts` (~50 lines added)
- `src/index.ts` (~30 lines: preHandler + intent-id wire-up)
- `src/config.ts` (~5 lines)
- `.gitignore` (1 line)
- `test/ledger_persistence.ts` (new, ~40 lines)
- `09-operational-runbook.md` (env var table update)

---

## PR 2 — Precision ledger via builder instrumentation

**Why second**: builds on PR 1's foundations. Replaces the lossy balance-snapshot path with deterministic, free, instant accounting.

### 2A. Define `FillDelta` and surface it from every builder

**File**: `cashtoken-relayer/src/bot/types.ts` (new, central shared types)
```ts
export interface FillDelta {
  kind: 'preFill' | 'fill' | 'postFill';
  txid: string;
  bchInFromRelayer:   bigint;                              // sum sats of relayer-owned inputs we added
  bchOutToRelayer:    bigint;                              // sum sats of outputs locked to relayer addrs (NOT profit addr)
  bchToProfitAddr:    bigint;                              // segregated profit slice
  tokensIn:  Record<string /*tokenId*/, bigint>;            // tokens the relayer SPENT
  tokensOut: Record<string /*tokenId*/, bigint>;            // tokens the relayer RECEIVED
  txFee:     bigint;                                        // = inputs − outputs (computed from bytes)
}
```

### 2B. Instrument `CauldronRouter.executePrefill` and `executeRebalance`

**File**: `cashtoken-relayer/src/bot/CauldronRouter.ts`
- Both methods currently return `string` (txid). Change to return `{ txid: string; delta: FillDelta }`.
- The data is already available: `inputCoins[]` (each carries `output.amount` + optional `token.amount`) gives the input side; `result.txbin.length × TX_FEE_PER_BYTE` gives the fee; cashlab's `result` enumerates the outputs we built. Sum each side, classify by destination locking bytecode (we built them — easy to tag), populate `FillDelta`.

### 2C. Instrument `RelayerExecutor.execute`

**File**: `cashtoken-relayer/src/bot/DutchAuctionExecutor.ts`
- Change return type from `Promise<string | undefined>` to `Promise<{ txid: string; delta: FillDelta } | undefined>`.
- Already-known data:
  - Input 0 (covenant): `utxo.satoshis` + optional `utxo.token.amount` (token category from contract params)
  - Input 1 (relayer funding): either a BCH UTXO (BCH-buy path) or `pickedTokenUtxo` (token-buy path) — both fully known
  - Outputs: built explicitly via `tb.addOutput(...)`, so we know exactly what went where (maker / relayer change / profit address / token change)
- `txFee = sum(inputs) − sum(outputs)`. We CAN compute this without bytes since we know all input/output amounts.

### 2D. Aggregate per-fill in the ledger

**File**: `cashtoken-relayer/src/bot/ProfitLedger.ts`
- New method `recordRealizedFromDeltas(ledgerKey: string, deltas: FillDelta[], tokenSpotPrices: Map<tokenId, bigintFP>): FillRecord`.
- Sums all deltas → produces:
  - `realizedBchSats = Σ (bchOutToRelayer + bchToProfitAddr − bchInFromRelayer) − Σ txFee`
    (note: tx fees come out of relayer's inputs, so they're already implicit; subtract explicitly only if double-counting)
  - `realizedTokenDeltas: Record<tokenId, bigint>` (= Σ tokensOut − Σ tokensIn, per token)
  - `realizedValueSats = realizedBchSats + Σ tokenDelta × spotPrice / PRICE_SCALE` (using `SpreadQuant.fairValueSats`)
- Removes the old `recordRealized(intentId, sats)` path (deprecated, then deleted in v3).
- Drops the `snapshotBalance()` helper — no longer used by the bot loop.

### 2E. Extend `FillRecord` + `LedgerMetrics`

**File**: `cashtoken-relayer/src/bot/ProfitLedger.ts`
```ts
interface FillRecord {
  // existing fields ...
  realizedBchSats:        bigint | null;
  realizedValueSats:      bigint | null;     // BCH + tokens at spot
  realizedTokenDeltas:    Record<string, bigint>;   // per-token gain/loss
  deltaBpsValue:          number | null;     // vs predicted, using realizedValueSats
}

interface LedgerMetrics {
  // existing fields ...
  totalRealizedValueSats: string;
  realizedByToken:        Record<string, string>;   // per-token cumulative net flow
  tokenPositionValueSats: string;                   // current Σ token holdings × spot
}
```

### 2F. Bot loop changes

**File**: `cashtoken-relayer/src/index.ts`
- Drop the `balanceBefore = await profitLedger.snapshotBalance(provider)` line and the post-fill snapshot.
- Collect `FillDelta[]` from the new return values of `executePrefill`, `executor.execute`, `executeRebalance`.
- Build `tokenSpotPrices` map for any tokens touched (fetch fresh from `poolCache` at fill time).
- `profitLedger.recordRealizedFromDeltas(ledgerKey, deltas, tokenSpotPrices)`.

### Tests

- Add `test/delta_accounting.ts`:
  - Build a synthetic `FillDelta[]` for a known BCH→EGGS Cauldron fill
  - Assert: `realizedBchSats` matches hand-computation (sellAmt − cauldron supply − fees)
  - Assert: `realizedTokenDeltas[EGGS]` = +preFill_demand − fill_delivery_to_maker
  - Assert: `realizedValueSats` ≈ predicted within 5 % (tx fee variance)
- Update `test/e2e_spread_capture.ts`:
  - Replace value-delta sanity (informational) with strict assertions against `realizedValueSats` from `/router/metrics`
  - Expect `|deltaBpsValue| < 500` (5 % tolerance — strict, achievable since no double-counted funding tx)

### Files touched
- `src/bot/types.ts` (new, ~30 lines)
- `src/bot/CauldronRouter.ts` (~60 lines: return shape change + delta builders)
- `src/bot/DutchAuctionExecutor.ts` (~50 lines: return shape + delta builder)
- `src/bot/ProfitLedger.ts` (~80 lines: new method, removed snapshot, expanded record)
- `src/index.ts` (~30 lines: bot loop wire-up)
- `test/delta_accounting.ts` (new, ~80 lines)
- `test/e2e_spread_capture.ts` (~30 lines updated)
- `07-profit-ledger-and-metrics.md` (rewrite the "BCH-only delta" section)

### Expected outcome

Spread-test pass criteria become:
- `realizedBchSats` matches what the BCH delta SHOULD have been (no funding-tx pollution)
- `realizedTokenDeltas[EGGS]` = +1000 exactly (no off-by-dust)
- `realizedValueSats` matches `predictedSats` within 5 % bps
- `/router/metrics` shows per-token cumulative flow + current position value

---

## PR 3 — Router dashboard in `bchintents-explorer`

**Why third (but in parallel with PR 2)**: PR 1 gives stable keys + persistence; PR 2 gives the data. The dashboard can ship with PR 1 alone (showing existing metrics) and gain richer cards once PR 2 lands.

### 3A. API client

**File**: `bchintents-explorer/src/lib/routerApi.ts` (new)
```ts
const URL = (network: 'mainnet'|'chipnet') =>
  network === 'mainnet' ? import.meta.env.VITE_RELAYER_MAINNET_URL : import.meta.env.VITE_RELAYER_CHIPNET_URL;

export const fetchRouterStatus  = (net) => fetch(`${URL(net)}/router/status`).then(r => r.json());
export const fetchRouterMetrics = (net) => fetch(`${URL(net)}/router/metrics`).then(r => r.json());

const adminHeaders = () => ({
  'x-router-key': import.meta.env.VITE_ROUTER_ADMIN_KEY ?? '',
  'content-type': 'application/json',
});
export const pauseRouter        = (net) => fetch(`${URL(net)}/router/pause`,         { method: 'POST', headers: adminHeaders() }).then(r => r.json());
export const resumeRouter       = (net) => fetch(`${URL(net)}/router/resume`,        { method: 'POST', headers: adminHeaders() }).then(r => r.json());
export const refreshRouterPools = (net) => fetch(`${URL(net)}/router/refresh-pools`, { method: 'POST', headers: adminHeaders() }).then(r => r.json());
```

If `VITE_ROUTER_ADMIN_KEY` is missing, mutating buttons should be **disabled with a tooltip** ("admin key not configured"). Don't render them as ghost-functional.

### 3B. React Query + WS hook

**File**: `bchintents-explorer/src/hooks/useRouter.ts` (new)
- `useRouterStatus(net)` — `useQuery` polling every 5 s, invalidated on WS events
- `useRouterMetrics(net)` — `useQuery` polling every 10 s, invalidated on `router:fill`
- WS subscription to `${URL(net).replace(/^http/, 'ws')}/ws`:
  - `router:paused`  → invalidate status
  - `router:resumed` → invalidate status
  - `router:fill`    → invalidate status + metrics
  - `router:sniped`  → invalidate status

### 3C. `RouterPage` layout

**File**: `bchintents-explorer/src/pages/RouterPage.tsx` (new)

Layout (top to bottom):

```
┌───────────────────────────────────────────────────────────────┐
│  CONTROL STRIP                                                │
│  [● Active]  Network: [chipnet ▼]    [⏸ Pause] [🔄 Refresh]  │
└───────────────────────────────────────────────────────────────┘
┌──────────────────┬──────────────────┬──────────────────┬──────────────────┐
│ Realized Value   │ Predicted        │ Accuracy (bps)   │ Hit Rate         │
│ + per-token chip │ Σ netProfitSats  │ |realized−pred|  │ profitable / N   │
└──────────────────┴──────────────────┴──────────────────┴──────────────────┘
┌───────────────────────────────────────────────────────────────┐
│  POLICY & SEGREGATION                                         │
│  minSats=1500  minBps=30  maxSlip=500  profitAddr: bchtest:…  │
└───────────────────────────────────────────────────────────────┘
┌───────────────────────────────────────────────────────────────┐
│  RECENT FILLS — TIMELINE                                      │
│                                                               │
│  ┌─ intent_…7nb ────────────────────────── +16,623 / +15,840 ┐│
│  │                                                            ││
│  │  [Pre-fill BCH→EGGS] ──▶ [Fill: deliver EGGS] ──▶ [done]  ││
│  │   tx 1edac93… 🔗         tx 5a409bcb… 🔗                  ││
│  │   slip 30 bps           BCH +30,495 / EGGS +500           ││
│  └────────────────────────────────────────────────────────────┘│
│                                                               │
│  ┌─ intent_…sks ───────────────────────── error (sniped) ─────┐│
│  │  [Pre-fill] ─×── [Fill aborted: intent already filled]    ││
│  └────────────────────────────────────────────────────────────┘│
└───────────────────────────────────────────────────────────────┘
```

Per-fill card:
- Header: `intentId` (truncated, click → copy), predicted vs realizedValue, deltaBps colored pill
- 3-step horizontal timeline with status dots: ● filled, ◐ in-flight, ✕ failed, ○ skipped
- Each step: txid (mono, copyable, `→` explorer link), one-line summary (`BCH ±X / EGGS ±Y`)
- Bottom row: route type, slippage bps, effective bps

### 3D. Routing

**File**: `bchintents-explorer/src/App.tsx`
- Import `RouterPage`, add `<Route path="/router" element={<RouterPage />} />`.

**File**: `bchintents-explorer/src/components/layout/Header.tsx`
- Add nav item: `{ to: '/router', label: 'Router', icon: Route }` (lucide-react).

### 3E. Network selector

The relayer runs per-network; keep a single network selector at top of the page (chipnet by default). Persist choice in localStorage. Both URLs come from env (`VITE_RELAYER_MAINNET_URL`, `VITE_RELAYER_CHIPNET_URL`).

### Tests

- Storybook story for `RouterPage` with mocked status/metrics — verifies layout/empty/error states
- Manual: pause → confirm UI flip + relayer log shows pause → resume → confirm UI flip back
- Refresh pools → confirm pool count updates in card

### Files touched
- `bchintents-explorer/src/lib/routerApi.ts` (new, ~40 lines)
- `bchintents-explorer/src/hooks/useRouter.ts` (new, ~60 lines)
- `bchintents-explorer/src/pages/RouterPage.tsx` (new, ~250 lines)
- `bchintents-explorer/src/App.tsx` (1 route line)
- `bchintents-explorer/src/components/layout/Header.tsx` (1 nav line)
- `bchintents-explorer/.env.example` (3 vars)

---

## PR 4 — Offline audit script (optional, post-launch)

**Why last (and optional)**: validates the in-memory ledger against on-chain truth as a safety net. Not on the hot path.

### File: `cashtoken-relayer/scripts/audit-fills.ts` (new)

```bash
npx tsx scripts/audit-fills.ts --intent intent_1779621682836_z79iij --network chipnet
```

Logic:
1. Read the in-memory ledger record (or `profit-ledger.json` directly) for the intent
2. For each txid (`preFillTxid`, `fillTxid`, `postFillTxid`):
   - `provider.getRawTransaction(txid)` → hex
   - `decodeTransaction(hex)` from `@bitauth/libauth`
   - For each input: `provider.getRawTransaction(input.outpointTransactionHash)` → parent → look up `parent.outputs[input.outpointIndex]`
   - Tag each input/output by locking bytecode (relayer cashaddr/tokenaddr/profitAddr/other)
   - Compute on-chain `FillDelta`
3. Compare on-chain vs ledger `FillDelta`. Report diff per field, exit 1 if any diff exceeds 100 sats.

Run weekly via cron; alert on drift. Use this BEFORE trusting the ledger's totals for actual P&L reporting.

### Files touched
- `scripts/audit-fills.ts` (new, ~150 lines)
- `package.json` (one `"audit:fills"` script)
- `09-operational-runbook.md` (new section: "Periodic ledger audit")

---

## Verification — full stack

After all four PRs land:

| Test | Where | What it proves |
|---|---|---|
| `npm run test:policy` | relayer | unit |
| `npm run test:scheduler` | relayer | unit |
| `npm run test:quant` | relayer | quant against live pools |
| `npm run test:delta` (new) | relayer | FillDelta math |
| `npm run test:persistence` (new) | relayer | ledger survives restart |
| `npm run test:spread` | relayer | E2E, strict on `realizedValueSats` |
| `npm run audit:fills -- --intent X` (new) | relayer | on-chain ↔ ledger drift |
| Storybook for `RouterPage` | explorer | UI layout |
| Manual: open `/router` in explorer, pause/resume/refresh | explorer | live wire |
| Manual: submit a /trade order, watch it appear in dashboard timeline within 30s | explorer + frontend + relayer | full loop |

---

## Out of scope (explicitly deferred)

- **Multi-relayer aggregation** (federated dashboard). Single-relayer is the v1 deployment model.
- **Per-token price oracle independence**. Reuse `SpreadQuant.fairValueSats` (pool-derived) — if pools move, valuations move; that's correct.
- **Historical charting**. The ledger keeps `maxRecent` records; a real time-series DB is v2.
- **Profit address rotation / cold-storage drain automation**. Operator runs that out-of-band.
- **Permission model finer than "any admin key holder"**. RBAC if needed in v2.

---

## Estimated total effort

| PR | Time | Risk | Blocks |
|---|---|---|---|
| 1 | 1-2 hrs | low | PR 2, PR 3 |
| 2 | 3-4 hrs | medium (math correctness) | nothing |
| 3 | 4-6 hrs | low (UI work) | nothing |
| 4 | 2 hrs | low (offline script) | nothing |

Total: ~10-14 hours of focused work, shippable across 1-2 days if done sequentially or 1 day if PR 2 + PR 3 run in parallel.
