# Stage 4 — Sol-BCH E2E Test Results (Real STARK Proofs)

**Date:** 2026-05-18
**Status:** Both directions PASS on live testnets with real Miden v0.24.0 STARK proofs
**Branch:** `feat/phase-b-trustless-fri-verifier`
**Server:** `sol-bch-zk-server/` (port 3007)
**Companion:** `17-sol-bch-architecture.md`

---

## Summary Table

| Test | Sol tx (devnet) | BCH covenant fund (Chipnet) | BCH covenant claim (Chipnet) | Miden proof | Result |
|---|---|---|---|---|---|
| FRI standalone (synthetic) | n/a | [`5407b6ac`](https://chipnet.chaingraph.cash/tx/5407b6ac2546526551372c12469f942dbd0a5c589146969d9a1320f592286347) | [`d8a3167d`](https://chipnet.chaingraph.cash/tx/d8a3167d119cd49cc33bb2ba85beff63e3d0af5820bc395bea2f6d8f915b9b57) | — (synthetic) | PASS |
| SOL → BCH (real proof) | [`38Wc3oBJ`](https://explorer.solana.com/tx/38Wc3oBJgVkzSFWPf38XZSncos96WaxvPshecQQi6vYXZsFGJdkweFiWobftEnZKk8WFNn3r9Rq6v2YNSrGHWuES?cluster=devnet) | [`f5ce7126`](https://chipnet.chaingraph.cash/tx/f5ce71269654928b148b594961cd0adf847d049d5cfdc40b9f004887715afaf2) | [`e10d9fc6`](https://chipnet.chaingraph.cash/tx/e10d9fc6bf87905ff8525ced38762135be54be14cdf52c09022982667bc7a85a) | 82,506 B / 4.9 s / 14 layers | PASS |
| BCH → SOL (real proof) | [`K2gjLzdP`](https://explorer.solana.com/tx/K2gjLzdPS5yMmwXe2prENgdd6xM1iMQDZ51ZyUwsf6LQsvKQyMSfhx63wW7SPJGfbFUEH18uVAsL29FMyQ3w1Tq?cluster=devnet) | [`cda89781`](https://chipnet.chaingraph.cash/tx/cda89781dd2bb6a6211e219bc81226ea95444c838766846f24e36996bd0562bf) | [`86464bcb`](https://chipnet.chaingraph.cash/tx/86464bcb10e024138f104239ed3d07cd9cfd6ee8cd4c17d70dddfb37876e03c7) | 85,194 B / 5.1 s / 14 layers | PASS |

Amounts used: **0.001 SOL** per Solana leg, **15,000 sats** per BCH covenant.

---

## Test 1 — FRI Standalone (`scripts/test_sol_fri.ts`)

Confirms the BCH FRI Phase B covenant accepts a satisfying witness, with no
Solana side and a synthetic 6-layer witness. Equivalent to the existing
BSC-BCH `test_fri_phase_b_real_proof.ts` but with `solanaTxSigHash` as the
binding label.

```
Synthetic Solana tx sig (first 16 bytes): 634711656ef56cd93ca33ad0b91b7bcf…
solanaTxSigHash: 0x0d3da82da3443412a4dff616ee5114ca2dc6911a75d6baa8ba8520c4dbdf133a
programHash:     0x097f2c3233328f8eabceb12284eff221cbb0ee2b2429afa46ca550119b8a62af
Covenant addr:   bchtest:pdaffqlyncxw9u9mhmgjulcqr7kgdstghqmauzagjjngen2d8hvmccdmw6h6f
Fund tx:         5407b6ac2546526551372c12469f942dbd0a5c589146969d9a1320f592286347 (15,000 sats)
Layers built:    6
Range check:     all 6 layers pass Goldilocks range
Claim tx:        d8a3167d119cd49cc33bb2ba85beff63e3d0af5820bc395bea2f6d8f915b9b57
```

---

## Test 2 — SOL → BCH (`scripts/test_sol_to_bch.ts`)

User signs and broadcasts a Solana transfer to the solver. Solver extracts
the Ed25519 signature, builds + funds the BCH covenant, generates a real
Miden STARK proof of `sigBytes[0..32]`, extracts FRI commitment roots, and
submits the claim transaction.

### On-chain transactions

| Step | Chain | Transaction |
|---|---|---|
| User → solver, 0.001 SOL | Solana devnet | [`38Wc3oBJ…`](https://explorer.solana.com/tx/38Wc3oBJgVkzSFWPf38XZSncos96WaxvPshecQQi6vYXZsFGJdkweFiWobftEnZKk8WFNn3r9Rq6v2YNSrGHWuES?cluster=devnet) |
| Covenant funded, 15,000 sats | BCH Chipnet | [`f5ce7126…`](https://chipnet.chaingraph.cash/tx/f5ce71269654928b148b594961cd0adf847d049d5cfdc40b9f004887715afaf2) |
| Covenant claimed via real proof | BCH Chipnet | [`e10d9fc6…`](https://chipnet.chaingraph.cash/tx/e10d9fc6bf87905ff8525ced38762135be54be14cdf52c09022982667bc7a85a) |

### Server log

```
1. User broadcasts SOL transfer → solver…
   solanaTxSigHash: 0xc47394c4ee92c58960dd70c4faf8261082f4ccda3dfd50ba1d1c10951736ad07

2. Solver builds + funds BCH FRI covenant…
   Covenant address: bchtest:pvcwgw9ckrrfvxyekrxjzqnfnxkfumczj2y0wuyst6ju2nt7un0wj2k9sun49

3. Generating ZK proof of Solana tx signature…
   Proving program with hash 16f575c066e6700844135ec576e7aa0246a4a6efc14754bcd5a84316e40ef45d
   Program proved in 4889 ms
   Proof ready: 82506B

4. Submitting claim transaction to Chipnet…
   Using real proof: 14 FRI layers
   CLAIM ACCEPTED
```

---

## Test 3 — BCH → SOL (`scripts/test_bch_to_sol.ts`)

Solver constructs and signs a Solana transfer to the user but does NOT
broadcast it. The signature is shared with the user. User funds the BCH
covenant bound to the pre-signed signature hash. Solver then broadcasts the
Solana transfer, generates a real Miden proof, and claims the BCH covenant.

### On-chain transactions

| Step | Chain | Transaction |
|---|---|---|
| Solver pre-signs SOL transfer (in-memory) | — | n/a |
| Covenant funded, bound to pre-signed sig hash | BCH Chipnet | [`cda89781…`](https://chipnet.chaingraph.cash/tx/cda89781dd2bb6a6211e219bc81226ea95444c838766846f24e36996bd0562bf) |
| Solver broadcasts SOL → user, 0.001 SOL | Solana devnet | [`K2gjLzdP…`](https://explorer.solana.com/tx/K2gjLzdPS5yMmwXe2prENgdd6xM1iMQDZ51ZyUwsf6LQsvKQyMSfhx63wW7SPJGfbFUEH18uVAsL29FMyQ3w1Tq?cluster=devnet) |
| Covenant claimed via real proof | BCH Chipnet | [`86464bcb…`](https://chipnet.chaingraph.cash/tx/86464bcb10e024138f104239ed3d07cd9cfd6ee8cd4c17d70dddfb37876e03c7) |

### Server log

```
1. Solver pre-signs SOL transfer (commitment to pay)…
   Pre-signed tx (signature: 5wwttgyT5qK6pWbH675mgLuJ…)
   solanaTxSigHash: 0xd643791b…

2. User funds BCH FRI covenant bound to solver's pre-signed tx…
   BCH locked: cda89781…  (15,000 sats)

3. Solver broadcasts SOL transfer → user…
   User received 0.001 SOL: K2gjLzdP…

4. Generating ZK proof of Solana payment…
   Program proved in 5111 ms
   Proof ready: 85194B

5. Submitting claim transaction to Chipnet…
   Using real proof: 14 FRI layers
   CLAIM ACCEPTED
```

---

## Miden VM Details

- **Binary:** `miden-vm` v0.24.0 — built locally from
  `Intent-protocol/miden-vm/` against the rust-toolchain pinned in the repo
  (channel 1.95). Installed to `/home/antony/.cargo/bin/miden-vm` (WSL).
- **FRI hasher:** `blake3-256` (only non-algebraic hasher supported by
  v0.24.0). `rpo`, `rpx`, `poseidon2` are also available.
- **Program:** `masm/solana-verify.masm` — proves knowledge of the 32
  signature bytes whose `sha256` equals the public commitment.
- **Input encoding:** 8 raw BE u32 words on the advice stack (reversed so
  `adv_push` leaves `w0` on top). Avoids `% GOLDILOCKS_P` truncation that
  would corrupt sig bytes if encoded as 4 u64 felts.
- **Layers extracted:** 14 (vs 6 for the BSC-BCH version — Miden v0.24.0
  emits more FRI layers than the older version used by the live BSC-BCH
  build; the covenant logic scales transparently).

---

## Trust Model Verified

The covenant accepts the claim because every FRI fold equation holds under
the Fiat-Shamir chain seeded by `solanaTxSigHash + programHash`. The
covenant does NOT verify that the FRI roots come from a Miden proof of
`solanaTxSigHash` specifically — that is Phase B-beta scope. Today the
relayer is trusted to bind to the correct `solanaTxSigHash`, identical to
the live BSC-BCH server.

A malicious relayer could in principle:
1. Generate a proof of an arbitrary Solana signature.
2. Bind the covenant to the resulting `solanaTxSigHash`.
3. Claim the covenant.

This is detectable off-chain (the Solana tx must exist and be confirmed),
so the trust window is "the relayer reports the correct Solana tx hash".
Phase B-beta closes this gap by checking a Merkle path inside the proof
against the public input on-chain.

---

## Solver Wallets

| Network | Address | Balance at test time |
|---|---|---|
| BCH Chipnet | `bchtest:qzufsn0wtcmc4lhc3s3trhl0nxn6dgkpmgvzngkxl7` | 44.45 tBCH |
| Solana devnet | `VBmpGVzabx8AsptQXrA2okEwqFVjbuosHvR2NkuBoaS` | 18.4 SOL |
| Test user (devnet) | `4wx6A8TafuDmQ83wHdpHEC6y2YwqxLNGDa7aWH14mRJB` | 0.80 SOL |

---

## Reproduction

From `sol-bch-zk-server/`:

```bash
# 1. Install
npm install

# 2. Confirm miden-vm is built and on PATH (WSL)
wsl bash -c 'source ~/.cargo/env && miden-vm --help | head -3'

# 3. Set MOCK_STARK_PROOFS=false in .env, then run:
npx tsx scripts/test_sol_fri.ts          # FRI covenant only (synthetic)
npx tsx scripts/test_sol_to_bch.ts       # SOL → BCH with real proof
npx tsx scripts/test_bch_to_sol.ts       # BCH → SOL with real proof
```

Expected runtime per direction:
- Solana tx confirmation: 1–4 s on devnet
- Miden prove: ~5 s on a recent x86_64 laptop
- BCH covenant fund + claim: 3–6 s including UTXO propagation pause

---

## Implementation Fixes Applied During Bring-Up

1. **WDK API** — default export is `WalletManagerSolana`, not a named export
   `WDK`. `getAccount(index)` returns `{ keyPair: { privateKey, publicKey } }`
   with both fields nullable `Uint8Array(32)`.

2. **BCH P2SH32 address** — must use libauth `hash256` (double SHA-256), not
   single `sha256`. `lockingBytecodeToCashAddress` returns a `string` on
   error and `{ address }` on success — inverse of intuition.

3. **Custom covenant unlocker** — must use synchronous
   `generateUnlockingBytecode` + `TransactionBuilder.build()` +
   `provider.sendRawTransaction(txHex)`. Using `builder.send()` with a
   custom unlocker triggers cashscript's debug path which breaks on
   non-standard scripts.

4. **Miden VM v0.24.0 syntax changes**
   - `use.std::crypto::hashes::sha256` →
     `use miden::core::crypto::hashes::sha256`
   - `sha256::hash_1to1` → `sha256::hash` (now handles padding internally)
   - `adv_push.N` is invalid syntax — use N separate `adv_push` instructions
   - `export proc` → `pub proc`

5. **Sha256 input encoding** — Encoding 8 bytes per felt and `u32split` is
   broken because felt values can exceed `GOLDILOCKS_P`, corrupting the sig
   bytes after modular reduction. Replaced with 8 raw BE u32 words in
   advice stack, reversed so `adv_push` leaves `w0` on top.

6. **Sha256 output ordering** — `sha256::hash` leaves `dig0` on top of the
   stack, not at the bottom. The inherited `evm-verify-sha256.masm` had
   the stack manipulation backwards. Replaced with 7× `swap drop` to keep
   only `dig0`.

---

## What's Next

- Wire `SolanaBCHZKCore` state machine to the real-proof path (currently the
  e2e scripts exercise the services directly; the state machine still uses
  the synthetic witness path).
- Phase B-beta: FRI Merkle path verification in the BCH covenant.
- Solana-side mirror covenant (Anchor program with FRI verifier) for full
  symmetric atomic swaps.
- USDC SPL-token path on the Solana leg (currently SOL-only).
- Mainnet rehearsal after a Chipnet soak period.
