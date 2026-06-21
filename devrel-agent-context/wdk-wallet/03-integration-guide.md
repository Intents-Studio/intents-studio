# WDK Integration Guide — BCH Intents Frontend

Practical reference for working with the wallet layer in `frontend/`.

---

## Provider Tree

```tsx
// frontend/src/App.tsx (conceptual)
<WDKProvider>
  <BCHWalletProvider>
    <SolanaWalletProvider>
      <CrossChainContext>
        <App />
      </CrossChainContext>
    </SolanaWalletProvider>
  </BCHWalletProvider>
</WDKProvider>
```

`WDKProvider` must be the outermost wallet provider — all others depend on it.

---

## Using the WDK Hook

```ts
import { useWDK } from '@/context/WDKProvider';

const {
  isInitialized,      // wallet is unlocked and all chains derived
  isLoading,          // derivation in progress
  seedPhrase,         // in-memory only (sessionStorage, auto-cleared)
  evmAddress,         // 0x... (BIP-44 m/44'/60'/0'/0/0)
  solanaAddress,      // base58 Solana public key
  btcAddress,         // bech32 segwit (BIP-84)
  bchAddress,         // active BCH address (chipnet or mainnet)
  bchWallet,          // active mainnet-js wallet instance
  bchNetwork,         // 'chipnet' | 'mainnet'
  evmSigner,          // ethers HDNodeWallet
  solanaSigner,       // { address, secretKey, signTransaction, ... }
  hasStoredWallet,    // AES-GCM encrypted seed exists in localStorage
  
  createWallet,       // () => Promise<seedPhrase>
  importWallet,       // (phrase: string) => Promise<void>
  unlockWallet,       // (password: string) => Promise<boolean>
  saveWallet,         // (password: string) => Promise<void>
  setBchNetwork,      // (net: 'chipnet' | 'mainnet') => void
  disconnect,         // clears session + state
  refreshBalances,    // no-op placeholder (balances polled in BCHWalletProvider)
} = useWDK();
```

---

## Using the BCH Wallet Hook

```ts
import { useBCHWallet } from '@/context/BCHWalletProvider';

const {
  connected,          // wdk.isInitialized && bchAddress !== null
  connecting,         // wdk.isLoading
  walletMode,         // 'wdk' | null
  address,            // active CashAddr (P2PKH)
  tokenAddress,       // active CashAddr (token-capable, z-prefix)
  balance,            // BCH in satoshis (number), polled every 3s
  tokenBalances,      // Record<categoryHex, bigint> — CashToken amounts
  refreshBalance,     // manual trigger
  getWIF,             // () => string | null — WIF private key for signing
  disconnect,         // delegates to wdk.disconnect()
} = useBCHWallet();
```

---

## Wallet Lifecycle

### Create new wallet

```ts
const phrase = await wdk.createWallet();
// phrase is shown to user, then:
await wdk.saveWallet(password);  // AES-GCM encrypted → localStorage
```

### Import existing wallet

```ts
await wdk.importWallet('word1 word2 ... word12');
await wdk.saveWallet(password);
```

### Unlock returning user

```ts
// On page load: wdk.hasStoredWallet === true
const ok = await wdk.unlockWallet(password);
```

### Session behaviour

- Seed stored in `sessionStorage` as plain text during active session
- Activity events (mousemove, keydown, click) reset the 15-min inactivity timer
- On timeout: sessionStorage cleared → `window.location.reload()`
- On page reload: session restored automatically if not timed out

---

## Sending BCH

The `bchWallet` is a full `mainnet-js` wallet — use it directly:

```ts
const { bchWallet } = useWDK();

// Send BCH
await bchWallet.send([{ cashaddr: recipient, value: 5000, unit: 'sat' }]);

// Send CashTokens
await bchWallet.send([{
  cashaddr: recipient,
  value: 1000,
  unit: 'sat',
  token: { category, amount: 100n },
}]);

// Sign a raw transaction (for covenant interactions)
const wif = getWIF();   // from useBCHWallet()
```

---

## Signing for Covenants / ZK Swaps

For Phase B FRI swap flows, the WIF is passed to the BCH signing layer:

```ts
const { getWIF } = useBCHWallet();
const wif = getWIF();  // WIF of the active BCH key
// Pass to bch-intents-sdk signing utilities
```

---

## Adding a New Chain to WDKProvider

1. Install the WDK module: `npm install @tetherto/wdk-wallet-<chain>`
2. Add a `derive<Chain>Signer(seedPhrase)` function following the existing pattern
3. Add the result fields to `WDKWalletState` and `WDKContextType`
4. Add the derivation call to `initializeWallet()` (runs in parallel via `Promise.all`)
5. Expose via `WDKContext.Provider value`

---

## Common Gotchas

| Issue | Cause | Fix |
|-------|-------|-----|
| `bchAddress` is null after init | mainnet-js import failed (SSR / missing polyfill) | Check browser console for WASM errors; ensure polyfills loaded |
| Balance shows 0 forever | Wallet on wrong network (chipnet vs mainnet) | Call `setBchNetwork()` to correct |
| `getWIF()` returns null | Wallet not yet initialized or mainnet-js property name changed | Verify `wallet.privateKeyWif` on the mainnet-js Wallet instance |
| Session not restored on reload | `sessionStorage` cleared (tab close, timeout, incognito) | User must unlock with password |
| Solana derivation fails in browser | WebSocket to devnet blocked | Check CSP headers; swap RPC URL |

---

## Packages Used

```json
"@tetherto/wdk": "^...",
"@tetherto/wdk-wallet-solana": "^...",
"@tetherto/wdk-wallet-btc": "^...",
"mainnet-js": "^..."
```

WDK docs: https://docs.wdk.tether.io  
WDK wallet modules: https://docs.wdk.tether.io/sdk/wallet-modules
