# Tech decisions

> Evaluates the open questions from the original draft. Recommendations, not just restated
> options — each has a "why," and a note on what would change the answer.

## Location
**Recommendation: in-repo `web/` folder, its own `package.json`, not an npm workspace of
the root app.**

The root app's `package.json` carries ~130 dependencies (wallet SDKs for BTC/EVM/Solana/
Aptos, Radix, chain libraries) that the marketing site has zero use for. Wiring `web/` into
an npm workspace would either drag that dependency tree into the site's install, or require
workspace-scoping discipline that buys little for a two-person-scale project. A plain
sibling folder with its own `package.json`, `node_modules`, and build gets the actual
benefit (shared brand tokens, one repo, one PR history) without the coupling cost.

Brand tokens: don't share the file live — copy the color values from
`tailwind.config.js`/`src/index.css` into `web/`'s own token file
(`web/src/styles/tokens.css`) once, documented as "manually synced with the app; revisit if
they drift often." A real shared package is overkill until there's evidence of drift pain.

Separate repo was the alternative in the draft — rejected for the same reason the draft
gave: it splits brand-token updates across two PRs in two repos for no real gain at this
scale. Revisit only if the site ever needs its own release cadence independent of app
releases (it won't, in practice — it rebuilds on every app release anyway).

## Framework
**Recommendation: Astro, with React islands for anything interactive (the Three.js hero,
scroll-triggered animation, the OS-detect download button, the waitlist form).**

The original draft already leaned Astro; confirming that's right given the new "advanced AI
page with Three.js" ask specifically. Astro's islands architecture is the actual fit here:
the page is static content (fast, good Lighthouse/SEO, cheap to host) *except* for a small
number of genuinely interactive widgets. Astro ships zero JS by default and only hydrates
the islands that opt in — so the Three.js/React Three Fiber bundle loads only for the hero
component, not the whole page. Next.js would work but has nothing to offer here: no ISR
need, no blog, no server-rendered dynamic data beyond a build-time GitHub Releases fetch —
paying Next's larger baseline JS and app-router complexity for a static marketing page is
the wrong trade.

Styling: Tailwind (same mental model as the app, easy to port the `ink`/`brand` token
approach). Animation: Framer Motion for scroll-reveals (already a dependency in the main
app, so there's existing familiarity) + React Three Fiber/drei specifically for the 3D
hero — see [VISUAL_DIRECTION.md](./VISUAL_DIRECTION.md) for how that's scoped so it doesn't
tank the perf budget.

## Hosting
**Recommendation: Cloudflare Pages.** Static Astro output, free tier comfortably covers a
marketing site, fast edge network, deploy hooks (needed for "rebuild when a new GitHub
Release publishes" — see [DOWNLOAD_MECHANISM.md](./DOWNLOAD_MECHANISM.md)), and easy custom
domain + SSL. It's also a narrative fit worth naming explicitly: a privacy/decentralization-
positioned product hosted on infrastructure that doesn't fingerprint visitors by default is
a small but real consistency signal. Vercel is an equally valid alternative if the DX
(preview deployments per PR, first-class Astro adapter) matters more than the narrative
point — either is fine technically; this is a preference call, not a technical gate. Flagged
in [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md) since it also depends on which account/org
already exists.

## Analytics
**Recommendation: Plausible (hosted).** Privacy-friendly, no cookie banner needed, zero
maintenance, cheap at this traffic scale, consistent with the "local-first, non-custodial"
positioning. Self-hosted Umami is the fallback if the user wants zero third-party vendor in
the loop at all (costs a small always-on server/container instead of a subscription) — pick
this only if "we run our own infra" is a story worth telling, not by default, since it's
strictly more ops burden for the same output.

## Domain & repo prerequisite
Not really a "tech decision" so much as a blocker worth surfacing here: there is currently
**no git remote configured** in this repo (`git remote -v` returns nothing) and **no
`.github/workflows`**. The download mechanism in
[DOWNLOAD_MECHANISM.md](./DOWNLOAD_MECHANISM.md) depends on GitHub Releases existing, which
depends on this repo being pushed somewhere. This has to happen before Phase 0 of
[BUILD_PHASES.md](./BUILD_PHASES.md) can start for real, not just before launch.
