// Main wallet screens (5-7): Home, Send, Receive

// ─── shared: top bar ──────────────────────────────────────────────────────
function TopBar({ network = 'Chipnet', showLogo = true, title, onBack }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '12px 14px',
        borderBottom: `1px solid ${WT.border}`,
        background: 'rgba(255,255,255,0.01)',
      }}
    >
      {onBack && (
        <button
          style={{
            width: 30, height: 30, borderRadius: 8,
            border: `1px solid ${WT.border}`,
            background: 'rgba(255,255,255,0.03)', color: WT.textPrimary,
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Icon.arrowLeft size={15} />
        </button>
      )}
      {showLogo && !onBack && (
        <>
          <BCHMark size={26} />
          <div style={{ fontSize: 13, fontWeight: 700 }}>BCH Intents</div>
        </>
      )}
      {title && <div style={{ fontSize: 14, fontWeight: 700 }}>{title}</div>}

      <div style={{ flex: 1 }} />

      <NetworkBadge network={network} />

      {!onBack && (
        <button
          style={{
            width: 30, height: 30, borderRadius: 8,
            border: `1px solid ${WT.border}`,
            background: 'rgba(255,255,255,0.03)', color: WT.textSecondary,
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Icon.settings size={15} />
        </button>
      )}
    </div>
  );
}

// ─── shared: bottom nav ───────────────────────────────────────────────────
function BottomNav({ active = 'home' }) {
  const items = [
    { id: 'home', label: 'Home', I: Icon.home },
    { id: 'send', label: 'Send', I: Icon.send },
    { id: 'recv', label: 'Recv', I: Icon.arrowDown },
    { id: 'set', label: 'Set', I: Icon.settings },
  ];
  return (
    <div
      style={{
        display: 'flex',
        padding: '8px 8px 10px',
        gap: 4,
        borderTop: `1px solid ${WT.border}`,
        background: 'rgba(255,255,255,0.02)',
      }}
    >
      {items.map(({ id, label, I }) => {
        const on = id === active;
        return (
          <button
            key={id}
            style={{
              flex: 1, padding: '8px 0', borderRadius: 10,
              background: on ? WT.accentDim : 'transparent',
              border: 'none', color: on ? WT.accent : WT.textSecondary,
              cursor: 'pointer',
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
              fontSize: 10, fontWeight: 600,
            }}
          >
            <I size={18} />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── shared: quick action ─────────────────────────────────────────────────
function QuickAction({ icon, label }) {
  return (
    <button
      style={{
        flex: 1,
        padding: '12px 0',
        borderRadius: 16,
        background: WT.bgElevated,
        border: `1px solid ${WT.border}`,
        color: WT.textPrimary,
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 6,
        fontSize: 11,
        fontWeight: 600,
      }}
    >
      <div
        style={{
          width: 32, height: 32, borderRadius: 10,
          background: WT.accentDim, color: WT.accent,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        {icon}
      </div>
      {label}
    </button>
  );
}

// ─── Screen 5 — Home ──────────────────────────────────────────────────────
function ScreenHome() {
  const fullAddr = 'bitcoincash:qr3xkj9m2v7p8t4w5q6r9n0a1z2vhm9';
  const short = 'bitcoincash:qr3xk...vhm9';
  return (
    <Popup>
      <TopBar network="Chipnet" />

      <div style={{ padding: '14px 14px 8px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* balance card */}
        <Card style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 30, height: 30, borderRadius: 99,
                background: `linear-gradient(135deg, ${WT.accent}, ${WT.accentHover})`,
                color: '#03130a',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontWeight: 900, fontSize: 13,
              }}
            >
              A
            </div>
            <div style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', fontSize: 12, color: WT.textSecondary }}>
              {short}
            </div>
            <button
              style={{
                marginLeft: 'auto', background: 'transparent', border: 'none',
                color: WT.textMuted, cursor: 'pointer', padding: 4,
              }}
            >
              <Icon.copy size={14} />
            </button>
          </div>

          <div style={{ marginTop: 14, display: 'flex', alignItems: 'baseline', gap: 8 }}>
            <div style={{ fontSize: 30, fontWeight: 900, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>
              1,204.50
            </div>
            <div style={{ fontSize: 14, color: WT.textSecondary, fontWeight: 600 }}>BCH</div>
          </div>
          <div style={{ fontSize: 13, color: WT.textSecondary, marginTop: 2 }}>≈ $24.09 USD</div>

          <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
            <QuickAction icon={<Icon.send size={16} />} label="Send" />
            <QuickAction icon={<Icon.arrowDown size={16} />} label="Receive" />
            <QuickAction icon={<Icon.swap size={16} />} label="Swap" />
          </div>
        </Card>

        {/* tabs */}
        <div style={{ display: 'flex', gap: 4, borderBottom: `1px solid ${WT.border}`, padding: '0 4px' }}>
          {['Tokens', 'Activity'].map((t, i) => (
            <button
              key={t}
              style={{
                padding: '10px 14px', background: 'transparent', border: 'none',
                color: i === 0 ? WT.textPrimary : WT.textSecondary,
                fontWeight: 600, fontSize: 13, cursor: 'pointer',
                borderBottom: i === 0 ? `2px solid ${WT.accent}` : '2px solid transparent',
                marginBottom: -1,
              }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* token list */}
      <div style={{ flex: 1, overflow: 'auto', padding: '0 14px', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <TokenRow color="#26A17B" symbol="USDT" name="Tether USD · CashToken" amount="500.00" sub="≈ $500.00" />
        <TokenRow color="#9333ea" symbol="MIST" name="CashToken · 81a2…f3" amount="10,000" sub="meme" />
        <TokenRow color="#0ea5e9" symbol="FLUX" name="Flux DEX LP" amount="42.18" sub="≈ $128.40" />
        <TokenRow color="#f97316" symbol="ORG" name="Origin Stake" amount="1.5k" sub="≈ $98.20" />
      </div>

      <BottomNav active="home" />
    </Popup>
  );
}

function TokenRow({ color, symbol, name, amount, sub }) {
  return (
    <button
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '12px 14px',
        background: WT.bgSurface,
        border: `1px solid ${WT.border}`,
        borderRadius: 14,
        color: WT.textPrimary,
        cursor: 'pointer',
        textAlign: 'left',
      }}
    >
      <div
        style={{
          width: 34, height: 34, borderRadius: 99,
          background: color, flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontWeight: 800, fontSize: 12,
        }}
      >
        {symbol.slice(0, 1)}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 13 }}>{symbol}</div>
        <div style={{ fontSize: 11, color: WT.textSecondary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {name}
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontWeight: 700, fontSize: 13, fontVariantNumeric: 'tabular-nums' }}>{amount}</div>
        <div style={{ fontSize: 11, color: WT.textSecondary }}>{sub}</div>
      </div>
      <Icon.chevronRight size={14} stroke={WT.textMuted} />
    </button>
  );
}

// ─── Screen 6 — Send ──────────────────────────────────────────────────────
function ScreenSend() {
  return (
    <Popup>
      <TopBar title="Send BCH" onBack network="Mainnet" />

      <div style={{ padding: 16, flex: 1, display: 'flex', flexDirection: 'column', gap: 14, overflow: 'auto' }}>
        {/* To */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: WT.textSecondary, marginBottom: 6, letterSpacing: '0.05em', textTransform: 'uppercase' }}>To</div>
          <TextInput
            placeholder="bitcoincash:q…"
            value="bitcoincash:qr9xkj9m2v7p8t4…p2"
            type="address"
            suffix={
              <button style={{
                background: WT.accentDim, color: WT.accent, border: 'none',
                padding: '5px 10px', borderRadius: 8, fontSize: 11, fontWeight: 600, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 4,
              }}>
                <Icon.paste size={12} /> Paste
              </button>
            }
          />
        </div>

        {/* Amount */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: WT.textSecondary, marginBottom: 6, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Amount</div>
          <div
            style={{
              padding: '14px 16px',
              background: 'rgba(255,255,255,0.04)',
              border: `1px solid ${WT.borderFocus}`,
              borderRadius: 12,
              boxShadow: `0 0 0 3px ${WT.accentDim}`,
              display: 'flex',
              alignItems: 'baseline',
              gap: 8,
            }}
          >
            <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', flex: 1, fontVariantNumeric: 'tabular-nums' }}>
              12.50
            </div>
            <div style={{ fontSize: 14, fontWeight: 700, color: WT.textSecondary }}>BCH</div>
          </div>
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 12 }}>
            <span style={{ color: WT.textSecondary }}>≈ $250.00 USD</span>
            <button
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: `1px solid ${WT.border}`,
                color: WT.accent, fontWeight: 600, padding: '4px 10px',
                borderRadius: 8, cursor: 'pointer', fontSize: 11,
              }}
            >
              Max: 1,204 BCH
            </button>
          </div>
        </div>

        {/* Fee card */}
        <div style={{ padding: 14, background: WT.bgSurface, border: `1px solid ${WT.border}`, borderRadius: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 12, color: WT.textSecondary, fontWeight: 600 }}>Network fee</div>
            <div style={{ fontSize: 12, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>≈ 226 sat</div>
          </div>
          <div style={{ marginTop: 4, fontSize: 11, color: WT.textMuted }}>1 sat/byte · standard</div>
        </div>

        <div style={{ padding: 14, background: WT.accentDim, border: `1px solid ${WT.accentBorder}`, borderRadius: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: 12, color: WT.accent, fontWeight: 700 }}>Total</div>
            <div style={{ fontSize: 14, fontWeight: 800, fontVariantNumeric: 'tabular-nums', color: WT.textPrimary }}>12.50000226 BCH</div>
          </div>
        </div>
      </div>

      <div style={{ padding: 16, borderTop: `1px solid ${WT.border}` }}>
        <PrimaryButton>
          <span>Review Transaction</span>
          <Icon.arrowRight size={15} />
        </PrimaryButton>
      </div>
    </Popup>
  );
}

// ─── Screen 7 — Receive ───────────────────────────────────────────────────
function ScreenReceive() {
  const fullAddr = 'bitcoincash:qr3xkj9m2v7p8t4w5q6r9n0a1z2vhm9';
  return (
    <Popup>
      <TopBar title="Receive BCH" onBack network="Mainnet" />

      <div style={{ padding: 20, flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', overflow: 'auto' }}>
        <div
          style={{
            padding: 12,
            background: WT.bgSurface,
            border: `1px solid ${WT.border}`,
            borderRadius: 20,
            boxShadow: '0 0 60px -20px rgba(0,210,106,0.3)',
          }}
        >
          <QRCode size={180} seed={fullAddr} />
        </div>

        {/* network toggle pills */}
        <div
          style={{
            marginTop: 16,
            display: 'flex',
            background: 'rgba(255,255,255,0.03)',
            border: `1px solid ${WT.border}`,
            borderRadius: 99,
            padding: 4,
            gap: 2,
          }}
        >
          {['Mainnet', 'Chipnet'].map((n, i) => (
            <div
              key={n}
              style={{
                padding: '6px 14px',
                borderRadius: 99,
                background: i === 0 ? WT.accentDim : 'transparent',
                color: i === 0 ? WT.accent : WT.textSecondary,
                fontSize: 11,
                fontWeight: 600,
                display: 'flex', alignItems: 'center', gap: 5,
              }}
            >
              {i === 0 && <span style={{ width: 5, height: 5, borderRadius: 99, background: WT.accent }} />}
              {n}
            </div>
          ))}
        </div>

        <div style={{ marginTop: 18, textAlign: 'center', width: '100%' }}>
          <div style={{ fontSize: 10, color: WT.textMuted, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>bitcoincash:</div>
          <div style={{
            marginTop: 4,
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: 12,
            color: WT.textPrimary,
            wordBreak: 'break-all',
            lineHeight: 1.5,
            padding: '6px 16px',
          }}>
            qr3xkj9m2v7p8t4w5q6r9n0a1z2vhm9
          </div>
        </div>

        <div style={{ width: '100%', marginTop: 12 }}>
          <SecondaryButton icon={<Icon.copy size={15} />}>Copy Address</SecondaryButton>
        </div>

        <div style={{ marginTop: 12, fontSize: 11, color: WT.textMuted, textAlign: 'center', display: 'flex', alignItems: 'center', gap: 6 }}>
          <Icon.warning size={12} />
          Only send BCH to this address
        </div>
      </div>
    </Popup>
  );
}

Object.assign(window, { ScreenHome, ScreenSend, ScreenReceive, TopBar, BottomNav });
