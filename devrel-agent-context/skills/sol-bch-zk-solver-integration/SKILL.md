---
name: sol-bch-zk-solver-integration
description: Guides developers, dApps, and block explorers on how to integrate with the Solana-BCH ZK Solver and Relayer. Covers system architecture, profitability mechanisms, and API tracking.
---

# Solana-BCH ZK Solver & Relayer Integration Guide

This document serves as the primary skill and context file for understanding the `sol-bch-zk-server` (the Solver/Relayer), its profitability logic, and how external applications (dApps, wallets, explorers) can integrate with it.

## 1. System Architecture

The Intent Protocol uses a **Solver-Relayer model** to facilitate trustless cross-chain atomic swaps (e.g., between Solana and Bitcoin Cash) using Zero-Knowledge (ZK) proofs.

### Components
- **User (dApp/Frontend):** Proposes a cross-chain swap intent (e.g., "I will lock 0.05 SOL if you send 3000 sats to my BCH address").
- **Solver Server (`sol-bch-zk-server`):** Listens for intents, checks if they are profitable, pre-signs destination transactions, and provides the necessary cryptographic data (like `programHash` and `bchTxSigHash`) for the user to lock their funds.
- **ZK Prover (Miden VM):** Once the solver fulfills the user's request on the destination chain (e.g., sends BCH), it generates a STARK proof proving the transaction was included in a block.
- **On-Chain Escrows (FRI & Covenants):** The source chain (e.g., Solana) uses a custom program (FRI Escrow) that verifies the STARK proof to release the locked funds to the solver.

## 2. How the `sol-bch-zk-server` Works

The server orchestrates the entire cross-chain lifecycle:

1. **Intake & Profitability Check (`POST /swap/sol-to-bch`)**
   - The server receives an intent with a `sellAmount` and `buyAmount`.
   - It fetches real-time prices from the **Binance API** (cached for 10s).
   - It calculates the USD value of both sides.
   - **Crucial Rule:** The solver will **reject** any intent where the `sellValue` is not greater than the `buyValue + margin` (default minimum margin is 0.5%).
   - If profitable, the server creates a database record, pre-signs the BCH transaction, and returns the escrow PDA data to the frontend.

2. **Source Locking (User Action)**
   - The user's frontend takes the server's response and calls the `lockSolFri` instruction on the Solana smart contract, locking their SOL into a PDA bound to the exact hash of the solver's pre-signed BCH transaction.

3. **Polling & Fulfillment**
   - The solver constantly polls its active intents.
   - When it sees the Solana escrow has been funded (status `SOURCE_LOCKED`), it broadcasts the pre-signed BCH transaction to the BCH network.

4. **Proof Generation & Claiming**
   - After the BCH transaction is confirmed, the server generates a Miden STARK proof of the transaction.
   - It submits this proof to the Solana smart contract (`claimSolFri`).
   - The contract verifies the proof and releases the SOL to the solver.

5. **Profit Capture**
   - Immediately after claiming the SOL, the server computes its net profit.
   - It automatically routes the profit amount to a configured cold-storage or operational wallet (`PROFIT_SOLANA_ADDRESS` in `.env`).
   - The intent is marked `COMPLETED`.

## 3. How dApps (Frontends) Integrate

dApps must properly price their intents so solvers will accept them. 

### Setting the Solver Edge
In a frontend swap card, the dApp should calculate the exact market rate and then apply a **Solver Edge** (margin) so the user gets slightly less than market value, allowing the solver to capture the spread.

```typescript
// Example dApp Logic
const SOLVER_EDGE = 0.01; // 1% margin for the solver
const marketRate = sellAmountUsd / buyTokenPriceUsd;
const estimatedBuyAmount = marketRate * (1 - SOLVER_EDGE); 

// Submit to Solver
const response = await fetch('https://solver.example.com/swap/sol-to-bch', {
    method: 'POST',
    body: JSON.stringify({
        sellAmount, 
        buyAmount: estimatedBuyAmount,
        // ... other params
    })
});
```

### Tracking Status
The dApp should poll the intent ID returned by the initial POST request:
`GET /intents/:id`

**Status Lifecycle:**
- `PENDING`: Waiting for the user to lock funds on the source chain.
- `SOURCE_LOCKED`: Funds locked. Solver is broadcasting destination tx.
- `COMPLETED`: Swap fully executed, funds claimed, profit routed.
- `FAILED`: Swap failed or timed out.

## 4. How Block Explorers Integrate

Explorers tracking the Intent Protocol need to monitor specific on-chain events and server APIs.

### Indexing Solana (SOL -> BCH)
1. **Listen for `lockSolFri` instructions:**
   - Discriminator: `[143, 230, 7, 13, 195, 69, 87, 209]`
   - This indicates a user has initiated a cross-chain swap and locked funds.
   - Extract `bchTxSigHash` and `programHash` from the instruction data.

2. **Listen for `claimSolFri` instructions:**
   - Discriminator: `[140, 11, 23, 110, 19, 101, 14, 10]`
   - This indicates the solver successfully provided a ZK proof and claimed the funds.

### Tracking Profitability
Explorers can query the solver's API (`GET /intents/:id`) to display:
- `expectedProfitAmount`: How much margin the solver expected.
- `profitTx`: The on-chain transaction hash where the solver routed its profits after the claim.
- `destFillTx` / `sourceClaimTx`: The txids on both chains proving the atomic swap.

## 5. Configuration & Adjustments
Solvers can adjust their risk and profit models via environment variables (`.env`):
- `PROFIT_MIN_MARGIN`: The minimum percentage spread required to accept an intent (e.g., `0.005` for 0.5%).
- `PROFIT_SOLANA_ADDRESS`: The wallet address where Solana profits are automatically deposited.
- `PROFIT_BCH_ADDRESS`: The wallet address where BCH profits are deposited.
