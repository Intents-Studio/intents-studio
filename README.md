# Intents Protocol Agent

A local-first, decentralized **AI agent desktop app** for crypto intents (swaps, DeFi, cross-chain) built on
the **QVAC** on-device inference SDK, an **MCP** tool server, and the **WDK** wallet. Runs models on your own
hardware or delegates to a peer over the QVAC P2P swarm — no OpenAI, no cloud bottleneck.

It also ships a **Local Server** (LM-Studio-style) that exposes your loaded model over OpenAI-/Anthropic-
compatible HTTP so external tools (Cursor, Antigravity, Continue, Cline, Zed, Claude Code) can use it.

## Stack
- **Electron + React + Vite + TypeScript**, Tailwind design system (`ink`/`brand` tokens, `.ip-*` components)
- **@qvac/sdk** — on-device inference (Bare-runtime worker; llamacpp/diffusion/whisper/…)
- **@modelcontextprotocol/sdk** — the Intents swap MCP server (`mcp-server/`)
- **@tetherto/wdk** — non-custodial wallet & signing

## Run (development)
```bash
npm install
npm run desktop        # Vite dev server + Electron (port 5175 → app)
```
Other entry points:
```bash
npm run dev            # renderer only (browser, mocked backend)
npm run server         # headless HTTP proxy (src/server.ts)
npm run cli            # QVAC CLI REPL
```

> **Heads-up (QVAC runtime):** inference needs **> 4 GB free RAM** and the model **downloaded before loading**,
> or the Bare worker hangs and is killed at a 30 s timeout. See
> [`docs/architecture/LOCAL_MODEL_SERVER.md`](docs/architecture/LOCAL_MODEL_SERVER.md) §0.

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
- [`LANDING_PAGE.md`](docs/architecture/LANDING_PAGE.md) — marketing site plan (desktop download + mobile demo)
- [`FLOW_ARCHITECTURE.md`](docs/architecture/FLOW_ARCHITECTURE.md) · [`P2P_NETWORK_ARCHITECTURE.md`](docs/architecture/P2P_NETWORK_ARCHITECTURE.md)
