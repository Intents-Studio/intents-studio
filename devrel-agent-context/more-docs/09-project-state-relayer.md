# Project Update: Cross-Chain Liquidity & Relayer Status

**Audience:** BCH DevRel & Strategic Partners  
**Focus:** Connected Chains, Liquidity Solutions, and USDT Routing Architecture

---

## 1. Connected Chains Overview
From our recent push to broaden the Intent Protocol's reach, we have successfully integrated and are running relayers across multiple vastly distinct architectures. The following chains are actively supported and connected through our relayer modules (as verified across our repository index):

1. **Bitcoin Cash (BCH):** Full support for native BCH and CashTokens (via Chipnet), utilizing HTLCs and atomic bounds (`bch-solana-relayer`, `cashtoken-relayer`, `contracts-bch-crosschain`).
2. **Ethereum (EVM):** Core EVM support with dedicated HTLC handling and deep liquidity routing capabilities.
3. **Binance Smart Chain (BSC):** Low-fee EVM operations, directly connected to Solana and Ethereum swap architectures (`bsc-solana-relayer`).
4. **Solana:** Specialized PDA-centric cross-chain HTLC implementations. Solana is firmly wired into our EVM networks via `bsc-solana-relayer`.
5. **Movement (MoveVM/Aptos):** Integrated testnet framework (`cross-chain-relayer`), bringing Move primitives into the fold.
6. **Monero (XMR):** Stagenet proxy via the `cross-chain-relayer` and SDK, ensuring strong privacy layer connectivity.
7. **Base:** Support laid out via the newly developed `base-intent-swap` architecture.

*We now have bridges scaling from UTXO (BCH) to Account-based EVM (Eth/BSC/Base) to High-throughput parallel (Solana) to MoveVM (Movement) to Privacy (Monero).*

---

## 2. USDT Routing Solution: The Autonomous Inventory Manager

A major breakthrough in our recent sprint is solving the "Solver Liquidity Fragmentation" problem, particularly between EVM chains and Solana. This is implemented in the new `bsc-solana-relayer`. 

### The Challenge
When solvers fulfill cross-chain intents, their liquidity naturally depletes heavily on the high-demand destination chains, meaning they constantly face inventory bottlenecks. Previously, solvers had to manually rebalance their stables.

### The Solution: `BridgeRebalancer`
We implemented an **Autonomous Inventory Manager** leveraging the **Tether WDK USD₮0 Bridge Protocol** (`@tetherto/wdk-protocol-bridge-usdt0-evm`). 

**Key Capabilities:**
- **Constant Polling & Health Checks:** The relayer routinely polls solvers' USDT balances across Ethereum, BSC, and Solana.
- **Automated Threshold Triggers:** Configurable `rebalanceThreshold` parameters continuously look for inventory deficits. 
    - e.g., If Solana inventory falls below the threshold, but the EVM node (like Ethereum or BSC) has excess inventory (> 2x the threshold), the rebalancer is tripped.
- **Native Routing execution:** The relayer uses the `quoteBridge` functionality to calculate gas routing and immediately invokes a `rebalanceTo` transaction to route USDT back to the deficient chain. 
- **Gas / Max Bridge Fee Caps:** Failsafes like `bridgeMaxFee` are built-in so that solvers don’t execute rebalancing if gas spikes are prohibitively expensive.

**Why this matters for DevRel:** 
This demonstrates that our intent protocol provides a "fire-and-forget" solver experience. Anyone running our node software doesn’t need active treasury management across 5 different chains. The relayer autonomously manages its own inventory utilizing official Tether primitives.

---

## 3. Next Steps & Impact
* **Unified Liquidity Pools:** Instead of having siloed BCH or Solana liquidity, our solver can route user liquidity from Ethereum down to Solana dynamically on command to fill user intents seamlessly. 
* **Enhanced Developer Tools:** The integration of the Tether WDK proves out our framework's compatibility with enterprise-grade cross-chain tools.

*End of Report*
