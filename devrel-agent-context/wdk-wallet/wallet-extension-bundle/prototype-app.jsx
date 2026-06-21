// Interactive wallet prototype — Home with live account switcher
// Centers a single 360x600 popup in the viewport and lets you really use it.

function HomeWithSwitcher() {
  // Account model — derived from seed + adjusted live via the sheet
  const [accounts, setAccounts] = React.useState(ACCOUNTS_SEED);
  const [activeId, setActiveId] = React.useState('a1');
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const [toast, setToast] = React.useState(null);
  const [balanceHidden, setBalanceHidden] = React.useState(false);
  const [tab, setTab] = React.useState('tokens');

  const active = accounts.find(a => a.id === activeId) || accounts[0];
  const total = totalUSD(active);

  // ── handlers ──
  const handleSelect = (id) => {
    if (id === activeId) { setSheetOpen(false); return; }
    setActiveId(id);
    setSheetOpen(false);
    const a = accounts.find(x => x.id === id);
    showToast(`Switched to ${a.name}`);
  };
  const handleRename = (id, name) => {
    setAccounts(prev => prev.map(a => a.id === id ? { ...a, name } : a));
    showToast(`Renamed to ${name}`);
  };
  const handleAdd = () => {
    const palette = [
      ['#00d26a', '#0891b2'], ['#a78bfa', '#ec4899'],
      ['#f59e0b', '#dc2626'], ['#3b82f6', '#8b5cf6'],
      ['#10b981', '#06b6d4'], ['#f43f5e', '#a855f7'],
    ];
    const grad = palette[accounts.length % palette.length];
    const idx = accounts.filter(a => a.source === 'wdk').length;
    const id = `a${Date.now()}`;
    const newAcc = {
      id,
      name: `Account ${accounts.length + 1}`,
      grad,
      addresses: {
        eth: `0x${Math.random().toString(16).slice(2, 10)}…${Math.random().toString(16).slice(2, 6)}`,
        bch: `bitcoincash:q${Math.random().toString(36).slice(2, 8)}…${Math.random().toString(36).slice(2, 6)}`,
        sol: `${Math.random().toString(36).slice(2, 8)}…${Math.random().toString(36).slice(2, 6)}`,
        btc: `tb1q${Math.random().toString(36).slice(2, 6)}…${Math.random().toString(36).slice(2, 6)}`,
      },
      balances: { eth: 0, bch: 0, sol: 0, btc: 0 },
      derivation: `m/44'/…/${idx}`,
      source: 'wdk',
    };
    setAccounts(prev => [...prev, newAcc]);
    setActiveId(id);
    setSheetOpen(false);
    showToast(`Created ${newAcc.name}`);
  };
  const handleImport = () => {
    showToast('Import flow → external');
  };
  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1600);
  };

  // Tokens are computed per-account
  const tokenList = [
    { chain: 'eth', symbol: 'ETH',  name: 'Ethereum',     amount: (active.balances.eth / 3340).toFixed(4),   usd: active.balances.eth, change: '+1.2' },
    { chain: 'bch', symbol: 'BCH',  name: 'Bitcoin Cash', amount: (active.balances.bch / 1).toFixed(2),      usd: active.balances.bch, change: '+3.1' },
    { chain: 'sol', symbol: 'SOL',  name: 'Solana',       amount: (active.balances.sol / 151).toFixed(3),    usd: active.balances.sol, change: '-0.8' },
    { chain: 'btc', symbol: 'BTC',  name: 'Bitcoin',      amount: (active.balances.btc / 87000).toFixed(6),  usd: active.balances.btc, change: '+1.8' },
  ].filter(t => t.usd > 0);

  return (
    <MPopup>
      {/* Top bar */}
      <div
        style={{
          position: 'relative', zIndex: 2,
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '10px 12px',
          borderBottom: `1px solid ${MX.border}`,
          background: 'hsl(0, 0%, 100%, 0.015)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <div style={{
          width: 26, height: 26, borderRadius: 8,
          background: `linear-gradient(135deg, hsl(161, 100%, 41%) 0%, hsl(161, 100%, 33%) 100%)`,
          color: '#03130a', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 900, fontFamily: 'ui-monospace, monospace', fontSize: 14,
          flexShrink: 0,
        }}>฿</div>

        <AccountTrigger
          account={active}
          onClick={() => setSheetOpen(v => !v)}
          open={sheetOpen}
        />

        <div style={{ flex: 1 }} />

        <button
          style={{
            width: 28, height: 28, borderRadius: 8,
            border: `1px solid ${MX.border}`, background: 'hsl(0, 0%, 100%, 0.03)',
            color: MX.fgMute, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
          title="Settings"
        >
          <MI.settings size={13} />
        </button>
      </div>

      {/* Account sheet overlay */}
      {sheetOpen && (
        <AccountSheet
          accounts={accounts}
          activeId={activeId}
          onSelect={handleSelect}
          onClose={() => setSheetOpen(false)}
          onRename={handleRename}
          onAdd={handleAdd}
          onImport={handleImport}
        />
      )}

      {/* Body */}
      <div style={{ padding: '12px 12px 4px', display: 'flex', flexDirection: 'column', gap: 10, position: 'relative', zIndex: 1 }}>
        <Bento
          glow
          mesh={`radial-gradient(ellipse 280px 160px at 20% 20%, ${active.grad[0]}22, transparent 60%), radial-gradient(ellipse 220px 140px at 100% 100%, ${active.grad[1]}1f, transparent 60%)`}
          style={{ padding: 16, borderRadius: 22 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Avatar account={active} size={22} />
            <div style={{ fontSize: 11.5, fontWeight: 700, letterSpacing: '-0.01em' }}>{active.name}</div>
            <span style={{
              fontSize: 9, padding: '1px 6px',
              background: 'hsl(0, 0%, 100%, 0.04)', border: `1px solid ${MX.border}`,
              borderRadius: 5, color: MX.fgMute, fontWeight: 600, fontFamily: 'ui-monospace, monospace',
            }}>
              {active.derivation}
            </span>
            <div style={{ flex: 1 }} />
            <button
              onClick={() => setBalanceHidden(v => !v)}
              style={{
                width: 22, height: 22, borderRadius: 6, padding: 0,
                background: 'transparent', border: 'none', color: MX.fgFaint, cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
              title={balanceHidden ? 'Show balance' : 'Hide balance'}
            >
              {balanceHidden ? <MI.eyeOff size={12} /> : <MI.eye size={12} />}
            </button>
          </div>

          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 32, fontWeight: 900, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', transition: 'all 0.2s' }}>
              {balanceHidden ? '••••••' : `$${Math.floor(total).toLocaleString()}`}
            </span>
            {!balanceHidden && (
              <span style={{ fontSize: 18, fontWeight: 800, color: MX.fgMute, letterSpacing: '-0.02em' }}>
                .{(total % 1).toFixed(2).slice(2)}
              </span>
            )}
            <div style={{ flex: 1 }} />
            <span style={{
              display: 'inline-flex', alignItems: 'center', gap: 3,
              padding: '2px 7px', background: MX.primaryDim, border: `1px solid ${MX.primaryBorder}`,
              borderRadius: 6, fontSize: 10.5, color: MX.primary, fontWeight: 700,
            }}>
              <MI.up size={10} stroke={MX.primary} /> 2.34%
            </span>
          </div>

          {/* Per-chain mini breakdown */}
          <div style={{ marginTop: 12, display: 'flex', gap: 6 }}>
            {[
              { c: 'eth', v: active.balances.eth },
              { c: 'bch', v: active.balances.bch },
              { c: 'sol', v: active.balances.sol },
              { c: 'btc', v: active.balances.btc },
            ].map(({ c, v }) => {
              const cc = CHAIN[c];
              return (
                <div key={c} style={{
                  flex: 1, padding: '6px 4px',
                  background: 'hsl(0, 0%, 100%, 0.025)',
                  border: `1px solid ${v > 0 ? cc.border : MX.border}`,
                  borderRadius: 9, textAlign: 'center',
                  opacity: v > 0 ? 1 : 0.5,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'center' }}>
                    <ChainGlyph chain={c} size={13} />
                  </div>
                  <div style={{ marginTop: 3, fontSize: 10, fontWeight: 700, fontVariantNumeric: 'tabular-nums', color: v > 0 ? MX.fg : MX.fgMute }}>
                    {balanceHidden ? '••' : v > 0 ? `$${Math.floor(v).toLocaleString()}` : '$0'}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Quick actions */}
          <div style={{ marginTop: 12, display: 'flex', gap: 6 }}>
            {[
              { I: MI.send, label: 'Send' },
              { I: MI.down, label: 'Receive' },
              { I: MI.swap, label: 'Swap' },
              { I: MI.plus, label: 'Buy' },
            ].map(({ I, label }, i) => (
              <button
                key={label}
                onClick={() => showToast(`${label} flow → external`)}
                style={{
                  flex: 1, padding: '10px 0', borderRadius: 12,
                  background: 'hsl(0, 0%, 100%, 0.03)',
                  border: `1px solid ${MX.border}`,
                  color: MX.fg, cursor: 'pointer',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
                  fontSize: 10.5, fontWeight: 600,
                }}
              >
                <div style={{
                  width: 26, height: 26, borderRadius: 8,
                  background: i < 3 ? MX.primaryDim : MX.bg2,
                  color: i < 3 ? MX.primary : MX.fg,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <I size={13} stroke={i < 3 ? MX.primary : MX.fg} />
                </div>
                {label}
              </button>
            ))}
          </div>
        </Bento>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 2, borderBottom: `1px solid ${MX.border}`, padding: '0 4px' }}>
          {['tokens', 'activity', 'addresses'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                padding: '8px 12px', background: 'transparent', border: 'none',
                color: t === tab ? MX.fg : MX.fgMute,
                fontWeight: 700, fontSize: 12, cursor: 'pointer',
                borderBottom: t === tab ? `2px solid ${MX.primary}` : '2px solid transparent',
                marginBottom: -1, letterSpacing: '-0.005em',
                textTransform: 'capitalize',
              }}
            >
              {t}
            </button>
          ))}
          <div style={{ flex: 1 }} />
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 8px',
            background: 'hsl(0, 0%, 100%, 0.025)', border: `1px solid ${MX.border}`,
            borderRadius: 99, fontSize: 9.5, color: MX.fgMute, fontWeight: 600,
            alignSelf: 'center', marginBottom: 4,
          }}>
            {tokenList.length} assets
          </span>
        </div>
      </div>

      {/* Tab content */}
      <div style={{ flex: 1, overflow: 'auto', padding: '4px 12px 12px', display: 'flex', flexDirection: 'column', gap: 4, position: 'relative', zIndex: 1 }}>
        {tab === 'tokens' && tokenList.length > 0 && tokenList.map((t) => (
          <MTokenRow
            key={`${active.id}-${t.chain}-${t.symbol}`}
            chain={t.chain}
            symbol={t.symbol}
            name={t.name}
            amount={balanceHidden ? '••••' : t.amount}
            usd={balanceHidden ? '••••' : `$${t.usd.toFixed(2)}`}
            change={t.change}
          />
        ))}
        {tab === 'tokens' && tokenList.length === 0 && (
          <div style={{
            padding: '24px 16px', textAlign: 'center',
            color: MX.fgMute, fontSize: 12,
          }}>
            <div style={{ marginBottom: 8, opacity: 0.6 }}>
              <ChainStack chains={['eth','bch','sol','btc']} size={20} overlap={6} />
            </div>
            <div style={{ fontWeight: 700, color: MX.fg, marginBottom: 3 }}>No assets yet</div>
            <div>Send some BCH, ETH, SOL or BTC to <strong>{active.name}</strong> to get started.</div>
          </div>
        )}
        {tab === 'activity' && (
          <div style={{ padding: '24px 16px', textAlign: 'center', color: MX.fgMute, fontSize: 12 }}>
            No transactions for <strong>{active.name}</strong>.
          </div>
        )}
        {tab === 'addresses' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            {(['eth','bch','sol','btc']).map(ch => {
              const c = CHAIN[ch];
              return (
                <div key={ch} style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '9px 11px',
                  background: 'hsl(0, 0%, 100%, 0.025)',
                  border: `1px solid ${MX.border}`,
                  borderRadius: 11,
                }}>
                  <ChainGlyph chain={ch} size={20} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: c.color, letterSpacing: '-0.01em' }}>{c.name}</div>
                    <div style={{ fontSize: 10, color: MX.fgMute, fontFamily: 'ui-monospace, monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {short(active.addresses[ch], 10, 6)}
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      navigator.clipboard?.writeText(active.addresses[ch]).catch(() => {});
                      showToast(`Copied ${c.short} address`);
                    }}
                    style={{
                      width: 26, height: 26, borderRadius: 7, border: 'none',
                      background: 'hsl(0, 0%, 100%, 0.04)', color: MX.fgMute, cursor: 'pointer',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}
                  >
                    <MI.copy size={11} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom nav */}
      <div
        style={{
          position: 'relative', zIndex: 2,
          display: 'flex',
          padding: '6px 8px 8px',
          gap: 2,
          borderTop: `1px solid ${MX.border}`,
          background: 'hsl(0, 0%, 100%, 0.015)',
          backdropFilter: 'blur(12px)',
        }}
      >
        {[
          { id: 'home', label: 'Wallet', I: MI.home },
          { id: 'send', label: 'Send', I: MI.send },
          { id: 'recv', label: 'Receive', I: MI.down },
          { id: 'set', label: 'Settings', I: MI.settings },
        ].map(({ id, label, I }) => {
          const on = id === 'home';
          return (
            <button
              key={id}
              onClick={() => showToast(`${label} → external`)}
              style={{
                flex: 1, padding: '6px 0', borderRadius: 10,
                background: on ? MX.primaryDim : 'transparent',
                border: 'none', color: on ? MX.primary : MX.fgMute,
                cursor: 'pointer', display: 'flex', flexDirection: 'column',
                alignItems: 'center', gap: 3, fontSize: 9.5, fontWeight: 600,
              }}
            >
              <I size={17} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      {/* Toast */}
      {toast && (
        <div
          style={{
            position: 'absolute', bottom: 70, left: '50%',
            transform: 'translateX(-50%)',
            padding: '7px 14px',
            background: 'hsl(0, 0%, 8%, 0.95)',
            border: `1px solid ${MX.primaryBorder}`,
            borderRadius: 99,
            fontSize: 11, fontWeight: 600, color: MX.fg,
            zIndex: 30,
            display: 'flex', alignItems: 'center', gap: 6,
            backdropFilter: 'blur(10px)',
            boxShadow: '0 10px 30px -10px rgba(0,0,0,0.6)',
            animation: 'mxpop 220ms cubic-bezier(.2,.7,.2,1)',
            whiteSpace: 'nowrap',
          }}
        >
          <MI.check size={11} stroke={MX.primary} sw={2.5} />
          {toast}
        </div>
      )}
    </MPopup>
  );
}

// ─── App shell: centered popup, instructions on the side ──────────────────
function PrototypeApp() {
  return (
    <div style={{
      minHeight: '100vh', width: '100%',
      background: '#050505',
      color: MX.fg, fontFamily: 'Inter, system-ui, sans-serif',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 24, gap: 36, flexWrap: 'wrap',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* ambient backdrop */}
      <div aria-hidden style={{
        position: 'absolute', inset: 0, pointerEvents: 'none',
        background: `
          radial-gradient(ellipse 600px 400px at 20% 30%, hsl(161, 100%, 41%, 0.1), transparent 60%),
          radial-gradient(ellipse 500px 350px at 80% 70%, hsl(258, 90%, 66%, 0.06), transparent 60%)
        `,
      }} />

      {/* Phone-like frame around the popup */}
      <div style={{
        position: 'relative', zIndex: 1,
        width: 360, height: 600,
        borderRadius: 28,
        padding: 0,
        background: '#0a0a0c',
        boxShadow: '0 0 0 1px hsl(0, 0%, 100%, 0.06), 0 30px 80px -20px rgba(0,0,0,0.7), 0 0 80px -20px hsl(161, 100%, 41%, 0.2)',
        overflow: 'hidden',
      }}>
        <HomeWithSwitcher />
      </div>

      {/* Side legend */}
      <div style={{
        position: 'relative', zIndex: 1,
        width: 260, color: MX.fgMute, fontSize: 12.5, lineHeight: 1.6,
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: 6,
          fontSize: 10, fontWeight: 700, color: MX.primary,
          letterSpacing: '0.12em', textTransform: 'uppercase', marginBottom: 8,
        }}>
          <LiveDot size={6} />
          Interactive prototype
        </div>
        <div style={{ fontSize: 18, fontWeight: 900, color: MX.fg, letterSpacing: '-0.02em', marginBottom: 8 }}>
          Account switcher
        </div>
        <div style={{ marginBottom: 14, fontSize: 12 }}>
          Multi-account, multi-chain. One BIP-39 seed → many derivation indices → each one carries an ETH + BCH + SOL + BTC address.
        </div>

        <ol style={{ paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12, margin: 0 }}>
          <li>Tap the avatar pill in the top bar.</li>
          <li>Pick another account — Home, balance and tokens update live.</li>
          <li>Tap <em>addresses</em> on any row to expand all four chain addresses; tap copy to test.</li>
          <li>Click the pencil to inline-rename. Enter to commit.</li>
          <li><strong style={{ color: MX.primary }}>+ Create Account</strong> spins up a fresh derivation index.</li>
          <li>Eye icon toggles balance privacy across all chains.</li>
        </ol>

        <div style={{
          marginTop: 16, padding: '10px 12px',
          background: 'hsl(0, 0%, 100%, 0.025)',
          border: `1px solid ${MX.border}`, borderRadius: 10,
          fontSize: 11, color: MX.fgMute,
        }}>
          <strong style={{ color: MX.fg }}>Why a single switcher</strong> — instead of one switcher per chain, accounts are the unit. Switching jumps to a different derivation index of the WDK seed; each index already gives you all four chain addresses.
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<PrototypeApp />);
