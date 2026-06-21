# Quickstart: Decentralized Solver Discovery (Nostr)

This guide shows you how to hook up your DApp or Solver to the BCH Intents Network via `@bch-intents/sdk-order-book`.

## 1. Installation

```bash
npm install @bch-intents/sdk-common @bch-intents/sdk-order-book
```

## 2. Frontend Usage (Creating & Publishing Intents)

If you are a wallet or frontend DEX, you DO NOT need to ask your users for Nostr keys. The SDK will automatically generate an ephemeral identity for the session.

```typescript
import { NostrRelayerClient } from '@bch-intents/sdk-order-book';
import { DutchAuctionParams } from '@bch-intents/sdk-common';

// 1. Initialize Client (Auto-generates ephemeral keys)
const client = new NostrRelayerClient({
    relays: ['wss://relay.damus.io', 'wss://nos.lol']
});

// 2. Define the intent terms
const auctionParams: DutchAuctionParams = {
    makerAddress: 'bitcoincash:qp3...', // The user's wallet
    sellToken: 'BCH', 
    buyToken: '0b1a...', // Target CashToken
    sellAmount: 100000n, // Sats locking
    startBuyAmount: 50000n, // Max willing to accept
    endBuyAmount: 40000n, // Min willing to accept
    duration: 3600n // Decay over 1 hr
};

// 3. Broadcast to the decentralized Nostr solver pool
const eventId = await client.publishIntent(auctionParams, 'DUTCH_AUCTION');
console.log(`Intent Broadcasted! Subscribed solvers will now compete for the fill. ID: ${eventId}`);
```

## 3. Solver Usage (Listening for Intents)

If you are a Market Maker, you will use a permanent keypair so frontends can encrypt toxic-flow (private) intents exclusively to you.

```typescript
import { NostrRelayerClient } from '@bch-intents/sdk-order-book';

// 1. Initialize Client with YOUR private key hex
const client = new NostrRelayerClient({
    privateKeyHex: 'YOUR_SOLVER_PRIVATE_KEY_HEX',
    relays: ['wss://relay.damus.io', 'wss://nos.lol']
});

console.log(`Solver listening on Pubkey: ${client.pubkey}`);

// 2. Subscribe to the public orderbook pool
const subscription = client.subscribe((event) => {
    console.log("New Public Intent spotted!");
    console.log(`Type: ${event.intent.type}`);
    console.log(`Profit Check: Selling ${event.intent.sellAmount} for ${event.intent.startBuyAmount}`);
    
    // Evaluate if profitable, then execute on-chain using sdk-cashtokens
});

// 3. Subscribe to Private flow (Encrypted directly to your pubkey via NIP-44)
const privateSubscription = client.subscribePrivate((event) => {
    console.log(`Received Private, Encrypted Intent Flow from ${event.intent.makerAddress}!`);
});
```
