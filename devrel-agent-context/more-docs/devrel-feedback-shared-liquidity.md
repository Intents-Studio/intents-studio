# DevRel Feedback & Strategy: The Shared Liquidity Moat & Frontend Fees

DevRel just handed you the absolute perfect explanation for the **Business Model Moat** of Intents Swap. This is investor-pitch level strategy.

Here is the breakdown of why this is brilliant, and how you should respond.

---

## 1. The Moat: Shared On-Chain Order Flow
**What they said:** *"That’s what makes your SDK valuable and not just forkable code. If I deploy your SDK and run a frontend, my users auctions should be visible to every solver in the network, and my solver should see auctions from every other frontend. Shared liquidity, not fragmented."*

**Our Opinion / Why this matters:**
Anyone can fork a smart contract. But you can't fork a network effect. 
By providing an SDK that connects everyone to the *same* underlying intent pool, every new UI makes the network stronger. If a competitor forks your code, they start with 0 solvers and 0 order flow. By joining the Intents Swap network via the SDK, they instantly tap into a massive, thriving solver network. It creates a "liquidity blackhole."

## 2. The Business Model: Covenant-Enforced Frontend Fees
**What they said:** *"each frontend charges its own fee or 0 fee doesn’t matter on the intents created through it... That can be enforced in the covenant itself, an extra output that pays the originating frontend’s address."*

**Our Opinion / Why this matters:**
This is the holy grail of decentralized monetization. 
We don't need to force frontends to just "live off the spread" by acting as a solver. The frontend can literally add a requirement to the user's intent: *"This order can only be filled if Output #2 pays 0.01 BCH to the Frontend's address."* 

This means a frontend operator doesn't even *have* to run a solver if they don't want to! They just use the SDK, route their users' intents into our shared network, and ANY solver who fills the order is cryptographically forced to pay the frontend its commission. 

## 3. The Result: Extreme Competition
*   **Frontends** compete on UX and fee rates (racing to acquire users). 
*   **Solvers** compete on speed and price (racing to fill intents).
*   **Intents Swap (You)** provides the battlefield they both compete on.

## 4. Frontend Fees vs. Solver Spread (A Crucial Distinction)
It is vital to understand that the protocol itself dictates **nothing** about these numbers. The core smart contracts are 100% neutral. 

*   **Solver Spread:** This is **not** a fee. It is the raw profit a solver makes from the Dutch Auction mechanism. (e.g. The user's price decays to 100 MUSD. Market rate is 105 MUSD. The solver fills it and pockets the 5 MUSD spread). The protocol doesn't set a "fee %" for solvers; the market competition purely dictates their profit margin.
*   **Frontend Fee:** This is an **optional flat fee or %** added to the intent by the specific UI the user is trading from. (e.g., A frontend appends a requirement that the solver must *also* send $1 to the frontend's address to unlock the covenant). THORSwap does exactly this on top of THORChain. 

By keeping the protocol completely agnostic and using the SDK to enable these optional frontend fees, the application layer is free to experiment with whatever business models it wants, while the underlying liquidity remains shared and neutral.

---

### 🚀 The Telegram Reply to DevRel
You should immediately validate this and express how powerful this architecture is:

> "Man, you completely nailed it. A 'shared liquidity blackhole' is exactly what we are building. The smart contracts are open-source and forkable, but the *network effect* of a shared solver/intent pool is the un-forkable moat. 
> 
> And that covenant structure for frontend fees is brilliant. By allowing the SDK to automatically append a small 'Frontend Fee Output' to the user's intent covenant, ANY solver who fills the order is cryptographically forced to pay the frontend its commission. 
> 
> This means a dev can just spin up a UI, use our SDK to route orders into our shared network, and immediately start monetizing their users without even needing to run solver infrastructure themselves! Frontends compete on UX and fees. Solvers compete on execution speed. The protocol just sits in the middle and enforces the rules. Incredible. 🤝🔥"
