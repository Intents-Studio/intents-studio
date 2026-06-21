# BCH Intents Wallet Extension — UI Design Reference

**Design language:** Dark-first, emerald accent — matches the BCH Intents frontend  
**Popup size:** 360 × 600 px (standard wallet extension canvas)  
**Font:** System UI / Inter  
**Reference:** Phantom (layout), MetaMask (approval flows)

---

## Design Tokens

```css
/* Brand */
--accent:        #00d26a;   /* emerald-500 equivalent, hsl(161 100% 41%) */
--accent-hover:  #00b85e;
--accent-dim:    rgba(0, 210, 106, 0.12);
--accent-border: rgba(0, 210, 106, 0.25);

/* Backgrounds */
--bg-base:       #090a0f;   /* near-black, hsl(240 10% 3.9%) */
--bg-surface:    #111318;   /* card / panel */
--bg-elevated:   #191c24;   /* input, hover */
--bg-overlay:    rgba(9, 10, 15, 0.95);

/* Text */
--text-primary:  #f8f8f8;
--text-secondary:#9ca3af;   /* gray-400 */
--text-muted:    #4b5563;   /* gray-600 */

/* Status */
--success:       #00d26a;
--warning:       #f59e0b;
--error:         #ef4444;
--info:          #3b82f6;

/* Borders */
--border:        rgba(255,255,255,0.08);
--border-focus:  rgba(0, 210, 106, 0.4);
```

---

## Component Library

### Primary Button
```
┌─────────────────────────────────────┐
│  ●  Label Text                      │  height: 48px
└─────────────────────────────────────┘
bg: linear-gradient(135deg, #00d26a → #00b85e)
text: white, font-bold, 14px
border-radius: 14px
hover: brightness(1.08), scale(1.01)
active: scale(0.98)
disabled: opacity 40%
```

### Secondary Button
```
┌─────────────────────────────────────┐
│  ●  Label Text                      │  height: 48px
└─────────────────────────────────────┘
bg: rgba(255,255,255,0.05)
border: 1px solid rgba(255,255,255,0.10)
text: rgba(255,255,255,0.80)
border-radius: 14px
```

### Text Input
```
┌─────────────────────────────────────┐
│  Placeholder text...                │  height: 48px
└─────────────────────────────────────┘
bg: rgba(255,255,255,0.04)
border: 1px solid rgba(255,255,255,0.08)
focus border: 1px solid rgba(0,210,106,0.4)
focus ring: 0 0 0 3px rgba(0,210,106,0.12)
border-radius: 12px, padding: 0 16px
```

### Card / Panel
```
┌─────────────────────────────────────┐
│                                     │
│  Content                            │
│                                     │
└─────────────────────────────────────┘
bg: #111318
border: 1px solid rgba(255,255,255,0.08)
border-radius: 20px
padding: 20px
```

### Network Badge
```
  ╔══════════════╗
  ║  ● Chipnet   ║   or   ║  ● Mainnet  ║
  ╚══════════════╝
Chipnet: amber bg (rgba(245,158,11,0.15)), amber text
Mainnet: accent bg (rgba(0,210,106,0.12)), accent text
border-radius: 99px, padding: 4px 10px, font-size: 11px
```

---

## Screen 1 — Onboarding: Welcome

```
┌──────────────────────────────────────┐  360px
│                                      │
│                                      │
│         ┌──────────────┐             │
│         │              │             │
│         │   [BCH logo] │             │
│         │   ✦  ✦  ✦   │             │  Logo card: 80×80, rounded-2xl
│         │              │             │  emerald glow: 0 0 40px rgba(0,210,106,0.3)
│         └──────────────┘             │
│                                      │
│     BCH Intents Wallet               │  24px, font-black, white
│     One seed. All chains.            │  14px, text-secondary
│                                      │
│   ┌──────────────────────────────┐   │
│   │  BCH  │  EVM  │  SOL  │  BTC │   │  chain pills row
│   └──────────────────────────────┘   │
│                                      │
│                                      │
│   ┌──────────────────────────────┐   │
│   │  +  Create New Wallet        │   │  Primary button
│   └──────────────────────────────┘   │
│                                      │
│   ┌──────────────────────────────┐   │
│   │  ↓  Import Seed Phrase       │   │  Secondary button
│   └──────────────────────────────┘   │
│                                      │
│                                      │
└──────────────────────────────────────┘
```

---

## Screen 2 — Onboarding: Show Seed Phrase

```
┌──────────────────────────────────────┐
│  ←   Your Seed Phrase                │  back arrow + title
│                                      │
│  ⚠  Write this down. Never share it. │  amber warning
│                                      │
│  ┌────────────────────────────────┐  │
│  │  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │  │  blurred overlay
│  │  ░░  Click to reveal  ░░░░░░░  │  │
│  │  ░░░░░░░░░░░░░░░░░░░░░░░░░░░░  │  │  12 words hidden by default
│  └────────────────────────────────┘  │
│                                      │
│         (after click to reveal)      │
│  ┌────────────────────────────────┐  │
│  │  1. witch   2. solar  3. blend │  │
│  │  4. fossil  5. north  6. trace │  │  3-column grid
│  │  7. canal   8. vague  9. eager │  │  each word: bg-elevated, mono font
│  │ 10. plant  11. grain 12. jewel │  │
│  └────────────────────────────────┘  │
│                                      │
│   ┌──────────────────────────────┐   │
│   │  □  Copy Seed Phrase         │   │  Secondary — copies to clipboard
│   └──────────────────────────────┘   │
│                                      │
│   ┌──────────────────────────────┐   │
│   │  I've Saved It — Continue →  │   │  Primary
│   └──────────────────────────────┘   │
└──────────────────────────────────────┘
```

---

## Screen 3 — Onboarding: Set Password

```
┌──────────────────────────────────────┐
│  ←   Secure Your Wallet              │
│                                      │
│         🔒                           │  lock icon, emerald
│                                      │
│  Set a Password                      │  20px, font-black
│  Encrypts your seed locally.         │  14px, text-secondary
│  You'll need this to unlock.         │
│                                      │
│  ┌──────────────────────────────┐    │
│  │  Password (min 8 chars)      │    │  password input
│  └──────────────────────────────┘    │
│                                      │
│  ┌──────────────────────────────┐    │
│  │  Confirm Password            │    │
│  └──────────────────────────────┘    │
│                                      │
│  [strength bar: weak/ok/strong]      │  colored progress bar
│                                      │
│   ┌──────────────────────────────┐   │
│   │  🔒  Encrypt & Save          │   │  Primary
│   └──────────────────────────────┘   │
└──────────────────────────────────────┘
```

---

## Screen 4 — Unlock

```
┌──────────────────────────────────────┐
│                                      │
│                                      │
│         ┌──────────────┐             │
│         │  [BCH logo]  │             │
│         └──────────────┘             │
│                                      │
│     Welcome Back                     │  20px, font-black
│     BCH Intents Wallet               │  14px, text-secondary
│                                      │
│                                      │
│  ┌──────────────────────────────┐    │
│  │  Password             👁     │    │  show/hide toggle
│  └──────────────────────────────┘    │
│                                      │
│   ┌──────────────────────────────┐   │
│   │  🔒  Unlock                  │   │  Primary
│   └──────────────────────────────┘   │
│                                      │
│   Use a different wallet             │  small link, text-muted
│                                      │
│                                      │
└──────────────────────────────────────┘
```

---

## Screen 5 — Home (Main Wallet)

```
┌──────────────────────────────────────┐
│  [●] BCH Intents   [● Chipnet ▼] [⚙] │  top bar: logo | network badge | settings
├──────────────────────────────────────┤
│                                      │
│  ┌────────────────────────────────┐  │
│  │  ┌──┐  bitcoincash:q3xk...m9  │  │  avatar circle + truncated address
│  │  │ A │  [copy icon]           │  │  click copies full address
│  │  └──┘                         │  │
│  │                                │  │
│  │        1,204.50 BCH            │  │  balance: 28px, font-black, white
│  │        ≈ $24.09 USD            │  │  14px, text-secondary
│  │                                │  │
│  │  ┌────────┐ ┌───────┐ ┌────┐  │  │
│  │  │  Send  │ │Receive│ │Swap│  │  │  quick action buttons (icon + label)
│  │  └────────┘ └───────┘ └────┘  │  │  each: rounded-2xl, bg-elevated
│  └────────────────────────────────┘  │
│                                      │
│  [ Tokens ]  [ Activity ]            │  tab switcher, underline active
├──────────────────────────────────────┤
│                                      │
│  ┌────────────────────────────────┐  │
│  │  ●  USDT                       │  │
│  │     Tether USD · CashToken     │  │  token row
│  │                  500.00 USDT ▶ │  │
│  └────────────────────────────────┘  │
│  ┌────────────────────────────────┐  │
│  │  ●  [category hex truncated]   │  │
│  │     CashToken                  │  │
│  │                    10,000  ▶   │  │
│  └────────────────────────────────┘  │
│                                      │
├──────────────────────────────────────┤
│  [🏠 Home] [↑ Send] [↓ Recv] [⚙ Set] │  bottom nav
└──────────────────────────────────────┘
```

---

## Screen 6 — Send

```
┌──────────────────────────────────────┐
│  ←   Send BCH                  [● Mainnet] │
│                                      │
│  To                                  │  label
│  ┌──────────────────────────────┐    │
│  │  bitcoincash: q...    [paste]│    │  address input + paste button
│  └──────────────────────────────┘    │
│                                      │
│  Amount                              │
│  ┌──────────────────────────────┐    │
│  │  0.00                BCH     │    │  large amount input
│  └──────────────────────────────┘    │
│  ≈ $0.00 USD          [Max: 1,204 BCH] │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Network fee                   │  │
│  │  ≈ 226 sat   (1 sat/byte)     │  │  fee estimate card
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Total                         │  │
│  │  0.00000226 BCH                │  │
│  └────────────────────────────────┘  │
│                                      │
│   ┌──────────────────────────────┐   │
│   │  Review Transaction →        │   │  Primary (disabled until valid)
│   └──────────────────────────────┘   │
└──────────────────────────────────────┘
```

---

## Screen 7 — Receive

```
┌──────────────────────────────────────┐
│  ←   Receive BCH                     │
│                                      │
│  ┌────────────────────────────────┐  │
│  │                                │  │
│  │   ████████████████████████     │  │
│  │   ██  ██  ██  ████  ██  ██     │  │
│  │   ██████████  ██  ██████████   │  │  QR code: 200×200px
│  │   ██  ██  ████████████  ████   │  │  white bg, dark modules
│  │   ████████████████████████     │  │
│  │                                │  │
│  └────────────────────────────────┘  │
│                                      │
│  ● Mainnet  /  Chipnet               │  network toggle pills
│                                      │
│  bitcoincash:                        │  label, text-muted
│  q3xkj9m2...vhm9                     │  truncated address, white
│                                      │
│   ┌──────────────────────────────┐   │
│   │  □  Copy Address             │   │  Secondary → shows ✓ Copied
│   └──────────────────────────────┘   │
│                                      │
│  Only send BCH to this address       │  12px warning, text-muted
└──────────────────────────────────────┘
```

---

## Screen 8 — Approval: Connect Request

```
┌──────────────────────────────────────┐
│              ⚠ Connection Request    │  header, amber icon
│                                      │
│  ┌────────────────────────────────┐  │
│  │  [site favicon]                │  │
│  │  app.uniswap.org               │  │  dapp origin
│  │  wants to connect              │  │  text-secondary
│  └────────────────────────────────┘  │
│                                      │
│  This site will be able to:          │  permissions header
│                                      │
│  ✓  See your BCH address             │  tick list
│  ✓  See your token balances          │
│  ✗  Sign transactions (you approve   │
│     each one)                        │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Your address                  │  │
│  │  bitcoincash:q3xk...m9         │  │  address card, read-only
│  └────────────────────────────────┘  │
│                                      │
│  ┌─────────────┐ ┌─────────────────┐ │
│  │   Reject    │ │  Connect  →     │ │  side by side: secondary | primary
│  └─────────────┘ └─────────────────┘ │
└──────────────────────────────────────┘
```

---

## Screen 9 — Approval: Sign Transaction

```
┌──────────────────────────────────────┐
│  ←   Transaction Request             │
│  app.uniswap.org                     │  dapp origin, text-muted
│                                      │
│  ┌────────────────────────────────┐  │
│  │  SEND                          │  │  tx type badge
│  │  ─────────────────────────     │  │
│  │  To:  bitcoincash:q9xk...p2    │  │
│  │                                │  │
│  │  Amount:  1,000 sat            │  │
│  │  ≈ $0.0002 USD                 │  │  
│  │                                │  │
│  │  Fee:     226 sat              │  │
│  │  Total:   1,226 sat            │  │
│  └────────────────────────────────┘  │
│                                      │
│  ▼ Raw transaction (advanced)        │  collapsible
│                                      │
│  ┌────────────────────────────────┐  │
│  │  ⚠  Once signed, this cannot  │  │
│  │     be reversed.               │  │  amber warning card
│  └────────────────────────────────┘  │
│                                      │
│  ┌─────────────┐ ┌─────────────────┐ │
│  │   Reject    │ │  Confirm  →     │ │
│  └─────────────┘ └─────────────────┘ │
└──────────────────────────────────────┘
```

---

## Screen 10 — Settings

```
┌──────────────────────────────────────┐
│  ←   Settings                        │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Network                       │  │
│  │  ○ Chipnet (testnet)           │  │  radio toggle
│  │  ● Mainnet                     │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Security                      │  │
│  │  ─────────────────────────     │  │
│  │  Show Seed Phrase          ▶   │  │  → confirmation screen
│  │  Change Password           ▶   │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Connected Dapps               │  │
│  │  ─────────────────────────     │  │
│  │  uniswap.org       [Revoke]    │  │
│  │  No other sites               │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌────────────────────────────────┐  │
│  │  About                         │  │
│  │  BCH Intents Wallet v0.1.0     │  │
│  └────────────────────────────────┘  │
│                                      │
│  ┌──────────────────────────────┐    │
│  │  🔒  Lock Wallet             │    │  Secondary button, red text
│  └──────────────────────────────┘    │
└──────────────────────────────────────┘
```

---

## Animation Specs

| Transition | Duration | Easing |
|-----------|----------|--------|
| Page slide (in) | 200ms | ease-out |
| Page slide (out) | 150ms | ease-in |
| Button press | 80ms | ease-in-out (scale 0.98) |
| Balance load | 300ms | ease-out (fade up) |
| Copy feedback | instant → 2s timeout | — |
| Approval pulse | infinite | ease-in-out (subtle glow) |
| Seed reveal | 200ms | blur 10→0 |

---

## Comparison: Phantom vs MetaMask vs Ours

| Detail | Phantom | MetaMask | BCH Intents |
|--------|---------|----------|-------------|
| Width | 360px | 360px | 360px |
| Height | 600px | 600px | 600px |
| Accent | Purple `#ab5afc` | Orange `#e2761b` | Emerald `#00d26a` |
| Background | `#1a1f2e` | `#24272a` | `#090a0f` |
| Font weight style | Medium, rounded | Regular | Black (heavy) — matches frontend |
| Bottom nav | Yes | No | Yes |
| Network badge | Top-right chip | Top dropdown | Top-center chip |
| Approval: tx details | Compact card | Tabbed (details/hex) | Compact card + collapsible raw |
| Seed reveal | Blur overlay | Hidden until toggle | Blur overlay + click |

---

## Claude Design Usage Notes

When using Claude to generate UI components or screens, reference this doc:

- Always use `--bg-base: #090a0f` as the popup background
- Accent is `#00d26a` — not blue, not purple
- Border radius is generous: cards=20px, buttons=14px, inputs=12px
- Font weight: headings are `font-black` (900), labels `font-semibold` (600)
- All screens are exactly 360×600px
- Use `rgba(255,255,255,0.04)` surfaces, not solid greys
- Network badge color changes with network: amber=Chipnet, emerald=Mainnet
- Copy the existing `WalletOnboardingModal.tsx` button classes as the style baseline
