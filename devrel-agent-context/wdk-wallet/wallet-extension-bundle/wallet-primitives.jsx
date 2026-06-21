// Shared primitives + tokens for the BCH Intents Wallet extension popup.
// Matches the spec in 05-extension-ui-design.md exactly:
//   accent #00d26a, bg-base #090a0f, cards 20px, buttons 14px, inputs 12px

const WT = /* wallet tokens */ {
  accent: '#00d26a',
  accentHover: '#00b85e',
  accentDim: 'rgba(0, 210, 106, 0.12)',
  accentBorder: 'rgba(0, 210, 106, 0.25)',

  bgBase: '#090a0f',
  bgSurface: '#111318',
  bgElevated: '#191c24',

  textPrimary: '#f8f8f8',
  textSecondary: '#9ca3af',
  textMuted: '#4b5563',

  success: '#00d26a',
  warning: '#f59e0b',
  error: '#ef4444',
  info: '#3b82f6',

  border: 'rgba(255,255,255,0.08)',
  borderFocus: 'rgba(0, 210, 106, 0.4)',
};

// ─── popup shell ──────────────────────────────────────────────────────────
function Popup({ children, style }) {
  return (
    <div
      style={{
        width: 360,
        height: 600,
        background: WT.bgBase,
        color: WT.textPrimary,
        fontFamily:
          'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif',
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
      {children}
    </div>
  );
}

// ─── buttons ──────────────────────────────────────────────────────────────
function PrimaryButton({ children, icon, style, danger, disabled }) {
  return (
    <button
      disabled={disabled}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        width: '100%',
        height: 48,
        borderRadius: 14,
        border: 'none',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.4 : 1,
        background: danger
          ? 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)'
          : `linear-gradient(135deg, ${WT.accent} 0%, ${WT.accentHover} 100%)`,
        color: '#fff',
        fontWeight: 700,
        fontSize: 14,
        letterSpacing: '-0.01em',
        boxShadow: danger
          ? '0 8px 20px -8px rgba(239,68,68,0.5)'
          : '0 8px 20px -8px rgba(0,210,106,0.5)',
        ...style,
      }}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

function SecondaryButton({ children, icon, style, danger }) {
  return (
    <button
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        width: '100%',
        height: 48,
        borderRadius: 14,
        background: 'rgba(255,255,255,0.05)',
        border: `1px solid ${WT.border}`,
        color: danger ? WT.error : 'rgba(255,255,255,0.80)',
        fontWeight: 600,
        fontSize: 14,
        cursor: 'pointer',
        letterSpacing: '-0.01em',
        ...style,
      }}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}

// ─── input ────────────────────────────────────────────────────────────────
function TextInput({ placeholder, value, suffix, focused, type = 'text' }) {
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        height: 48,
        background: 'rgba(255,255,255,0.04)',
        border: `1px solid ${focused ? WT.borderFocus : WT.border}`,
        borderRadius: 12,
        padding: '0 16px',
        boxShadow: focused ? `0 0 0 3px ${WT.accentDim}` : 'none',
        transition: 'all 0.15s',
      }}
    >
      <div
        style={{
          flex: 1,
          color: value ? WT.textPrimary : WT.textMuted,
          fontSize: 14,
          fontFamily: type === 'address' ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'inherit',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {type === 'password' && value ? '•'.repeat(value.length) : value || placeholder}
      </div>
      {suffix && <div style={{ marginLeft: 8 }}>{suffix}</div>}
    </div>
  );
}

// ─── card ─────────────────────────────────────────────────────────────────
function Card({ children, style }) {
  return (
    <div
      style={{
        background: WT.bgSurface,
        border: `1px solid ${WT.border}`,
        borderRadius: 20,
        padding: 20,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

// ─── network badge ────────────────────────────────────────────────────────
function NetworkBadge({ network = 'Chipnet', withChevron = true }) {
  const isChipnet = network === 'Chipnet';
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 99,
        background: isChipnet ? 'rgba(245,158,11,0.15)' : WT.accentDim,
        color: isChipnet ? WT.warning : WT.accent,
        fontSize: 11,
        fontWeight: 600,
        letterSpacing: '0.01em',
        border: `1px solid ${isChipnet ? 'rgba(245,158,11,0.25)' : WT.accentBorder}`,
      }}
    >
      <span
        style={{
          width: 6,
          height: 6,
          borderRadius: 99,
          background: isChipnet ? WT.warning : WT.accent,
          boxShadow: `0 0 8px ${isChipnet ? WT.warning : WT.accent}`,
        }}
      />
      {network}
      {withChevron && <span style={{ opacity: 0.6, fontSize: 9 }}>▼</span>}
    </div>
  );
}

// ─── BCH logo (placeholder mark, original) ────────────────────────────────
function BCHMark({ size = 40 }) {
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        background: `linear-gradient(135deg, ${WT.accent} 0%, ${WT.accentHover} 100%)`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: '#03130a',
        fontWeight: 900,
        fontSize: size * 0.5,
        letterSpacing: '-0.04em',
        boxShadow: '0 8px 24px -8px rgba(0,210,106,0.5)',
      }}
    >
      ₿
    </div>
  );
}

// ─── icons — minimal stroked set ──────────────────────────────────────────
const IconBase = ({ children, size = 16, stroke = 'currentColor', fill = 'none' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={fill}
    stroke={stroke}
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{ flexShrink: 0 }}
  >
    {children}
  </svg>
);

const Icon = {
  arrowLeft: (p) => <IconBase {...p}><path d="M19 12H5M12 19l-7-7 7-7" /></IconBase>,
  arrowRight: (p) => <IconBase {...p}><path d="M5 12h14M12 5l7 7-7 7" /></IconBase>,
  arrowUp: (p) => <IconBase {...p}><path d="M12 19V5M5 12l7-7 7 7" /></IconBase>,
  arrowDown: (p) => <IconBase {...p}><path d="M12 5v14M19 12l-7 7-7-7" /></IconBase>,
  plus: (p) => <IconBase {...p}><path d="M12 5v14M5 12h14" /></IconBase>,
  copy: (p) => <IconBase {...p}><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></IconBase>,
  check: (p) => <IconBase {...p}><path d="M20 6L9 17l-5-5" /></IconBase>,
  cross: (p) => <IconBase {...p}><path d="M18 6L6 18M6 6l12 12" /></IconBase>,
  lock: (p) => <IconBase {...p}><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></IconBase>,
  eye: (p) => <IconBase {...p}><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></IconBase>,
  settings: (p) => <IconBase {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></IconBase>,
  home: (p) => <IconBase {...p}><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><path d="M9 22V12h6v10" /></IconBase>,
  send: (p) => <IconBase {...p}><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></IconBase>,
  receive: (p) => <IconBase {...p}><path d="M12 5v14M19 12l-7 7-7-7" /></IconBase>,
  swap: (p) => <IconBase {...p}><path d="M7 16V4M3 8l4-4 4 4M17 8v12M21 16l-4 4-4-4" /></IconBase>,
  warning: (p) => <IconBase {...p}><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" /><path d="M12 9v4M12 17h.01" /></IconBase>,
  chevronRight: (p) => <IconBase {...p}><path d="M9 18l6-6-6-6" /></IconBase>,
  chevronDown: (p) => <IconBase {...p}><path d="M6 9l6 6 6-6" /></IconBase>,
  globe: (p) => <IconBase {...p}><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></IconBase>,
  paste: (p) => <IconBase {...p}><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><rect x="8" y="2" width="8" height="4" rx="1" /></IconBase>,
  shield: (p) => <IconBase {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /></IconBase>,
};

// ─── tiny QR placeholder ──────────────────────────────────────────────────
// Pseudo-random but deterministic grid that looks like a real QR.
function QRCode({ size = 180, seed = 'bitcoincash:qrxyz' }) {
  const cells = 25;
  const cellSize = size / cells;
  // Simple hash → pattern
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
    // Force position markers (3 corners)
    const place = (sx, sy) => {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 7; x++) {
          const edge = x === 0 || x === 6 || y === 0 || y === 6;
          const inner = x >= 2 && x <= 4 && y >= 2 && y <= 4;
          grid[sy + y][sx + x] = edge || inner;
        }
      }
      // Clear the moat just outside the finder
      for (let y = -1; y <= 7; y++) {
        for (let x = -1; x <= 7; x++) {
          if (x === -1 || x === 7 || y === -1 || y === 7) {
            const gy = sy + y, gx = sx + x;
            if (gy >= 0 && gy < cells && gx >= 0 && gx < cells) grid[gy][gx] = false;
          }
        }
      }
    };
    place(0, 0);
    place(cells - 7, 0);
    place(0, cells - 7);
    return grid;
  }, [seed]);

  return (
    <div
      style={{
        width: size,
        height: size,
        background: '#fff',
        borderRadius: 12,
        padding: 8,
        boxSizing: 'border-box',
      }}
    >
      <svg width={size - 16} height={size - 16} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges">
        {pattern.map((row, y) =>
          row.map((on, x) =>
            on ? <rect key={`${x}-${y}`} x={x * cellSize} y={y * cellSize} width={cellSize} height={cellSize} fill="#0b0b0b" /> : null
          )
        )}
      </svg>
    </div>
  );
}

// Export to window so sibling Babel scripts can use them.
Object.assign(window, {
  WT, Popup, PrimaryButton, SecondaryButton, TextInput, Card,
  NetworkBadge, BCHMark, Icon, QRCode,
});
