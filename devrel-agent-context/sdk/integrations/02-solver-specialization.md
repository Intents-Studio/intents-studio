# Solver Specialization

The intent execution logic inside the `@bch-intents` SDK is heavily decoupled. Solver logic is completely separated into discrete packages based on the asset class and bridge mechanism being executed.

This enforces **Market Specialization**. Because the SDK is broken down by bridge-type, solvers aren't forced to install, parse, or understand paradigms they aren't quoting for. A solver ecosystem can scale horizontally without causing dependency bloat.

## 1. CashToken Solvers (`@bch-intents/sdk-cashtokens`)

If a Market Maker wants to act as a pure liquidity-provider exclusively on the Bitcoin Cash native network (e.g., fulfilling Dutch Auctions swapping BCH for native tokens), they rely on `IntentsLocalClient`.

**Packages Installed:**
```bash
npm install \
  @bch-intents/sdk-common \
  @bch-intents/sdk-contracts \
  @bch-intents/sdk-order-book \
  @bch-intents/sdk-wallet-adapter
```

**Execution Loop:**
1. The Solver initializes `MainnetJSAdapter` (from `sdk-wallet-adapter`) using a raw private key injected securely into their backend.
2. They use `NostrRelayerClient.subscribe()` with a permanent public key to listen for order flow on the Nostr network.
3. Upon receiving a CashToken intent, the solver logic analyzes profitability.
4. If profitable, they utilize `IntentsLocalClient` located within `sdk-cashtokens` to compile the `DutchAuctionContract` and `LimitOrderContract` Covenants using `cashscript`. The covenant injects the solver’s own UTXOs into the final output array, fulfilling the retail intent natively on-chain.

## 2. Cross-Chain Solvers (`@bch-intents/sdk-cross-chain`)

If a Market Maker wants to run a bridge infrastructure to capture user intents heading strictly to the Movement (Move) blockchain, they completely ignore the `sdk-cashtokens` package.

**Execution Loop:**
- They install and utilize `sdk-cross-chain`.
- The package exposes operations to manipulate `HTLCMaker` constructs and `hashSecret` variables rather than native CashToken builder logic.
- Upon seeing a cross-chain NIP-01 event loop across Nostr, the solver locks up the required BCH liquidity and maps the resulting proof to trigger the Tether WDK mechanics on the other side of the bridge.

## 3. Monero Solvers (`@bch-intents/sdk-xmr-swap`)

Similarly, a different subset of anonymity-focused solvers only installs the XMR swap package. They monitor the Nostr relays strictly looking for XMR atomic swap headers, and process HTLCs natively into Monero daemon backends without needing to track Movement or CashToken states.
