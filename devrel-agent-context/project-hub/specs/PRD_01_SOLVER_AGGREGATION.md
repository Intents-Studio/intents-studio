# Feature Spec: Solver DEX Aggregation (V1)

## 1. Overview
In the Hackathon MVP, our primary Solver relies exclusively on **Cauldron DEX** to source CashToken liquidity (e.g., swapping BCH for MUSD to fill a user's cross-chain intent). 
While functional, relying on a single AMM restricts our Solver's profit margins due to AMM fees and slippage. To scale, our Solver must evolve into a **DEX Aggregator**.

## 2. Problem Statement
*"Cauldron in this case becomes only an emergency suction for liquidity... you have to become your own competitor."* - Adaptive Blocksize Limit (DevRel)

If we do not aggregate, our Solver will constantly lose the "Spread" profit to Cauldron's LPs. When the network has dozens of DEXs (including other solver-based DEXs), we need the routing intelligence to find the absolute best base-token price.

## 3. Implementation Requirements (The "1inch" Model)

### 3.1 Aggregator Engine
The Solver Node (`cashtoken-relayer/src/bot`) must be updated to include an `AggregatorService`.
- **Inputs:** Token In, Token Out, Desired Amount.
- **Outputs:** The optimal transaction route (Path) across all supported BCH DEXs.

### 3.2 Supported Liquidity Sources (V1)
1. **Cauldron (AMM)** - Primary fallback.
2. **Atomic Cash (Orderbook)** - Secondary source for specific pairs.
3. **Native Solver Inventory (Direct)** - The Solver should always prioritize its *own* internal inventory if sufficient, as this bypasses 3rd-party fees entirely.

### 3.3 Execution Flow
1. User posts Intent: *Sell 100 MUSD → Buy 0.5 BCH*.
2. Solver detects Intent.
3. Solver requires 0.5 BCH to fill.
4. `AggregatorService` queries Cauldron and Internal Inventory.
5. If Internal Inventory is dry, Solver executes a rapid swap on Cauldron (MUSD → BCH).
6. Solver uses resulting BCH to fill the User's Intent covenant.

## 4. Security & Constraint Considerations
**CRITICAL:** The Aggregation/Premium logic must exist entirely off-chain within the Solver's execution engine. 
- *DevRel Quote:* "I can see a cascade of exploits happen if this is hardcoded to the covenant or smart contract."
- The `DutchAuctionSwap.cash` covenant remains perfectly ignorant of *where* the Solver got the funds. It only cares that the User receives their required output.
