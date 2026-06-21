# Architecture Flow & Sequence

The BCH Intents STARK Settlement Layer replaces traditional HTLCs with a unified cryptographic execution sequence.

> [!IMPORTANT]
> The STARK Proof replaces the need for the user to ever come back online to "reveal a secret". The settlement is completely atomic and driven by the solver.

## Swap Lifecycle Sequence

The following sequence diagram outlines the exact state machine transitions implemented in the `EVMBCHRelayerCore.ts` engine:

```mermaid
sequenceDiagram
    autonumber
    actor User as Retail User (BCH)
    participant Covenant as STARK Covenant (Chipnet)
    participant Relayer as Solver Relayer API
    participant EVM as Destination Chain (Sepolia)
    participant Prover as Triton VM (Prover Engine)

    User->>Covenant: 1. Lock tBCH with intent metadata
    Note over Covenant: State: SOURCE_LOCKED
    
    User->>Relayer: 2. Notify API of intent
    
    Relayer->>EVM: 3. Solver executes fill tx (ETH/USDT to User)
    Note over EVM: State: DEST_FILLED
    
    Relayer->>Prover: 4. Trigger generateProof(txHash)
    Note over Prover: State: GENERATING_PROOF
    Prover-->>Relayer: 5. Return 90KB STARK Proof
    
    Relayer->>Covenant: 6. claimStarkCovenant(proof, signature)
    Covenant-->>Covenant: Verify OP_BEGIN/OP_UNTIL FRI Loops
    Covenant->>Relayer: 7. Sweep BCH to Solver
    Note over Relayer: State: COMPLETED
```

### State Machine Breakdown
1. **PENDING**: The API has received the intent notification but is waiting for network confirmation on Chipnet.
2. **SOURCE_LOCKED**: The BCH has been successfully locked in the STARK verifier covenant.
3. **DEST_FILLED**: The solver has transmitted the EVM transaction paying the user.
4. **GENERATING_PROOF**: The heavy operation. The Triton VM spins up to prove the EVM transaction receipt root.
5. **COMPLETED**: The solver successfully submitted the proof to BCH and claimed the funds.
