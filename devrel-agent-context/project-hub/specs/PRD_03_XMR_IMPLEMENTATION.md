# Technical Spec: XMR-BCH Atomic Swap Implementation

Implementing XMR support involves bridging two different cryptographic worlds: **secp256k1** (BCH) and **ed25519** (Monero), without a smart contract on the Monero side.

## 1. The Components

### A. `@bch-intents/sdk-xmr` (New Package)
This package handles the "Math Handshake" between the User and the Solver.
- **Adaptor Logic:** Generates partial signatures for both BCH and XMR.
- **Key Exchange:** Facilitates the exchange of "Public Nonces" and "Adaptor Points" between the client and the solver.
- **Secret Management:** Securely generates and stores the swap secret until the moment of revelation.

### B. `XmrHtlcCovenant.cash` (New Covenant)
A specialized version of our cross-chain HTLC.
- **Secret Revelation:** It must be structured such that when the User spends the BCH (claiming it), the signature they provide reveals the `secret` required for the Solver to claim the XMR.
- **Time-locks:** Standard 24h/48h refund logic for failed swaps.

### C. `XmrSolverService` (Relayer Update)
The solver needs a new service to manage Monero state.
- **Monero RPC:** Interacts with a `monero-wallet-rpc` instance to monitor incoming adaptor transfers.
- **Signature Handshake:** A specialized API endpoint (`/xmr/handshake`) where the User and Solver exchange the pieces of the puzzle needed to build the adaptor signatures.

---

## 2. The Swap Workflow (The "6-Step Dance")

1. **The Intent:** User tells the SDK: *"I want to sell 1 BCH for 20 XMR."*
2. **The Handshake:** 
   * User and Solver exchange public keys and random nonces.
   * Both parties mathematically "link" their signatures so they only work together.
3. **BCH Locking:** User locks 1 BCH into the `XmrHtlcCovenant` on Bitcoin Cash.
4. **XMR Locking:** Solver sends 20 XMR to a one-time address on Monero. This address is special: it can only be spent if the Solver has the secret that is currently hidden inside the User's BCH signature.
5. **The Reveal (Execution):** 
   * User sees the XMR is locked. 
   * User spends the BCH covenant to claim their outcome (or the Solver spends it to fulfill).
   * **The Magic:** By spending the BCH, the User reveals the `secret` on the public BCH blockchain.
6. **The Claim:** Solver sees the secret on the BCH chain, uses it to "unlock" the XMR, and claims the funds on the Monero side.

---

## 3. Implementation Checklist

- [ ] **Research/Port:** Port the `adaptor-sig` logic from `mainnet-pat/axeswap` into a clean TypeScript library.
- [ ] **Contract:** Write and compile `XmrHtlcCovenant.cash`.
- [ ] **Infrastructure:** Spin up a Monero Testnet (Stagenet) node and RPC for the solver.
- [ ] **SDK:** Build the `XmrSwapManager` to handle the multi-step handshake UI.
- [ ] **Solver:** Add `XmrExecutor` to the `cashtoken-relayer` to handle the Monero-side locking and claiming.

## 4. Why this is "Clean"
The user doesn't see any of this "6-step dance." The SDK handles the nonces and signatures in the background. To the user, it looks like:
1. Input amount.
2. Sign one transaction.
3. Wait 10 minutes.
4. XMR arrives.
