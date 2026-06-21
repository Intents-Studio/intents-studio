# DevRel Chat — SDK Milestone & Community Onboarding

**Date**: May 8, 2026
**Participants**: Antony | bchintents, Adaptive Blocksize Limit (DevRel)

## Chat Log

```
[3:08 PM] DevRel: We thought you are imposter
[3:09 PM] DevRel: Ok join other bch groups i will inform everyone
[3:10 PM] DevRel: Whats up what happened 😅 Are you ok 👌
[3:11 PM] Antony: Quick update — SDK milestone archived, published a few days ago,
         aligning with docs, pushing to community for solver/dApp integrations
         in the next few hours.
[3:11 PM] DevRel: Thats good news i will inform some dexs
[3:12 PM] DevRel: Inform Halvor here also — https://t.me/wizardconnect/128
         They might put your solver, Riften Lab would be welcoming this.
[3:14 PM] DevRel: I have made relay and merkle tree code
[3:14 PM] Antony: I am perfectly okay, last few days pushing to limits to ship
         the SDK. Last mile in these few hours. Moving forward more engagement
         and integrations.
[3:15 PM] DevRel: [Shared Merkle tree-based script verification code]
         Might help you. For more context see BCH Privacy Lab.
[3:16 PM] DevRel: I will also invite you to other BCH groups
[3:17 PM] Antony: That would be great, you can also share links here
[3:18 PM] DevRel: Few stats about our progress — pUSD now all time high, surpassed Moria
[3:19 PM] DevRel: [Shared group links]
[3:21 PM] DevRel: Focus now on the updates on pUSD — ParyonUSD
```

## Action Items

- [ ] **Join BCH Telegram groups** shared by DevRel
- [ ] **Reach out to Halvor** (WizardConnect) about solver integration — Riften Lab interest
- [ ] **Review Merkle tree script** verification code from DevRel (privacy-focused, unused branches stay hidden) — check BCH Privacy Lab for context
- [ ] **Track ParyonUSD (pUSD)** momentum — ATH, surpassed Moria

## Key Links from DevRel

### Integration Targets
| Link | Purpose |
|------|---------|
| [WizardConnect](https://t.me/wizardconnect/128) | Contact Halvor — solver integration opportunity with Riften Lab |

### BCH Community Groups to Join
| Group | Link |
|-------|------|
| BCH Official | https://t.me/bitcoincash |
| BCH 1 Official | https://t.me/bch_1_official |
| BCH Builders | https://t.me/bchbuilders |
| Moria Money | https://t.me/moriamoney |
| ParyonUSD | https://t.me/paryonUSD |

### ParyonUSD (pUSD)
| Resource | Link |
|----------|------|
| X / Twitter | https://x.com/ParyonUSD |
| Website | https://paryonusd.com/ |

## Merkle Tree Script (from DevRel)

> Merkle tree-based script verification and execution. Unused branches stay hidden forever.

```
OP_DUP
<0> OP_DEFINE
OP_SHA256
OP_BEGIN
  OP_SWAP
  <33> OP_SPLIT
  OP_SWAP
  <32> OP_SPLIT
  <3> OP_ROLL
  OP_SWAP
  OP_IF
    OP_SWAP
  OP_ENDIF
  OP_CAT
  OP_SHA256
  OP_OVER
  <0> OP_EQUAL
OP_UNTIL
OP_NIP
<merkleroot>
OP_EQUALVERIFY
<0> OP_INVOKE
```

*Potential relevance: Could enhance privacy in intent covenants — hiding unused execution branches in solver resolution paths.*
