# Visual direction — the Three.js / animation showpiece

> Scopes the "advanced AI page with Three.js, cool animations/effects" ask into something
> concrete enough to build and bounded enough not to eat the whole timeline. The trap with
> this kind of ask is that it's open-ended by nature — this doc closes it down to a hero +
> one secondary moment, with an explicit performance budget and fallback.

## Concept: the visual *is* the P2P story, not decoration
Rather than a generic abstract particle field, the 3D piece should be a literal (if
stylized) illustration of the product: a device node, connected to peer nodes, with
requests/tokens visibly flowing between them. This does double duty — it's the "cool AI
hero" the ask wants, and it's the thing that makes the P2P pitch in
[POSITIONING.md](./POSITIONING.md) legible at a glance instead of requiring paragraph
explanation. Two moments, not more:

1. **Hero (primary)** — ambient, always-animating network of nodes with soft glow (brand
   purple→blue gradient, matching `--c-brand-*`/`--c-brand2-*` tokens), gentle mouse-
   parallax, no user interaction required to "get it." This is the one big-budget WebGL
   moment on the page.
2. **P2P Network section (secondary)** — a smaller, more literal version of the same visual
   language: one request animates from "your device" to a peer node and back, timed to a
   scroll-trigger so it plays once as the section enters view. Reuses the hero's shaders/
   geometry rather than being a second from-scratch scene — keeps the WebGL bundle from
   growing twice as much as it needs to.

Everything else on the page (How it works, feature reveals) uses CSS/Framer Motion
scroll-reveals — cheap, no WebGL, no separate perf budget to manage.

## Stack
- **React Three Fiber + drei**, mounted as a single Astro island (`client:visible` or
  `client:idle` — not `client:load`, so it doesn't compete with the hero's own text/CTA for
  first-paint budget).
- Geometry: instanced points/spheres for nodes + line/curve segments for connections
  (`drei`'s `Line`/`QuadraticBezierLine`) — cheap to animate, no need for custom shaders to
  hit the "cool" bar. Reach for a custom GLSL shader only if instanced primitives genuinely
  look flat, not by default.
- Animation: `useFrame` for ambient motion, Framer Motion (already a dependency pattern
  from the main app) or GSAP for anything scroll-triggered/sequenced.

## Performance budget (non-negotiable, not an afterthought)
A WebGL hero is the single biggest LCP/CLS risk on this page, and "cool effects" asks have
a track record of quietly becoming "why is the hero taking 4 seconds to paint." Concrete
guardrails:
- **LCP target:** the hero's headline + CTA button must paint before the 3D canvas is even
  requested — text is real DOM, not rendered inside the canvas. The 3D layer is a visual
  backdrop, never a blocker for the thing visitors actually need (the download button).
  Load the Three.js bundle after the initial paint (`client:idle`/`client:visible`).
- **Static poster fallback:** a pre-rendered static image (or CSS gradient approximation)
  of the hero scene, shown to crawlers, social-preview scrapers (OG image), and as the
  initial paint before the canvas hydrates — also the answer for `prefers-reduced-motion`
  and any device that fails WebGL feature detection.
- **Reduced motion:** honor `prefers-reduced-motion` — freeze the scene on its poster frame
  rather than force-playing ambient animation.
- **Low-end fallback:** feature-detect WebGL support; if absent, show the poster image with
  no console errors, no broken canvas.
- **Bundle size ceiling:** Three.js + R3F + drei is not free — budget and check actual
  shipped KB for the hero island in Phase 3's Lighthouse pass (see
  [BUILD_PHASES.md](./BUILD_PHASES.md)) rather than discovering it post-launch.

## What "advanced AI page" does *not* mean here
Not a separate nav-level page — folding it into Home (as the hero + one secondary moment)
keeps the primary download CTA in the same flow as the showpiece, instead of splitting
attention across a dedicated `/experience`-style page that visitors would have to
deliberately navigate to. If this direction is wrong and a standalone showcase page is
actually wanted, that's a call worth making explicitly — flagged in
[OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md).
