# Site map & content plan

> Pages and sections for Intents Studio's marketing site, with what each section needs to
> say and why it's there. Copy directions below are *directions*, not final copy — Phase 2
> in [BUILD_PHASES.md](./BUILD_PHASES.md) is where these become real sentences. Positioning
> rationale lives in [POSITIONING.md](./POSITIONING.md); read that first if a section's
> ordering looks surprising.

## v1 scope: three pages
**`/` (Home), `/download`, `/mobile`.** Everything else — docs, changelog, source, build-
from-source instructions — deep-links to GitHub instead of being rebuilt on the site. A
three-page site with one showpiece page fully realized beats a five-page site that's thin
everywhere. Add `/security` and `/changelog` as standalone pages later, once there's enough
content to justify their own URL (see "Deferred pages" at the bottom).

---

## `/` — Home

The whole story, one scroll. Order matters — see [POSITIONING.md](./POSITIONING.md) for
why the local-studio angle leads and P2P/wallet follow.

### 1. Hero
- **Kicker:** "Local-first AI studio"
- **H1 direction:** "The AI studio that runs on your machine — and, when it needs to,
  someone else's." (alt: "Your models. Your machine. Your keys.") — first half sells the
  LM-Studio-familiar angle, second half seeds the P2P/wallet story without front-loading it.
- **Subhead:** on-device inference (QVAC), a P2P compute network for when local isn't
  enough, a non-custodial wallet that can actually sign and execute — one sentence, no jargon.
- **Visual:** the Three.js centerpiece — see [VISUAL_DIRECTION.md](./VISUAL_DIRECTION.md).
  Concept: an animated node/particle network (device ↔ peers ↔ solvers), which is both "cool
  AI hero" *and* a literal, honest illustration of the P2P story paid off later on the page.
- **Primary CTA:** "Download for [detected OS]" (big button, OS auto-detected, always with
  a visible "other platforms" link below it — never hide the choice).
- **Secondary CTA:** "See it on GitHub" or "60-second demo" (short screen-capture loop of
  Chat + Local Server tab, autoplay muted, not another 3D scene — keep the perf budget for
  one big WebGL moment).
- **Trust strip:** small row — "Open source" · "No account required" · "Runs offline" ·
  "Non-custodial."

### 2. How it works (3–4 steps)
1. Install & launch — no signup, no cloud API key.
2. Load a model — pick a local one, or borrow the P2P network when yours isn't enough.
3. Chat, or plug it into your IDE — same model, same server, over OpenAI-/Anthropic-
   compatible HTTP.
4. Run an intent — swap, DeFi, cross-chain — you approve every signature.
Visual: a connected step-line, scroll-reveals each step (Framer Motion, cheap — not WebGL).

### 3. Features — two pillars (not a flat grid)
Exactly the table in [POSITIONING.md](./POSITIONING.md#two-pillar-structure). Rendered as
two clearly labeled columns/sections: **"A real local AI studio"** and **"Decentralized by
default."** Each pillar gets its own short intro line before its bullets, so neither reads
as an afterthought to the other.

### 4. Local Server / IDE integration (deep dive on Pillar A's sharpest feature)
- Headline direction: "Your local model, everywhere you code."
- Explain: the Developer tab starts an OpenAI-/Anthropic-compatible HTTP server
  (`http://127.0.0.1:5230`); point any compatible tool at it.
- Logo row of compatible tools: Cursor, Continue, Cline, Zed, Claude Code, Antigravity.
- A real, copy-pasteable snippet (reuse README's exact curl examples verbatim — they're
  already correct and specific):
  ```bash
  curl http://localhost:5230/v1/models
  curl -X POST http://localhost:5230/v1/chat/completions \
    -H "Authorization: Bearer <your-key>" -H "Content-Type: application/json" \
    -d '{"model":"<id>","messages":[{"role":"user","content":"hi"}]}'
  ```
- One line on the Cursor caveat: needs a public HTTPS tunnel (built-in Cloudflare option);
  Continue/Cline/Zed/Claude Code work against localhost directly. Don't bury this — it's
  the kind of detail that saves someone a support question.

### 5. P2P Network (deep dive on Pillar B's sharpest feature)
- Headline direction: "Compute isn't capped by your laptop."
- Explain provider/light-client roles in plain language: run a model, or borrow one running
  on someone else's machine, paid per token via the wallet, no account, no central server.
- This is the natural home for a secondary, smaller Three.js/animated moment — the same
  node-network visual from the hero, now doing real explanatory work (a request routing
  from your device to a peer and back). See [VISUAL_DIRECTION.md](./VISUAL_DIRECTION.md).
- **Copy here is gated on confirming current shipped state** — see
  [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md) and the honesty guardrails in
  [POSITIONING.md](./POSITIONING.md#honesty-guardrails-for-copy-phase-2-when-real-sentences-get-written).

### 6. Security & trust
Answers the question a crypto-literate visitor asks before installing anything wallet-
adjacent:
- Non-custodial — keys generated and stored locally, never transmitted.
- Every signature requires explicit approval — no silent transactions.
- Open source — link to GitHub.
- Checksummed downloads (SHA-256) — link to `/download`'s verification section.
- Code-signing status — say plainly what's signed and what isn't yet (see
  [DOWNLOAD_MECHANISM.md](./DOWNLOAD_MECHANISM.md)); a project this transparent about its
  wallet handling earns more trust being upfront about an unsigned Windows build than by
  staying quiet about it.

### 7. Download (short, teaser-weight — full matrix lives on `/download`)
OS-detected big CTA + version number + "All platforms, checksums & release notes →"
linking to `/download`.

### 8. Mobile — coming soon (teaser, links to `/mobile`)
- Headline direction: "Intents Studio, in your pocket."
- One static mockup or short loop, 2 bullets on what's coming (same local-first agent,
  QVAC on-device via Expo — see `docs/qvac_docs/tutorials_expo.md`), "Notify me" email
  field inline *and* a link to the full `/mobile` page.

### 9. Footer
- **Product:** Features · Download · Local Server · Mobile
- **Resources:** GitHub · Docs · Security (once `/security` exists)
- **Community:** whichever of Discord/X/Telegram actually exist — see
  [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md); don't list a channel that isn't live
- **Legal:** Privacy Policy, Terms — needed even minimally once the site collects waitlist
  emails
- Small print: "Open source. Non-custodial. Your keys, your model, your machine."

---

## `/download`

- Version + release date, pulled from GitHub Releases at build time (see
  [DOWNLOAD_MECHANISM.md](./DOWNLOAD_MECHANISM.md)).
- Per-OS cards, each platform explicit (never just "Download"):
  - macOS — Apple Silicon (arm64), Intel (x64)
  - Windows — x64 installer (.exe)
  - Linux — AppImage, .deb
- Each card: file size, SHA-256 (copy button), "Verify this download" link.
- **"Having trouble installing?"** accordion, one per OS — the unsigned-installer walkthrough.
  Full content plan in [DOWNLOAD_MECHANISM.md](./DOWNLOAD_MECHANISM.md); this page just
  needs the accordion slots.
- System requirements: >4 GB free RAM (per README's runtime heads-up), supported OS versions.
- Link out: full release notes (GitHub Releases), build-from-source instructions (GitHub
  README) for anyone who wants to skip the binary entirely.

## `/mobile`

- Full-width mockup/screenshot gallery or a looping demo video.
- What's the same: local-first, on-device inference, non-custodial wallet.
- What's different: built on QVAC's Expo/mobile support — one line on what that means
  in practice (no jargon dump).
- Waitlist form → stores an email (see [BUILD_PHASES.md](./BUILD_PHASES.md) Phase 5 for
  the tool choice).
- Only include a timeline/quarter if there's a real one to commit to — otherwise "coming
  soon" stands on its own; a fake date erodes trust faster than no date at all.
- Optional FAQ: "Will it need my seed phrase?" / "Does it run models on-device too?" / "iOS
  and Android both?" — answer what's actually decided, mark the rest TBD honestly.

---

## Deferred pages (not v1)
- **`/security`** — split out of Home's security section once there's more to say (audit
  reports, code-signing fully live, a bug-bounty program). Until then it's a section, not
  a page — a standalone page with three bullets looks thin and undermines the trust story
  it's meant to build.
- **`/changelog`** — link to GitHub Releases directly for now; build a real changelog page
  only if GitHub's release notes formatting stops being good enough.
- **`/press` / brand kit** — once there's press interest or partners asking for assets.
