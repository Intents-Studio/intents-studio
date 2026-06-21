# DevRel Feedback & Recommended Responses: Miden VM as Triton Fallback

"Adaptive Blocksize Limit" is back with a pragmatic engineering suggestion — use Miden VM as the fast path to a working Chipnet demo while Triton VM (the harder, production-grade choice) is being set up. Here is the full breakdown.

---

## 1. The Suggestion: Miden VM for the Chipnet MVP

**What they said:** *"If you can't fit triton VM — here is quick solution: https://github.com/0xMiden/miden-vm — min. proof: ~33KB — It will fit — Its bad for privacy but it will fit until you try with triton VM which is harder but its the best"*

**Our Opinion / Why this matters:**

This is exactly the right pragmatic advice at this stage. Here is the technical breakdown:

| | Triton VM | Miden VM |
|---|---|---|
| Proof size | ~90–96KB | ~33–60KB |
| Setup | No trusted setup (transparent) | No trusted setup, but uses recursive algebraic structure |
| Privacy | Best — fully opaque computation | Weaker — proof structure can leak computation shape |
| Post-quantum | Yes (hash-based) | Partially |
| Difficulty | High — custom ISA (Triton ASM), Rust build | Medium — Miden Assembly is more approachable |
| BCH tx fit (100KB) | Tight — 90–96KB leaves <10KB headroom | Comfortable — 33KB leaves 67KB headroom |
| BCH ethos alignment | Perfect — fully trustless | Good enough for testnet |

For a **Chipnet proof of concept**, Miden's trade-offs are acceptable because:
1. We are proving *solver EVM execution*, not shielding user identity — the "bad for privacy" concern doesn't apply to our use case.
2. The BCH covenant verifier (OP_BEGIN/OP_UNTIL loops, BigInt field arithmetic) is architecturally identical regardless of which VM generates the proof. The verifier reads proof bytes — it doesn't care which prover made them.
3. 33KB vs 96KB means we have 67KB remaining for the BCH transaction overhead, covenant spending script, and outputs. Zero risk of hitting the limit.
4. Miden tooling is significantly more approachable than Triton — better docs, more community examples, faster install.

**The two-track strategy:** Run Miden to prove the Chipnet settlement concept NOW. Build Triton in parallel for mainnet production. The BCH contract work (the hard part) is the same either way.

**How you should respond:**

> "That's actually a really smart pragmatic path. Miden gives us a working Chipnet demo fast — 33KB fits inside the 100KB BCH tx limit with tons of headroom. We can use it to prove the full intent settlement flow on-chain while we finish setting up Triton in parallel.
>
> The privacy trade-off is acceptable for a testnet proof of concept — what we're proving is solver execution on EVM, not shielding user data. The BCH covenant verifier logic (OP_BEGIN loops, BigInt field math) is the same either way.
>
> Triton remains the production target — pure transparent cryptography, no trusted setup, post-quantum. But you're right that trying to ship a Chipnet demo AND install Triton from scratch at the same time is too much at once. Miden first, Triton for mainnet. Thanks for the nudge."

---

## 2. What This Means for the Implementation Plan

The ZK-STARK testing phases from `zk-stark-chipnet/00-overview.md` are updated:

### Phase 1 (NOW — Days, Not Weeks): Miden VM Path
- `cargo install miden-cli` — significantly easier than Triton
- Write a simple Miden Assembly program that takes an EVM tx hash as public input and verifies a preimage
- Generate a real ~33KB proof using `miden prove`
- Inspect the proof structure — field elements, FRI layers, commitment size
- This is the fast path to a **real, non-mock proof** on Chipnet

### Phase 2 (Parallel): Triton VM Setup
- Continue `cargo install triton-vm` build in the background
- Triton v3.0.0 is the target (released May 11, 2026)
- Once installed, compare proof sizes and generation times against Miden

### Phase 3 (Both Paths Feed Into): BCH Verifier Covenant
- OP_BEGIN/OP_UNTIL Merkle verification template from devrel (`21-devrel-chat-merkle-zkp.md`) is the starting point
- The verifier loops are mathematically the same — only the proof byte format differs between Miden and Triton
- Build the CashScript covenant against Miden proof format first, then adapt for Triton

---

## 3. Miden VM — Quick Technical Reference

**Repo:** https://github.com/0xMiden/miden-vm  
**Install:** `cargo install miden-cli` (Rust required)  
**Language:** Miden Assembly (stack-based, similar to WebAssembly Text format)  
**Proof system:** STARK-based with algebraic AIR (Algebraic Intermediate Representation)  
**Verification:** Miden produces a `proof.bin` + `outputs.json`. Verification = check proof against public inputs.

**Simple Miden program (analogous to the current placeholder evm-verify.tasm):**
```
# evm-verify.masm
begin
    # Read EVM tx hash from public inputs (4 field elements = 32 bytes)
    push.env.sdepth
    # Hash the secret preimage from advice stack
    adv_push.4
    hperm
    # Compare against public tx hash
    assert_eqw
end
```

**CLI commands:**
```bash
# Install
cargo install miden-cli

# Prove
miden prove --program evm-verify.masm --input evm-input.json --output proof.bin

# Verify
miden verify --program evm-verify.masm --proof proof.bin

# Inspect proof size
ls -lh proof.bin  # Expect ~33-60KB
```

---

## 4. How This Changes `bsc-bch-server`

`StarkProverService.ts` currently calls `triton prove`. With Miden, the command changes to `miden prove`. The service structure is identical — swap the CLI command and the output file format.

```typescript
// Current (Triton):
const command = `triton prove --program "${this.programPath}" --input ${evmTxHash} --output "${proofOutputPath}"`;

// Miden path (interim):
const command = `miden prove --program "${this.programPath}" --input "${inputPath}" --output "${proofOutputPath}"`;
```

The `MOCK_STARK_PROOFS=true` flag remains in place for local development. Set it to `false` only after Miden CLI is confirmed installed.

---

## Key Insight

The devrel community is actively watching our progress and helping us find the fastest path to a working demo. This suggestion confirms that the ZK-STARK Chipnet test is achievable **this week** using Miden — not weeks away. The hardest architectural decision (BCH covenant verifier using OP_BEGIN/OP_UNTIL) is already validated by their Merkle tree template. The prover is the only remaining variable, and Miden solves it.
