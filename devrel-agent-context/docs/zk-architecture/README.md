# ZK-STARK Settlement Integration Guide

Welcome to the **BCH Intents STARK Settlement Layer** documentation. This guide explains how the protocol leverages Zero-Knowledge (ZK-STARK) proofs to enable trustless, atomic cross-chain swaps between EVM networks (e.g., Sepolia) and Bitcoin Cash (Chipnet), removing the need for traditional HTLC secret polling.

## 🚀 Overview

The intent protocol allows users to declare their desired cross-chain outcome. Our solvers fulfill these intents. With our new ZK-STARK integration:
1. **User Locks BCH:** The user locks tBCH in a highly optimized CashScript covenant (`StarkVerifier.cash`).
2. **Solver Fills EVM:** The solver sends ETH/USDT to the user on the destination EVM chain.
3. **Proving Execution:** The solver generates a cryptographic STARK proof (via Triton VM) proving the EVM transaction occurred.
4. **Trustless Sweep:** The solver submits the proof to the BCH covenant, unlocking the funds trustlessly.

---

## 🛠️ Prerequisites for Solvers

To run the full prover engine locally, solvers must operate a "heavy" node.

1. **Rust Toolchain:** Required to build and run the Triton VM prover.
   ```bash
   curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
   ```
2. **Triton CLI:** Used to generate the STARK proofs from `.tasm` programs.
   ```bash
   cargo install triton-cli
   ```
3. **Node.js (v18+):** To run the `bsc-bch-server` daemon.

> **Note for Testing:** You can bypass the local Triton VM execution during E2E tests by setting `MOCK_STARK_PROOFS=true` in your `.env`.

---

## 🧠 Architecture Components

### 1. The Prover Engine (`StarkProverService.ts`)
Located in `src/services/StarkProverService.ts`. 
This service is triggered automatically when the `EVMBCHRelayerCore` detects that the destination EVM transaction has been confirmed (`DEST_FILLED` state). It wraps the `triton-cli` to securely generate the STARK proof of the EVM transaction hash.

### 2. The Triton Assembly (`evm-verify.tasm`)
Located in `triton-programs/evm-verify.tasm`.
This is the raw Triton VM assembly code. It reads the EVM transaction hash as public input and verifies the transaction receipt's Merkle path.

### 3. The On-Chain Covenant (`StarkVerifier.cash`)
Located in `contracts-bch-crosschain/contracts/StarkVerifier.cash`.
Using the new BCH May 2026 upgrade opcodes (`OP_BEGIN`, `OP_UNTIL`) and native BigInt support, this CashScript contract verifies the FRI polynomial layers of the STARK proof natively on Bitcoin Cash.
*(Note: We use the **Jump! Transpiler** to convert standard Solidity STARK verifiers into CashScript.)*

---

## 💻 Running the E2E Test

We provide a comprehensive end-to-end test script that simulates a user locking BCH, notifying the API, and watching the solver automate the fill, proof generation, and settlement.

### Setup
Ensure your `.env` is configured with test wallets:
```env
PORT=3005
EVM_RPC_URL=https://ethereum-sepolia-rpc.publicnode.com
TEST_USER_EVM_KEY=your_private_key
TEST_USER_BCH_WIF=your_bch_wif
MOCK_STARK_PROOFS=true # Set to false to run the real triton-cli prover
```

### Execution
Start the relayer daemon:
```bash
npm run dev
```

In a separate terminal, run the STARK E2E test:
```bash
npm run test:stark
```

### Expected Output
You should observe the state machine transition through the following phases:
1. `PENDING`
2. `SOURCE_LOCKED`
3. `DEST_FILLED` (Solver has sent EVM funds)
4. `GENERATING_PROOF` (Solver is proving the EVM transaction)
5. `COMPLETED` (Proof submitted to BCH, funds claimed)

---

## 🔗 Repository Links

- **Relayer Core:** `bsc-bch-server/src/services/EVMBCHRelayerCore.ts`
- **Prover Service:** `bsc-bch-server/src/services/StarkProverService.ts`
- **STARK Assembly:** `bsc-bch-server/triton-programs/evm-verify.tasm`
- **E2E Test:** `bsc-bch-server/scripts/test_zk_stark_swap.ts`
- **BCH Covenant:** `contracts-bch-crosschain/contracts/StarkVerifier.cash`

## Next Steps
For deep dives into Triton VM optimization and Jump! transpilation, check the `devrel-agent-context/zk-stark-chipnet/` documentation directory.
