# Intents Protocol Agent

> Submission for the **[Tether Developers Cup](https://dorahacks.io/hackathon/tether-developers-cup/detail)**
> — **QVAC track** (100% on-device AI, zero cloud) and **Pears Stack / P2P track** (Hyperswarm-based
> decentralized compute marketplace).

A local-first, decentralized **AI agent desktop app** for crypto intents (swaps, DeFi, cross-chain) built on
the **QVAC** on-device inference SDK, an **MCP** tool server, and the **WDK** wallet. Runs models on your own
hardware, or delegates to a peer over a **Hyperswarm P2P DHT** — no OpenAI, no cloud bottleneck, no central
server matching compute buyers to sellers.

It also ships a **Local Server** (LM-Studio-style) that exposes your loaded model over OpenAI-/Anthropic-
compatible HTTP so external tools (Cursor, Antigravity, Continue, Cline, Zed, Claude Code) can use it — your
own on-device model, powering your actual coding tools.

## The two tracks, in this codebase

| Track | What it looks like here |
|---|---|
| **QVAC** (on-device AI, no cloud) | Chat (`/trade`), the Models catalog (`/models` — all 13 QVAC registry categories, real cache state, per-model GPU/context config), and the **Local Server** (`electron/local-server/server.js` + Developer tab) — an OpenAI-/Anthropic-compatible HTTP surface in front of `@qvac/sdk`'s `completion()`/`embed()`, so any IDE or tool can use your local model. A headless variant (`qvac serve`, `src/cli-serve.ts`) runs the same server with no GUI, for servers/CI. |
| **Pears Stack / P2P** | The Marketplace tab (`/marketplace`) — Hyperswarm DHT provider discovery (`startQVACProvider`/`loadModel({ delegate })`), no central matching server; a consumer connects directly to a provider's public key and streams inference over the swarm. Payment is a WDK-signed on-chain intent (x402-style challenge → sign → verify), not a custodial billing system. See [`P2P_NETWORK_ARCHITECTURE.md`](docs/architecture/P2P_NETWORK_ARCHITECTURE.md). |

## Stack
- **Electron + React + Vite + TypeScript**, Tailwind design system (`ink`/`brand` tokens, `.ip-*` components)
- **@qvac/sdk** — on-device inference (Bare-runtime worker; llamacpp/diffusion/whisper/…) + Hyperswarm P2P delegation
- **@modelcontextprotocol/sdk** — the Intents swap MCP server (`mcp-server/`)
- **@tetherto/wdk** — non-custodial wallet & signing

## For judges — fastest path to a working demo
```bash
npm install
npm run desktop        # Vite dev server + Electron window opens
```
1. **Models tab** → pick the *smallest* model in the list (sort by Size) → **Download** → wait for 100% →
   **Load**. (Loading before the download finishes, or with < 4 GB free RAM, will hang — see the callout
   below; this is a QVAC/Bare-runtime constraint, not an app bug, and the Models page now shows real,
   persisted cache state so you can see exactly what's downloaded.)
2. **Trade Chat tab** → send a message → watch it stream token-by-token with a live "Reasoning" panel.
3. **Developer tab** → **Start Server** → copy the `curl` command shown, or point Cursor/Continue at
   `http://127.0.0.1:5230/v1` — your on-device model now answers requests exactly like OpenAI's API would.
4. **Marketplace tab** → "My Listing" to see the Hyperswarm provider-registration flow (publishes a public
   key + price to the on-chain registry), or "Browse Providers" for the consumer side.

> **Heads-up (QVAC runtime):** inference needs **> 4 GB free RAM** and the model **downloaded before loading**,
> or the Bare worker hangs and is killed at a 30 s timeout. See
> [`docs/architecture/LOCAL_MODEL_SERVER.md`](docs/architecture/LOCAL_MODEL_SERVER.md) §0.

Other entry points:
```bash
npm run dev             # renderer only (browser, mocked backend)
npm run serve            # headless qvac serve daemon (node src/cli-serve.ts) — no GUI
```
> Note: `npm run cli` and `npm run server` are pre-existing scripts left over from early scaffolding and are
> currently non-functional (`cli` expects a `tsc`-emitted `dist/cli.js` that the build config never produces;
> `server` shells out to `tsx`, which isn't an installed dependency). `npm run serve` is the real, verified
> headless entry point.

## Local Server (expose models to other tools)
Developer tab → **Start Server** → `http://127.0.0.1:5230`. Then point any tool at it:
```bash
# OpenAI-compatible
curl http://localhost:5230/v1/models
curl -X POST http://localhost:5230/v1/chat/completions \
  -H "Authorization: Bearer <your-key>" -H "Content-Type: application/json" \
  -d '{"model":"<id>","messages":[{"role":"user","content":"hi"}]}'
```
Anthropic-compatible `/v1/messages` and `/v1/embeddings` are also served. Cursor needs a public HTTPS tunnel
(built-in Cloudflare option); Continue/Cline/Zed/Claude Code work against localhost directly.

## Project layout
```
electron/           Electron main + preload; local-server/ (OpenAI/Anthropic HTTP surface)
mcp-server/         Intents swap MCP server (stdio)
src/features/       chat · models · marketplace · solvers · profile · settings · developer
src/lib/            qvac-client, wallet, chains, tools/…
docs/architecture/  design & plans (see below)
```

## Docs
- [`LOCAL_MODEL_SERVER.md`](docs/architecture/LOCAL_MODEL_SERVER.md) — the local server (Mode A, shipped) + endpoint mapping + runtime gotchas
- [`LOCAL_MODEL_SERVER_MODE_B.md`](docs/architecture/LOCAL_MODEL_SERVER_MODE_B.md) — headless `qvac serve` daemon plan
- [`ROADMAP.md`](docs/architecture/ROADMAP.md) — what's next: Claude-grade chat, LM-Studio parity, settings, theme rollout
- [`landing-page/`](docs/architecture/landing-page/README.md) — marketing site plan ("Intents Studio": desktop download + mobile waitlist)
- [`FLOW_ARCHITECTURE.md`](docs/architecture/FLOW_ARCHITECTURE.md) · [`P2P_NETWORK_ARCHITECTURE.md`](docs/architecture/P2P_NETWORK_ARCHITECTURE.md)
