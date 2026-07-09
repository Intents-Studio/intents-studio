# Build phases

> Nothing here is built yet — this is the plan, per the user's request. Phase 0 exists
> because the download mechanism has real prerequisites that aren't landing-page work per
> se but block it completely; skipping straight to "build the site" would produce a
> download page with nothing real to point at.

## Phase 0 — Prerequisites (blocks the download CTA from being real)
- Push this repo to GitHub (confirm org/repo — currently no remote configured at all).
- Add electron-builder config: `productName`, `appId`, per-OS targets, `publish: github`.
- Add `.github/workflows/release.yml`: tag-triggered matrix build
  (`windows-latest`/`macos-latest`/`ubuntu-latest`) → `electron-builder --publish always`.
- Apple Developer Program enrollment ($99/yr) + wire notarization into the build
  (`afterSign` hook) — see [DOWNLOAD_MECHANISM.md](./DOWNLOAD_MECHANISM.md); this is the
  single highest-ROI item in the whole plan and has no reason to wait.
- Decide (don't just default) whether Windows ships unsigned at launch — see
  [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md).
- Cut one real tagged release (even a `v0.1.0-alpha`) to prove the pipeline end-to-end
  before building anything on the site that depends on it.

## Phase 1 — Foundation
- Scaffold `web/` (Astro + Tailwind + TypeScript), own `package.json`.
- Port brand tokens into `web/src/styles/tokens.css` (manual copy, see
  [TECH_DECISIONS.md](./TECH_DECISIONS.md#location)).
- Domain purchase/DNS + hosting project (Cloudflare Pages, see
  [TECH_DECISIONS.md](./TECH_DECISIONS.md#hosting)) pointed at `web/`.
- Static page shells: Home's section structure, `/download`, `/mobile` — layout and
  responsive scaffolding, no real copy or visuals yet.
- Wire the build-time GitHub Releases fetch (see
  [DOWNLOAD_MECHANISM.md](./DOWNLOAD_MECHANISM.md)) against the real Phase-0 release so the
  plumbing is proven before content is poured in.

## Phase 2 — Content & copy
- Real copy for every section in [SITE_MAP.md](./SITE_MAP.md), following
  [POSITIONING.md](./POSITIONING.md)'s ordering and honesty guardrails.
- **Confirm P2P feature maturity before writing that section's copy** — see
  [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md).
- Brand asset pass: "Intents Studio" logo lockup, favicon, OG/social preview image,
  screenshots or short GIFs of Chat + Developer tab for the hero/feature sections.
- Local Server section's real curl snippets (already exist verbatim in `README.md` — reuse,
  don't rewrite).

## Phase 3 — The showpiece
- Build the React Three Fiber hero (node/network visualization) as an Astro island, per
  [VISUAL_DIRECTION.md](./VISUAL_DIRECTION.md).
- Secondary P2P-section animation moment, reusing the hero's geometry/shaders.
- Scroll-reveal pass for How-it-works/features (Framer Motion).
- Lighthouse pass specifically for the hero: LCP, CLS, bundle size — fix before moving on,
  not after launch.

## Phase 4 — Download mechanism goes live
- Real per-platform download cards, OS auto-detect, checksums, "having trouble installing"
  accordions per OS (content drafted in
  [DOWNLOAD_MECHANISM.md](./DOWNLOAD_MECHANISM.md#the-unsigned-installer-problem-the-actual-plan-not-a-deferral)).
- Release → deploy-hook automation so the site rebuilds automatically on every new tag.

## Phase 5 — Mobile waitlist
- Waitlist form (Formspree or a small serverless function) wired to wherever the email list
  should actually live — tool choice depends on what's picked in
  [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md).
- Mobile mockup/teaser asset.

## Phase 6 — Launch polish
- Plausible analytics wired (or Umami, per [TECH_DECISIONS.md](./TECH_DECISIONS.md#analytics)).
- Minimal privacy policy + terms — needed once the site collects any email address.
- SEO pass: meta tags, OG image, sitemap, robots.txt.
- Cross-browser/device QA — the WebGL hero on lower-end machines and Safari specifically,
  since that's the highest-risk surface introduced by this plan.
