# BCH Intents — X Post Tracker (May 2026)
**Account:** [@bchintents](https://x.com/bchintents)  
**Status:** Premium Account ✅  

> This file tracks every X post made from the @bchintents account. Each post is numbered sequentially, dated, and categorized. Use this as the single source of truth for content tracking and planning.

---

## Post Log

### Post #001 — SDK Alpha Launch Announcement
- **Date:** May 9, 2026
- **Type:** Long-form Premium Post
- **Status:** 📝 Draft
- **Links:** NPM (https://www.npmjs.com/~bchintents) | Docs (https://docs.intentsprotocol.xyz/) | GitHub (https://github.com/Intents-Swaps)

**Content:**

The foundation for a trustless, cross-chain intent ecosystem is officially live. 

Today, we are releasing the alpha BCH Intents SDK — the permissionless intent protocol built on Bitcoin Cash. 📦🔥

https://www.npmjs.com/~bchintents

**What is BCH Intents?**
We are transforming BCH into a universal L1 settlement layer for cross-chain liquidity. No trusted oracles. No centralized multi-sigs. Just stateless CashScript covenants and mathematical proofs.

**What's Live Today (Alpha on Chipnet/Devnet):**
✅ Native CashToken Swaps — Fully functional Dutch Auctions and limit orders for the BCH ecosystem.
✅ Cross-Chain HTLCs — Standard transparent cross-chain swaps are live, featuring a reference Sealevel contract already deployed on Solana Devnet.

By releasing the SDK alpha against Chipnet first, we are giving dApp developers and Solver networks a safe environment to build, integrate, and test their bots before we flip the switch to Mainnet for real liquidity.

**The Post-Upgrade Roadmap (The ZK Era) 🔮**
While HTLCs are great, they suffer from interactive overhead. We are aiming higher. 

When the BCH Network Upgrade activates on May 15th (bringing BigInts and expanded VM limits), the BCH virtual machine will be powerful enough to handle complex math natively. We will be dropping a ZK verification layer directly into our CashScript covenants. 

This unlocks true zero-knowledge, single-step settlement. Alice locks funds on BCH. Bob pays on Solana and provides a ZK proof. BCH natively verifies the proof and settles. 

We are pushing hard to test this next-gen cryptographic architecture live at Bliss 2026. 

**Start Building:**
The SDK is modular, wallet-agnostic, and ready for solvers. 
📚 Docs: https://docs.intentsprotocol.xyz/
💻 GitHub: https://github.com/Intents-Swaps

If you're building a DEX, a wallet, or running a solver bot, dive in and let's build the cross-chain future on Bitcoin Cash. 🟢🚀

---

### Post #002 — 6 Packages. One SDK. Zero Custodians.
- **Date:** May 10, 2026
- **Type:** Thread / Long-form
- **Status:** 📝 Draft
- **Links:** NPM (https://www.npmjs.com/~bchintents)

**Content:**

6 Packages. One SDK. Zero Custodians. 📦

Building a decentralized exchange shouldn't require a PhD in Bitcoin Script. We've modularized the entire BCH Intents architecture into a clean, easy-to-use Typescript SDK.

Here is what's inside 👇

📦 `@bch-intents/sdk-core` — The engine. Handles intent creation, signing, and covenant construction.
📦 `@bch-intents/sdk-cashtokens` — Tools for native BCH asset routing and AMM (Cauldron) integration.
📦 `@bch-intents/sdk-htlc` — The cross-chain bridge layer for trustless atomic swaps.
📦 `@bch-intents/sdk-wallet-adapter` — Instant connection to WalletConnect, Paytaca, and Electron Cash.
📦 `@bch-intents/sdk-common` & `sdk-types` — Shared utilities and type safety.

With this SDK, any developer can build a fully functional, intent-based DEX on Bitcoin Cash in a single weekend. 

We built the plumbing so you can focus on the UX. 
Dive in: https://www.npmjs.com/~bchintents 🛠️🟢

---

### Post #003 — Docs Are Live — Start Building
- **Date:** May 11, 2026
- **Type:** Standard Post
- **Status:** 📝 Draft
- **Links:** Docs (https://docs.intentsprotocol.xyz/)

**Content:**

The official BCH Intents GitBook is officially LIVE. 📚🔥

Whether you're looking to integrate intent-based swaps into your wallet, launch a new DEX, or spin up a profitable Solver bot, everything you need is documented and ready.

📖 What's inside:
• Quickstart integration guides
• Cross-chain HTLC architecture breakdown
• Step-by-step Solver setup & economics
• Complete API reference for the SDK

Bitcoin Cash DeFi is leveling up. Start building today 👇
https://docs.intentsprotocol.xyz/

---

### Post #004 — Electron Cash Plugin: Native Desktop Swaps
- **Date:** TBD
- **Type:** Technical Update
- **Status:** 📝 Draft

**Content:**

Desktop users, we haven't forgotten about you. 💻🟢

We are actively developing the BCH Intents Electron Cash Plugin. This brings native, trustless intent-swaps directly to the most powerful desktop wallet in the BCH ecosystem.

**The Architecture:**
We're using a PyQt5 `QWebEngineView` bridged to Python via `QWebChannel`. What does that mean? 
It means any dApp built with our `@bch-intents/sdk-wallet-adapter` will automatically detect and connect to Electron Cash. 

No extra code for developers. Native desktop security for users. 

Full technical breakdown coming soon to the docs! 🛠️

---

### Post #005 — Solver Network: Open for Business
- **Date:** TBD
- **Type:** Long-form
- **Status:** 📝 Draft
- **Links:** Solver Docs (https://docs.intentsprotocol.xyz/solver-setup)

**Content:**

The BCH Intents protocol carries **ZERO** native fees. 

So how do you make money? You run a Solver. 🕵️‍♂️📈

Our intent-based architecture relies on a decentralized network of professional market makers (Solvers) to fill user orders using Just-In-Time (JIT) liquidity. 

**The Economics:**
Users sign an intent with a Dutch Auction price curve (e.g., "I want at least 0.9 BCH for my 500 MUSD"). 
As the auction decays, the spread between the market rate and the user's acceptable price widens. 
The first Solver to execute the swap pockets that spread as pure profit.

Since the protocol extracts zero fees, Solvers keep 100% of the spread. No impermanent loss. No idle capital.

The `@bch-intents/sdk-core` has everything you need to spin up a bot, monitor the Nostr intent pool, and start filling orders automatically today.

Read the Solver setup guide and start earning: 
https://docs.intentsprotocol.xyz/solver-setup 🟢🤖

---

### Post #006 — BCH as the Ultimate Settlement Layer
- **Date:** May 11, 2026
- **Type:** Long-form Premium Post
- **Status:** 📝 Draft
- **Links:** Docs (https://docs.intentsprotocol.xyz/) | NPM (https://www.npmjs.com/~bchintents) | GitHub (https://github.com/Intents-Swaps)

**Description:** The DeFi ecosystem is moving to intents, but EVMs are the wrong architecture. BCH UTXOs are mathematically superior for trustless settlement, JIT liquidity, and HTLC atomic swaps. Highlights the upcoming May 15th upgrade and the 2026 ZK-STARK future.

---

### Post #007 — ZK-STARK Verification is LIVE on BCH Chipnet
- **Date:** May 14, 2026
- **Type:** Milestone Announcement / Technical Hype
- **Status:** 📝 Draft
- **Links:** Docs (https://docs.intentsprotocol.xyz/) | NPM (https://www.npmjs.com/~bchintents) | GitHub (https://github.com/Intents-Swaps)

**Description:** Announcing that Phase B-beta ZK-STARK verification is live on Chipnet! Highlights the breakthrough of compressing Blake3 into ~2.8KB of script, enabling trustless FRI fold verification and Merkle paths natively inside a BCH covenant.

---

### Post #008 — Why Settle on Bitcoin Cash?
- **Date:** TBD
- **Type:** Thread / Educational
- **Status:** 📝 Draft
- **Links:** Docs (https://docs.intentsprotocol.xyz/)

**Description:** Detailed thread explaining the architectural advantage of settling on BCH. Contrasts EVM shared global state (vulnerable to MEV) against isolated, stateless UTXOs (parallel execution). Emphasizes JIT liquidity, ZK-STARK readiness, and infinite scalability via TxV5 read-only inputs.

---

### Post #009 — Single-Post Punchy Options
- **Date:** TBD
- **Type:** Short / High-Engagement
- **Status:** 📝 Draft
- **Links:** Intents Protocol (https://intentsprotocol.xyz/)

**Description:** A collection of 5 single-tweet (non-thread) options focusing on different angles: UTXO superiority, the ZK-STARK breakthrough on Chipnet, JIT liquidity vs AMMs, native HTLC bridges, and the protocol manifesto.

---

## Upcoming / Planned Posts — May 2026 Content Calendar

### 🔥 Category 1: Milestone Announcements
These are the big posts that announce real, shipped progress.

| # | Headline | Description | Target Date | Status |
|---|----------|-------------|-------------|--------|
| 002 | **"6 Packages. One SDK. Zero Custodians."** | Share the NPM profile link. Highlight the modular architecture: sdk-core, sdk-cashtokens, sdk-wallet-adapter, sdk-common, sdk-htlc, sdk-types. Emphasize that any developer can build a DEX in a weekend. | May 9-10 | 📝 Draft |
| 003 | **"Docs Are Live — Start Building"** | Announce the GitBook documentation launch. Link to docs.intentsprotocol.xyz. Highlight quickstart guide, solver setup, and API reference. Call developers to action. | May 10-11 | 📝 Draft |
| 004 | **"Electron Cash Plugin: Native Desktop Swaps"** | Announce the EC plugin roadmap. Show the architecture diagram (QWebEngineView + QWebChannel). Emphasize that any dApp using the SDK gets EC support for free. | Post-launch | 📝 Draft |
| 005 | **"Solver Network: Open for Business"** | Call for solvers. Explain the economics (Dutch Auction spread profit). Show how to run a solver bot with the SDK. Link to solver docs. | Post-launch | 📝 Draft |

---

### ⚡ Category 2: May 15 Upgrade & Bliss 2026
Time-sensitive posts around the BCH Network Upgrade and Bliss conference.

| # | Headline | Description | Target Date | Status |
|---|----------|-------------|-------------|--------|
| 006 | **"6 Days Until the Upgrade That Changes Everything"** | Countdown post. Explain what BigInts + VM Limits unlock for BCH Intents: ZK verification, exponential Dutch Auctions, modular contracts via OP_Invoke. Build anticipation. | May 9 | 💡 Idea |
| 007 | **"Why May 15 Matters: From HTLCs to Zero-Knowledge Settlement"** | Technical explainer. Current state (HTLCs = 4-step interactive) vs post-upgrade (ZK = single-step settlement). Visual comparison of the two flows. | May 12-13 | 💡 Idea |
| 008 | **"BigInts + OP_BEGIN: The Missing Puzzle Pieces"** | Deep dive into the specific CHIPs activating. Explain how BigInts enable 256-bit math, how OP_BEGIN/OP_UNTIL enable exponential price curves and Merkle verification. | May 13-14 | 💡 Idea |
| 009 | **"Bliss 2026: We're Going Live"** | Hype post for Bliss conference. Announce intention to demo the upgraded protocol live at the conference as the upgrade activates. | May 14 | 💡 Idea |
| 010 | **"The Upgrade Is Live. BCH Just Got Superpowers."** | Immediate post-activation celebration. Announce that the new VM capabilities are active and what BCH Intents is building on top of them. | May 15 | 💡 Idea |

---

### 🧠 Category 3: Technical Deep Dives
Meaningful technical posts that establish credibility and educate the community.

| # | Headline | Description | Target Date | Status |
|---|----------|-------------|-------------|--------|
| 011 | **"The Covenant IS the State: How We Built DeFi on UTXOs"** | Explain how recursive covenants encode Dutch Auction state into P2SH addresses. No mutable storage needed. The address IS a commitment to the auction parameters. | Evergreen | 💡 Idea |
| 012 | **"Dutch Auctions on Bitcoin Script: Math is Beautiful"** | Walk through the actual CashScript code. Show how tx.locktime provides the clock, how the price decay curve is calculated, and how output introspection enforces correctness. | Evergreen | 💡 Idea |
| 013 | **"HTLCs: How Atomic Swaps Actually Work"** | Educational post. Alice locks BCH, Bob locks SOL, secret reveal, atomic settlement. Diagram the 4-step flow. Explain why timelocks make it trustless. | Evergreen | 💡 Idea |
| 014 | **"Native Ed25519 Verification on BCH"** | Post-upgrade technical post. Explain how BCH can now natively verify Solana/Ed25519 signatures on-chain. A user signs with Phantom, BCH verifies. No hash-locks needed. | Post May 15 | 💡 Idea |
| 015 | **"Why UTXOs Favor Order Books Over AMMs"** | Thought leadership. Explain the structural advantage of UTXOs for intent-based execution: parallel processing, no global state contention, CashToken aggregation for batch fills. | Evergreen | 💡 Idea |
| 016 | **"TxV5: Why BCH Will Be the Most Efficient ZK Settlement Layer"** | Explain TxV5 input-only data. ZK proofs are verified on-chain but never enter the UTXO set. Prunable. No blockchain bloat. Compare to ETH calldata costs. | Post May 15 | 💡 Idea |

---

### 🤝 Category 4: Ecosystem & Community
Posts that build relationships and highlight the BCH ecosystem.

| # | Headline | Description | Target Date | Status |
|---|----------|-------------|-------------|--------|
| 017 | **"Not a Bridge. An Intent Execution Network."** | Address the SmartBCH trauma directly. Explain why BCH Intents is fundamentally different: no wrapped tokens, no custodians, no federated validators. Pure HTLCs. | Evergreen | 💡 Idea |
| 018 | **"CashTokens: The Most Underrated Token Standard in Crypto"** | Shill CashTokens. Protocol-level primitive, not per-token smart contracts. If it works with one token, it works with ALL tokens. Universal compatibility. | Evergreen | 💡 Idea |
| 019 | **"Solvers > LPs: Why JIT Liquidity Beats AMM Pools"** | Explain JIT liquidity. No impermanent loss. Solvers deploy capital from their own wallets exactly when needed. Compare to Uniswap LP losses. | Evergreen | 💡 Idea |
| 020 | **"BCH + Solana + Movement: Three Chains, One Intent"** | Show the multi-chain architecture. Reference the live contracts on Chipnet, Solana Devnet, and Movement Testnet. Include the contract addresses. | Evergreen | 💡 Idea |
| 021 | **"The Nostr Transport Layer: Decentralizing Intent Discovery"** | Explain why we chose Nostr over centralized relayers. Permissionless, censorship-resistant, and perfectly suited for broadcasting intents to the solver network. | Evergreen | 💡 Idea |

---

### 🏆 Category 5: Protocol Positioning & Competitive
Posts that position BCH Intents against competitors and establish market narrative.

| # | Headline | Description | Target Date | Status |
|---|----------|-------------|-------------|--------|
| 022 | **"BCH as the Global Settlement Layer"** | The big vision post. ETH→SOL swaps settled on BCH. The intent logic lives as a TxV5 UTXO. BCH becomes the dispatcher for the world's cross-chain liquidity. | Post May 15 | 💡 Idea |
| 023 | **"vs. THORChain: Same Philosophy, Better Execution"** | Compare to THORChain. Both do native-to-native swaps, but BCH Intents uses intent-based pricing (not AMM pools), no intermediary token (no RUNE), and lower fees. | Evergreen | 💡 Idea |
| 024 | **"The SDK is Open. The Liquidity is Un-forkable."** | Explain the compatibility moat. Any fork that changes one byte of the covenant structure becomes invisible to the global solver network. The standard IS the moat. | Evergreen | 💡 Idea |
| 025 | **"UniswapX for Bitcoin Cash"** | Position BCH Intents as "UniswapX for UTXO chains." Same intent architecture, same solver competition, same MEV protection — but on Bitcoin Cash for the first time. | Evergreen | 💡 Idea |

---

### 🎯 Category 6: Social & Engagement
Shorter, punchier posts designed for engagement, quotes, and community interaction.

| # | Headline | Description | Target Date | Status |
|---|----------|-------------|-------------|--------|
| 026 | **"Sign your intent. Solvers compete. You get the best price."** | The one-liner brand post. Clean, memorable tagline. Pin-worthy. | Anytime | 💡 Idea |
| 027 | **"We don't build bridges. We execute intents."** | Another brand tagline. Directly addresses the "bridge" misconception. Short and punchy. | Anytime | 💡 Idea |
| 028 | **"The covenant IS the state. The HTLC IS the settlement. The script IS the truth."** | The protocol manifesto. A powerful, quotable statement of principles. | Anytime | 💡 Idea |
| 029 | **"What is an Intent?"** | Educational micro-post. "I have X. I want Y. I don't care how you get it for me, just give me the best price." Simple explainer for new followers. | Anytime | 💡 Idea |
| 030 | **"Zero-gas cancellations. Welcome to intent-based trading."** | Highlight a key UX advantage. Intents are off-chain until filled, so cancellation costs nothing. | Anytime | 💡 Idea |

---

## Post Status Legend
- 📝 Draft — Written, not yet posted
- ✅ Posted — Live on X
- 💡 Idea — Planned but not yet drafted
- 🔄 Revision — Being reworked
