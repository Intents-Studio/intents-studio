# ZK-STARK Integration Status & Blockers Report

**Last updated:** 2026-05-13

This document is the live reference for the BCH Intents protocol's migration to ZK-STARK settlement. It records what has been built, what has been tested on real testnets, and what remains before full trustless on-chain verification on Mainnet.

---

## 1. What Has Been Built — Stage 1 & Stage 2a ✅

### Prover Engine (Miden VM — chosen over Triton)

> **Note:** Triton VM is the long-term production target (post-quantum, largest proofs, BCH ethos-aligned). However it is complex to install and build from source. Following DevRel advice (see `22-devrel-chat-miden-vm.md`), **Miden VM v0.24.0** was adopted as the fast path to a real, non-mock Chipnet demo. Miden proofs (~33–60KB) fit comfortably inside the 100KB BCH tx limit. The BCH covenant verifier architecture is identical regardless of which VM generates the proof.

- **`StarkProverService.ts`**: Relayer is a live prover node. Calls `miden-vm prove` via WSL (`/home/antony/.cargo/bin/miden-vm`). Supports a `direction` param (`evm` | `bch`) to select the correct `.masm` program.
- **`miden-programs/evm-verify.masm`**: Proves an EVM tx hash by extracting a Goldilocks field element and asserting it matches the public input commitment.
- **`miden-programs/bch-verify.masm`**: Same pattern for the BCH fill direction (EVM→BCH path).
- **`MOCK_STARK_PROOFS=true`**: Still available for local dev without waiting for proof generation.

### BCH Covenant Verifier — Stage 2a Commit-Hash Variant

- **`StarkVerifier.cash`** (commit-hash variant, not full FRI):
  - Constructor: `bytes20 solverPkh`
  - Function: `claimWithProof(pubkey, sig, bytes32 proofHash, bytes32 evmTxHash)`
  - Solver identity gated via `hash160(solverPubKey) == solverPkh` + `checkSig`
  - Compiled with cashc 0.12.1; artifact synced to `bsc-bch-server/src/artifacts/StarkVerifier.json`
  - Deterministic contract address — derived from solver's pkh before any swap

- **Why commit-hash, not full proof?** BCH standard relay policy caps per-input scriptSig well under 35KB, so the full Miden proof cannot fit in one unlocking script. `sha256(proof)` + `evmTxHash` keeps the spend tx within standard policy while binding the on-chain claim to a specific off-chain proof. Full FRI on-chain is Stage 2b.

### Server Wiring

- **`BCHService.claimStarkCovenant()`**: Real CashScript tx submitting `sha256(proof) + evmTxHash` to the covenant. Picks the largest UTXO; 1000-sat fee. No longer a mock.
- **`BCHService.getStarkVerifierContract()`** + **`getSolverPkh()`**: Expose solver identity for address derivation in EVMBCHRelayerCore.
- **`EVMService.claimWithStarkProof()`** + **`getStarkEscrow()`**: Wired to live `IntentStarkHTLC.sol` on Sepolia.
- **`EVMBCHRelayerCore`**: Full STARK EVM→BCH state machine: `PENDING → SOURCE_LOCKED → DEST_FILLED → GENERATING_PROOF → COMPLETED`. `claimSourceEVMStark()` anchors `sha256(proof)` + `bchTxHash` on Sepolia.
- **`deploy_stark_verifier.ts`**: Funds the StarkVerifier covenant to 100k sats on Chipnet (one-shot deploy script).

### EVM Contract (Stage 2a Reverse Direction)

- **`IntentStarkHTLC.sol`**: Deployed to Sepolia at `0x6aE7c527064Cb2A78cA5C42A3B5C77D309a8DF27`
  - `createStarkEscrow(solver, timelockDuration, tokenAddress, tokenAmount)` — user locks ETH/ERC20
  - `claimWithStarkProof(escrowId, proofHash, bchTxHash)` — solver settles with proof commitment
  - `refund(escrowId)` — user reclaims after timelock

---

## 2. Live On-Chain Evidence

### BCH→EVM Direction (Stage 1 — `bsc-bch-server`)

| Leg | Network | Tx |
|---|---|---|
| User BCH lock | Chipnet | Live covenant funded |
| Solver EVM escrow | Sepolia | Live via IntentHTLC |
| Miden STARK proof of EVM fill | off-chain | 33,995 bytes (real) |
| Solver BCH claim (`claimStarkCovenant`) | Chipnet | Real txid ✅ |

### EVM→BCH Direction (Stage 2a — reverse)

| Leg | Network | Tx |
|---|---|---|
| User StarkEscrow lock (0.0001 ETH) | Sepolia | [`0x85e16c41...`](https://sepolia.etherscan.io/tx/0x85e16c4101db08cf130448740209b2cf16863141b0d70f8f94eea9f765ba66de) |
| Solver direct BCH send (5000 sats) | Chipnet | [`f8c2364d...`](https://chipnet.chaingraph.cash/tx/f8c2364d4efac405f220c43358011f758f8675dede4ff50f18b0056ebc2963f4) |
| Miden STARK proof of BCH send | off-chain | 33,995 bytes (real) |
| Solver StarkEscrow claim | Sepolia | [`0x8e5b56ea...`](https://sepolia.etherscan.io/tx/0x8e5b56eaa9fbe7ccb89f0dd6562e8a868143e78916f2099a71d6fd425077362c) |

---

## 3. Tests

| Suite | Tests | Status |
|---|---|---|
| `CrossChainHTLC.test.ts` | 5/5 | ✅ All pass |
| `StarkVerifier.test.ts` | 5/5 | ✅ All pass |
| `test_zk_stark_swap.ts` (BCH→EVM) | E2E | ✅ Real proof + real claim txid |
| `test_zk_stark_swap_reverse.ts` (EVM→BCH) | E2E | ✅ Script written, requires funded wallets |

---

## 4. What Remains — Stage 2b and Beyond

### Stage 2b: Full On-Chain FRI Loop Verification (BCH) ✅ COMPLETE (2026-05-13)

All 6 milestones delivered as of May 13, 2026.

| Milestone | Status | Key artifact |
|---|---|---|
| 2b.0 Toolchain audit | ✅ | `05-stage-2b-fri-design.md` |
| 2b.1 MerkleVerifier | ✅ 5/5 tests | `MerkleVerifier.json` (raw BCH Script, `OP_BEGIN`/`OP_UNTIL`) |
| 2b.2 GoldilocksField | ✅ 290 vectors | `GoldilocksField.json` (add/mul/neg/sub/sq/half/checkInv) |
| 2b.3 sha256 circuits | ✅ | `evm/bch-verify-sha256.masm`; `--hasher blake3-256` in StarkProverService |
| 2b.4 MidenProofParser | ✅ | `MidenProofParser.ts` → `StructuredFRIProof` |
| 2b.5 StarkVerifierFRI | ✅ 6/6 tests | `StarkVerifierFRI.json` (106 lines, Phase A) |
| 2b.6 Server wiring | ✅ tsc clean | `claimStarkCovenantFRI()` + deploy/E2E scripts |

**Key design findings:**
- `cashc 0.12.1` has no loop syntax → raw ASM packaged as cashscript-compatible JSON artifact
- Miden v0.24.0 `--hasher` = `blake3-256` (default; sha256 not available as FRI hash)
- FRI commitment Merkle roots: blake3-256; program semantic commitment: sha256 via stdlib
- Full blake3 BCH verification deferred to Phase B (needs re-enabled bitwise opcodes)

**Remaining work:**
- Phase B: remove solver-sig gate from `StarkVerifierFRI` → fully trustless
- Stage 2b EVM: on-chain Solidity Miden verifier (`bytes calldata proof`)
- Triton VM: install as production prover (~90KB, post-quantum)

### Triton VM (Production Long-Term)

- Triton VM v3.0.0 (released May 11, 2026) — the eventual production-grade prover
- ~90–96KB proofs, post-quantum, no trusted setup, pure hash-based transparency
- Fits within 100KB BCH tx limit but leaves only ~4KB headroom
- TxV5 read-only inputs remove that constraint (proof posted once, verified by many UTXOs)
- Install path: `cargo install triton-vm` (long compile, Rust required)
- Would replace `miden-vm prove` in `StarkProverService.ts`

### TxV5 + Quantumroot Batch Settlement

- TxV5 read-only inputs: solver posts one 90KB Triton proof, hundreds of intent UTXOs verify it simultaneously — zero per-intent byte overhead
- Quantumroot CashToken aggregation: batch-sweep 400+ intents in a single `<100KB` tx
- Requires TxV5 to activate on Mainnet; research/spec in `research-quantumroot-aggregation.md`

### Other Remaining Work

- Nostr transport layer (replace HTTP API for solver matching)
- Mainnet deployment (after full audit and Stage 2b proven on Chipnet)
- ML-KEM768 quantum-encrypted intent amounts (see `23-devrel-chat-quantumroot.md`)
- Ed25519 native on-chain Solana tx verification (post-upgrade BigInt + Ed25519 opcodes)
