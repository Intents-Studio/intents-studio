# Positioning — what we're actually selling

> Drives the copy in [SITE_MAP.md](./SITE_MAP.md). Two things need to sell, explicitly, not
> as a footnote to each other: **the local AI studio** (the LM Studio-class product) and
> **the P2P network** (the reason it's not just LM Studio).

## The one-line pitch
**Intents Studio is a local AI studio — like LM Studio — except when your own hardware
isn't enough, it borrows compute from a peer-to-peer network instead of sending you to a
cloud API. And because it already has a non-custodial wallet built in, it can act: sign
and execute real on-chain intents (swaps, DeFi, cross-chain), not just chat.**

That sentence has three claims, and they should map to three legible product moments, in
this order of confidence:

1. **"Like LM Studio"** — true today. Model management, per-model load config, generation
   params, embeddings playground, and a Local Server that speaks OpenAI-/Anthropic-
   compatible HTTP so Cursor/Continue/Cline/Zed/Claude Code can point at it. This is the
   easiest claim to prove with a screenshot and the safest thing to lead with, because
   it's shipped and demoable (Track C in the roadmap, mostly done).
2. **"Except decentralized"** — the P2P swarm (Hyperswarm/DHT, provider & light-client
   nodes, per-token micro-payments via WDK) is real *architecture*
   (`P2P_NETWORK_ARCHITECTURE.md`), but the Settings/UI layer for it (provider mode
   toggle, pricing, firewall keys) is explicitly not-done in the roadmap. **Before writing
   final copy for this section, confirm current state** — see
   [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md). Until confirmed, market it as "borrow compute
   from the network" only for what's actually runnable today, and frame anything further
   out as roadmap ("coming: earn by sharing your spare compute") rather than a present-
   tense claim. A crypto-literate audience will test claims like this immediately —
   overclaiming here costs more trust than it's worth.
3. **"It can act"** — the WDK wallet + intents (swap/DeFi/cross-chain) layer, with every
   signature requiring explicit user approval. This is the part that makes it not just
   another local-LLM app — worth its own section, not a bullet buried in a feature grid.

## Why lead with "like LM Studio" instead of leading with crypto
People who already use LM Studio, Ollama, or Jan are the fastest-to-convert audience:
they already understand "run a model locally," already have the hardware-limits pain
(P2P solves this), and self-select for privacy/local-first values that make the wallet
story land better once they're already in the door. Leading with "crypto AI agent" instead
filters for a much smaller, more skeptical audience up front and buries the easiest,
most concrete thing to demo (chat + local server + IDE integration) under a heavier pitch.
Recommendation: hero opens on the local-studio angle, P2P and the wallet/intents layer
follow as "and here's what makes it different," not as the opening claim.

## Two-pillar structure (used in the Features section of SITE_MAP.md)
Instead of one flat feature grid, split into two named pillars so both get sold on their
own terms:

| Pillar A — "A real local AI studio" | Pillar B — "Decentralized by default" |
|---|---|
| On-device inference (QVAC) | P2P compute swarm — borrow a peer's GPU when yours isn't enough |
| Per-model load config (context, GPU offload, device) | Non-custodial wallet (WDK) — keys never leave the app |
| Generation params (temp/top_p/top_k/seed/penalties) | Multi-chain intents — swaps/DeFi/cross-chain (BTC, EVM chains, Solana, Aptos) |
| Embeddings playground | Every signature requires explicit approval — trustless by construction |
| Claude-grade chat (streaming, markdown, tool cards, multi-thread history) | (roadmap) earn by sharing spare compute |
| Local Server — OpenAI-/Anthropic-compatible HTTP for Cursor/Continue/Cline/Zed/Claude Code | |

## Should the site name-check LM Studio directly?
Naming a competitor in copy ("familiar if you've used LM Studio") is a standard,
effective developer-tool pattern (see: countless "X, but for Y" pitches) and is legally
fine as a factual comparison. It's also a real decision the user should make explicitly
rather than have it default in — see [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md). Two options,
same underlying claim either way:
- **Direct** — "If you've used LM Studio, you already know how to use this." Sharpest,
  fastest-converting for the target audience, slightly bolder.
- **Indirect** — "A local model studio you already know how to use" / "download a model,
  load it, chat — no cloud key required." Same positioning, no competitor name, safer
  default if there's any hesitation about direct comparison.

## Honesty guardrails for copy (Phase 2, when real sentences get written)
- Don't claim P2P features that aren't runnable by a real user today — see point 2 above.
- Don't promise a mobile date unless there's a real target quarter — "coming soon" +
  waitlist is fine, a fake date is not.
- The wallet/security section should be provably true, not aspirational — it's the one
  part of the page a skeptical crypto-native visitor will fact-check hardest.
