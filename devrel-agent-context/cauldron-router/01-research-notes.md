# Cauldron Router — Research Notes
**Date**: 2026-05-23  
**Topic**: Using Cauldron DEX as solver inventory routing layer for BCH intent fills

---

## 1. What We're Building

The current `cashtoken-relayer` solver fills intents directly from its own wallet inventory.
If the solver doesn't hold the exact token a maker wants, it skips the fill.

**Goal**: Build a `CauldronRouter` module that lets the solver source the required inventory JIT
(just-in-time) from Cauldron liquidity pools, so ANY liquid intent can be filled regardless
of current solver wallet balance.

---

## 2. Cauldron DEX — Technical Facts

### What It Is
- First CPMM (Constant Product Market Maker) on Bitcoin Cash CashTokens
- Built by **Riften Labs** (Norwegian company, Oslo)
- Live on mainnet: https://cauldron.quest
- TVL tracked on DefiLlama: https://defillama.com/protocol/cauldron

### CPMM Formula
```
k = BCH_reserve × TOKEN_reserve
Fee = |BCH_in - BCH_out| × 0.003   (0.3% to LPs)
Invariant: k_output >= k_input
```

### Critical Constraint: BCH Must Be One Side
> "One side of every Cauldron trade must be native BCH."

This means:
- BCH → Token: OK (single hop)
- Token → BCH: OK (single hop)  
- Token A → Token B: REQUIRES TWO HOPS via BCH (Token A → BCH → Token B)

### Pool Structure (V0)
```typescript
interface PoolV0 {
  version: '0';
  parameters: { withdraw_pubkey_hash: Uint8Array };
  outpoint: { index: number; txhash: string };
  output: {
    locking_bytecode: Uint8Array;
    token: { category: string; amount: bigint };
    amount: bigint;  // BCH sats in pool
  };
}
```

### Pool Mechanics
- Pool UTXO must be **recreated at the same output index** after each trade (covenant self-replication)
- Multi-pool aggregation: a single tx CAN include multiple Cauldron UTXOs as inputs
- Pool bytecode is fixed; only reserves (BCH amount + token amount) change

---

## 3. SDK: @cashlab/cauldron

**Repo**: https://github.com/hosseinzoda/cashlab  
**Install**: `npm install @cashlab/common @cashlab/cauldron`  
**Docs**: https://hosseinzoda.github.io/cashlab/cauldron/

### Key Class: ExchangeLab

```typescript
import { cauldron, NATIVE_BCH_TOKEN_ID } from '@cashlab/cauldron';
const lab = new cauldron.ExchangeLab();
```

#### Trade Construction
```typescript
// Get best rate for a target demand amount (you know how much you want)
lab.constructTradeBestRateForTargetDemand(
  supplyTokenId: string,   // 'BCH' or category hex
  demandTokenId: string,   // 'BCH' or category hex
  amount: bigint,          // how much you want
  pools: PoolV0[],
  txFeePerByte: bigint
): TradeResult

// Get best rate for a target supply amount (you know how much you're giving)
lab.constructTradeBestRateForTargetSupply(
  supplyTokenId: string,
  demandTokenId: string,
  amount: bigint,
  pools: PoolV0[],
  txFeePerByte: bigint
): TradeResult

// Get trades below a target rate (rate comparison)
lab.constructTradeAvailableAmountBelowTargetRate(
  supply, demand, rate: Fraction, pools
): TradeResult | null
```

#### Transaction Building
```typescript
// Build a single tx from trade result
lab.createTradeTx(
  poolTradeList: PoolTrade[],   // from TradeResult
  inputCoins: SpendableCoin[],  // solver's wallet UTXOs
  payoutRules: PayoutRule[],    // where solver wants proceeds sent
  null,                          // data locking bytecode (unused)
  txFeePerByte: number | bigint
): TradeTxResult

// Build a chained tx for multi-hop (Token→BCH→Token)
lab.createChainedTradeTx(...): Promise<TradeTxResult[]>

// Validate
lab.verifyTradeTx(result: TradeTxResult): void
```

### NATIVE_BCH_TOKEN_ID
```typescript
import { NATIVE_BCH_TOKEN_ID } from '@cashlab/cauldron';
// NATIVE_BCH_TOKEN_ID === 'BCH'
```

---

## 4. Riften Labs Indexer API

Used to fetch live pool state (`PoolV0[]`) for quote calculations.

**Base URL**: Referenced in VegaBCH config as a required `indexer` endpoint.  
**Likely URL**: `https://indexer.riftenlabs.com/` (from community references; confirm from their dev docs)

Endpoints (from docs structure):
- `GET /cauldron/` — pool list
- `GET /cauldron/{poolId}` — single pool state
- `GET /oracle/` — price feeds

**VegaBCH CLI** (reference implementation):
```bash
npm install -g vegabch
cauldron:construct-trade BCH <TOKEN_CATEGORY> <AMOUNT>
cauldron:fund-trade trade_file.json
```

---

## 5. Critical Constraint from the Intent Covenant

The `DutchAuctionSwap.cash` and `LimitOrderSwap.cash` contracts enforce:
```
require(tx.inputs.length == 2);
```

This means:
- Input 0: covenant UTXO (the intent with sell tokens)
- Input 1: EXACTLY ONE relayer funding input

**Cauldron swaps CANNOT be included in the fill transaction.**  
The router must operate in separate transactions BEFORE and/or AFTER the fill.

---

## 6. Existing Code References

- `cashtoken-relayer/src/bot/DutchAuctionSolver.ts` — determines profitability
- `cashtoken-relayer/src/bot/DutchAuctionExecutor.ts` — builds & broadcasts fill tx
- `devrel-agent-context/06-cauldron-dex-analysis.md` — prior Cauldron analysis (conceptual)

Key observation from executor: it currently fails silently if solver lacks required token balance:
```typescript
// DutchAuctionExecutor.ts:173
if (totalBuyTokens < price) {
    const msg = `Insufficient buy token balance! Need ${price}, have ${totalBuyTokens}`;
    console.error(msg); execLog(msg); return;
}
```

The router plugs in here — instead of returning, it sources the tokens from Cauldron first.
