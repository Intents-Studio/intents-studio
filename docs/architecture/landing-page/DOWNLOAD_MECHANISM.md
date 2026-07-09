# Download mechanism

> How the site finds and serves the right installer, and the actual plan for shipping
> unsigned Windows/macOS builds without scaring everyone off — not a "fix later" note.

## Current state (checked directly, not assumed)
- `electron-builder` is a devDependency, but **there is no build config anywhere** — no
  `build` key in `package.json`, no `electron-builder.yml`. It has never been run to
  produce an installer.
- **No git remote is configured** (`git remote -v` is empty) and **no `.github/workflows`**
  exists. There is no CI, and nothing is currently pushed to GitHub.
- This means the "GitHub Releases as source of truth" plan is correct in principle but has
  a real Phase 0 in front of it — see [BUILD_PHASES.md](./BUILD_PHASES.md). None of this
  is hard, but it doesn't exist yet and shouldn't be assumed away.

## Pipeline (once Phase 0 is done)
1. **electron-builder config** — add a `build` block (or `electron-builder.yml`):
   `appId`, `productName: "Intents Studio"` (pending the naming decision in
   [OPEN_QUESTIONS.md](./OPEN_QUESTIONS.md)), targets per OS (`dmg`+`zip` for mac universal/
   arm64+x64, `nsis` for Windows x64, `AppImage`+`deb` for Linux), `publish: github`.
2. **Release workflow** (`.github/workflows/release.yml`) — triggered on `v*` tag push, a
   matrix job (`windows-latest`, `macos-latest`, `ubuntu-latest`) running
   `electron-builder --publish always`. This both builds and attaches installers to a
   GitHub Release in one step — no separate upload script needed.
3. **electron-builder auto-generates** `latest.yml` / `latest-mac.yml` / `latest-linux.yml`
   alongside the installers, each with version + SHA-512 per asset — this is the same
   metadata auto-update tooling would consume later, and it's exactly what the download
   page needs too.
4. **Site fetch** — Astro build-time call to `GET /repos/<org>/<repo>/releases/latest`
   (GitHub REST API), rendering version, per-asset download URLs, and file sizes into
   static HTML. **Not** a client-side fetch on every page load — GitHub's unauthenticated
   API rate limit (60 req/hr) is shared per visitor IP, and multiple visitors behind the
   same NAT (offices, campuses) would start seeing failures. Build-time fetch avoids this
   entirely and is faster for visitors besides.
5. **Redeploy on release** — the release workflow's last step calls a Cloudflare Pages (or
   Vercel) deploy hook, so the site rebuilds and shows the new version within minutes of a
   tag going out, with no manual step.
6. **Checksums** — surface the SHA-256 (compute alongside the SHA-512 electron-builder
   already emits, or just use the SHA-512 electron-builder provides directly) per asset on
   `/download`, with a copy button and a one-line "how to verify" note
   (`shasum -a 256 <file>` / `CertUtil -hashfile <file> SHA256`).

## OS detection
Client-side `navigator.userAgentData` (with UA-string fallback for browsers that don't
support it yet) picks which button is highlighted as "recommended," but the full platform
list is always visible below it — never hide the choice behind a single ambiguous
"Download" button. This matches the original draft's instinct and doesn't need to change.

## The unsigned-installer problem (the actual plan, not a deferral)
Both Windows and macOS builds are unsigned today. This isn't cosmetic — it's the single
biggest thing standing between a visitor clicking Download and actually running the app.
The two platforms need different fixes with very different cost/benefit:

### macOS — fix this first
An unsigned, unnotarized `.app` is Gatekeeper-quarantined, and the message macOS shows
("app is damaged and can't be opened") reads as *broken*, not just *risky* — it's the worse
failure mode of the two. The fix is disproportionately cheap: an **Apple Developer Program**
membership ($99/year) enables codesigning + notarization, wired into electron-builder via
its `afterSign` notarize hook (`@electron/notarize`, well-trodden path). $99/year removes
the Gatekeeper block entirely — not "reduces the warning," *removes* it. Highest ROI item in
this whole plan; do it before worrying about Windows.

### Windows — ship unsigned at launch, with real instructions, revisit later
Unsigned `.exe` triggers SmartScreen ("Windows protected your PC"). Unlike macOS, there's
no cheap fix: an OV (Organization Validation) Authenticode cert is ~$200–400/year and still
has to *build* SmartScreen reputation over time via download volume before the warning
actually stops appearing — it doesn't disappear on day one the way notarization does. An EV
cert gets instant reputation but costs more and requires hardware-token signing, overkill
for a pre-launch product. Recommendation: **ship unsigned on Windows at launch**, and
instead of hiding that, put a short, calm, screenshotted walkthrough directly on
`/download` under a "Having trouble installing?" accordion: what SmartScreen looks like,
and the exact "More info → Run anyway" click path. Revisit OV/EV signing once there's
either budget or meaningful download volume to justify it.

### Framing this on the page
For a project this upfront about being non-custodial and open source, being equally upfront
about "here's why you'll see a security warning, and here's exactly what to click" is a
trust-builder, not an admission of weakness — it's consistent with the rest of the site's
security section (see `SITE_MAP.md`'s Security & trust section). Pair the per-OS install
help with the checksum/verify section so technically-minded visitors have a way to confirm
the binary matches what CI built, independent of code-signing.

## What this does *not* need to solve yet
Auto-update (Squirrel/`electron-updater`) is out of scope for the landing page plan — it's
an app-level concern that happens to consume the same `latest*.yml` metadata the download
page reads. Worth noting only so it's not accidentally scope-crept into this plan.
