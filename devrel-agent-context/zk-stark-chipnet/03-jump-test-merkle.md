# Testing Jump! Transpilation Workflow

**Goal:** Test the capability of Jump! (Solidity to CashScript transpiler) for porting basic ZK/Math primitives to BCH Chipnet.

## The Test Case: A Basic Merkle Tree Verifier
Since our DevRel partner provided a highly optimized, native BCH script template for Merkle verification (using `OP_BEGIN`/`OP_UNTIL`), a Merkle Tree verifier is the perfect test case. 

We can write a simple Merkle verifier in Solidity, run it through Jump!, and compare the resulting CashScript against the DevRel's hand-optimized template. This will expose how efficiently Jump! translates loops and hashing operations.

### Step 1: Source Solidity Contract
```solidity
// Simple Merkle Proof Verification in Solidity
// (Target for Jump! Transpilation)

pragma solidity ^0.8.0;

contract MerkleVerifier {
    function verifyProof(
        bytes32[] memory proof,
        bytes32 root,
        bytes32 leaf,
        uint[] memory flags
    ) public pure returns (bool) {
        bytes32 hash = leaf;

        for (uint i = 0; i < proof.length; i++) {
            bytes32 proofElement = proof[i];
            
            if (flags[i] == 0) {
                // hash = keccak256(abi.encodePacked(hash, proofElement)); 
                // Note: BCH uses SHA256, so the transpiler must convert this conceptually
                hash = sha256(abi.encodePacked(hash, proofElement));
            } else {
                hash = sha256(abi.encodePacked(proofElement, hash));
            }
        }

        return hash == root;
    }
}
```

### Step 2: Expected CashScript Translation (Ideal)
Ideally, the transpiler recognizes the loop and outputs CashScript utilizing the new 2026 Chipnet opcodes.

```cashscript
contract MerkleVerifier(bytes32 root) {
    function verify(bytes32 leaf, bytes proofBytes, int[] flags) {
        bytes32 currentHash = leaf;
        int i = 0;
        
        // We hope Jump! translates the for-loop into CashScript that compiles 
        // down to OP_BEGIN / OP_UNTIL
        while(i < proofBytes.length / 32) {
            bytes32 proofElement = proofBytes.split(i * 32)[1].split(32)[0];
            
            if (flags[i] == 0) {
                currentHash = sha256(currentHash + proofElement);
            } else {
                currentHash = sha256(proofElement + currentHash);
            }
            i++;
        }
        
        require(currentHash == root);
    }
}
```

### Step 3: Comparison against DevRel Native Script
We will compile the resulting CashScript and compare the raw opcodes to the DevRel template:

```text
// DevRel Template Fragment (Target Efficiency)
OP_BEGIN
    OP_SWAP
    <33>
    OP_SPLIT
    OP_SWAP
    <32>
    OP_SPLIT
    <3>
    OP_ROLL
    OP_SWAP
    OP_IF
        OP_SWAP
    OP_ENDIF
    OP_CAT
    OP_SHA256
    OP_OVER
    <0>
    OP_EQUAL
OP_UNTIL
```

### Step 4: Evaluation Metrics
1.  **Opcode Support:** Does Jump! currently support outputting CashScript that utilizes the May 2026 upgrade opcodes (specifically the looping constructs)?
2.  **Byte Efficiency:** How much larger is the transpiled contract's bytecode compared to the hand-written template?
3.  **Execution Cost:** Does the transpiled code violate the targeted VM limits due to inefficient loop unrolling or stack manipulation?

## Next Steps
- Execute the transpilation using the Jump! web interface.
- Extract the generated CashScript.
- Compile to bytecode using `cashc`.
- Document the findings in this file.
