# Explaining pUSD & CashToken Integration to Riften Lab

*Here is the exact message you can copy/paste and send back to "Adaptive Blocksize Limit" and the folks at Riften Lab regarding the SDK:*

***

Hey man! Happy to explain how this works under the hood. 

Yes, **pUSD (ParyonUSD)** is fully supported out of the box right now. The beauty of the `@bch-intents` SDK is that it was built from the ground up to be **completely asset-agnostic**.

Because pUSD is a standard **CashToken** on the Bitcoin Cash network, there are no special whitelistings, wrapped tokens, or custom smart contracts required to trade it. The core protocol relies on stateless CashScript covenants that dynamically verify token outputs at the moment of execution.

If Riften Lab (or any frontend) wants to deploy their own solver or build a limit-order UI to capture spread on pUSD, they literally just pass the 32-byte Token ID of pUSD into the `IntentBuilder`. 

Here is exactly what the code looks like to construct a limit order swapping native BCH for pUSD:

```typescript
import { IntentBuilder } from '@bch-intents/sdk-cashtokens';

const pUsdTokenId = '<INSERT_PUSD_TOKEN_ID_HERE>';

const intent = IntentBuilder.limitOrder()
    .makerAddress('bitcoincash:qz...') // The user's wallet
    .sellToken('BCH')                  // Selling native BCH
    .buyToken(pUsdTokenId)             // Buying pUSD CashToken
    .sellAmount(1000000n)              // Selling 0.01 BCH
    .buyAmount(500n)                   // Asking for 5.00 pUSD
    .build();
```

When the solver bot picks this up off the Nostr Relayer network, the BCH network itself (via the `tx.outputs[0].tokenCategory` opcode inside the covenant) enforces that the user strictly receives `5.00 pUSD`. If the solver tries to fill it with anything else, the network rejects it.

**As for the Github links, here is where you can point them to:**
*   **Main SDK Repository:** https://github.com/Intents-Swaps/bch-intents-sdk
*   **Documentation:** https://docs.intentsprotocol.xyz/
*   **NPM Packages:** https://www.npmjs.com/~bchintents

Let me know if Riften Lab needs any help getting their solver bot spun up!
***
