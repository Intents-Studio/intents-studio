# Intents Studio — marketing site

Public marketing site for the desktop app. Separate from the Electron app's codebase and
UI — a standalone React SPA (Vite + React + TypeScript + Tailwind). Plan and rationale
live in [`../docs/architecture/landing-page/`](../docs/architecture/landing-page/README.md)
in the main repo; read that first before changing structure or positioning.

## Run

```bash
npm install
npm run dev      # http://localhost:5190
npm run build    # type-check + production build to dist/
```

## Structure
- `src/pages/` — routed pages: `Home`, `Download`, `Mobile`, `Legal` (Privacy/Terms)
- `src/components/sections/` — Home's page sections, one file each
- `src/components/hero/` — the Three.js network visualization (lazy-loaded island, see
  `HeroVisual.tsx` for the WebGL/reduced-motion fallback logic)
- `src/components/layout/` — Header/Footer
- `src/components/ui/` — small reusable primitives (buttons, cards, code blocks, reveal
  animation wrapper)
- `src/lib/os-detect.ts` — client-side OS detection for the download CTA
- `src/lib/releases.ts` — **placeholder** release/download data. There's no
  electron-builder config or GitHub Releases pipeline yet (see
  `../docs/architecture/landing-page/DOWNLOAD_MECHANISM.md`, Phase 0). Replace this file
  with a build-time fetch of the GitHub Releases API once that pipeline exists — the
  `Release`/`ReleaseAsset` shape is designed to match what that fetch would return, so no
  component should need to change.

## Known follow-ups (not yet done)
- Real release data (see above).
- Waitlist form has no backend yet — see `BUILD_PHASES.md` Phase 5 for the intended
  Formspree/serverless wiring. Submitting currently only updates local UI state.
- The Three.js hero chunk is ~235 KB gzipped, lazy-loaded and off the critical path, but
  not yet Lighthouse-audited — see `VISUAL_DIRECTION.md`'s perf budget for the intended pass.
- No analytics wired yet (Plausible recommended, see `TECH_DECISIONS.md`).
- Privacy/Terms pages are honest placeholders pending real legal review.
