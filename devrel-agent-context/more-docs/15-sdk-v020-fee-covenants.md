# SDK v0.2.0 — Covenant-Enforced Frontend Fees

**Date**: May 7, 2026
**Target Audience**: DevRel, Ecosystem Partners, Community

## Executive Summary

The BCH Intents SDK has been upgraded to **v0.2.0** with a major new feature: **covenant-enforced frontend fees**. This enables any frontend operator (DEX, wallet, dApp) to collect a guaranteed fee on every swap — enforced at the Bitcoin Script level, without any backend infrastructure.

Three packages were updated and published to npm:

| Package | Version | What Changed |
|---------|---------|-------------|
| `@bch-intents/sdk-common` | 0.2.0 | Added `feeAddress` and `feeAmount` to `LimitOrderParams` & `DutchAuctionParams`. Added `FeeAmountBelowDustError`. |
| `@bch-intents/sdk-contracts` | 0.2.0 | Added `DutchAuctionSwapWithFee.json` and `LimitOrderSwapWithFee.json` compiled artifacts. Updated Contract constructors to auto-route to fee variants. Updated Solvers to emit 3rd fee output. |
| `@bch-intents/sdk-cashtokens` | 0.2.0 | Added `.withFrontendFee(percentage, address)` to both `LimitOrderBuilder` and `DutchAuctionBuilder`. |

## How It Works

### For Frontend Operators (1 line of code)

```typescript
const params = IntentBuilder.limitOrder()
    .makerAddress(userAddress)
    .sellToken('BCH')
    .buyToken(tokenCategory)
    .sellAmount(10000n)
    .buyAmount(9000n)
    .withFrontendFee(0.005, 'bitcoincash:qz...your_fee_address...')
    .build();
```

That's it. The SDK:
1. Calculates `feeAmount = ceil(9000 * 0.005) = 45 sats`
2. Auto-clamps to dust minimum (546 sats) if needed
3. Routes to the `WithFee` covenant variant
4. The solver **must** pay the fee to settle the trade — it's enforced on-chain

### For Solvers (Transparent)

Solvers can inspect `params.feeAmount` before deciding to fill. Their profit calc becomes:
```
profit = marketPrice - buyAmount - feeAmount - minerFee
```

The fee is transparent, deterministic, and does not require trust.

## New CashScript Covenants

Two new smart contracts were developed, tested on Chipnet, and compiled:

- **`DutchAuctionSwapWithFee.cash`** — Enforces 3 outputs: maker, solver, fee recipient
- **`LimitOrderSwapWithFee.cash`** — Enforces 3 outputs: maker, solver, fee recipient

Both enforce `tx.inputs.length == 2` to prevent UTXO drain attacks.

## Backwards Compatibility

✅ **Fully backwards compatible.** If `.withFrontendFee()` is not called, the SDK uses the original zero-fee covenants. No existing integration breaks.

## Key Design Decisions

1. **Fixed Fees**: Fees are absolute values calculated off-chain to avoid on-chain floating-point complexity.
2. **Buy Token Denomination**: Fees are always in the buy token, aligning frontend revenue with trade economics.
3. **Solver Bears Dust**: For CashToken fees, the solver pays ~1000 sat dust for the fee output. This is economically trivial compared to trade arbitrage and is fully recoverable by the fee recipient.
4. **Protocol Neutrality**: The base protocol remains zero-fee. Fee enforcement is opt-in at the frontend level.

## Documentation

Full documentation has been added to the GitBook:
- New page: **Frontend Fees (Monetization)** — complete integration guide
- Updated: Covenants, IntentBuilder API, Solver API, Errors API, Quickstart, Limit Orders, Dutch Auctions

## Installation

```bash
npm install @bch-intents/sdk-common@0.2.0 @bch-intents/sdk-contracts@0.2.0 @bch-intents/sdk-cashtokens@0.2.0
```

Or update existing:
```bash
npm update @bch-intents/sdk-common @bch-intents/sdk-contracts @bch-intents/sdk-cashtokens
```
