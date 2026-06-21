# Internal Chat Log 005 — Refund Flow: How Unfilled Orders Get Refunded
**Date:** May 18, 2026
**Series:** Internal Architecture Discussions
**Topic:** How refunds work across both same-chain (CashToken) and cross-chain (BSC↔BCH) when an order is not filled.

---

## Chat Log

**[Antony]:**
Now I want you to tell me how about refund if order is not filled — and how the frontend handles it, in the UI, in /trade under order history it should show refunded. Also can we track the time elapsed of the trade to also display live for Dutch auction and limit orders?

**[Claude]:**

---

### Same-Chain (CashToken) — Trustless Refund

Both `LimitOrderSwap.cash` and `DutchAuctionSwap.cash` covenants have a `cancel()` function that anyone can call once `tx.time >= expiryTime`:

```cashscript
function cancel() {
    require(tx.time >= expiryTime);
    // Output 0: all locked tokens/BCH → maker's P2PKH address
}
```

When the cashtoken-relayer detects an expired Dutch auction, the `DutchAuctionExecutor` calls this function and submits a refund tx. The relayer marks the intent status accordingly and stores the refund txid.

**Who initiates**: The relayer, automatically. But because it's a trustless contract, anyone could call cancel() independently.

---

### Cross-Chain (BSC↔BCH) — Relayer-Automated Refund

**Trigger conditions** (`EVMBCHRelayerCore.ts`):

| Condition | Action |
|---|---|
| Limit order `expiryTime` passes while status is PENDING/SOURCE_LOCKED | Soft refund — status → `REFUNDED` (no on-chain tx, no funds were locked) |
| Dest timelock expires after a fill | On-chain refund tx submitted to recover solver's funds |
| 3 fill retries fail | Status → `FAILED` (no auto-recovery, manual intervention) |

**Refund transactions:**
- EVM → BCH: `bchService.refundHTLC(recipientAddress, hashlock, destTimelock)` — recovers BCH covenant funds
- BCH → EVM: `evmService.refundStarkEscrow(escrowId)` or `evmService.refundEscrow(escrowId)` — recovers EVM escrow

**Critical gap:** The STARK direct-send path has **no refund**. Solver sends BCH directly to user (no covenant) — if user disappears from EVM side, solver's BCH is permanently lost. This is why the covenant path is preferred.

**User's source lock:** When the cross-chain relayer refunds the solver, the **user still has their source funds locked on EVM**. The user must independently wait for the source timelock to expire and call `refund()` themselves. There is no automatic user-side recovery.

---

### Frontend Changes Made

**`types/index.ts`**:
- Added `'refunded'` as a distinct status (previously lumped into `'cancelled'`)
- Added `expiryTime?: number` and `duration?: number` to `BCHOrder`

**`BCHSwapContext.tsx`**:
- `REFUNDED` from bsc-bch-server now maps → `'refunded'` (was `'cancelled'`)
- Same-chain orders now persist `expiryTime` and `duration` from swap params

**`LimitOrderHistory.tsx`**:
- New **Refunded** badge: orange with `RotateCcw` icon, distinct from Cancelled (red) and Expired (gray)
- New `ElapsedTimer` component shown live for all `pending` orders:
  - **Limit order**: `expires in 14m 32s` (amber) → turns red when expiring
  - **Dutch auction**: `2m 10s / 10m (21%)` (muted) → turns orange in final 60s
  - **Fallback**: `Xm Ys elapsed` for cross-chain orders without time params
- `ElapsedTimer` updates every second via `setInterval` with cleanup

---

## Key Takeaways
1. Same-chain refunds are **trustless** — the covenant enforces it, anyone can trigger.
2. Cross-chain refunds are **relayer-automated** for the solver side; user must self-refund their source lock.
3. The STARK direct-send path has zero BCH-side refund — it's an accepted solver risk in the current design.
4. The `REFUNDED` status now appears distinctly in the UI (orange badge) instead of being hidden in "Cancelled".
5. Live elapsed timer helps users understand Dutch auction decay and limit order expiry in real time.

---

**Related files:**
- `bsc-bch-server/src/services/EVMBCHRelayerCore.ts:159-177` — limit order expiry and timelock refund triggers
- `bsc-bch-server/src/services/EVMBCHRelayerCore.ts:470-512` — `triggerOnChainRefund()` implementation
- `cashtoken-relayer/src/bot/DutchAuctionExecutor.ts:297-366` — same-chain cancel/refund tx construction
- `frontend/src/components/bch-swap/LimitOrderHistory.tsx` — ElapsedTimer + Refunded badge
- `frontend/src/context/BCHSwapContext.tsx:1249` — REFUNDED status mapping
