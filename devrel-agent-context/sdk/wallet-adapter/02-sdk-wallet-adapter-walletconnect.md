# BCH Intents SDK: Wallet Adapter — WalletConnect v2

The `WalletConnectAdapter` adds native WalletConnect v2 support to `@bch-intents/sdk-wallet-adapter`. It implements the same `BCHSigner` interface as all other adapters, so zero protocol-layer changes are needed — just swap the adapter instance.

WalletConnect is the industry-standard open protocol for connecting DApps to wallets via QR code or deep link. Any BCH wallet that has adopted WalletConnect v2 (namespaced under `bch:mainnet`) is instantly compatible.

---

## 1. Prerequisites

WalletConnect v2 requires a free **Project ID** from [cloud.walletconnect.com](https://cloud.walletconnect.com). This ID is public and safe to bundle in frontend code.

```bash
npm install @walletconnect/sign-client @walletconnect/types
```

> `@walletconnect/sign-client` and `@walletconnect/types` are listed as `optionalDependencies` in `sdk-wallet-adapter`. Install them explicitly in your project.

---

## 2. The Connection Flow

```
DApp                         Wallet (mobile/extension)
 |                                      |
 |-- connect() ──────────────────────── |
 |   → generates wc:// URI              |
 |   → render as QR code                |
 |                           scan QR ── |
 |                        approve session
 |── waitForSession() resolves ──────── |
 |   → cashaddr stored from CAIP-10     |
 |                                      |
 |── send(toAddress, sats) ──────────── |
 |   → bch_sendTransaction routed       |
 |                       user approves  |
 |── txid returned ─────────────────── |
```

WalletConnect v2 uses the **WalletConnect Relay** network (over WebSocket) as the encrypted transport layer — no central server holds private keys or intent data.

---

## 3. Quickstart Code Example

```typescript
import { WalletConnectAdapter } from '@bch-intents/sdk-wallet-adapter';

const adapter = new WalletConnectAdapter({
    projectId: 'YOUR_WALLETCONNECT_PROJECT_ID',  // from cloud.walletconnect.com
    name: 'BCH Intents DEX',
    description: 'Trustless BCH CashToken swaps via Intents',
    url: 'https://yourdapp.com',
    icons: ['https://yourdapp.com/icon.png'],
});

async function connectWallet() {
    // 1. Generate the wc:// pairing URI — render this as a QR code
    const uri = await adapter.connect();
    console.log('Render as QR:', uri);

    // 2. Halt until the user scans and approves
    await adapter.waitForSession();

    // 3. Session live — read the connected address
    const address = await adapter.getAddress();
    console.log('Connected:', address); // bitcoincash:qp...
}
```

### Sending a Transaction (funding an intent)

```typescript
import { IntentBuilder } from '@bch-intents/sdk-cashtokens';

const intent = await IntentBuilder.dutchAuction({ ... });

// adapter.send() routes the transaction to the connected wallet for approval
const txid = await adapter.send(intent.contractAddress, intent.fundingSatoshis);
console.log('Intent funded:', txid);
```

---

## 4. CAIP-10 Account Parsing

WalletConnect v2 returns accounts in [CAIP-10](https://github.com/ChainAgnostic/CAIPs/blob/main/CAIPs/caip-10.md) format:

```
bch:mainnet:bitcoincash:qzcsj9hau5r9q30syl9lyqp7v0zpxrtx9c0y980etu
└─────┘ └──────┘ └─────────────────────────────────────────────────┘
 namespace  chainId                    address
```

The adapter automatically strips the `bch:mainnet:` prefix, so `getAddress()` always returns a standard `bitcoincash:q...` cashaddr string.

---

## 5. Limitations vs. WizardConnect

| Feature | WalletConnectAdapter | WizardConnectAdapter |
|---|---|---|
| `getAddress()` | ✅ | ✅ |
| `getPkh()` | ✅ | ✅ |
| `send()` | ✅ | ✅ |
| `getPublicKey()` | ❌ throws | ✅ |
| Transport | WC Relay (WebSocket) | Nostr Relays |
| Wallet ecosystem | Any WC v2 wallet | WizardConnect-enabled wallets |
| Requires Project ID | ✅ (free) | ❌ |

`getPublicKey()` is **not available** via standard WalletConnect v2 session data. If your intent workflow requires raw public key access (e.g., for NIP-44 solver communication), use `WizardConnectAdapter` instead.

---

## 6. Disconnecting

```typescript
// Cleanly closes the WalletConnect session and frees the relay connection
await adapter.disconnect();
```

---

## 7. Security Notes

- **Relay encryption:** All messages between DApp and wallet are encrypted end-to-end using the session's symmetric key. The WalletConnect relay cannot read transaction content.
- **No key custody:** The adapter never handles private keys. Transaction signing happens exclusively inside the user's wallet.
- **Session scope:** The session is scoped to `bch_sendTransaction` only — no other wallet capabilities are requested.
