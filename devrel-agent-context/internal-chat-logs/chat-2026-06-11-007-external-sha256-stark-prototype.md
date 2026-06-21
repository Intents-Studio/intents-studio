# Internal Chat Log 007 — External SHA256 zk-STARK Prototype (DevRel share) vs Our Cross-Chain ZK Status
**Date:** June 11, 2026
**Series:** Internal Architecture Discussions
**Topic:** A BCH community dev ("Adaptive Blocksize Limit" in the devrel channel) shared a working SHA256-commitment zk-STARK prototype + a public P2S proof-carrier repo. Analysis of what it is, and how it lines up with where our own ZK cross-chain route stands.

---

## What was shared

Over 2026-05-28 → 2026-06-10 the channel dropped, incrementally:

1. **A README / write-up** (5/28) — framing only.
2. **"Sharing some of my work, not audited yet"** + **"Prototype of zkp"** (6/5).
3. **GitHub repo** (6/9): `bastiancarmy/bitcoin-cash-proof-bound-p2s` — the *public* skeleton.
4. **"Membership proof"** (6/10) — the private prototype gained a Tornado-style membership/nullifier circuit.
5. The local drop we analysed: `Downloads/.../zkstark_pkg/` — the *private* prototype (much further along than the public repo).

The public repo and the private package are two different maturity levels of the same idea:

| | Public repo (`bitcoin-cash-proof-bound-p2s`) | Private `zkstark_pkg` |
|---|---|---|
| What it is | "Transaction-shaped skeleton" + proof-family decision guide | A real, self-contained zk-STARK (prover + verifier) + CashScript verifier blocks |
| Crypto | **No real STARK / no ZK** (deliberately open backend) | Real FRI-STARK, SHA256 commitments, Goldilocks field, hiding Merkle |
| On-chain | P2S carrier + chunking (406-byte chunks), 1.2–2.0 KB carriers | Compiled CashScript verifier blocks (3,215 B fused redeem) |
| Status | Architectural exploration, not production | Working off-chain; on-chain verifier ~80% assembled, unaudited |

The interesting one is `zkstark_pkg`.

---

## What `zkstark_pkg` actually is

A complete **SHA256-commitment zk-STARK**, written from scratch in Python, with CashScript blocks mirroring the verifier for the real 2026 BCH VM.

- **Statement (toy):** "I know seed `s` s.t. iterating `x → x²+C` for n−1 steps yields public `out`" — `stark.py`.
- **Statement (real app):** hidden-path **Merkle membership + nullifier** (a private mixer / shielded withdrawal) — `apps/membership_stark.py`, wrapped by `apps/private_mixer.py`.
- **Field:** Goldilocks `p = 2^64 − 2^32 + 1`.
- **Commitments:** **SHA256** Merkle trees for the trace and every FRI layer; **SHA256** Fiat-Shamir transcript; grinding (PoW nonce) on the transcript.
- **Zero-knowledge:** trace masked by `Z_H(x)·R(x)` (R random) + **hiding (salted) Merkle leaves** `SHA256(salt‖value)`, so openings re-randomise and the secret never appears.
- **Soundness:** multi-query (18–21) FRI fold with **cross-layer consistency + final-poly check + grinding**.

### Verified locally (ran it)

- `apps/audit.py` → **ALL PASS**: valid proof accepts; forged root / forged nullifier / tampered column / held-nullifier / injected-secret / tampered nonce / tampered FRI value all **REJECT**; secret & nullifier absent from openings, openings re-randomise across proofs; AIR row-check holds on valid trace and breaks on tamper; private mixer double-spend rejects.
- `proof_size.py` → trace 2^14, blowup 16, q21, fold 8: **~68 KB proof, ~100 conjectured bits**, all configs ≤ 90 KB.
- `apps/txplan.py` → toy verifier redeem **3,215 B** (fits 10 KB consensus script), tx(n) = 64 + 4364·n; 18 queries → **78,616 B (SAFE <90 KB)**; membership q16 → **74,712 B**, non-standard tx, ≤1 MB consensus.

So: off-chain it's a real, sound-by-conjecture, zero-knowledge STARK, and the sizing closes under BCH limits.

### Author's own honest caveats (from the file headers)

- Soundness is **conjectured + empirically fuzzed, not formally proven, not externally audited.** Security ≈ `queries·log2(blowup) + grind_bits` (e.g. q16/blowup8/grind42 ≈ 90 bits).
- The membership circuit's algebraic hash `Hh` (iterated x^7, 6 rounds) is a **reference sponge, NOT a standard/cryptanalyzed hash** — flagged as the weakest, unverified assumption.
- **The on-chain verifier is not fully fused yet.** `starkverifier.cash` does the FS transcript + grinding + per-query trace Merkle opening + composition inverse-hints; the **per-query multi-layer FRI fold** is the one remaining block (only validated single-step in `frifold.cash`). `audit.py` attributes the gap to a cashc 0.13.0 single-function two-loop bug → needs `OP_DEFINE`/`OP_INVOKE` or hand-CashAssembly.

---

## Why this matters to us: it independently lands on our breakthrough

This is the same conclusion our own work reached on **2026-06-04** (see [[zk-alpha-forgeable-blocker]] and `fitting-under-10kb-midien.md`):

> The BCH "verifier > 10 KB script" ceiling was a **Blake3 artifact**. A sound STARK verifier on BCH only blew past 10 KB because Miden commits with Blake3 (no native opcode → ~14.5 KB of hand-rolled hashing). Swap the commitment hash to **SHA256** (native `OP_SHA256`) and the verifier collapses — we measured a **751 B** SHA256 fold-verifier; this external dev independently built a **3,215 B** fused SHA256 verifier (trace Merkle + composition + transcript).

Two independent parties converging on "commit with SHA256, verify natively on BCH" is strong external validation that the SHA256 route is the right architecture, not a one-off trick.

---

## Where it lines up — and where it does NOT — with our route

**The shared package is NOT a drop-in for our cross-chain swaps.** Two different architectures:

| | Our route | `zkstark_pkg` |
|---|---|---|
| Prover | **Miden VM** (we forked it to emit SHA256 commitments, proven 6/4) | **Bespoke hand-rolled STARK** (full control of prover + verifier) |
| Verifier must match | Miden's exact Fiat-Shamir challenger / PCS params (hard part — this *is* CB-1/CB-3) | Its own transcript (trivially matches, since they wrote both sides) |
| Use case | Cross-chain atomic settlement (BCH↔EVM, BCH↔Solana) | Single-chain private mixer / membership; cross-chain only as a **plain HTLC** (`apps/swap/`) |
| Maturity | Real proofs verify E2E on testnets; sound on-chain verifier still being wired | Off-chain sound; on-chain verifier ~80% assembled |

Key reads on the swap piece: `apps/swap/swap.py` + `htlc.cash` + `solana_htlc.rs` are an **ordinary sha256-hashlock HTLC** (claim reveals preimage, counterparty watcher claims the other leg). That is the *classic* atomic-swap design — **not** the trustless ZK-settlement (no-secret-reveal) model our `sol-bch-zk-server` / `bsc-bch-server` are built around. So their cross-chain leg is a step *back* from where our protocol is conceptually; their novelty is the **single-chain private STARK**, not cross-chain.

### What we can actually take from it

1. **Architectural confirmation** of the SHA256-commitment path (de-risks our Miden→SHA256 fork direction).
2. **A reference sound multi-query FRI verifier** (`stark.py` `verify()`) — exactly the shape our **Phase-B beta lacks** (CB-4: beta is a single-query Merkle-bound *fold checker*, not full FRI — no multi-query, no cross-layer consistency, no final-poly; a forged witness was accepted on Sepolia). Their `verify()` is a clean, readable template for "what a complete FRI verifier checks."
3. **Hiding (salted) Merkle + trace masking for ZK** — our flow doesn't mask; if we ever want the *user's* statement to be zero-knowledge (not just succinct), this is the recipe.
4. **The private-mixer / membership circuit** is a genuinely new capability (shielded BCH withdrawals) orthogonal to swaps — potential future product, not current roadmap.

### What it does NOT solve for us

- **Doesn't verify Miden proofs.** Our hard problem is mirroring *Miden's* SHA256 challenger byte-for-bit in BCH Script (CB-1/CB-3) — which we already proved bit-identical off-chain on **2026-06-05** (Phase 2b oracle parity GREEN). Their package sidesteps that by not using Miden at all.
- **Doesn't address CB-2 (delivery binding)** — neither package binds the proof to an actual cross-chain *delivery* (amount/asset/recipient); their swap leg uses a plain hashlock HTLC instead.
- **Still unaudited, conjectured soundness, reference-grade hash** — same audit gate we have.

---

## Status snapshot — our cross-chain ZK route (as of 2026-06-11)

From [[zk-alpha-forgeable-blocker]] + `CRITICAL_BUGS.md` + `PHASE2_STATUS.md`:

- **CB-1 (forgeable alpha):** alpha FRI verifier on all servers is forgeable — demonstrated draining real chipnet covenant + Sepolia escrow with no Miden proof. **Mainnet blocker.**
- **CB-4 (beta insufficient):** Phase-B *beta* (Blake3 Merkle-bound) was deployed (Sepolia `IntentFRIVerifierHTLCBeta`, Solana `verify_fri_witness_beta`) but is only a single-query fold checker — synthetic forged witness **accepted** on Sepolia. Real fix = full FRI low-degree verification (the thing the external `stark.py` demonstrates the shape of).
- **CB-2 (no delivery binding):** a malicious solver can claim a user's escrow with a forged witness + fake fill hash, delivering nothing. The Miden statement must attest to the **delivery**, not just "I know some tx-hash bytes."
- **Breakthrough (6/4):** size ceiling dissolved — Blake3→SHA256 ⇒ **751 B** sound BCH verifier; **Miden→SHA256 prover fork DONE & PROVEN** (`miden-vm prove --hasher sha256-256` → 70,818 B proof, verify PASS).
- **Phase 2b (6/5): GREEN** — TS `Sha256Challenger` oracle derives Miden's query indices **bit-for-bit** (`run_phase2b_parity.sh`). This is the CB-1/CB-3 foundation: the FS transcript the BCH covenant must mirror is now proven against Miden ground truth.
- **NEXT for us:** Phase 2c (BCH Script covenant re-derives that transcript on-chain) + Phase 2d (CB-2 delivery binding) + multi-query/index binding + ~37 KB witness handling (non-standard tx / witness split) + audit.

**Honest-path E2E still passes** on testnets in both directions with real proofs — the bugs are adversarial-only. Do not ship the ZK route to mainnet until a *sound* FRI verifier (not just Merkle binding) sits on the chain holding user funds, plus CB-2 delivery binding + audit.

---

## One-line takeaway

The community dev independently built and shipped a **working SHA256-commitment zk-STARK** that confirms our 6/4 "SHA256 dissolves the BCH 10 KB ceiling" finding and gives us a clean reference for a *complete* multi-query FRI verifier — the exact gap in our Phase-B beta. It does **not** shortcut our remaining work, because our route must verify **Miden's** transcript (their package rolls its own crypto and uses a plain HTLC for cross-chain). Useful as validation + reference, not as a drop-in. The novel-to-us piece is their **single-chain private mixer**, a possible future BCH-native shielded product.
