# Landing Page — Marketing Web App

> A separate **public marketing website** for the Intents Protocol Agent: visitors **download the desktop
> app** and preview the **coming mobile app**. This is *not* the Electron app — it's a standalone static site.
> Scope here is the skeleton and decisions; product/marketing copy and assets come later.

## Goals
1. **Primary CTA:** download the desktop app (auto-detect OS → the right installer).
2. **Secondary:** "Mobile — coming soon" with a demo/teaser + email waitlist.
3. Explain the pitch in 10 seconds: *local-first, private, decentralized AI agent for crypto intents.*
4. Fast, static, SEO-friendly, cheap to host.

## Tech (proposed)
- **Separate package** — keep the marketing site out of the Electron app. Options: a new folder `web/` (or `landing/`) in this repo, or its own repo. Recommend `web/` in-repo for now (shared brand tokens, one place).
- **Framework:** Astro (static-first, great Lighthouse, MDX for content) — or Next.js if we later want ISR/blog/dynamic release data. **Recommend Astro** for a pure marketing site.
- **Styling:** reuse the app's design language — port the `ink`/`brand` tokens and a trimmed `.ip-*` set so the site and app feel like one product. Dark-first, with the purple→blue accent.
- **Hosting:** Vercel / Netlify / Cloudflare Pages (static). Custom domain.
- **Analytics:** privacy-friendly (Plausible/Umami), consistent with the app's privacy stance.

## Page structure (single-page + a few subpages)
1. **Hero** — one-line value prop, product shot / short loop of the app (the Chat + Developer tab), primary **Download** button (OS-detected), secondary "Watch demo".
2. **How it works** — 3 steps: install → load a model (local or P2P) → run intents / plug into your IDE.
3. **Features** — local & private (QVAC on-device), decentralized compute (P2P swarm), Local Server for Cursor/Continue/etc., WDK wallet & trustless signing.
4. **Local Server section** — "use your local model in Cursor, Antigravity, Continue…" with copy-paste snippets (mirror the Developer tab integration cards).
5. **Downloads** — all platforms explicitly (macOS Apple Silicon / Intel, Windows x64, Linux), version + release notes, checksums.
6. **Mobile — coming soon** — teaser mockups, "notify me" email capture, app-store badges (disabled/"soon").
7. **Footer** — docs, GitHub, socials, security/privacy.

## Download wiring (the important bit)
- The desktop app is built with **electron-builder** (already a devDependency). CI produces per-OS installers.
- **Source of truth for downloads:** GitHub Releases. The site reads the latest release (build-time fetch, or a small `releases.json`) to render current version + per-asset links.
- **OS detection:** client-side `navigator.userAgentData` / UA sniff → highlight the matching installer, but always show the full list.
- **Checksums / signing:** publish SHA-256; plan code-signing (Windows Authenticode, macOS notarization) before wide release — surface "verified" copy.

## Mobile teaser
- Static mockups + a looping demo video; **email waitlist** (Formspree/ConvertKit/serverless function) → store leads.
- Tie into QVAC's Expo/mobile support (`docs/qvac_docs/tutorials_expo.md`) — the mobile app is a future QVAC-on-device client.

## Build/release integration (later)
- Add a `web/` build to CI; deploy on push to `main`.
- A release workflow: tag → electron-builder builds installers → GitHub Release → site auto-shows new version.
- Keep brand tokens in one shared file imported by both app and site so they never drift.

## Open questions (to fill in later)
- In-repo `web/` vs separate repo? (recommend in-repo `web/` initially)
- Astro vs Next? (recommend Astro unless we need a dynamic blog/dashboard)
- Domain, hosting, analytics vendor.
- Code-signing timeline (gates "download without scary OS warnings").
- Mobile: native vs Expo/QVAC-mobile, target stores, waitlist tool.

> Placeholder — expand with real copy, screenshots, brand assets, and the download matrix once installers and a domain exist.
