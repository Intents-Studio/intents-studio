# Shortened Message to DevRel (Adaptive Blocksize Limit)

*Here is the concise, punchy version ready to send:*

***

Thanks so much for checking in! Really appreciate the support, and I definitely miss the old work too. We've been building around the clock!

We are extremely hyped for the big BCH upgrade next month. To give you a quick update on what we've solved:

**1. BCH Settlement & The Upgrade:** We're squarely positioning BCH as our verifiable settlement layer. The upcoming TxV5 (Read-Only Inputs) and ABLA upgrade is a game-changer—it'll let us verify massive ZK-STARK cross-chain executions directly on BCH with zero bloat or gas limits.
**2. Stealth:** We fully implemented BIP352 Stealth infrastructure (with strict scan/spend branch isolation) and the 1 ECDH-per-TX optimization logic.
**3. USDT Inventory Manager:** We built an autonomous solver manager using the Tether WDK. It actively monitors our solver's balances and automatically bridges USDT to rebalance liquidity between Solana and the EVMs. 
**4. Expanded Routing:** With that manager live, we now natively route atomics across BCH, Ethereum, BSC, Base, Solana, Movement/Aptos, Monero, and soon Bitcoin!
**5. WizardConnect:** Along with our Tether WDK wallet integration, we implemented the exact WizardConnect connector you mentioned! We migrated it to the new `DappConnectionManager` API so it perfectly handles decoupled connection and signing.
**6. NPM Publication:** The complete `@bch-intents/sdk` is now officially live on NPM! DevRel partners can `npm install` it today.

I'm totally confident BCH Intents is going to be rocking. Would love any tips or feedback you have as we gear up for the rollout!

***
