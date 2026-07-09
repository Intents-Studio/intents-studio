# Intro X Post — Intents Studio

> Companion to `HACKATHON_SUBMISSION.md`. Every claim below maps to something actually built —
> no aspirational features. Handles marked `⚠️` need verifying before you post.

---

## Option A — Single post (the hook)

> Every "local AI" demo stops at chat.
>
> Intents Studio doesn't 👇
>
> 🧠 100% on-device inference — zero cloud, zero API keys
> 🔌 Serves that model to Cursor, Zed & Claude Code
> 🌐 No GPU? Rent a stranger's over P2P
> ✍️ Pay on 4 chains. You sign — never us.
>
> #TetherDevelopersCup

**~270 chars.** Fits the free 280 limit. Lead with this whether or not you thread.

---

## Option B — Thread (recommended)

**1/ (hook — same as above, or:)**

> Every "local AI" story stops at chat.
> Every "decentralized compute" story stops at a whitepaper.
>
> We built both halves. They're running today.
>
> Meet **Intents Studio** 🧵
> #TetherDevelopersCup

**2/ — QVAC track**

> 🧠 Zero cloud, by construction.
>
> Every token is generated on YOUR machine via Tether's QVAC SDK. No OpenAI key. No per-token bill. No network round-trip.
>
> Live streaming, reasoning traces, real cancel — and a catalog spanning all 13 QVAC model categories, not just chat.

**3/ — the part that makes devs look twice**

> 🔌 Your on-device model, as a model provider.
>
> Intents Studio exposes it over an OpenAI-/Anthropic-compatible API:
> `/v1/chat/completions` · `/v1/messages` · `/v1/embeddings`
>
> Point Cursor, Continue, Cline, Zed or Claude Code at localhost.
> Your coding tools. Your laptop. No cloud key.

**4/ — Pears Stack / P2P track**

> 🌐 Laptop can't run the model? Rent someone's idle GPU.
>
> Providers announce on the Hyperswarm DHT — a 64-char public key IS the identity. No account, no listing server.
>
> Consumers resolve by key, and inference streams back over the swarm. Falls back to local if the peer drops.

**5/ — WDK / the trust boundary**

> ✍️ And the agent never touches your keys.
>
> One WDK seed → live addresses on Bitcoin Cash, Solana, EVM & Bitcoin.
> Holding SOL but the provider wants USDT? It auto-routes the swap. One signature.
>
> The AI can *propose* a transaction. Only you can sign it.

**6/ — the SDK story + CTA**

> 🛠️ The payment rail isn't locked in our app.
>
> It's an MCP server. Any agent — a Discord bot, your own UI — attaches over stdio and inherits cross-chain intents as tool calls.
>
> Built on @Tether_to's QVAC + WDK + Pears Stack.
>
> Open source 👇
> [GITHUB_URL]

---

## Pre-flight checklist

- [ ] ⚠️ **Verify handles before posting.** `@Tether_to` is the one I'm confident in. Do *not* guess a QVAC
      or WDK handle — check the Developers Cup page for the official ones and the exact hashtag
      (`#TetherDevelopersCup` is an assumption; confirm it).
- [ ] Swap `[GITHUB_URL]` for the real repo link.
- [ ] Attach media to post 1 — a 10–15s screen capture of tokens streaming locally beats any screenshot.
      Post 3 wants the `curl` hitting `localhost` on camera; post 4 wants the Marketplace public key.
- [ ] Post 1 carries the whole thread. If it doesn't land standalone, the rest never gets read.
- [ ] Reply to your own thread with the demo video once it's up.
