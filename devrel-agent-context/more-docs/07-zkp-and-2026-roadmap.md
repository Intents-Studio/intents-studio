# Research Report: Elevating Intents Swap with 2026 Primitives & ZKPs

Based on recent DevRel technical feedback, this report outlines how Intents Swap can evolve from its current 2023-primitive MVP into a highly optimized, production-ready protocol leveraging upcoming Bitcoin Cash upgrades and Zero-Knowledge Proof (ZKP) technology.

## 1. The Necessity of 2026 Primitives (Bounded Loops)
The current MVP utilizes linear script evaluation (2023 Introspection & CashTokens). While this is sufficient to prove the core concept and execute cross-chain HTLCs, it severely restricts complex financial mathematics.

### Why We Need `OP_BEGIN` / `OP_UNTIL`
* **Complex Pricing Curves (Dutch Auctions):** Without loops, the Dutch Auction pricing mechanism is mathematically constrained to linear or piecewise-linear decay.
* **Non-Linear Execution:** Advanced AMM curves or exponential decay models (standard in ecosystem-leading intent protocols) require iterative approximations (e.g., Taylor series or Newton's method). 
* **The Bottom Line:** To implement these iterative approximations in-script, bounded loops are a hard requirement. The 2026 CHIPs (introducing loops and big integers) will allow us to compress this complex logic, drastically saving on byte costs and enabling high-tier pricing strategies natively on BCH.

## 2. Zero-Knowledge STARKs & Triton VM (Neptune Cash)
The DevRel team highlighted `triton-vm` and Neptune Cash as potential avenues for future integration.

### What is Triton VM?
Triton VM is a Turing-complete Virtual Machine that generates and verifies **zk-STARKs** (Scalable Transparent ARguments of Knowledge). It is the core execution engine behind Neptune Cash (a privacy-focused Layer 1).
* **Quantum Resistant & No Trusted Setup:** Unlike SNARKs, STARKs rely purely on hash functions, making them post-quantum secure without toxic waste (trusted setups).
* **Recursive Verification:** Triton VM is specifically optimized for recursively verifiable STARKs, meaning you can prove the validity of a proof within another proof.

### Application for Intents Swap: Trustless Cross-Chain Settlement
Currently, verifying that a Solver fulfilled an intent on Solana requires an off-chain Relayer to read the Solana state and authorize the release of funds on Movement/BCH. 
* **The ZKP Vision:** A Solver could execute the transaction on Solana and use Triton VM to generate a compact zk-STARK proving that the exact target transaction occurred.
* **On-Chain Verification:** Since the May 2023 upgrade, Bitcoin Cash smart contracts theoretically have the capability to verify STARKs on-chain. The solver submits the 96kb STARK proof directly to the BCH Intent Escrow. The BCH contract verifies the math in the proof and releases the funds.
* **Result:** We completely eliminate the need for optimistic oracle relayers. The cross-chain swap becomes 100% mathematically trustless, cemented entirely on Layer 1 blockchains.

## 3. TxV5: The "Zero Overhead" ZKP Advantage (CHIP-2024-07)
DevRel recently highlighted **TxV5 (Transaction Version 5)** as the perfect companion for ZKP verification.

### Why TxV5 is a "Huge Boost over ETH Bloat"
* **Input-Only Verification:** Unlike Ethereum, where ZKP calldata is expensive and stays in the chain's state, TxV5 allows large proofs (e.g., 100kb+ STARKs) to be "Input-Only." This means they are used for on-chain verification during the transaction but **never enter the UTXO set.**
* **Prunability:** Once verified, this data can be pruned by nodes. This allows for massive ZKP applications without the permanent "blockchain bloat" that plagues account-based chains.
* **ABLA Synergy:** With the **Adaptive Blocksize Limit Algorithm (ABLA)** already in place, BCH can naturally absorb the larger transaction sizes required for high-volume ZKP verification without the artificial "gas limit" bottlenecks found on ETH.

This positions Bitcoin Cash as the world's most efficient **Verifiable Settlement Layer** for Intents.

## 4. Marketing & Protocol Positioning (Post-SmartBCH)
The BCH community is highly sensitive to centralized "bridge" models due to the historical collapse of the federated SmartBCH sidechain.

### MVP Marketing Directives
* **Aggressive Decentralization:** Marketing must explicitly separate Intents Swap from "Bridging." We are an **Intent Execution Network** securing cross-chain atomicity via standard HTLCs (Hash Time-Locked Contracts).
* **The THORChain Comparison:** Position the architecture closer to THORChain—where native assets are swapped for native assets without issuing vulnerable "wrapped" tokens via a multisig custodian.

## Conclusion 
The current MVP proves the Introspection and CashToken architecture. However, integrating the **2026 loops** for byte-efficient routing/pricing, and researching **Triton VM STARKs** for trustless cross-chain verification, are the explicit north stars for Intents Swap V2.
