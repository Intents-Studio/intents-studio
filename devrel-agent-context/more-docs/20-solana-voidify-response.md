# Responding to DevRel on Solana Swaps, Voidify, and Advanced Curves

*Here is the complete, updated message you can copy/paste and send back to "Adaptive Blocksize Limit":*

***

Regarding Solana swaps: **Standard transparent Solana swaps (using HTLCs) are actually already supported** and documented in the SDK right now! We have the reference Rust contract deployed on Solana Devnet already.

However, regarding what Thomas mentioned about **"shielded txs in and out of Solana via Voidify"**: Yes, that specific feature (privacy/zero-knowledge cross-chain swaps) is going to take more time. We are waiting for the **upcoming Bitcoin Cash Network Upgrade (Targeted Virtual Machine Limits & BigInts)**. 

To execute a shielded swap, the BCH smart contract needs to do complex Zero-Knowledge Proof (ZKP) math to ensure the funds on the Solana/Voidify side were handled correctly without revealing the identities. Right now, doing complex ZK math on BCH exceeds the opcode limits. Once the upgrade activates, the SDK will be upgraded to support ZK-covenants natively, enabling those private Voidify bridges.

Furthermore, this upgrade is critical because it unlocks **Advanced Elliptic Curves**. Currently, Bitcoin Cash only natively understands the `Secp256k1` curve. Solana uses the `Ed25519` curve. Once the upgrade lifts the VM limits, our BCH smart contracts will be able to natively verify `Ed25519` cryptographic signatures directly on-chain. This means a user could sign a transaction with their Phantom wallet on Solana, and the Bitcoin Cash blockchain would natively verify that signature, eliminating the need for basic hash-locks.

As for the governance part and file structure restructuring: Understood. I've already pushed a massive cleanup to the SDK today (stripping out the legacy centralized relayer and organizing the Nostr/CashToken modules), so the structure is getting much cleaner. We can hold off on the DAO/Governance modules until the core protocol is fully decentralized via Nostr.

***
