# Miden VM Integration — Flows & Diagrams

---

## Flow 1: Intent State Machine (STARK Path)

```
User creates swap intent
        │
        ▼
┌───────────────┐
│   PENDING     │  Intent posted to solver via API
└───────┬───────┘
        │ Solver detects BCH covenant locked
        ▼
┌───────────────┐
│ SOURCE_LOCKED │  tBCH locked in covenant on Chipnet
└───────┬───────┘
        │ Solver fills on EVM (pays ETH/USDT to user)
        ▼
┌───────────────┐
│  DEST_FILLED  │  EVM tx confirmed on Sepolia/BSC
└───────┬───────┘
        │ StarkProverService.generateProof(evmTxHash)
        ▼
┌─────────────────────┐
│  GENERATING_PROOF   │  miden-vm prove running (2–10s)
│                     │  Produces ~33KB proof.bin
└───────┬─────────────┘
        │ BCHService.claimStarkCovenant(address, proofHex)
        ▼
┌───────────────┐         ┌──────────────┐
│   COMPLETED   │         │    FAILED    │
│  Solver paid  │         │ Proof error  │
└───────────────┘         └──────────────┘
```

---

## Flow 2: Proof Generation Detail

```
evmTxHash: "0xabc123def456..."
       │
       ▼
1. Derive Goldilocks field element
   rawHex  = first 8 bytes = "abc123def456..."
   felt    = BigInt(rawHex) mod (2^64 - 2^32 + 1)
   e.g.    = "12376541982734019"
       │
       ▼
2. Write inputs.json
   {
     "operand_stack": ["12376541982734019"],  ← public
     "advice_stack":  ["12376541982734019"]   ← secret witness
   }
       │
       ▼
3. Execute miden-vm prove
   miden-vm prove evm-verify.masm
            -i inputs.json
            -p proof.bin
       │
       ▼
4. evm-verify.masm runs inside VM:
   ┌─────────────────────────┐
   │ Stack init: [12376...]  │ ← from operand_stack
   │                         │
   │ adv_push.1              │ ← loads secret from advice_stack
   │ Stack: [12376..., 12376...]
   │                         │
   │ assert_eq               │ ← verifies equality
   │ Stack: []               │
   │                         │
   │ Execution SUCCEEDS ✓    │
   └─────────────────────────┘
       │
       ▼
5. FRI polynomial commitment computed
   Merkle commitments over execution trace
   Query phase + proof of work
       │
       ▼
6. proof.bin written (~33KB)
   Read → hex string → stored in intent.secret
```

---

## Flow 3: Current vs Future Settlement

### Stage 1 — Now (Miden PoC, mock BCH claim)
```
Solver                    BCH Covenant              EVM Chain
  │                           │                        │
  │── generate Miden proof ──▶│                        │
  │◀── ~33KB proof ───────────│                        │
  │                           │                        │
  │── fill on EVM ────────────────────────────────────▶│
  │                           │                        │
  │── claimCovenant(proof) ──▶│  ← MOCKED              │
  │◀── mock_tx_id ────────────│                        │
  │                           │                        │
✅ Pipeline proven, proof is REAL, settlement is mocked
```

### Stage 2 — Near term (Real BCH on-chain verification)
```
Solver                    BCH StarkVerifier.cash     EVM Chain
  │                           │                        │
  │── fill on EVM ────────────────────────────────────▶│
  │                           │                        │
  │── generate Miden proof ──▶│                        │
  │◀── ~33KB proof ───────────│                        │
  │                           │                        │
  │── submit 33KB proof ─────▶│                        │
  │   (BCH tx unlocking arg)  │                        │
  │                           │── OP_BEGIN loop ───────│
  │                           │   verify FRI proof     │
  │                           │── OP_UNTIL ────────────│
  │                           │                        │
  │◀── tBCH released ─────────│                        │
  │                           │                        │
✅ Fully trustless. No hash-locks. No interactive steps.
```

### Stage 3 — Production (Triton VM, post-quantum)
```
Same as Stage 2 but:
  - ~90KB Triton proof (no trusted setup, post-quantum)
  - Full EVM Merkle-Patricia receipt inclusion proof
  - TxV5 read-only inputs: one proof → 400+ intent UTXOs verified
  - CashToken aggregation: solver batch-sweeps all intents in one tx
```

---

## Flow 4: BCH StarkVerifier Covenant (Stage 2 target)

Based on DevRel's working OP_BEGIN/OP_UNTIL Merkle verifier template:

```
BCH Script (StarkVerifier.cash) pseudocode:

UNLOCK: <33KB Miden proof bytes>

LOCK:
  <FRI_ROOT>        ← committed in covenant at deploy time
  
  OP_BEGIN
      # FRI query phase: verify Merkle path at each query point
      OP_SWAP <33> OP_SPLIT
      OP_SWAP <32> OP_SPLIT
      <3> OP_ROLL OP_SWAP
      OP_IF OP_SWAP OP_ENDIF
      OP_CAT OP_SHA256
      OP_OVER <0> OP_EQUAL
  OP_UNTIL
  
  OP_NIP
  <FRI_ROOT> OP_EQUALVERIFY   ← root matches committed value
  
  <0> OP_INVOKE               ← call modular verification subroutine
```

This pattern is directly derived from the DevRel Voidify Merkle tree script
(confirmed working on Chipnet, May 9, 2026 — see `21-devrel-chat-merkle-zkp.md`).
