// Morphic multichain wallet — primitives & tokens
// Sourced from frontend/src/index.css (Morphic Design System).
//   primary  hsl(161 100% 41%)   emerald
//   bg       hsl(240 10% 3.9%)   near-black
//   muted    hsl(240 3.7% 15.9%)
//   border   hsl(240 3.7% 15.9%) (token-aliased — visually dark)
// Per-chain colors mirror frontend/src/components/wallet/WalletAddressesTab.tsx.

const MX = /* morphic xtokens */ {
  // Brand
  primary: 'hsl(161, 100%, 41%)',
  primaryDim: 'hsl(161, 100%, 41%, 0.12)',
  primaryBorder: 'hsl(161, 100%, 41%, 0.3)',
  primarySoft: 'hsl(161, 100%, 41%, 0.06)',
  primaryGlow: '0 0 60px -15px hsl(161, 100%, 41%, 0.5)',

  // Surfaces (zinc-950 / zinc-900 / zinc-800)
  bg0: 'hsl(240, 10%, 3.9%)',         // body
  bg1: 'hsl(240, 6%, 9%)',            // bento-card body
  bg2: 'hsl(240, 5%, 14%)',           // input / elevated
  bg3: 'hsl(240, 5%, 18%)',           // hover

  // Text
  fg: 'hsl(0, 0%, 98%)',
  fgMute: 'hsl(240, 5%, 64.9%)',
  fgFaint: 'hsl(240, 5%, 40%)',

  // Border
  border: 'hsl(0, 0%, 100%, 0.06)',
  borderStrong: 'hsl(0, 0%, 100%, 0.1)',

  // Status
  amber: '#fbbf24',
  amberDim: 'hsl(43, 96%, 56%, 0.12)',
  amberBorder: 'hsl(43, 96%, 56%, 0.25)',
  red: '#ef4444',
  redDim: 'hsl(0, 84%, 60%, 0.12)',
  redBorder: 'hsl(0, 84%, 60%, 0.25)',
};

// Chain palette — mirrors COLOR_MAP in WalletAddressesTab.
const CHAIN = {
  bch:  { color: 'hsl(161, 100%, 41%)',  bg: 'hsl(161, 100%, 41%, 0.1)',  border: 'hsl(161, 100%, 41%, 0.25)',  name: 'Bitcoin Cash', short: 'BCH',  net: 'Mainnet' },
  eth:  { color: '#60a5fa',              bg: 'hsl(217, 91%, 60%, 0.1)',   border: 'hsl(217, 91%, 60%, 0.25)',   name: 'Ethereum',     short: 'ETH',  net: 'Sepolia' },
  bnb:  { color: '#facc15',              bg: 'hsl(48, 96%, 53%, 0.1)',    border: 'hsl(48, 96%, 53%, 0.25)',    name: 'BNB Chain',    short: 'BNB',  net: 'Mainnet' },
  sol:  { color: '#a78bfa',              bg: 'hsl(258, 90%, 66%, 0.1)',   border: 'hsl(258, 90%, 66%, 0.25)',   name: 'Solana',       short: 'SOL',  net: 'Devnet' },
  btc:  { color: '#fb923c',              bg: 'hsl(25, 95%, 53%, 0.1)',    border: 'hsl(25, 95%, 53%, 0.25)',    name: 'Bitcoin',      short: 'BTC',  net: 'Testnet' },
};

// ─── popup shell (with grainy noise + ambient mesh) ───────────────────────
function MPopup({ children, style }) {
  return (
    <div
      style={{
        width: 360,
        height: 600,
        background: MX.bg0,
        color: MX.fg,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 14,
        lineHeight: 1.4,
        overflow: 'hidden',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        WebkitFontSmoothing: 'antialiased',
        ...style,
      }}
    >
      {/* mesh gradient ambient backdrop */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: `
            radial-gradient(ellipse 320px 200px at 20% 0%, hsl(161, 100%, 41%, 0.12), transparent 60%),
            radial-gradient(ellipse 400px 240px at 100% 100%, hsl(258, 90%, 66%, 0.06), transparent 60%)
          `,
        }}
      />
      {/* grainy noise overlay — same SVG as .grainy */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: 0.05,
          mixBlendMode: 'overlay',
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
        {children}
      </div>
    </div>
  );
}

// ─── buttons ──────────────────────────────────────────────────────────────
function MPrimary({ children, icon, danger, disabled, style, h = 44 }) {
  return (
    <button
      disabled={disabled}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        width: '100%',
        height: h,
        borderRadius: 14,
        border: 'none',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        background: danger
          ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
          : `linear-gradient(135deg, hsl(161, 100%, 41%) 0%, hsl(161, 100%, 35%) 100%)`,
        color: '#03130a',
        fontWeight: 700,
        fontSize: 13.5,
        letterSpacing: '-0.01em',
        boxShadow: danger
          ? '0 0 0 1px rgba(239,68,68,0.4), 0 8px 24px -8px rgba(239,68,68,0.6)'
          : '0 0 0 1px hsl(161, 100%, 41%, 0.4), 0 8px 24px -8px hsl(161, 100%, 41%, 0.6)',
        ...style,
      }}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

function MSecondary({ children, icon, danger, style, h = 44 }) {
  return (
    <button
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        width: '100%',
        height: h,
        borderRadius: 14,
        background: 'hsl(0, 0%, 100%, 0.03)',
        border: `1px solid ${MX.borderStrong}`,
        color: danger ? MX.red : MX.fg,
        fontWeight: 600,
        fontSize: 13,
        cursor: 'pointer',
        backdropFilter: 'blur(8px)',
        ...style,
      }}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

// ─── bento card (rounded-3xl, subtle border, optional mesh) ───────────────
function Bento({ children, style, mesh, glow }) {
  return (
    <div
      style={{
        position: 'relative',
        background: MX.bg1,
        border: `1px solid hsl(0, 0%, 100%, 0.05)`,
        borderRadius: 20,
        padding: 16,
        overflow: 'hidden',
        boxShadow: glow ? MX.primaryGlow : 'none',
        ...style,
      }}
    >
      {mesh && (
        <div
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            background: mesh,
            opacity: 1,
          }}
        />
      )}
      <div style={{ position: 'relative' }}>{children}</div>
    </div>
  );
}

// ─── input ────────────────────────────────────────────────────────────────
function MInput({ placeholder, value, suffix, focused, mono, type = 'text' }) {
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        height: 44,
        background: 'hsl(0, 0%, 100%, 0.03)',
        border: `1px solid ${focused ? MX.primaryBorder : MX.border}`,
        borderRadius: 12,
        padding: '0 14px',
        boxShadow: focused ? `0 0 0 3px ${MX.primaryDim}` : 'none',
      }}
    >
      <div
        style={{
          flex: 1,
          color: value ? MX.fg : MX.fgFaint,
          fontSize: 13.5,
          fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'inherit',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {type === 'password' && value ? '•'.repeat(Math.min(value.length, 14)) : value || placeholder}
      </div>
      {suffix && <div style={{ marginLeft: 8 }}>{suffix}</div>}
    </div>
  );
}

// ─── chain logo (stylized — original glyphs, no copyright issue) ──────────
function ChainGlyph({ chain, size = 20 }) {
  const s = size;
  if (chain === 'bch') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="12" fill={CHAIN.bch.color} />
        <text x="12" y="17" textAnchor="middle" fontSize="14" fontWeight="900" fill="#03130a" fontFamily="ui-monospace, monospace">฿</text>
      </svg>
    );
  }
  if (chain === 'eth') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="12" fill="#1e293b" />
        <path d="M12 4 L12 10.2 L17 12.4 Z" fill="#a5b4fc" />
        <path d="M12 4 L7 12.4 L12 10.2 Z" fill="#dbeafe" />
        <path d="M12 14.4 L7 13 L12 20 Z" fill="#a5b4fc" />
        <path d="M12 20 L17 13 L12 14.4 Z" fill="#dbeafe" />
      </svg>
    );
  }
  if (chain === 'bnb') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="12" fill="#fbbf24" />
        <path d="M12 5 L9 8 L12 11 L15 8 Z M5 12 L8 9 L11 12 L8 15 Z M19 12 L16 9 L13 12 L16 15 Z M12 13 L9 16 L12 19 L15 16 Z" fill="#1f2937" />
      </svg>
    );
  }
  if (chain === 'sol') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="12" fill="#0f0f17" />
        <defs>
          <linearGradient id="solg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9945ff" />
            <stop offset="100%" stopColor="#14f195" />
          </linearGradient>
        </defs>
        <path d="M7 9 L17 9 L15 11 L5 11 Z" fill="url(#solg)" />
        <path d="M5 13 L15 13 L17 15 L7 15 Z" fill="url(#solg)" />
        <path d="M5 7 L15 7 L17 9 L7 9 Z" fill="url(#solg)" opacity="0.5" />
      </svg>
    );
  }
  if (chain === 'btc') {
    return (
      <svg width={s} height={s} viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="12" fill="#fb923c" />
        <text x="12" y="17" textAnchor="middle" fontSize="14" fontWeight="900" fill="#fff" fontFamily="ui-monospace, monospace">₿</text>
      </svg>
    );
  }
  return null;
}

// ─── chain stack pill (overlapping logos — used in connect button + top bar) ──
function ChainStack({ chains = ['eth', 'bch', 'sol', 'btc'], size = 18, overlap = 6 }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center' }}>
      {chains.map((c, i) => (
        <div
          key={c}
          style={{
            marginLeft: i === 0 ? 0 : -overlap,
            width: size + 2,
            height: size + 2,
            borderRadius: 99,
            background: MX.bg0,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: `1.5px solid ${MX.bg0}`,
            zIndex: chains.length - i,
            position: 'relative',
          }}
        >
          <ChainGlyph chain={c} size={size} />
        </div>
      ))}
    </div>
  );
}

// ─── chain badge (used in token rows / address rows) ──────────────────────
function ChainBadge({ chain, network }) {
  const c = CHAIN[chain];
  return (
    <span
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '2px 7px',
        background: c.bg,
        border: `1px solid ${c.border}`,
        borderRadius: 6,
        color: c.color,
        fontSize: 9,
        fontWeight: 700,
        letterSpacing: '0.04em',
        textTransform: 'uppercase',
      }}
    >
      {c.short}
      {network && <span style={{ opacity: 0.7 }}>· {network}</span>}
    </span>
  );
}

// ─── live emerald dot with ping ───────────────────────────────────────────
function LiveDot({ size = 8 }) {
  return (
    <span style={{ position: 'relative', display: 'inline-flex', width: size, height: size }}>
      <span
        style={{
          position: 'absolute', inset: 0, borderRadius: 99,
          background: MX.primary, opacity: 0.55,
          animation: 'mxping 1.6s cubic-bezier(0,0,.2,1) infinite',
        }}
      />
      <span
        style={{
          position: 'relative', width: size, height: size, borderRadius: 99,
          background: MX.primary,
          boxShadow: `0 0 8px ${MX.primary}`,
        }}
      />
    </span>
  );
}

// ─── icons (same minimal stroked set as v1) ───────────────────────────────
const MIconBase = ({ children, size = 16, stroke = 'currentColor', fill = 'none', sw = 2 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke}
       strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    {children}
  </svg>
);
const MI = {
  back: (p) => <MIconBase {...p}><path d="M19 12H5M12 19l-7-7 7-7" /></MIconBase>,
  next: (p) => <MIconBase {...p}><path d="M5 12h14M12 5l7 7-7 7" /></MIconBase>,
  up: (p) => <MIconBase {...p}><path d="M12 19V5M5 12l7-7 7 7" /></MIconBase>,
  down: (p) => <MIconBase {...p}><path d="M12 5v14M19 12l-7 7-7-7" /></MIconBase>,
  plus: (p) => <MIconBase {...p}><path d="M12 5v14M5 12h14" /></MIconBase>,
  copy: (p) => <MIconBase {...p}><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></MIconBase>,
  check: (p) => <MIconBase {...p}><path d="M20 6L9 17l-5-5" /></MIconBase>,
  cross: (p) => <MIconBase {...p}><path d="M18 6L6 18M6 6l12 12" /></MIconBase>,
  lock: (p) => <MIconBase {...p}><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></MIconBase>,
  eye: (p) => <MIconBase {...p}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></MIconBase>,
  eyeOff: (p) => <MIconBase {...p}><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" /></MIconBase>,
  settings: (p) => <MIconBase {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></MIconBase>,
  home: (p) => <MIconBase {...p}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22V12h6v10" /></MIconBase>,
  send: (p) => <MIconBase {...p}><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></MIconBase>,
  swap: (p) => <MIconBase {...p}><path d="M7 16V4M3 8l4-4 4 4M17 8v12M21 16l-4 4-4-4" /></MIconBase>,
  warn: (p) => <MIconBase {...p}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><path d="M12 9v4M12 17h.01" /></MIconBase>,
  chevR: (p) => <MIconBase {...p}><path d="M9 18l6-6-6-6" /></MIconBase>,
  chevD: (p) => <MIconBase {...p}><path d="M6 9l6 6 6-6" /></MIconBase>,
  paste: (p) => <MIconBase {...p}><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><rect x="8" y="2" width="8" height="4" rx="1" /></MIconBase>,
  shield: (p) => <MIconBase {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></MIconBase>,
  ext: (p) => <MIconBase {...p}><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" /></MIconBase>,
  refresh: (p) => <MIconBase {...p}><polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" /><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" /></MIconBase>,
  logout: (p) => <MIconBase {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></MIconBase>,
  key: (p) => <MIconBase {...p}><path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 1 1-7.778 7.778 5.5 5.5 0 0 1 7.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" /></MIconBase>,
  bell: (p) => <MIconBase {...p}><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.73 21a2 2 0 0 1-3.46 0" /></MIconBase>,
  download: (p) => <MIconBase {...p}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></MIconBase>,
};

// ─── QR code (deterministic noise pattern) ────────────────────────────────
function MQR({ size = 168, seed = 'addr', color = '#0b0b0b' }) {
  const cells = 25;
  const cellSize = size / cells;
  const pattern = React.useMemo(() => {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) | 0;
    const grid = [];
    for (let y = 0; y < cells; y++) {
      const row = [];
      for (let x = 0; x < cells; x++) {
        h = (h * 1103515245 + 12345) & 0x7fffffff;
        row.push((h % 100) < 50);
      }
      grid.push(row);
    }
    const place = (sx, sy) => {
      for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
        const edge = x === 0 || x === 6 || y === 0 || y === 6;
        const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        grid[sy + y][sx + x] = edge || inner;
      }
      for (let y = -1; y <= 7; y++) for (let x = -1; x <= 7; x++) {
        if (x === -1 || x === 7 || y === -1 || y === 7) {
          const gy = sy + y, gx = sx + x;
          if (gy >= 0 && gy < cells && gx >= 0 && gx < cells) grid[gy][gx] = false;
        }
      }
    };
    place(0, 0); place(cells - 7, 0); place(0, cells - 7);
    return grid;
  }, [seed]);

  return (
    <div style={{ width: size + 16, height: size + 16, background: '#fff', borderRadius: 14, padding: 8, boxSizing: 'border-box' }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges">
        {pattern.map((row, y) =>
          row.map((on, x) => on ? <rect key={`${x}-${y}`} x={x * cellSize} y={y * cellSize} width={cellSize} height={cellSize} fill={color} /> : null)
        )}
      </svg>
    </div>
  );
}

// inject ping keyframes once
if (typeof document !== 'undefined' && !document.getElementById('mx-kf')) {
  const st = document.createElement('style');
  st.id = 'mx-kf';
  st.textContent = `
    @keyframes mxping { 0% { transform: scale(1); opacity: .7 } 80%,100% { transform: scale(2.2); opacity: 0 } }
    @keyframes mxshim { to { transform: translateX(100%) } }
    @keyframes mxfloat { 0%,100% { transform: translateY(0) } 50% { transform: translateY(-4px) } }
  `;
  document.head.appendChild(st);
}

Object.assign(window, {
  MX, CHAIN, MPopup, MPrimary, MSecondary, Bento, MInput,
  ChainGlyph, ChainStack, ChainBadge, LiveDot, MI, MQR,
});
