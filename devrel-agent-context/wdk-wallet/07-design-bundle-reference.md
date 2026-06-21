# Wallet Extension Design Bundle — Reference

**Location:** `devrel-agent-context/wdk-wallet/wallet-extension-bundle/`  
**Source:** Claude Design (Morphic Design System, derived from `frontend/src/index.css`)  
**Status:** Design-complete. Ready to port to the extension project.

---

## File Map

```
wallet-extension-bundle/
│
│  ── HTML previews (open in browser, no build step) ──────────────────────────
├── Wallet Extension.html                    v1 spec-faithful  (10 screens)
├── Wallet Extension v2 - Morphic Multichain.html  v2 morphic  (12 screens) ✦ USE THIS
├── Account Switcher Prototype.html          interactive account switcher
│
│  ── v2 source files (USE THESE) ─────────────────────────────────────────────
├── morphic-wallet-prims.jsx                 design tokens + all primitives
├── morphic-wallet-onboarding.jsx            screens 01–04
├── morphic-wallet-main.jsx                  screens 05–08 + top/bottom bar
├── morphic-wallet-approval.jsx              screens 09–12
├── morphic-wallet-app.jsx                   canvas wiring (skip when porting)
│
│  ── account switcher (USE THIS) ─────────────────────────────────────────────
├── prototype-account-switcher.jsx           AccountTrigger + AccountSheet + AccountRow
├── prototype-app.jsx                        live Home wired to switcher (skip when porting)
│
│  ── v1 source files (skip — superseded by v2) ───────────────────────────────
├── wallet-primitives.jsx
├── wallet-onboarding.jsx
├── wallet-main.jsx
├── wallet-approval-settings.jsx
├── wallet-app.jsx
│
└── design-canvas.jsx                        canvas chrome (skip when porting)
```

---

## Design Tokens (`MX` object in `morphic-wallet-prims.jsx`)

| Token | Value | Usage |
|-------|-------|-------|
| `MX.primary` | `hsl(161, 100%, 41%)` | Accent, active states |
| `MX.primaryDim` | `hsl(161,100%,41%,0.12)` | Active row bg, open trigger bg |
| `MX.primaryBorder` | `hsl(161,100%,41%,0.3)` | Active borders, focus rings |
| `MX.primarySoft` | `hsl(161,100%,41%,0.06)` | Subtle tints |
| `MX.primaryGlow` | `0 0 60px -15px …` | Shadow on logo, cards |
| `MX.bg0` | `hsl(240,10%,3.9%)` | Popup body background |
| `MX.bg1` | `hsl(240,6%,9%)` | Bento card background |
| `MX.bg2` | `hsl(240,5%,14%)` | Input / elevated |
| `MX.bg3` | `hsl(240,5%,18%)` | Hover state |
| `MX.fg` | `hsl(0,0%,98%)` | Primary text |
| `MX.fgMute` | `hsl(240,5%,64.9%)` | Secondary text |
| `MX.fgFaint` | `hsl(240,5%,40%)` | Tertiary / disabled |
| `MX.border` | `hsl(0,0%,100%,0.06)` | Card borders |
| `MX.borderStrong` | `hsl(0,0%,100%,0.10)` | Emphasized borders |
| `MX.amber` | `#fbbf24` | Warning text / icons |
| `MX.amberDim` | `hsl(43,96%,56%,0.12)` | Warning backgrounds |
| `MX.red` | `#ef4444` | Destructive / error |
| `MX.redDim` | `hsl(0,84%,60%,0.12)` | Destructive backgrounds |

---

## Chain Palette (`CHAIN` object)

| Key | Color | Name |
|-----|-------|------|
| `bch` | `hsl(161,100%,41%)` — emerald | Bitcoin Cash |
| `eth` | `#60a5fa` — blue | Ethereum |
| `bnb` | `#facc15` — yellow | BNB Chain |
| `sol` | `#a78bfa` — purple | Solana |
| `btc` | `#fb923c` — orange | Bitcoin |

Each entry has `.color`, `.bg`, `.border`, `.name`, `.short`, `.net`.

---

## Primitive Components (`morphic-wallet-prims.jsx`)

| Component | Props | Purpose |
|-----------|-------|---------|
| `MPopup` | `children, style` | 360×600px popup shell with mesh gradient + noise |
| `Bento` | `children, style` | Surface card (`bg1`, border, `border-radius: 20px`) |
| `MPrimary` | `children, onClick, disabled, style` | Full-width emerald gradient button |
| `MSecondary` | `children, onClick, style` | Full-width ghost button |
| `MInput` | `placeholder, value, onChange, type, rightSlot` | Styled text/password input |
| `ChainGlyph` | `chain, size` | Stylized chain icon (replace with real SVG in prod) |
| `ChainStack` | `chains[], size, overlap` | Overlapping chain icon row (like ConnectWalletButton) |
| `ChainBadge` | `chain` | Small pill: colored dot + short name |
| `LiveDot` | `size` | Animated green pulse dot |
| `MQR` | `value, size, chain` | QR code with chain-tinted border |

---

## Screen Inventory

### v2 Morphic — Onboarding (`morphic-wallet-onboarding.jsx`)

| Screen | Component | Notes |
|--------|-----------|-------|
| 01 Welcome | `MScreenWelcome` | Logo + chain pill row + Create/Import buttons |
| 02 Seed Phrase | `MScreenSeed` | Blur-to-reveal, 3-col grid, copy button |
| 03 Password | `MScreenPassword` | Strength bar, confirm field |
| 04 Unlock | `MScreenUnlock` | Password field + show/hide toggle |

### v2 Morphic — Main (`morphic-wallet-main.jsx`)

| Screen | Component | Notes |
|--------|-----------|-------|
| 05 Home | `MScreenHome` | Portfolio total, per-chain strip, token list, quick actions |
| 06 All Addresses | `MScreenAddresses` | One row per chain, copy per address |
| 07 Send | `MScreenSend` | Asset picker (with chain dot), to field, fee estimate |
| 08 Receive | `MScreenReceive` | Chain-switcher tabs, tinted QR, copy button |

### v2 Morphic — Approvals & Settings (`morphic-wallet-approval.jsx`)

| Screen | Component | Notes |
|--------|-----------|-------|
| 09 Activity | `MScreenActivity` | Cross-chain tx history, filter chips |
| 10 Connect Request | `MScreenConnect` | Per-chain consent toggles (4 chains) |
| 11 Sign Transaction | `MScreenSign` | Chain-tinted card, amount, fee, raw tx collapsible |
| 12 Settings | `MScreenSettings` | Per-chain network toggle, seed, connected dapps, lock |

### Account Switcher (`prototype-account-switcher.jsx`)

| Component | Props | Purpose |
|-----------|-------|---------|
| `AccountTrigger` | `account, onClick, open` | Pill in top bar — shows avatar, name, chain stack, chevron |
| `AccountRow` | `account, active, onSelect, onRename, copiedChain, onCopyChain, expanded, onToggleExpand` | Row in the sheet: gradient avatar, inline rename, expand to copy per-chain address |
| `AccountSheet` | `accounts[], activeId, onSelect, onRename, onAdd` | Full dropdown sheet with all accounts + "Add Account" row |
| `Avatar` | `account, size` | Gradient monogram circle (color from `account.grad[]`) |

---

## Account Data Shape (`prototype-account-switcher.jsx`)

```ts
interface Account {
  id: string;                          // 'a1', 'a2', ...
  name: string;                        // 'Main', 'Trading', 'Vault'
  grad: [string, string];              // gradient colors for avatar
  addresses: {
    eth: string;
    bch: string;
    sol: string;
    btc: string;
  };
  balances: {
    eth: number;   // USD value
    bch: number;
    sol: number;
    btc: number;
  };
  derivation: string;                  // "m/44'/…/0", "m/44'/…/1", or 'imported'
  source: 'wdk' | 'imported';
}
```

The prototype has 3 hard-coded accounts: `Main` (index 0), `Trading` (index 1), `Vault` (imported).

---

## Porting Instructions (Claude Code)

### Step 1 — Design system
Copy `morphic-wallet-prims.jsx` → `src/design-system/primitives.tsx`
- Convert `MX` object → Tailwind theme extension in `tailwind.config.js`
- Convert each function component → typed TSX component
- Replace `ChainGlyph` with `<img src="/logos/<chain>.svg" />` from `public/logos/`

### Step 2 — Screens
For each screen file, copy to `src/screens/<name>.tsx`:
- Remove `<DesignCanvas>` and `<DCArtboard>` wrappers (design review only)
- Remove `MorphicApp` canvas wiring component
- Keep all JSX inside the screen component unchanged

### Step 3 — Wire real data
Every screen uses static demo values. Replace as follows:

| Demo value | Real value |
|------------|------------|
| `'0x7a2c…f3e9'` | `wdk.evmAddress` |
| `'bitcoincash:qr3xkj9m2v7p8t4…vhm9'` | `wdk.bchAddress` |
| `'5oG2K8mF7sJ9nT4vP2cY1bRq6XaWzeUf3gHkLpQnVmZx'` | `wdk.solanaAddress` |
| `'tb1q9zpxyz3kj8m2vh7p4w5q6r9n0a1z2v'` | `wdk.btcAddress` |
| `1204.50 BCH` | `bchWallet.getBalance()` |
| Hard-coded token list | `bchWallet.getTokenUtxos()` |
| Hard-coded tx history | call chain explorer API |
| Hard-coded 3 accounts | `AccountStore` (see `06-multi-account.md`) |

### Step 4 — Account switcher
Replace the `ChainStack` pill in `MTopBar` with `<AccountTrigger>` from the prototype:
```tsx
// Before (MTopBar default header):
<ChainStack chains={['eth','bch','sol','btc']} />

// After:
<AccountTrigger
  account={activeAccount}
  open={sheetOpen}
  onClick={() => setSheetOpen(v => !v)}
/>
{sheetOpen && (
  <AccountSheet
    accounts={accounts}
    activeId={activeId}
    onSelect={switchAccount}
    onRename={renameAccount}
    onAdd={addAccount}
  />
)}
```

### Step 5 — Approval routing
The service worker sends `SHOW_APPROVAL` with a `type: 'connect' | 'sign'`.
In `popup/App.tsx`, route to the correct screen:
```tsx
if (pendingRequest?.type === 'connect') return <MScreenConnect request={pendingRequest} />;
if (pendingRequest?.type === 'sign')    return <MScreenSign    request={pendingRequest} />;
```

---

## What NOT to Port

| File / Component | Reason |
|-----------------|--------|
| `design-canvas.jsx` | Canvas chrome for review only |
| `morphic-wallet-app.jsx` | Wires screens for the design canvas; replaced by real router |
| `prototype-app.jsx` | Same — design-only wiring |
| v1 files (`wallet-*.jsx`) | Superseded by v2 morphic versions |
| `ChainGlyph` SVG paths | Stylized originals — swap for real brand SVGs before shipping |

---

## Key Design Decisions to Preserve

- **Mesh gradient in `MPopup`**: Two radial gradients (emerald top-left, purple bottom-right). Keep — it matches the frontend's `.grainy` overlay.
- **Blur backdrop on `MTopBar`**: `backdropFilter: blur(12px)`. Feels native on extension popup.
- **`AccountTrigger` active state**: Opens with `primaryDim` bg + `primaryBorder` ring + outer glow. Matches the frontend's `ConnectWalletButton` active state.
- **Per-chain consent on Connect screen**: Each chain has its own toggle — user chooses which addresses to share with a dapp. More granular than MetaMask.
- **`source: 'imported'` badge on accounts**: Shows `IMPORTED` tag on accounts not derived from the WDK seed. Important for security transparency.
- **Chain-tinted QR on Receive**: QR border color matches the chain being received on. Visual chain confirmation.
