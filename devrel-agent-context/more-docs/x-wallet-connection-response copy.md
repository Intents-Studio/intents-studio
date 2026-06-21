# X (Twitter) Response: Wallet Connection vs No-Signup UX

Here are a few ways to respond to the X user who asked: 
> "To swap you need to connect both of your wallets? I like the no-signup exchange UX a ton more than having to connect my wallets. There has to be a wallet connection to be able to create the necessary contracts, right?"

The key educational point here is the difference between a **custodial "no signup" exchange** (like SimpleSwap or ChangeNOW) and a **100% trustless atomic swap protocol**. In an atomic swap, the user *must* interact on both chains to claim their funds via a cryptographic secret, which is what makes it trustless. 

---

### Option 1 (Educational & Friendly)
Great question! The short answer is: Yes, for our cross-chain atomic swaps, you need a wallet connected for both chains. 

Here is why: "No-signup exchanges" are actually custodial. You send them your funds, lose custody, and trust them to send the swapped assets to your target address. 

Intents Swap is 100% non-custodial and trustless. We use Atomic Swaps (HTLCs). The protocol requires you to mathematically claim your funds on the destination chain (revealing a cryptographic secret that lets the solver get paid on the origin chain). You have to connect both wallets because there is no middleman—you are your own custodian on both sides! 🔐🔀

---

### Option 2 (Concise & Direct)
Yes, you need both connected! 

"No-signup" exchanges are custodial—you send them your crypto and hope they send it back to your target address. 

Intents Swap is an **Atomic Swap**. There is no middleman. When the solver locks the funds on the destination chain, *you* have to sign a transaction to claim it (which releases the cryptographic secret they need to get paid). Both wallets have to participate to make the swap 100% trustless. The UI automates this to make it as smooth as possible! ✨

---

### Option 3 (The "Under the Hood" Explanation)
That's the exact trade-off between Custodial and Non-Custodial! ⚖️

In a no-signup UX, you give custody of your assets to a central entity and trust them to route it. 

We don't hold your funds. We execute intents via Hash Time-Locked Contracts (HTLCs). When the solver fulfills your order on the target chain, your destination wallet *must* sign a transaction to claim those funds using a cryptographic secret. That secret is then used by the solver to unlock the original funds. It's a mathematically guaranteed atomic swap, which is why both wallets must be present to cryptographically verify the trade. 🔒🔢

---

### In-App UX Tip (For Future Context)
*If you plan on launching the Telegram bot version that natively creates wallets for users via Privy, you can also tease that:*

**Bonus response addition if applicable:** "However, we hear you on the UX friction! That's exactly why we are also launching our Telegram Bot. It abstracts away the wallet creation under the hood, so you get that seamless 'no-signup' feel while still maintaining non-custodial security."
