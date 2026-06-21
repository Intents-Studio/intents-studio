# Stage 4 — Sol-BCH Investigation, Test Coverage, and Next Steps

**Date:** 2026-05-18
**Branch:** `feat/phase-b-trustless-fri-verifier`
**Companions:** `17-sol-bch-architecture.md`, `18-sol-bch-e2e-test-results.md`

This document captures the post-bring-up investigation: what works, what
doesn't, what should be tested next, and the prioritised list of changes
needed before the Sol-BCH ZK server can be considered production-ready.

---

## Test Suite Added in This Round

| Script | Type | Result |
|---|---|---|
| `scripts/test_rest_api.ts` | REST API smoke (28 assertions) | 28/28 PASS |
| `scripts/test_failure_modes.ts` | Adversarial inputs (10 assertions, off-chain) | 10/10 PASS |
| `scripts/test_concurrent_intents.ts` | 2 UTXOs at one covenant address (Chipnet) | PASS |
| `scripts/test_offchain_proof_verify.ts` | Real Miden proof + 14-layer FRI fold-chain off-chain | PASS |

Plus the existing scripts from Stage 4 bring-up:

| Script | Status |
|---|---|
| `scripts/test_sol_fri.ts` | PASS (synthetic witness) |
| `scripts/test_sol_to_bch.ts` | PASS (real Miden proof) |
| `scripts/test_bch_to_sol.ts` | PASS (real Miden proof) |
| `scripts/build_sol_phase_b.ts` | PASS (after fixing hash256 + address-result bugs) |
| `scripts/deploy_sol_phase_b.ts` | PASS |

Eight test scripts, all passing on live testnets (Solana devnet + BCH Chipnet)
with the locally-built `miden-vm` v0.24.0 generating real STARK proofs.

---

## Audit Findings

### 1. State machine still HTLC-based — does not match the ZK-only design

`SolanaBCHZKCore.processSolToBCH` and `processBCHToSol`:

- Call `waitForEscrowConfirmation`, `createEscrow`, `claimEscrow`, `refundEscrow`
  on the Anchor HTLC program (`@coral-xyz/anchor`).
- The SOL → BCH flow expects a `solanaEscrowPda` and uses HTLC for the Solana
  side; the BCH → SOL flow's "DEST_FILLED" step invokes `createEscrow` to lock
  SOL into a Solana HTLC.
- The user has stated: "no HTLC, no secrets — ZK only."

The standalone `test_sol_to_bch.ts` / `test_bch_to_sol.ts` scripts demonstrate
the correct pattern (raw `SystemProgram.transfer` + ZK binding) but the state
machine has not been rewired to match. Submitting a `/swap/sol-to-bch` request
via the REST API today gets stuck at PENDING because `waitForEscrowConfirmation`
fails on a non-HTLC PDA.

**Severity: blocking.** Without this rewrite the REST API cannot drive a
real swap end-to-end.

### 2. Single covenant address for all intents

`buildSolanaFRIPhaseB(programHash)` derives a P2SH32 address from
`(programHash, solverPkh)` only. The same solver running the same Miden
program produces ONE address. Every intent funds a UTXO there.

The covenant doesn't include `solanaTxSigHash` in its redeem script — the
hash is supplied at claim time as a witness element. So intents are
distinguished by **which UTXO** at the shared address you spend, not by
address.

This works (proved by `test_concurrent_intents.ts`) but has two
consequences:

- `BCHZKService.claimFRICovenant` currently picks the *largest* UTXO at the
  address. In production with multiple intents, the solver must track which
  UTXO came from which intent's funding tx and claim that specific UTXO,
  not the largest one. The state-machine wiring needs `utxoTxid` /
  `utxoVout` on the intent.

- Anyone watching the chain can see all solver intents converge on one
  address. Privacy is not a Phase-B goal but worth noting.

**Severity: medium.** Not a security issue, but a correctness issue for
multi-intent operation.

### 3. `build_sol_phase_b.ts` shipped with two bugs

Both fixed in this round:

- Used `sha256` instead of `hash256` for P2SH32 address derivation.
- Did not unpack the `lockingBytecodeToCashAddress` result object,
  printing `[object Object]` instead of the address.

The output artifact was the only consumer; the BCH service itself
re-derives the address with `hash256` so live operation was correct.

### 4. State-machine `processSolToBCH` step 6 (claim SOL HTLC) is unsound

After the BCH covenant is claimed, the state machine tries to claim the
Solana HTLC using a `secret`. In the ZK-only design there is no secret;
the proof itself is the cryptographic commitment. This step should be
removed entirely.

### 5. `processBCHToSol` writes status `DEST_CLAIMED` to `sourceClaimTx`

Line 374 of `SolanaBCHZKCore.ts`:
```
this.updateIntent(intent, { status: 'DEST_CLAIMED', sourceClaimTx: claimTxid });
```

It is using `sourceClaimTx` for the BCH claim. In the bidirectional
schema, BCH is the *source* chain for this direction, so the field name
is semantically correct — but the dashboard intent summary in
`src/index.ts:191` distinguishes `destClaimTx` from `sourceClaimTx`. The
state-machine writer and dashboard reader should agree on conventions.

**Severity: low.** Cosmetic / dashboard confusion only.

### 6. Phase B-alpha trust assumption is correctly enforced

The off-chain verification test
(`scripts/test_offchain_proof_verify.ts`) demonstrates that:

- Real Miden proofs produce real FRI commitment roots.
- All 14 fold equations hold when `α₀ = SHA256(solanaTxSigHash ‖ programHash)`
  matches the inputs the witness was built with.
- Tampering with either `solanaTxSigHash` or `programHash` causes
  layer-0 fold mismatch — verification fails immediately.

So the **fold-chain math is sound** and the **binding to (sigHash,
programHash) actually constrains the prover**. What is NOT enforced by
the covenant is that the FRI roots come from a Miden proof of
*that specific sigHash* — that is the Phase B-beta scope.

### 7. `MidenProverService` still has unused `GOLDILOCKS_P` constant

Cosmetic. The constant was used by the old felt-encoding path that I
replaced with 8 BE u32 words. Safe to remove but not blocking.

---

## Test Coverage Matrix

| Layer | Covered by | Status |
|---|---|---|
| BCH covenant compilation | `build_sol_phase_b.ts` | PASS |
| BCH covenant fund + claim (synthetic witness) | `test_sol_fri.ts`, `test_concurrent_intents.ts` | PASS |
| BCH covenant fund + claim (real Miden proof) | `test_sol_to_bch.ts`, `test_bch_to_sol.ts` | PASS |
| Solana tx signing + broadcast + sig extraction | `test_sol_to_bch.ts`, `test_bch_to_sol.ts` | PASS |
| Miden proof generation (v0.24.0, blake3-256) | `test_sol_to_bch.ts` etc. | PASS |
| FRI commitment root extraction | `MidenProofParser` (via offchain verify) | PASS |
| Off-chain fold-chain verification | `test_offchain_proof_verify.ts` | PASS |
| Tamper detection (sigHash, programHash) | `test_offchain_proof_verify.ts` | PASS |
| REST API endpoints | `test_rest_api.ts` | PASS |
| Multi-UTXO at one covenant address | `test_concurrent_intents.ts` | PASS |
| Failure modes (bad sigHash, tampered fNext) | `test_failure_modes.ts` | PASS |
| Full state-machine SOL → BCH via REST | — | BLOCKED (HTLC dependency) |
| Full state-machine BCH → SOL via REST | — | BLOCKED (HTLC dependency) |
| Timelock / refund paths | — | NOT TESTED |
| Wallet failover / reconnect | — | NOT TESTED |
| USDC SPL-token leg | — | NOT TESTED (SOL-only today) |
| Mainnet rehearsal | — | NOT STARTED |

---

## Priority-Ordered Next Steps

### P0 — Required before any further client-facing demo

1. **Rewire `SolanaBCHZKCore` to the ZK-only path.** Remove HTLC dependence:
   - `processSolToBCH`: replace `waitForEscrowConfirmation` with a polling
     check of the user's raw Solana transfer (`getTransaction(txSig)`).
     Drop steps 5 & 6 (HTLC claim with secret); the user owns SOL, the
     covenant claim returns BCH to the solver. The "swap" finishes when
     the covenant is claimed.
   - `processBCHToSol`: replace `createEscrow` with a pre-signed
     `SystemProgram.transfer`. Expose the pre-signed tx (signature + raw
     bytes) to the user via an API endpoint so they can verify before
     funding the covenant. Broadcast on confirmation that the covenant
     is funded.
   - Drop the `/claim` endpoint (HTLC fallback) or repurpose it for
     refund / cancel.

2. **Per-intent UTXO tracking in `claimFRICovenant`.**
   - Pass the funding txid + vout to the claim function so it spends the
     correct UTXO, not just the biggest. Add `utxoTxid` and `utxoVout`
     fields to `CrossChainIntent`.
   - Add an explicit error if the expected UTXO is not present.

3. **Add a `test_state_machine_e2e.ts` that drives the rewired flow via
   REST API.** Confirms /swap → /reveal-sig → covenant funded → claim →
   COMPLETED end-to-end without manual intervention.

### P1 — Hardening for production readiness

4. **Timeout + refund path.**
   - If `solanaTxSig` never arrives, the intent should fail after
     `sourceTimelock`. Test the timeout transitions and the refund of
     any pre-funded BCH covenant UTXOs.
   - Document the worst-case: solver pre-funds covenant, user never
     pays SOL, who recovers the BCH?

5. **Solver-side replay / re-org defense.**
   - What if the Solana tx is finalised, the solver claims BCH, then
     Solana re-orgs the user's tx out? Today the BCH claim is irreversible.
   - Mitigation: wait for `finalized` (not just `confirmed`) commitment
     on the Solana side before BCH claim. `SolanaZKService` already uses
     `confirmed` — should be promoted.

6. **Phase B-beta: FRI Merkle path verification.**
   - Add the missing Merkle-path opening for the queried point to the
     covenant. Forces the solver's `solanaTxSigHash` to equal the public
     input baked into the Miden proof. Removes the relayer trust
     assumption from Phase B-alpha.
   - Mirrors the same upgrade path planned for BSC-BCH.

### P2 — Feature expansion

7. **USDC (SPL) on the Solana leg.**
   - `SolanaZKService.createEscrow` already supports `tokenMint`
     (defaults to NATIVE_MINT). Plumb through and add a `test_usdc_*`
     script.
   - The covenant doesn't care which Solana asset is involved — the
     Ed25519 signature commits to all tx data including SPL transfer
     instructions.

8. **Mirror covenant on Solana.**
   - Anchor program that verifies a Miden proof + FRI fold chain on
     Solana, mirroring the BCH covenant. Enables fully symmetric atomic
     swaps with no relayer trust.
   - Significant Solana program work; defer until Phase B-beta on BCH
     is stable.

9. **Wallet failover / multi-solver.**
   - Today the solver is a single keypair on each chain. For mainnet,
     support multiple solvers competing for intents. The covenant's
     output binding to `solverPkh` already supports this — just need
     per-solver covenant addresses and an intent → solver assignment
     mechanism.

### P3 — Operational

10. **Persistence.**
    - `activeIntents` is an in-memory Map. A restart loses all in-flight
      state. Add SQLite or LMDB persistence.

11. **Mainnet rehearsal.**
    - After Chipnet has been running for the agreed soak period and the
      BCH May 2026 upgrade is stable on mainnet, repeat the full test
      suite on mainnet with tiny amounts.

12. **Observability.**
    - Add Prometheus metrics: intents in/out, proof generation latency,
      covenant claim latency, BCH/SOL balances.
    - Today the only signal is console logs.

---

## Snapshot of Live Wallets

| Network | Address | Balance |
|---|---|---|
| BCH Chipnet | `bchtest:qzufsn0wtcmc4lhc3s3trhl0nxn6dgkpmgvzngkxl7` | 44.45 tBCH |
| Solana devnet | `VBmpGVzabx8AsptQXrA2okEwqFVjbuosHvR2NkuBoaS` | 18.4 SOL |
| Test user (devnet) | `4wx6A8TafuDmQ83wHdpHEC6y2YwqxLNGDa7aWH14mRJB` | ~0.80 SOL |

---

## Recommended Order of Work

1. Item 1 (rewire state machine) — un-blocks every other test.
2. Item 2 (per-intent UTXO tracking) — required for multi-intent correctness.
3. Item 3 (state-machine e2e test) — guards against future regressions.
4. Item 4 (timeout / refund) — required for honest-user safety.
5. Item 6 (Phase B-beta Merkle paths) — required to remove relayer trust.
6. Items 5, 7–9 in parallel as resources allow.
7. Items 10–12 are operational and can move with the mainnet timeline.
