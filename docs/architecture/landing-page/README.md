# Intents Studio — Landing Page Plan (index)

> Public marketing site for the desktop app, now branded **Intents Studio**. Separate static
> web app, not the Electron UI. Two jobs: (1) get visitors to **download the desktop app**,
> (2) capture a **mobile waitlist**. This folder replaces the old single-file
> `docs/architecture/LANDING_PAGE.md` draft — split into focused docs so a future session
> (human or AI) can load only the piece it needs instead of one long file.

## Read order
1. **[SITE_MAP.md](./SITE_MAP.md)** — pages and section-by-section content. Start here; this was flagged as the priority.
2. **[POSITIONING.md](./POSITIONING.md)** — the sell: "local AI studio, LM Studio-familiar, but decentralized." Informs the copy in SITE_MAP.
3. **[TECH_DECISIONS.md](./TECH_DECISIONS.md)** — framework, repo location, hosting, analytics, with rationale.
4. **[DOWNLOAD_MECHANISM.md](./DOWNLOAD_MECHANISM.md)** — release pipeline (GitHub Releases + electron-builder) and the unsigned-installer problem.
5. **[VISUAL_DIRECTION.md](./VISUAL_DIRECTION.md)** — the Three.js/animation showpiece, scoped with a performance budget.
6. **[BUILD_PHASES.md](./BUILD_PHASES.md)** — phased execution plan, Phase 0 onward.
7. **[OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md)** — decisions only the user can make; nothing above is blocked on them, but they gate execution.

## Decisions locked in this pass
- **Name:** the public brand is **Intents Studio** (was "Intents Protocol Agent" in code/docs). Used throughout this folder. Whether the desktop app's `productName`/window title/package name follow suit is tracked in [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md).
- **Location:** in-repo `web/` folder, own `package.json`, not an npm workspace of the root app — see [TECH_DECISIONS.md](./TECH_DECISIONS.md#location).
- **Framework:** Astro + React islands (Three.js/animated bits only, not the whole page) — see [TECH_DECISIONS.md](./TECH_DECISIONS.md#framework).
- **Site scope for v1:** three pages — `/` (the full story), `/download`, `/mobile`. Everything else (docs, changelog, source) deep-links to GitHub rather than being rebuilt on the marketing site.
- **Positioning:** two-pillar pitch — "a real local AI studio" (LM Studio-class model management + IDE integration) *and* "decentralized by default" (P2P compute swarm + non-custodial wallet). Both get sold, not just mentioned — see [POSITIONING.md](./POSITIONING.md).

## What changed from the original draft
The original `LANDING_PAGE.md` was directionally right (Astro, `web/`, GitHub Releases, OS-detected downloads) and that's preserved. What's added/changed:
- The rename to Intents Studio, and a positioning doc that didn't exist before — the draft had no message hierarchy, just a feature list.
- The code-signing gap now has an actual plan (which cert to buy first and why), not just "plan code-signing before wide release."
- Flagged that **no electron-builder config, GitHub Actions workflow, or git remote exists yet** — the download mechanism has a Phase 0 that has to happen before any of this is live, not just "later."
- Scoped the Three.js ask to a hero + one secondary moment with an explicit perf budget, instead of an open-ended "advanced AI page," so it doesn't quietly eat the whole timeline.
