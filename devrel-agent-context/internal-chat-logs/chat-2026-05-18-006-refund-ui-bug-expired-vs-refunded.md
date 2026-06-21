# Internal Chat Log 006 — Bug: UI Shows "Expired" Instead of "Refunded"
**Date:** May 18, 2026
**Series:** Internal Architecture Discussions
**Topic:** Root cause and fix for refunded orders showing "Expired" in the order history UI.

---

## Chat Log

**[Antony]:**
The refund is not changing state, why — it is saying just expired on the UI.

**[Claude]:**
There are two bugs, not one. Let me trace the exact path.

---

### Root Cause 1 — Limit orders are never refunded by the relayer

`cashtoken-relayer/src/bot/DutchAuctionSolver.ts:106-108`:
```typescript
if (nowReal >= lo.expiryTime) {
    // Limit order expired — skip entirely (cancel() locktime is unreliable)
    return null;
}
```

When a limit order hits expiry, the solver returns `null` and skips it entirely. **No cancel/refund tx is ever submitted.** The relayer never updates the intent status. It stays `pending` in the in-memory store.

When the relayer restarts (or GC removes stale data), the frontend polls the relayer and gets HTTP 404. At that point `BCHSwapContext.tsx:1281` sets:
```typescript
order.status = 'expired';  // 404 fallback — wrong label, funds still locked on-chain
```

The user sees "Expired" — but the funds are **actually still locked in the covenant**. The refund never happened.

---

### Root Cause 2 — Dutch auction refunds reported as "Cancelled", not "Refunded"

`cashtoken-relayer/src/index.ts:506`:
```typescript
const newStatus = solution.isExpired ? 'cancelled' : 'filled';
```

For Dutch auctions, the refund flow **does** run correctly. The cancel() tx is submitted and the maker gets their funds back. But the relayer writes `'cancelled'` instead of `'refunded'`, so the frontend shows "Cancelled" — not "Refunded".

---

### Why the "cancel() locktime is unreliable" comment existed

BCH's `tx.time` in script is the transaction's nLockTime field. For the node to accept a transaction in the mempool, nLockTime must be ≤ current MTP (Median Time Past), which lags real time by ~2 hours.

The `LimitOrderSwap.cash` covenant requires:
```cashscript
require(tx.time >= expiryTime);  // tx.time = nLockTime
```

So a cancel tx can only be broadcast ~2 hours after the real expiryTime — not immediately when the timer shows expired. The original code skipped limit orders entirely instead of waiting for MTP to catch up.

---

### The Fix (4 layers)

**`cashtoken-relayer/src/intentStore.ts`**
Added `'refunded'` to the status enum.

**`cashtoken-relayer/src/index.ts`**
Changed line 506:
```typescript
// Before:
const newStatus = solution.isExpired ? 'cancelled' : 'filled';

// After:
const newStatus = solution.isExpired ? 'refunded' : 'filled';
```
Also updated the API schema enum and WS event name (`intent:cancelled` → `intent:refunded`).

**`cashtoken-relayer/src/bot/DutchAuctionSolver.ts`**
Limit orders now trigger the refund flow correctly — gated on MTP, not real time:
```typescript
if (nowMTP >= lo.expiryTime) {
    isExpired = true;          // MTP caught up → cancel tx is broadcastable now
} else if (nowReal >= lo.expiryTime) {
    return null;               // Real time past expiry but MTP hasn't caught up → wait
}
```
This matches the Dutch auction pattern exactly.

**`frontend/src/context/BCHSwapContext.tsx`**
Added explicit handling for the cashtoken-relayer's new `refunded` status:
```typescript
} else if (intent.status === 'refunded') {
    order.status = 'refunded';
    if (intent.fillTxid) {
        order.fillTxid = intent.fillTxid;
        order.destExplorerUrl = intent.explorerUrl || buildExplorerUrl(intent.fillTxid, 'bch');
    }
    updated = true;
```

---

### Timeline After Fix

| Time | Event | UI Status |
|---|---|---|
| T+0 | User creates limit order | Pending |
| T+expiry | ExpiryTime passes | Pending (MTP not yet caught up) |
| T+expiry+~2h | MTP catches up, relayer submits cancel() | Pending → polls relayer |
| T+expiry+~2h+15s | Frontend polls, sees `refunded` | Refunded (orange badge) |

---

## Key Takeaways
1. The 404-to-`expired` fallback in the frontend was masking a real on-chain state problem — funds were still locked.
2. The ~2h MTP gap is a fundamental BCH consensus property. Limit order refunds are inherently delayed by up to 2 hours past real expiry.
3. For old orders already stuck as "Expired" in localStorage: check the contract address balance — if non-zero, funds are still locked and recoverable via direct cancel() call once MTP is past expiryTime.
4. Dutch auction refunds were always working — they just had the wrong status label.

---

**Related files:**
- `cashtoken-relayer/src/bot/DutchAuctionSolver.ts:102-124` — limit order expiry + refund trigger fix
- `cashtoken-relayer/src/intentStore.ts:19` — status enum (added `'refunded'`)
- `cashtoken-relayer/src/index.ts:506-517` — refund status + WS event name
- `frontend/src/context/BCHSwapContext.tsx:1273-1286` — `refunded` mapping for cashtoken-relayer
- `frontend/src/components/bch-swap/LimitOrderHistory.tsx:67` — Refunded badge (orange, RotateCcw icon)
