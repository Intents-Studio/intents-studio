# ZK-STARK Settlement on BCH — Research & Testing Hub

**Created:** May 11, 2026  
**Updated:** May 13, 2026  
**Status:** Stage 2a Complete — Stage 2b (Full FRI On-Chain) In Progress  
**Goal:** Build and test native ZK-STARK verification contracts on BCH Chipnet using the May 2026 upgrade primitives.

---

## Executive Summary

The Intents Protocol currently uses off-chain relayers to verify cross-chain settlement. The ZK-STARK initiative replaces this trust assumption with **cryptographic mathematical proof** — a Solver generates a compact STARK proof that a cross-chain transaction occurred, and the BCH smart contract **verifies the proof on-chain**, releasing escrowed funds trustlessly.

This document tracks the research, tooling, architecture, and testing progress for this initiative.

---

## Key Technologies

### 1. Triton VM (STARK Engine)
- **Repo:** https://github.com/TritonVM/triton-vm
- **What:** A Turing-complete Virtual Machine that generates and verifies zk-STARKs
- **Version:** v3.0.0 (released May 11, 2026)
- **Language:** 100% Rust
- **Key Properties:**
  - **No Trusted Setup** — unlike SNARKs, purely hash-based (post-quantum secure)
  - **Recursive Verification** — can prove the validity of a proof within another proof
  - **Transparent** — no "toxic waste" or trusted ceremonies
- **ISA:** Custom instruction set with stack-based architecture
- **Crates:** `triton-vm`, `triton-air`, `triton-isa`, `triton-constraint-builder`, `triton-constraint-circuit`
- **Tools:** [Triton TUI](https://github.com/TritonVM/triton-tui) (interactive debugger), [Triton CLI](https://github.com/TritonVM/triton-cli) (prove/verify/profile)
- **Why Triton over Miden:** Miden has smaller proofs but compromises on privacy/trust. Triton is pure transparent cryptography — the only logical choice for BCH's trustless ethos.

### 2. Jump! (Solidity → CashScript Transpiler)
- **URL:** https://jump.layer1.cash/
- **What:** A developer tool that bridges Ethereum and BCH smart contract development
- **Primary Function:** Converts Solidity smart contracts into CashScript (BCH's high-level contract language)
- **Use Case for Us:** Rapidly prototype ZK verification logic by first writing it in Solidity (well-documented ZK verifiers exist), then transpiling to CashScript for BCH deployment
- **Testing:** Can deploy transpiled contracts directly to Chipnet for live testing

### 3. BCH Chipnet (Test Network)
- **What:** BCH's dedicated testnet for the May 2026 upgrade
- **Upgrade Activated on Chipnet:** November 15, 2025 (block 279,792)
- **New Opcodes Available:**
  - `OP_BEGIN` / `OP_UNTIL` — Bounded looping (essential for iterative STARK verification)
  - `OP_DEFINE` / `OP_INVOKE` — Function definition and invocation (modular verification subroutines)
  - `P2S` (Pay-to-Script) — Standardized outputs with increased commitment limits
  - Bitwise operations — Re-enabled for hash/field arithmetic
- **Previous Upgrade (May 2025):** Native BigInts + flexible VM cost accounting (removed rigid opcode limits)
- **Combined Effect:** BigInts + Loops + Functions = Native STARK field arithmetic on BCH

### 4. Supporting BCH Tools
- **Bitauth IDE:** https://ide.bitauth.com — Visual BCH script debugger
- **CashScript:** High-level BCH contract language (compiles to BCH script)
- **Libauth:** Low-level BCH primitives library
- **Chaingraph:** BCH blockchain explorer for chipnet tx inspection

---

## Architecture: How ZK-STARK Settlement Works

```
┌─────────────┐     ┌─────────────┐     ┌──────────────────┐
│   User       │     │   Solver     │     │  BCH Blockchain   │
│   (Intent)   │     │   Network    │     │  (Chipnet/Mainnet) │
└──────┬───────┘     └──────┬───────┘     └────────┬──────────┘
       │                     │                      │
  1. Post Intent             │                      │
  ───────────────────────>   │                      │
       │                     │                      │
  2. Lock BCH in             │                      │
     Escrow Covenant  ───────────────────────────>  │
       │                     │                      │
       │              3. Fill Intent                │
       │                 on Target Chain            │
       │                 (e.g., Solana)             │
       │                     │                      │
       │              4. Generate STARK Proof       │
       │                 via Triton VM              │
       │                 (proves tx occurred)       │
       │                     │                      │
       │              5. Submit 90-96KB             │
       │                 STARK proof ──────────────>│
       │                     │                      │
       │                     │              6. BCH Covenant    
       │                     │                 VERIFIES proof  
       │                     │                 using OP_BEGIN   
       │                     │                 loops + BigInt   
       │                     │                 field arithmetic 
       │                     │                      │
       │                     │              7. Funds released  
       │                     │ <────────────────────│
       │                     │              to Solver          
```

### Future Enhancement: TxV5 Read-Only Inputs
Once TxV5 activates, a Solver can post the 90KB STARK proof **once** as a read-only input, and hundreds of Intent UTXOs can verify that same proof simultaneously with **zero byte overhead per-intent**. Combined with CashToken Cross-Address Aggregation (Quantumroot pattern), a solver can batch-sweep 400+ intents in a single <100KB transaction.

---

## DevRel Context & Validation

The DevRel team ("Adaptive Blocksize Limit") has explicitly validated this roadmap:

1. **Merkle Tree Template:** Provided working `OP_BEGIN`/`OP_UNTIL` Merkle verification script for Chipnet (see `21-devrel-chat-merkle-zkp.md`)
2. **Triton VM Endorsement:** Confirmed Triton over Miden — "cryptographically the best current option"
3. **TxV5 Validation:** Confirmed read-only inputs as "zero overhead ZKP" enabler
4. **Native ZKP Capability:** "The VM is expressive enough that it can express quantum STARK or SNARK ZKP without using outside ones"
5. **ML-KEM768:** Demonstrated quantum-encrypted BCH transactions on Chipnet (tx: `fdd8f62c...`)
6. **Quantumroot:** Confirmed CashToken-based aggregation for solver batch execution

---

## Testing Roadmap

### Phase 1: Environment Setup ✅ COMPLETE
- [x] Install Rust toolchain + Miden VM CLI (v0.24.0 at `/home/antony/.cargo/bin/miden-vm` in WSL)
- [x] Set up Chipnet wallet (mainnet-js TestNetWallet)
- [x] Get Chipnet BCH from faucet
- [x] Verify cashscript can compile and deploy to Chipnet

> Note: Triton VM is the long-term target but deferred. Miden VM was adopted following DevRel advice (see `22-devrel-chat-miden-vm.md`) — real ~33KB proofs without Triton's complex setup. Architecture is identical; only the prover binary changes.

### Phase 2: Basic STARK Proof Generation ✅ COMPLETE
- [x] Write Miden Assembly programs (`evm-verify.masm`, `bch-verify.masm`) for tx hash commitment proofs
- [x] Generate real ~33,995-byte Miden proofs via `StarkProverService.ts`
- [x] Proof pipeline: tx hash → Goldilocks field element → Miden prove → hex blob → sha256(proof)
- [x] `MOCK_STARK_PROOFS=true` toggle for local dev

### Phase 3: BCH Covenant — Stage 2a Commit-Hash Variant ✅ COMPLETE
- [x] `StarkVerifier.cash` — commit-hash variant compiled with cashc 0.12.1
  - Constructor: `bytes20 solverPkh`
  - Claim: `claimWithProof(pubkey, sig, bytes32 proofHash, bytes32 evmTxHash)`
  - Solver-sig gated; deterministic address from solver pkh
- [x] Artifact synced to `bsc-bch-server/src/artifacts/StarkVerifier.json`
- [x] `StarkVerifier.test.ts` — 5/5 tests pass (compilation, address determinism, bytecode, PKH, interface)
- [x] `BCHService.claimStarkCovenant()` — real CashScript tx, no mock
- [x] `deploy_stark_verifier.ts` — funds covenant to 100k sats on Chipnet

### Phase 4: Integration Testing ✅ COMPLETE (Stage 2a)
- [x] `IntentStarkHTLC.sol` deployed to Sepolia (`0x6aE7c527064Cb2A78cA5C42A3B5C77D309a8DF27`)
- [x] Both directions live on testnet with real on-chain txids:
  - BCH→EVM: real Chipnet BCH claim + real Sepolia EVM escrow
  - EVM→BCH: real Sepolia StarkEscrow lock + real BCH direct send + real Sepolia claim
- [x] Full STARK EVM→BCH state machine in `EVMBCHRelayerCore`
- [x] E2E reverse test script `test_zk_stark_swap_reverse.ts`

### Phase 5: Stage 2b — Full FRI On-Chain Verification ⏳ NEXT
- [ ] **BCH FRI Verifier Covenant** (raw BCH Script / CashScript using May 2026 upgrade):
  - `OP_BEGIN`/`OP_UNTIL` for iterative FRI polynomial evaluation
  - BigInt arithmetic for Goldilocks field operations (`p = 2^64 − 2^32 + 1`)
  - `OP_DEFINE`/`OP_INVOKE` for modular hash subroutines
  - Port DevRel Merkle template (`21-devrel-chat-merkle-zkp.md`) to Miden FRI structure
  - Test with Bitauth IDE against real 33KB Miden proof bytes
- [ ] **Miden proof format mapping** — parse binary FRI commitment roots + query layers into BCH opcodes
- [ ] **On-chain Solidity Miden verifier** (Stage 2b EVM) — full `bytes calldata proof` in `claimWithStarkProof`
- [ ] **Triton VM install + integration** (long-term production prover)
- [ ] **TxV5 read-only batch settlement** — one proof, hundreds of intents

### Phase 6: Optimization & Mainnet ⏳ FUTURE
- [ ] Quantumroot CashToken aggregation (400+ intents / single `<100KB` tx)
- [ ] Triton recursive proof compression
- [ ] ML-KEM768 quantum-encrypted intent amounts
- [ ] Nostr transport layer for solver matching
- [ ] Mainnet deployment (after Stage 2b proven on Chipnet)

---

## Key References

| Resource | Link |
|----------|------|
| Triton VM Repo | https://github.com/TritonVM/triton-vm |
| Triton VM Spec | https://triton-vm.org/spec/ |
| Triton CLI | https://github.com/TritonVM/triton-cli |
| Jump! Transpiler | https://jump.layer1.cash/ |
| Bitauth IDE | https://ide.bitauth.com |
| Quantumroot Blog | https://blog.bitjson.com/quantumroot/ |
| Chipnet Chaingraph | https://chipnet.chaingraph.cash |
| ML-KEM768 Chipnet Tx | https://chipnet.chaingraph.cash/tx/fdd8f62cc671d107d1f64c2f52056d7c47f7f034ceb206ec02e63e50b7d8d354 |
| Bitauth Quantumroot Gist | https://ide.bitauth.com/import-gist/60e779f718515b83fb80706e078acdb3 |
| DevRel ZKP Roadmap | `devrel-agent-context/07-zkp-and-2026-roadmap.md` |
| DevRel TxV5 Feedback | `devrel-agent-context/devrel-feedback-txv5-zkp.md` |
| DevRel Merkle ZKP Chat | `devrel-agent-context/21-devrel-chat-merkle-zkp.md` |
| Quantumroot Aggregation | `devrel-agent-context/research-quantumroot-aggregation.md` |
