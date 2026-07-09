# Open questions

> Nothing in this folder is blocked on these — the plan proceeds with the stated
> assumption in parentheses until corrected. These are the decisions only the user can
> make, surfaced explicitly instead of silently defaulted.

1. **Naming scope** — does "Intents Studio" replace the desktop app's actual identity
   (`productName` in electron-builder config, window title, `package.json` `name`) or is it
   just the public marketing brand while the code/repo keep "Intents Protocol Agent"
   internally? *(Assumption: marketing site uses Intents Studio throughout regardless;
   electron-builder's `productName` should probably match it since that's what generates
   the installer filename visitors download — but confirm before Phase 0.)*

2. **GitHub org/repo** — where does this actually get pushed? There's currently no git
   remote configured locally at all. The whole download mechanism depends on this existing.

3. **P2P feature maturity** — how much of `P2P_NETWORK_ARCHITECTURE.md` is actually
   runnable by a real user today versus still architecture/design? The roadmap shows the
   Settings/UI layer for it (provider mode, pricing, firewall keys) as not-done. This
   directly gates how confidently Phase 2 can write the P2P section's copy — see
   [POSITIONING.md](./POSITIONING.md#honesty-guardrails-for-copy-phase-2-when-real-sentences-get-written).

4. **Domain name** — already owned, or needs picking/registering?

5. **Hosting account** — existing Cloudflare/Vercel account to use, or starting fresh?
   (Recommendation stands either way — see
   [TECH_DECISIONS.md](./TECH_DECISIONS.md#hosting).)

6. **Windows code-signing budget/timeline** — confirmed OK shipping unsigned at launch with
   the install-help walkthrough (recommended), or is there budget/urgency to buy an OV/EV
   cert before launch instead?

7. **Mobile timeline** — is there a real target quarter/date to put on the `/mobile` page,
   or does it stay an undated "coming soon"? *(Assumption: undated unless given one — a
   fake date costs more trust than no date.)*

8. **Community channels** — which of Discord/X/Telegram/etc. actually exist and are live,
   for the footer? *(Assumption: none listed until confirmed, rather than linking a channel
   that doesn't exist or is dead.)*

9. **Existing brand assets** — is there already a logo/wordmark for "Intents Studio," or
   does Phase 2 need to design one from scratch?

10. **LM Studio comparison** — direct name-check ("if you've used LM Studio...") or indirect
    positioning with the same underlying claim? Both are laid out in
    [POSITIONING.md](./POSITIONING.md#should-the-site-name-check-lm-studio-directly).
    *(Recommendation: direct — it's standard, effective, and this audience will recognize
    it immediately — but it's a tone call worth confirming.)*

11. **Visual scope check** — is hero + one secondary P2P-section moment (per
    [VISUAL_DIRECTION.md](./VISUAL_DIRECTION.md)) the right amount of "advanced AI page,"
    or was a dedicated standalone showcase page actually wanted?
