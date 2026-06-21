# Internal Chat Logs

Architecture and design discussions between Antony and the AI assistant.
These capture decisions, clarifications, and deep-dives that aren't in the codebase or external devrel docs.

---

## Series Index

| # | File | Topic | Date |
|---|------|--------|------|
| 001 | [ZK Safety Deposit Box](chat-2026-05-18-001-zk-safety-deposit-box.md) | Can the solver send to a covenant instead of directly to the user? | 2026-05-18 |
| 002 | [Double-Fill Race Condition](chat-2026-05-18-002-double-fill-race-condition.md) | Two solvers filling the same intent simultaneously — risks and fixes | 2026-05-18 |
| 003 | [Proof Generation Timing](chat-2026-05-18-003-proof-generation-timing.md) | When is the Miden proof generated — before or after the fill tx? | 2026-05-18 |
| 004 | [Swap Time Estimates](chat-2026-05-18-004-swap-time-estimates.md) | End-to-end time for BSC↔BCH swaps in both directions | 2026-05-18 |
| 005 | [Refund Flow Analysis](chat-2026-05-18-005-refund-flow-analysis.md) | How unfilled orders get refunded across same-chain and cross-chain; frontend elapsed timer | 2026-05-18 |
| 006 | [Bug: Expired vs Refunded UI](chat-2026-05-18-006-refund-ui-bug-expired-vs-refunded.md) | Root cause and fix for refunded orders displaying "Expired"; MTP locktime delay explained | 2026-05-18 |
| 007 | [External SHA256 zk-STARK Prototype](chat-2026-06-11-007-external-sha256-stark-prototype.md) | DevRel-shared SHA256-commitment STARK (`zkstark_pkg` / `bitcoin-cash-proof-bound-p2s`); analysis vs our cross-chain ZK status | 2026-06-11 |

## Deep-Dive Notes

| File | Topic | Date |
|------|--------|------|
| [Fitting Under 10KB (Miden)](fitting-under-10kb-midien.md) | Why a sound BCH STARK verifier blows past the 10 KB script limit (hand-rolled Blake3), and the SHA256-commitment way out | 2026-06-04 |
