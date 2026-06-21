# Protocol Roadmap: 2026

**Last updated:** 2026-05-13

This document outlines the strategic path for BCH Intents, moving from the current Hackathon MVP to a global, scalable Settlement Layer.

## Phase 1: Mainnet Readiness (Q1–Q2 2026)
*Target: Transitioning the Hackathon MVP into a hardened, production-ready protocol.*

- [x] **Smart Contract Audit:** Implement fixes for `tx.locktime` parsing and UTXO 3rd-party drain vectors.
- [x] **SDK Architecture:** Finalize `@bch-intents/sdk` mono-repo with modular packages.
- [x] **SDK v0.2.0 Published:** Live on npm; docs live; community push underway.
- [ ] **Frontend Finalization:** Polish UI/UX on the primary `bch-intents.vercel.app` interface for CT Swaps and Cross-Chain.
- [ ] **Solver Aggregation V1:** Implement 1inch-style aggregation in the primary Solver Bot to source liquidity from Cauldron as a fallback.
- [ ] **Mainnet Deployment:** Deploy covenants to BCH Mainnet and initiate the initial liquidity pool (MUSD/BCH).

## Phase 2: Ecosystem Integration (Q2–Q3 2026)
*Target: Expanding the "Shared Liquidity" moat by onboarding 3rd-party frontends and professional solvers.*

- [ ] **Private SDK Beta:** Onboard 2-3 key BCH Wallets (e.g., Selene, Paytaca) to integrate the Swaps SDK natively.
- [ ] **Frontend Fee Economics:** Enable and test covenant-enforced "Frontend Fees" to allow wallets to monetize order flow.
- [ ] **Professional Solver Onboarding:** Pitch the SDK to existing cross-chain Market Makers (THORChain/CoW nodes) highlighting the JIT capital efficiency.
- [ ] **Public SDK Release:** Open the SDK repo for public consumption alongside comprehensive Docusaurus documentation.

## Phase 3: The DEX Evolution (Q3 2026)
*Target: Transitioning from an Aggregator heavily reliant on Cauldron to a primary liquidity source.*

- [ ] **Native Solver Pools:** Deploy dedicated solver inventory pools (MUSD/BCH/PUSD) to capture the full spread without paying 3rd-party AMM fees.
- [ ] **Token Agnostic Settlement:** Ensure the Relayer and Solver can natively handle any CashToken via dynamic price oracles.
- [ ] **Stablecoin Basket Support:** Prepare the system for "FundTokens" or multi-peg algorithmic stablecoins to diversify risk.

## Phase 4: ZKP Scalability & TxV5 (Q2 2026 → Ongoing)
*Target: Achieving zero-byte overhead for cross-chain settlement via mathematical trustlessness.*

> Stage 1 and Stage 2a are complete as of May 13, 2026. See `zk-stark-chipnet/zk-integration-status.md` for full details.

### ✅ Stage 1 — Miden STARK Proving Pipeline (BCH→EVM direction)
- [x] **Miden VM v0.24.0** installed (WSL). Real ~33,995-byte proofs generated in `StarkProverService.ts`.
- [x] **`evm-verify.masm`** + **`bch-verify.masm`** Miden programs for tx hash commitment proofs.
- [x] **BCH→EVM STARK E2E live** on Chipnet + Sepolia with real on-chain txids.

### ✅ Stage 2a — EVM→BCH Reverse STARK Direction (commit-hash)
- [x] **`StarkVerifier.cash`** compiled (cashc 0.12.1) — commit-hash variant; `(bytes32 proofHash, bytes32 evmTxHash)` claim args; solver-sig gated.
- [x] **`IntentStarkHTLC.sol`** deployed to Sepolia (`0x6aE7c527064Cb2A78cA5C42A3B5C77D309a8DF27`).
- [x] **`BCHService.claimStarkCovenant()`** — real CashScript tx, no mock.
- [x] **`EVMBCHRelayerCore`** STARK EVM→BCH state machine complete.
- [x] **`StarkVerifier.test.ts`** 5/5 passing. E2E reverse test script written.
- [x] **`deploy_stark_verifier.ts`** — funds StarkVerifier covenant to 100k sats on Chipnet.

### ✅ Stage 2b — Full On-Chain FRI Loop Verification (BCH) — COMPLETE (2026-05-13)
- [x] **2b.0 Toolchain audit** — cashc 0.12.1 no loop syntax; libauth OP_BEGIN/OP_UNTIL confirmed; design doc locked.
- [x] **2b.1 MerkleVerifier** — `OP_BEGIN`/`OP_UNTIL` Merkle path verifier; 5/5 tests; artifact at `MerkleVerifier.json`.
- [x] **2b.2 GoldilocksField** — `p = 2^64−2^32+1`; add/mul/neg/sub/sq/half/checkInv; 290 vectors + 18 edge cases.
- [x] **2b.3 Miden sha256 circuits** — `evm/bch-verify-sha256.masm`; `StarkProverService` explicit `--hasher blake3-256`.
- [x] **2b.4 MidenProofParser** — binary proof → `StructuredFRIProof`; heuristic blake3 root + Goldilocks extraction.
- [x] **2b.5 StarkVerifierFRI** — Phase A covenant: `OP_BEGIN/OP_UNTIL` + `OP_SHA256` Fiat-Shamir + `OP_MUL/OP_MOD` fold; 6/6 tests.
- [x] **2b.6 Server wiring** — `claimStarkCovenantFRI()`, deploy script, E2E test; TypeScript clean.
- [ ] **Phase B** — Remove solver-sig gate after audit (fully trustless covenant).
- [ ] **Stage 2b EVM** — Solidity Miden STARK verifier; full `bytes calldata proof` in `claimWithStarkProof`.
- [ ] **Triton VM** — install + integrate as production prover (replaces Miden; ~90KB proofs, post-quantum).

### ⏳ Stage 3 — TxV5 + Quantumroot Batch Settlement
- [ ] **TxV5 Read-Only Aggregation:** One proof, hundreds of intents verified simultaneously at zero per-intent overhead.
- [ ] **Quantumroot CashToken batch sweep:** 400+ intents in a single `<100KB` tx.
- [ ] **Agentic Intents:** Fully autonomous AI agent cross-chain trade execution.
- [ ] **ML-KEM768 quantum-encrypted amounts** on Chipnet.
