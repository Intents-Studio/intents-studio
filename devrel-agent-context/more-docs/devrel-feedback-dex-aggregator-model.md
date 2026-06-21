# DevRel Feedback: The DEX Aggregator Model (Native Liquidity + Aggregation)

**Date:** March 6, 2026  
**Participants:** Adaptive Blocksize Limit (DevRel), Antony Dev (BCH Intents)  
**Topic:** Scaling BCH Intents beyond CauldronSwap dependency — adopting the 1inch / CoW Protocol aggregator model with native liquidity pools.

---

## The Problem: CauldronSwap Dependency at Scale

**What DevRel said:** *"What happens when you have a wide system like ETH with millions of tokens? Cauldron can handle it but can you? If you have Cauldron as a dependency this is cutting your pool profit margin significantly."*

**Why this matters:**  
Today, BCH Intents solvers source liquidity exclusively from CauldronSwap's AMM pools. This works for the current token landscape, but as CashTokens grows (potentially thousands of tokens), this creates two critical problems:

1. **Profit Margin Compression:** Every fill through Cauldron costs the solver Cauldron's 0.3% AMM fee, eating directly into the Dutch Auction spread profit. At scale with competitive solver markets, this becomes unsustainable.
2. **Single Point of Liquidity:** If all solver execution routes through one DEX, BCH Intents is effectively just a UX wrapper around Cauldron — not a sovereign protocol with independent liquidity depth.

---

## The Solution: Become Your Own Competitor

**What DevRel said:** *"You need a pool where tokens are created and deposited in the solver. Cauldron becomes only emergency suction for liquidity — you have to become your own competitor."*

### The Architecture: Three-Tier Liquidity

```
┌──────────────────────────────────────────────────┐
│              BCH INTENTS AGGREGATOR               │
│         (Takes best rate from all sources)         │
├──────────┬──────────────────┬─────────────────────┤
│  Tier 1  │      Tier 2      │       Tier 3        │
│  Native  │   External DEXs  │    Cross-Chain      │
│  Pools   │   (Cauldron etc)  │    (Future)        │
│          │                  │                     │
│ • Zero   │ • 0.3% AMM fee   │ • Bridge/relay     │
│   routing│   + routing cost  │   overhead         │
│   premium│ • "Emergency      │ • zk-STARK proof   │
│ • Direct │   suction"        │   cost             │
│   solver │ • Higher premium  │                     │
│   margin │   charged by      │                     │
│          │   solver          │                     │
└──────────┴──────────────────┴─────────────────────┘
```

### Tier 1: Native BCH Intents Pools (NEW)
- **What:** Token creators deploy liquidity directly into BCH Intents' own pool contracts.
- **Why:** Solvers filling from native pools have **zero routing premium** — maximum profit margin.
- **Revenue:** The protocol or solver captures the full spread without paying Cauldron's AMM fee.

### Tier 2: External DEX Aggregation (CauldronSwap etc.)
- **What:** When native pools don't have sufficient liquidity, the solver "sucks" liquidity from Cauldron or any other BCH DEX.
- **Why:** Acts as a safety net — ensures fills even for exotic pairs or deep trades.
- **Premium:** The solver operator or frontend charges a premium for routing through external DEXs to offset fees. **This premium is NOT in the covenant/contract** — it's handled entirely at the solver/frontend layer.

### Tier 3: Cross-Chain Sources (Future)
- **What:** Cross-chain liquidity via zk-STARK verified bridges (TxV5 roadmap).
- **Why:** Enables BCH as the global settlement layer for all chain-to-chain swaps.

---

## The 1inch / CoW Protocol Precedent

**What DevRel said:** *"The aggregator takes the best rate from all competing DEXs. I think this is the 1inch model."*  
**Antony:** *"Yes, and we are adopting the same model."*

### How the Model Maps to BCH Intents:

| Component | 1inch (EVM) | CoW Protocol (EVM) | BCH Intents (BCH) |
|---|---|---|---|
| **Native Liquidity** | Fusion pools | CoW AMM | BCH Intents Pools (NEW) |
| **Aggregation** | Routes across Uniswap, Sushi, Curve | Solver competition + AMM fallback | Routes across native pools + Cauldron + future DEXs |
| **Order Type** | Limit orders + Fusion | Batch auctions | Dutch Auction intents |
| **Solver Model** | Resolvers fill Fusion orders | Solvers compete in batch | Solvers compete on Dutch Auction spread |
| **Fee Model** | Gas optimization surplus | Surplus above limit price | Spread profit + optional frontend fee |

### Key Insight from DevRel:
> *"The premium needs to be handled by the solver operator or frontend, not to add complexity to the covenant or contract."*

**This is architecturally critical.** The on-chain covenant must remain simple and neutral. All business logic (routing preferences, premium calculations, DEX selection) lives in the solver's off-chain execution engine. This preserves:
- **Contract simplicity** → easier auditing, fewer attack surfaces
- **Protocol neutrality** → no embedded fee structures to manipulate
- **Solver competition** → solvers differentiate on execution quality, not covenant privileges

---

## Strategic Implications

### For Token Creators
When a new CashToken launches, they now have a choice:
1. **Deploy on Cauldron** → Standard AMM pool, accessible to all
2. **Deploy on BCH Intents Pools** → Direct access to the intent solver network, potentially better rates due to Dutch Auction price discovery
3. **Deploy on both** → Maximum liquidity, solvers aggregate from all sources

### For Solvers
The solver's execution engine evolves from *"find this token on Cauldron"* to a full **routing algorithm**:
1. Check native BCH Intents pools first (zero premium, max profit)
2. Check Cauldron (0.3% fee, charge user a premium)
3. Check other DEXs as they emerge
4. Pick the route with the best net return

### For the Protocol
- **Revenue diversification:** Not dependent on a single DEX's health
- **Competitive moat deepens:** Native pools + aggregation is harder to fork than aggregation alone
- **Ecosystem growth:** Token launchers are incentivized to deploy on BCH Intents pools for direct solver access

---

## Implementation Phases

### Phase 1: Current (Solver + Cauldron Only) ✅
- Solvers source exclusively from CauldronSwap
- Single liquidity source, simple but limited margin

### Phase 2: Native Pools (Next Priority)
- Deploy BCH Intents' own AMM or order-book pool contracts
- Solvers prefer native pools for zero-premium fills
- Cauldron becomes the fallback / "emergency suction"

### Phase 3: Full Aggregation Engine
- Solver routing algorithm compares rates across all BCH DEXs
- Premium calculation layer in solver/frontend (NOT in covenant)
- API for frontends to configure routing preferences

### Phase 4: Cross-Chain Aggregation (TxV5 Era)
- zk-STARK verified cross-chain liquidity sources
- BCH as settlement layer for multi-chain aggregation

---

## 🚀 Suggested Reply to DevRel

> "You're absolutely right. We're adopting the full 1inch/CoW model — native pools for maximum solver margin, Cauldron as emergency liquidity suction, and an aggregator that finds the best rate across all sources.
>
> The key architectural principle you nailed: the covenant stays dead simple. All routing logic, premium calculation, and DEX selection lives in the solver engine and frontend — never in the contract. This keeps us auditable, neutral, and modular.
>
> CoW did exactly this progression: started as a pure solver protocol, then launched CoW AMM for native liquidity. We're following the same playbook on BCH. Token creators deploy on our pools for direct solver access, and our aggregator guarantees the best rate from anywhere. 🔥🤝"
