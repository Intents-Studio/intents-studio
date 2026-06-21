// Approval flows (8, 9) + Settings (10)

// ─── Screen 8 — Approval: Connect ─────────────────────────────────────────
function ScreenConnect() {
  return (
    <Popup>
      <div style={{ padding: '18px 18px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <div
          style={{
            width: 24, height: 24, borderRadius: 99,
            background: 'rgba(245,158,11,0.15)', color: WT.warning,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            border: '1px solid rgba(245,158,11,0.25)',
          }}
        >
          <Icon.warning size={13} />
        </div>
        <div style={{ fontSize: 15, fontWeight: 700, color: WT.warning }}>Connection Request</div>
      </div>

      <div style={{ padding: '0 18px', flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* dapp card */}
        <div
          style={{
            padding: 18,
            background: WT.bgSurface,
            border: `1px solid ${WT.border}`,
            borderRadius: 18,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: 48, height: 48, borderRadius: 14,
              background: `linear-gradient(135deg, #ff007a, #7c3aed)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontWeight: 900, fontSize: 22,
              boxShadow: '0 8px 20px -8px rgba(255,0,122,0.5)',
            }}
          >
            🦄
          </div>
          <div style={{ fontSize: 15, fontWeight: 800 }}>app.uniswap.org</div>
          <div style={{ fontSize: 12, color: WT.textSecondary }}>wants to connect to your wallet</div>
        </div>

        {/* permissions */}
        <div>
          <div style={{ fontSize: 11, fontWeight: 600, color: WT.textSecondary, marginBottom: 8, letterSpacing: '0.05em', textTransform: 'uppercase' }}>
            This site will be able to
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <PermissionRow ok>See your BCH address</PermissionRow>
            <PermissionRow ok>See your token balances</PermissionRow>
            <PermissionRow ok={false}>
              <span>
                Sign transactions <span style={{ color: WT.textMuted, fontWeight: 500 }}>(you approve each one)</span>
              </span>
            </PermissionRow>
          </div>
        </div>

        {/* your address */}
        <div
          style={{
            padding: 12,
            background: WT.bgElevated,
            border: `1px solid ${WT.border}`,
            borderRadius: 12,
          }}
        >
          <div style={{ fontSize: 10, color: WT.textMuted, textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.06em' }}>Your address</div>
          <div style={{
            marginTop: 4, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
            fontSize: 12, color: WT.textPrimary,
          }}>
            bitcoincash:qr3xk…vhm9
          </div>
        </div>
      </div>

      <div style={{ padding: 16, display: 'flex', gap: 10, borderTop: `1px solid ${WT.border}` }}>
        <SecondaryButton>Reject</SecondaryButton>
        <PrimaryButton>
          <span>Connect</span>
          <Icon.arrowRight size={14} />
        </PrimaryButton>
      </div>
    </Popup>
  );
}

function PermissionRow({ ok, children }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '8px 12px',
        background: WT.bgSurface,
        border: `1px solid ${WT.border}`,
        borderRadius: 10,
        fontSize: 13,
      }}
    >
      <div
        style={{
          width: 22, height: 22, borderRadius: 99,
          background: ok ? WT.accentDim : 'rgba(245,158,11,0.12)',
          color: ok ? WT.accent : WT.warning,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          border: `1px solid ${ok ? WT.accentBorder : 'rgba(245,158,11,0.25)'}`,
          flexShrink: 0,
        }}
      >
        {ok ? <Icon.check size={12} /> : <Icon.cross size={12} />}
      </div>
      <div style={{ flex: 1, color: WT.textPrimary, fontWeight: 500 }}>{children}</div>
    </div>
  );
}

// ─── Screen 9 — Approval: Sign Tx ─────────────────────────────────────────
function ScreenSign() {
  return (
    <Popup>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px 6px' }}>
        <button
          style={{
            width: 30, height: 30, borderRadius: 8,
            border: `1px solid ${WT.border}`,
            background: 'rgba(255,255,255,0.03)', color: WT.textPrimary,
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Icon.arrowLeft size={14} />
        </button>
        <div>
          <div style={{ fontSize: 14, fontWeight: 700 }}>Transaction Request</div>
          <div style={{ fontSize: 11, color: WT.textMuted, marginTop: 1 }}>app.uniswap.org</div>
        </div>
      </div>

      <div style={{ padding: '6px 16px', flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* tx card */}
        <div
          style={{
            background: WT.bgSurface,
            border: `1px solid ${WT.border}`,
            borderRadius: 16,
            padding: 0,
            overflow: 'hidden',
          }}
        >
          <div style={{
            padding: '10px 16px',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            background: WT.accentDim, borderBottom: `1px solid ${WT.accentBorder}`,
          }}>
            <div style={{
              fontSize: 10, fontWeight: 700, color: WT.accent,
              letterSpacing: '0.1em', textTransform: 'uppercase',
            }}>
              SEND
            </div>
            <div style={{ fontSize: 11, color: WT.accent, fontWeight: 600, fontFamily: 'ui-monospace, monospace' }}>tx · 0x4f…a3</div>
          </div>

          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <KV label="To" value="bitcoincash:q9xk…p2" mono />
            <Divider />
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <div style={{ fontSize: 11, color: WT.textSecondary, fontWeight: 600 }}>Amount</div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>1,000 sat</div>
                <div style={{ fontSize: 11, color: WT.textSecondary }}>≈ $0.0002 USD</div>
              </div>
            </div>
            <Divider />
            <KV label="Fee" value="226 sat" mono right />
            <KV label="Total" value="1,226 sat" mono right strong />
          </div>
        </div>

        {/* raw transaction collapsible */}
        <button
          style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '10px 14px',
            background: 'rgba(255,255,255,0.03)',
            border: `1px solid ${WT.border}`,
            borderRadius: 12,
            color: WT.textSecondary, fontSize: 12, fontWeight: 600,
            cursor: 'pointer',
          }}
        >
          <span>Raw transaction (advanced)</span>
          <Icon.chevronDown size={14} />
        </button>

        {/* warning */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
            padding: '10px 12px',
            background: 'rgba(245,158,11,0.08)',
            border: '1px solid rgba(245,158,11,0.2)',
            borderRadius: 12,
            color: '#fbbf24',
            fontSize: 12,
          }}
        >
          <Icon.warning size={14} stroke="#fbbf24" />
          <span>Once signed, this cannot be reversed.</span>
        </div>
      </div>

      <div style={{ padding: 16, display: 'flex', gap: 10, borderTop: `1px solid ${WT.border}` }}>
        <SecondaryButton>Reject</SecondaryButton>
        <PrimaryButton>
          <span>Confirm</span>
          <Icon.arrowRight size={14} />
        </PrimaryButton>
      </div>
    </Popup>
  );
}

function KV({ label, value, mono, right, strong }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
      <div style={{ fontSize: 11, color: WT.textSecondary, fontWeight: 600 }}>{label}</div>
      <div
        style={{
          fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : 'inherit',
          fontSize: strong ? 14 : 12,
          fontWeight: strong ? 800 : 600,
          color: WT.textPrimary,
          fontVariantNumeric: 'tabular-nums',
          textAlign: right ? 'right' : 'left',
        }}
      >
        {value}
      </div>
    </div>
  );
}

function Divider() {
  return <div style={{ height: 1, background: WT.border }} />;
}

// ─── Screen 10 — Settings ─────────────────────────────────────────────────
function ScreenSettings() {
  return (
    <Popup>
      <TopBar title="Settings" onBack network="Mainnet" />

      <div style={{ flex: 1, overflow: 'auto', padding: '14px 14px 8px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* Network */}
        <SettingsGroup title="Network">
          <RadioRow label="Chipnet" sub="testnet" selected={false} />
          <SettingsDivider />
          <RadioRow label="Mainnet" sub="production" selected={true} />
        </SettingsGroup>

        {/* Security */}
        <SettingsGroup title="Security">
          <NavRow label="Show Seed Phrase" sub="Requires password" />
          <SettingsDivider />
          <NavRow label="Change Password" />
          <SettingsDivider />
          <NavRow label="Auto-lock" trailing={<span style={{ fontSize: 12, color: WT.textSecondary }}>5 min</span>} />
        </SettingsGroup>

        {/* Connected dapps */}
        <SettingsGroup title="Connected Dapps">
          <div style={{ display: 'flex', alignItems: 'center', padding: '12px 14px', gap: 10 }}>
            <div
              style={{
                width: 26, height: 26, borderRadius: 8,
                background: 'linear-gradient(135deg,#ff007a,#7c3aed)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13,
              }}
            >
              🦄
            </div>
            <div style={{ flex: 1, fontSize: 13, fontWeight: 600 }}>uniswap.org</div>
            <button
              style={{
                padding: '5px 12px',
                background: 'rgba(239,68,68,0.1)',
                border: '1px solid rgba(239,68,68,0.25)',
                borderRadius: 8,
                color: WT.error, fontSize: 11, fontWeight: 600, cursor: 'pointer',
              }}
            >
              Revoke
            </button>
          </div>
        </SettingsGroup>

        {/* About */}
        <SettingsGroup title="About">
          <div style={{ padding: '12px 14px', fontSize: 12, color: WT.textSecondary, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>BCH Intents Wallet</span>
            <span style={{ color: WT.textMuted, fontFamily: 'ui-monospace, monospace' }}>v0.1.0</span>
          </div>
        </SettingsGroup>
      </div>

      <div style={{ padding: 14, borderTop: `1px solid ${WT.border}` }}>
        <SecondaryButton danger icon={<Icon.lock size={14} stroke={WT.error} />}>Lock Wallet</SecondaryButton>
      </div>
    </Popup>
  );
}

function SettingsGroup({ title, children }) {
  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 700, color: WT.textMuted, padding: '0 14px 6px', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
        {title}
      </div>
      <div
        style={{
          background: WT.bgSurface,
          border: `1px solid ${WT.border}`,
          borderRadius: 14,
          overflow: 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  );
}

function SettingsDivider() {
  return <div style={{ height: 1, background: WT.border, marginLeft: 14 }} />;
}

function RadioRow({ label, sub, selected }) {
  return (
    <button
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        width: '100%', padding: '12px 14px',
        background: 'transparent', border: 'none',
        color: WT.textPrimary, cursor: 'pointer', textAlign: 'left',
      }}
    >
      <div
        style={{
          width: 18, height: 18, borderRadius: 99,
          border: `1.5px solid ${selected ? WT.accent : WT.border}`,
          background: selected ? WT.accentDim : 'transparent',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        {selected && <div style={{ width: 8, height: 8, borderRadius: 99, background: WT.accent }} />}
      </div>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: WT.textMuted }}>{sub}</div>}
      </div>
    </button>
  );
}

function NavRow({ label, sub, trailing }) {
  return (
    <button
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        width: '100%', padding: '12px 14px',
        background: 'transparent', border: 'none',
        color: WT.textPrimary, cursor: 'pointer', textAlign: 'left',
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: WT.textMuted }}>{sub}</div>}
      </div>
      {trailing}
      <Icon.chevronRight size={14} stroke={WT.textMuted} />
    </button>
  );
}

Object.assign(window, { ScreenConnect, ScreenSign, ScreenSettings });
