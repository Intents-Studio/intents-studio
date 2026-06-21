# DevRel Discussion Summary: Solver Discovery and Aggregation Model

**Date:** April 14, 2026
**Topic:** Answering questions from DevRel (Adaptive Blocksize Limit) regarding solver discovery, the role of frontends, and the "1inch/CoW" aggregation model for BCH Intents.

## Context from DevRel
Adaptive Blocksize Limit raised important questions about UX for frontends (like 00 Wallet) that want to tap into the solver network *without* necessarily deploying their own solver infrastructure.

Specific questions asked:
1. "If the guy chooses to deploy one we would have 2 active solvers in the network i would choose one in the 00 wallet.. or maybe an option to set it to automatic discovery and search for liquidity with fall back would be better?"
2. "I don’t want to deploy solver lol i wana use one from you or somone who deploy for 00 wallet. So there should be a discovery or automatic option... Is it nostr or what many questions in my head"

## The Answer: The Shared Liquidity Network Model

To answer these questions effectively, we must clarify the architecture. We are operating a **Shared Liquidity Aggregator Model** (identical in philosophy to 1inch, CoW Protocol, and THORSwap).

### 1. Frontends DO NOT need to run Solvers

A wallet (like 00) or a DEX frontend does **not** have to run a solver. They simply use the `@bch-intents/sdk` to build the user's intent and submit it to the *Shared Intent Pool* (currently managed by the Relayer).

**How it works today (The Relayer Model):**
Currently, frontends submit intents via the `RelayerClient` (HTTP interface) to our central relayer (`https://relayer.bch-intents.org`). This relayer holds the "Intent Pool." *All* active solvers in the network monitor this single pool.

**In other words: There is no "discovery" needed by the frontend.** The frontend posts the job to the bulletin board (the relayer pool), and the solvers find the intent, not the other way around.

### 2. The Future of Discovery: Decentralized Intent Pools

While we use a centralized HTTP relayer *today* to bootstrap the network, the end goal is indeed a decentralized intent pool to eliminate the single point of failure.

*   **Options for Decentralized Discovery:**
    *   **Nostr:** Yes, Nostr is an excellent candidate for a decentralized intent gossip network (similar to what some Bitcoin sidechains or lighting systems are exploring). Frontends would publish intents as Nostr events, and solvers would subscribe to those relays.
    *   **P2P Gossip (Libp2p):** A custom P2P network where solvers and frontends gossip active intents.
    *   *For now, sticking to the HTTP relayer is fine for V1. We tell DevRel: "Right now it's HTTP to a shared relayer, but Nostr-based intent gossiping is exactly where this goes next for full decentralization."*

### 3. Monetization: Why 00 Wallet cares (The Frontend Fee)

If 00 Wallet doesn't run a solver, why do they integrate? Because of the **Covenant-Enforced Frontend Fee**.

When 00 Wallet uses the `IntentBuilder` to create a Dutch Auction, they can dynamically append a requirement to the covenant: *"Any solver who fills this order MUST also send 0.001 BCH to 00 Wallet's address."*

The solver (which might be run by Antony, Cauldron, or a random market maker) pays that fee out of their spread in order to execute the trade. The frontend makes money risk-free, with zero infrastructure.

### 4. The Solver Aggregation Model

As discussed previously, a solver is an aggregator. When a solver sees an intent from 00 Wallet:
1. It checks its own internal inventory.
2. It checks native BCH Intents Pools.
3. It checks CauldronSwap (taking the 0.3% fee hit if necessary).

The solver executes the best route. The user gets the fastest fill. The frontend gets its fee.

---

## Suggested Telegram Reply to Adaptive Blocksize Limit

*"Great questions. You actually touched on exactly why this model is so powerful for wallets like 00.*

*1. **Zero Infrastructure for Wallets**: As a wallet dev, you absolutely DO NOT need to deploy a solver. You just use our SDK to broadcast the user's signed intent to the 'Shared Intent Pool' (currently our HTTP relayer). All the solvers in the network watch that pool. You post the order, they race to fill it. You don't have to discover them; they discover your user's order.*

*2. **The Frontend Fee**: Even though you aren't running a solver, the SDK allows you to bake a 'Frontend Fee' directly into the smart contract covenant. Any solver that fills your user's order is cryptographically forced to pay 00 Wallet its commission. Risk-free monetization.*

*3. **Discovery Future**: Right now, frontends submit to our central relayer endpoint to pool everything together. But you are spot on—in V2, we will likely move the intent pool to decentralized gossip, and Nostr is the perfect protocol for that. But for now, the SDK handles the HTTP relayer connection out-of-the-box."*
