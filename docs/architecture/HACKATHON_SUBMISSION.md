# Tether Developers Cup — Submission Kit

> Copy-paste-ready text for the DoraHacks BUIDL form, plus a literal, timed script for the 3-minute demo
> video. Grounded in what's actually built and verified in this repo — no feature mentioned here is
> aspirational; see `docs/architecture/ROADMAP.md` for what's still in progress.

**Tracks:** QVAC (on-device AI, zero cloud) **and** Pears Stack / P2P (Hyperswarm-based compute marketplace).

---

## 1. Project name & tagline

**Name:** Intents Studio

**Tagline (one-liner):**
> A local-first AI agent that runs on your machine, powers your coding tools too — Cursor, Continue, Claude
> Code, Zed — with that same on-device model, or rents a stranger's GPU over a peer-to-peer network. Paid
> across BCH, Solana, EVM, or Bitcoin, in whatever token you actually hold, every payment signed by **you**
> through Tether's WDK, never billed by us.

---

## 2. Submission description (BUIDL long-form)

Paste this into the DoraHacks project description field (trim if there's a character limit — the QVAC and
Pears Stack sections are written to stand alone if you need to cut one for length).

> ### The problem
> Every "local AI" story stops at chat. If your laptop can't run the model you need, you're back to a
> cloud API — paying per-token, sending your prompts to someone else's server, and depending on their
> uptime. And every "decentralized compute" story stops at a whitepaper — no discovery mechanism, no
> payment rail, no actual running code.
>
> **Intents Studio is both halves, built and running today.**
>
> ### QVAC track — 100% on-device AI, zero cloud, by construction
> The desktop app (Electron + React) runs inference entirely through Tether's **QVAC SDK** — no OpenAI key,
> no API bill, no network round-trip for a single token. Concretely:
> - **Chat** streams tokens live from `@qvac/sdk`'s `completion()`, with a collapsible reasoning panel for
>   models that expose `<think>` blocks, full conversation history (multi-thread, persisted locally),
>   message regenerate/edit/delete, and a stop button wired to QVAC's real cancel-by-`requestId` API.
> - **Models** is a real catalog across **all 13 QVAC registry categories** (LLM, embeddings, diffusion,
>   TTS, whisper, translation, OCR, VLA, BCI, and more — not just the 5 most common ones), with search,
>   per-model GPU-layers/context-size/device configuration, and **real** on-disk cache state via QVAC's
>   `getModelInfo()` API (not a UI guess that forgets what's downloaded on restart).
> - **Local Server**: the loaded model is also exposed over an OpenAI-/Anthropic-compatible HTTP API
>   (`/v1/chat/completions`, `/v1/messages`, `/v1/embeddings`, streaming and structured-output/JSON-schema
>   pass-through included) — so **Cursor, Continue, Cline, Zed, or Claude Code can use your on-device QVAC
>   model as their model provider**, no cloud key required for either the app or your coding tools. The same
>   server also runs headless (`qvac serve`, no Electron, no GUI) for servers/CI.
> - A **preflight health check** warns before loading a model that would exceed available RAM — a real
>   failure mode we hit ourselves (QVAC's Bare-runtime worker hangs silently under memory pressure) and
>   turned into a guardrail instead of a support ticket.
>
> ### Pears Stack / P2P track — a real Hyperswarm compute marketplace
> The **Marketplace** tab is a peer-to-peer AI compute exchange built on **Hyperswarm** (the Pears Stack
> DHT), with no central server matching buyers to sellers:
> - **Provider side:** a node calls QVAC's `startQVACProvider()`, binding a Hyperswarm keypair and
>   announcing itself on the DHT with its model, specs, and price. The 64-character public key is the
>   provider's entire identity — no account, no listing server owns it.
> - **Consumer side:** a client resolves a provider by public key and calls
>   `loadModel({ delegate: { providerPublicKey } })` — QVAC transparently routes every subsequent
>   `completion()` call for that model across the swarm to the remote peer and streams tokens back, with
>   automatic fallback to local inference if the peer is unreachable.
> - **Payment is not custodial.** Before a consumer's first request, the app intercepts with an x402-style
>   payment challenge; the user signs a real on-chain intent via the **WDK** wallet (auto-routed through
>   cross-chain swap if they don't hold the provider's requested token), and only then does inference
>   proceed. The provider is paid peer-to-peer, not through a platform ledger.
> - This means a phone or thin client with no GPU can get frontier-model inference by paying a stranger's
>   idle GPU directly over the DHT — the compute marketplace a lot of decentralized-AI pitches describe, but
>   with a working `startQVACProvider()`/`loadModel({ delegate })` call underneath it, not a slide.
>
> ### WDK — one seed, four chains, and the agent never touches your keys
> Every wallet in this app is **Tether's WDK**, not a custom signer we bolted on. One seed phrase derives
> live addresses on **Bitcoin Cash, Solana, EVM (Ethereum/BSC/Base), and Bitcoin** simultaneously
> (`@tetherto/wdk` + `wdk-wallet-solana` + `wdk-wallet-btc` + `wdk-wallet-evm`), with real balance reads
> across native assets and stablecoins (USDC/USDT) on each chain — so paying a provider on one chain with
> a token you hold on a completely different one is a single flow, not four separate wallets.
> **The Intents Protocol is what makes that flow automatic**: if a payment needs USDT and you're holding
> SOL, the app transparently routes an Intent Swap (SOL → USDT) through the swap infrastructure first, then
> pays with the result — you approve one signature, not a manual bridge-then-swap-then-pay dance.
> **Critically, the AI agent never holds or moves funds itself.** When the chat agent or the P2P
> payment flow decides a transaction is needed, it can only *propose* an intent (a `prepare_swap`/
> `execute_intent` tool call) — execution pauses until the user cryptographically signs it through WDK. A
> hallucinating model can suggest a bad trade; it cannot ever spend your money without your signature in
> the loop.
>
> ### Build on it — the Intents MCP Server (our developer SDK surface)
> The swap/payment logic isn't locked inside this app — it's exposed as an **MCP (Model Context Protocol)
> server** (`mcp-server/`), the same open standard Claude Desktop and Cursor use for tools. Any MCP-compatible
> agent can attach to it over stdio and get three tools for free: `get_supported_tokens()` (what's payable,
> across which chains), `prepare_swap()`/`prepare_bch_swap()` (turns "swap X for Y" into a signable payload,
> same-chain or cross-chain), and `execute_intent()` (broadcasts once a WDK signature is attached). A
> developer building their own agent — a Discord bot, a trading assistant, a completely different UI —
> gets cross-chain, multi-token payment intents as a tool call, instead of writing chain-specific swap and
> relayer code themselves. That's the SDK story: **wire your agent to our MCP server, inherit our
> multi-chain WDK payment rail for free.**
>
> ### Tech stack
> Electron + React + TypeScript + Tailwind · `@qvac/sdk` (on-device inference + Hyperswarm P2P delegation)
> · `@tetherto/wdk` + `wdk-wallet-{solana,btc,evm}` (non-custodial, multi-chain wallet & signing)
> · `@modelcontextprotocol/sdk` (the Intents MCP server — swap intents as tools, for any MCP-compatible agent).
>
> ### What's honestly still open
> A headless multi-model residency/LRU story (today one model is resident at a time, matching a
> straightforward MVP scope), a request inspector in the Developer tab, and — noted plainly rather than
> hidden — this is a hackathon-timeline build: see `docs/architecture/ROADMAP.md` for the full, dated list of
> what shipped versus what's next.

---

## 3. Demo video script (3:00 max, record as YouTube "Unlisted")

Literal shot list — read the "SAY" lines as narration while doing the "SHOW" action. Rehearse once before
recording; QVAC model loads can take a few seconds, so **pre-load your demo model and pre-start the local
server before hitting record** so those waits don't eat your 3 minutes.

**Prep before recording (not on camera):**
- Download and load a small model in the Models tab (confirms cache is warm).
- Have a second terminal ready with `curl` pre-typed (don't type live on camera — paste it).
- Have the Marketplace tab's "My Listing" pre-filled if you're demoing the provider flow.

| Time | SHOW | SAY |
|---|---|---|
| 0:00–0:15 | App open on Chat, empty state | "This is Intents Studio — an AI agent that runs entirely on your own device, or rents a stranger's GPU over a peer-to-peer network, paid across whatever chain and token you actually hold." |
| 0:15–0:45 | Send a chat message; let it stream; expand the reasoning panel | "Every token here is generated locally through Tether's QVAC SDK — watch it stream live, including the model's own reasoning trace." |
| 0:45–1:15 | Switch to Developer tab → Start Server → run the pre-typed `curl` against `/v1/chat/completions` in the terminal | "The same local model is exposed over an OpenAI-compatible API — so tools like Cursor or Continue can point at my machine instead of the cloud. That's a real curl request hitting my own laptop right now." |
| 1:15–1:45 | Switch to Models tab → show the category tabs (call out the count on an uncommon one like Translation) → click a model → show real cache status in the detail pane | "The model catalog covers everything QVAC ships — not just chat models — and this cache status is real: it reads from disk, so it's still accurate after a restart." |
| 1:45–2:20 | Switch to Marketplace → Browse Providers (or My Listing) → point out the public key / price / "Use Node" button | "This is the other half — a peer-to-peer compute marketplace on Hyperswarm. This provider announced itself on the DHT with just a public key, no account. Paying it happens through Tether's WDK wallet — one seed, live addresses on BCH, Solana, EVM, and Bitcoin. If I only hold SOL but the provider wants USDT, the Intents Protocol auto-swaps and pays in one signature — the agent proposes the transaction, it can never sign or send funds itself." |
| 2:20–2:45 | Quick cut to Profile tab showing the four chain addresses, or narrate over the Marketplace screen | "That same multi-chain WDK payment rail is exposed as an MCP tool server, so any agent — not just ours — can plug in and inherit cross-chain payments for free." |
| 2:45–3:00 | GitHub URL on screen | "No cloud AI, no central payment server — just QVAC, Hyperswarm, and WDK doing the work. Code's open-source on GitHub — link in the submission." |

**Cut ruthlessly if you're running long:** trim in this order — (1) 2:20–2:45 (MCP/SDK line — fold into one
half-sentence tacked onto the previous beat instead of its own cut), (2) shorten 1:15–1:45 (Models tab) to a
15-second glance instead of a full category tour, (3) drop the Profile-tab cutaway at 2:20–2:45 and just say
the WDK line over the Marketplace screen.
