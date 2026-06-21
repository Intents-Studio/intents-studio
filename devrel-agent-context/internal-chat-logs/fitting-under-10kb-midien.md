What the "verifier-script-size ceiling" is
It's a single BCH consensus rule: MAX_SCRIPT_SIZE = 10,000 bytes — the maximum length of a script's bytecode that a node will parse and execute for one input. Your covenant (the "verifier") is a script, so its compiled bytecode must be ≤ 10,000 bytes or the network won't run it.

Why BCH caps it (it's intentional, not an oversight): it's a denial-of-service bound. Every full node must execute every input's script to validate a block. If scripts could be arbitrarily large, an attacker could stuff a block with giant scripts and force every node to burn unbounded CPU/memory. The 10KB cap bounds worst-case validation cost per input.

Why the May 2025 upgrade didn't raise it: the VM-Limits CHIP deliberately retargeted the other DoS limits — it removed the 201-op-count limit (→ a density-based op-cost budget) and raised the stack-element size (520 → 10,000), so contracts can do ~100× more compute and handle bigger data items. But it kept MAX_SCRIPT_SIZE at 10,000 as the remaining DoS bound on raw program length. So: the upgrade let scripts do more, not be bigger.

Why our verifier is above 10,000 bytes
Here's the decisive measurement — same FRI verification, two versions:

Verifier	Size	Difference
fold-only (Goldilocks fold + Fiat-Shamir)	337 B	✅ fits — but forgeable
fold + Blake3 Merkle (the sound binding)	14,855 B	❌ over
The entire ~14.5KB jump is one thing: Blake3 implemented in Script. BCH has native OP_SHA256 (one opcode), but no Blake3 opcode. Miden's FRI commitments are Blake3 Merkle trees, so to verify them on-chain you must recompute Blake3 by hand out of primitive ops. That's what the op histogram shows — it's not crypto-shaped, it's a hash function built from arithmetic:

200 OP_XOR + 328 OP_ADD + rotations done via 84 OP_DIV / 89 OP_MUL / 252 OP_SPLIT → that's the Blake3 G-function / 7-round compression, unrolled/looped.
650 OP_BIN2NUM + 320 OP_NUM2BIN → constantly converting between byte-strings (for hashing) and VM numbers (for arithmetic), because the two halves speak different types.
351 OP_MOD each preceded by pushing the 8-byte Goldilocks prime → ~3KB just in repeated constant pushes for the field reduction.
863 OP_PICK + 989 OP_ROLL → stack juggling to keep the fold state + Merkle state + parsed openings in order.
693 OP_CAT → reassembling 64-byte blocks to feed each Blake3 compression.
So: the fold part is cheap (337 B). The soundness part — proving each opening actually belongs to the committed Merkle root — requires Blake3, and Blake3-without-a-native-opcode is ~14.5KB of hand-rolled hashing. That's the whole story.

Why you can't just shrink it under 10KB
Can't swap Blake3 for native SHA256: to verify Miden's Merkle tree you must use the same hash Miden committed with. Miden's FRI uses Blake3/RPO — not SHA256. Use a different hash and you're verifying a different tree → meaningless. You're locked into computing Blake3.
Can't drop the Merkle: that's exactly what makes it forgeable (the 337-byte version). The Merkle binding is the soundness.
Multi-query makes it bigger, not smaller: real FRI soundness needs many query positions verified, each with its own Merkle path → more, not less.
So the ceiling is a fixed 10KB DoS limit, and our verifier blows past it because a sound STARK verifier requires hand-computing Blake3 in Bitcoin Script, which alone is bigger than the entire allowed script. That's the irreducible conflict — and it's why "verify on a chain that has the right cryptographic primitives" (EVM pairings, Solana syscalls) is the way out, not a smaller proof.

Want me to go deeper on any piece — e.g., exactly how much a single Blake3 compression costs in Script, or whether a fundamentally different commitment scheme (one BCH can hash natively) could ever make an on-chain verifier fit?

is there any other way, check even themidenvm folder,repo,
Good instinct — there is one avenue I flagged in passing that's worth a real dig: the hash function. The 14.5KB is almost entirely hand-rolled Blake3. BCH has native OP_SHA256. So the real question is: can Miden commit its FRI Merkle trees with SHA256 (or another hash BCH does natively)? If yes, a sound verifier could shrink dramatically. Let me check the miden-vm repo for what hashers it actually supports.

Bash Search miden-vm for supported hash functions / FRI hasher
IN
cd "/c/Users/Antony Dev/Desktop/Movement/movedapp/ubuntu/Intent-protocol/miden-vm" && echo "=== hasher options / FRI hash config ===" && grep -rinE "sha256|sha2|keccak|blake3|\bRPO\b|rpx|poseidon|monolith|hasher|hash_fn|HashFn|RandomCoin|MerkleTree" --include="*.rs" --include="*.toml" air/ core/ processor/ prover/ verifier/ Cargo.toml 2>/dev/null | grep -viE "test|//|comment" | grep -iE "hasher|blake3|sha256|keccak|poseidon|rpo|rpx|monolith|random_coin" | head -30

OUT
=== hasher options / FRI hash config ===
air/src/config.rs:12:        blake::Blake3Hasher,
air/src/config.rs:13:        keccak::{Keccak256Hash, KeccakF, VECTOR_LEN},
air/src/config.rs:14:        poseidon2::Poseidon2Permutation256,
air/src/config.rs:15:        rpo::RpoPermutation256,
air/src/config.rs:16:        rpx::RpxPermutation256,
air/src/config.rs:23:        hasher::{ChainingHasher, SerializingStatefulSponge, StatefulSponge},
air/src/config.rs:26:            CompressionFunctionFromHasher, CryptographicPermutation, PaddingFreeSponge,
air/src/config.rs:172:pub type Poseidon2Config =
air/src/config.rs:173:    MidenStarkConfig<AlgLmcs<Poseidon2Permutation256>, AlgChallenger<Poseidon2Permutation256>>;
air/src/config.rs:183:pub fn poseidon2_config(
air/src/config.rs:185:) -> MidenStarkConfig<AlgLmcs<Poseidon2Permutation256>, AlgChallenger<Poseidon2Permutation256>> {
air/src/config.rs:186:    alg_config(params, Poseidon2Permutation256)
air/src/config.rs:190:pub fn rpx_config(
air/src/config.rs:192:) -> MidenStarkConfig<AlgLmcs<RpxPermutation256>, AlgChallenger<RpxPermutation256>> {
air/src/config.rs:193:    alg_config(params, RpxPermutation256)
air/src/config.rs:227:    ChainingHasher<Blake3Hasher>,
air/src/config.rs:228:    CompressionFunctionFromHasher<Blake3Hasher, COMPRESSION_INPUTS, BLAKE_DIGEST_SIZE>,
air/src/config.rs:235:    SerializingChallenger64<Felt, HashChallenger<u8, Blake3Hasher, BLAKE_DIGEST_SIZE>>;
air/src/config.rs:238:pub fn blake3_256_config(params: PcsParams) -> MidenStarkConfig<BlakeLmcs, BlakeChallenger> {
air/src/config.rs:240:        ChainingHasher::new(Blake3Hasher),
air/src/config.rs:241:        CompressionFunctionFromHasher::new(Blake3Hasher),
air/src/config.rs:243:    let mut challenger = SerializingChallenger64::from_hasher(vec![], Blake3Hasher);
air/src/config.rs:252:const KECCAK_WIDTH: usize = 25;
air/src/config.rs:254:const KECCAK_RATE: usize = 17;
air/src/config.rs:256:const KECCAK_DIGEST: usize = 4;
air/src/config.rs:258:const KECCAK_CHALLENGER_DIGEST_SIZE: usize = 32;
air/src/config.rs:261:type KeccakMmcsSponge = PaddingFreeSponge<KeccakF, KECCAK_WIDTH, KECCAK_RATE, KECCAK_DIGEST>;
air/src/config.rs:264:type KeccakLmcs = LmcsConfig<
air/src/config.rs:267:    SerializingStatefulSponge<StatefulSponge<KeccakF, KECCAK_WIDTH, KECCAK_RATE, KECCAK_DIGEST>>,
air/src/config.rs:268:    CompressionFunctionFromHasher<KeccakMmcsSponge, COMPRESSION_INPUTS, KECCAK_DIGEST>,
Shell cwd was reset to c:\Users\Antony Dev\Desktop\Movement\movedapp\ubuntu\Intent-protocol\.claude
This is a real lead. air/src/config.rs shows Miden (on Plonky3) supports swappable hash functions for the FRI commitments — Blake3, Keccak, Poseidon2, RPO, RPX. The 14.5KB was all hand-rolled Blake3 because BCH has no Blake3 opcode. But BCH has native OP_SHA256 — so if Miden can commit with SHA256, the Merkle verification becomes native and tiny. Let me check whether SHA256 is available (or only Keccak).

Bash Check for SHA256 hasher support in miden-vm
IN
cd "/c/Users/Antony Dev/Desktop/Movement/movedapp/ubuntu/Intent-protocol/miden-vm" && echo "=== sha256 anywhere in config/deps? ===" && grep -rinE "sha256|sha-256|sha2|Sha256" --include="*.rs" --include="*.toml" . 2>/dev/null | grep -v target/ | head -20; echo "=== available hash configs (public fns in config.rs) ===" && grep -nE "pub fn .*config|pub type .*Config" air/src/config.rs 2>/dev/null | head -20; echo "=== plonky3 hash crates in Cargo ===" && grep -rinE "p3-(blake3|keccak|sha256|poseidon2|monolith|rescue)|plonky3" Cargo.toml */Cargo.toml 2>/dev/null | grep -v target/ | head -15

OUT
=== sha256 anywhere in config/deps? ===
./air/src/constraints/stack/stack_arith/tests.rs:274:fn stack_arith_u32mul_constraints_allow_non_u32_sha256_rotr_operand() {
./air/src/constraints/stack/stack_arith/tests.rs:304:fn stack_arith_u32div_constraints_allow_non_u32_sha256_shr_operand() {
./core/src/lib.rs:104:            sha2::{Sha256, Sha512},
./crates/lib/core/src/handlers/sha512.rs:1://! SHA2-512 precompile for the Miden VM.
./crates/lib/core/src/handlers/sha512.rs:3://! This mirrors the Keccak256 precompile flow but targets SHA2-512. Execution-time handlers read
./crates/lib/core/src/handlers/sha512.rs:33:    /// SHA2-512 event handler invoked when the VM emits a hash request.
./crates/lib/core/src/handlers/sha512.rs:35:    /// Reads packed bytes from memory, computes the SHA2-512 digest, extends the advice stack with
./crates/lib/core/src/handlers/sha512.rs:78:// SHA2-512 DIGEST
./crates/lib/core/src/handlers/sha512.rs:81:/// SHA2-512 digest represented as 16 field elements (u32-packed).
./crates/lib/core/src/handlers/sha512.rs:106:// SHA2-512 PREIMAGE
./crates/lib/core/tests/crypto/eddsa_ed25519.rs:6://! - Full message flow recomputes k-digest via SHA2-512 and verifies signatures
./crates/lib/core/tests/crypto/eddsa_ed25519.rs:25:    hash::{poseidon2::Poseidon2, sha2::Sha512},
./crates/lib/core/tests/crypto/mod.rs:11:mod sha256;
./crates/lib/core/tests/crypto/sha256.rs:2:use miden_crypto::hash::sha2::Sha256;
./crates/lib/core/tests/crypto/sha256.rs:10:const INVALID_SHA256_MESSAGE_WORD: &str = "invalid sha256 message word";
./crates/lib/core/tests/crypto/sha256.rs:11:const SHA256_HASH_SOURCE: &str = "
./crates/lib/core/tests/crypto/sha256.rs:12:    use miden::core::crypto::hashes::sha256
./crates/lib/core/tests/crypto/sha256.rs:15:        exec.sha256::hash
./crates/lib/core/tests/crypto/sha256.rs:17:const SHA256_MERGE_SOURCE: &str = "
./crates/lib/core/tests/crypto/sha256.rs:18:    use miden::core::crypto::hashes::sha256
=== available hash configs (public fns in config.rs) ===
40:pub type MidenStarkConfig<L, Ch> =
172:pub type Poseidon2Config =
176:pub fn rpo_config(
183:pub fn poseidon2_config(
190:pub fn rpx_config(
238:pub fn blake3_256_config(params: PcsParams) -> MidenStarkConfig<BlakeLmcs, BlakeChallenger> {
281:pub fn keccak_config(params: PcsParams) -> MidenStarkConfig<KeccakLmcs, KeccakChallenger> {
=== plonky3 hash crates in Cargo ===
Shell cwd was reset to c:\Users\Antony Dev\Desktop\Movement\movedapp\ubuntu\Intent-protocol\.claude
This changes my answer — there is a credible "other way," and it was sitting in the repo. Here's what I found.

Miden's FRI hash is swappable — and that's the whole game
air/src/config.rs defines the STARK/FRI commitment hash as a pluggable config:

rpo_config, poseidon2_config, rpx_config (algebraic), blake3_256_config (what's used), keccak_config (Keccak256).
No sha256_config. SHA256 exists in Miden only as an in-VM guest op (exec.sha256::hash), not as a commitment hasher.
Why that matters: the 14,855-byte blowup is entirely hand-rolled Blake3 (BCH has no Blake3 opcode). BCH does have native OP_SHA256. So the verifier is huge only because Miden commits with Blake3 instead of a hash BCH can do natively.

The "other way": commit with SHA256
If Miden committed its FRI Merkle trees and Fiat-Shamir challenger with SHA256 (mirroring the existing keccak_config → a new sha256_config: SHA256 LMCS + SHA256 challenger), then the BCH covenant verifies the real FRI using native OP_SHA256 — no hand-rolled hashing at all. The verifier collapses from ~14.5KB to roughly:

fold-only baseline: 337 B
native-SHA256 Merkle path verification (looped): ~a few hundred bytes
multi-query loop: code stays small (the witness grows, not the code)
→ plausibly ~1–3KB total → under the 10,000-byte limit. Native hashing removes the one thing that didn't fit.

And importantly: using SHA256 for commitments is mostly free on the prover (it's plain CPU hashing of the trace, not proven in-circuit) — so it doesn't blow up proof size or require proving SHA256 inside the STARK. Blake3 was picked for CPU speed; Keccak config exists for EVM; a SHA256 config is the natural one for Bitcoin-family chains and just isn't there yet.

Honest caveats (it's a real path, not a free lunch)
Requires forking Miden/Plonky3 to add sha256_config (mirror keccak_config). Bounded, but it's prover-stack work + maintenance.
You still must build the sound multi-query SHA256-Merkle FRI verifier in BCH Script and measure it actually fits <10KB (plausible, unproven — needs a spike).
Still need CB-2 delivery binding and multi-query for real soundness.
Unaudited novel crypto → audit required.
The current covenant's Fiat-Shamir uses SHA256 but Miden's Blake3 config uses Blake3 — so today they don't even match (another reason it's unsound). A SHA256 config makes them consistent and BCH-native.
So, revised verdict
With stock Miden (Blake3): infeasible (14,855B > 10KB) — unchanged.
With a SHA256-commitment Miden config: potentially feasible — native OP_SHA256 could bring a sound verifier under 10KB. This is the avenue the devrel chats never explored (they were fixated on proof size + Quantumroot, never the verifier's hash choice).
This genuinely reopens BCH-on-chain sound verification as a candidate. Let me update the feasibility doc to reflect it.

Edit c:\Users\Antony Dev\Desktop\Movement\movedapp\ubuntu\Intent-protocol\P0_FEASIBILITY.md
Added 22 lines
Let me clean up the temp measurement script and update tracking to reflect this new avenue.

Bash Remove temp sizing script
IN
rm -f "/c/Users/Antony Dev/Desktop/Movement/movedapp/ubuntu/Intent-protocol/bsc-bch-server/tests/_sizes_fit.ts"; echo "cleaned temp sizing script (results in P0_FEASIBILITY.md)"

OUT
cleaned temp sizing script (results in P0_FEASIBILITY.md)
Update Todos

Measured: proof 34.5KB (off-chain), witness 432B-37KB (fits), fold-only verifier 337B (fits), sound Blake3 verifier 14,855B (over 10KB, VM-rejected)

DevRel findings saved (DEVREL_SOLUTION_FINDINGS.md): verifier-size limit never identified; no solution discussed

Verifier-size ceiling explained + SHA256-commitment avenue found in miden-vm repo (revises P0_FEASIBILITY)

CANDIDATE NEXT: feasibility spike of SHA256-commitment Miden config → native OP_SHA256 BCH verifier <10KB?
Done — and your nudge to check the repo paid off. Summary of where this leaves us:

Saved
DEVREL_SOLUTION_FINDINGS.md — devrel never identified the verifier-size ceiling; the "ZK verifier fits on-chain" belief came from conflating Quantumroot's hash-signature verifier (and proof size) with a STARK verifier. No solution was discussed because the problem wasn't recognized.

The ceiling, recapped
MAX_SCRIPT_SIZE = 10,000 bytes — an intentional BCH DoS limit on verifier-script bytecode, kept (not raised) by the May upgrade. Our sound verifier is 14,855 bytes, and the entire overage is hand-rolled Blake3 (BCH has no Blake3 opcode).

The other way (the real find)
Miden's FRI commitment hash is pluggable (air/src/config.rs: Blake3/Keccak/Poseidon2/RPO/RPX). BCH has native OP_SHA256. Add a sha256_config to Miden (mirroring the existing keccak_config) → the BCH covenant verifies the real FRI with native SHA256 → the verifier drops from ~14.5KB to an estimated ~1–3KB → fits under 10KB. And SHA256 commitments are ~free on the prover (CPU hashing, not in-circuit), so proof size is unaffected.

So the verdict is now: infeasible with stock Blake3-Miden; potentially feasible with a SHA256-commitment Miden config. The door isn't closed — it just needs a hash nobody switched to.

Honest caveats (so it's not oversold)
A prover-stack fork (Miden/Plonky3) + then building and measuring the sound multi-query SHA256-Merkle verifier actually fits <10KB + CB-2 delivery binding + an audit. Significant but bounded — and it's the path that could keep BCH as a genuine on-chain ZK verifier instead of falling back to HTLC/SNARK.

Concrete next step (your call)
A feasibility spike: prototype the SHA256-Merkle FRI verifier in BCH Script (multi-query) and measure whether it fits under 10KB — the same way P0 measured the Blake3 one. That single number tells us if the SHA256 path is real. Want me to start that spike (it's pure local measurement — no funds, no proving fork yet, just: build the native-SHA256 Merkle+fold verifier ASM and compile it to check the byte size)?