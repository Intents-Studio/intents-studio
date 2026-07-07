# Local Model Server — Exposing QVAC Models to External Tools

> **Goal:** Add an LM Studio–style **"Local Server"** toggle to the Intents Protocol Agent so that any
> model the user has loaded (local **or** P2P-delegated over the QVAC swarm) can be consumed by external
> developer tools — **Cursor, Google Antigravity, Continue, Cline, Zed, Claude Code, VS Code Copilot**, or
> any script — through standard **OpenAI-** and **Anthropic-compatible** HTTP endpoints.

This is the "reachable at `http://127.0.0.1:1234`" experience from LM Studio, but the model behind the
endpoint is a QVAC model — which may be running **on this machine** or **delegated to a remote provider on
the DHT**. That P2P passthrough is the differentiator: no other local server can hand an external IDE a model
that is physically running on someone else's GPU.

---

## 0. Implementation status (Mode A shipped ✅)

Mode A is **implemented and running**. What exists today:

| Area | Status | Where |
|---|---|---|
| HTTP server (Node `http`, no Express) | ✅ shipped | `electron/local-server/server.js` |
| `GET /v1/models` (filtered to text LLMs + embeddings) | ✅ | `handleModels` / `includeInOpenAiList` |
| `POST /v1/chat/completions` — stream + non-stream | ✅ | `handleChatCompletions` |
| `POST /v1/completions` (legacy) | ✅ | same handler |
| `POST /v1/messages` (Anthropic) — stream + non-stream | ✅ | `handleAnthropicMessages` |
| `GET /health`, `GET /api/v0/models` (native, all modalities) | ✅ | — |
| Auth (Bearer + `x-api-key`), CORS, LAN toggle, inference mutex | ✅ | — |
| Cloudflare tunnel (spawns `cloudflared`) | ✅ | `startTunnel` |
| IPC + engine binding (shares the app's active model + `sdk.completion()`) | ✅ | `electron/main.js` `local-server-*` |
| Developer tab UI + model picker (registry, smallest-first, load/unload) | ✅ | `src/features/developer/DeveloperDashboard.tsx` |
| Client wrappers | ✅ | `src/lib/qvac-client.ts` |

**Verified:** fake-engine test suite 13/13; live `/health`, `/v1/models`, and auth (401 without key, clean 400 no-model) all pass.

### ⚠️ QVAC runtime gotchas learned in the field
- **Free RAM must be > 4 GB.** QVAC runs inference in a **Bare-runtime worker subprocess**. With < ~2 GB free the worker handshakes then **hangs allocating the model** (silently), never signals ready, and is SIGTERM'd at a fixed **30 s** `RPC_INIT_TIMEOUT_MS`. Symptom: `RPC initialization timed out … worker process may have failed to start` + `🪦 Bare worker exited post-handshake (SIGTERM)`. Once dead, the worker stays dead until app restart.
- **Download before load.** `loadModel` racing a cold multi-hundred-MB download inside the 30 s window will time out. Use the Models tab **Download → 100% → Load**.
- **Not every `addon: 'llm'` entry is loadable.** Exclude `*mmproj*` (multimodal projectors) and `*.tensors.txt` (manifests) — the model filter now does this in both the server and the picker.
- **`modelType`:** use `'llamacpp-completion'` (the `'llm'` alias is deprecated).

### Not yet done
- Real generation **verified live** (blocked only by the RAM environment above, not code).
- JIT mid-session model swap polish; Mode B headless daemon (see companion doc).

---

## 1. Why this is needed (the gap today)

The app already runs QVAC inference in two places, but **neither speaks a wire format external tools understand**:

| Where | File | Protocol | Consumable by Cursor/Antigravity? |
|---|---|---|---|
| Electron main process | `electron/main.js` → `qvac-chat` IPC | Electron IPC + custom events (`qvac-token`, `qvac-thinking`) | ❌ IPC only, in-process |
| Standalone proxy | `src/server.ts` on `:4000` | Custom JSON (`/api/completion` → `{ content, thought }`) | ❌ Non-standard shape, no streaming, no `/v1/*` |

External AI IDEs do **not** invent a protocol per backend. They assume one of two contracts:

- **OpenAI-compatible** — `GET /v1/models`, `POST /v1/chat/completions` (SSE streaming), `POST /v1/embeddings`, `POST /v1/completions`.
- **Anthropic-compatible** — `POST /v1/messages` (SSE streaming with `message_start` / `content_block_delta` / `message_stop`).

So the plan is a thin **protocol adapter server** that fronts the existing QVAC `completion()` primitive and
translates it to/from those two schemas. We are *not* re-implementing inference — we already have it in
`electron/main.js`. We are wrapping it in the shape the ecosystem expects.

---

## 2. Research — how each target tool actually connects

This drove the design. Not every tool connects the same way, and one (Cursor) has a hard constraint that
forces a tunnel.

### Cursor
- **Config:** Settings → Models → **OpenAI API** → *Override Base URL* + add a custom model whose name **exactly** matches our reported model id. Cursor also supports an **Anthropic** base-URL override.
- **Hard constraint:** Cursor **cannot talk to `localhost` or plain HTTP**. Requests are proxied through Cursor's cloud, so the base URL must be a **public HTTPS** endpoint. A tunnel (Cloudflare Tunnel / ngrok) is mandatory. Plain-HTTP or LAN URLs fail silently.
- **Gotchas:** the custom model name must exactly match the tag we return from `/v1/models` (mismatch → `Model Not Found` 404). Deselect the built-in OpenAI models or Cursor validates them all and the config looks broken. Requires **Cursor Pro**.

### Google Antigravity
- **Official stance:** curated model list (Vertex Model Garden). No universal "add custom OpenAI endpoint / BYOK" button in the base product.
- **What works in practice:**
  1. **MCP (robust path):** Antigravity has first-class **MCP** support. We expose an "inference" MCP tool (`qvac_generate`) backed by the local server, and Antigravity's agent can call the local model as a tool. This is the recommended, future-proof integration.
  2. **OpenAI-compatible custom provider (build-dependent):** some Antigravity builds accept a custom provider (`Base URL: http://localhost:PORT/v1`, any API key, model name). Our OpenAI surface makes this "just work" wherever it's available.
- **Takeaway:** ship **both** — the OpenAI endpoint *and* an MCP shim — and document MCP as the primary Antigravity route.

### Continue / Cline / Roo — VS Code & JetBrains extensions
- Native **OpenAI-compatible** provider (`apiBase` / `baseUrl` + model). Run in-editor, so **`http://localhost:PORT/v1` works directly** — no tunnel. These are the *easiest* wins and validate the OpenAI surface end-to-end.

### Zed
- Supports OpenAI-compatible providers via `language_models.openai.api_url`. Localhost works.

### Claude Code
- Respects `ANTHROPIC_BASE_URL`. Point it at our **Anthropic `/v1/messages`** surface to drive Claude Code from a local QVAC model. Localhost works.

### Summary matrix

| Tool | Protocol we serve | Localhost OK? | Needs public HTTPS tunnel? | Integration file/setting |
|---|---|---|---|---|
| **Cursor** | OpenAI (or Anthropic) | ❌ | ✅ **Yes** (Cloudflare/ngrok) | Settings → Models → OpenAI base URL |
| **Antigravity** | MCP (primary) + OpenAI | ✅ (MCP/local) | Only if a build proxies remotely | MCP config / custom provider |
| **Continue** | OpenAI | ✅ | ❌ | `~/.continue/config.json` |
| **Cline / Roo** | OpenAI | ✅ | ❌ | Provider = "OpenAI Compatible" |
| **Zed** | OpenAI | ✅ | ❌ | `settings.json` |
| **Claude Code** | Anthropic | ✅ | ❌ | `ANTHROPIC_BASE_URL` env |
| **curl / scripts** | OpenAI/Anthropic | ✅ | ❌ | — |

**Design consequence:** OpenAI + Anthropic compatibility covers ~everything; a **built-in tunnel** is a
first-class feature (not optional) purely because Cursor demands it.

---

## 3. Target compatibility surface

Mirror what the user saw in LM Studio (LM Studio API / OpenAI-compatible / Anthropic-compatible tabs):

**OpenAI-compatible**
- `GET  /v1/models` — list loaded/available models (Cursor validates against this)
- `POST /v1/chat/completions` — chat, streaming (SSE) + non-streaming
- `POST /v1/completions` — legacy text completion
- `POST /v1/embeddings` — embeddings (needs an embedding model loaded)

**Anthropic-compatible**
- `POST /v1/messages` — Messages API, streaming + non-streaming

**Native / health**
- `GET  /health` and `GET /v1/health` — status probe for the UI
- `GET  /api/v0/models` — native passthrough exposing QVAC extras (engine, size, `addon` type, modality, local-vs-P2P origin)

---

## 4. Architecture — where the server lives

Two deployment modes, **one shared adapter core** (do not fork the QVAC↔schema mapping twice):

```
                         ┌──────────────────────────────────────────────┐
                         │   Shared adapter core  (electron/local-server)│
                         │   - openaiRoutes.js   (chat/completions/embed)│
                         │   - anthropicRoutes.js (/v1/messages)         │
   external tool ──HTTP──▶   - adapters.js  (OpenAI/Anthropic ⇄ QVAC)    │
   (Cursor, Continue…)   │   - modelResolver.js (name → modelId + JIT)   │
                         └───────────────┬──────────────────────────────┘
                                         │ calls
                                         ▼
                              sdk.completion({ modelId, history,
                                    stream, captureThinking,
                                    generationParams })
                                         │
                        ┌────────────────┴─────────────────┐
                        ▼                                   ▼
                  Local weights                    P2P delegate (DHT)
                  (loadModel local)                (loadModel { delegate })
```

### Mode A — In-Electron server (primary; the LM Studio toggle)
- An HTTP server started **inside the Electron main process**, sharing the already-loaded model state
  (`activeQvacModelId`, `currentInferenceMode`, `connectedProviderKey`) and the existing streaming
  `completion()` call in `electron/main.js`.
- Toggling **"Start Local Server"** in the UI instantly exposes whatever model is loaded — including a
  **P2P-delegated** one — with zero extra model load. This is the headline UX.
- Node's built-in `http` (or a tiny router) — avoid pulling Express into the Electron main bundle.

### Mode B — Headless `qvac serve` (secondary; servers / CI / no-GUI)
- Extend the existing `src/server.ts` into `qvac serve` (add a `bin`/npm script). Loads its own model via
  the SDK and serves the **same** `/v1/*` routes by importing the shared adapter core.
- This is the equivalent of LM Studio's headless `lms server start` / `llmster` daemon path — for provider
  nodes and cloud boxes that run inference but have no Electron window.
- **Detailed design:** see [`LOCAL_MODEL_SERVER_MODE_B.md`](./LOCAL_MODEL_SERVER_MODE_B.md) — daemon lifecycle,
  the `QvacEngine` shared-core port, CLI/flags, model residency, and P2P-provider composition.

> **Refactor note:** `src/server.ts` today returns a bespoke `{ content, thought }` shape and only does
> non-streaming. It gets **replaced by the shared adapter** so both modes are byte-for-byte identical on the
> wire. The current `/api/*` routes stay as deprecated aliases during migration so the browser fallback in
> `src/lib/qvac-client.ts` keeps working.

---

## 5. Endpoint ↔ QVAC mapping (the core translation)

The QVAC completion primitive (from `electron/main.js`) is:

```js
const run = sdk.completion({
  modelId,                       // active local OR delegated model id
  history,                       // [{ role:'system'|'user'|'assistant', content }]
  stream: true,
  captureThinking: true,         // emits <think> as thinkingDelta events
  generationParams: { temp, predict }
});
for await (const ev of run.events) { /* contentDelta | thinkingDelta | completionStats | completionDone */ }
const final = await run.final;   // { contentText, thinkingText, stats }
```

### 5.1 OpenAI `POST /v1/chat/completions`

**Request mapping**

| OpenAI field | → QVAC |
|---|---|
| `model` | `modelResolver(model)` → `modelId` (JIT-load if not resident) |
| `messages[]` | `history` (roles pass through; `system` supported) |
| `temperature` | `generationParams.temp` |
| `max_tokens` / `max_completion_tokens` | `generationParams.predict` |
| `stream` | `stream` |
| `stop`, `top_p`, `seed` | mapped where QVAC supports; ignored otherwise |

**Streaming response** — translate the QVAC event loop to OpenAI SSE chunks:

| QVAC event | → OpenAI SSE (`chat.completion.chunk`) |
|---|---|
| first token | chunk with `choices[0].delta.role = "assistant"` |
| `contentDelta{ text }` | `choices[0].delta.content = text` |
| `thinkingDelta{ text }` | `choices[0].delta.reasoning_content = text` (surfaced by clients that support it; otherwise buffered into a `<think>` prefix, configurable) |
| `completionStats` | carry `tokensPerSecond`/`backendDevice` into `usage`/log |
| `completionDone` / `final` | final chunk `finish_reason="stop"` then `data: [DONE]` |

**Non-streaming** — `await run.final` → one `chat.completion` object with `choices[0].message.content = final.contentText`, `usage` derived from `final.stats`.

### 5.2 Anthropic `POST /v1/messages`

Same request→`history` mapping (`system` param → system message). Streaming emits the Anthropic event
sequence and maps `contentDelta → content_block_delta (text_delta)`; `thinkingDelta → thinking` block:

```
message_start → content_block_start → content_block_delta* → content_block_stop
             → message_delta (stop_reason) → message_stop
```

Non-streaming → `{ id, type:"message", role:"assistant", content:[{type:"text", text}], stop_reason:"end_turn", usage }`.

### 5.3 `GET /v1/models`
Build from `getModelRegistryList()` + the currently-loaded model. Each entry: `{ id, object:"model", owned_by:"qvac" }`.
The **`id` must be the value external tools type** (Cursor matches exactly). Include an optional
`origin: "local" | "p2p:<providerKey-prefix>"` field on the native `/api/v0/models` route.

### 5.4 `POST /v1/embeddings`
Requires an embedding-class model (`addon === 'embeddings'`) loaded. Map `input` → QVAC embedding call →
`{ data:[{ object:"embedding", embedding:[…], index }], model, usage }`.

### 5.5 Model resolution & JIT loading
`modelResolver(name)`:
1. If `name` equals the active `modelId` → use it.
2. Else if `name` matches a registry `modelId` and weights are present → **JIT `loadModel`** (LM Studio's "Just-in-time model loading active"), swapping the active model.
3. Else → OpenAI-style `404 { error: { code:"model_not_found" } }` so Cursor surfaces a clean error.

---

## 6. The differentiator — P2P delegate passthrough

Because `completion({ modelId })` behaves identically whether `modelId` is local or a **delegated** model
(`loadModel({ delegate:{ providerPublicKey } })` in `electron/main.js`), the local server can front a remote
model **transparently**. Cursor thinks it's talking to a local OpenAI endpoint; the tokens are actually
generated on a provider's GPU across the DHT and streamed back.

Implications to design for:
- **Compute-payment gating.** Delegated inference is metered (see `FLOW_ARCHITECTURE.md` Phase 5 — x402 / WDK pre-pay). An open local port must **not** let arbitrary local apps silently spend the user's compute. → **API key required by default** whenever the active model is a P2P delegate, and per-request/day budget caps surfaced in the UI.
- **Origin transparency.** `/api/v0/models` and the server log tag each response `local` vs `p2p:<key>` so the user always knows where inference ran.

---

## 7. Security model

Defaults mirror LM Studio, hardened for the paid-P2P case:

| Control | Default | Notes |
|---|---|---|
| Bind address | `127.0.0.1` | loopback only |
| **Serve on local network** toggle | off | binds `0.0.0.0`; shows a warning + the LAN URL (LM Studio parity) |
| Port | `5230` (configurable) | avoids Ollama `11434` / LM Studio `1234` clashes; any tool can copy-paste |
| API key | **on** when model = P2P delegate, optional for local | `Authorization: Bearer …`; generated + copyable in UI |
| CORS | allowlist | permits known IDE origins; `*` only behind the network toggle |
| Request log | on | method, model, origin (local/p2p), tokens, tok/s, latency — feeds the UI log panel |

---

## 8. Public-HTTPS tunnel (required for Cursor)

Because Cursor rejects localhost/HTTP, ship a **built-in tunnel** action:
- Spawn `cloudflared tunnel --url http://127.0.0.1:5230` (or ngrok if the user has a token), capture the
  generated `https://…` URL, and display it with a one-click **"Copy Cursor config"**.
- Because the tunnel is public, the tunnel toggle **forces the API key on** and warns the user.
- Manual fallback documented for users who prefer their own tunnel.

---

## 9. Per-tool integration recipes (ship as copy-paste cards in the UI)

**Continue** (`~/.continue/config.json`) — localhost, no tunnel:
```json
{ "models": [{ "title": "QVAC Local", "provider": "openai",
  "model": "LLAMA_3_2_1B_INST_Q4_0", "apiBase": "http://localhost:5230/v1", "apiKey": "qvac-local" }] }
```

**Cline / Roo** — Provider *OpenAI Compatible*, Base URL `http://localhost:5230/v1`, model = the id from `/v1/models`.

**Zed** (`settings.json`):
```json
{ "language_models": { "openai": { "api_url": "http://localhost:5230/v1", "available_models": [
  { "name": "LLAMA_3_2_1B_INST_Q4_0", "max_tokens": 8192 } ] } } }
```

**Claude Code** — Anthropic surface:
```bash
export ANTHROPIC_BASE_URL="http://localhost:5230"
export ANTHROPIC_API_KEY="qvac-local"
```

**Cursor** — after starting the tunnel: Settings → Models → OpenAI API → *Override Base URL* = `https://<tunnel>/v1`, add model = exact `/v1/models` id, deselect other models, Pro required.

**Antigravity** — add the `qvac_generate` MCP server (primary), or a custom OpenAI provider `http://localhost:5230/v1` where the build supports it.

---

## 10. UI — new "Developer / Local Server" tab

A feature dashboard modeled on LM Studio's Developer tab (add to `src/components/Sidebar.tsx`, new
`src/features/developer/DeveloperDashboard.tsx`):

- **Status** toggle (Running / Stopped) + `Reachable at http://127.0.0.1:5230` with copy button.
- **Loaded model** card (local vs P2P origin badge), JIT-load hint.
- **Settings:** port, API key (regenerate/copy), *Serve on local network*, CORS, tunnel start/stop + public URL.
- **Supported endpoints** list (OpenAI / Anthropic / native tabs) — parity with the LM Studio screenshot.
- **Developer log** stream (reuses the existing `qvac-status` event channel pattern).
- **Integration cards:** one-click config for Cursor / Continue / Cline / Zed / Claude Code / Antigravity.

---

## 11. Implementation roadmap

**Phase 1 — Adapter core + OpenAI surface (in-Electron)**
- `electron/local-server/adapters.js` — QVAC event loop ⇄ OpenAI chunks (stream + non-stream).
- `electron/local-server/modelResolver.js` — name→modelId, JIT load, 404s.
- `electron/local-server/httpServer.js` — Node `http`, routes `/v1/models`, `/v1/chat/completions`, `/health`.
- `electron/main.js` — IPC: `local-server-start`, `local-server-stop`, `local-server-status`, `local-server-config`; reuse `activeQvacModelId` + `completion()`.
- `src/lib/qvac-client.ts` — wrappers `startLocalServer/stopLocalServer/getServerStatus/onServerLog`.
- **Validate with Continue** (localhost, easiest end-to-end proof).

**Phase 2 — Anthropic surface + embeddings + `/completions`**
- `anthropicRoutes.js` (`/v1/messages` SSE), `/v1/embeddings`, `/v1/completions`.
- **Validate with Claude Code** (`ANTHROPIC_BASE_URL`).

**Phase 3 — Security + UI**
- API key, CORS allowlist, *Serve on local network*, request log.
- `DeveloperDashboard.tsx` + Sidebar entry + integration cards.

**Phase 4 — Tunnel + Cursor**
- Bundle/detect `cloudflared`; start/stop; public URL; force API key; "Copy Cursor config".
- **Validate with Cursor** end-to-end.

**Phase 5 — Antigravity MCP + P2P polish**
- `qvac_generate` MCP tool (extend `mcp-server/` or new `qvac-inference-mcp`) → calls the local server.
- P2P origin tags, compute-budget caps, payment-gated API key enforcement.

**Phase 6 — Headless `qvac serve`**
- Refactor `src/server.ts` onto the shared adapter; add `qvac serve` bin/script for provider/cloud nodes.

**Files touched (summary):** `electron/main.js`, new `electron/local-server/*`, `src/lib/qvac-client.ts`,
new `src/features/developer/DeveloperDashboard.tsx`, `src/components/Sidebar.tsx`, `src/server.ts` (refactor),
`mcp-server/` (MCP shim), `package.json` (`serve` script + optional tunnel dep).

---

## 12. Open decisions

1. **Default port** — proposed `5230`; confirm (or align to `1234` for LM-Studio-muscle-memory copy-paste).
2. **`reasoning_content` vs inline `<think>`** — how to surface QVAC thinking tokens to clients that don't understand a reasoning field. Proposed: configurable, default = separate `reasoning_content`, fallback to stripped/inline.
3. **JIT model swap policy** — auto-swap the active model on a new `model` name, or reject to protect an in-flight P2P session? Proposed: auto-swap for local, **reject** while a paid P2P delegate is active.
4. **Tunnel dependency** — bundle `cloudflared`, or detect + prompt to install? (bundling grows the installer).
5. **Antigravity** — commit to MCP as the supported path and treat the OpenAI-provider route as best-effort?

---

## Sources (tool-integration research)

- [Running Local AI Models in Cursor: The Complete Guide](https://themeansquare.medium.com/running-local-ai-models-in-cursor-the-complete-guide-4290fe0383fa)
- [How to Use Local Models with Cursor.ai (Ollama + LM Studio, 2026)](https://aitribune.net/how-to-use-local-models-with-cursor-ai/)
- [Use Cursor with Local LLM and LM Studio (DEV)](https://dev.to/0xkoji/use-cursor-with-local-llm-and-lm-studio-i54)
- [Can You Use Local Models (Ollama) with Antigravity? (2026)](https://agentpedia.codes/blog/antigravity-local-models-ollama-setup)
- [Calling Local LLMs from Antigravity — Ollama & LM Studio](https://antigravitylab.net/en/articles/integrations/antigravity-local-llm-ollama-lm-studio-integration-guide)
- [How to integrate Ollama MCP with Antigravity (Composio)](https://composio.dev/toolkits/ollama/framework/antigravity)
- [Running agents locally — Google Antigravity (Google AI Dev Forum)](https://discuss.ai.google.dev/t/running-agents-locally/142333)
