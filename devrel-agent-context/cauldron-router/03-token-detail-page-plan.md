# Token Detail Page — Implementation Plan (v2)
**Date**: 2026-05-23  
**Target App**: `frontend/` (React 19 + Vite + Recharts + Tailwind)  
**Reference UI**: Uniswap token detail page  
**v2 changes**: Embed our own `BCHSwapCard` on the right (not just CTAs); transactions feed pulls from OUR relayer APIs filtered by the page's token; selecting a new token inside the swap widget navigates to that token's page.

---

## 1. What We're Building

A token detail page at `/explore/tokens/:id` reachable from clicking any row in `TokensTable`.

Three core blocks:
1. **Left side** — token header, price chart, stats, about, transactions feed
2. **Right side** — embedded `BCHSwapCard` (the SAME component used on `/bch-swap`)
3. **Cross-component navigation** — selecting a new buy token in the swap card navigates to that token's detail page (Uniswap behavior)

---

## 2. Page Layout (ASCII Wireframe)

```
┌─────────────────────────────────────────────────────────────────────────────┐
│  ← Explore  /  BCH                                                          │
│                                                                             │
│  ┌──────────────────────────────────────────┐  ┌──────────────────────────┐ │
│  │ [ICON] Bitcoin Cash  BCH                 │  │   EMBEDDED BCHSwapCard   │ │
│  │         $82.35   ▼ -5.12% (1D)          │  │  ┌────────────────────┐  │ │
│  │         [Bitcoin Cash] [Pyth]            │  │  │ Market / Limit     │  │ │
│  │                                          │  │  ├────────────────────┤  │ │
│  │  ┌──────────────────────────────────┐    │  │  │ Sell             ↓ │  │ │
│  │  │       PRICE CHART (Recharts)     │    │  │  │ 0.5    [USDC ▼]    │  │ │
│  │  │                    ╭──╮          │    │  │  │                    │  │ │
│  │  │               ╭────╯  ╰──╮      │    │  │  │       ↓ flip       │  │ │
│  │  │    ╭──────────╯          ╰──    │    │  │  │                    │  │ │
│  │  └──────────────────────────────────┘    │  │  │ Buy                │  │ │
│  │  [1H] [1D] [1W] [1M] [1Y] [ALL]         │  │  │ 41.18  [BCH  ▼]    │  │ │
│  │                                          │  │  │   ↑ anchor token   │  │ │
│  │  ── STATS ────────────────────────       │  │  │   (locked to page) │  │ │
│  │  Price       $82.35                      │  │  │                    │  │ │
│  │  Market Cap  $9.74B                      │  │  │ [  Swap BCH  ]     │  │ │
│  │  FDV         $9.74B                      │  │  └────────────────────┘  │ │
│  │  24h Volume  $114.1M                     │  │                          │ │
│  │  TVL (BCH)   $2.4M                       │  │  Route via Cauldron      │ │
│  │  52W High    $4,829.23                   │  │  + Pyth oracle           │ │
│  │  52W Low     $82.35                      │  └──────────────────────────┘ │
│  │                                          │                               │
│  │  ── ABOUT ────────────────────────       │                               │
│  │  Bitcoin Cash (BCH) is a peer-to-peer… [Show more]                      │
│  │                                                                          │
│  │  ── PROTOCOL TRANSACTIONS (filtered to BCH) ─────                       │
│  │  Time  Type  Sell        Buy         USD     Maker         Status      │
│  │  1m    Sell  0.272 BCH → 22.37 USDC  $22.36  bch1...mzL    ✓ Filled    │
│  │  3m    Buy   4.67  BCH ← 384 USDC    $384.74 bch1...kJq    ⟳ Pending   │
│  │  6m    Sell  0.121 BCH → 9.99 USDC   $9.99   bch1...sT5    ✓ Filled    │
│  └─────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Three Key User Flows

### 3.1 Flow A — Land on token page from Explore
```
User clicks "BCH" row in TokensTable
        │
        ▼
useNavigate(`/explore/tokens/BCH`)
        │
        ▼
TokenDetailPage renders
        │
        ├──▶ useTokenDetail('BCH', isCashToken=false)
        │       └─▶ CoinGecko + Pyth ──▶ price, stats, description
        │
        ├──▶ useTokenChart('BCH', '1D')
        │       └─▶ CoinGecko /market_chart ──▶ chart data
        │
        ├──▶ useProtocolTransactions('BCH')
        │       └─▶ relayer APIs + filter by token ──▶ tx list
        │
        └──▶ <BCHSwapCard anchorToken="BCH" anchorSide="buy" /> rendered on right
```

### 3.2 Flow B — Change buy token in swap → page navigates
```
User on /explore/tokens/BCH page
Embedded BCHSwapCard shows: Sell [USDC] / Buy [BCH ← anchor]
        │
        ▼
User opens Buy token selector and picks "MUSD"
        │
        ▼
BCHSwapCard fires onAnchorTokenChange('MUSD')
        │
        ▼
TokenDetailPage handler:
  navigate(`/explore/tokens/${newToken.symbol}`)
  (preserves state.fullTokenId if CashToken)
        │
        ▼
React Router unmounts/remounts TokenDetailPage with new token
All hooks re-fetch with new tokenId
Embedded BCHSwapCard re-initializes with buyToken=MUSD
```

### 3.3 Flow C — Change sell token in swap → no navigation
```
User on /explore/tokens/BCH page
Embedded BCHSwapCard shows: Sell [USDC] / Buy [BCH ← anchor]
        │
        ▼
User changes Sell from USDC to MUSD
        │
        ▼
BCHSwapCard updates internal state ONLY
No navigation — Buy token (BCH) remains the page anchor
```

---

## 4. Anchor Token Pattern (Uniswap-style)

The "page token" is the **anchor**. The swap card always has the anchor on one side
(default: buy side). Changing the anchor side's token triggers navigation. Changing
the other side stays in-card.

```
┌──────────────────────────────────────────────────────────────────┐
│   ANCHOR TOKEN BEHAVIOR                                          │
│                                                                  │
│   Page = /explore/tokens/BCH                                    │
│   Anchor side = BUY (default)                                    │
│                                                                  │
│   Card state:                                                    │
│     sellToken = USDC  (free — user can change)                  │
│     buyToken  = BCH   (anchor — change → navigate)              │
│                                                                  │
│   User clicks flip (↓↑) button:                                 │
│     Anchor side flips to SELL                                    │
│     Card state:                                                  │
│       sellToken = BCH   (anchor — change → navigate)            │
│       buyToken  = USDC  (free)                                  │
│                                                                  │
│   The anchor token CANNOT be removed; only swapped to another   │
│   token (triggers nav).                                          │
└──────────────────────────────────────────────────────────────────┘
```

---

## 5. Data Architecture

### 5.1 Token ID Scheme

```
Token type         URL pattern                          Data source
─────────────────────────────────────────────────────────────────────
Cross-chain        /explore/tokens/BCH                  CoinGecko + Pyth
                   /explore/tokens/SOL
                   /explore/tokens/ETH  ...

CashToken          /explore/tokens/ct-<first8hex>       Cauldron Indexer
                   (full token_id in router state)      + BCMR
```

### 5.2 Data Source Per Token Type

```
┌─────────────────────────────────────────────────────────────────────┐
│                    CROSS-CHAIN TOKEN                                │
│                    (BCH, SOL, ETH, BNB, USDT, USDC, XMR, MOVE)     │
│                                                                     │
│  Current Price  ──▶  Pyth Hermes (real-time, existing)             │
│  Market Stats   ──▶  CoinGecko /coins/markets (existing)           │
│  Price History  ──▶  CoinGecko /coins/{id}/market_chart (NEW)      │
│  Description    ──▶  CoinGecko /coins/{id} (NEW)                   │
│  52W High/Low   ──▶  CoinGecko market_chart[365 days] (NEW)        │
│  Transactions   ──▶  OUR 3 relayer APIs filtered by token          │
└─────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                    CASHTOKEN                                        │
│                    (MUSD, FURU, SOCK, etc.)                         │
│                                                                     │
│  Current Price  ──▶  Cauldron Indexer /tokens/{id} (existing)      │
│  Token Metadata ──▶  BCMR embedded in CauldronTokenData (existing) │
│  Price History  ──▶  Cauldron Indexer /tokens/{id}/price_history   │
│  TVL + Volume   ──▶  Cauldron Indexer (existing)                   │
│  52W High/Low   ──▶  Derive from price_history (365d)              │
│  Transactions   ──▶  cashtoken-relayer /intents filtered by token  │
│  Description    ──▶  BCMR bcmr.description field                   │
└─────────────────────────────────────────────────────────────────────┘
```

### 5.3 Transactions Filter Logic (OUR protocol)

```
┌──────────────────────────────────────────────────────────────────────┐
│            useProtocolTransactions(tokenSymbol, tokenId?)            │
│                                                                      │
│  1. Fetch from all 3 relayer APIs in parallel:                       │
│     - cashtoken-relayer :3006 /intents  (active + completed)         │
│     - bsc-bch-server    :3005 /orders                                │
│     - sol-bch-zk-server :3007 /orders                                │
│                                                                      │
│  2. Normalize all to UnifiedIntent shape (reuse explorer normalizer)│
│                                                                      │
│  3. Filter:                                                          │
│     For cross-chain symbols:                                         │
│        keep where intent.sellToken === symbol                        │
│             || intent.buyToken === symbol                            │
│             || intent involves the chain (e.g. SOL page → all      │
│                 sol-bch-zk-server intents)                          │
│                                                                      │
│     For CashTokens:                                                  │
│        keep where intent.source === 'cashtoken'                      │
│             && (intent.sellToken matches tokenId category            │
│                 || intent.buyToken matches tokenId category)         │
│                                                                      │
│  4. Sort: most recent first                                          │
│  5. Paginate: 20 per page, infinite scroll or "Load more"            │
└──────────────────────────────────────────────────────────────────────┘
```

---

## 6. New Files

```
frontend/src/
├── pages/
│   └── TokenDetailPage.tsx          ← main page (new)
├── components/explore/
│   ├── TokenChart.tsx               ← Recharts AreaChart (new)
│   ├── TokenStats.tsx               ← stats grid (new)
│   ├── TokenAbout.tsx               ← description + links (new)
│   └── TokenProtocolTransactions.tsx ← OUR relayer txs filtered (new)
├── hooks/
│   ├── useTokenDetail.ts            ← unified data hook (new)
│   ├── useTokenChart.ts             ← chart data + range switching (new)
│   └── useProtocolTransactions.ts   ← filter relayer intents (new)
└── lib/
    ├── coingecko.ts                 ← add getMarketChart(), getCoinDetail()
    ├── cauldron.ts                  ← add getTokenDetail(), getPriceHistory()
    ├── relayers.ts                  ← NEW: shared relayer API client
    │                                  (ported from bchintents-explorer/lib/api.ts)
    └── token-registry.ts            ← NEW: symbol ↔ Token resolver
                                       (BCH/SOL/USDC/MUSD/etc.)
```

---

## 7. Modified Files

```
frontend/src/
├── App.tsx                          ← add route /explore/tokens/:id
├── components/explore/
│   └── TokensTable.tsx              ← add useNavigate + onClick on rows
└── components/bch-swap/
    └── BCHSwapCard.tsx              ← add anchorToken + onAnchorTokenChange props
```

---

## 8. BCHSwapCard Embedding — Required Changes

The card already accepts `?sell=` and `?buy=` URL params. For the detail page we need
two new props so the card can:
1. Lock the anchor side to the page's token
2. Notify the parent when the anchor token is changed

```typescript
// BCHSwapCard.tsx — add these props
export interface BCHSwapCardProps {
  orderType: BCHOrderType;
  onOrderTypeChange: (type: BCHOrderType) => void;
  ordersVisible?: boolean;
  onToggleOrders?: () => void;

  // NEW — for token detail page embedding
  anchorToken?: Token;              // the page's token; locks it to one side
  anchorSide?: 'sell' | 'buy';      // which side the anchor sits on (default 'buy')
  onAnchorTokenChange?: (newToken: Token) => void;  // fired when user picks a new token
                                                     // on the anchor side
  compact?: boolean;                // hide title/orders-toggle in embedded mode
}
```

Inside `BCHSwapCard`:

```typescript
// When user picks a token in the anchor-side selector:
const handleAnchorTokenSelect = (newToken: Token) => {
  if (onAnchorTokenChange) {
    onAnchorTokenChange(newToken);   // parent will navigate
  } else {
    // Standalone /bch-swap mode — just update state
    if (anchorSide === 'buy') setBuyToken(newToken);
    else setSellToken(newToken);
  }
};

// When user flips:
// - If anchor was on buy, it moves to sell (and vice versa)
// - The non-anchor token swaps positions normally
// - In embedded mode, this is purely visual; URL stays the same
```

---

## 9. TokenDetailPage — Composition

```tsx
export function TokenDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  // Resolve token from URL
  const { isCashToken, tokenId, anchorToken } = useResolveToken(
    id!,
    location.state?.fullTokenId
  );

  const { data: detail, isLoading } = useTokenDetail(tokenId, isCashToken);
  const [timeRange, setTimeRange] = useState<TimeRange>('1D');
  const { data: chartData } = useTokenChart(tokenId, isCashToken, timeRange);
  const { data: transactions } = useProtocolTransactions(tokenId, isCashToken);

  // When user changes the anchor token in the swap card → navigate
  const handleAnchorChange = useCallback((newToken: Token) => {
    if (newToken.chain === 'bch' && newToken.type !== 'native') {
      // CashToken — pass full category ID via state
      navigate(`/explore/tokens/ct-${newToken.type.slice(0, 8)}`, {
        state: { fullTokenId: newToken.type }
      });
    } else {
      navigate(`/explore/tokens/${newToken.symbol}`);
    }
  }, [navigate]);

  return (
    <div className="container mx-auto px-4 max-w-7xl">
      <Breadcrumb tokenName={detail?.name} />

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_400px] gap-6 mt-4">
        {/* LEFT COLUMN */}
        <div className="space-y-6">
          <TokenHeader detail={detail} isLoading={isLoading} />
          <TokenChart
            data={chartData}
            range={timeRange}
            onRangeChange={setTimeRange}
          />
          <TokenStats detail={detail} />
          <TokenAbout detail={detail} />
          <TokenProtocolTransactions
            transactions={transactions}
            tokenSymbol={detail?.symbol}
          />
        </div>

        {/* RIGHT COLUMN — sticky embedded swap */}
        <div className="lg:sticky lg:top-24 lg:self-start">
          <BCHSwapCard
            orderType="market"
            onOrderTypeChange={() => {}}
            anchorToken={anchorToken}
            anchorSide="buy"
            onAnchorTokenChange={handleAnchorChange}
            compact
          />
        </div>
      </div>
    </div>
  );
}
```

---

## 10. Token Resolution

```typescript
// lib/token-registry.ts
import { ALL_BCH_SWAP_TOKENS } from '@/components/bch-swap/BCHTokenSelector';
import type { Token, CauldronTokenData } from '@/types';

export function resolveTokenFromUrl(
  urlId: string,
  fullCashTokenId?: string,
  cauldronTokens?: CauldronTokenData[]
): { isCashToken: boolean; tokenId: string; anchorToken: Token | null } {

  // CashToken: 'ct-' prefix
  if (urlId.startsWith('ct-')) {
    const fullId = fullCashTokenId ?? urlId.slice(3);
    const ct = cauldronTokens?.find(c =>
      c.token_id === fullId || c.token_id.startsWith(fullId)
    );
    const anchorToken: Token | null = ct ? {
      symbol: ct.bcmr?.token?.symbol ?? ct.display_symbol,
      name: ct.display_name,
      icon: resolveIcon(ct.bcmr?.uris?.icon),
      decimals: ct.bcmr?.token?.decimals ?? 0,
      type: ct.token_id,
      chain: 'bch',
    } : null;
    return { isCashToken: true, tokenId: ct?.token_id ?? fullId, anchorToken };
  }

  // Cross-chain: known symbol
  const symbol = urlId.toUpperCase();
  const anchorToken = ALL_BCH_SWAP_TOKENS.find(
    t => t.symbol.toUpperCase() === symbol
  ) ?? null;
  return { isCashToken: false, tokenId: symbol, anchorToken };
}
```

---

## 11. Protocol Transactions Hook

```typescript
// hooks/useProtocolTransactions.ts
import { useQuery } from '@tanstack/react-query';
import { RelayerClient } from '@/lib/relayers';

export function useProtocolTransactions(tokenId: string, isCashToken: boolean) {
  return useQuery({
    queryKey: ['protocol-txs', tokenId],
    queryFn: async () => {
      // Fetch from all 3 relayers in parallel
      const [cash, bsc, sol] = await Promise.all([
        RelayerClient.fetchCashTokenIntents(),
        RelayerClient.fetchBscBchIntents(),
        RelayerClient.fetchSolBchIntents(),
      ]);
      const all = [...cash, ...bsc, ...sol];

      // Filter by token
      const filtered = all.filter(tx => {
        if (isCashToken) {
          return tx.source === 'cashtoken' &&
            (tx.sellTokenCategory === tokenId || tx.buyTokenCategory === tokenId);
        }
        // Cross-chain: symbol match OR direction involves the chain
        const sym = tokenId.toUpperCase();
        return tx.sellToken === sym || tx.buyToken === sym
            || tx.direction?.includes(sym);
      });

      // Sort newest first
      return filtered.sort((a, b) => b.createdAt - a.createdAt).slice(0, 50);
    },
    staleTime: 15_000,
    refetchInterval: 15_000,
  });
}
```

---

## 12. Build Phases

### Phase 1 — Routing + Token Resolution (1 day)
- Add `/explore/tokens/:id` route in `App.tsx`
- Build `lib/token-registry.ts` resolver
- Add `useNavigate` + `onClick` to `TokensTable` rows
- Scaffold `TokenDetailPage.tsx` with loading/error states

**Deliverable**: Click any row → navigates to placeholder detail page for that token

---

### Phase 2 — Embedded Swap with Anchor Pattern (1.5 days)
- Add `anchorToken`, `anchorSide`, `onAnchorTokenChange`, `compact` props to `BCHSwapCard`
- Implement anchor lock in `BCHTokenSelector` flow
- Wire `handleAnchorChange` in `TokenDetailPage` to navigate
- Test flip behavior (anchor moves sides without navigating)
- Verify standalone `/bch-swap` still works unchanged

**Deliverable**: Right panel shows working swap; changing buy token navigates to that page

---

### Phase 3 — Stats + Header (1 day)
- Add `getCoinDetail()` to `CoinGeckoService`
- Implement `useTokenDetail` hook
- Build `TokenHeader` (icon, name, price, change)
- Build `TokenStats` grid (mktcap, fdv, volume, tvl, 52wH/L)

**Deliverable**: Page shows all numeric stats for both token types

---

### Phase 4 — Price Chart (1 day)
- Add `getMarketChart()` to `CoinGeckoService`
- Add `getPriceHistory()` to `CauldronService`
- Implement `useTokenChart` hook
- Build `TokenChart` with time range switcher (1H/1D/1W/1M/1Y/ALL)

**Deliverable**: Interactive price chart with all 6 time ranges

---

### Phase 5 — Protocol Transactions Filter (1 day)
- Build `lib/relayers.ts` — port normalizers from `bchintents-explorer/lib/api.ts`
- Implement `useProtocolTransactions` hook
- Build `TokenProtocolTransactions` component with type/status badges
- Live updates every 15s (matches existing explorer cadence)

**Deliverable**: Live feed of OUR protocol txs filtered to the page's token

---

### Phase 6 — About + Mobile Polish (0.5 day)
- Build `TokenAbout` (collapsible description + external links)
- Mobile responsive layout (single column, swap card collapses to sticky bottom card)
- Skeleton loading states for all sections

**Deliverable**: Complete page, mobile-ready

**Total estimate: ~6 days**

---

## 13. Mobile Layout

```
Mobile (< 1024px): single column, swap card moves to a collapsible drawer

┌──────────────────────────┐
│ ← BCH    $82.35  ▼-5.12% │
├──────────────────────────┤
│       PRICE CHART        │
│  [1H][1D][1W][1M][1Y]   │
├──────────────────────────┤
│  Stats (2-col grid)      │
├──────────────────────────┤
│  About (collapsed)       │
├──────────────────────────┤
│  Protocol Transactions   │
│  (filtered to BCH)       │
└──────────────────────────┘
   ┌────────────────────┐    ← sticky bottom CTA
   │ [  Trade BCH   ]  ↑│       opens BCHSwapCard
   └────────────────────┘       as bottom sheet
```

---

## 14. Why This Works (Key Wins)

1. **Reuses existing swap module** — `BCHSwapCard` already supports query-param token init,
   the anchor pattern is a small additive change with backward-compatible default behavior.

2. **Reuses existing data layer** — `CauldronService`, `CoinGeckoService`, `PriceService`
   all stay as-is; we add 2–3 new methods.

3. **Reuses relayer normalizers** — port `bchintents-explorer/lib/api.ts` directly
   instead of re-deriving the unified intent shape.

4. **Single Source of Truth for tokens** — `ALL_BCH_SWAP_TOKENS` already lists every
   swappable token; `token-registry.ts` is just a resolver on top.

5. **Uniswap-grade UX** — anchor pattern, click-to-detail, embedded swap, live filtered feed.

---

## 15. Open Questions

| # | Question | Impact |
|---|----------|--------|
| 1 | Does Cauldron Indexer have `/tokens/{id}/price_history`? | HIGH — CashToken chart |
| 2 | Does Cauldron Indexer have `/tokens/{id}/trades`? | OPTIONAL — we now use OUR relayer txs |
| 3 | Should anchor be on buy side or sell side by default? | LOW — UX choice; default buy |
| 4 | Should flip change which side is the anchor, or always re-anchor to buy? | MEDIUM |
| 5 | CashToken sellToken/buyToken in cashtoken-relayer — is it category hex or '0x' for BCH? | HIGH for filter |
