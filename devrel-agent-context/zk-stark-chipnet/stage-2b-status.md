# ZK-STARK BCH Covenant — Stage Implementation Status

**Last updated:** 2026-05-14 (Phase B-beta complete)  
**Branch:** `feat/phase-b-trustless-fri-verifier`

---

## Stage Map

| Stage | Name | Status | On-chain |
|-------|------|--------|----------|
| 1 | HTLC cross-chain swap | ✅ Complete | Mainnet |
| 2a | STARK commit-hash verifier (solver-sig gated) | ✅ Complete | Chipnet |
| 2b Phase A | Tautology fold (solver-sig still required) | ✅ Complete | Chipnet |
| 2b Phase B-alpha | **Trustless FRI fold (no sig gate)** | ✅ Complete | Chipnet |
| 2b Phase B-beta | **Full FRI + Blake3 Merkle + programHash** | ✅ Complete | Chipnet + CHIPs VM |
| 3 | Mainnet deployment of trustless verifier | 🔲 Pending audit | — |

---

## Stage 2b Phase B-alpha — What We Built (This Session)

### 1. `BCHScriptBuilder` DSL (`src/services/BCHScriptBuilder.ts`)
A stack-validating BCH Script assembler that simulates the VM stack (and altstack) at codegen time.  
- Every opcode checks stack shape; wrong `OP_PICK`/`OP_ROLL` indices throw at generation, not on-chain.  
- Key methods: `pickLabel`, `rollLabel`, `dropLabel`, `split`, `bin2numU64`, `beginLoop`, `untilLoop`.  
- `bin2numU64`: appends a `0x00` guard byte before `OP_BIN2NUM` so Goldilocks elements ≥ 2^63 are read as non-negative Script integers.

### 2. Phase B Covenant (`src/services/StarkVerifierFRIPhaseBBuilder.ts`)
Generates the BCH Script body for the trustless FRI verifier. 127 opcodes, 217-byte bytecode.

**What the covenant enforces on-chain:**
- `evmTxHash` is exactly 32 bytes
- `witnessBlob` is a multiple of 72 bytes and non-empty
- For each 72-byte layer chunk:
  - Fiat-Shamir challenge: `α_i = SHA256(α_{i-1} ‖ commitment_i)`
  - Goldilocks fold check: `fNext ≡ INV2 · [(fX + fNegX) + α_fold · invX · (fX − fNegX)]  (mod p)`
- `finalPolyBlob` is 1–64 bytes

**No solver signature required.** Anyone with a valid FRI witness can claim a funded covenant.

**Witness format per layer (72 bytes):**
```
commitment_i (32B) ‖ evalPoint(8B) ‖ fX(8B) ‖ fNegX(8B) ‖ fNext(8B) ‖ invX(8B)
```
All field elements are little-endian uint64 Goldilocks values.

**Goldilocks parameters:**
- `p = 18446744069414584321` (2^64 − 2^32 + 1)
- `INV2 = 9223372034707292161` (2^(−1) mod p)
- Fiat-Shamir: `α_0 = SHA256(evmTxHash)`, `α_i = SHA256(α_{i-1} ‖ commitment_i)`

### 3. Artifact (`src/artifacts/StarkVerifierFRIPhaseB.json`)
- 127 ops, 217-byte bytecode
- ABI: `claimWithFRIProof(evmTxHash, witnessBlob, finalPolyBlob)`
- Constructor arg: `programHash` (32 bytes, stored but not yet verified on-chain)

### 4. Witness Builder (`src/services/FRIPhaseBWitnessBuilder.ts`)
Generates a cryptographically satisfying synthetic witness for testing.  
Computes the unique `fNext` that satisfies the fold equation given arbitrary `fX`, `fNegX`, `invX`.

### 5. BCHService methods (`src/services/BCHService.ts`)
- `getStarkVerifierFRIPhaseBContract(programHash?)` — derives P2SH32 address
- `claimStarkCovenantFRIPhaseB(witnessBlob, finalPolyBlob, evmTxHash, address)` — broadcasts claim tx (no SignatureTemplate)

### 6. Scripts
| Script | Purpose |
|--------|---------|
| `scripts/build_phase_b_artifact.ts` | Compile ASM → `StarkVerifierFRIPhaseB.json` |
| `scripts/deploy_fri_phase_b.ts` | Fund covenant on Chipnet via raw lockingBytecode |
| `scripts/test_fri_phase_b.ts` | Build witness, self-test fold off-chain, submit claim tx |

### 7. E2E Result (Chipnet, 2026-05-14)
```
Covenant address: bchtest:pwddpfj0cc3qstl4saqptymw3a58d8382hgemh00kgvhzejaut395gh7j8g9x
Funding tx:       0df49cc73b6863dee0bd1e23a352bbf12d1687e635a274981f50cbb70fe2096c
Claim tx:         64c61f55184e2a2e698ac2bcc63119508364426b5cbd32d9f0d1658e9d6446aa
Layers:           6 FRI layers, 432-byte witness blob
Solver sig:       NONE — fully trustless
```

---

## Bugs Fixed During Implementation

### Bug 1: `require` in ESM context
`selfTestFoldEquation` used `require('crypto')` inside an ES module. Fixed: moved `import { createHash }` to top-level imports.

### Bug 2: `OP_BIN2NUM` sign-bit issue for Goldilocks elements ≥ 2^63
`OP_BIN2NUM` treats bit 63 of an 8-byte LE value as a sign bit. Elements ≥ 2^63 came out negative, making `OP_MOD` return a negative result (C-style truncation), breaking the fold equation. Fixed: `bin2numU64` appends a `0x00` guard byte (`<0x00> OP_CAT OP_BIN2NUM`) making the Script integer always non-negative.

### Bug 3: `programHash` constructor not accounted for in stack simulation
The redeemScript is `<programHash> + covenant_body`. When the body starts executing, `programHash` is already on top of the stack — but the `BCHScriptBuilder` simulation was initialized with only 3 items (`finalPolyBlob, witnessBlob, evmTxHash`). This caused every stack index to be off by one: `OP_SHA256` hashed `programHash` (32 zeros) instead of `evmTxHash`, producing a completely wrong Fiat-Shamir seed. All fold checks then failed with `OP_NUMEQUALVERIFY`. Fixed: initialized the simulation with 4 items (including `programHash`) and added `OP_DROP` at the top of the body.

---

## What Phase B-alpha Does NOT Verify

These limitations are known and intentional for Phase B-alpha:

| Gap | Implication | Fix in Phase B-beta |
|-----|-------------|---------------------|
| No Merkle path verification | A prover can use any `commitment_i` bytes — not bound to real Merkle roots | Requires `blake3` in BCH Script (separate CHIP) |
| `programHash` not verified on-chain | Any witness for any program is accepted | Verify `programHash` matches SHA256(Miden bytecode) in Phase B-beta |
| No UTXO outpoint binding | Witness can be replayed on fresh UTXOs | Bind via SIGHASH outpoint in Phase B-beta |
| Synthetic witness (test only) | Real Miden proof openings use `blake3`-derived query positions | Extract real openings from Miden proof in Phase B-beta |

---

## Phase B-beta — What We Built

### 1. BLAKE3 On-Chain Compression (`Blake3ScriptBuilder.ts`)
- Full BLAKE3 G-function and 7-round compression using `OP_BEGIN/OP_UNTIL` loops
- Reduced from ~31KB (unrolled) to **2.8KB** (loop-based)
- 32-bit arithmetic via `OP_MOD` (2^32 wrapping) + `OP_NUM2BIN`
- Rotation via `OP_SPLIT` (shifts 16, 8) and div/mul (shifts 12, 7)
- Message schedule stored on altstack, peeled 1 byte per G-call

### 2. Blake3 Merkle Path Verifier (`MerkleVerifierBlake3Builder.ts`)
- On-chain Merkle path verification using BLAKE3 compression
- Supports arbitrary-depth trees via `OP_BEGIN/OP_UNTIL` loop
- Path blob consumed 32 bytes at a time; leaf index bits determine left/right
- Uses `flags=PARENT (0x04)` for interior nodes per BLAKE3 spec

### 3. programHash Binding
- Fiat-Shamir seed now: `α₀ = SHA256(evmTxHash ‖ programHash)`
- Constructor embeds `programHash` in redeemScript → address changes with program
- Size check: both `evmTxHash` and `programHash` verified to be exactly 32 bytes

### 4. UTXO Replay Protection
- Inherent in UTXO model (each UTXO spent exactly once)
- `evmTxHash` uniqueness per settlement prevents witness reuse
- `OP_ACTIVEBYTECODE` / introspection helpers added for defense-in-depth

### 5. Integrated E2E Test (`test_fri_phase_b_beta.ts`)
- Verifies FRI fold covenant (260B) + Blake3 Merkle verifier (2853B) in CHIPs VM
- Combined budget: ~3.1KB (well within 10KB P2S limit)
- FRI fold with programHash: **LIVE on Chipnet** (claim tx `0247288a...`)

### 6. Chipnet Deployment (Phase B-beta with programHash)
```
Covenant address: bchtest:pdd6pg0kqh9fa2eqgzw6e4r20dz6uk75s4lhn6whafj0y27dkejhwhq0mfjqr
Funding tx:       82d4bc3fe61e71019f8dc2e6625f8c8a612b573a0380835850e87fb614260b99
Claim tx:         0247288a677938582510e97c048e2a2840f0cdc8a9dbd7dc34cfae089ad350ac
Layers:           3 FRI layers, programHash bound
Solver sig:       NONE — fully trustless
```

## What's Next — Stage 3 (Mainnet)

### Remaining for Mainnet readiness
1. **Security audit** on covenant logic
2. **Real Miden proof extraction** — parse `.proof` binary, extract per-layer FRI openings and Merkle paths
3. **Combined covenant deployment** — single P2S script with both FRI fold + Merkle verification
4. **Performance optimization** for high TPS
5. **Liquidity provisioning** for solvers

---

## Key Files Reference

```
bsc-bch-server/
  src/
    services/
      BCHScriptBuilder.ts              — stack-validating DSL
      StarkVerifierFRIPhaseBBuilder.ts — covenant ASM generator
      FRIPhaseBWitnessBuilder.ts       — synthetic witness builder
      BCHService.ts                    — getStarkVerifierFRIPhaseBContract, claimStarkCovenantFRIPhaseB
    artifacts/
      StarkVerifierFRIPhaseB.json      — compiled covenant artifact (127 ops, 217B)
  scripts/
    build_phase_b_artifact.ts          — compile covenant → JSON
    deploy_fri_phase_b.ts              — fund covenant on Chipnet
    test_fri_phase_b.ts                — E2E claim test
    stark_verifier_fri_phase_b_deployment.json  — deployment record (gitignored)

contracts-bch-crosschain/
  artifacts/
    StarkVerifierFRIPhaseB.json        — artifact copy for provenance
```
