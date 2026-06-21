# BCH Path in the WDK Integration

BCH is **not a native WDK wallet module**. This project bridges WDK's BIP-39 seed phrase generation with `mainnet-js` for all BCH-specific wallet derivation and operations.

---

## Why This Design

WDK natively handles: EVM, BTC, Solana, TON, TRON, Spark.  
BCH requires CashAddr encoding, UTXO management, CashTokens, and covenant-aware signing — none of which exist in the WDK module catalogue.

The solution: use WDK only for **seed phrase generation and validation**, then pass that same BIP-39 mnemonic to `mainnet-js` (`Wallet.fromSeed` / `TestNetWallet.fromSeed`) for all BCH operations.

---

## Derivation Flow

```
BIP-39 seed phrase (from WDK.getRandomSeedPhrase())
          │
          ├── EVM          → ethers.HDNodeWallet.fromPhrase(seed, m/44'/60'/0'/0/0)
          ├── Solana       → WalletManagerSolana(seed)
          ├── BTC          → WalletManagerBtc(seed, { client, network, bip: 84 })
          ├── BCH Chipnet  → mainnet-js  TestNetWallet.fromSeed(seed)
          └── BCH Mainnet  → mainnet-js  Wallet.fromSeed(seed)
```

All four chains derive from the **same single seed phrase**, so one backup covers all chains.

---

## BCH Wallet Object (mainnet-js)

The `bchWallet` (either chipnet or mainnet depending on the toggle) is a full `mainnet-js` wallet instance. Key surface used in this project:

| Method / Property | Purpose |
|-------------------|---------|
| `wallet.cashaddr` | P2PKH CashAddr address (e.g. `bitcoincash:q...`) |
| `wallet.tokenaddr` | CashToken-capable address (prefixed `bitcoincash:z...`) |
| `wallet.getDepositAddress()` | Fallback address getter |
| `wallet.getBalance()` | Returns BCH balance in satoshis (or number) |
| `wallet.getTokenUtxos()` | Returns UTXO array with `.token.category` and `.token.amount` |
| `wallet.privateKeyWif` | WIF private key — used for covenant signing via `getWIF()` |

---

## Network Toggle

Users can switch between Chipnet (testing) and Mainnet without re-entering their seed:

```ts
// Stored in localStorage under 'wdk_bch_network'
setBchNetwork('mainnet');   // or 'chipnet'

// Resolved automatically:
bchAddress = bchNetwork === 'chipnet' ? bchChipnetAddress : bchMainnetAddress;
bchWallet  = bchNetwork === 'chipnet' ? bchChipnetWallet  : bchMainnetWallet;
```

---

## Context Layer: BCHWalletProvider

`BCHWalletProvider` wraps `WDKProvider` and re-exposes a `BCHWalletContextType` interface that the rest of the app uses — `BCHSwapContext`, `BCHSwapCard`, etc. This means those components are wallet-source agnostic.

```
WDKProvider            (seed + all chain derivation)
    └── BCHWalletProvider   (BCH-specific surface, balance polling)
            └── BCHSwapContext / BCHSwapCard / ...
```

### Balance Polling

`BCHWalletProvider` polls `bchWallet.getBalance()` and `bchWallet.getTokenUtxos()` every **3 seconds** when a wallet is active.

### WIF Access

```ts
const getWIF = () => (wdk.bchWallet as any)?.privateKeyWif ?? null;
```

Used by the swap flow to sign BCH transactions (including covenant interactions).

---

## Legacy Compatibility

`Cashonize` and `browser` wallet modes previously existed. Both are now no-ops — `connectCashonize` and `connectBrowserWallet` do nothing. `walletMode` is always `'wdk'` when connected. A stub `CashonizeProvider` is exported for `App.tsx` import compatibility.

---

## Files

| File | Role |
|------|------|
| `frontend/src/context/WDKProvider.tsx` | Seed phrase, all chain derivation, session management |
| `frontend/src/context/BCHWalletProvider.tsx` | BCH-specific context surface, balance polling, WIF accessor |
| `frontend/src/components/wallet/WalletOnboardingModal.tsx` | Create / import / unlock / save wallet UI |
| `frontend/src/lib/crypto.ts` | AES-GCM encrypt/decrypt seed in localStorage |
