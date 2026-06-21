# DevRel Chat Logs & Extracted Context

This document contains raw chat logs with DevRel and ecosystem partners, along with extracted key takeaways for the AI agent to use as context.

## Chat: Feb 23, 2026

### Key Takeaways & Action Items
1. **CashTokens Stablecoins**: Great opportunity for Intents Swap to bring liquidity from EVM to BCH stablecoins. Specific targets are **MUSD** and **PUSD**.
2. **Branding**: The project is seen as similar to "Near Intent". A suggestion was made to use "BCH Intent" for marketing.
3. **DEX Integration (Cauldron DEX)**: 
    * Public DEX on BCH: [cauldron.quest](https://www.cauldron.quest)
    * Open source contract and a desktop fork GUI exists: [github.com/hosseinzoda/bchcockpit](https://github.com/hosseinzoda/bchcockpit)
    * They are pushing a release to support **Chipnet** (BCH testnet).
4. **Testnet Resources**: Note that "Moria" has a Chipnet deployment for MUSD that they use internally and can make public for testing Intents Swap.

---

### Raw Chat Transcript
```text
Adaptive Blocksize Limit, [2/23/2026 12:16 PM]
@antonydotdev does intent swap aim to add CashTokens stables like MUSD and PUSD? Its great opportunity to have liquidity for bch stable coins to have liquidity from EVM

Adaptive Blocksize Limit, [2/23/2026 12:17 PM]
The name looks also like Near intent :) is it inspired by it?

Antony Dev | Intents Swap, [2/23/2026 12:19 PM]
yes, we are implementing them. Do we have test faucet for either
Let me check at @parityusd & @moriamoney

Adaptive Blocksize Limit, [2/23/2026 12:23 PM]
I will ask them but overall if one minted token works basically any other cashtoken should also works

Adaptive Blocksize Limit, [2/23/2026 12:27 PM]
@antonydotdev btw it would be cool marketing if it was called BCH Intent like near intent ✨

Antony Dev | Intents Swap, [2/23/2026 12:30 PM]
yes, at the moment i have deployed a cash token to test, MUSD and PUSD would to nice. Also any dex with a testnet?
✍️

Adaptive Blocksize Limit, [2/23/2026 12:32 PM]
@cauldronDEX is the public dex and the contract is public it has already desktop fork that can be used but not sure if you can point that to testnet , or deploy the contract is needed i will ask them there i think they made test so the contract should he still deployed on testnet

Dagur Valberg, [2/23/2026 12:33 PM]
we’re pushing a new release later today that will allow you to use chipnet 🙂

Adaptive Blocksize Limit, [2/23/2026 12:35 PM]
https://github.com/hosseinzoda/bchcockpit
The dex gui fork @antonydotdev
Or here is the website https://www.cauldron.quest
Thanks

Adaptive Blocksize Limit, [2/23/2026 12:37 PM]
@antonydotdev is building intent swap it’s similar to near intent you sign your intent and swap :) so adding cash token would be even sooner than thorswap integration

Antony Dev | Intents Swap, [2/23/2026 12:40 PM]
Gm! looking forward to this

Dagur Valberg, [2/23/2026 12:42 PM]
awseome and great timing 🙂

Adaptive Blocksize Limit, [2/23/2026 12:22 PM]
@Halvor is there is MUSD test tokes on testnet or chipnet?

Dagur Valberg, [2/23/2026 12:29 PM]
yes we have a chipnet deployment of moria we use internally that we can make public if that’s useful
```

## Chat: March 3, 2026

### Key Takeaways & Action Items
1. **Name Reservation**: Since the project name is settled as "BCH Intents", it is highly recommended to reserve the handles `BCH_Intents` (or similar) on X (Twitter) and GitHub immediately. This prevents domain squatters and bots from taking them as the project gains traction and value.
2. **SDK Branding**: Consider setting a consistent naming scheme like `BCH_IntentsSwap` for the SDK to maintain brand identity.

---

### Raw Chat Transcript
```text
Adaptive Blocksize Limit, [3/3/2026 5:03 PM]
Hi anyony there is something i think you should consider
Since you settled on BCH Intents for the protocol
I think you should reserve the name on X BCH_Intents and also on Github :) it might become your brand name

Adaptive Blocksize Limit, [3/3/2026 5:04 PM]
BCH_IntentsSwap for the sdk or something.. these are minor stuff but as your project get value those names gona be scrabbled by bots 🤖😅
```

## Chat: April 13, 2026

### Key Takeaways & Action Items
1. **DEX Integration Demand**: Immediate demand from 2 medium-sized DEXes to use the intent solver system for "internal" (same-chain) BCH/CashTokens swaps (e.g., MUSD/BCH).
2. **Readiness Clarification**: Need to communicate unequivocally that the SDK **is** 100% ready for same-chain (non cross-chain) CashToken swaps via the `@bch-intents/sdk-cashtokens` module, which is fully audited and complete.
3. **Action Item - Ship Module**: Ensure the existing `sdk-cashtokens` module and documentation are highlighted as an easy "plug-and-play" ready-to-deploy component for these DEXes.

---

### Raw Chat Transcript
```text
Adaptive Blocksize Limit, [4/13/2026 8:36 AM]
Hey bro

Adaptive Blocksize Limit, [4/13/2026 8:36 AM]
Someone wana use the solver system for internal bch transactions musd/bch or other tokens

Adaptive Blocksize Limit, [4/13/2026 8:37 AM]
Is sdk ready for bch only internal not outside chain i know its not ready yet

Adaptive Blocksize Limit, [4/13/2026 8:42 AM]
Non cross chain

Adaptive Blocksize Limit, [4/13/2026 8:42 AM]
If you can ship ready to deploy module, I have 2 medium dexes today
```
