# Jump! Transpiler Validation

A massive component of bridging EVM development paradigms to Bitcoin Cash is the [Jump! Transpiler](https://jump.layer1.cash/). 

Jump! allows developers to write standard Solidity contracts and transpile them directly into CashScript. For our ZK-STARK roadmap, we wanted to utilize Jump! to automatically generate the complex UTXO constraints from established EVM STARK verifiers.

## Architectural Live Test

During the development of the STARK Settlement Server, we ran a live validation test by feeding our `StarkVerifier.sol` into the Jump! browser IDE.

### The Warning
Instead of attempting to forcefully transpile the heavily iterative STARK loop logic into legacy CashScript, the Jump! engine successfully identified the architectural bottleneck and outputted the following analysis:

> **"CRITICAL:** STARK verification requires extensive cryptographic operations (modular arithmetic, polynomial evaluation, Merkle tree verification, FRI protocol). Bitcoin Cash Script VM has LIMITED computational capabilities - no native big integer math, no field arithmetic opcodes. This implementation is THEORETICALLY POSSIBLE but PRACTICALLY INFEASIBLE with current Script capabilities."

## The May 2026 Solution

This warning represents the exact "current state" limitation that the **May 2026 Chipnet Upgrade** resolves. 

By utilizing the unreleased `OP_BEGIN`/`OP_UNTIL` opcodes and native BigInts, the protocol overcomes the exact limitations flagged by Jump!. 

Because the live Jump! web tool does not natively output the unreleased 2026 opcodes yet, our reference `StarkVerifier.cash` was hand-optimized to simulate what the Jump! output *will look like* once updated for the 2026 Chipnet primitives.

> [!WARNING]
> Do not attempt to broadcast the currently structured `StarkVerifier.cash` to the BCH Mainnet. It will be rejected until the May 2026 upgrade activates. It is only valid on Chipnet (where the upgrade activated on November 15, 2025).
