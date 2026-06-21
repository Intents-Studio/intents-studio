# BCH Intents Developer Documentation Hierarchy

This document outlines the required structure for the official documentation site (`docs-site`). The goal is to provide a world-class developer experience (DX) that clearly separates concerns between dApp developers, Wallet integrations, and Professional Solvers.

## 1. Core Protocol (`/core`)
*Target Audience: Protocol researchers, security auditors, heavy-tech developers.*
- **Architecture Overview:** The Hub-and-Spoke model, CashScript Covenants, HTLC mechanics.
- **Security Posture:** Known constraints (e.g., `tx.locktime` limits, 2-input max), audit reports.
- **Roadmap & Upgrades:** `TxV5`, ZKP STARKs, future loop enhancements.

## 2. Using the SDK (`/sdk-integration`)
*Target Audience: App developers building UIs or swapping interfaces.*
- **Quickstart:** `npm i @bch-intents/sdk` and basic `IntentBuilder` usage.
- **dApp Integration:** Step-by-step generic React/Node guide for creating an intent.
- **Monetization (Crucial):** How to append Covenant-Enforced Frontend Fees to your orders to monetize your UI.
- **Cross-Chain Usage:** Managing the dual-chain state (BCH lock -> Solana claim).

## 3. Wallet Integration (`/wallets`)
*Target Audience: Wallet developers (e.g., Selene, Paytaca, Cashonize).*
- **The `BCHSigner` Interface:** How to implement the 3 required methods (`getAddress`, `getPkh`, `send`) to make your wallet SDK-compatible.
- **Standardization Benefit:** Why integrating the SDK gives your users access to the entire Shared Liquidity Network natively inside your wallet.

## 4. The Solver Engine (`/solvers`)
*Target Audience: Professional Market Makers, Arbitrageurs, MEV Bots.*
- **System Requirements:** Running a BCH node, scanning mempool/UTXOs.
- **The `cashtoken-relayer`:** Understanding the provided reference implementation bot.
- **Inventory Management:** The math behind JIT (Just-In-Time) inventory and MUSD/BCH base pairs.
- **Aggregation Routing:** How to integrate Cauldron (or other DEXs) as a fallback source to fill intents.
