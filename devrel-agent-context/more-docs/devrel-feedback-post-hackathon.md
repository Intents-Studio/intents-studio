# DevRel Conversations Summary: Post-Hackathon Strategy

## 1. Hackathon Victory & Next Steps
- **Context:** We officially won the hackathon (or placed very high, close to 2nd). 
- **DevRel Feedback:** "You are in a very good place to make this even bigger with more help and resources." The focus now shifts from "MVP" to securing investors, marketing, and scaling the product for mainnet.

## 2. BCH as a Settlement Layer & The Tether Situation
- **Context:** Tether (USDT) dropped support for BCH and other chains because they cannot freeze UTXO-based stablecoins (like CashTokens) the way they do on EVM chains.
- **DevRel Feedback:** This is actually a massive strength. "Tether dropped BCH because they can’t freeze CashTokens... That’s not a weakness, that’s the point."
- **Strategic Implication:** BCH doesn't need Tether. It needs decentralized stables (MUSD, PUSD, AUSD) and a liquid swap market to move them. Intents Swap is perfectly positioned to be that market, making BCH a true L1 Settlement Layer without relying on L2s or custodial bridges. "BTC needs $7.5M, RGB, Lightning... BCH does it natively on L1."

## 3. Stablecoin Diversity & Risk Mitigation (FundTokens)
- **Context:** DevRel discussed the idea of "FundTokens" — a basket of equally weighted stablecoins (MUSD, PUSD, etc.).
- **Strategic Implication:** Having multiple stablecoin protocols (V1, V2, V3) mitigates risk. If one depegs or has an exploit, the others survive. However, for Intents Swap's current stage, DevRel noted this is "overthinking it" — we just need to hook into PUSD/MUSD via oracles for now. The complex "basket" mechanics are for later when we reach Uniswap-level scale.

## 4. Building Our Own DEX vs. Aggregation (The "Uniswap" Evolution)
- **Context:** Currently, our solvers source liquidity from Cauldron (the only major CT AMM).
- **DevRel Feedback:** "Cauldron in this case become only emergency suction for liquidity... you have to become your own competitor." If we rely entirely on Cauldron, it cuts into solver margins.
- **Strategic Implication:** As we grow, we need to evolve. 
    1. **Aggregator:** Our solvers should act like 1inch, pulling liquidity from multiple DEXs to find the best rate.
    2. **Native Pools:** Eventually, we need our own solver-based DEX pools to capture the spread directly, rather than paying Cauldron's AMM fees.

## 5. Security & Rollout Strategy
- **Context:** We discussed releasing the SDK for developers to test.
- **DevRel Feedback:** "Sdk should be last piece of the cake... I suggest completing your frontend no error, Building your solver tight, All contracts audited and good to go... Then after you are confident that you are 100% ready and went for publication sdk published under beta for testing."
- **Strategic Implication:** We will keep the `bch-intents-sdk` in a private/controlled beta for select builders while we focus on hardening the core protocol, aggregator logic, and frontend for a flawless Mainnet launch.
