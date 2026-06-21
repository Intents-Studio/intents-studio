# BCH Intents SDK is Live on NPM!

**Date**: May 2, 2026
**Target Audience**: DevRel & Ecosystem Partners

## Executive Summary

The entire suite of the **BCH Intents SDK** has successfully cleared testing, built cleanly through its updated `pnpm` monorepo configuration, and has been published to the official NPM registry under the `@bch-intents` organization.

Partners can now install the SDK using standard package managers to integrate Intent-based swaps, order-book mechanics, and trustless wallet connections directly into their applications.

## Published Packages

You can view the published packages directly at `https://www.npmjs.com/org/bch-intents`

- `@bch-intents/sdk-common` **(v0.2.0)**: Core utilities, Token IDs, Duration logic, Intent hashing, **fee types & FeeAmountBelowDustError**.
- `@bch-intents/sdk-cashtokens` **(v0.2.0)**: Fluent `IntentBuilder` API with **`.withFrontendFee()`** and `IntentsLocalClient` for native BCH asset swaps.
- `@bch-intents/sdk-contracts` **(v0.2.0)**: The compiled CashScript covenants (`DutchAuctionSwap`, `LimitOrderSwap`, **`DutchAuctionSwapWithFee`**, **`LimitOrderSwapWithFee`**) and the mathematical UTXO solver strategies with **fee output support**.
- `@bch-intents/sdk-order-book` (v0.1.0): The `NostrRelayerClient` mapping natively to NIP-44 encrypted solver networks.
- `@bch-intents/sdk-wallet-adapter` (v0.1.0): Provider-agnostic transaction routing, featuring out-of-the-box support for `WizardConnect` (mobile wallets) and embedded environments.
- **`@bch-intents/sdk`** (v0.1.0): The unified barrel package.

## Integration Reference Implementations (v1.0.0)

We have also published two critical reference implementations:
1. `@bch-intents/sdk-xmr-swap`: Advanced cross-chain cryptographic primitives for Ed25519/Secp256k1 adaptor signatures.
2. `@bch-intents/sdk-telegram-bot`: A reference implementation demonstrating how to utilize the SDK in a headless NodeJS server environment.

## Key Developer Notes

- The `WizardConnectAdapter` now utilizes the latest `@wizardconnect/dapp` (v0.2.x) `DappConnectionManager` API, ensuring robust session states and reliable `signTransaction` execution on mobile clients.
- All dependencies have been hardened within the monorepo (`workspace:*`) meaning the published packages will flawlessly resolve peer dependencies without user intervention.
- TypeScript definitions (`.d.ts` files) are perfectly intact, providing 100% type-safety for front-end developers building React/Vue apps.
