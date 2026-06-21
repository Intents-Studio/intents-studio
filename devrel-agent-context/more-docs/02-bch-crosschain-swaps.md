# Architecture Focus: BCH ↔ Other Chains Swaps

Bitcoin Cash (BCH) uses a **Stateless UTXO model**, unlike Ethereum (Account-based EVM) or Solana (Account-based Rust). On BCH, a UTXO "forgets" state once spent. Furthermore, Bitcoin Script is stack-based and intentionally non-Turing complete.

## How We Overcame VM-level Challenges on BCH

To implement our Cross-Chain Relayer and trading concepts on BCH:

### 1. The State Problem (Dutch Auctions)
To implement a persistent **Dutch Auction**, we must track state continuously (price vs. time). 
* **Solution**: **Recursive Covenants**. A smart contract enforces that a UTXO can only be spent if it recreates the *exact same contract* but with updated time and price parameters. State is passed seamlessly from one UTXO to the next transaction.

### 2. The Output Problem (Verifying Settlements)
Historically, Bitcoin Scripts couldn't "see" where the money from a transaction was going.
* **Solution**: **Native Introspection Opcodes** (e.g., `OP_CHECKDATASIG` and `OP_INSPECTOUTPUTVALUE`). The contract looks at its spending transaction and enforces rules: *"This transaction is only valid if Output #0 pays the User exactly X amount based on elapsed time."*

### 3. Advanced BCH Tech (Post-2023)
* **CashTokens (May 2023 Upgrade):** BCH now natively supports Fungible (FT) and Non-Fungible Tokens (NFTs) validated by miners. NFTs provide 40-byte data commitments on UTXOs, enabling stateful contracts.
* **BCMR (Bitcoin Cash Metadata Registries):** Links token attributes (names, decimals) to a JSON file via IPFS or HTTPS, anchored on-chain with an `OP_RETURN` commitment during the genesis transaction.
* **Stance on 2026 Primitives (e.g. `OP_BEGIN`/`OP_UNTIL` Loops):**
    * Currently, CashScript *does not* support loops, enforcing strict linear logic evaluation in our MVP.
    * **Yes**, we absolutely plan to upgrade to the 2026 VM primitives (CHIPs introducing bounded loops and big integers) on **Chipnet** as soon as the node software supports them for testing.
    * These upcoming primitives will allow us to simplify our Dutch Auction math and handle more complex multi-hop swap verifications on-chain in the future. For now, our contract architecture proves that the core cross-chain Intent functionality is entirely viable using only the robust, battle-tested 2023 opcodes.

## BCH Integration Strategy

### Scenario A: BCH as Source (User sells BCH)
1. **User Action**: Locks BCH in a **CashScript Contract (HTLC)** using a Secret `S` and Hash `H`.
2. **Solver Action**: The Solver pays the User on the Target Chain (e.g., Solana, Movement) utilizing the same Hash `H`.
3. **Claiming**: The User reveals the Secret `S` to claim on the Target Chain.
4. **Settlement**: The Solver observes Secret `S` on the Target Chain and uses it to claim the BCH locked on the Source chain.

### Scenario B: BCH as Target (User buys BCH)
1. **User Action**: Signs an Intent on the Source Chain (e.g., Movement).
2. **Solver Action**: The Solver creates a BCH HTLC (P2SH) paying the User.
3. **Claiming**: User claims with their Secret `S`.
4. **Settlement**: Solver matches Secret `S` on the Source Chain to claim their end.

## Components Working Together
1. **CashScript Contracts**: `IntentEscrow.cash` (`claim(secret, pubkey, signature)`, `refund(pubkey, signature)`). Use `tx.time` (Locktime) for time-based logic.
2. **Frontend Applications**: Built using `mainnet-js` for robust UTXO and CashToken management to generate/sign contracts.
3. **The Relayer Entity (`BCHSolanaRelayerCore`)**: Runs a background service that actively monitors `EscrowCreated` events (funding P2SH) and `EscrowClaimed` events (Secret revelations) via Fastify APIs or blockchain polling.
