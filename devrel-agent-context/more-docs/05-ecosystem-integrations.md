# Ecosystem Integrations & Collaborations

This document tracks known projects, tokens, and DEXs in the cryptocurrency ecosystems that Intents Swap interacts with, starting with the Bitcoin Cash (BCH) ecosystem.

## Bitcoin Cash (BCH) Ecosystem

### 1. Stablecoins (CashTokens)
Intents Swap aims to bridge liquidity from EVM chains directly to BCH stablecoins.
* **MUSD (Moria)**: Moria provides MUSD. They have an internal Chipnet deployment that can be made public to facilitate Intents Swap testing.
* **PUSD (ParityUSD)**: Another primary stablecoin target on the BCH network.
* **Technical Note on Testing ("Any Token ID")**: You will often hear DevRel/Teams say *"If one minted token works, basically any other CashToken should work"* or *"You don't need a special Token ID to test."* 
    * **What this means:** Unlike EVM chains where every ERC-20 token is a unique smart contract with its own custom code, the **CashTokens** standard on BCH is a native, protocol-level primitive. 
    * The blockchain itself handles token logic (balances, transfers). A "token" is simply a 32-byte Category ID attached to a UTXO.
    * Therefore, if our Intent Escrows and Relayers can successfully swap and lock *any* arbitrary test token we mint ourselves, it is mathematically guaranteed to work identically for MUSD or PUSD on mainnet, just by swapping the 32-byte Category ID string in the contract parameters. There is no custom ERC-20 contract logic to audit or accommodate per token.
    * **Example**: You can deploy two brand new generic CashTokens on Chipnet right now, name one "Mock MUSD" and the other "Mock PUSD", and immediately begin testing Intents Swap crossing BCH to Solana holding these tokens. From the protocol's perspective, this is a 1:1 simulation of the real mainnet stabecoins.

### 2. Decentralized Exchanges (DEXs)
Decentralized exchanges on the BCH network can be used by Solvers to source liquidity for filling Intents Swap orders.
* **Cauldron DEX**: 
    * **Website**: [cauldron.quest](https://www.cauldron.quest)
    * **Status**: Public DEX; contract is open-source.
    * **Testnet/Chipnet**: Supporting Chipnet, enabling our Solvers and Relayers to test integrating Cauldron DEX liquidity before Mainnet deployment.
    * **GUI Fork**: Open source desktop/GUI fork available at [github.com/hosseinzoda/bchcockpit](https://github.com/hosseinzoda/bchcockpit).

## Marketing & Positioning
* **"BCH Intent"**: Recognizing the similarities in UX to *Near Intent* can be a powerful marketing angle. The core value prop is identical: "You sign your intent, and the swap happens seamlessly."
* **Speed to Market**: The simplicity of utilizing CashTokens under the Intent model means integrating them could happen even faster than traditional heavy integrations like THORChain (THORSwap), positioning Intents Swap as the premier EVM-to-BCH bridge layer.
* **The SmartBCH Context**: The Bitcoin Cash community experienced significant trauma from the collapse of SmartBCH (a federated, centralized EVM sidechain that lost user funds). 
    * **Actionable Advice**: Marketing for the MVP must aggressively emphasize **decentralization** and **trustlessness**. Comparisons should be drawn to battle-tested, trustless protocols like *THORChain*. Never use the word "Bridge" without qualifying that funds are secured mathematically (HTLCs) rather than held by trusted custodians or multisigs.
* **The Reality of 2026 Primitives**: Internally, we recognize that while 2023 primitives (CashTokens, Covenants, Introspection) are sufficient for a viable MVP, launching a full-scale, deeply competitive protocol practically demands the **2026 Primitives** (`P2S`, `OP_Invoke`, Functions, and Loops). These are absolutely required to save on byte costs and achieve the transaction efficiency necessary for a production-ready product.
