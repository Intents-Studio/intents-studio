# Architecture: The Shared Liquidity Network

BCH Intents is not just a DEX; it is a **Settlement Layer** and a **Shared Liquidity Protocol**.

## 1. Core Philosophy: Hub and Spoke
- **The Hub (BCH):** Bitcoin Cash serves as the global order book and settlement engine. We utilize its high throughput, low fees, and advanced `CashScript` covenants (Introspection + CashTokens) to mathematically enforce all trades.
- **The Spokes (Solana, Movement, EVM):** Other chains are merely execution environments. They hold the target assets, but the logic and the "intent to trade" are anchored on BCH.

## 2. Key Components

### 2.1 The Smart Contracts (Covenants)
- `DutchAuctionSwap.cash`: Same-chain CashToken swaps using a linear-decay pricing model.
- `LimitOrderSwap.cash`: Same-chain CashToken swaps for fixed-price execution.
- `CrossChainHTLC.cash`: Time-locked escrows enabling atomic swaps across isolated blockchains.

### 2.2 The SDK (`@bch-intents/sdk`)
The standard library that allows any dApp, Wallet, or DEX to connect to the shared network.
- **Frontend Integration:** Allows UIs to create and broadcast intents.
- **Monetization:** Enables UIs to append "Frontend Fees" to intents, forcing Solvers to pay a commission to the originating app upon filling.

### 2.3 The Solver Network
A permissionless network of professional Market Makers running Automated Bots.
- Solvers compete via Dutch Auctions to fill user intents at the best price.
- Solvers maintain their own **Just-In-Time (JIT)** inventory; there is no centralized "Vault" or "Honey Pot" to hack.

## 3. The Un-Forkable Moat
1. A competitor can fork the open-source covenants.
2. However, if they alter the covenant structure, they lose compatibility with the established Solver Network.
3. Therefore, developers are incentivized to integrate the official SDK, funneling all order flow into a single, massive **Shared Liquidity Blackhole**.
