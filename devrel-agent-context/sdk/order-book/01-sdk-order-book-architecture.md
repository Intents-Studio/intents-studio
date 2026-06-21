# BCH Intents SDK: Order Book Architecture & Decentralized Discovery

This document details the internal mechanics, architecture, and developer flow for the `@bch-intents/sdk-order-book` module. It is intended for integrators, DevRel partners, and market makers (Solvers) who need to understand how intents flow through the network.

## Core Objective

The **Order Book** package provides the transport layer for the BCH Intent protocol. While earlier versions relied on a centralized HTTP relayer, the primary architecture now utilizes **Nostr** to create a completely decentralized, censorship-resistant, and permissionless intent pool.

By leveraging Nostr's WebSocket relays, the SDK achieves "Zero Infrastructure Support" for wallets and frontends: they do not need to host backend servers or run solver bots.

---

## Architecture End-to-End (E2E) Flow

### 1. Intent Generation (Frontend)
When a user wants to execute a swap on a UI (like 00 Wallet or a DEX aggregator), the frontend utilizes `@bch-intents/sdk-cashtokens` to construct the terms of the swap (e.g., locking 1 BCH to buy 1000 DUST tokens via a Dutch Auction).

### 2. Ephemeral Key Setup (`NostrKeyManager`)
The user's Web3 wallet does not need to possess or handle a Nostr profile. When the frontend initializes the `NostrRelayerClient`, the client transparently generates an **ephemeral Nostr keypair**. This throwaway key is used solely for the duration of the swap session to publish events to the gossip network.

### 3. Event Serialization (`NostrEventBuilder`)
The raw intent payload is handled by the Event Builder, which formats it into a standardized Nostr Event:
- **Public Intents:** Wrapped in a standard `NIP-01` format. Tagged with `t=bch-intent` so relays can index the orderbook.
- **Private Intents (Toxic Flow Protection):** If a user wants to route the swap to a specific Solver, the protocol utilizes `NIP-44` (Conversation Keys) and `NIP-59` (Gift Wrap). The intent data is fully encrypted using the Solver's public key before broadcast, ensuring no other party can read the swap order.

*Note: All events are broadcast using the `20069` or `20070` Ephemeral ranges. Nostr relays automatically discard these events once they age out or disconnect, preventing long-term storage bloat on the network.*

### 4. WebSocket Broadcasting (`NostrRelayerClient`)
The client opens WebSocket connections to multiple high-availability relays (e.g., `wss://relay.damus.io`), utilizing `nostr-tools` SimplePool under the hood. The signed event is pushed to the decentralized pool.

### 5. Solver Fulfillment (Market Makers)
Market Makers host automated solver bots importing the same `sdk-order-book` package. 
- They initialize the client using their long-lived, known Private Key.
- They invoke `subscribe()` or `subscribePrivate()` to constantly listen to the network.
- When an event hits the relay, the SDK parses the JSON envelope and emits it to the solver's code.
- The solver analyzes the spread, calculates profitability, and subsequently executes the CashScript covenant transaction on the Bitcoin Cash blockchain.

---

## Key Modules Breakdown

### `NostrKeyManager`
Provides utilities for handling `secp256k1` keys without burdening the end-user.
- `generateEphemeral()`: Auto-generates a throwaway session.
- `fromPrivateKey()`: Re-hydrates a known keypair for Solvers.

### `NostrEventBuilder`
Handles cryptography and Nostr-specific serialization schema. Integrates directly with `@noble/ciphers` for maximum security when utilizing `NIP-44` shared secrets.

### `NostrRelayerClient`
A drop-in `SimplePool` wrapper.
- `publishIntent()` / `publishPrivateIntent()`: For generic frontends to throw intent orders into the pool.
- `subscribe()`: Opens long-lived WebSockets for solvers to monitor incoming retail intent flow.

## Backward Compatibility
The package still ships with `RelayerClient.ts`—the legacy HTTP client. This remains available for older setups using centralized orderbook configurations.

---

## Summary
The integration of Nostr into `@bch-intents/sdk-order-book` solves the oracle and liquidity aggregation problem trustlessly. Frontends can now drop order flow onto an unstoppable network, and Solvers can compete in an open market to fulfill those orders natively on the Bitcoin Cash network.
