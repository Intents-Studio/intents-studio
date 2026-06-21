# Quantumroot Pattern — UTXO Aggregation for Intent Settlement

Reference: https://blog.bitjson.com/quantumroot/
Author: Jason Dreyzehner (bitjson)
Date noted: May 12, 2026

---

## What Quantumroot Is

A BCH vault system using SHA256-only quantum-safe cryptography (LM-OTS, RFC 8554). The cryptographic scheme is secondary to us — what matters is the **on-chain aggregation pattern** it demonstrates.

Jason proved that:
1. A ZK verifier can be fully expressed in BCH Script
2. Multiple UTXOs can reference a single proof via covenant introspection
3. 400+ unique addresses / 800+ inputs can be swept in a single 100KB BCH transaction

---

## The Introspection Spend Pattern (Critical for Solvers)

This is the pattern that makes batch solver settlement economically viable.

### How it works

```
Transaction structure:
┌─────────────────────────────────────────────────────────┐
│ Input 0 (Leaf Spend / Primary):                         │
│   unlocking: <full_stark_proof_33KB> <signature>        │
│   locking:   StarkVerifier.cash covenant                │
│                                                         │
│ Input 1 (Introspection Spend):                          │
│   unlocking: <0>   ← just the index of Input 0         │
│   locking:   same StarkVerifier.cash covenant           │
│                                                         │
│ Input 2 (Introspection Spend):                          │
│   unlocking: <0>                                        │
│                                                         │
│ ... Input 399 (Introspection Spend):                    │
│   unlocking: <0>                                        │
└─────────────────────────────────────────────────────────┘
```

The locking script for Introspection Spend inputs verifies:
1. The referenced input (`OP_ROLL` / `OP_UTXOBYTECODE`) has the same covenant bytecode
2. That input is a Leaf Spend (carries the full proof)
3. Prevents two Introspection Spends pointing at each other (circular bypass)

### Size economics

| Input type | Overhead | Unlocking script |
|---|---|---|
| P2PKH (baseline) | 41 bytes | ~100 bytes |
| Leaf Spend (proof carrier) | 41 bytes | ~33,850 bytes (33KB proof) |
| Introspection Spend | 41 bytes | **~71 bytes** |

For 400-intent batch:
```
1 Leaf Spend:           33,850 bytes
399 Introspection:      399 × 71 = 28,329 bytes
Transaction overhead:   ~500 bytes
─────────────────────────────────────────────────
Total:                  ~62,679 bytes  (63% of 100KB limit)
```

One proof. 400 intents settled. Per-intent amortized cost: **~157 bytes** instead of 33KB each.

---

## The CashToken Cross-Address Aggregation Layer

For intents spanning *different* solver addresses (e.g., solver key rotation, multi-sig):

```
Quantum Lock address (holds coordination token)
         │
         ▼
   Token moves to new address
         │
   Single quantum signature authorizes:
         ├── Address A UTXOs (e.g., 100 intents)
         ├── Address B UTXOs (e.g., 150 intents)
         └── Address C UTXOs (e.g., 150 intents)
```

The CashToken commitment carries the authorization proof. No per-address proof needed.

Applied to our protocol: a solver running multiple wallet keys can batch-settle intents across all of them with a single STARK proof submission.

---

## ZK Verifier On-Chain: Confirmed Feasible

Key point from devrel chat (May 12, 2026):
> "Jason have demonstrated that zkp verifer can fully be expressed on chain"

The opcodes shown:
```
OP_DEPTH OP_1SUB OP_IFDUP OP_IF
  OP_ROLL OP_NEGATE OP_2DUP OP_DEFINE OP_DROP ...
OP_ELSE
  OP_DUP OP_UTXOBYTECODE ...
OP_ENDIF
```

This is the routing logic: `OP_IF` branch handles the Leaf Spend (executes ZK verifier), `OP_ELSE` branch handles Introspection Spend (just checks the sibling input index).

The ZK verifier loop itself uses `OP_BEGIN` / `OP_UNTIL` for the FRI Merkle path iteration — the same loops that activated on Chipnet Nov 15, 2025.

---

## Three ZK VM Contenders (as of May 2026)

| VM | Proof Size | BCH Fit | Status |
|---|---|---|---|
| **Miden** | ~33KB | ✅ Comfortable | Our Stage 1 (working now) |
| **Triton** | ~90KB (shrinking) | ⚠️ Tight | Our Stage 3 (production) |
| **StarkWare** | Larger | ❌ Likely over 100KB | EVM-focused, not BCH-native |

Triton is "UTXO native" per devrel — this likely means Triton's proof structure has properties that map better to UTXO-based verification loops.

---

## How This Changes Our Stage 2 Plan

Previously: deploy a simple `StarkVerifier.cash` that verifies one proof per UTXO.

Now (updated plan):

**Stage 2a** — Single-UTXO verifier (original plan, still valid as first step)
- Deploy covenant that verifies one Miden proof
- Confirm BCH `OP_BEGIN` loop can verify FRI polynomial commitments

**Stage 2b** — Quantumroot aggregation (add this)
- Add Introspection Spend path to the covenant
- Solver batches 400 intents → submits 1 proof → sweeps all UTXOs
- Per-intent settlement cost drops from 33KB → ~157 bytes (amortized)

**Stage 3** — Triton + cross-address aggregation
- Triton proof replaces Miden proof in the Leaf Spend
- CashToken layer enables multi-address sweeps
- Full solver batch economics unlocked

---

## Resources

- Quantumroot post: https://blog.bitjson.com/quantumroot/
- CashAssembly IDE: https://ide.bitauth.com
- Chipnet Chaingraph: https://chipnet.chaingraph.cash
- DevRel Merkle verifier template: `devrel-agent-context/21-devrel-chat-merkle-zkp.md`
- Our current Miden Stage 1: `bsc-bch-server/src/services/StarkProverService.ts`
