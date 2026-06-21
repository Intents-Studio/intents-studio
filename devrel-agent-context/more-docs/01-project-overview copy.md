# 🔀 Intents Swap — Trustless Intent-Based Cross-Chain Protocol for Bitcoin Cash

> **Tagline:** _Sign your intent. Solvers compete. You get the best price — trustlessly, across any chain._

---

## 📋 Table of Contents

1. [Executive Summary](#executive-summary)
2. [The Problem](#the-problem)
3. [Our Solution: Intents, Not Transactions](#our-solution-intents-not-transactions)
4. [Architecture Deep Dive](#architecture-deep-dive)
5. [Smart Contracts](#smart-contracts)
6. [The Relayer Network](#the-relayer-network)
7. [Frontend & User Experience](#frontend--user-experience)
8. [Cross-Chain Expansion: Beyond BCH ↔ Solana](#cross-chain-expansion-beyond-bch--solana)
9. [Integration with 2026 BCH Primitives](#integration-with-2026-bch-primitives)
10. [Zero-Knowledge Proofs & Triton VM Roadmap](#zero-knowledge-proofs--triton-vm-roadmap)
11. [Ecosystem Integrations](#ecosystem-integrations)
12. [Security Model](#security-model)
13. [Repositories & Deliverables](#repositories--deliverables)
14. [Roadmap](#roadmap)
15. [Team & Contact](#team--contact)

---

## Executive Summary

**Intents Swap** is a trustless, intent-based swap protocol that brings modern DeFi composability to Bitcoin Cash (BCH) and connects it to Movement (EVM), Solana, Hyperliquid, and broader EVM ecosystems. Users don't construct complex transactions — they express their **intent** (e.g., _"I want at least 1 BCH for my 500 MUSD"_), and a network of professional **solvers** competes to fill it at the best possible price.

We are the first protocol to implement:
- **Dutch Auction price discovery** natively on BCH using recursive covenants and introspection opcodes
- **Trustless cross-chain atomic swaps** between UTXO (BCH) and account-model chains (Solana, Movement) using HTLCs — no wrapped tokens, no custodial bridges
- **Just-In-Time (JIT) liquidity** where solvers deploy capital from their own wallets exactly when needed, eliminating impermanent loss and fragmented liquidity pools

Everything is **100% non-custodial**. Every swap either completes atomically across both chains, or the timelock expires and both parties get their funds back. There is no central bridge, no multisig, and no trusted validator set.

---

## The Problem

Bitcoin Cash users face critical DeFi limitations that we solve:

### 1. Inefficient On-Chain Trading
Swapping native CashTokens relies on constant-product AMMs (like Cauldron DEX) that suffer from **high slippage** and **poor price discovery**. Users are forced to accept the current pool price, even when it's unfavorable. There is no mechanism for price improvement or competitive execution.

### 2. Liquidity Silos & Centralized Bridges
There is **no trustless, decentralized way** to move value between BCH and modern chains like Movement, Solana, or Hyperliquid. Current solutions require:
- Centralized exchanges (custodial risk, KYC friction)
- Federated bridges (the SmartBCH collapse destroyed $300M+ in user trust)
- Wrapped tokens secured by multisig custodians (single point of failure)

### 3. MEV Extraction & Front-Running
Traditional swap models expose users to Miner Extractable Value (MEV). Transactions in public mempools can be front-run, sandwiched, or reordered for profit at the user's expense.

### 4. The UTXO State Challenge
Building sophisticated DeFi on BCH's stateless UTXO model is fundamentally harder than on account-based EVM chains. UTXOs "forget" state once spent, Bitcoin Script is non-Turing complete, and there is no native mutable storage. Most teams avoid this challenge entirely.

---

## Our Solution: Intents, Not Transactions

We introduce **Intent-Based Architecture** to Bitcoin Cash — the same paradigm powering the most advanced DeFi protocols on Ethereum (UniswapX, 1inch Fusion, CoW Protocol).

### How It Works

```
┌─────────────┐    ① Sign Intent     ┌──────────────────┐
│    User      │ ──────────────────→  │  Intent Registry  │
│  (Any Chain) │                      │  (Movement Hub)   │
└─────────────┘                      └────────┬─────────┘
                                              │
                                     ② Solvers Compete
                                              │
                                     ┌────────▼─────────┐
                                     │   Solver Network   │
                                     │ (JIT Liquidity)    │
                                     └────────┬─────────┘
                                              │
                              ③ Atomic Settlement (HTLCs)
                                              │
                          ┌───────────────────┼───────────────────┐
                          │                   │                   │
                   ┌──────▼──────┐    ┌──────▼──────┐    ┌──────▼──────┐
                   │   BCH        │    │   Solana     │    │  Movement   │
                   │ (CashScript) │    │  (Anchor)    │    │   (Move)    │
                   └─────────────┘    └─────────────┘    └─────────────┘
```

### The Three Pillars

#### 🎯 Pillar 1: Intent Expression
Users sign a cryptographic message expressing their desired trade parameters — not a transaction. This message specifies:
- **What** they're selling and buying (token categories)
- **How much** they're willing to accept (minimum output)
- **How long** the intent is valid (expiry / duration)

Intents are **off-chain until execution**, meaning users can cancel or modify for free by signing a new message (no gas for cancellation).

#### ⚡ Pillar 2: Solver Competition (JIT Liquidity)
Professional market makers (solvers) monitor the intent pool and compete to fill orders. Unlike AMMs where liquidity sits idle in pools:
- **Liquidity lives in the solver's own wallet** — deployed exactly when needed
- **No impermanent loss** — solvers are active market makers, not passive LPs
- **No fragmented pools** — one solver can serve users across BCH, Solana, Movement, and more
- Solvers source liquidity from Cauldron DEX, centralized exchanges (Binance, Kraken), or their own inventory

#### 🇱🇷 Pillar 3: Dutch Auction Price Discovery
When a user creates a market order, they initiate a **Dutch Auction**:

1. The price starts at the user's **maximum acceptable rate** (artificially high)
2. The price **linearly decays** over a configurable duration toward their **minimum acceptable rate**
3. Solvers race to fill the order — waiting longer means a better price for the solver, but another solver may fill it first
4. This **competitive race condition** guarantees the user receives the best available market price at the moment of execution

> **The result:** Users get price improvement over AMMs. Solvers earn the spread. No one gets front-run.

---

## Architecture Deep Dive

### Multi-Chain Smart Contract Layer

We have deployed and tested smart contracts across **three distinct blockchain paradigms**:

| Chain | Language | Model | Contracts |
|-------|----------|-------|-----------|
| **Bitcoin Cash** | CashScript | UTXO + Covenants | `DutchAuctionSwap.cash`, `LimitOrderSwap.cash`, `CrossChainHTLC.cash` |
| **Solana** | Rust (Anchor) | Account-based | `intent_swap` program: `lib.rs`, `dutch_auction.rs`, `verifier.rs` |
| **Movement** | Move | Account-based | `intent_registry.move`, `htlc_escrow.move`, `dutch_auction.move`, `resolver_manager.move`, `deposit_manager.move`, `liquidity_pool.move`, `events.move`, `intent_types.move` |

### The BCH Innovation: State on a Stateless Chain

The hardest engineering challenge was implementing Dutch Auctions on BCH's stateless UTXO model. Our solution uses two core BCH primitives:

#### Recursive Covenants — State Without Storage

The auction state is encoded directly in the **contract's constructor parameters**, which are baked into its **P2SH address**:

```cashscript
contract DutchAuctionSwap(
    bytes20 makerPkh,          // WHO created the order
    bytes   sellTokenCategory, // WHAT they're selling
    bytes   buyTokenCategory,  // WHAT they want
    int     sellAmount,        // HOW MUCH
    int     startBuyAmount,    // Starting price (HIGH)
    int     endBuyAmount,      // Ending price (LOW)
    int     startTime,         // WHEN auction starts
    int     duration           // HOW LONG it runs
)
```

**Each unique set of parameters generates a unique, deterministic contract address.** The address itself IS a commitment to the auction state. No mutable storage needed — the covenant IS the state.

#### Introspection Opcodes — On-Chain Verification

CashScript compiles to BCH's native introspection opcodes (`OP_TXLOCKTIME`, `OP_OUTPUTBYTECODE`, `OP_OUTPUTTOKENAMOUNT`, etc.), letting the covenant **inspect the spending transaction** and enforce rules:

```cashscript
// Time-based price calculation — the Dutch Auction curve
int currentTime = tx.locktime;           // OP_TXLOCKTIME
require(currentTime >= startTime);

int elapsed = currentTime - startTime;
int clampedElapsed = min(elapsed, duration);
int priceDrop = startBuyAmount - endBuyAmount;
int dropAmount = (priceDrop * clampedElapsed) / duration;
int currentPrice = startBuyAmount - dropAmount;

// Output verification — covenant enforcement
require(tx.outputs[0].lockingBytecode == makerLockingBytecode);  // WHO gets paid
require(tx.outputs[0].tokenCategory == buyTokenCategory);        // WHAT token
require(tx.outputs[0].tokenAmount >= currentPrice);              // HOW MUCH
```

> **TL;DR:** The covenant IS the state. Constructor params define the price curve, `tx.locktime` provides the clock, and output introspection enforces correctness. No oracles, no storage, no trust — just Bitcoin Script.

---

## Smart Contracts

### BCH Contracts (CashScript v0.12.1)

#### `DutchAuctionSwap.cash`
Enforces the time-decaying price curve for market orders. Constructor params commit to the full auction state. The `fill()` function:
1. Reads `tx.locktime` to compute the current price on the decay curve
2. Verifies Output 0 pays the maker ≥ the current price in buy tokens
3. Verifies Output 1 pays the solver the sell tokens
4. A `cancel()` function allows the maker to reclaim tokens after expiry via `tx.time`

| Technique | Opcode | Purpose |
|-----------|--------|---------|
| Recursive Covenant | Constructor params → P2SH | Encode auction state in address |
| `tx.locktime` | `OP_TXLOCKTIME` | Clock for Dutch Auction curve |
| Output bytecode check | `OP_OUTPUTBYTECODE` | Verify WHO gets paid |
| Output token category | `OP_OUTPUTTOKENCATEGORY` | Verify WHAT token is paid |
| Output token amount | `OP_OUTPUTTOKENAMOUNT` | Verify HOW MUCH is paid |
| Timelock guard | `tx.time` | Enforce cancellation after expiry |

#### `LimitOrderSwap.cash`
Fixed-price limit orders with configurable expiry. The maker sets an exact price and expiry time. Solvers can fill at exactly the specified price before expiry. After expiry, the maker can cancel and reclaim their tokens.

#### `CrossChainHTLC.cash`
SHA-256 Hashed Time-Lock Contract enabling trustless atomic swaps between BCH and any other chain. Functions:
- `claim(secret, pubkey, signature)`: Solver reveals the SHA-256 preimage to claim locked BCH/tokens
- `refund(pubkey, signature)`: Maker reclaims funds after timelock expiry via `tx.time`

### Solana Contracts (Anchor/Rust)

#### `intent_swap` Program
- **`lib.rs`**: Core program entrypoint — intent creation, solver fills, PDA management
- **`dutch_auction.rs`**: Dutch Auction logic mirroring the BCH implementation — price decay over time with Solana clock
- **`verifier.rs`**: Signature and proof verification — validates solver execution and cross-chain HTLC secrets

### Movement Contracts (Move Language)

Movement acts as the **Hub/Source Chain Registry** — the central coordination layer for intent management:

| Module | Purpose |
|--------|---------|
| `intent_registry.move` | Central intent registry — creates, tracks, and settles intents across all chains |
| `htlc_escrow.move` | Cross-chain HTLC escrow for Movement ↔ BCH / Solana swaps |
| `dutch_auction.move` | Dutch Auction execution on Movement |
| `resolver_manager.move` | Solver (resolver) authorization and reputation management |
| `deposit_manager.move` | User deposit handling and escrow |
| `liquidity_pool.move` | Liquidity pool management for solver capital |
| `events.move` | On-chain event emission for relayer monitoring |
| `intent_types.move` | Shared type definitions across all modules |

---

## The Relayer Network

Relayers are the off-chain infrastructure that monitors blockchain events and coordinates cross-chain settlement. They are **not custodians** — they cannot steal funds or modify intents.

### `cashtoken-relayer`
The CashToken Relayer Bot handles **same-chain** CashToken swaps on BCH:
- **Scanner**: Polls BCH Chipnet for funded DutchAuction and LimitOrder contract UTXOs
- **Solver**: Prices the UTXOs against oracle data (Cauldron DEX)
- **Executor**: Constructs and broadcasts the fill transaction when profitable
- **HTTP API** (Fastify): `POST /intent/create`, `GET /intent/:id`, `GET /intents` — allowing the frontend to create and track intents in real-time

### `bch-solana-relayer`
The Cross-Chain Relayer (`BCHSolanaRelayerCore`) handles **BCH ↔ Solana** atomic swaps:
- Monitors `EscrowCreated` events (BCH HTLC funding) via blockchain polling
- Monitors `EscrowClaimed` events (secret revelation) to complete the atomic swap
- Coordinates HTLC creation and claiming across both chains
- Validates SHA-256 secret consistency between chains

### `cross-chain-relayer`
The Movement Cross-Chain Relayer handles **BCH ↔ Movement** swaps:
- Monitors the `intent_registry.move` for new intents targeting BCH
- Creates BCH HTLC or Movement HTLC escrows as needed
- Bridges solver actions and secret revelations across chains

### `intent-relayer`
The general-purpose Intent Relayer for **Movement-centric** flows:
- Monitors the Movement intent registry for all intent types
- Dispatches solver notifications and fill confirmations
- Handles optimistic/reputation-based resolver authorization

---

## Frontend & User Experience

Our frontend is a single-page application providing:

- **Swap Interface** (`/trade`): Select source/target chain, input amounts, choose market (Dutch Auction) or limit order, and execute — all from one unified interface
- **Cross-Chain Bridge** (`/bridge`): BCH ↔ Solana and BCH ↔ Movement atomic swaps with real-time HTLC status tracking
- **Order History**: Live tracking of open orders (with cancel), filled orders (with explorer links), and expired/refunded orders
- **Cauldron Oracle Integration**: Real-time CashToken prices, volumes, and TVL from the Cauldron DEX indexer
- **Multi-Wallet Support**: BCH (mainnet-js / Paytaca), Solana (Phantom), Movement (Petra)

### Telegram Bot Interface
We also provide a **Telegram bot** (`/Telegram-bot`, `/cross-chain-telegram`) for instant swaps without a web browser — especially useful for the BCH community that is highly active on Telegram.

---

## Cross-Chain Expansion: Beyond BCH ↔ Solana

Our HTLC architecture is **chain-agnostic by design**. The SHA-256 preimage reveal pattern works identically on any blockchain that supports hash verification and timelocks. We are actively expanding to:

### 🔵 Hyperliquid
Hyperliquid's EVM-compatible L1 provides access to the deepest on-chain perpetual futures liquidity in DeFi. By connecting BCH to Hyperliquid:
- **BCH users** gain access to leveraged trading and advanced order types
- **Hyperliquid traders** can on-ramp/off-ramp to BCH trustlessly
- **Solvers** can source liquidity from Hyperliquid's order book to fill BCH intents

### 🟢 Broader EVM Chains
Our Movement contracts already target the EVM ecosystem. We are deploying HTLC escrow contracts to:
- **Ethereum Mainnet** — Access to the largest DeFi ecosystem
- **Arbitrum / Optimism / Base** — Low-cost, high-throughput EVM settlement
- **Polygon** — Large user base, especially in emerging markets
- **BNB Chain** — High-volume centralized exchange on-ramp

### 🟡 Movement (Aptos/Move)
Movement is our **primary Hub Chain** — the intent registry, solver authorization, and settlement coordination all live on Movement. This gives us:
- **Move language safety** — resource-oriented programming eliminates entire classes of vulnerabilities
- **Sub-second finality** — intent settlement confirmations in <1 second
- **EVM compatibility** — Movement's EVM layer allows us to deploy the same EVM HTLC contracts

### Architecture for Multi-Chain Expansion

```
                        ┌──────────────────────┐
                        │   Movement Hub Chain   │
                        │   (Intent Registry)    │
                        └──────────┬───────────┘
                                   │
              ┌────────────────────┼────────────────────┐
              │                    │                     │
    ┌─────────▼────────┐ ┌───────▼────────┐  ┌────────▼────────┐
    │  UTXO Chains      │ │ Account Chains  │  │  EVM Chains      │
    │                    │ │                 │  │                  │
    │  • Bitcoin Cash    │ │  • Solana       │  │  • Hyperliquid   │
    │  • (Future: BTC    │ │                 │  │  • Ethereum      │
    │    via covenants)  │ │                 │  │  • Arbitrum      │
    └────────────────────┘ └─────────────────┘  │  • Base          │
                                                │  • Polygon       │
                                                │  • BNB Chain     │
                                                └──────────────────┘
```

Each new chain requires only:
1. An **HTLC contract** in the chain's native language (Solidity for EVM, Rust for Solana, CashScript for BCH)
2. A **relayer module** that monitors events on the new chain
3. Registration in the **Movement intent registry**

---

## Integration with 2026 BCH Primitives

The Bitcoin Cash network is scheduled to activate transformative VM upgrades in May 2026. These **CHIPs** (Cash Improvement Proposals) will supercharge Intents Swap:

### `OP_BEGIN` / `OP_UNTIL` — Bounded Loops

**Current Limitation:** CashScript does not support loops. Our Dutch Auction math is constrained to linear price decay because non-linear curves (exponential, polynomial) require iterative approximation.

**Post-2026 Impact:**
- **Exponential Price Decay:** Implement Euler-method-style exponential decay curves (standard in UniswapX and CoW Protocol), giving users and solvers more sophisticated pricing
- **Newton's Method On-Chain:** Iterative root-finding for complex AMM curves enables the covenant itself to rebalance pricing against multiple liquidity sources
- **Multi-Hop Swap Verification:** A single BCH covenant can iterate through and verify a chain of intermediate swaps (e.g., MUSD → BCH → wETH) — all on-chain, all trustless

### `OP_MUL` / Big Integers

**Current Limitation:** BCH Script's integer operations are limited to 8-byte values, restricting the precision of financial calculations.

**Post-2026 Impact:**
- **High-Precision Pricing:** 256-bit math natively in script, matching EVM precision
- **Overflow-Safe Curves:** No need for guard rails against integer overflow in price calculations
- **Basis-Point Fees:** Sub-satoshi fee precision for professional market-making

### Pay-to-Script (`P2S`) & `OP_Invoke` / Functions

**Current Limitation:** Each contract instance is encoded as a full script hash (P2SH32), and shared logic must be duplicated.

**Post-2026 Impact:**
- **Byte Cost Reduction:** `P2S` allows direct script execution without hashing overhead — critical for keeping covenant transactions small and cheap
- **Modular Contracts:** `OP_Invoke` enables function calls between scripts, so our DutchAuction, LimitOrder, and HTLC logic can share common verification routines
- **Production Scalability:** The byte-efficiency gains are the difference between a viable MVP and a production-ready protocol that can handle thousands of daily intents

### Our 2026 Integration Plan

| Phase | Timeline | Actions |
|-------|----------|---------|
| **Chipnet Testing** | May 2026 (activation) | Deploy 2026-compatible contracts to BCH Chipnet immediately. Test bounded loops in Dutch Auction math. |
| **Exponential Pricing** | June 2026 | Replace linear decay with exponential curve using `OP_BEGIN/OP_UNTIL`. Benchmark gas costs vs. current linear model. |
| **Multi-Hop Verification** | July 2026 | Implement iterative multi-output verification — single covenant validates entire swap chain. |
| **Mainnet Deployment** | Q3 2026 | Deploy production contracts with 2026 primitives to BCH mainnet after Chipnet validation. |

> **We are building on battle-tested 2023 opcodes today**, proving the architecture works. The 2026 primitives are the explicit north star that transforms our proven MVP into a production-grade, byte-efficient protocol.

---

## Zero-Knowledge Proofs & Triton VM Roadmap

### The Vision: Eliminate Relayers Entirely

Our current architecture requires off-chain relayers to observe events on one chain and relay them to another. While relayers cannot steal funds (HTLCs protect the user), they introduce a liveness dependency. ZKPs can eliminate this entirely.

### Triton VM & Neptune Cash

[Triton VM](https://triton-vm.org/) is a Turing-complete Virtual Machine that generates and verifies **zk-STARKs** (Scalable Transparent ARguments of Knowledge). It is the core engine behind Neptune Cash.

**Why STARKs over SNARKs:**
- **No trusted setup** — purely hash-based security, no toxic waste
- **Post-quantum secure** — based on collision-resistant hash functions
- **Recursive verification** — prove the validity of a proof within another proof

### Application: Trustless Cross-Chain Settlement

```
┌───────────────┐    Execute swap    ┌───────────────┐
│  Solana        │ ──────────────→   │  Solver        │
│                │                   │                │
└───────────────┘                   └───────┬───────┘
                                            │
                                   Generate zk-STARK proof
                                   "Swap occurred on Solana"
                                            │
                                   ┌────────▼────────┐
                                   │  BCH Covenant    │
                                   │  Verifies STARK  │
                                   │  (≈96KB proof)   │
                                   │  Releases funds   │
                                   └─────────────────┘
```

Since the May 2023 upgrade, BCH contracts theoretically have the computational capacity to verify STARKs on-chain. The solver submits a compact (~96KB) STARK proof directly to the BCH covenant. The covenant verifies the math and releases the funds.

**Result:** The cross-chain swap becomes **100% mathematically trustless** — no relayers, no oracles, no optimistic assumptions. Just raw cryptographic verification on Layer 1.

---

## Ecosystem Integrations

### CashTokens Stablecoins
- **MUSD (Moria)**: BCH-native stablecoin. Moria has a Chipnet deployment available for testing with Intents Swap.
- **PUSD (ParityUSD)**: Secondary stablecoin target for BCH stablecoins liquidity.
- **Universal Compatibility**: CashTokens are a **protocol-level primitive**, not per-token smart contracts. If our escrows work with one CashToken, they work with all — just swap the 32-byte Category ID.

### Cauldron DEX
[Cauldron DEX](https://www.cauldron.quest) is the primary AMM on BCH:
- **Solver Liquidity Source**: Our solvers can atomically source liquidity from Cauldron pools to fill intent orders
- **Chipnet Support**: Cauldron supports BCH Chipnet, enabling end-to-end testnet validation
- **Complementary Architecture**: Cauldron = passive liquidity pool (x*y=k). Intents Swap = active intent execution layer sitting **on top** of DEXs like Cauldron. Users get price protection and MEV protection.

### Positioning
- **vs. SmartBCH Bridges**: We are NOT a bridge. We perform atomic intent execution via HTLCs. No wrapped tokens, no custodial multisigs, no federated validators.
- **vs. THORChain**: Similar philosophy (native-to-native swaps) but with intent-based price discovery instead of AMM pools.
- **vs. UniswapX / CoW Protocol**: Same intent architecture, but we bring it to UTXO chains for the first time.

---

## Security Model

| Vector | Protection |
|--------|------------|
| **Custodial Risk** | 100% non-custodial. All funds are in user-controlled UTXOs or covenant-locked scripts. |
| **Cross-Chain Failure** | HTLCs guarantee atomicity. Swap completes on both chains, or timelocks expire and both parties are refunded. |
| **Front-Running / MEV** | Intent-based architecture with solver competition replaces public mempool transactions. Users set minimum acceptable prices. |
| **Solver Misbehavior** | Covenants enforce output verification on-chain. Solvers cannot underpay — the Bitcoin Script itself rejects invalid fills. |
| **Relayer Liveness** | Relayers cannot steal funds. If a relayer goes offline, HTLC timelocks expire and users reclaim funds. Multiple relayers can be run for redundancy. |
| **Smart Contract Bugs** | CashScript v0.12.1 compilation with deterministic addressing. Tested on Chipnet with full lifecycle validation (fund → fill → settle). |
| **Wrapped Token Risk** | None. We never create wrapped tokens. All swaps are native-to-native. |

---

## Repositories & Deliverables

### Smart Contracts
| Repository | Description | Status |
|------------|-------------|--------|
| `contracts-bch-swap` | DutchAuctionSwap + LimitOrderSwap (CashScript) | ✅ Deployed on Chipnet |
| `contracts-bch-crosschain` | CrossChainHTLC (CashScript) | ✅ Deployed on Chipnet |
| `contracts-solana` | intent_swap Anchor program (Rust) | ✅ Deployed on Devnet |
| `contract-movement-cross-chain` | Intent Registry + HTLC + Auction (Move) | ✅ Deployed on Testnet |

### Infrastructure
| Repository | Description | Status |
|------------|-------------|--------|
| `cashtoken-relayer` | CashToken intent scanner + solver + HTTP API | ✅ Running |
| `bch-solana-relayer` | BCH ↔ Solana atomic swap relayer | ✅ Running |
| `cross-chain-relayer` | BCH ↔ Movement cross-chain relayer | ✅ Running |
| `intent-relayer` | General-purpose intent relayer | ✅ Running |

### Applications
| Repository | Description | Status |
|------------|-------------|--------|
| `frontend` | Web application (React/TypeScript) | ✅ Deployed |
| `docs-site` | Documentation site | ✅ Deployed |
| `Telegram-bot` | Telegram trading bot | ✅ Running |
| `cross-chain-telegram` | Cross-chain Telegram bot | ✅ Running |
| `sdk-bch-wallet` | BCH Wallet SDK | ✅ Published |

### Supporting
| Repository | Description |
|------------|-------------|
| `base-intent-swap` | Core intent swap library |
| `intent-swap` | Intent swap protocol logic |
| `crosschain-agent` | Cross-chain agent automation |

---

## Roadmap

### ✅ Phase 1: MVP (Completed — Q1 2026)
- [x] CashScript smart contracts (DutchAuction, LimitOrder, HTLC)
- [x] Solana Anchor program (intent_swap)
- [x] Movement Move modules (8 modules)
- [x] BCH ↔ Solana atomic swap relayer
- [x] BCH ↔ Movement cross-chain relayer
- [x] CashToken relayer with HTTP API
- [x] Frontend application with multi-chain swap UI
- [x] Telegram bot interface
- [x] Chipnet / Devnet / Testnet deployment
- [x] End-to-end swap validation (fund → fill → settle)

### 🔄 Phase 2: Multi-Chain Expansion (Q2 2026)
- [ ] Hyperliquid EVM HTLC deployment + relayer
- [ ] Ethereum mainnet HTLC deployment
- [ ] Arbitrum + Base L2 support
- [ ] Multi-solver competition (solver leaderboard & reputation)
- [ ] MUSD + PUSD mainnet integration with Moria & ParityUSD

### 🔮 Phase 3: 2026 Primitives Integration (Q3 2026)
- [ ] Deploy 2026-compatible contracts on BCH Chipnet
- [ ] Exponential Dutch Auction pricing with `OP_BEGIN/OP_UNTIL`
- [ ] Multi-hop swap verification in single covenant
- [ ] P2S + `OP_Invoke` for modular, byte-efficient contracts
- [ ] BCH mainnet deployment with optimized 2026 contracts

### 🚀 Phase 4: ZKP Settlement & Scale (Q4 2026+)
- [ ] Triton VM zk-STARK proof generation for cross-chain settlement
- [ ] On-chain STARK verification in BCH covenants
- [ ] Relayer-free, fully trustless cross-chain architecture
- [ ] BTC support (via OP_CAT / covenant proposals)
- [ ] Protocol token and decentralized solver incentives

---

## Team & Contact

**Antony Dev** — Protocol Architect & Builder
- Building the full stack: CashScript contracts, Anchor programs, Move modules, relayer infrastructure, and frontend
- Active in BCH DevRel and Hackathon ecosystems

**GitHub:** [demandapi-ai](https://github.com/demandapi-ai)

---

> _"We don't build bridges. We execute intents. The covenant IS the state. The HTLC IS the settlement. The script IS the truth."_
