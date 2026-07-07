# Mode B — Headless `qvac serve` (Standalone Inference Daemon)

> Companion to [`LOCAL_MODEL_SERVER.md`](./LOCAL_MODEL_SERVER.md) §4. Mode A is the in-Electron toggle that
> exposes the model already loaded in the desktop app. **Mode B is the GUI-less daemon**: it runs on a
> server, cloud VM, or CI box with **no Electron window**, loads its own QVAC models, and serves the exact
> same OpenAI-/Anthropic-compatible `/v1/*` surface — the equivalent of LM Studio's `lms server start` /
> `llmster` headless daemon.
>
> It is also the natural home for the **QVAC P2P provider role** (`scripts/start-provider.mjs` today), so one
> `qvac serve --provider` process can simultaneously (a) serve local/LAN tools over HTTP and (b) sell compute
> on the DHT / Intents marketplace.

---

## 0. Implementation status (B2 minimum ✅ shipped)

`src/cli-serve.ts` implements the B2 milestone from §10 below:

| Item | Status |
|---|---|
| Reuses `electron/local-server/server.js` unmodified via the injected-engine port | ✅ — proves out §2's design goal directly: the port already existed by construction, not as a retrofit |
| `--model`, `--host`, `--port`, `--api-key` flags | ✅ |
| `/v1/models`, `/v1/chat/completions` (stream + non-stream), `/v1/messages`, `/v1/embeddings` | ✅ (inherited from `server.js` — identical wire contract to Mode A) |
| Eager SDK/registry warm-up at boot (so `/v1/models` has data before any completion runs) | ✅ |
| Graceful SIGINT/SIGTERM → unload model → `server.stop()` | ✅ implemented, **not live-fire-tested** — Windows doesn't deliver POSIX signals via an external `kill` the way Ctrl+C does; needs a real terminal check |
| Run mechanism | `node src/cli-serve.ts` directly — Node 22.18+/23.6+/24 strips basic TS syntax natively, no build step |
| `--provider` (DHT/marketplace composition), `--idle-ttl`/`--max-loaded` (LRU), `--daemon`, config file, `qvac` subcommand restructuring (`chat`/`get`/`ls`/`provider`) | ❌ not built — still the plan below |
| Multi-model concurrent residency | ❌ — one resident model at a time, same simplification as Mode A |

**Why not wired through the existing `cli`/`server` npm scripts:** neither actually works today. `npm run cli` expects `dist/cli.js`, which `tsc -b` never emits (`tsconfig.app.json` has `noEmit: true` over all of `src/`) — there is no `dist/cli.js` on disk. `npm run server` shells out to `tsx`, which is not an installed dependency (`node_modules/.bin` has no `tsx`). Both were verified broken before choosing the `node src/cli-serve.ts` path instead.

**Live verification performed:** started the real process (no fake engine), confirmed boot log shows the QVAC registry loading (750 models), hit `GET /health` and `GET /v1/models` over actual HTTP, confirmed the model-list filter (text-only, no tts/diffusion/mmproj) and `401` on an unauthenticated `POST /v1/chat/completions` — both identical to Mode A's behavior, as expected since it's the same `server.js`.

---

## 1. When Mode B is used

| Scenario | Why Mode B, not Mode A |
|---|---|
| Dedicated GPU box / home server exposing models to the LAN | No desktop GUI running; needs to survive reboots |
| Cloud VM (the "compute muscle" provider node) | Headless; runs as a service; announces on the DHT |
| CI / scripted eval pipelines | Ephemeral, config-driven, no clicks |
| Powering the P2P **provider** side of the marketplace | Publishes `[publicKey, modelId, price]` to the registry (`FLOW_ARCHITECTURE.md` Phase 3) |
| Multiple external tools on one machine sharing one model server | Central daemon vs. per-app Electron instance |

Mode A and Mode B are **the same wire contract** — a tool configured against `http://host:5230/v1` cannot
tell which one it's talking to. The only differences are *lifecycle* (daemon vs. app toggle) and *where model
state lives* (its own process vs. shared with the desktop UI).

---

## 2. Single-source the wire logic — the `QvacEngine` port

The #1 rule: **do not re-implement the OpenAI/Anthropic translation twice.** Both modes import one
transport-agnostic adapter core. The only thing that differs between them is *how QVAC is driven*, so we
inject that behind a narrow interface (a "port").

```
src/lib/inference-server/            ← NEW, framework-neutral TypeScript, no Electron imports
  ├─ router.ts        createInferenceRouter(engine, opts) → (req,res) handler for /v1/*
  ├─ openai.ts        /v1/models, /v1/chat/completions, /v1/completions, /v1/embeddings
  ├─ anthropic.ts     /v1/messages
  ├─ sse.ts           SSE framing helpers (OpenAI chunk + Anthropic event sequences)
  ├─ mapping.ts       QVAC completion events  ⇄  OpenAI/Anthropic deltas   (from LOCAL_MODEL_SERVER.md §5)
  └─ engine.ts        interface QvacEngine  (the port)
```

```ts
// engine.ts — the seam between "wire format" and "how QVAC runs"
export interface QvacEngine {
  listModels(): Promise<Array<{ id: string; origin: 'local' | `p2p:${string}`; size?: number; addon?: string }>>;
  resolveModel(name: string): Promise<string>;           // name → modelId; JIT-load if absent; throw ModelNotFound
  completion(p: CompletionParams): CompletionRun;         // streaming events + .final  (native QVAC shape)
  embeddings(p: EmbeddingParams): Promise<number[][]>;
  onLog?(cb: (e: { level: string; msg: string; data?: unknown }) => void): void;
}
```

- **Mode A** supplies an engine backed by the shared model state in `electron/main.js` (`activeQvacModelId`,
  the existing `sdk.completion(...)` loop) and forwards `onLog` to the `qvac-status` IPC channel.
- **Mode B** supplies an engine that talks to `@qvac/sdk` **directly** (`loadModel` / `completion` /
  `unloadModel`), maintains its own multi-model residency table, and forwards `onLog` to stdout/pino.

> **Build reality:** the core is TS under `src/` (built by the existing `tsc -b`). Mode B (`src/server.ts` /
> `src/cli.ts`) imports it directly. `electron/main.js` is plain ESM loaded from source, so Mode A imports the
> **compiled** core from `dist/lib/inference-server/`. Ensuring `tsc -b` emits that path (it currently
> `noEmit`s for the app bundle) is an **open build decision** — see §12. Interim option: Mode A keeps its
> inline mapping and only Mode B uses the shared core, then converge.

---

## 3. CLI design — `qvac serve`

Today `package.json` has `"bin": { "qvac": "./dist/cli.js" }` and a `"server": "tsx src/server.ts"` script,
and `src/cli.ts` is an interactive REPL. Restructure the bin into **subcommands** (keep the REPL as `qvac chat`):

```
qvac serve      [flags]     # start the headless inference daemon (Mode B)   ← this doc
qvac chat                   # existing interactive REPL (current cli.ts)
qvac get   <modelId>        # download a model (wraps scripts/pull-model.mjs → downloadAsset)
qvac ls                     # list downloaded / registry models
qvac provider [flags]       # DHT provider only (wraps scripts/start-provider.mjs)
```

### `qvac serve` flags

| Flag | Default | Purpose |
|---|---|---|
| `--model <id>[,<id>]` | none | preload one or more models at boot (else JIT on first request) |
| `--host <addr>` | `127.0.0.1` | `0.0.0.0` to expose on the network (prints a warning) |
| `--port <n>` | `5230` | listen port |
| `--api-key <key>` | auto-gen if `--host 0.0.0.0` | `Authorization: Bearer` required when set |
| `--ctx <n>` | model default | context length |
| `--gpu <backend>` | auto | `vulkan` \| `metal` \| `cuda` \| `cpu` |
| `--max-loaded <n>` | `1` | max resident models (LRU-evict beyond this) |
| `--idle-ttl <sec>` | `0` (off) | auto-unload a model after N seconds idle (QVAC idle-TTL / auto-evict) |
| `--provider` | off | **also** join the DHT via `startQVACProvider()` and publish to the registry |
| `--seed <hex>` | random | deterministic DHT identity (`QVAC_HYPERSWARM_SEED`) so the provider key is stable across restarts |
| `--price <n>` `--token <sym>` | — | marketplace listing price when `--provider` |
| `--config <path>` | `./.qvac/serve.json` | config file (flags override file) |
| `--log <level>` | `info` | `silent`\|`error`\|`info`\|`debug` |
| `--daemon` | off | detach / write pidfile |

**Config precedence:** CLI flag → env var → config file → default. Reuse the `.intent` workspace module
(`FLOW_ARCHITECTURE.md` Phase 2) for keys/network config where it overlaps.

---

## 4. Process lifecycle & daemonization

```
boot → load .qvac/serve.json + env + flags
     → getSDK() / warm QVAC runtime
     → (optional) preload --model list, reporting progress to stdout
     → (optional) startQVACProvider() + registry publish   [--provider]
     → http.listen(host, port)      → print "Reachable at http://host:port"
     → ready

signals:
  SIGINT / SIGTERM → drain in-flight completions (grace window) → unloadModel(all)
                   → stopQVACProvider() → close server → exit 0
```

- **Graceful shutdown** matters here (unlike Mode A) — a killed daemon can leak GPU/RAM if `unloadModel` never
  runs. Mirror the existing `SIGINT` handlers in `src/cli.ts` / `scripts/start-provider.mjs`.
- **Idle TTL / auto-evict** (`--idle-ttl`): unload models with no recent request to free VRAM — the headless
  analogue of LM Studio's JIT + idle unload. Next request JIT-reloads.
- **Supervision** is external and documented (see §8): `systemd`, `pm2`, Docker `restart: unless-stopped`.
  `--daemon` writes a pidfile; we do **not** build a bespoke supervisor.

---

## 5. Model management (headless specifics)

- **Preload** (`--model`) — synchronous download+load at boot so the box is warm before traffic; boot logs
  show `downloadAsset` progress (reuse `scripts/pull-model.mjs`).
- **JIT load** — a request naming an absent-but-downloaded model triggers `loadModel` on the fly
  (`modelResolver` from `LOCAL_MODEL_SERVER.md` §5.5); unknown model → OpenAI-style `404 model_not_found`.
- **Multi-model residency** (`--max-loaded`) — hold N models; **LRU-evict** the least-recently-used when a
  new one is requested and RAM/VRAM would overflow. `/v1/models` reports which are resident.
- **`qvac get` / `qvac ls`** — pre-stage weights and inspect what's on disk vs. the SDK registry.
- **Sharded models** — respect QVAC shard/fileset progress events already handled in `electron/main.js`.

---

## 6. HTTP surface

Identical to Mode A (§3 of the main doc): `/v1/models`, `/v1/chat/completions`, `/v1/completions`,
`/v1/embeddings`, `/v1/messages`, `/health`. Headless adds operational endpoints:

- `GET /metrics` — Prometheus text: requests, tokens, tok/s, resident models, VRAM, queue depth.
- `GET /health` / `GET /v1/health` — liveness + readiness (models loaded? provider connected?).
- Optional `GET /api/v0/models` — native view with `origin` (`local` vs `p2p:<key>`), engine, size, addon.

Because a headless box will often serve concurrent clients, add a **request queue / concurrency limit**
(`--max-concurrency`) — a single QVAC runtime should not be hit by unbounded parallel `completion()` calls.

---

## 7. Composition with the P2P provider role (`--provider`)

This is what makes Mode B strategically important — it is the **provider node** in
`P2P_NETWORK_ARCHITECTURE.md`. One process, two audiences:

```
                 ┌─────────────── qvac serve --provider ───────────────┐
 LAN tools ──────▶  HTTP /v1/*  (OpenAI/Anthropic)                      │
 (Continue…)     │        │                                            │
                 │        └──► shared QvacEngine ◄──┐                   │
 DHT consumers ──▶  startQVACProvider() (Hyperswarm)┘                   │
 (other agents)  │        │                                            │
                 │        └──► publish [publicKey, modelId, price] ─────┼──► Intents Registry (smart contract)
                 └─────────────────────────────────────────────────────┘
```

- On `--provider`: after HTTP is up, call `sdk.startQVACProvider({ firewall? })` (already proven in
  `electron/main.js` `p2p-start-provider`), print the 64-char public key, and — with `--price/--token` — sign
  and publish the listing to the registry (marketplace flow, `FLOW_ARCHITECTURE.md` Phase 3).
- **Deterministic identity:** `--seed` → `QVAC_HYPERSWARM_SEED` so the provider key (and thus its registry
  listing) survives restarts — essential for a stable marketplace presence.
- **Firewall:** pass QVAC `firewall: { mode:'allow'|'deny', publicKeys:[] }` to gate which DHT consumers may
  delegate — the paid-compute equivalent of the HTTP API key.
- **Reverse passthrough is possible too:** a Mode B box with **no local weights** could itself resolve its
  active model via a *delegate*, making it an HTTP→DHT gateway. Out of scope for v1 but the engine port allows it.

---

## 8. Security & deployment (network-exposed box)

A headless server is far more likely to bind `0.0.0.0`, so security is stricter than Mode A:

| Concern | Plan |
|---|---|
| Auth | `--api-key` **required** whenever `--host 0.0.0.0`; refuse to start on `0.0.0.0` without one unless `--insecure` |
| TLS | terminate at a reverse proxy (Caddy/nginx) — document, don't build TLS into the daemon (also gives Cursor its public HTTPS) |
| Rate limiting / abuse | `--max-concurrency` + optional per-key request cap; return `429` on overflow |
| DHT abuse (provider) | QVAC firewall allowlist + registry price gate + per-key budget |
| Secrets | API key + `--seed` from env/`.qvac`/`.intent`, never CLI history in shared shells |

**Deployment recipes to ship in docs:**

- **Docker** — base image with the QVAC native binary + GPU passthrough; `CMD ["qvac","serve","--host","0.0.0.0","--model","LLAMA_3_2_1B_INST_Q4_0"]`; `restart: unless-stopped`; volume for the model cache.
- **systemd** — unit with `Restart=always`, `EnvironmentFile=/etc/qvac/serve.env`, `ExecStop` sends SIGTERM for graceful unload.
- **Cloud VM (provider)** — `qvac serve --provider --host 0.0.0.0 --seed $SEED --price 0.5 --token USDT` behind Caddy; open only the proxy port.
- **CI** — `qvac serve --model … &` then run evals against `http://localhost:5230/v1`; kill on teardown.

System requirements follow `docs/qvac_docs/system-requirements.md` (GPU accel: Vulkan/Metal/CUDA per the P2P doc).

---

## 9. Observability

- Structured logs (pino/JSON) at `--log` level; the `QvacEngine.onLog` port carries the same events Mode A
  sends to `qvac-status`, so log semantics match across modes.
- Per-request line: model, origin (`local`/`p2p`), prompt/comp tokens, tok/s, latency, client (API-key label).
- `/metrics` for Prometheus; `/health` for load balancers and the marketplace uptime pinger.

---

## 10. Roadmap (Mode B)

**B1 — Extract shared core.** Create `src/lib/inference-server/*` and the `QvacEngine` port; port the mapping
tables from `LOCAL_MODEL_SERVER.md` §5. Unit-test mapping with recorded QVAC event fixtures.

**B2 — `qvac serve` minimum.** Replace `src/server.ts`'s bespoke routes with `createInferenceRouter(engine)`;
a direct-`@qvac/sdk` engine; `--model/--host/--port`; `/v1/models` + `/v1/chat/completions` (stream + not).
**Validate with Continue/curl** against `http://localhost:5230/v1`.

**B3 — Lifecycle & model mgmt.** Graceful shutdown, `--idle-ttl`, `--max-loaded` LRU, JIT loader, `qvac get/ls`.

**B4 — Full surface + ops.** `/v1/messages`, `/v1/embeddings`, `/v1/completions`, API key, `--max-concurrency`,
`/metrics`, `/health`. **Validate Claude Code** via `ANTHROPIC_BASE_URL`.

**B5 — Provider composition.** `--provider` → `startQVACProvider` + `--seed` + firewall + registry publish
(`--price/--token`); fold in `scripts/start-provider.mjs`.

**B6 — Packaging.** CLI subcommand router, `bin` build, Dockerfile, systemd unit, docs recipes; converge Mode A
onto the compiled shared core (retire its inline mapping).

**Files:** new `src/lib/inference-server/*`; rewrite `src/server.ts`; restructure `src/cli.ts` into a
subcommand router; fold `scripts/start-provider.mjs` + `scripts/pull-model.mjs` into `qvac provider`/`qvac get`;
`package.json` (`bin`, `serve` script, subcommands); `Dockerfile` + `deploy/` recipes; later `electron/main.js`
imports the compiled core.

---

## 11. Mode A vs Mode B (quick reference)

| | **Mode A (Electron)** | **Mode B (`qvac serve`)** |
|---|---|---|
| Trigger | UI "Start Local Server" toggle | CLI / service |
| Model state | shared with desktop app | own residency table |
| Lifecycle | tied to app window | daemon (systemd/pm2/Docker) |
| Bind default | `127.0.0.1` | `127.0.0.1`, often `0.0.0.0` |
| P2P provider | possible via UI | first-class (`--provider`) |
| Wire contract | **identical** `/v1/*` | **identical** `/v1/*` |
| Shared code | `src/lib/inference-server` (compiled) | `src/lib/inference-server` (source) |

---

## 12. Open decisions (Mode B)

1. **Shared-core build path** — make `tsc -b` emit `dist/lib/inference-server/` for Electron to import, vs. keep
   Mode A's inline mapping until B6. (Affects when the two modes truly converge.)
2. **Runtime for the daemon** — ship `qvac serve` as compiled JS (`dist/`) run by Node, or keep `tsx` for dev
   and compile only for release? Native QVAC binary must be resolvable in both.
3. **Concurrency model** — single QVAC runtime with a request queue, vs. a small worker pool of runtimes
   (higher throughput, more VRAM). Start with queue + `--max-concurrency=1`, revisit.
4. **HTTP framework** — reuse Express (already a dep via `src/server.ts`) for Mode B, while Mode A stays on
   Node `http` inside Electron — both behind the same router factory.
5. **Provider gating** — is HTTP `--api-key` enough, or do paid `--provider` boxes always require the QVAC
   firewall allowlist + registry price? Proposed: require both when `--provider` + `--host 0.0.0.0`.
