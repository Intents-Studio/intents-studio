// Interactive account-switcher prototype
// Sits in the top bar between logo and settings. Tap to open the account
// sheet, pick an account, Home reflects the change live.

const ACCOUNTS_SEED = [
  {
    id: 'a1',
    name: 'Main',
    grad: ['#00d26a', '#0891b2'],
    addresses: {
      eth: '0x7a2c4f9e8b1d3a6c2e9f8b1d3a6c2ef3e9',
      bch: 'bitcoincash:qr3xkj9m2v7p8t4w5q6r9n0a1z2vhm9',
      sol: '5oG2K8mF7sJ9nT4vP2cY1bRq6XaWzeUf3gHkLpQnVmZx',
      btc: 'tb1q9zpxyz3kj8m2vh7p4w5q6r9n0a1z2v',
    },
    balances: { eth: 1820.40, bch: 1204.50, sol: 890.04, btc: 372.18 },
    derivation: "m/44'/…/0",
    source: 'wdk',
  },
  {
    id: 'a2',
    name: 'Trading',
    grad: ['#a78bfa', '#ec4899'],
    addresses: {
      eth: '0x9F2b8e3aD4cA12d5e6f7B8c9D0a1B2cE48',
      bch: 'bitcoincash:qp9k82n4hxv6m3y5w7s8q1r2t4z5xw3a8',
      sol: '7vH3K9mP2sJ5nW8vQ4cY6bRq3XaWzeUf9gHkLpQnTmZy',
      btc: 'tb1qv3kj8m2vh7p4w5q6r9n0a1z2vxyz3kj',
    },
    balances: { eth: 412.20, bch: 0, sol: 1250.80, btc: 0 },
    derivation: "m/44'/…/1",
    source: 'wdk',
  },
  {
    id: 'a3',
    name: 'Vault',
    grad: ['#f59e0b', '#dc2626'],
    addresses: {
      eth: '0x4C8d2e1bF9aB3c5D7e8F9a0B1c2D3e4F5a6B7c8d',
      bch: 'bitcoincash:qz5k82n4hxv6m3y5w7s8q1r2t4z5xw3rmqp9',
      sol: '9wJ5L0nQ3tK6oX9wR5dZ7cSr4YbXafVg0hIlMqRoUnAz',
      btc: 'tb1qm2vh7p4w5q6r9n0a1z2vxyz3kj8mvh7p4',
    },
    balances: { eth: 12480.00, bch: 8204.50, sol: 0, btc: 4218.40 },
    derivation: 'imported',
    source: 'imported',
  },
];

function totalUSD(a) {
  return a.balances.eth + a.balances.bch + a.balances.sol + a.balances.btc;
}
function short(s, head = 6, tail = 4) {
  if (!s || s.length <= head + tail + 2) return s;
  return `${s.slice(0, head)}…${s.slice(-tail)}`;
}
function shortEvm(s) { return short(s, 6, 4); }

// ─── avatar (gradient with monogram) ──────────────────────────────────────
function Avatar({ account, size = 28 }) {
  const initial = (account.name || '?').slice(0, 1).toUpperCase();
  return (
    <div
      style={{
        width: size, height: size, borderRadius: 99,
        background: `linear-gradient(135deg, ${account.grad[0]}, ${account.grad[1]})`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff', fontWeight: 800, fontSize: size * 0.42,
        textShadow: '0 1px 2px rgba(0,0,0,0.3)',
        boxShadow: `0 0 0 1px ${MX.bg0}, 0 4px 12px -4px ${account.grad[0]}66`,
        flexShrink: 0,
      }}
    >
      {initial}
    </div>
  );
}

// ─── account switcher trigger (replaces the chain-stack pill) ─────────────
function AccountTrigger({ account, onClick, open }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 7,
        padding: '4px 9px 4px 4px',
        background: open ? MX.primaryDim : 'hsl(0, 0%, 4%, 0.6)',
        border: `1px solid ${open ? MX.primaryBorder : 'hsl(0, 0%, 100%, 0.08)'}`,
        borderRadius: 99,
        cursor: 'pointer',
        backdropFilter: 'blur(8px)',
        transition: 'all 0.18s ease',
        boxShadow: open
          ? `0 0 0 3px ${MX.primaryDim}`
          : '0 4px 16px -8px rgba(0,0,0,0.6)',
      }}
    >
      <Avatar account={account} size={22} />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', minWidth: 0 }}>
        <span style={{ fontSize: 11.5, fontWeight: 700, color: MX.fg, lineHeight: 1, letterSpacing: '-0.01em' }}>
          {account.name}
        </span>
        <span style={{ fontSize: 9, color: MX.fgMute, fontFamily: 'ui-monospace, monospace', marginTop: 2, lineHeight: 1 }}>
          {shortEvm(account.addresses.eth)}
        </span>
      </div>
      <ChainStack chains={['eth','bch','sol','btc']} size={11} overlap={3} />
      <div style={{
        transition: 'transform 0.2s', transform: open ? 'rotate(180deg)' : 'rotate(0)',
        color: open ? MX.primary : MX.fgMute,
      }}>
        <MI.chevD size={11} />
      </div>
    </button>
  );
}

// ─── account row in the sheet ─────────────────────────────────────────────
function AccountRow({ account, active, onSelect, onRename, copiedChain, onCopyChain, expanded, onToggleExpand }) {
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(account.name);
  const inputRef = React.useRef(null);

  React.useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = () => {
    const next = draft.trim() || account.name;
    onRename(account.id, next);
    setDraft(next);
    setEditing(false);
  };

  return (
    <div
      style={{
        background: active ? MX.primaryDim : 'hsl(0, 0%, 100%, 0.025)',
        border: `1px solid ${active ? MX.primaryBorder : MX.border}`,
        borderRadius: 14,
        overflow: 'hidden',
        transition: 'all 0.18s ease',
      }}
    >
      <div
        onClick={() => !editing && onSelect(account.id)}
        style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '10px 11px',
          cursor: editing ? 'default' : 'pointer',
        }}
      >
        <Avatar account={account} size={32} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {editing ? (
              <input
                ref={inputRef}
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onBlur={commit}
                onKeyDown={e => {
                  if (e.key === 'Enter') commit();
                  if (e.key === 'Escape') { setDraft(account.name); setEditing(false); }
                }}
                style={{
                  background: MX.bg2, border: `1px solid ${MX.primaryBorder}`,
                  borderRadius: 6, color: MX.fg, fontSize: 12.5, fontWeight: 700,
                  padding: '2px 6px', outline: 'none', maxWidth: 130,
                  fontFamily: 'inherit',
                }}
              />
            ) : (
              <>
                <span style={{ fontSize: 12.5, fontWeight: 700, color: active ? MX.primary : MX.fg, letterSpacing: '-0.01em' }}>
                  {account.name}
                </span>
                <button
                  onClick={e => { e.stopPropagation(); setEditing(true); }}
                  style={{
                    width: 16, height: 16, borderRadius: 4, border: 'none',
                    background: 'transparent', color: MX.fgFaint, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 0,
                  }}
                  title="Rename"
                >
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 20h9" />
                    <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                  </svg>
                </button>
                {account.source === 'imported' && (
                  <span style={{
                    fontSize: 8.5, padding: '1px 5px',
                    background: MX.bg2, border: `1px solid ${MX.border}`,
                    borderRadius: 4, color: MX.fgMute, fontWeight: 700, letterSpacing: '0.04em',
                  }}>IMPORTED</span>
                )}
              </>
            )}
          </div>
          <div style={{ marginTop: 3, fontSize: 10, color: MX.fgFaint, fontFamily: 'ui-monospace, monospace' }}>
            {account.derivation}
          </div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 12.5, fontWeight: 800, color: active ? MX.primary : MX.fg, fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.01em' }}>
            ${totalUSD(account).toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
          <button
            onClick={e => { e.stopPropagation(); onToggleExpand(account.id); }}
            style={{
              marginTop: 2, padding: 0, background: 'transparent', border: 'none',
              cursor: 'pointer', color: MX.fgFaint, fontSize: 9.5, fontWeight: 600,
              display: 'flex', alignItems: 'center', gap: 2,
            }}
          >
            {expanded ? 'hide' : 'addresses'}
            <span style={{ display: 'inline-block', transition: 'transform 0.2s', transform: expanded ? 'rotate(180deg)' : 'none' }}>
              <MI.chevD size={9} />
            </span>
          </button>
        </div>
        {active && (
          <div style={{
            width: 18, height: 18, borderRadius: 99,
            background: MX.primary, color: '#03130a',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            flexShrink: 0,
          }}>
            <MI.check size={11} sw={3} />
          </div>
        )}
      </div>

      {/* expanded address list */}
      {expanded && (
        <div style={{ padding: '0 11px 10px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {(['eth','bch','sol','btc']).map(ch => {
            const c = CHAIN[ch];
            const addr = account.addresses[ch];
            const isCopied = copiedChain === `${account.id}-${ch}`;
            return (
              <div key={ch} style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '6px 9px',
                background: 'hsl(0, 0%, 100%, 0.025)',
                border: `1px solid ${MX.border}`,
                borderRadius: 8,
              }}>
                <ChainGlyph chain={ch} size={15} />
                <span style={{ fontSize: 9.5, fontWeight: 700, color: c.color, letterSpacing: '0.04em', width: 26 }}>
                  {c.short}
                </span>
                <span style={{ flex: 1, fontFamily: 'ui-monospace, monospace', fontSize: 10, color: MX.fgMute, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {short(addr, 8, 6)}
                </span>
                <button
                  onClick={e => { e.stopPropagation(); onCopyChain(account.id, ch, addr); }}
                  style={{
                    width: 22, height: 22, borderRadius: 5, padding: 0,
                    background: isCopied ? MX.primaryDim : 'transparent',
                    border: 'none', color: isCopied ? MX.primary : MX.fgFaint, cursor: 'pointer',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  {isCopied ? <MI.check size={11} /> : <MI.copy size={11} />}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── account switcher sheet (slides down inside the popup) ────────────────
function AccountSheet({ accounts, activeId, onSelect, onClose, onRename, onAdd, onImport }) {
  const [expandedId, setExpandedId] = React.useState(null);
  const [copiedChain, setCopiedChain] = React.useState(null);

  const handleCopy = (accId, chain, addr) => {
    navigator.clipboard?.writeText(addr).catch(() => {});
    setCopiedChain(`${accId}-${chain}`);
    setTimeout(() => setCopiedChain(null), 1200);
  };

  return (
    <>
      {/* scrim */}
      <div
        onClick={onClose}
        style={{
          position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.55)',
          backdropFilter: 'blur(2px)', zIndex: 20,
          animation: 'mxfade 180ms ease-out',
        }}
      />
      {/* sheet */}
      <div
        style={{
          position: 'absolute', top: 0, left: 0, right: 0,
          maxHeight: '92%',
          background: MX.bg1,
          borderBottom: `1px solid ${MX.border}`,
          borderBottomLeftRadius: 20,
          borderBottomRightRadius: 20,
          boxShadow: '0 20px 60px -10px rgba(0,0,0,0.6), 0 0 0 1px hsl(0,0%,100%,0.06)',
          zIndex: 21,
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
          animation: 'mxslideDown 220ms cubic-bezier(.2,.7,.2,1)',
        }}
      >
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '12px 14px 10px',
          borderBottom: `1px solid ${MX.border}`,
          background: 'hsl(0, 0%, 100%, 0.02)',
        }}>
          <span style={{ fontSize: 13, fontWeight: 800, letterSpacing: '-0.01em' }}>Accounts</span>
          <span style={{
            fontSize: 9, padding: '2px 6px',
            background: MX.primaryDim, color: MX.primary,
            border: `1px solid ${MX.primaryBorder}`,
            borderRadius: 5, fontWeight: 700, letterSpacing: '0.04em',
          }}>
            {accounts.length}
          </span>
          <div style={{ flex: 1 }} />
          <button
            onClick={onClose}
            style={{
              width: 26, height: 26, borderRadius: 8,
              background: 'hsl(0, 0%, 100%, 0.03)', border: `1px solid ${MX.border}`,
              color: MX.fgMute, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <MI.cross size={12} />
          </button>
        </div>

        <div style={{ flex: 1, overflow: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 7 }}>
          {accounts.map(acc => (
            <AccountRow
              key={acc.id}
              account={acc}
              active={acc.id === activeId}
              onSelect={onSelect}
              onRename={onRename}
              expanded={expandedId === acc.id}
              onToggleExpand={(id) => setExpandedId(prev => prev === id ? null : id)}
              copiedChain={copiedChain}
              onCopyChain={handleCopy}
            />
          ))}
        </div>

        <div style={{
          padding: 10, display: 'flex', gap: 6,
          borderTop: `1px solid ${MX.border}`,
          background: 'hsl(0, 0%, 100%, 0.015)',
        }}>
          <button
            onClick={onAdd}
            style={{
              flex: 1, padding: '9px 8px', borderRadius: 11,
              background: MX.primaryDim, color: MX.primary,
              border: `1px solid ${MX.primaryBorder}`,
              fontSize: 11.5, fontWeight: 700, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
            }}
          >
            <MI.plus size={13} sw={2.5} />
            Create Account
          </button>
          <button
            onClick={onImport}
            style={{
              flex: 1, padding: '9px 8px', borderRadius: 11,
              background: 'hsl(0, 0%, 100%, 0.03)', color: MX.fg,
              border: `1px solid ${MX.border}`,
              fontSize: 11.5, fontWeight: 700, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
            }}
          >
            <MI.download size={13} />
            Import
          </button>
        </div>
      </div>
    </>
  );
}

// inject sheet animations once
if (typeof document !== 'undefined' && !document.getElementById('mx-sheet-kf')) {
  const st = document.createElement('style');
  st.id = 'mx-sheet-kf';
  st.textContent = `
    @keyframes mxslideDown { from { transform: translateY(-12%); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
    @keyframes mxfade { from { opacity: 0 } to { opacity: 1 } }
    @keyframes mxpop { from { transform: scale(0.95); opacity: 0 } to { transform: scale(1); opacity: 1 } }
  `;
  document.head.appendChild(st);
}

Object.assign(window, { ACCOUNTS_SEED, totalUSD, short, shortEvm, Avatar, AccountTrigger, AccountSheet });
