# DevRel Chat: Merkle Trees & Native ZKP Capabilities
**Date:** May 9, 2026
**Topic:** Voidify, Merkle proofs, ML-KEM768, and native ZKP on BCH.

## Chat Log

**[5/9/2026 4:07 AM] Antony | bchintents:** 
Standard Solana swaps are actually available right now! The SDK already supports transparent BCH - SOL cross-chain swaps using HTLCs, and we have the reference contract deployed on the Solana Devnet. So a solver could technically start doing basic Solana arbitrage today without waiting.
But for the advanced Voidify integration (where the swaps are shielded and private), we are waiting for the upcoming Bitcoin Cash network upgrade.Once the upgrade lifts the VM limits and adds the necessary math opcodes, our BCH smart contracts will be able to natively verify Ed25519 cryptographic signatures directly on-chain. This means a user could literally sign a transaction with their Phantom wallet on Solana, and the Bitcoin Cash blockchain would natively verify that signature to unlock the funds. This completely eliminates the need for basic hash-locks and enables true, cryptographically-bound cross-chain intent execution.

**[5/9/2026 10:48 AM] Adaptive Blocksize Limit:** 
You could also theoretically use my merkle tree code for validation and execution

**[5/9/2026 10:50 AM] Adaptive Blocksize Limit:** 
Sample of voidify merkle tree

**[5/9/2026 10:50 AM] Adaptive Blocksize Limit:** 
`@bastiancarmichael`
```json
{
  "kind": 30017,
  "content": "",
  "tags": [
    ["bchct", "rpv1"],
    ["network", "mainnet"],
    ["topic", "shielded-pool"],
    ["profile", "packet-plane-v0"],
    ["type", "bchvoidify"],
    ["pool", "fusionpool"],
    ["scheme", "sha256-mast"],
    ["exec", "merklized"],
    ["transport", "nip17"],
    ["encryption", "nip44"],
    ["kem", "ml-kem"],
    ["asset", "bch"],
    ["privacy", "shielded-notes"],
    ["note-root", "<NOTE_MERKLE_ROOT>"],
    ["nullifier-root", "<NULLIFIER_ROOT>"]
  ]
}
```

>> Replacing event listener with nostr

>> MP
```text
OP_DUP
<0> OP_DEFINE
OP_SHA256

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

OP_NIP

<NOTE_MERKLE_ROOT>
OP_EQUALVERIFY

OP_SWAP
OP_SHA256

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

OP_NIP

<NULLIFIER_ROOT>
OP_EQUALVERIFY

<0>
OP_INVOKE
```

**[5/9/2026 10:52 AM] Adaptive Blocksize Limit:** 
For example i was able to replicate their merkle tree on our chain with solona event lister delegated to nostr. Not saying you need to replicate theirs i am just saying that this template code is versatile verified merkle tree example that you could save and its working

**[5/9/2026 11:02 AM] Adaptive Blocksize Limit:** 
Also bastain was able to make ML-KEM768 do make quantum encrypted unknown bch amount with decoy amount on chain. https://chipnet.chaingraph.cash/tx/fdd8f62cc671d107d1f64c2f52056d7c47f7f034ceb206ec02e63e50b7d8d354
We were also able to make first quantumroot transaction with quantumroot wallet as seen in picture with this library of codes https://ide.bitauth.com/import-gist/60e779f718515b83fb80706e078acdb3?ref=blog.bitjson.com

**[5/9/2026 11:07 AM] Adaptive Blocksize Limit:** 
The point i am making here is that it seems the VM expressive enough that it can express quantum STARK or SNARKS ZKP without using outside one :) harder but native

**[5/9/2026 1:21 PM] Antony | bchintents:**
That Voidify Merkle tree script is beautiful. The OP_BEGIN/OP_UNTIL loop for Merkle verification is exactly the kind of architecture we need. And you're 100% right about the VM expressiveness doing STARK/SNARK math natively is harder, but it's the only way to stay truly trustless without relying on outside oracles.

**[5/9/2026 1:22 PM] Antony | bchintents:**
Combine that expressiveness with the upcoming upgrade (BigInts + expanded limits), and native ZK verification on BCH goes from theoretical to highly practical. Also i love the idea of using Nostr for the transport layer . That aligns perfectly with our roadmap. I save this template for reference.

**[5/9/2026 1:22 PM] Adaptive Blocksize Limit:** 
Btw Antony do you speak English natively?

**[5/9/2026 1:22 PM] Antony | bchintents:** 
yes i do

**[5/9/2026 1:23 PM] Adaptive Blocksize Limit:** 
I am glad you liked my implementation:)

**[5/9/2026 1:23 PM] Adaptive Blocksize Limit:** 
Idk i feel your writing so perfect that its generater by gpt

**[5/9/2026 1:23 PM] Adaptive Blocksize Limit:** 
😂😅

**[5/9/2026 1:24 PM] Adaptive Blocksize Limit:** 
I thought you use it for translation
