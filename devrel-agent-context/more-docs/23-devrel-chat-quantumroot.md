# DevRel Chat: Quantumroot — ZK Verifier On-Chain + UTXO Aggregation
**Date:** May 12, 2026
**Topic:** On-chain ZK verifier feasibility on BCH, ZK VM contenders, and Jason Dreyzehner's Quantumroot pattern for UTXO aggregation.

## Chat Log

**[5/12/2026 3:52 PM] Adaptive Blocksize Limit:**
The verifier can live on a chain its the proverbial that is off chain with fitted proof

**[5/12/2026 3:54 PM] Adaptive Blocksize Limit:**
There are three main Contenders here

Triton VM the best they keep lowering their proof size and utxo native

Medain

Then starkware

Median has the lowest size

**[5/12/2026 3:56 PM] Adaptive Blocksize Limit:**
Jason have demonstrated that zkp verifer can fully be expressed on chain

**[5/12/2026 3:59 PM] Adaptive Blocksize Limit:**
OP_DEPTH OP_1SUB OP_IFDUP OP_IF
  OP_ROLL OP_NEGATE OP_2DUP OP_DEFINE OP_DROP ...
OP_ELSE
  OP_DUP OP_UTXOBYTECODE ...
OP_ENDIF

**[5/12/2026 4:00 PM] Adaptive Blocksize Limit:**
https://blog.bitjson.com/quantumroot/

**[5/12/2026 4:01 PM] Antony | bchintents:**
Reading now. This is the pattern we need for the solver aggregation layer — the Quantumroot cross-address aggregation via CashTokens maps directly to our multi-intent batch settlement. 400+ intents in a single BCH tx is exactly the endgame we discussed for solver profitability at scale.

The key insight for us: the ZK verifier doesn't need to live in each individual UTXO's unlocking script. The "Introspection Spend" pattern — where secondary UTXOs just point at a primary input that carries the proof — means we can sweep hundreds of intent UTXOs against a SINGLE proof submission. That's the TxV5 read-only input model, but achievable today with covenant introspection.

## Key Takeaways

### 1. The ZK verifier CAN live fully on-chain
Jason demonstrated a complete ZK verifier expressed in BCH Script using:
- `OP_BEGIN` / `OP_UNTIL` loops for FRI verification
- `OP_DEFINE` / `OP_INVOKE` for reusable verification functions
- BigInt arithmetic for Goldilocks field operations
- `OP_UTXOBYTECODE` introspection for aggregation

The proof is off-chain data (33–90KB passed as unlocking script argument). The *verifier logic* lives in the covenant locking script.

### 2. Three ZK VM Contenders (as of May 2026)

| VM | Proof Size | Notes |
|---|---|---|
| **Miden** | ~33KB | Lowest size, Goldilocks field, good tooling |
| **Triton** | ~90KB (and shrinking) | Best cryptography, UTXO-native, post-quantum |
| **StarkWare** | Larger | Production-grade, EVM-focused |

DevRel endorses Triton as best long-term. Miden is pragmatic path (our current Stage 1).

### 3. Quantumroot Aggregation Pattern
The critical pattern for our solver economics:
- **Primary input**: carries the full STARK proof (~33KB)
- **Secondary inputs**: just a 1-byte index pointing to the primary
- **Result**: 400+ intent UTXOs verified against 1 proof in 1 transaction

This is directly applicable to batch intent settlement.
