# BCH Intents — Summary of Design & Discussions with DevRel

## What We Are Building

**BCH Intents** is an intent-based swap protocol on Bitcoin Cash. Instead of users executing trades directly against an AMM, users declare **what they want** (an Intent), and professional market makers (Solvers) compete to fulfill it.

Think **CoW Protocol / UniswapX**, but built natively on the BCH UTXO model using **CashScript covenants** and **HTLCs**.

---

## Protocol Design

### Same-Chain Swaps (BCH ↔ CashTokens)
- **Mechanism:** Dutch Auction & Limit Order covenants enforced via CashScript
- **How:** User locks BCH/tokens into a covenant. The contract uses Introspection opcodes to verify the Solver paid the correct amount based on elapsed time. If verified → atomic swap completes.
- **Key Innovation:** Recursive covenants simulate state on a stateless UTXO chain. Price decay is enforced entirely on-chain.

### Cross-Chain Swaps (BCH ↔ SOL / Movement)
- **Mechanism:** Hash Time-Locked Contracts (HTLCs)
- **How:** User generates a secret, locks BCH with the hash. Solver sees the lock, locks SOL on Solana with the same hash. User claims SOL (revealing secret), Solver claims BCH using the revealed secret.
- **Key Difference from bridges:** No wrapped tokens, no multisig custody. Native assets only. Atomic: either both sides complete or both refund.

---

## The SDK — dApps Can Integrate

We built a modular, TypeScript SDK (`@bch-intents/sdk`) so any dApp, wallet, or bot can integrate with 3 lines of code:

| Package | Purpose |
|---|---|
| `sdk-cashtokens` | Fluent IntentBuilder for same-chain Dutch Auctions & Limit Orders |
| `sdk-cross-chain` | HTLC secret generation, hash commitments, timelock recommendations |
| `sdk-order-book` | RelayerClient (HTTP + WebSocket) with query engine |
| `sdk-wallet-adapter` | Generic `BCHSigner` interface — any wallet can plug in |
| `sdk-contracts` | Pre-compiled CashScript covenant artifacts |

**GitHub:** https://github.com/Intents-Swaps/bch-intents-sdk

---

## Key Design Discussions with DevRel

### 1. Shared Liquidity Moat (with @fxcfg)
- Every frontend that uses our SDK routes orders into the **same** solver network
- You can't fork a network effect — the shared intent pool is the un-forkable moat
- Frontends compete on UX. Solvers compete on speed. The protocol is neutral.

### 2. Covenant-Enforced Frontend Fees
- Frontends can optionally append a fee output to the user's covenant
- ANY solver filling the order is cryptographically **forced** to pay the frontend its commission
- A dev can spin up a UI, use our SDK, and monetize immediately without running solver infrastructure

### 3. Security Audit (Sayoshi Nakamario)
- **Finding 1:** `tx.locktime` dual interpretation (block height vs timestamp). Fixed with `require(currentTime >= 500000000)`.
- **Finding 2:** Permissionless `fill()` could drain 3rd-party UTXOs. Fixed with `require(tx.inputs.length == 2)`.
- Contracts remain permissionless by design (no resolver whitelist).

### 4. Architecture Comparison  
- Similar to **THORChain** (off-chain watchers, on-chain settlement) but:
  - Permissionless resolvers (no RUNE bonding)
  - JIT liquidity (no AMM pools)
  - Covenant enforcement (not economic slashing)
- Closer analogy: **CoW Protocol / UniswapX** on UTXO chains

---

## Phase 2 Roadmap (STARK / 2026 Upgrades)

### 2026 Primitives (`OP_BEGIN` / `OP_UNTIL`)
- Enables non-linear pricing curves (exponential Dutch Auctions)
- Massive byte-cost savings via iterative math in-script

### Triton VM zk-STARKs
- Solver generates a STARK proof that a Solana tx actually happened
- BCH contract verifies the proof on-chain → **fully trustless cross-chain settlement**
- Chose Triton over Miden: no trusted setup, post-quantum secure, transparent cryptography
- ~90KB proof fits inside current 100KB tx limit

### TxV5 (Read-Only Inputs)
- Solver posts STARK proof **once** as a read-only input
- Hundreds of Intent covenants verify it simultaneously with **zero byte overhead**
- Combined with CashToken Aggregation (Quantumroot) → batch-sweep 400+ intents against one proof

---

## Current Status
- ✅ MVP contracts audited and deployed on Chipnet
- ✅ SDK published to GitHub with full test suite
- ✅ Relayer running with Swagger API docs at `/docs`
- ✅ Docusaurus documentation site with integration guides
- ⏳ Frontend fee covenant variants (deferred)
- ⏳ STARK integration (Phase 2 — long-term research)
