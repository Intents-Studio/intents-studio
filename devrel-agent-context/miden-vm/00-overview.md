# Miden VM Integration — Overview
**Created:** May 12, 2026  
**Branch:** `feat/miden-stark` on `github.com/bchIntents/bsc-bch-server`  
**Status:** Build in progress — E2E test pending

---

## Why Miden VM?

The BCH Intents ZK-STARK roadmap uses off-chain proof generation to replace interactive HTLC hash-locks with trustless, non-interactive settlement. The solver generates a cryptographic proof that an EVM transaction occurred, and the BCH covenant verifies it on-chain.

**Two prover engines are in parallel development:**

| | Miden VM (`feat/miden-stark`) | Triton VM (`feat/triton-stark`) |
|---|---|---|
| Proof size | ~33KB | ~90–96KB |
| BCH 100KB fit | Comfortable (67KB headroom) | Tight (<10KB headroom) |
| Trusted setup | None (transparent STARKs) | None (transparent STARKs) |
| Post-quantum | Partially | Yes (fully hash-based) |
| Install on Windows | Possible (`next` branch) | Blocked (`aux.rs` reserved name) |
| Tooling / docs | Better | Harder |
| BCH ethos alignment | Good enough for testnet | Perfect for production |
| **Verdict** | **Stage 1: Chipnet demo** | **Stage 3: Mainnet production** |

**Miden is the fast path.** DevRel ("Adaptive Blocksize Limit") suggested it explicitly:
> *"If you can't fit triton VM — here is quick solution: miden-vm — min proof: ~33KB — It will fit — Its bad for privacy but it will fit until you try with triton VM which is harder but its the best."*

---

## What Miden VM Is

- **Repo:** https://github.com/0xMiden/miden-vm (branch: `next`)
- **Type:** Stack-based zero-knowledge virtual machine
- **Proof system:** STARK-based (FRI polynomial commitments)
- **Hash function:** RPO (Rescue Prime Optimized) / Blake3
- **Field:** Goldilocks (p = 2^64 - 2^32 + 1)
- **Language:** Miden Assembly (`.masm` files)
- **CLI:** `miden-vm prove <program.masm> -i <inputs.json> -p <proof.bin>`

---

## What We Built

The Miden integration lives on `feat/miden-stark` branch and consists of three components:

1. **`miden-programs/evm-verify.masm`** — the Miden Assembly program (the "circuit")
2. **`src/services/StarkProverService.ts`** — TypeScript service that calls `miden-vm prove` via shell
3. **`MOCK_STARK_PROOFS=false`** in `.env` — activates real proof generation

The BCH covenant verifier (`StarkVerifier.cash`) is the remaining on-chain component.

---

## Key Numbers

- Miden proof size: **~33KB**
- BCH transaction limit: **100KB**
- Headroom for tx overhead + covenant script: **67KB**
- Proof generation time (estimate): **2–10 seconds** on modern hardware
- Verification on BCH (post May 15 upgrade): via `OP_BEGIN`/`OP_UNTIL` + BigInt field arithmetic
