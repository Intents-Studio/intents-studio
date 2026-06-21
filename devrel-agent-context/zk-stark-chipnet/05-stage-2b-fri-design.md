# Stage 2b — Full On-Chain FRI Verification: Design & Toolchain Findings

**Created:** 2026-05-13
**Status:** Design phase — toolchain audit complete
**Branch (target):** `feat/miden-stark-fri`

This document locks the technical assumptions for Stage 2b. It is the DevRel-facing reference: what we build, what the toolchain forces us to do, and what the BCH primitives buy us.

---

## 1. Toolchain Audit Findings (Milestone 2b.0)

### cashc 0.12.1 — no loop syntax

We probed the latest CashScript compiler (`cashc 0.12.1`, the version that produced our current `StarkVerifier.json` artifact) with both `for` and `while` constructs. Both fail to parse:

```
contracts/LoopProbe.cash:
    for (int i = 0; i < n; i = i + 1) { ... }
→ Missing '=' at '(' at Line N, Column N
```

Inspecting the cashc 0.12.1 lexer (`node_modules/cashc/dist/grammar/CashScriptLexer.js`) confirms the literal keyword set is:

```
'pragma', ';', 'cashscript', '^', '~', '>=', '>', '<', '<=', '=',
'contract', '{', '}', 'function', '(', ',', ')', 'require',
'if', 'else',         ← only control flow available
'console.log', 'new', '[', ']',
'tx.outputs', '.value', '.lockingBytecode', '.tokenCategory',
'.nftCommitment', '.tokenAmount', 'tx.inputs',
'.outpointTransactionHash', '.outpointIndex', '.unlockingBytecode',
'.sequenceNumber', '.reverse()', '.length', '.split', '.slice',
'!', '-', '*', '/', '%', '+', '==', '!=', '&', '|', '&&', '||',
'constant', 'int', 'bool', 'string', 'pubkey', 'sig', 'datasig'
```

**There is no `for`, `while`, `loop`, `begin`, or `until` keyword in cashc 0.12.1.**

### libauth — `OP_BEGIN`/`OP_UNTIL` are reachable via the BCH CHIPs instruction set

`@bitauth/libauth` ships a `bch-chips-opcodes.d.ts` enum (the BCH CHIPs / May 2026 upgrade instruction set) that exposes:

```ts
OP_VERIF    = 101,  // alias for OP_BEGIN
OP_BEGIN    = 101,
OP_VERNOTIF = 102,  // alias for OP_UNTIL
OP_UNTIL    = 102,
```

All numeric opcodes we need for Goldilocks field arithmetic are present in the same enum: `OP_ADD = 147`, `OP_SUB = 148`, `OP_MUL = 149`, `OP_DIV = 150`, `OP_MOD = 151`, `OP_NEGATE = 143`.

### Implication

Stage 2b verifier scripts cannot be written in CashScript today. They must be produced as raw BCH Script and packaged into a CashScript-compatible JSON artifact manually (`bytecode`, `abi`, `constructorInputs`). The existing `StarkVerifier.json` already shows this format — its bytecode is the literal ASM string `"OP_OVER OP_HASH160 OP_EQUALVERIFY OP_CHECKSIGVERIFY ..."`. Adding `OP_BEGIN`/`OP_UNTIL` and the BigInt opcodes to such a string compiles fine via cashscript's runtime, because cashscript's `Contract` constructor consumes the ASM directly and the BCH CHIPs VM evaluates it.

---

## 2. The Path: Hand-Crafted ASM + Artifact Wrappers

Stage 2b ships three covenant artifacts. Each is produced by a small TypeScript builder script that emits the ASM string and packages it into a JSON file that `new Contract(artifact, args, { provider })` can consume:

| Artifact | Builder | Purpose |
|---|---|---|
| `MerkleVerifier.json` | `scripts/build_merkle_verifier.ts` | Standalone Merkle path verifier (milestone 2b.1) |
| `GoldilocksField.json` | n/a — header file included by FRI builder | Goldilocks `add`/`mul`/`neg`/`inv` ASM fragments |
| `StarkVerifierFRI.json` | `scripts/build_stark_verifier_fri.ts` | Full FRI verifier (milestone 2b.5) |

The builder approach keeps version-control friendly diffs (we read the ASM as source) while bypassing the cashc limitation.

---

## 3. The DevRel Merkle Template (Verbatim)

From `21-devrel-chat-merkle-zkp.md`, the reference loop we port into milestone 2b.1:

```text
OP_DUP
<0> OP_DEFINE
OP_SHA256

OP_BEGIN
    OP_SWAP
    <33>
    OP_SPLIT

    OP_SWAP
    <32>
    OP_SPLIT

    <3>
    OP_ROLL

    OP_SWAP

    OP_IF
        OP_SWAP
    OP_ENDIF

    OP_CAT
    OP_SHA256

    OP_OVER
    <0>
    OP_EQUAL
OP_UNTIL

OP_NIP

<NOTE_MERKLE_ROOT>
OP_EQUALVERIFY
```

**Semantics:**
- Path is laid out as 33-byte segments: 32-byte sibling, then 1-byte left/right flag.
- Each iteration splits off one segment, conditionally swaps based on the flag, concatenates, and sha256-hashes.
- The loop exits when `OP_OVER <0> OP_EQUAL` is true, i.e., when path is exhausted.
- Final value is compared against the committed root.

This pattern is what milestone 2b.1 will deploy and exercise on Chipnet end-to-end before milestone 2b.5 layers in FRI math.

---

## 4. FRI Commitment Hash — Corrected Finding (2026-05-13)

**Original assumption:** Miden supports sha256 as an FRI hasher; BCH verifies each commitment with `OP_SHA256`.

**Actual miden-vm v0.24.0 `--hasher` options:** `blake3-256 | rpo | rpx | poseidon2` — **no sha256**.

The default hasher is `blake3-256`. RPO is a separate algebraic option (expensive on BCH script). sha256 is not available as an outer FRI commitment hash in this Miden version.

### Revised Architecture

| Layer | Hash | BCH opcode |
|---|---|---|
| FRI commitment tree (outer proof) | **blake3-256** (Miden default) | Must implement blake3 in BCH Script |
| Program-semantic commitment (what the program proves) | **sha256** (via Miden stdlib `std::crypto::hashes::sha256` inside `.masm`) | `OP_SHA256` — single opcode |

**Why this still works:**

1. The Miden programs (milestone 2b.3) hash the tx data with sha256 **inside the program** and assert the output matches the public commitment. BCH verifies this semantic layer with `OP_SHA256`.

2. The outer FRI structure (commitment Merkle tree) uses blake3-256. BCH Script can implement blake3 using the re-enabled bitwise opcodes (OP_AND, OP_OR, OP_XOR) from May 2026 and OP_SPLIT/OP_CAT for word rotation. Blake3 uses ARX (add-rotate-xor) operations with 32-bit words — ~7 rounds × 8 quarter-rounds. This is the hard part of Stage 2b.5.

**Milestone 2b.3 scope (corrected):** Create sha256-committed `.masm` programs that pass `--hasher blake3-256`. The BCH covenant verifies the program's sha256-based public outputs; full FRI blake3 path verification comes in milestone 2b.5.

---

## 5. Goldilocks Field on BCH

**Modulus:** `p = 2^64 − 2^32 + 1 = 18,446,744,069,414,584,321`

**Operations needed:**

| Operation | ASM sketch |
|---|---|
| `add(a, b) mod p` | `OP_ADD <p> OP_MOD` |
| `mul(a, b) mod p` | `OP_MUL <p> OP_MOD` |
| `neg(a) mod p` | `<p> OP_SWAP OP_SUB` |
| `inv(a)` via Fermat | square-and-multiply loop over `e = p − 2` using `OP_BEGIN`/`OP_UNTIL` |
| `pow(a, e)` | same square-and-multiply pattern |

Native BigInts (May 2025 upgrade) make `OP_MUL` between two 64-bit elements emit a 128-bit intermediate that `OP_MOD` reduces back to a field element. **All this is free in opcode count** — the cost lives in the new flexible VM cost accounting, which we measure empirically in milestone 2b.2.

**Inverse optimisation.** Fermat inverse is ~64 iterations of square-and-multiply. To stay safe under VM cost, we will **precompute inverses off-chain** and verify them on-chain with one multiplication: `assert(a * a_inv mod p == 1)`. The witness carries `a_inv` as a field-element push.

---

## 6. Witness Layout: Splitting the 35KB Proof

The Miden proof binary is ~33,000 bytes after milestone 2b.3. Per-input scriptSig is bounded by BCH standard relay (10 KB historically; relaxed by P2S in 2026). The structured proof gets split into multiple push args:

| Arg | Size (approx) | Content |
|---|---|---|
| `pubKey` | 33 B | solver pubkey |
| `sig` | 72 B | solver signature |
| `evmTxHash` | 32 B | bound output |
| `friCommitments` | ~1 KB | concat of ~30 sha256 roots (32 B each) |
| `friOpenings` | ~25 KB | per query × layer: index + evalPoint + sibling path |
| `finalPolynomial` | ~32 B | degree-1 coefficients |
| `inverseHints` | ~1 KB | precomputed inverses for Fermat shortcut |

If the total exceeds the per-input limit, we split across two inputs: one input carries `friCommitments + finalPolynomial`, the second carries `friOpenings + inverseHints`. Each input runs a slice of the verification script and both must succeed for the spend to settle.

---

## 7. Why Cashscript Stays the Wrapper

For everything that does NOT need a loop — solver auth, signature check, output binding — we keep the existing `StarkVerifier.cash` pattern. Stage 2b coexists with Stage 2a:

- `StarkVerifier.cash` (commit-hash variant, current) — keep deployed for fallback
- `StarkVerifierFRI.json` (raw script, new) — built by `scripts/build_stark_verifier_fri.ts`

The relayer picks one based on `intent.useStarkFRI`. Phase A keeps the solver-sig gate inside the FRI covenant as belt-and-suspenders. Phase B (after audit) removes it: covenant becomes fully trustless.

---

## 8. References

| Resource | Where |
|---|---|
| DevRel Merkle template | `devrel-agent-context/21-devrel-chat-merkle-zkp.md` |
| Miden VM stdlib (sha256) | https://github.com/0xMiden/miden-vm/tree/main/stdlib/asm/crypto/hashes |
| winter-fri proof layout | https://github.com/facebook/winterfell/tree/main/fri |
| libauth bch-chips opcodes | `bch-intents-demo/node_modules/@bitauth/libauth/build/lib/vm/instruction-sets/bch/chips/bch-chips-opcodes.d.ts` |
| Stage 2a status | `devrel-agent-context/zk-stark-chipnet/zk-integration-status.md` |
| Stage 2a EVM contract | `contracts-evm/STAGE_2A_EVM_STARK.md` |
| Plan file | `~/.claude/plans/c-users-antony-dev-desktop-movement-move-luminous-kahn.md` |

---

## 9. What This Doc Locks

After this design is signed off, the rest of Stage 2b proceeds against these fixed assumptions:

1. **Loops:** raw BCH Script + libauth `OP_BEGIN`/`OP_UNTIL`. No cashscript loop syntax.
2. **Hash:** sha256 everywhere in the FRI commitment tree. RPO deferred to a hypothetical Stage 2c.
3. **Field arithmetic:** native BCH `OP_MUL`/`OP_MOD` + Goldilocks modulus pushed inline; inverses precomputed off-chain and verified via single multiplication.
4. **Artifact format:** hand-built JSON wrappers, drop-in compatible with `cashscript`'s `Contract` constructor.
5. **Coexistence:** Stage 2a commit-hash covenant stays in production. Stage 2b is opt-in via `intent.useStarkFRI`.
