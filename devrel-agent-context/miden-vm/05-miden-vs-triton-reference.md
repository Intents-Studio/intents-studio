# Miden VM vs Triton VM — Technical Reference

Quick reference for explaining the two-track ZK strategy to developers, solvers, and the BCH community.

---

## Side-by-Side Comparison

| Property | Miden VM (`feat/miden-stark`) | Triton VM (`feat/triton-stark`) |
|---|---|---|
| **Proof system** | STARK (FRI-based) | STARK (FRI-based) |
| **Hash function** | RPO (Rescue Prime Optimized) | Tip5 (Tip5 permutation) |
| **Field** | Goldilocks (2^64 - 2^32 + 1) | Oxfoi (2^64 - 45×2^32 + 1) |
| **Proof size** | ~33KB | ~90–96KB |
| **BCH 100KB tx fit** | ✅ Comfortable | ⚠️ Tight (~4KB margin) |
| **Trusted setup** | None | None |
| **Post-quantum** | Partial | Yes (purely hash-based) |
| **Recursive proofs** | Yes (via Miden's rollup design) | Yes (native recursion) |
| **Windows install** | ✅ (`next` branch, no aux.rs) | ❌ (aux.rs reserved name) |
| **WSL install** | ✅ | ✅ |
| **Language** | Miden Assembly (`.masm`) | Triton Assembly (`.tasm`) |
| **Standard library** | Yes (`miden::core::crypto::*`) | Minimal |
| **Dev tooling** | Better (IDE support, examples) | Harder (niche) |
| **DevRel endorsement** | "Will fit, pragmatic path" | "Best current option cryptographically" |
| **BCH ethos** | Good enough for testnet | Perfect match |
| **Our use** | Stage 1 + 2 (Chipnet demo) | Stage 3 (Mainnet production) |

---

## Why Both?

**Miden first:**
- Faster path to a working Chipnet demo
- Smaller proofs = more headroom in BCH transactions
- Better tooling = faster development cycle
- Same BCH covenant structure (OP_BEGIN loops work for either proof format)

**Triton for production:**
- No privacy trade-offs (Miden leaks some computation structure)
- Fully post-quantum (purely hash-based, no algebraic assumptions)
- Perfect alignment with BCH's trustless, no-trusted-setup ethos
- BCH DevRel community explicitly endorses Triton as "the best current option cryptographically"
- The BCH covenant verifier code only needs minor adjustment for Triton's proof format

---

## Assembly Language Comparison

### Miden Assembly (`.masm`)
```masm
# Stack-based, similar to WebAssembly Text format
# Standard library available for common ops

use miden::core::crypto::hashes::blake3

begin
    adv_push.4          # load 4 elements from advice (secret)
    push.1.2.3.4        # push 4 public constants
    exec.blake3::merge  # compute blake3 hash (16→8 elements)
    assert_eqw          # assert top 4 == next 4
    assert_eqw
end
```

### Triton Assembly (`.tasm`)
```tasm
# Lower-level, register-style stack machine
# No standard library — all arithmetic is manual

read_io       # Read from public input
secret_in     # Read from private input
hash          # Hash the top element
eq            # Compare
assert        # Halt if false
halt
```

---

## BCH Transaction Size Budget

For a typical BCH intent settlement transaction:

```
Transaction overhead:        ~250 bytes
Input (covenant UTXO):       ~150 bytes
Unlocking script base:       ~100 bytes
STARK proof payload:
  ├── Miden: ~33,792 bytes   = 33KB  ✅ 66KB remaining
  └── Triton: ~92,160 bytes  = 90KB  ⚠️  9KB remaining
Outputs (2x P2PKH):         ~136 bytes
─────────────────────────────────────
Total (Miden):     ~34,428 bytes   (33% of 100KB limit)
Total (Triton):   ~92,796 bytes   (90% of 100KB limit)
```

With TxV5 read-only inputs (future):
```
Proof submitted once as read-only input
Each intent UTXO: ~0 bytes proof overhead
→ 400 intents × 0KB = 0KB proof cost
→ Only UTXO data (250 bytes each) matters
```

---

## FAQ for Devs

**Q: Why not use SNARKs instead?**  
STARKs need no trusted setup and are post-quantum. SNARKs (Groth16, PLONK) require a trusted ceremony ("toxic waste"). BCH's trustless ethos demands transparent cryptography.

**Q: Can Miden proofs be verified on BCH without the upgrade?**  
No. The FRI verification loop requires `OP_BEGIN`/`OP_UNTIL` (activated on Chipnet Nov 15, 2025; mainnet May 15, 2026) and BigInt arithmetic (activated May 2025).

**Q: How does proof size scale with program complexity?**  
Miden proof size is dominated by the FRI commitment structure (~33KB base) and grows slowly with execution trace length. Adding real EVM receipt verification (longer program) might push to ~50–60KB — still well within the 100KB limit.

**Q: What does the solver need to run this?**  
A machine with `miden-vm` installed (Rust build, ~5min). The proof generation itself takes 2–10 seconds on a modern CPU. Solvers running on Railway/VPS with Linux have no Windows compatibility issues.
