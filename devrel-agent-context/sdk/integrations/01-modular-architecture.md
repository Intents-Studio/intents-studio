# SDK Modular Architecture & NPM Integration

The `@bch-intents` SDK is designed with strict modularity. By entirely decoupling the transport layer (Order Book) from the cryptography (Wallet Adapter) and business logic (CashTokens, Cross-Chain, XMR), developers only install exactly what they need for their specific use case. This prevents bloated frontend bundles and eliminates dependency conflicts.

Here is an architectural breakdown of how different actors consume the SDK packages when published to NPM.

---

## 1. Pure BCH CashToken DApp (Frontend / DEX)
**Target:** A web application like *00 Wallet* or an intent-aggregator that lets users swap BCH for CashTokens completely natively.

**Required Packages:**
```bash
npm install \
  @bch-intents/sdk-common \
  @bch-intents/sdk-wallet-adapter \
  @bch-intents/sdk-order-book \
  @bch-intents/sdk-cashtokens
```

**End-to-End Workflow:**
1. **Connect:** The DApp imports a wallet adapter from `sdk-wallet-adapter`. Two options are available:
   - **`WizardConnectAdapter`** — renders a `wiz://` QR code; the user scans with a WizardConnect-enabled BCH mobile wallet. Provides `getPublicKey()` access via NIP-44 Nostr tunnel.
   - **`WalletConnectAdapter`** — renders a standard `wc://` QR code; compatible with any BCH wallet that supports WalletConnect v2. Requires a free WalletConnect Cloud Project ID.
2. **Build Intent:** The DApp brings in `sdk-cashtokens`. It uses the `IntentBuilder` to construct a Dutch Auction representing the user's desired swap parameters (e.g., selling 100 BCH for 500 DUST tokens).
3. **Broadcast:** The DApp uses `NostrRelayerClient` from `sdk-order-book` to instantly drop the public intent payload onto the decentralized Nostr solver network using a background ephemeral key.
4. **Execution:** The DApp listens for finality. It doesn't need to know *who* solved it; the execution happens natively on the blockchain when a solver submits the transaction.

---

## 2. Cross-Chain DApp (BCH ↔ Movement)
**Target:** A bridge UI where a user locks BCH natively but receives tokens on the Movement (Move) blockchain via the Tether WDK infrastructure.

**Required Packages:**
```bash
npm install \
  @bch-intents/sdk-common \
  @bch-intents/sdk-cross-chain \
  @bch-intents/sdk-wallet-adapter \
  @bch-intents/sdk-order-book
```

**End-to-End Workflow:**
1. Instead of using the CashToken builder, the DApp uses `sdk-cross-chain` to formulate a `CrossChainIntent`.
2. This intent specifies the `receiverAddress` as a Move Network address instead of a BCH address.
3. The DApp broadcasts it to the Nostr `sdk-order-book` exactly like a normal intent.
4. On the other side, specialized cross-chain solvers listen to the network, lock up the user's BCH, and utilize the Tether WDK integration to mint/release wrapped assets on the Movement side.

---

## 3. Privacy Network DApp (BCH ↔ XMR)
**Target:** A privacy-focused exchange UI acting as a fast gateway between Bitcoin Cash and Monero.

**Required Packages:**
```bash
npm install \
  @bch-intents/sdk-common \
  @bch-intents/sdk-xmr-swap \
  @bch-intents/sdk-wallet-adapter \
  @bch-intents/sdk-order-book
```

**End-to-End Workflow:**
- The DApp completely ignores the CashToken and cross-chain mechanics. It solely utilizes `sdk-xmr-swap` to create cryptographic atomic swaps or HTLCs that bridge BCH liquidity directly to the Monero network.

---

## The Monolithic "All-In-One" Wrapper
Notice there's also an `@bch-intents/sdk` package at the root of the repository. 
If a developer doesn't care about bundle-size (for example, they are building an omni-channel desktop bot or Telegram bot running on Node.js), they can simply run `npm install @bch-intents/sdk`. This package serves as a monolithic barrel-export that ties all the sub-modules together under one single import space.
