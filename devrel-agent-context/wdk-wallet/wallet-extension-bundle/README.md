# BCH Intents Wallet Extension — Design Source

Three deliverables in one bundle. All written as HTML + React via Babel (no
build step). Open any `.html` in a browser to view.

## Files

```
Wallet Extension.html                          v1 — spec-faithful (10 screens)
Wallet Extension v2 — Morphic Multichain.html  v2 — morphic theme, 12 screens
Account Switcher Prototype.html                Interactive — account dropdown

design-canvas.jsx                              Side-by-side canvas chrome
                                               (skip this when porting)

— v1 sources —
wallet-primitives.jsx
wallet-onboarding.jsx
wallet-main.jsx
wallet-approval-settings.jsx
wallet-app.jsx

— v2 (morphic) sources, recommended for the build —
morphic-wallet-prims.jsx        Tokens (MX), CHAIN palette, MPopup, Bento,
                                MPrimary/MSecondary, MInput, ChainGlyph,
                                ChainStack, ChainBadge, LiveDot, MQR, icons
morphic-wallet-onboarding.jsx   Screens 01-04 (Welcome, Seed, Password, Unlock)
morphic-wallet-main.jsx         Screens 05-08 + MTokenRow, MTopBar, MBottomNav
morphic-wallet-approval.jsx     Screens 09-12 (Activity, Connect, Sign, Settings)
morphic-wallet-app.jsx          Canvas wiring (skip when porting)

— interactive account switcher —
prototype-account-switcher.jsx  AccountTrigger + AccountSheet + AccountRow
prototype-app.jsx               Live Home wired to the switcher
```

## Design tokens (lifted from `frontend/src/index.css`)

```
primary       hsl(161, 100%, 41%)   emerald — same as your --primary
bg-base       hsl(240, 10%, 3.9%)   zinc-950
bg-surface    hsl(240, 6%, 9%)      zinc-900 (bento card body)
bg-elevated   hsl(240, 5%, 14%)     zinc-800 (input / hover)
text          hsl(0, 0%, 98%)
text-mute     hsl(240, 5%, 64.9%)
border        hsl(0, 0%, 100%, 0.06)
```

Chain palette (matches `COLOR_MAP` in `WalletAddressesTab.tsx`):

```
bch   hsl(161, 100%, 41%)   emerald
eth   #60a5fa               blue
bnb   #facc15               yellow
sol   #a78bfa               purple
btc   #fb923c               orange
```

Radii: cards 20, buttons 14, inputs 12. Headings `font-black` (900), labels `font-semibold` (600).

## Port plan for Claude Code

1. **Drop `morphic-wallet-prims.jsx` into `src/design-system/`** — convert MX
   tokens to Tailwind theme extensions, ship primitives as TSX components.
2. **Each screen file → `src/screens/<name>.tsx`** — strip the
   `<DesignCanvas>` and `<DCArtboard>` wrappers (only used for review).
3. **Wire screens to your real `WDKProvider`** — every screen currently uses
   static demo data: `0x7a2c…f3e9` for EVM, `bitcoincash:qr3xkj9m2v7p8t4…vhm9`
   for BCH, etc. Replace with `wdk.evmAddress`, `wdk.bchAddress`,
   `wdk.solanaAddress`, `wdk.btcAddress`.
4. **Account model** — the prototype hard-codes 3 accounts. In Claude Code,
   accounts are derivation indices off the same BIP-39 seed; persist account
   names + grad colors in `localStorage` keyed by derivation path.
5. **Real chain logos** — replace `ChainGlyph` with `<img src="/logos/...svg" />`
   from your `public/logos/`. The frame, sizes, and stacking already match
   the dapp's `ConnectWalletButton`.

## Screens delivered

**v1 (spec-faithful):** Welcome · Seed (hidden + revealed) · Password · Unlock ·
Home · Send · Receive · Connect Request · Sign Tx · Settings.

**v2 (morphic, multichain):** all of the above redesigned plus:
- Home shows a per-chain breakdown strip and a mixed-chain asset list with
  chain dot on every token icon.
- **All Addresses** dedicated screen (ports `WalletAddressesTab`'s structure).
- **Receive** with chain switcher tabs + chain-tinted QR.
- **Send** with asset picker showing chain dot.
- **Connect** asks per-chain consent — 4 toggles, one per chain.
- **Sign** card is chain-tinted with chain glyph next to amount.
- **Activity** (new) — cross-chain history with filter chips.
- **Settings** — per-chain network toggle (Mainnet/Testnet for each).

**Account switcher prototype:** drop-down in top bar, multi-account per seed
(each account = one derivation index → 4 chain addresses). Tap to switch,
inline-rename, create new accounts, expand to view + copy any chain address.

## Notes

- The chain glyphs are **stylized originals** (not the real Ethereum/Solana
  brand logos). Swap to real SVGs in your `public/logos/` before shipping.
- Mesh gradient + grainy noise overlays are inlined into `MPopup`. Same
  texture as `.grainy` in your `index.css`.
- No third-party UI deps. React 18 only. Tailwind is loaded via CDN in the
  HTML hosts but the components themselves use inline styles for portability.

— Generated from your `frontend/` codebase context (Morphic Design System,
WDK multi-chain wallet provider, ConnectWalletButton chain stack pattern).
