# Dutch Auction Scheduler — Patient Defer + MTP Workaround + Staleness Filter

**Date**: 2026-05-24
**File**: [`src/bot/DutchAuctionScheduler.ts`](../../cashtoken-relayer/src/bot/DutchAuctionScheduler.ts)
**Test**: [`test/scheduler_sanity.ts`](../../cashtoken-relayer/test/scheduler_sanity.ts)
**Called from**: [`src/index.ts`](../../cashtoken-relayer/src/index.ts) bot loop, immediately after `router.quote()`

---

## What problem does this solve?

The naive bot fills any profitable Dutch auction the moment it sees one. That's wrong
because Dutch auctions **decay** the price over time, in the relayer's favor:

```
buyAmount (start)   ──────╲
                          ╲
                           ╲
                            ╲
                             ╲
endBuyAmount (end)            ────────
                   t0 ─────────► t_end
```

For a BCH→Token Dutch auction:
- `startBuyAmount` is the MAX tokens the maker accepts (price decays DOWN)
- `endBuyAmount` is the MIN tokens the maker will accept
- The relayer wants to deliver as FEW tokens as possible → wait for decay

If the bot fills at `t0`, it pays the full `buyAmount`. If it waits 30 seconds, it might
pay 10% less. The scheduler decides whether waiting is worth it.

The user-confirmed stance is **"always patient"** — never `fast` mode.

---

## Public API

```ts
shouldFillNow(args: {
  solution:        AuctionSolution;
  currentQuote:    RouteQuote;
  policy:          PolicyConfig;
  waitWindowSec?:  bigint;             // default 30s (≈ 3 bot loop cycles at SLEEP_MS=10000)
  requoteAt:       (projectedPrice: bigint) => Promise<RouteQuote>;
  nowMTPSec?:      bigint;             // injectable for tests
}): Promise<ScheduleDecision>;
```

Returns:

```ts
{ fill: true;  reason: string }
// or
{ fill: false; reason: string; deferUntilSec?: number }
```

The bot loop respects `fill: false` and `continue`s — the intent will be re-evaluated
on the next scan cycle.

### `projectDutchPrice(da, atSec): bigint`

Exported helper. Linear decay: `price(t) = startBuy − (startBuy − endBuy) × (t − startTime) / duration`,
clamped to `[endBuy, startBuy]`. Pure math, no state.

---

## Decision logic (in order)

```
1. Not a Dutch auction        → fill (limit orders don't decay)
2. Past stale threshold       → defer (REAL-time check, not MTP, >1h past end)
3. Inside last 60s of decay   → fill (last chance before contract may reject)
4. Profit ≥ 2× minAbsoluteSats → fill (clear edge, don't risk it)
5. Projected price at (now+30s) NOT lower than current → fill (already at decay floor)
6. requoteAt(projectedPrice) yields STRICTLY MORE profit → defer
7. Otherwise                   → fill
```

Each rule has a specific reason, included in the log so you can tell exactly which gate
fired.

---

## The MTP workaround (and why the stale check uses real time)

BCH covenants use `tx.time` (the locktime field) for time-based math. The node will only
accept a transaction once its `locktime ≤ MTP` (Median Time Past), which **lags real time
by ~2 hours** on chipnet.

To work around this, the relayer creates Dutch auction intents with:

```ts
startTime = realNow - 7200
locktime  = realNow - 7200   // when the fill tx broadcasts
```

That way `tx.time` is always valid, and the contract's elapsed-time computation works
correctly relative to the (also-MTP) `startTime`.

But this means **every fresh Dutch auction looks already-decayed from the MTP view**:

```
realNow = T
intent created at T:  startTime = T - 7200, duration = 60s
                      → endTime  = T - 7140 (in MTP terms)
nowMTP                = realNow - 7200 = T - 7200
slack                 = endTime - nowMTP = -60   ← already past end!
```

A naive staleness filter (`if slackSec < -3600 → skip`) would correctly skip an
auction created 1+ hours ago, but would also wrongly skip one created **right now**
since the MTP shift makes both look like they ended in the past.

The fix is to compute staleness using **real time, not MTP**:

```ts
const realStart   = params.startTime + 7200n     // undo MTP shift
const realEnd     = realStart + params.duration
const realPastEnd = nowReal - realEnd
if (realPastEnd > MAX_STALE_PAST_END_SEC) defer  // truly old
```

`MAX_STALE_PAST_END_SEC = 3600n` — 1 hour past *real* end is plenty for slow Electrum
catch-up while still flushing yesterday's stale intents.fr

---

## How the bot loop wires in

```ts
const quote = await router.quote(solution, solverUtxos);
console.log(`   Route: ${quote.routeType} | Profitable: ${quote.profitable} | …`);
if (!quote.profitable) { continue; }

if (solution.type === 'DUTCH_AUCTION') {
  const decision = await shouldFillNow({
    solution, currentQuote: quote, policy: PROFIT_POLICY,
    requoteAt: (p) => router.requoteAtPrice(solution, solverUtxos, p),
  });
  if (!decision.fill) {
    console.log(`   [DEFER] ${decision.reason}`);
    continue;        // next loop iteration / next scan cycle
  }
  console.log(`   [SCHED] ${decision.reason}`);
}

// ... proceed to pre-fill / fill / post-fill
```

`router.requoteAtPrice()` is a one-liner helper that clones the solution with a
hypothetical `currentPrice` and re-runs `quote()`. The scheduler uses it to project
profit at the wait-window boundary without ever broadcasting anything.

---

## Tested decision cases

[`test/scheduler_sanity.ts`](../../cashtoken-relayer/test/scheduler_sanity.ts) covers
five scenarios — all synthetic, no network. Run with `npm run test:scheduler`:

| Case | Setup | Expected | Why |
|---|---|---|---|
| Clear edge | profit = 3500, floor = 1500 | fill | profit ≥ 2× floor, take it |
| Marginal edge, projection better | now=1500, +30s=2200 | defer | strictly more later |
| End-window | slack = 20s, profit = 1700 | fill | last chance, don't miss |
| Projection worse | now=1700, +30s=1600 | fill | waiting hurts |
| Math sanity | halfway, beyond, before | exact values | `projectDutchPrice` correctness |

All pass green.

---

## Tunables

| Constant | File | Default | What it controls |
|---|---|---|---|
| `MIN_TIME_BEFORE_END_SEC` | scheduler | `60n` | "Last-chance window" — always fill if MTP slack ≤ this |
| `DEFAULT_WAIT_WINDOW_SEC` | scheduler | `30n` | How far ahead to project for the patience check |
| `MAX_STALE_PAST_END_SEC` | scheduler | `3600n` | Skip auctions ended > this many real seconds ago |
| Clear-edge multiplier | scheduler | `policy.minAbsoluteSats × 2n` | Inline; bump if you want even more patience |

None of these are env-configurable today. Lift them to env if you need ops control.

---

## What the scheduler doesn't do (by design)

- ❌ **Schedule timers**. The bot loop is a simple poll. The scheduler returns
  `fill: false` and the next iteration re-evaluates. No `setTimeout`, no queues.
- ❌ **Coordinate across intents**. Each intent decision is independent. There is no
  "wait on intent A so intent B fills first" logic.
- ❌ **Predict future Cauldron pool state**. `requoteAt(projectedPrice)` uses the
  CURRENT pool snapshot — it only projects the maker's decayed price, not the AMM
  liquidity that side. Pools move fast enough that re-projecting them would be guessing.
- ❌ **Race other solvers**. If you want first-mover advantage, switch to
  Pin/`fast` mode — but that's a different design and not in scope.
