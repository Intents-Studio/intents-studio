# Feature Spec: Frontend App Monetization (SDK)

## 1. Overview
The most powerful growth driver for the `bch-intents-sdk` is enabling 3rd-party developers (Wallets, DEX UIs, Telegram Bots) to monetize their user base without running a Solver.

## 2. The Mechanism: Covenant-Enforced Fees
The core protocol is 100% neutral and charges 0 fees. Revenue lives at the application layer.

When a Frontend creates an Intent via the SDK `IntentBuilder`, they can optionally append a "Fee Output" to the covenant constraints.

### 2.1 The CashScript Logic
We will introduce `DutchAuctionSwapWithFee.cash`.
This covenant will have exactly the same logic as the base contract, but with one additional constraint:
- **Output 2:** Must send `X` amount of `Token/BCH` to the `Frontend_PKH`.

### 2.2 The SDK Implementation
```typescript
const intent = new IntentBuilder()
    .sellToken(BCH)
    .buyToken(MUSD)
    .withDutchAuction(startPrice, endPrice)
    // NEW: The Frontend Monetization hook
    .withFrontendFee(0.005, 'bitcoincash:frontend_address...') 
    .build();
```

## 3. Strategic Implications (The DevRel Narrative)
By providing this out-of-the-box, we align the financial incentives of the entire BCH ecosystem with the Intents Protocol.

1. **Wallets (e.g., Selene, Paytaca):** Integrate the SDK. Every user swap directly pays the wallet team.
2. **Solvers:** See a massive influx of order flow from these wallets. They gladly pay the small Frontend Fee because the remaining Spread is still highly profitable.
3. **The Protocol (Us):** Achieves the "Liquidity Blackhole." All volume routes through our standardized SDK and covenants, making us the de-facto settlement standard on Bitcoin Cash.
