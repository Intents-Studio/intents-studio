# Research Report: BCH<>XMR Atomic Swap Integration

## 1. Executive Summary
Integrating Monero (XMR) directly into the **BCH Intents Solver Network** allows for the first truly private, trustless, and user-friendly cross-chain bridge between Bitcoin Cash and the leading privacy coin. By leveraging battle-tested libraries like **AxeSwap** (`mainnet-pat`), we can solve the "Discovery & UX" problems that have kept atomic swaps from mainstream adoption.

## 2. Technical Mechanism: Adaptor Signatures (PTLCs)
Monero lacks the scripting capabilities (hash locks and timelocks) required for traditional HTLCs. Therefore, the swap uses **Adaptor Signatures** (also known as Scriptless Scripts).

### The Flow:
1. **BCH Side (The Hub):** A CashScript covenant is deployed that holds the BCH. It uses introspection (`OP_CHECKDATASIG` and `OP_CHECKDATASIGVERIFY`) to enforce that the BCH can only be released if a specific cryptographic signature is revealed on the Monero side.
2. **XMR Side (The Spoke):** Instead of an on-chain script, the parties exchange "Adaptor Signatures." An adaptor signature is a signature that is "locked" by a secret. When the party claiming the BCH reveals their signature to move the BCH, they accidentally reveal the secret that allows the other party to claim the XMR.
3. **Malleability & TxV5:** While previous implementations struggled with malleability, the 2022 BCH upgrades (introspection) and future **TxV5** (read-only inputs) make this significantly more efficient and secure on Bitcoin Cash compared to legacy Bitcoin.

## 3. Reference Implementation: AxeSwap & BasicSwap
- **BasicSwap:** A decentralized DEX that uses its own messaging protocol (SMSG). It is powerful but has a high barrier to entry (requires running a full node/messaging client).
- **AxeSwap (`mainnet-pat`):** A web-based implementation that brings the atomic swap logic to the browser. It solves the "installation" problem but still suffers from a **Discovery Problem** (you need to find someone to swap with).

## 4. The Solver Opportunity
Our protocol's primary advantage is the **Shared Solver Network**. 

| Problem in Existing Swaps | BCH Intents Solver Solution |
| :--- | :--- |
| **Discovery** | Users post an Intent. Our Solvers (who always have XMR inventory) instantly 'bite' the order. |
| **Complexity** | User has to manage secrets. | Our SDK/Relayer handles the cryptographic secret exchange in the background. |
| **Liquidity** | Low volume on p2p boards. | Our Solvers use their professional cross-chain inventory to provide JIT liquidity. |

## 5. Strategic Path Forward
1. **Port `bch-xmr-swap` Library:** Port Pat's TypeScript implementation of the BCH covenant and adaptor signature logic into our `@bch-intents/sdk`.
2. **Solver Upgrade:** Update the `cashtoken-relayer` to support XMR wallets and handle the adaptor signature exchange flow.
3. **Frontend Integration:** Add XMR to the `BCH Intents Swap` UI. To the user, it looks like any other cross-chain swap, while the backend executes a trustless atomic swap.

## 6. References
- [mainnet-pat/axeswap](https://github.com/mainnet-pat/axeswap)
- [h4sh3d/monero-atomic-swap](https://github.com/h4sh3d/monero-atomic-swap)
- [BCH Research: Monero-BCH Atomic Swaps](https://bitcoincashresearch.org/)
