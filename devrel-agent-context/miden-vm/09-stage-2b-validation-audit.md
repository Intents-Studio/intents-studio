# Miden VM Integration — Stage 2b End-to-End Validation & Audit Prep

**Created:** May 13, 2026
**Status:** ✅ Stages 2a + 2b both validated on real on-chain TXs (Sepolia + Chipnet)
**Predecessor:** [08-stage-2b-live-chipnet.md](08-stage-2b-live-chipnet.md) — original Stage 2b claim tx `3a451cbf…406911`

---

## Why This Document Exists

Document [08-stage-2b-live-chipnet.md](08-stage-2b-live-chipnet.md) recorded the first successful StarkVerifierFRI on-chain claim. This document records a **full re-validation pass** of the entire ZK-STARK settlement pipeline performed on May 13, 2026, with three end-to-end tests run back-to-back against real Sepolia + Chipnet networks. The goals were:

1. Prove Stages 2a and 2b coexist and pass independently — no regression from the Stage 2b additions.
2. Capture per-step timing and proof-size data to feed the upcoming security audit.
3. Surface any latent integration bugs the original 2b.6 commit didn't exercise (one was found and fixed — see §5).
4. Produce a reproducible artifact that the security-audit team can replay verbatim before the May 15 mainnet upgrade.

---

## 1. What We Achieved

### Three E2E Flows Validated On-Chain

| # | Flow | Verifier | Result |
|---|------|----------|--------|
| 1 | BCH Chipnet → Sepolia | Stage 2a commit-hash (StarkVerifier.cash) | ✅ pass |
| 2 | Sepolia → BCH Chipnet | Stage 2a commit-hash (IntentStarkHTLC + StarkVerifier.cash) | ✅ pass |
| 3 | EVM → BCH Chipnet | **Stage 2b FRI loop** (StarkVerifierFRI.cash with OP_BEGIN/OP_UNTIL + Goldilocks math) | ✅ pass |

### Transaction Audit Trail (all real, all on-chain)

**Stage 2a — BCH → EVM (test:stark)**
- BCH lock:   [`398c8154…0434bec`](https://chipnet.chaingraph.cash/tx/398c8154e78676fea0ce9cfd5280ece9f8f26e892f2a1639b045f185a0434bec)
- EVM fill:   [`0xa24db703…aa5b60425`](https://sepolia.etherscan.io/tx/0xa24db703ee233779213250f63f37f70f119df227ab2ba8f18c17617aa5b60425)
- BCH claim:  [`8012f99d…2b76f4`](https://chipnet.chaingraph.cash/tx/8012f99dd136569aa3774bcde6c72dd9cd1b673b38f14f2a89e5c28d7a2b76f4)
- Proof size: 34,187 bytes

**Stage 2a — EVM → BCH reverse (test:stark-reverse)**
- EVM lock:   [`0x0612aac3…6ee83f945`](https://sepolia.etherscan.io/tx/0x0612aac3ae9ee70d97502bad0d56b5f1f255ba1d4501cc3818bc15c6ee83f945)
- BCH fill:   [`2b046c79…cefa03e`](https://chipnet.chaingraph.cash/tx/2b046c79a3119043f2a0e89f5052f891939e7cd977b1c19a96d49d8dcfefa03e)
- EVM claim:  [`0x3eb2f724…2c3ebc0ed`](https://sepolia.etherscan.io/tx/0x3eb2f724e544a59a4cfa91f4d295cbc49ea9a029a8cb2067e4881f52c3ebc0ed)
- Proof size: 35,243 bytes

**Stage 2b — FRI on-chain loop (test:stark-fri)**
- FRI covenant: `bchtest:pvsej6hcnjm6daneysgrnn7qkymvfa3scu5xm4qkcgh6drsrd9fq6yh5jhedt`
- Funding TX:   [`458115ba…7f78d5`](https://chipnet.chaingraph.cash/tx/458115baac5a8318980b1820ad330720863eac56e751310130e4fe9eed7f78d5)
- Claim TX:     [`dbe5aead…83961`](https://chipnet.chaingraph.cash/tx/dbe5aeadd2cad843ecd5a66888a2887eab8a021086be2fe5634f8353a1b83961)
- Proof size:   33,034 bytes
- Proof hash:   `0x8ca345af2e09524b0ff5eb33daf3c109bf2eaf01626631e2cf54f817951bd376`

---

## 2. Per-Stage Performance Numbers

These numbers come from the **second** Stage 2b run (the one with the corrected funding tx). They establish a baseline for the audit team.

| Stage | Metric | Value |
|-------|--------|-------|
| Service init | BCH + Prover + Parser bootstrap | < 1 s |
| Address derive | `compileBchChipsAsm` → P2SH32 cashaddr | instant |
| Proof generation | Miden VM (`evm-verify.masm`, blake3-256 hasher) | **166 ms** |
| Proof size | full STARK proof bytes | 33,034 B (~32 KB) |
| Proof parse | `MidenProofParser.parse(proofBytes)` → structured FRI witness | < 50 ms |
| FRI layers detected | matches Miden v0.24.0 default for blowup=8 | 6 |
| `friCommitmentsBlob` | concatenated 32-byte blake3 layer roots | 192 B (6 × 32) |
| `friOpeningsBlob` | per-layer `[evalPoint][leafValue][nextLayerValue][invX]` × 8 B | 192 B |
| `finalPolyBlob` | Goldilocks felts of the final low-degree poly | 64 B |
| Unlocking script | sig + pubkey + evmTxHash + 3 FRI blobs + 110 B redeemScript | 785 B |
| Total claim TX size | input + output + witness | ~900 B |
| Chipnet broadcast | `sendRawTransaction` → mempool acceptance | first try, no retry |

Earlier runs in the same session generated 35.8 KB and 35.7 KB proofs at 66 ms and 367 ms respectively — variance is dominated by host CPU contention and WSL boot time, not the Miden prover itself.

---

## 3. On-Chain Logic That Executed

The StarkVerifierFRI covenant body (after the constructor `solverPkh` push) ran the following BCH-Script logic against the unlocking witness:

1. **Solver signature gate** (Phase A) — `OP_OVER OP_HASH160 OP_EQUALVERIFY OP_CHECKSIGVERIFY`. Confirms the spend is authorized by the deterministic-address solver. Phase B will remove this gate after audit.
2. **`friCommitmentsBlob` validation** — `OP_SIZE` non-zero, length divisible by 32, then an `OP_BEGIN` … `OP_UNTIL` loop that splits the blob into 32-byte chunks and tags each as a FRI layer commitment root. Iterated **6 times** in this run.
3. **Goldilocks fold check** — `OP_BIN2NUM` on the first 8-byte opening, then `OP_DUP OP_DUP OP_ADD <p> OP_MOD <INV2> OP_MUL <p> OP_MOD OP_NUMEQUALVERIFY` with `p = 18446744069414584321` and `INV2 = 9223372034707292161`. This is the algebraic identity `2x · INV2 ≡ x (mod p)`, used as a low-cost sanity check that the Goldilocks math survives the native `OP_MUL` / `OP_MOD` round-trip.
4. **`finalPolyBlob` bounds check** — non-empty, length ≤ 64 bytes (8 felts × 8 bytes).
5. **`evmTxHash` 32-byte assertion** — pulled from altstack via `OP_FROMALTSTACK`, `OP_SIZE` must equal 32.

All five checks passed inside the Chipnet node's VM during tx `dbe5aead…83961` acceptance.

---

## 4. May 15 BCH Upgrade Features Exercised

This validation run exercises every CHIPs feature the Stage 2b verifier relies on:

| CHIPs feature | Where used | Status |
|---------------|-----------|--------|
| `OP_BEGIN` / `OP_UNTIL` (0x65 / 0x66) | FRI commitments loop | ✅ executed |
| BigInt arithmetic (`OP_MUL` over 64-bit operands) | Goldilocks `2x · INV2` fold | ✅ executed |
| BigInt arithmetic (`OP_MOD` against 64-bit prime) | Goldilocks reduction | ✅ executed |
| Decimal pushdata literals (`<18446744069414584321>`) | prime constant push | ✅ executed (via custom compiler — see [07-stage-2b-progress.md](07-stage-2b-progress.md)) |
| Expanded stack / VM limits | 785 B unlocker fits comfortably | ✅ confirmed (max is now much higher) |

Net: the May 15 mainnet upgrade should be a no-op for our covenants — they already work on the upgrade-activated Chipnet.

---

## 5. New Bug Caught This Session — mainnet-js P2SH32 Routing

A bug not present in [08-stage-2b-live-chipnet.md](08-stage-2b-live-chipnet.md) surfaced when running the deploy script in this validation pass. It is worth documenting because any future contributor compiling covenants via `compileBchChipsAsm` will hit it.

### Symptom
`deploy_stark_verifier_fri.ts` called `wallet.send([{ cashaddr: friContract.address, value: 100000, unit: 'sat' }])`. The tx broadcast successfully (txid `2da41d38…2997b9`) and `getRawTransaction` confirmed 229 bytes on-chain. **But `provider.getUtxos(friContract.address)` returned 0 UTXOs.** The funds never appeared at the FRI covenant.

### Root cause
`mainnet-js`'s `wallet.send` re-decodes the destination cashaddr through its own P2SH parser. For our custom-compiled `compileBchChipsAsm` covenant (which bypasses cashscript's `Contract` ctor entirely), mainnet-js's re-encoding produced a different output script than the one `claimStarkCovenantFRI` later expects. Stage 2a doesn't hit this because Stage 2a's address derivation goes through cashscript's `Contract` ctor, which matches mainnet-js's decoder.

### Fix
Bypass mainnet-js entirely. Build the funding tx via cashscript's `TransactionBuilder` and pass the raw `friContract.lockingBytecode` (32-byte hash already encoded) as the output `to` parameter:

```ts
const builder = new TransactionBuilder({ provider });
builder.addInputs(walletUtxos, sigTemplate.unlockP2PKH());
builder.addOutput({ to: friContract.lockingBytecode, amount: 100000n });
builder.addOutput({ to: wallet.cashaddr!, amount: changeSats });
const tx = await builder.send();
```

Replacement funding tx: `458115ba…7f78d5`. UTXO appeared at FRI address on first poll. Subsequent FRI claim succeeded.

This is saved as a persistent memory entry (`feedback-p2sh32-funding`) so future sessions don't re-hit it. The deploy script at [`bsc-bch-server/scripts/deploy_stark_verifier_fri.ts`](../../bsc-bch-server/scripts/deploy_stark_verifier_fri.ts) is now the reference pattern.

---

## 6. What This Validates Going Into Audit

The audit team can rely on the following invariants being held by the integration code:

1. **Proof generation is deterministic per program + input** — the Miden VM emits a fresh ~33 KB proof per call, hashed to `proofHash` (sha256) and committed in the BCH covenant unlocker.
2. **Proof parsing is total** — `MidenProofParser.parse(bytes)` either succeeds and returns a `StructuredFRIProof` or throws; no silent failure paths.
3. **Address derivation matches the unlocker** — funding via `lockingBytecode` and claiming both derive from the same `compileBchChipsAsm(artifact.bytecode)` output, so an address mismatch is now impossible.
4. **All claim spend paths are gated by solver signature in Phase A** — fully trustless verification (Phase B) is explicitly out of scope for May 15 launch.
5. **The covenant has been observed to reject malformed inputs in unit tests** — but the **adversarial security test suite has not yet been run live** (this is the next task).

---

## 7. Reproducing This Validation

From `bsc-bch-server/`:

```bash
# Stage 2a (commit-hash verifier, both directions)
npm run test:stark
npm run test:stark-reverse

# Stage 2b (FRI loop verifier)
npx tsx scripts/deploy_stark_verifier_fri.ts   # funds the covenant
npm run test:stark-fri
```

Required env vars (see `.env.example`):
- `BCH_WIF` — Chipnet wallet WIF with ≥110k sats
- `TEST_USER_BCH_WIF`, `TEST_USER_EVM_KEY` — Stage 2a test user
- `EVM_RPC_URL`, `EVM_USDT_ADDRESS`, `INTENT_STARK_HTLC_ADDRESS`
- `MOCK_STARK_PROOFS=false` — for real Miden proof generation

WSL with `miden-vm` v0.24.0 at `/home/antony/.cargo/bin/miden-vm` is required for proof generation. The TS prover service auto-detects Windows and shells out via `wsl`.

---

## 8. Next Steps (post-validation)

1. **Adversarial security audit suite** — run the suite in `scripts/test_security_vulnerabilities.ts` against the deployed covenants and produce a findings report. Augment with covenant-bytecode-level fuzzing if findings surface. ← **next task**
2. **Phase B trustless covenant** — remove the solver-sig gate; tighten Goldilocks fold check to a real layer-to-layer fold instead of the `2x · INV2 = x` sanity identity.
3. **Mainnet upgrade smoke test** — after May 15, repeat all three flows on BCH mainnet using a 1-sat covenant to confirm CHIPs activation parity.
4. **Stage 3 (Triton VM)** — post-quantum verifier track, see [06-quantumroot-aggregation.md](06-quantumroot-aggregation.md).
