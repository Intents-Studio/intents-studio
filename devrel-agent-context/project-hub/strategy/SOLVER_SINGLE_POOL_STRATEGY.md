# The 'Single Pool' Strategy: Simplifying Solver Onboarding

## The Barrier to Entry for Solvers
A major hesitation for professional market makers (Solvers) entering a new ecosystem is **Inventory Management**. 
If a protocol requires a Solver to hold 50 different tokens to adequately fill intents, the capital inefficiency and price-exposure risk keeps them away.

## The Solution: The Single Pool (MUSD/BCH)
To accelerate Solver onboarding for BCH Intents, we must document and heavily promote the "Single Pool" or "Internal Routing" strategy.

### How it Works
1. **The Base Inventory:** The Solver only holds **ONE** highly liquid base asset (e.g., Base BCH or a dominant stablecoin like MUSD).
2. **The DEX Fallback (Cauldron):** When a user's Intent requires an obscure token the Solver doesn't hold, the Solver's engine performs a sub-second "Internal Route":
   * `Solver's Base BCH -> Cauldron AMM Swap -> Target CashToken -> Fill User's Intent`.
3. **The UX Result:** The User gets the exact token they requested instantly. The Solver never had to permanently hold the obscure token.

## Strategic Benefits

1. **Massive Capital Efficiency:** A professional Market Maker coming from Ethereum/Solana only needs to bridge USDC to MUSD, or hold pure BCH to participate. They run their bot and let the aggregator handle the rest.
2. **Deepening Ecosystem Liquidity:** Because our Solvers use Cauldron as an internal swap engine, every obscure intent filled by a Solver actually generates volume and fees for the existing BCH AMMs. It's a symbiotic relationship.
3. **The Ultimate DEX Transition:** As the Solver accumulates profits, they can choose to hold the most popular requested tokens directly in their inventory. Over time, the network naturally transitions from "Cauldron Aggregator" to "Native Solver DEX Pools" where the spread is entirely captured by the Solver.
