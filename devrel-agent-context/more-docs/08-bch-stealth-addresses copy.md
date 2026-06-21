# BCH Stealth Addresses (BIP352) & Implementation

This document serves as a technical overview and devrel guide for Bitcoin Cash (BCH) Stealth Addresses, based on recent implementations and discussions (e.g., Adaptive Blocksize Limit, `stealth.js` updates). It summarizes the protocol's mechanics, cryptography, wallet derivation paths, and how it separates from other privacy layers like CoinJoin.

## 1. Overview & Architecture
Stealth addresses allow users to publish a single, static address while receiving funds on unique, unlinkable one-time addresses on-chain. This provides robust base-layer privacy. 

Crucially, **stealth functionality is completely independent of the CoinJoin layer**. While CoinJoin adds privacy on top by mixing inputs/outputs to break the on-chain transaction graph, stealth works entirely standalone for basic, unlinkable receiving. Any BCH wallet (e.g., `bch_intent`) can implement basic stealth scanning without needing to participate in CoinJoin.

To support stealth addresses standalone, an integrating wallet only needs:
1. **BIP352 key derivation** handling (isolated `scan` and `spend` branches).
2. **A pubkey indexer** to scan against (such wallets can use the public indexer or run their own).
3. **The ECDH + tweak derivation** mechanisms to detect and spend stealth outputs.

## 2. Derivation Paths & Wallet Hierarchy

BCH wallets typically derive keys from a single master seed. To maintain strict isolation and security, stealth keys (BIP352) and Reusable Payment Addresses (RPA - BIP47) utilize distinct, hardened branches.

```text
master seed
├── m/44'/145'/0'     ← regular wallet (BIP44)
│    ├── /0  receive  (non-hardened)
│    └── /1  change   (non-hardened)
│
├── m/47'/145'/0'     ← RPA (BCH Reusable Payment Addresses - BIP47)
│    ├── /0' spend branch (hardened gate)  <- isolated from scan
│    │    └── /0      key (non-hardened) (m/47'/145'/0'/0'/0)
│    └── /1' scan branch  (hardened gate)  <- isolated from spend
│         └── /0      key (non-hardened) (m/47'/145'/0'/1'/0)
│
└── m/352'/145'/0'    ← BCH Stealth (BIP352 structure)
     ├── /0' spend branch (hardened gate)  <- isolated from scan
     │    └── /0      key (non-hardened) (m/352'/145'/0'/0'/0)
     └── /1' scan branch  (hardened gate)  <- isolated from spend
          └── /0      key (non-hardened) (m/352'/145'/0'/1'/0)
```
**Key Concept**: Hardened gates isolate the *scan* branch from the *spend* branch. This allows a user to safely export their scan key to a mobile device, a view-only client, or an indexing service to detect incoming payments, without risking the spend key.

## 3. Cryptography & Transaction Processing

The stealth protocol relies on Elliptic-Curve Diffie-Hellman (ECDH) key exchange to derive a shared secret between the sender and receiver without exposing it to blockchain observers.

### Sending Process (Off-chain Derivation)
Sending to a stealth address is the "easy" side. Any Dapp or wallet gets the receiver's stealth extended public keys (xpubs)—for example, via a WizardConnect handshake—derives a unique one-time address locally, and broadcasts the transaction. No blockchain scanning is needed by the sender.

* **Formula:**
  `a_sum` = Σ input_privkeys mod N
  `input_hash` = SHA256(smallest_outpoint || a_sum)
  `shared` = (a_sum × input_hash) × B_scan
  `outputAddr` = P2PKH(B_spend + SHA256(sharedX || k)·G)

### Receiving Process (On-chain Scanning)
Receiving stealth payments is the strictly "heavy" side. A wallet must scan the blockchain utilizing its `scan private key` to detect incoming payments. This is done by performing an ECDH operation against every transaction's input public keys.

* **Formula:**
  `shared` = (b_scan × input_hash) × A_sum

Because both the sender and receiver converge on the same `shared` value, the receiver can verify if the transaction's outcome derives to an address controlled by their corresponding `spend` key.
* **Performance Note:** Generating exactly 1 ECDH calculation per transaction—rather than per-input—makes stealth discovery 5–10× faster than traditional per-input scanning implementations.

## 4. The Role of the Pubkey Indexer

To facilitate receiver scaling without running a full node, the ecosystem relies on a **pubkey indexer**. 
- **What it does:** The indexer scrapes the blockchain and serves all available public keys for a specific block range.
- **Privacy Preservation:** The wallet simply downloads the aggregated pubkeys for the relevant range and applies the `b_scan` ECDH filters *locally*. 
- As a result, the indexer never learns what specific transactions or stealth addresses the wallet is currently looking for, effectively solving the bandwidth vs. privacy tradeoff for light wallets.

## 5. Summary & Integration Checklist
For DevRel discussions and external teams looking to integrate:
* **Stealth != CoinJoin**: Treat them as composable but separate. CoinJoin obscures history; Stealth obscures receipt.
* Leverage `stealth.js` implementations and references from `electron-cash-plugins`.
* Re-usable stealth capability relies heavily on maintaining strict separation between the `scan` (`m/352'/145'/0'/1'/0`) and `spend` path configurations.
