# Stage 4 — Sol-BCH ZK Server Architecture

**Date:** 2026-05-18
**Status:** Phase B-alpha working end-to-end on live testnets with real STARK proofs
**Branch:** `feat/phase-b-trustless-fri-verifier`
**Server:** `sol-bch-zk-server/` (port 3007)

---

## What Stage 4 Adds

Stages 1–3 built the BCH ↔ EVM ZK settlement layer using the user's EVM
transaction hash (`evmTxHash = keccak256(rlp(signedTx))`) as the cryptographic
binding into the BCH FRI Phase B covenant.

Stage 4 ports the same trustless covenant pattern to **Solana ↔ BCH** with
two structural differences:

1. The binding input is `solanaTxSigHash = sha256(sigBytes[0..32])` — the
   first half of the 64-byte Ed25519 transaction signature, hashed. The
   signature itself commits to all transaction data (sender, recipient,
   amount, blockhash, program ID), so this hash is a cryptographic
   equivalent of `evmTxHash` for Solana.

2. Wallet management uses **Tether WDK** (`@tetherto/wdk-wallet-solana`)
   instead of mainnet-js. WDK handles BIP-44 derivation
   (`m/44'/501'/0'/0'`); Anchor + `@solana/web3.js` handle program calls.

The BCH covenant code is **byte-identical** to the BSC-BCH version (same
Goldilocks fold math, same Fiat-Shamir chain, same P2SH32 redeem script
structure). Only the semantic label of the 32-byte hash input changes from
`evmTxHash` to `solanaTxSigHash`.

---

## Component Map

```
sol-bch-zk-server/
├── src/
│   ├── config.ts                          Env, RPCs, network selection
│   ├── index.ts                           Fastify REST API (port 3007)
│   ├── core/
│   │   └── SolanaBCHZKCore.ts             Bidirectional state machine
│   ├── services/
│   │   ├── SolanaZKService.ts             WDK + Anchor + Ed25519 sig hash
│   │   ├── BCHZKService.ts                P2SH32 build / fund / claim
│   │   ├── CovenantBuilder.ts             FRI Phase B redeem script ASM
│   │   ├── FRIWitnessBuilder.ts           Witness blob (real + synthetic)
│   │   ├── MidenProverService.ts          Spawns miden-vm via WSL
│   │   ├── MidenProofParser.ts            FRI commitment root extraction
│   │   ├── BchChipsCompiler.ts            ASM → bytecode (CHIPs opcodes)
│   │   └── BCHScriptBuilder.ts            Stack-validating DSL
│   └── types/
│       └── intent.ts                      Intent + SwapDirection types
├── masm/
│   └── solana-verify.masm                 Miden program (sha256 commitment)
├── scripts/
│   ├── build_sol_phase_b.ts               Compile covenant artifact
│   ├── deploy_sol_phase_b.ts              Deploy + fund on Chipnet
│   ├── test_sol_fri.ts                    FRI covenant standalone E2E
│   ├── test_sol_to_bch.ts                 Full SOL→BCH with real Sol tx
│   └── test_bch_to_sol.ts                 Full BCH→SOL with pre-signed tx
└── .env                                   Solver keys + RPC + paths
```

---

## Cryptographic Binding

```
        Solana side                                BCH side
        ───────────                                ────────
1.   Real Ed25519 tx signed
     + confirmed on devnet
                │
                ▼
2.   sigBytes = bs58.decode(txSig)
     (64 bytes)
                │
                ▼
3.   solanaTxSigHash =
        sha256(sigBytes[0..32])           ←──── 32-byte commitment
                │                                fed into covenant
                ▼
4.   miden-vm prove (solana-verify.masm)
        proves: ∃ sigBytes[0..32] such
        that sha256(...) == public input
                │
                ▼
5.   MidenProofParser extracts FRI
        commitment roots (blake3-256,
        14 layers in current config)
                │
                ▼
6.   Fiat-Shamir chain:
        α₀ = SHA256(solanaTxSigHash ‖ programHash)
        αᵢ = SHA256(αᵢ₋₁ ‖ commitmentᵢ)
                │
                ▼
7.   For each layer i, fold equation
        in Goldilocks field
        (p = 2⁶⁴ − 2³² + 1):
        fNext ≡ INV2 · [(fX + fNegX)
                + α_fold · invX · (fX − fNegX)]
                                                   │
                                                   ▼
                                          BCH script verifies the
                                          entire fold chain on-chain.
                                          Output binding forces
                                          funds to P2PKH(solverPkh).
```

Constants:
- `p = 18446744069414584321` (Goldilocks prime)
- `INV2 = 9223372034707292161` (modular inverse of 2 mod p)

---

## Bidirectional Flow

### SOL → BCH (user has SOL, wants BCH)

```
User                       Solver                      Chains
────                       ──────                      ──────
                            Pre-funds BCH covenant
                            bound to user's future
                            SOL payment.
                                                       BCH covenant funded
Signs + broadcasts
SOL transfer → solver.                                 Solana tx confirmed
                            Extracts sig,
                            computes solanaTxSigHash.
                            Builds Miden proof of
                            sigBytes[0..32].
                            Extracts FRI roots.
                            Submits claim to BCH.
                                                       BCH covenant claimed
                                                       (output → solverPkh)
```

### BCH → SOL (user has BCH, wants SOL)

```
User                       Solver                      Chains
────                       ──────                      ──────
                            Pre-signs SOL transfer
                            (solver → user). Does
                            NOT broadcast yet.
                            Shares signature with
                            user (off-chain).
Verifies signature.
Funds BCH covenant bound
to the pre-signed sig
hash.
                                                       BCH covenant funded
                            Broadcasts the pre-signed
                            SOL tx.
                                                       Solana tx confirmed
                                                       (user receives SOL)
                            Builds Miden proof.
                            Submits claim to BCH.
                                                       BCH covenant claimed
                                                       (solver gets user's
                                                        locked BCH)
```

The asymmetry between directions is **who knows the Solana signature
first**: in SOL → BCH, the user signs and broadcasts, then the solver
learns the signature after the fact. In BCH → SOL, the solver pre-signs
and shares the signature so the user can bind their covenant to it before
the solver broadcasts.

---

## REST API

| Endpoint | Purpose |
|---|---|
| `GET  /health` | Solver balances, ZK config, network status |
| `GET  /orders` | Active intents managed by `SolanaBCHZKCore` |
| `GET  /intents/:id` | Intent state by ID |
| `GET  /solver` | Solver public addresses (Solana + BCH) |
| `POST /swap/sol-to-bch` | User submits SOL→BCH intent |
| `POST /swap/bch-to-sol` | User submits BCH→SOL intent |
| `POST /reveal-sig` | User submits `solanaTxSig` to trigger ZK proof |
| `POST /claim` | HTLC fallback secret reveal (legacy path) |

---

## Tether WDK Integration

WDK is the default-export `WalletManagerSolana` from `@tetherto/wdk-wallet-solana`
v1.0.0-beta.8. Constructor takes the BIP-39 seed phrase directly:

```ts
const WalletManagerSolana =
    (await import('@tetherto/wdk-wallet-solana')).default;
const wdk = new WalletManagerSolana(seedPhrase);
const account = await wdk.getAccount(0);            // m/44'/501'/0'/0'
const { privateKey, publicKey } = account.keyPair;  // both Uint8Array(32)
const secretKey = new Uint8Array(64);
secretKey.set(privateKey, 0);
secretKey.set(publicKey, 32);
const keypair = Keypair.fromSecretKey(secretKey);
account.dispose();
```

If `WDK_SEED_PHRASE` is unset, the service falls back to the raw
`SOLANA_SOLVER_PRIVATE_KEY` byte array; if both fail it generates a random
keypair (for first-run on devnet).

---

## Trust Model

**Phase B-alpha (current):**
The BCH covenant verifies the FRI fold chain — every fold equation must hold
under the Fiat-Shamir chain seeded by `solanaTxSigHash + programHash`. The
covenant does NOT verify that the FRI roots actually commit to a polynomial
whose evaluation matches `solanaTxSigHash`. That means the relayer is
trusted to provide `solanaTxSigHash` honestly. Identical trust model to the
live BSC-BCH server.

**Phase B-beta (planned):**
Add FRI Merkle path verification so the covenant rejects any witness whose
FRI roots do not commit to the Miden proof's actual `solanaTxSigHash`. This
removes the relayer trust assumption entirely.

---

## Reference

- Server root: `sol-bch-zk-server/`
- Achievement summary: `sol-bch-zk-server/ACHIEVEMENT.md`
- Companion file: `18-sol-bch-e2e-test-results.md`
- BCH covenant origin: `bsc-bch-server/src/services/StarkVerifierFRIPhaseBBuilder.ts`
- BSC-BCH analog: see `14-stage-3b-phase-b-wired-into-swap.md`
