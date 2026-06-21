# CashTokens DEX Integration (Same-Chain Swaps)

**Date**: April 13, 2026
**Target Audience**: BCH-native DEXes and Frontends
**Context**: DevRel reported immediate demand from medium-sized DEXes to utilize the solver system for native BCH/MUSD and other CashToken swaps, independent of the cross-chain feature set.

## 1. Executive Summary

Our protocol and SDK are **100% ready for production deployment** for same-chain (BCH to CashTokens) intents. While our cross-chain implementations (e.g. Movement, Solana) are in phase 2/3, the same-chain CashTokens swap module (`@bch-intents/sdk-cashtokens`) has already been audited, deployed on Chipnet, and is ready for mainnet DEX integration today.

## 2. Integration Architecture for DEXes

A third-party DEX integration requires plugging in three of our SDK packages to tap into the shared Intents liquidity:

### A. Constructing Orders (`@bch-intents/sdk-cashtokens`)
The DEX frontend utilizes the `IntentBuilder` to create the intent when a user clicks "Swap". 

```typescript
import { IntentBuilder, Duration } from '@bch-intents/sdk-cashtokens';

const intentParams = IntentBuilder.dutchAuction()
    .makerAddress('bitcoincash:qp...')
    .sellToken('MUSD_CATEGORY_ID') // or TokenId.fromCategory(...)
    .buyToken('BCH')
    .sellAmount(100n * 100n) // e.g. 100 MUSD
    .startBuyAmount(100n * 10n ** 8n) // 100 BCH (optimistic price)
    .endBuyAmount(95n * 10n ** 8n)    // 95 BCH (worst acceptable price)
    .duration(Duration.minutes(15))
    .build();
```

### B. Compiling the Covenant (`@bch-intents/sdk-cashtokens`)
The DEX uses the `IntentsLocalClient` to predictably compile the exact P2SH covenant address for the order without relying on external servers.

```typescript
import { IntentsLocalClient } from '@bch-intents/sdk-cashtokens';

const client = new IntentsLocalClient();
const contract = client.compileDutchAuction(intentParams);
const covenantAddress = contract.address; // The user funds this address
```

### C. Broadcasting to Solvers (`@bch-intents/sdk-order-book`)
Once the user funds the covenant, the DEX submits the intent to the `cashtoken-relayer` solver network to enable solver competition.

```typescript
import { RelayerClient } from '@bch-intents/sdk-order-book';

const relayer = new RelayerClient('https://relayer.bch-intents.org');
await relayer.submitIntent('DUTCH_AUCTION', intentParams);
```

## 3. Competitive Advantage for DEXes

By deploying our module, DEXes gain:
1. **JIT Liquidity**: They instantly pool liquidity from all solvers natively integrated with our `cashtoken-relayer`.
2. **MEV Protection**: Solvers execute the trades exactly up to the required outputs encoded in the covenant via Introspection opcodes. The user cannot get sandwiched or front-run for slippage.
3. **No Centralized LPs**: The DEX no longer needs to heavily subsidize idle LP pools; the solvers supply liquidity on demand.

## 4. Current Status
* **Status**: **PUBLISHED.** The `@bch-intents/sdk` suite is officially live on NPM (v0.1.0). DEX partners can `npm install @bch-intents/sdk` immediately.
* **Smart Contracts**: The `DutchAuctionSwap.cash` and `LimitOrderSwap.cash` contracts are fully complete, rely entirely on mature 2023 opcodes, and have successfully passed Sayoshi Nakamario's security audit.
