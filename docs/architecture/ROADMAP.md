# Product Roadmap — Toward a Claude-grade, LM-Studio-class local agent

> Where we're going next. Three tracks: **(A)** roll the new design system across every page,
> **(B)** rebuild the chat into a Claude-grade agent surface, **(C)** reach LM-Studio-class local-model UX —
> plus a real **Settings** system to back it all. Grounded in the current code
> (`src/features/*`, `electron/local-server/`, `src/lib/qvac-client.ts`).

## Where we are (shipped)
- **Design system:** ink-blue + purple/blue brand tokens and an `.ip-*` component layer (`src/index.css`), Tailwind `brand`/`ink` palettes (`tailwind.config.js`).
- **Developer / Local Server tab:** OpenAI-/Anthropic-compatible server (`electron/local-server/server.js`) with a model picker, tunnel, and log — see [`LOCAL_MODEL_SERVER.md`](./LOCAL_MODEL_SERVER.md).
- **Sidebar** rebuilt to the new identity; legacy orange accent swept to brand purple app-wide.

The design tokens exist but **only the Developer tab and Sidebar fully use them**. Every other page is still hand-rolled `gray-*` markup that was only color-swept. That's the first track.

---

## Track A — Roll the design system across every page ✅ shipped

Every page now uses the `.ip-*` primitives and `ink`/`brand` tokens — zero raw `gray-*`/legacy-accent classes remain anywhere in `src/features/`.

| Page | File | Status |
|---|---|---|
| **Chat** | `features/chat/ChatFeed.tsx` | done — Track B |
| **Models** | `features/models/ModelsDashboard.tsx` | ✅ re-themed, responsive, per-model load config (Track C) |
| **Marketplace** | `features/marketplace/MarketplaceDashboard.tsx` | ✅ re-themed (cyan folded into brand2/blue), responsive |
| **Solvers** | `features/solvers/SolversDashboard.tsx` | ✅ re-themed, table wrapped in `overflow-x-auto` for narrow windows |
| **Profile** | `features/profile/ProfileDashboard.tsx` | ✅ re-themed, responsive |
| **Settings** | `features/settings/SettingsDashboard.tsx` | done — Track D |
| **History** | now a redirect into the Chat rail | done — Track B |

**Shared shell — done:** `Sidebar.tsx` is now a responsive slide-in drawer below `lg` (fixed mobile top bar + hamburger + backdrop, unchanged static sidebar at `lg+`); `App.tsx`'s main area reserves space for it and gets `min-w-0` so wide content can't force horizontal page overflow; command palette shipped (Track D). **Not done:** a dedicated shared page-header component and empty-state component (each page still writes its own header markup — low-risk duplication, not a correctness issue).

**Also fixed while doing this pass:** `text-ink-100/200/300` were used throughout Chat/Developer/Settings but were never defined in the Tailwind config (`ink` stopped at 400) — Tailwind silently drops unknown utilities rather than erroring, so those elements had no text color applied. Extended the ink scale to a complete 950→50 ramp in both themes.

---

## Track B — Chat → Claude-grade agent surface

Today `ChatFeed.tsx` is a single `useState` array with plain-text bubbles, no streaming, a bare `<select>` + `<input>`, and no history. Target a Claude-desktop-class experience.

### B1 — Rendering & streaming
- **Markdown + syntax-highlighted code blocks** with a per-block **Copy** button (they already ship `react-markdown`; add a code renderer). Tables, lists, links, KaTeX optional.
- **Token streaming** in the UI. The plumbing already exists — `electron/main.js` emits `qvac-token` / `qvac-thinking` / `qvac-stream-done`. Wire `ChatFeed` to append deltas live instead of awaiting the whole `qvacChat` result.
- **Collapsible reasoning** ("thinking") block that fills from `qvac-thinking` as it streams — replace the static `<details>` with a live, auto-expanding-then-collapsing panel (Claude's "thinking" affordance).
- **Tool-execution blocks** already exist conceptually — promote them to first-class cards with status stripes (running/paused/done), argument JSON, and result, styled on `ip-card`. Keep the WDK signature-gate flow.

### B2 — Conversation UX
- **Multi-conversation history**: a left rail of past chats, persisted (localStorage now, SQLite later), with rename/delete/pin. Wire the existing **History** route to this.
- **Message actions** on hover: copy, **regenerate**, edit-and-resend, delete, thumbs up/down.
- **Stop generation** button (the backend already exposes `cancel-inference` + `requestId` via `onInferenceStarted`).
- **Composer upgrades**: multiline auto-grow textarea, `Enter` to send / `Shift+Enter` newline, slash-commands, `@`-mentions for models/tools, attachment button (images → multimodal later), token counter.
- **Model + route selector** as a proper dropdown in the composer (local model name, or Auto/Local/P2P), showing the active model and tok/s live.
- **Scroll affordances**: auto-scroll with a "jump to latest" pill, and streaming that doesn't fight manual scroll-up.

### B3 — Agent depth
- **System-prompt presets** ("DeFi analyst", "Coding", "General") selectable per conversation.
- **Artifacts panel** (Claude-style) for long code/markdown the model produces — render beside the thread.
- **Persistent chat history to the model** (multi-turn context) — currently each `qvacChat` call is stateless; pass prior turns.

---

## Track C — LM-Studio-class local-model UX

LM Studio's strengths we don't have yet, mapped to our stack:

| LM Studio capability | Status |
|---|---|
| In-app **chat with the loaded model** | ✅ Track B |
| **Per-model load config** (context length, GPU offload, device) | ✅ `src/lib/modelConfigs.ts` + gear panel per model row in `ModelsDashboard`, threaded through `loadModel`'s `modelConfig` |
| **Generation params** (temp, top_p, top_k, seed, penalties) | ✅ mapped 1:1 onto QVAC's `generationParams` in the server for both OpenAI and Anthropic endpoints |
| **Download manager** (queue, pause/resume/cancel, progress) | `ModelsDashboard` has pause/resume/cancel; ✅ global `DownloadTray` shows progress from any page. Not done: speed/ETA |
| **Structured output / JSON schema** | ✅ `response_format` passes straight through to QVAC's `responseFormat` (server-side only — not yet exposed in the Chat composer) |
| **Embeddings playground** | ✅ real `/v1/embeddings` (via `sdk.embed()`, its own model-residency cache so it never evicts the active chat model) + a playground panel in the Developer tab |
| **Server logs + reachable-at panel** | Shipped in the Developer tab; request inspector (full headers/body per call) still not done |
| **Just-in-time model load** | Server does basic JIT; mid-session swap + LRU still open (see Mode B doc) |
| **Prompt presets / templates** | Track B system-prompt presets — not done |
| **`qvac doctor`-style health** | ✅ `PreflightCard` (Phase 1) |

**Not done from this track:** request inspector, download speed/ETA, structured-output exposed in the Chat UI itself (currently server-only, reachable via curl/external tools).

---

## Track D — Settings (build the real thing)

`SettingsDashboard.tsx` today is **only** "reveal seed phrase." Rebuild it as a sectioned settings shell (left nav + panels), persisted via a typed store (`src/lib/appSettings.ts` already exists — grow it). Suggested sections & settings:

**General**
- Default landing page · Language (a `language-provider` already exists) · Startup: auto-start local server · Confirm-before-quit

**Appearance**
- Theme (Dark / Light / System — currently dark-only; a `theme-provider` + `next-themes` are already installed, so light mode is low-hanging) · Accent color · UI density (comfortable/compact) · Font size · Reduce motion

**Models & Inference**
- Default model · Models directory / cache location · Max resident models · Idle-unload TTL · Default GPU backend (Vulkan/CPU) · Default generation params (temp, top_p, max tokens, seed) · Default context length

**Local Server** (mirror/link the Developer tab)
- Default port · Bind address / "serve on local network" · API key management · CORS allowlist · Auto-start on launch · Tunnel provider (cloudflared/ngrok)

**Chat**
- Default system prompt / preset · Send on Enter vs Cmd+Enter · Stream tokens · Show reasoning by default · Persist history · Retention/auto-delete

**Wallet & Security** (keep existing)
- Reveal/backup seed (exists) · Auto-lock timeout · Require password to sign · Default network · Compute-payment budget caps (ties to P2P `FLOW_ARCHITECTURE.md` Phase 5)

**Network / P2P**
- Provider mode toggle · Deterministic seed · Firewall allow/deny keys · Default price/token

**Privacy & Data**
- Telemetry off by default · Clear cache / conversations · Export data

**Advanced / Developer**
- Log level (`QVAC_LOG_LEVEL`) · Show dev logs · Reset to defaults · Open config folder

**Keyboard shortcuts** — a bindable list (`Ctrl/Cmd-K` palette, new chat, stop, toggle server, focus composer).

---

## Appearance polish (cross-cutting)
- **Light theme** — tokens are already CSS variables; add a light token set + wire the installed `theme-provider`/`next-themes` and a Settings toggle.
- **Motion**: subtle page/route transitions (framer-motion is a dep), streaming caret, skeleton loaders on cards.
- **Empty & error states** with real copy and a primary action (never a blank panel).
- **Focus/keyboard**: visible focus rings (tokens exist), full keyboard nav, command palette.
- **Iconography & spacing** consistency via the shared header/card primitives.

---

## Track E — Public landing page (marketing web app)

A **separate** static marketing site, publicly branded **Intents Studio**, where visitors **download the
desktop app** and preview the **coming mobile app**. Not part of the Electron app. Full plan in
[`landing-page/`](./landing-page/README.md): Astro static site in `web/`, brand tokens shared with the app,
OS-detected downloads sourced from GitHub Releases (electron-builder installers), a two-pillar positioning
("local AI studio" + "decentralized P2P network"), a Three.js hero, and a mobile "coming soon" waitlist.
Details/copy/assets TBD — see [`landing-page/OPEN_QUESTIONS.md`](./landing-page/OPEN_QUESTIONS.md).

---

## Suggested phasing

**Phase 1 — Make the local model usable & safe** ✅ shipped (unblocks everything)
- `PreflightCard` (`src/components/PreflightCard.tsx`) — free-RAM/model-size check, wired into Models (replacing the old misleading total-RAM check) and Developer.
- `ChatFeed` rebuilt: live token streaming (`qvac-token`/`qvac-thinking`/`qvac-stream-done`), markdown + copyable code blocks, auto-expanding reasoning panel, stop button, auto-grow composer, quick-prompt empty state, active-model header.
- Fixed a real bug in the process: `qvacChat` was called with 3 args, silently dropping the real modality.
- Not yet done from Phase 1 scope: the composer's model "selector" is read-only (links to Models to switch) — no in-chat model switching yet, since the backend doesn't support per-message model selection.

**Phase 2 — Chat becomes Claude-grade** ✅ shipped
- `src/lib/conversations.ts` (new) — multi-thread history persisted to localStorage (pin, rename, derived titles, relative timestamps).
- History rail in `ChatFeed`: new/switch/rename/pin/delete (double-click-to-confirm), collapsible.
- Message actions: copy, edit-and-resend, regenerate (last reply only), thumbs up/down (local-only, no backend yet), delete.
- Tool-execution cards get a status-colored left border (running/paused/completed).
- Generation state is conversation-aware: streaming targets an explicitly captured conversation id (not live state), so switching threads mid-generation doesn't misdirect tokens; the composer shows a note instead of a Stop button when viewing an idle conversation while another one is generating.
- Not done: artifacts panel (deferred — large enough to warrant its own pass), thumbs up/down has no backend to record it yet.

**Phase 3 — Settings + Appearance** ✅ shipped
- **Real light theme**: `ink`/`brand`/`brand2` Tailwind colors converted to CSS-variable-backed RGB triples (`tailwind.config.js` + `src/index.css`), `darkMode: 'class'` wired to the (previously inert) `ThemeProvider`. Light ink scale inverts lightness while preserving each shade's semantic role; brand/brand2 shift one step darker at the low end for on-white legibility. Fixed 5 compound "accent-wash + light-text" JSX spots and several hardcoded (non-var) CSS classes (`.ip-chip-*`, `.ip-badge-blue`, `.ip-btn-ghost`, `.ip-switch`/`.ip-sw`) that wouldn't have re-themed otherwise.
- **Settings rebuilt** as a real sectioned shell (`src/features/settings/SettingsDashboard.tsx`) on the ink/brand system: Appearance (theme, real), Chat (send-on-enter/show-reasoning/stream-tokens, all actually wired into `ChatFeed`), Local Server (autostart + start/stop), Wallet & Security (existing seed-reveal, re-housed), Keyboard Shortcuts (real reference list). General/Models & Inference/Network & P2P/Privacy & Data/Advanced are explicit "Coming soon" cards — honest placeholders, not inert-looking controls.
- **`src/lib/preferences.ts`** (new) — the settings store backing Chat/Local-Server prefs.
- **Command palette** (`src/components/CommandPalette.tsx`, Ctrl/Cmd+K) built directly on `cmdk`'s primitive + `ip-*` tokens (the shadcn `ui/command.tsx` wrapper depends on undefined CSS variables and would render unstyled). Commands: navigate anywhere, new chat, start/stop local server, switch theme.
- Not done: per-model & generation params (needs Models-tab work, deferred to Phase 4). Models/Marketplace/Solvers/Profile have since been migrated onto the ink/brand system too (Track A) — light theme now genuinely applies app-wide.

**Phase 4 — LM-Studio parity extras** ✅ mostly shipped
- Server: `response_format` (structured output) pass-through + full generation params (top_p/top_k/seed/penalties) for both OpenAI and Anthropic endpoints.
- Real `/v1/embeddings` (`sdk.embed()`, own model-residency cache independent of the active chat model) + an Embeddings Playground panel in the Developer tab (`testLocalEmbeddings` in `qvac-client.ts`).
- Per-model load config (`src/lib/modelConfigs.ts`) — Context Size / GPU Layers / Device, persisted per model, gear panel on each Models row.
- Global `DownloadTray` (`src/components/DownloadTray.tsx`) — cross-page download visibility, mounted at the App shell root.
- Also fixed the same deprecated `modelType: 'llm'` → `'llamacpp-completion'` alias in `electron/main.js`'s main load-model path (only the local-server's JIT loader had gotten this fix before).
- Not done: request inspector, download speed/ETA, structured-output/generation-params exposed in the Chat composer itself (server-side only for now).

**Phase 5 — Mode B** ✅ B2 milestone shipped
- `src/cli-serve.ts` — headless `qvac serve` daemon. Reuses `electron/local-server/server.js` completely unmodified (it was already framework-agnostic by design — engine injected via `init()` — precisely so this would work); a new engine talks to `@qvac/sdk` directly instead of Electron's IPC/renderer state.
- Run via `node src/cli-serve.ts` — Node 22.18+/23.6+/24 strips basic TS syntax natively, so no build step. Deliberately *not* wired through the existing `cli`/`server` npm scripts: both are actually broken today (`cli` expects `dist/cli.js`, which `tsc -b` never emits since `tsconfig.app.json` is `noEmit`; `server` shells out to `tsx`, which isn't an installed dependency). Verified live: started the real process, hit `/health` and `/v1/models` over real HTTP, confirmed the model filter and 401-without-key auth match the in-Electron server exactly (same shared code).
- New `electron/local-server/server.d.ts` — ambient types for the shared module so importing it from TypeScript type-checks for real instead of falling back to implicit-any.
- Models/Marketplace/Solvers/Profile theme rollout ✅ done (Track A, ahead of schedule).
- Not done (full Mode B vision, see the Mode B doc): `--provider`/DHT composition, `--idle-ttl`/`--max-loaded` LRU, `--daemon`, config file, CLI subcommand restructuring (`qvac chat/get/ls/provider`), multi-model concurrent residency. Graceful SIGINT/SIGTERM shutdown is implemented but not live-fire-tested — Windows doesn't deliver POSIX signals the way an external `kill` implies, so this needs a real Ctrl+C check.

---

## Definition of done (per track)
- **A:** every page uses `ip-card`/`ink`/`brand`; zero raw `gray-*`/legacy accents ✅; app shell (sidebar, main content, all pages) degrades gracefully down to narrow windows ✅; one shared page header component (not done — each page still writes its own header markup).
- **B:** streams tokens, renders markdown+code, has history + message actions + stop; feels like Claude desktop.
- **C:** can load, configure, and chat with a local model, with a preflight that prevents the RAM-hang.
- **D:** Settings persists real preferences that actually change app behavior (theme, default model, server autostart).
