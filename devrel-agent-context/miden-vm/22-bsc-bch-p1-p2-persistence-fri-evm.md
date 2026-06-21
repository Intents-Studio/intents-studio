# BSC-BCH P1+P2: Intent Persistence, Rate Limiting, EVM FRI Verifier

**Date:** 2026-05-29  
**Status:** P1 ✅ Shipped — P2 contract ✅ Tested locally, deploy pending

---

## What Was Built

### P1: Intent Persistence

`EVMBCHRelayerCore.ts` now writes all intents to `./data/intents.json` on every state
mutation (new intent created, status updated, refund set). On startup, non-terminal
intents (`PENDING`, `SOURCE_LOCKED`) are restored into the active map.

```typescript
// Called after every mutation:
relayerCore.persistIntents();

// On startup (in constructor):
const saved = loadPersistedIntents();
saved.active.forEach(i => this.activeIntents.set(i.id, i));
```

This closes the critical gap where a server restart mid-swap left a user's BCH
permanently locked with no solver watching it.

### P1: Rate Limiting

`@fastify/rate-limit` installed. `/swap/evm-to-bch` and `/swap/bch-to-evm` are
limited to 10 requests/minute per IP. Other endpoints (health, orders, refund) are
not rate-limited.

### P2: IntentFRIVerifierHTLC.sol

New Solidity contract (`contracts-evm/contracts/IntentFRIVerifierHTLC.sol`) that
verifies Miden FRI fold equations on-chain — direct port of the BCH-side
`StarkVerifierFRIPhaseB` covenant logic to Solidity.

**What it verifies:**

1. α₀ = SHA256(evmEscrowTxHash ‖ programHash) — Fiat-Shamir seed
2. Per layer (72-byte chunk in witnessBlob):
   - commitment_i = chunk[0:32]
   - α_i = SHA256(α_prev ‖ commitment_i)
   - α_fold = uint64_LE(α_i[0:8]) mod P
   - Assert: `fNext ≡ INV2·(sum + α_fold·invX·diff) mod P`

Goldilocks prime: P = 2^64 − 2^32 + 1 = 18446744069414584321

**Test results (Hardhat local, 11/11 passed):**
- Valid 6-layer witness (programmatically constructed) → claim succeeds
- Tampered fX → `FRIVerificationFailed(layer=0)` revert
- Wrong evmTxHash (α₀ mismatch) → `FRIVerificationFailed` revert
- Invalid witness size → `InvalidWitnessSize` revert
- Non-solver caller → `NotSolver` revert
- Refund before timelock → `TimelockNotExpired` revert
- Refund after timelock → funds returned ✓

---

## What Was NOT Tested

- **IntentFRIVerifierHTLC on Sepolia:** contract compiles and passes local tests
  but has not yet been deployed or called with a real Miden proof.
- **P1 persistence across restart:** logic is correct but not regression-tested
  against a live server restart mid-swap.

---

## What's Next (Stage 4)

1. **Deploy IntentFRIVerifierHTLC to Sepolia:**
   ```
   npx hardhat run scripts/deploy_fri_verifier_htlc.ts --network ethSepolia
   ```

2. **Wire into `EVMService.ts`:** add `createFRIEscrow()` and `claimWithFRIProof()`
   methods that call the new contract (same pattern as existing `createStarkEscrow` /
   `claimWithStarkProof`).

3. **Wire into `EVMBCHRelayerCore.ts`:** use the FRI verifier path for EVM→BCH
   direction instead of Stage 2a. Solver submits full `witnessBlob` + `finalPolyBlob`
   to `claimWithFRIProof`.

4. **Run Stage 4 E2E test:** EVM→BCH with on-chain FRI verification on Sepolia.
   This upgrades EVM→BCH from sha256-commitment-only to real fold-equation verification.

5. **Mainnet alpha launch** after Stage 4 passes.

---

## Architecture After Stage 4

```
User (EVM)                    Solver                    User (BCH)
     |                           |                           |
     |-- createFRIEscrow() -->   |                           |
     |   (locks ETH/ERC20)       |                           |
     |                           |-- BCH fill tx --------→   |
     |                           |   (locks BCH for user)    |
     |                           |                           |
     |                  [Miden proof generation ~6s]         |
     |                           |                           |
     |                 claimWithFRIProof()                   |
     |                  [6 FRI layers verified on-chain]     |
     |                   → ETH/ERC20 released to solver      |
```

Both directions now settle via on-chain FRI verification (BCH side was already live
since Phase B-gamma launch earlier today).

---

## Contract Address (Sepolia)

Pending deployment. Will be added to `.env` as `INTENT_FRI_VERIFIER_HTLC_ADDRESS`.
