# BCH Intents SDK: Wallet Adapter Architecture (WizardConnect)

The `@bch-intents/sdk-wallet-adapter` provides a provider-agnostic interface (`BCHSigner`) that completely abstracts away how a transaction is cryptographically signed. This allows Intent builders to construct swaps seamlessly, whether they are running a server-side bot, an embedded web-wallet, or a trustless frontend connecting to a mobile scanner.

This document serves as the primary integration overview for the **WizardConnect** module, allowing DApps to integrate native mobile wallets utilizing Riften Labs' open protocol.

## 1. Abstraction Design: The `BCHSigner` Interface
All wallet adapters in the SDK must conform to:
- `getAddress()`: Returns the canonical `bitcoincash:` string.
- `getPkh()`: Returns the public key hash required for covenants.
- `getPublicKey()`: Returns the pure pubkey byte-array required for NIP-44 and specific solver cryptography.
- `send(toAddress, satoshis, token)`: Pushes a formatted output request to the provider for execution.

Because WizardConnect is a disconnected session, the implementation relies heavily on asynchronous Promises and WebSockets to route these calls to the user's local mobile device.

## 2. WizardConnect Implementation

By utilizing the official `@wizardconnect/dapp` and `@wizardconnect/core` NPM packages from Riften Labs, our `WizardConnectAdapter` achieves identical standard conformity with external Bitcoin Cash ecosystem wallets.

### Connection Handshake
When `adapter.connect()` is called, the SDK:
1. Connects to standard Nostr Relays as specified by Riften Labs.
2. Generates an ephemeral handshake session.
3. Yields a `wiz://` URI payload. UIs can drop this string directly into `qrcode.react` (or any QR generator).
4. Awaits the mobile wallet to scan the code, establish a NIP-44 encrypted tunnel, and broadcast the user's `cashaddr`.

### Transaction Signing Routing
Once an Intent is built via the SDK:
- The frontend calls `adapter.send()`.
- The `WizardConnectAdapter` requests the transaction signing through the `DappConnectionManager` using the standard `signTransaction` method.
- The request is encrypted with the NIP-44 conversation key and blasted directly to the mobile wallet via websocket relay.
- The user sees a "Sign Transaction" prompt on their phone displaying the Intent boundaries.
- The signed txid is returned over the websocket back to the Dapp.

## 3. Quickstart Code Example

Here is how a frontend implements the complete wallet connection flow:

```typescript
import { WizardConnectAdapter } from '@bch-intents/sdk-wallet-adapter';

// 1. Configure the Wallet Adapter Metadata
const adapter = new WizardConnectAdapter({
    name: "00 Wallet BCH DEX",
    description: "Scan to authenticate and execute Trustless Intents"
});

async function promptQR() {
    // 2. Fetch the pairing string to display to the user
    const wizUri = await adapter.connect();
    console.log("RENDER THIS URI AS A QR CODE:", wizUri);

    // 3. Halt the application flow until the mobile app scans the code
    await adapter.waitForSession();

    // 4. Session Established
    const userAddress = await adapter.getAddress();
    alert(`Connected Successfully via WizardConnect! Address: ${userAddress}`);
}
```

## Security Assumptions
- **Toxic Flow Protection:** WizardConnect relies heavily on NIP-44 to prevent Man-in-the-Middle (MitM) snooping of intent routing over public Nostr relays.
- **Keys Never Leave the Device:** Our SDK purposely avoids handling private keys when utilizing this adapter. The mobile wallet is explicitly responsible for UTXO covering, fee calculation, and finalizing the raw Hex transaction.
