# WDK (Wallet Development Kit) — Overview

**Source:** https://docs.wdk.tether.io  
**Vendor:** Tether  
**License:** Open-source

---

## What Is WDK?

WDK is an open-source, multi-chain, self-custodial wallet toolkit by Tether. It is designed to let developers embed wallets into any environment — mobile apps, browser extensions, desktop apps, AI agents, embedded devices, and servers.

> "WDK empowers humans, machines and AI agents alike to build, deploy and use secure, multi-chain, self-custodial wallets."

---

## Architecture

WDK is built around four components:

| Component | Description |
|-----------|-------------|
| **Modular SDK** | Per-chain npm packages with a unified interface |
| **Indexer API** | Chain data indexing service |
| **UI Kits** | React Native components and widgets |
| **Examples & Starters** | Reference apps (browser extension, Expo, Bare) |

---

## Supported Wallet Modules

### Classic Modules

| Package | Chain |
|---------|-------|
| `@tetherto/wdk-wallet-evm` | Ethereum and all EVM chains |
| `@tetherto/wdk-wallet-btc` | Bitcoin (mainnet + testnet) |
| `@tetherto/wdk-wallet-solana` | Solana |
| `@tetherto/wdk-wallet-ton` | TON |
| `@tetherto/wdk-wallet-tron` | TRON |
| `@tetherto/wdk-wallet-spark` | Spark (BTC L2 / Lightning) |
| `@tetherto/wdk-wallet-ark` | Ark (in progress) |

### Account Abstraction Modules

| Package | Chain |
|---------|-------|
| `@tetherto/wdk-wallet-evm-erc4337` | EVM with ERC-4337 smart accounts |
| `@tetherto/wdk-wallet-ton-gasless` | TON gasless |
| `@tetherto/wdk-wallet-tron-gasfree` | TRON gas-free |

> **BCH is not a native WDK module.** Bitcoin Cash support in this project is bridged via `mainnet-js` — see `02-bch-path.md`.

---

## Wallet Types

- **BIP-39 mnemonic / HD wallets** (12-word and 24-word seed phrases)
- **BIP-44 derivation paths** for multi-account, multi-chain from one seed
- **Self-custodial**: keys never leave the user's device

---

## Key APIs

```ts
// Core WDK
import WDK from '@tetherto/wdk';

const phrase = WDK.getRandomSeedPhrase();         // 12-word default
const phrase24 = WDK.getRandomSeedPhrase(24);     // 24-word

// Per-chain manager pattern
const manager = new WalletManagerSolana(seedPhrase, { rpcUrl, commitment });
const account  = await manager.getAccount(0);      // BIP-44 account index
const address  = await account.getAddress();
const balance  = await account.getBalance();

await account.sendTransaction({ to, value });
const quote = await account.quoteSendTransaction(params);
await account.signMessage(message);
await account.signTypedData(data);
```

### EVM network config

```ts
{
  chainId: 1,
  provider: 'https://mainnet.infura.io/v3/...',
}
```

### BTC network config

```ts
{
  network: 'mainnet',            // or 'testnet'
  host: 'electrum.blockstream.info',
  port: 50001,
}
// Or via WebSocket client:
const client = new ElectrumWs({ url: 'wss://electrum.blockstream.info:50004' });
const manager = new WalletManagerBtc(seedPhrase, { client, network: 'testnet', bip: 84 });
```

---

## React Native Integration

```tsx
import { WdkAppProvider } from '@tetherto/wdk-react-native-core';

<WdkAppProvider bundle={bundle} wdkConfigs={configs}>
  <App />
</WdkAppProvider>
```

Hooks: `useWdkApp()`, `useWalletManager()`, `useAccount()`, `useBalance()`, `useRefreshBalance()`

App states: `INITIALIZING | NO_WALLET | LOCKED | READY | ERROR`

---

## Session & Security Model

- Keys are stateless — never persisted by WDK itself
- Host application is responsible for encryption at rest
- This project uses AES-GCM encryption in `localStorage`, unlocked by password
- Active sessions live in `sessionStorage` with a 15-minute inactivity auto-lock

---

## Extensibility

Custom chain modules can be scaffolded with:

```bash
npx create-wdk-module
```

Any chain not in the official list can be added by implementing the shared wallet interface.
