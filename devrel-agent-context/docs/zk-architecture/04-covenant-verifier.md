# BCH Covenant Verifiers

The destination for the STARK proof is the Bitcoin Cash smart contract (covenant) where the user initially locked their funds.

## Why Not EVM?
On Ethereum, validating a STARK proof relies on complex Solidity contracts calling precompiled cryptography contracts. 
Bitcoin Cash approaches this entirely differently. By utilizing the **UTXO model**, we map the STARK verification algorithm directly into the transaction unlock script (`P2SH` or `P2S`). 

> [!NOTE]
> The STARK proof itself is provided as "witness data" in the unlocking script. It is **not** stored permanently in the UTXO state, making it highly scalable.

## The May 2026 Chipnet Upgrades

A full STARK verification (specifically the FRI polynomial evaluation phase) requires deep mathematical iterations. Implementing this on current BCH limits is practically infeasible due to the lack of looping structures and big integer math.

This architecture explicitly targets the **May 2026 Network Upgrade** (currently live on Chipnet as of block 279,792), which introduces:

1. **`OP_BEGIN` & `OP_UNTIL`**: These opcodes allow bounded loops within the script. This is how we evaluate the FRI polynomial commitments iteratively without writing a million lines of flat CashScript.
2. **Native BigInts**: Essential for evaluating the STARK prime modulus fields.
3. **`P2S` (Pay-to-Script)**: Increases the standard limits, allowing for the ingestion of the ~90KB STARK proof in a single sweep transaction.

## `StarkVerifier.cash`

Located in `contracts-bch-crosschain/contracts/StarkVerifier.cash`, this covenant acts as our on-chain verifier.

### The Sweep Transaction
To claim the funds, the solver submits a transaction with:
1. Their Signature
2. The 90KB STARK proof
3. The original intent payload (acting as the boundary constraint)

If the script execution reaches the end without throwing an error (meaning the `OP_BEGIN/OP_UNTIL` loops verified the Merkle roots correctly), the STARK proof is cryptographically sound, and the UTXO unlocks the funds to the solver.
