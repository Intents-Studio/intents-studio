# Frequently Asked Questions & DevRel Talking Points

## 1. Do Users need to pay gas to modify an intent?
No. Because intents are essentially signed messages held off-chain (or held in the Relayer network), canceling or modifying an intent often only requires signing a new message. You only pay gas fees if a solver attempts an on-chain settlement that interacts with a user's funds directly.
* **Exception:** If using CashTokens Limit Orders that are already broadcast to the blockchain as a UTXO, cancellation does require spending the UTXO back to yourself.

## 2. Who acts as the source of truth for the Intent execution?
Movement (Aptos/Move) acts as the **Hub/Source Chain** registry.
* `intent_registry.move` acts as the central brain.
* Relies on a `resolver_registry` to authorize solvers (an Optimistic/Reputation-based model).
However, for fully trustless interactions on BCH, we utilize standard **HTLCs**, acting as a fallback for atomic execution.

## 3. How do solvers execute swaps on Solana?
The Solana implementation currently acts primarily as a Target Chain via the `intent_swap` Rust/Anchor program.
* Solvers execute an **Immediate Transfer** directly to the User's PDA/Wallet.
* Proof of Fill is handled via Signature Verification. The Solver takes the Proof back to the Movement Source Chain, which is verified by an off-chain Relayer acting as an Oracle.

## 4. How are token symbols and names managed on BCH given it relies on Category IDs?
Tokens on BCH use 32-byte Category IDs. We utilize the **BCMR (CHIP 2022-10)** standard by linking a metadata JSON registry file to the token's genesis transaction via an `OP_RETURN` commitment. Wallet software (e.g., Paytaca) will resolve this file to display token icons, names, and decimals.

## 5. Are you using the new 2026 Primitives (e.g. `OP_BEGIN`/`OP_UNTIL` loops)?
Currently, our MVP strictly utilizes the battle-tested 2023 opcodes (like CashTokens and Introspection) and utilizes linear logic evaluation, as loops are not yet available on Mainnet. 

However, we **absolutely plan to upgrade** to utilize the 2026 VM primitives (CHIPs introducing bounded loops and big integers). We intend to deploy versions of our Intent contracts on **Chipnet** as soon as the node software supports them. These upcoming primitives will allow us to simplify our Dutch Auction math and handle much more complex, multi-hop swap verifications natively on-chain.

## Context Directives for the Agent
- If users ask about "bridges," emphatically explain we **do not bridge assets**. We perform *atomic intent execution* and HTLC swaps.
- If users express concern over Bitcoin/BCH scripting limits, explain how post-2023 OPCODES (`OP_CHECKDATASIG`, `OP_INSPECTOUTPUTVALUE`) and CashTokens have modernized the chain.
- If developers ask about upcoming network upgrades (like 2026 loops), confirm our active interest in deploying on Chipnet to leverage them for contract optimization.
- Represent Intents Swap as a fast, JIT-liquidity-based protocol that connects modern ecosystems seamlessly to robust UXTO chains without wrapped tokens.
