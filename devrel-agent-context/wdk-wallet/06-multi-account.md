# Multi-Account Support — WDK & BCH Intents Wallet

**Applies to:** Browser extension + frontend app  
**Standard:** BIP-44 HD derivation  
**Short answer:** One seed → unlimited addresses per chain, each via a different account index

---

## How It Works (BIP-44)

Every address is derived from the same seed phrase using a path:

```
m / purpose' / coin_type' / account_index' / change / address_index
```

Incrementing `account_index` gives a completely different address — same seed, zero extra setup.

| Chain | Coin Type | Account 0 | Account 1 | Account 2 |
|-------|-----------|-----------|-----------|-----------|
| BCH | 145 | `m/44'/145'/0'/0/0` | `m/44'/145'/1'/0/0` | `m/44'/145'/2'/0/0` |
| EVM | 60 | `m/44'/60'/0'/0/0` | `m/44'/60'/1'/0/0` | `m/44'/60'/2'/0/0` |
| Solana | 501 | `m/44'/501'/0'/0'` | `m/44'/501'/1'/0'` | `m/44'/501'/2'/0'` |
| BTC | 0 | `m/84'/0'/0'/0/0` | `m/84'/0'/1'/0/0` | `m/84'/0'/2'/0/0` |

All accounts are covered by the same 12-word backup.

---

## WDK API

WDK's manager pattern accepts an account index directly:

```ts
const manager = new WalletManagerSolana(seedPhrase, { rpcUrl });

const account0 = await manager.getAccount(0); // first Solana address
const account1 = await manager.getAccount(1); // second Solana address
const account2 = await manager.getAccount(2); // third Solana address

// Each account has the full interface:
await account1.getAddress();
await account1.getBalance();
await account1.sendTransaction({ to, value });
```

For BTC (same pattern):
```ts
const manager = new WalletManagerBtc(seedPhrase, { client, network: 'mainnet', bip: 84 });
const account0 = await manager.getAccount(0);
const account1 = await manager.getAccount(1);
```

For BCH via mainnet-js:
```ts
// Account 0 (default)
const wallet0 = await Wallet.fromSeed(seedPhrase);

// Account 1 — explicit derivation path
const wallet1 = await Wallet.fromSeed(seedPhrase, 'mainnet', "m/44'/145'/1'/0/0");

// Account 2
const wallet2 = await Wallet.fromSeed(seedPhrase, 'mainnet', "m/44'/145'/2'/0/0");
```

---

## Account Store Schema

Persisted in `chrome.storage.local` (extension) or `localStorage` (frontend app):

```ts
interface AccountStore {
  // Which account indices the user has added per chain
  indices: {
    bch:    number[];   // e.g. [0, 1, 2]
    evm:    number[];   // e.g. [0, 1]
    solana: number[];   // e.g. [0]
    btc:    number[];   // e.g. [0]
  };
  // Which index is currently active per chain
  active: {
    bch:    number;     // e.g. 1  → user is on BCH Account 2
    evm:    number;
    solana: number;
    btc:    number;
  };
  // User-defined labels per chain+index
  labels: {
    'bch-0':    'Trading';
    'bch-1':    'Savings';
    'solana-0': 'Main';
  };
}
```

Default (new wallet): all indices = `[0]`, all active = `0`.

---

## Extension UI

### Account Switcher (Header)

Replaces the static address display in the top bar:

```
┌──────────────────────────────────────┐
│  [●]  [  Trading (BCH) ▼  ]    [⚙]  │
│              │                        │
│              ├─ ● Trading       q3xk… │  ← active (checkmark)
│              ├─   Savings       q9mw… │
│              ├─   Account 3     qa2p… │
│              └─ + Add Account         │
└──────────────────────────────────────┘
```

- Clicking an account switches the active index
- Active account gets a filled dot indicator
- "Add Account" derives the next index and appends it

### Add Account Flow

```
User taps "+ Add Account"
    │
    ├── derive next index: manager.getAccount(indices.length)
    ├── get address
    ├── append index to store
    └── switch active to new account
```

No password re-entry needed — manager is already initialised from the unlocked seed.

### Account Label Editing

Long-press or tap pencil icon on an account row → inline text field → save to store.

---

## Home Screen with Multi-Account

```
┌──────────────────────────────────────┐
│  [●]  [ Trading (BCH) ▼ ]      [⚙]  │  ← account switcher
├──────────────────────────────────────┤
│                                      │
│  ┌────────────────────────────────┐  │
│  │  Trading                       │  │  account label
│  │  bitcoincash:q3xk...m9  [copy] │  │  address
│  │                                │  │
│  │        1,204.50 BCH            │  │  balance for THIS account only
│  │        ≈ $24.09 USD            │  │
│  │                                │  │
│  │  [ Send ]  [ Receive ]  [ Swap]│  │
│  └────────────────────────────────┘  │
│                                      │
│  [ Tokens ]  [ Activity ]            │  filtered to active account
└──────────────────────────────────────┘
```

Balances, tokens, and activity all scope to the active account index — switching accounts refreshes everything.

---

## WDKProvider Changes for Multi-Account

Current `WDKProvider.tsx` derives a single account (index 0) for all chains. Multi-account requires:

```ts
// Instead of:
const account = await manager.getAccount(0);

// Drive from store:
const activeIndex = accountStore.active.solana;
const account     = await manager.getAccount(activeIndex);
```

And managers must be kept alive across account switches (not re-created per switch). Cache managers in a ref:

```ts
const managersRef = useRef<{
  solana: WalletManagerSolana | null;
  btc:    WalletManagerBtc    | null;
}>({ solana: null, btc: null });

// On wallet init: create managers once, cache them
// On account switch: call manager.getAccount(newIndex), don't recreate manager
```

---

## Receiving on a Specific Account

When a user wants to receive funds on "Savings" (BCH index 1):
1. Switch to "Savings" account in the switcher
2. Open Receive screen → shows the address for index 1
3. Share that address — funds go to that specific account

---

## Dapp Interaction with Multiple Accounts

When a dapp calls `window.bchIntents.request({ method: 'bch_requestAccounts' })`:
- Returns **only the active account address** (same as Phantom's behaviour)
- User switches active account in extension → dapp gets `accountsChanged` event with new address

```ts
// inpage/provider.ts
on('accountsChanged', (accounts: string[]) => {
  // accounts[0] is the new active BCH address
  updateUI(accounts[0]);
});
```

---

## Frontend App — Same Pattern, Later

The frontend `WDKProvider.tsx` currently locks to index 0. When multi-account is added:
- Same `AccountStore` schema, stored in `localStorage`
- Same account switcher UI component (can be shared as an npm package or monorepo package)
- Same derivation logic — the only difference is the storage backend (localStorage vs chrome.storage.local)

---

## Limits & Edge Cases

| Case | Behaviour |
|------|-----------|
| Max accounts | No hard limit — BIP-44 supports 2³¹ indices. UI limits to ~10 for UX. |
| Account with zero balance | Still valid, still shown, just shows 0 |
| Deleting an account | Not supported (industry standard — you hide it, never delete, gap limit) |
| Importing wallet with existing accounts | User must re-add accounts manually (BIP-44 gap limit scan is optional, add later) |
| Same seed, different app | Other BIP-44 wallets (Electron Cash, MetaMask) will derive same addresses at same indices |
| Chipnet vs Mainnet | Each network toggle is independent of account index — account 1 exists on both |
