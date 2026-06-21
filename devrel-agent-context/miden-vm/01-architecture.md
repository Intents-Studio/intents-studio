# Miden VM Integration — Architecture

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                        bsc-bch-server                                │
│                                                                      │
│  ┌─────────────────┐    ┌──────────────────┐    ┌────────────────┐  │
│  │  EVMBCHRelayer  │───▶│ StarkProverService│───▶│  miden-vm CLI  │  │
│  │  (state machine)│    │  (TypeScript)     │    │  (Rust binary) │  │
│  └────────┬────────┘    └──────────────────┘    └───────┬────────┘  │
│           │                                             │            │
│           │ claimStarkCovenant()                        │ ~33KB      │
│           ▼                                             │ proof.bin  │
│  ┌─────────────────┐                                   │            │
│  │   BCHService    │◀──────────────────────────────────┘            │
│  │  (mock for now) │                                                 │
│  └─────────────────┘                                                 │
└─────────────────────────────────────────────────────────────────────┘
          │                              │
          ▼                              ▼
   BCH Chipnet                     Sepolia / BSC
   (HTLC / covenant)               (IntentHTLC.sol)
```

---

## Component Breakdown

### 1. EVMBCHRelayerCore (State Machine)
**File:** `src/services/EVMBCHRelayerCore.ts`

Drives intents through these states for the STARK flow:
```
PENDING
  └─▶ SOURCE_LOCKED     (BCH covenant deployed by user)
        └─▶ DEST_FILLED      (solver pays on EVM)
              └─▶ GENERATING_PROOF  (Miden proof being computed)
                    └─▶ COMPLETED       (BCH claimed using proof)
                    └─▶ FAILED          (proof or claim error)
```

When `DEST_FILLED` is detected, the relayer calls:
```typescript
this.starkProver.generateProof(intent.destFillTx, intent.id)
  .then(proof => this.claimSourceBCH(intent))
```

The proof hex is stored in `intent.secret` and passed to `BCHService.claimStarkCovenant()`.

---

### 2. StarkProverService
**File:** `src/services/StarkProverService.ts`

Responsible for calling the Miden VM CLI and returning the proof as a hex string.

**Key logic:**
```
evmTxHash (32-byte hex)
    │
    ▼ derive Goldilocks field element
    │  rawHex = first 8 bytes of hash
    │  txHashFelt = BigInt(rawHex) % GOLDILOCKS_MOD
    │
    ▼ write inputs.json
    │  { operand_stack: [txHashFelt], advice_stack: [txHashFelt] }
    │
    ▼ shell exec
    │  miden-vm prove evm-verify.masm -i inputs.json -p proof.bin
    │
    ▼ read proof.bin → hex string (~33KB)
    │
    ▼ return to relayer
```

**Windows/WSL bridge:**
```typescript
// Windows Node.js → WSL binary
this.midenBin = 'wsl miden-vm'

// Convert Windows paths to /mnt/c/... for WSL
function toWslPath(winPath): string {
    return winPath.replace(/\\/g, '/').replace(/^([A-Za-z]):/, '/mnt/$1')
}
```

---

### 3. evm-verify.masm (The Circuit)
**File:** `miden-programs/evm-verify.masm`

The Miden Assembly program defines what is being proven. Current Stage 1 PoC:

```
Public input  (operand_stack): txHashFelt — 8 bytes of evmTxHash as u64
Secret input  (advice_stack):  txHashFelt — solver's private witness

Program:
  adv_push.1   ← load secret from advice stack
  assert_eq    ← prove secret == public commitment
```

This generates a real STARK proof. The proof verifies that the solver knows a value matching the public hash commitment — a valid cryptographic witness.

**Stage 2 upgrade** (post-BCH May 15 upgrade): replace with full EVM Merkle-Patricia trie receipt inclusion proof using Keccak256 inside Miden Assembly.

---

### 4. BCHService — claimStarkCovenant (Still Mocked)
**File:** `src/services/BCHService.ts`

```typescript
async claimStarkCovenant(contractAddress: string, starkProof: string): Promise<string> {
    // MOCK: returns mock_stark_tx_id_${Date.now()}
    // TODO: instantiate StarkVerifier.cash on Chipnet
    //       pass the 33KB proof as unlocking argument
    //       BCH covenant verifies via OP_BEGIN/OP_UNTIL loops
}
```

This is the final piece. Until `StarkVerifier.cash` is deployed on Chipnet, the BCH settlement is simulated. The proof is REAL — the on-chain verification is not yet.

---

## Data Flow: Full E2E (Stage 1)

```
[User]                [bsc-bch-server]              [Miden VM]         [Chains]
  │                         │                           │                  │
  │── POST /swap/bch-to-evm ▶│                           │                  │
  │                         │── lock BCH Chipnet ───────────────────────▶  │
  │                         │                           │           BCH locked
  │                         │── fill on Sepolia ────────────────────────▶  │
  │                         │                           │           EVM filled
  │                         │── generateProof() ───────▶│                  │
  │                         │                           │◀─ compile circuit │
  │                         │                           │◀─ run VM          │
  │                         │◀── ~33KB proof ───────────│                  │
  │                         │                           │                  │
  │                         │── claimStarkCovenant() ──▶│ (MOCKED)         │
  │                         │◀── mock_tx_id ────────────│                  │
  │                         │                           │                  │
  │◀── COMPLETED ───────────│                           │                  │
```

---

## File Map

```
bsc-bch-server/
├── miden-programs/
│   └── evm-verify.masm          ← Miden circuit (Stage 1 PoC)
├── triton-programs/
│   └── evm-verify.tasm          ← Triton circuit (Stage 3, unchanged on main)
├── src/services/
│   ├── StarkProverService.ts    ← Miden CLI wrapper
│   ├── EVMBCHRelayerCore.ts     ← State machine (unchanged)
│   └── BCHService.ts            ← claimStarkCovenant() still mocked
└── .env
    └── MOCK_STARK_PROOFS=false  ← set this to activate real proofs
```
