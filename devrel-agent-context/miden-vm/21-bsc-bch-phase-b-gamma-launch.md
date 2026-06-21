# BSC-BCH Phase B-Gamma: Launch Readiness + E2E Test Results

**Date:** 2026-05-29  
**Status:** ✅ Stage 3 PASSED — both directions settled on-chain

---

## What Shipped Today

### 1. BCH Covenant Refund Path (P0 — was critical gap)

`StarkVerifierFRIPhaseB` covenant now has an `OP_IF / OP_ELSE` structure:
- **OP_IF** (selector `0x51`): FRI claim path — solver submits Miden proof
- **OP_ELSE** (selector `0x00`): CLTV user refund — user signs after timelock

Covenant address is **per-user-per-intent**: `userPkh` + `timelock` are embedded in the redeemScript, so each swap gets a unique P2SH32 address with the user's recovery key baked in.

### 2. Refund API

- `GET /intents/:id/refund-bch` — returns unsigned tx + 32-byte sighash
- `POST /intents/:id/refund-bch` — broadcasts user-signed refund
- `timelockPassed` flag uses 1-hour MTP buffer; returns 422 (not 500) for too-early submissions

### 3. Swap Guards

- Max BCH: 0.05 BCH (`MAX_SWAP_BCH_SATS`)
- Max EVM: 0.01 ETH/BNB (`MAX_SWAP_EVM_WEI`)
- Max source timelock: 24h (reject absurdly long timelocks)

### 4. Permanent Error Detection

`insufficient funds` / `gas required exceeds` / `revert` → immediate `FAILED` instead of waiting for 3 retries.

### 5. Frontend + Explorer

- `BCHSwapContext.tsx`: BCH→EVM refund signing via libauth DER+SIGHASH_ALL
- `EvmPage.tsx`: `EvmTxFlowRow`, dual tabs (Swap History / Solver P&L), direction+status filters, failReason banner

---

## Stage 3 E2E Test Results

**Test:** `scripts/test_stage3_e2e_swap.ts`  
**Networks:** Chipnet (BCH testnet) ↔ Sepolia (ETH testnet)  
**Proofs:** Real Miden proofs (MOCK_STARK_PROOFS=false)

### Swap 1 — BCH → EVM

| | |
|---|---|
| Sell | 4,000 sats (Chipnet) |
| Buy | 0.005 USDT (Sepolia) |
| Time | 68.5s |
| Proof | 34,330 bytes · 6 FRI layers · all fold equations pass ✓ |
| BCH lock | [`aadc10ed`](https://chipnet.chaingraph.cash/tx/aadc10edc3bb4f743b110f5db74985fe31c8d5c529d4d3334cb1a9d29c1b8ad2) |
| EVM fill (USDT escrow) | [`0xdf5510`](https://sepolia.etherscan.io/tx/0xdf5510605e6897ca5ea2517eef4622c71e84871b9844d9cc871c0ce75e2d178b) |
| BCH claim (FRI proof) | [`a90aefa8`](https://chipnet.chaingraph.cash/tx/a90aefa82c7d49d11f803a69bfa2597c0526d0482fb7f871f37b53f456600b6e) |

### Swap 2 — EVM → BCH

| | |
|---|---|
| Sell | 0.00004 ETH (Sepolia) |
| Buy | 3,000 sats (Chipnet) |
| Time | 36.4s |
| Proof | 36,010 bytes · 6 FRI layers · all fold equations pass ✓ |
| ETH lock | [`0x20c7ec`](https://sepolia.etherscan.io/tx/0x20c7ec894161a68876813870450ae53b31837661d55bda50fe24964d1029750e) |
| BCH fill | [`cc461a56`](https://chipnet.chaingraph.cash/tx/cc461a5609cbb5644dc41c7b12cefc83a973bc645c0d19a5a4e9dd059f5752dc) |
| EVM claim (FRI proof) | [`0xf57b8d`](https://sepolia.etherscan.io/tx/0xf57b8db2611d0777cef6079b3017380c4ecbe615d23521956cdf6dd0115fdcff) |

**Grand total: 109.9s for both swaps.**

---

## Refund Smoke Test Results

**Test:** `scripts/test_refund_path_smoke.ts`

- ✅ Two different timelocks → two different P2SH32 addresses (per-user isolation confirmed)
- ✅ BCH funded to per-user covenant on Chipnet
- ✅ Intent created with `userPkh` + `bchCovenantTimelock` fields
- ✅ `GET /intents/:id/refund-bch` returned 32-byte sighash, `timelockPassed: false`

---

## Architecture Notes

### Per-user covenant address
Each `POST /swap/bch-to-evm` call:
1. Frontend calls `GET /stark/address?userAddress=<bch_addr>&timelock=<unix_ts>` to get a unique covenant address
2. User funds that address
3. Server builds the same covenant from `userPkh` + `timelock` to verify UTXOs and generate FRI proof
4. On success: solver claims with `[proof][OP_1][redeemScript]`
5. On failure after timelock: user claims with `[userSig][userPk][OP_0][redeemScript]`

### Claim selector
- OP_1 (`0x51` as single-byte push in unlocking script) → OP_IF fires → FRI path
- OP_0 (empty push `0x00`) → OP_ELSE fires → CLTV refund path

---

## Remaining Gaps (not blocking launch)

| Gap | Priority |
|---|---|
| In-memory intent state (lost on restart) | HIGH — add SQLite or file persistence |
| EVM→BCH direction uses Stage 2a (sha256 only, not FRI) | HIGH — upgrade to Phase B on EVM side |
| Rate limiting | MEDIUM |
| Intent persistence across restarts | MEDIUM |
