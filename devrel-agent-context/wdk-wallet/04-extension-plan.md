# BCH Intents Wallet — Browser Extension Plan

**Target:** Phantom-style MV3 Chrome/Firefox extension  
**Seed compatibility:** Same BIP-39 mnemonic works in both the frontend app and extension  
**Design reference:** `05-extension-ui-design.md`  
**Brand:** Emerald green (`hsl(161 100% 41%)`) on near-black (`#090a0f`) — matches frontend

---

## What It Is

A self-custodial BCH wallet browser extension that:
- Stores one BIP-39 seed phrase (same standard as the frontend app — interoperable)
- Manages BCH (Chipnet + Mainnet), EVM, Solana, BTC from one seed
- Exposes `window.bchIntents` to any dapp (like `window.solana` for Phantom)
- Lets users approve/reject dapp connection and signing requests from a popup
- Works completely standalone — no dependency on the frontend app

---

## Tech Stack

| Concern | Choice | Reason |
|---------|--------|--------|
| Build | Vite + `vite-plugin-web-ext` | Multi-entry, HMR in dev, MV3-compatible output |
| UI | React 18 + Tailwind CSS | Same as frontend — reuse components |
| Wallet | `@tetherto/wdk`, `mainnet-js`, `@tetherto/wdk-wallet-solana`, `@tetherto/wdk-wallet-btc` | Same versions as frontend |
| Storage | `chrome.storage.local` + `chrome.storage.session` | Replaces localStorage/sessionStorage |
| Crypto | Web Crypto API (AES-GCM) | Same `crypto.ts` as frontend, zero changes |
| Manifest | MV3 | Chrome and Firefox compatible |

---

## Project Structure

```
bch-intents-extension/
├── manifest.json
├── vite.config.ts                ← 4 entry points
├── package.json
├── tailwind.config.js            ← copy from frontend
│
├── src/
│   │
│   ├── popup/                    ← React app (360×600px)
│   │   ├── index.html
│   │   ├── main.tsx
│   │   ├── App.tsx               ← router: onboarding | unlock | home | approval
│   │   │
│   │   ├── pages/
│   │   │   ├── OnboardingPage.tsx
│   │   │   ├── UnlockPage.tsx
│   │   │   ├── HomePage.tsx
│   │   │   ├── SendPage.tsx
│   │   │   ├── ReceivePage.tsx
│   │   │   ├── ActivityPage.tsx
│   │   │   ├── SettingsPage.tsx
│   │   │   ├── ApprovalConnectPage.tsx
│   │   │   └── ApprovalSignPage.tsx
│   │   │
│   │   └── components/
│   │       ├── NavBar.tsx
│   │       ├── BottomNav.tsx
│   │       ├── TokenList.tsx
│   │       ├── TxItem.tsx
│   │       └── AddressChip.tsx
│   │
│   ├── background/
│   │   └── service-worker.ts     ← message router + pending request queue
│   │
│   ├── content/
│   │   └── inject.ts             ← injects inpage script into every tab
│   │
│   ├── inpage/
│   │   └── provider.ts           ← window.bchIntents provider
│   │
│   ├── context/
│   │   ├── WDKProvider.tsx       ← adapted: chrome.storage instead of localStorage
│   │   └── BCHWalletProvider.tsx ← copy from frontend unchanged
│   │
│   ├── lib/
│   │   ├── crypto.ts             ← copy from frontend unchanged (Web Crypto API)
│   │   └── ext-storage.ts        ← async wrapper around chrome.storage.local/session
│   │
│   └── shared/
│       └── messages.ts           ← typed message constants shared across all layers
│
└── public/
    └── icons/
        ├── 16.png
        ├── 48.png
        └── 128.png
```

---

## The 4 Vite Entry Points

```ts
// vite.config.ts
input: {
  popup:      'src/popup/index.html',
  background: 'src/background/service-worker.ts',
  content:    'src/content/inject.ts',
  inpage:     'src/inpage/provider.ts',
}
```

---

## manifest.json (MV3 skeleton)

```json
{
  "manifest_version": 3,
  "name": "BCH Intents Wallet",
  "version": "0.1.0",
  "description": "Self-custodial BCH wallet. One seed. All chains.",
  "permissions": ["storage", "tabs", "activeTab"],
  "host_permissions": ["<all_urls>"],
  "action": {
    "default_popup": "popup/index.html",
    "default_icon": { "48": "icons/48.png" }
  },
  "background": {
    "service_worker": "background/service-worker.js",
    "type": "module"
  },
  "content_scripts": [{
    "matches": ["<all_urls>"],
    "js": ["content/inject.js"],
    "run_at": "document_start"
  }],
  "web_accessible_resources": [{
    "resources": ["inpage/provider.js"],
    "matches": ["<all_urls>"]
  }]
}
```

---

## Storage Adapter (only real change from frontend)

```ts
// lib/ext-storage.ts
export const extLocal = {
  getItem:    (k: string) => chrome.storage.local.get(k).then(r => r[k] ?? null),
  setItem:    (k: string, v: string) => chrome.storage.local.set({ [k]: v }),
  removeItem: (k: string) => chrome.storage.local.remove(k),
};
export const extSession = {
  getItem:    (k: string) => chrome.storage.session.get(k).then(r => r[k] ?? null),
  setItem:    (k: string, v: string) => chrome.storage.session.set({ [k]: v }),
  removeItem: (k: string) => chrome.storage.session.remove(k),
};
```

`WDKProvider.tsx` swaps `localStorage` → `extLocal` and `sessionStorage` → `extSession`. All other logic stays identical.

---

## Message Protocol

```ts
// shared/messages.ts
export const MSG = {
  // Dapp → background
  DAPP_REQUEST:        'DAPP_REQUEST',
  // Background → popup
  SHOW_APPROVAL:       'SHOW_APPROVAL',
  // Popup → background
  APPROVAL_RESULT:     'APPROVAL_RESULT',
  // Background → dapp (via content)
  DAPP_RESPONSE:       'DAPP_RESPONSE',
  // Internal
  WALLET_LOCKED:       'WALLET_LOCKED',
  ACCOUNTS_CHANGED:    'ACCOUNTS_CHANGED',
  NETWORK_CHANGED:     'NETWORK_CHANGED',
} as const;
```

---

## window.bchIntents API

```ts
// Exposed on every webpage by inpage/provider.ts
window.bchIntents = {
  isBCHIntents: true,

  // Connect — returns active BCH address
  request({ method: 'bch_requestAccounts' })
  // → Promise<string[]>  e.g. ['bitcoincash:q...']

  // Address
  request({ method: 'bch_accounts' })
  // → Promise<string[]>

  // Balance
  request({ method: 'bch_getBalance' })
  // → Promise<{ satoshis: number }>

  // Send — opens ApprovalSignPage
  request({ method: 'bch_sendTransaction', params: [{ to, satoshis, token? }] })
  // → Promise<{ txid: string }>

  // Sign message
  request({ method: 'personal_sign', params: [message, address] })
  // → Promise<{ signature: string }>

  // Network
  request({ method: 'bch_getNetwork' })
  // → Promise<'chipnet' | 'mainnet'>

  // Events
  on(event: 'accountsChanged' | 'networkChanged' | 'connect' | 'disconnect', handler)
  removeListener(event, handler)
  isConnected(): boolean
}
```

---

## Approval Flow (how dapp signing works)

```
1. Dapp calls window.bchIntents.request({ method: 'bch_sendTransaction', ... })
2. inpage/provider.ts  →  postMessage to content script
3. content/inject.ts   →  chrome.runtime.sendMessage(DAPP_REQUEST, payload)
4. background/service-worker.ts:
     - stores pending request with a unique requestId
     - opens extension popup (chrome.action.openPopup or new window)
     - popup detects pending request on load → routes to ApprovalSignPage
5. User reviews tx details → clicks Approve or Reject
6. popup → chrome.runtime.sendMessage(APPROVAL_RESULT, { requestId, approved, result })
7. background resolves the pending request → sends DAPP_RESPONSE back to content
8. content → postMessage back to inpage provider
9. dapp's Promise resolves with { txid } or rejects
```

---

## Implementation Phases

### Phase 1 — Scaffolding ✅ DONE (commit 4af3910)
- [x] Init project, Vite multi-entry config, Tailwind, TypeScript
- [x] `manifest.json`
- [x] `ext-storage.ts` adapter
- [x] `shared/messages.ts` types
- [x] Empty popup shell renders in extension

### Phase 2 — Wallet Core ✅ DONE (commits ad4a460, 077ebec)
- [x] Port `WDKProvider.tsx` with chrome.storage
- [x] Copy `BCHWalletProvider.tsx` and `crypto.ts` unchanged
- [x] Onboarding flow: Create → show seed → set password
- [x] Import flow: paste seed → set password
- [x] Unlock screen (returning user)
- [x] Race conditions fixed, storage fallbacks added
- [ ] **Account store (`AccountStore` schema)** — see `06-multi-account.md` ← NEXT
- [ ] **Account switcher header component** (per-chain active index) ← NEXT
- [ ] **"Add Account"** — derives next BIP-44 index, appends to store ← NEXT
- [ ] **Account label editing** (user names each account) ← NEXT

### Phase 3 — Main Screens ✅ DONE (commits 35cc6ff, f5147a3)
- [x] Home screen: portfolio bento, token list, quick actions, tab strip
- [x] Addresses screen: all-chain address rows, copy + explorer links
- [x] Receive page: chain switcher, MQR with chain badge, copy + explorer
- [x] Send BCH: address input, amount, MAX button, real `wallet.send()` call
- [x] Transaction success/error states

### Phase 4 — Dapp Connection Layer ✅ DONE (commits 53c2ffe, e0d73cf, 1f45e2a)
- [x] `inpage/provider.ts` — `window.bchIntents` object
- [x] `content/inject.ts` — inject inpage script + bridge postMessage ↔ runtime
- [x] `background/service-worker.ts` — request queue, popup opener
- [x] `ApprovalConnect.tsx` — Morphic-styled connect request UI
- [x] `ApprovalSign.tsx` — Morphic-styled sign tx UI
- [x] Build fixes: `target: esnext`, Buffer polyfill, `global: globalThis` define
- [ ] **End-to-end test**: call `window.bchIntents.request()` from a real page ← NEXT

### Phase 5 — Polish & Settings ⬜ TODO
- [ ] **Activity tab** (`screens/Activity.tsx`) — transaction history per account
- [ ] **Settings screen** (`screens/Settings.tsx`) — connected dapps, network toggle, show seed, lock
- [ ] **Network badge** (Chipnet indicator) throughout UI
- [ ] Error states, loading skeletons
- [ ] Extension icons: proper 16, 48, 128px PNGs in manifest

---

## Seed Compatibility Guarantee

| App | Derivation |  
|-----|-----------|
| Frontend app | `mainnet-js Wallet.fromSeed(phrase)` → `m/44'/145'/0'/0/0` |
| Extension | same call, same path |
| Electron Cash | `m/44'/145'/0'/0/0` ✓ |
| MetaMask (EVM) | `m/44'/60'/0'/0/0` ✓ |
| Phantom (Solana) | BIP-44 ✓ |

Same 12 words → same addresses in all apps. User just imports once.

---

## Multi-Account

See `06-multi-account.md` for:
- BIP-44 derivation paths per chain (BCH coin type 145, Solana 501, etc.)
- WDK `manager.getAccount(index)` API
- `AccountStore` schema (indices + active + labels)
- Account switcher UI wireframe
- How dapps receive `accountsChanged` events on switch
- Edge cases: gap limit, account deletion policy, cross-app compatibility

---

## Claude Design Usage

See `05-extension-ui-design.md` for:
- All screen wireframes (ASCII + layout spec)
- Component library (buttons, inputs, cards)
- Color tokens matching the frontend brand
- Phantom/MetaMask comparison notes
- Animation and transition specs
