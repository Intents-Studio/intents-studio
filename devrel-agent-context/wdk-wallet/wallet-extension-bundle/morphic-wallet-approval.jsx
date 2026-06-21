// Morphic wallet — Approvals + Settings + Activity

// ─── Screen 09 — Connect Request (multichain consent) ─────────────────────
function MScreenConnect() {
  return (
    <MPopup>
      <div style={{ padding: '14px 14px 6px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, position: 'relative', zIndex: 2 }}>
        <div style={{
          width: 22, height: 22, borderRadius: 99,
          background: MX.amberDim, color: MX.amber,
          border: `1px solid ${MX.amberBorder}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <MI.warn size={12} />
        </div>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: MX.amber }}>Connection Request</div>
      </div>

      <div style={{ padding: '0 14px', flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 12, position: 'relative', zIndex: 1 }}>
        {/* dapp card */}
        <Bento style={{ padding: 14, borderRadius: 16, textAlign: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div style={{
              width: 44, height: 44, borderRadius: 12,
              background: `linear-gradient(135deg, hsl(161, 100%, 41%) 0%, hsl(190, 100%, 50%) 100%)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#03130a', fontWeight: 900, fontSize: 18, fontFamily: 'ui-monospace, monospace',
              boxShadow: '0 8px 20px -8px hsl(161, 100%, 41%, 0.6)',
            }}>
              ◇
            </div>
            <div style={{ fontSize: 14, fontWeight: 800 }}>app.bch-intents.io</div>
            <div style={{ fontSize: 11.5, color: MX.fgMute }}>wants to connect to your wallet</div>
          </div>
        </Bento>

        {/* Chain consent — choose which chains the dapp can see */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <span style={{ fontSize: 10, fontWeight: 700, color: MX.fgMute, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
              Chains to share
            </span>
            <span style={{ flex: 1, height: 1, background: MX.border }} />
            <span style={{ fontSize: 9.5, color: MX.primary, fontWeight: 700 }}>4 selected</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <ChainConsent chain="eth" addr="0x7a2c…f3e9" enabled />
            <ChainConsent chain="bch" addr="bitcoincash:qr3…vhm9" enabled />
            <ChainConsent chain="sol" addr="5oG2…VmZx" enabled />
            <ChainConsent chain="btc" addr="tb1q…2v0" enabled={false} />
          </div>
        </div>

        {/* Permission list */}
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: MX.fgMute, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: 8 }}>
            Permissions
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <PermRow ok>See your addresses & balances</PermRow>
            <PermRow ok>Suggest transactions</PermRow>
            <PermRow ok={false}><span>Sign transactions <span style={{ color: MX.fgFaint, fontWeight: 500 }}>(you approve each)</span></span></PermRow>
          </div>
        </div>
      </div>

      <div style={{ padding: 14, display: 'flex', gap: 8, borderTop: `1px solid ${MX.border}`, position: 'relative', zIndex: 2 }}>
        <MSecondary>Reject</MSecondary>
        <MPrimary>
          <span>Connect</span>
          <MI.next size={14} stroke="#03130a" />
        </MPrimary>
      </div>
    </MPopup>
  );
}

function ChainConsent({ chain, addr, enabled }) {
  const c = CHAIN[chain];
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '7px 10px',
      background: enabled ? 'hsl(0, 0%, 100%, 0.025)' : 'hsl(0, 0%, 100%, 0.01)',
      border: `1px solid ${enabled ? c.border : MX.border}`,
      borderRadius: 10,
      opacity: enabled ? 1 : 0.55,
    }}>
      <ChainGlyph chain={chain} size={20} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: enabled ? c.color : MX.fgMute, letterSpacing: '-0.01em' }}>{c.name}</div>
        <div style={{ fontSize: 10, fontFamily: 'ui-monospace, monospace', color: MX.fgFaint, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {addr}
        </div>
      </div>
      {/* toggle */}
      <div style={{
        width: 28, height: 16, borderRadius: 99,
        background: enabled ? c.color : MX.bg2,
        border: `1px solid ${enabled ? c.color : MX.border}`,
        position: 'relative', flexShrink: 0,
        transition: 'background 0.18s',
      }}>
        <div style={{
          position: 'absolute', top: 1, left: enabled ? 13 : 1,
          width: 12, height: 12, borderRadius: 99,
          background: enabled ? '#03130a' : MX.fgFaint,
          transition: 'left 0.18s',
        }} />
      </div>
    </div>
  );
}

function PermRow({ ok, children }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 9,
      padding: '8px 11px',
      background: 'hsl(0, 0%, 100%, 0.02)',
      border: `1px solid ${MX.border}`,
      borderRadius: 10, fontSize: 12,
    }}>
      <div style={{
        width: 20, height: 20, borderRadius: 99,
        background: ok ? MX.primaryDim : MX.amberDim,
        color: ok ? MX.primary : MX.amber,
        border: `1px solid ${ok ? MX.primaryBorder : MX.amberBorder}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
      }}>
        {ok ? <MI.check size={11} /> : <MI.cross size={11} />}
      </div>
      <div style={{ flex: 1, fontWeight: 500 }}>{children}</div>
    </div>
  );
}

// ─── Screen 10 — Sign Transaction (chain-aware) ───────────────────────────
function MScreenSign() {
  const chain = 'eth';
  const c = CHAIN[chain];
  return (
    <MPopup>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px 4px', position: 'relative', zIndex: 2 }}>
        <button style={{
          width: 28, height: 28, borderRadius: 8, border: `1px solid ${MX.border}`,
          background: 'hsl(0, 0%, 100%, 0.03)', color: MX.fg, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}><MI.back size={13} /></button>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 13.5, fontWeight: 700 }}>Transaction Request</div>
          <div style={{ fontSize: 10.5, color: MX.fgFaint, marginTop: 1 }}>app.bch-intents.io</div>
        </div>
        <ChainBadge chain={chain} network={c.net} />
      </div>

      <div style={{ padding: '6px 14px', flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 10, position: 'relative', zIndex: 1 }}>
        {/* Hero card with chain accent */}
        <Bento
          style={{ padding: 0, borderRadius: 16, borderColor: c.border, overflow: 'hidden' }}
          mesh={`radial-gradient(ellipse 220px 100px at 100% 0%, ${c.color}26, transparent 60%)`}
        >
          <div style={{
            padding: '9px 14px',
            background: c.bg,
            borderBottom: `1px solid ${c.border}`,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <ChainGlyph chain={chain} size={16} />
            <span style={{ fontSize: 10, fontWeight: 800, color: c.color, letterSpacing: '0.12em', textTransform: 'uppercase' }}>
              ERC-20 · Transfer
            </span>
            <div style={{ flex: 1 }} />
            <span style={{ fontSize: 10, fontFamily: 'ui-monospace, monospace', color: c.color, opacity: 0.7 }}>
              0x4f…a3
            </span>
          </div>

          <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* From → To row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 9.5, color: MX.fgFaint, letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 700 }}>From</div>
                <div style={{ marginTop: 2, fontFamily: 'ui-monospace, monospace', fontSize: 11, color: MX.fg }}>0x7a2c…f3e9</div>
              </div>
              <MI.next size={14} stroke={MX.fgFaint} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 9.5, color: MX.fgFaint, letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 700 }}>To</div>
                <div style={{ marginTop: 2, fontFamily: 'ui-monospace, monospace', fontSize: 11, color: MX.fg }}>0x9F2b…cE48</div>
              </div>
            </div>

            <div style={{ height: 1, background: MX.border }} />

            {/* Big amount */}
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 10, color: MX.fgFaint, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>Amount</div>
                <div style={{ marginTop: 2, display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span style={{ fontSize: 22, fontWeight: 900, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums' }}>
                    100.00
                  </span>
                  <span style={{ fontSize: 12, color: c.color, fontWeight: 700 }}>USDT</span>
                </div>
                <div style={{ fontSize: 10.5, color: MX.fgMute }}>≈ $100.00 USD</div>
              </div>
              <ChainGlyph chain={chain} size={36} />
            </div>

            <div style={{ height: 1, background: MX.border }} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <KV2 label="Network fee" value="~0.0008 ETH · $2.68" />
              <KV2 label="Total cost" value="100.00 USDT + 0.0008 ETH" strong />
            </div>
          </div>
        </Bento>

        {/* raw collapsible */}
        <button style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '8px 12px',
          background: 'hsl(0, 0%, 100%, 0.025)',
          border: `1px solid ${MX.border}`,
          borderRadius: 10,
          color: MX.fgMute, fontSize: 11.5, fontWeight: 600,
          cursor: 'pointer', width: '100%',
        }}>
          <MI.chevR size={12} />
          <span>Raw calldata (advanced)</span>
          <div style={{ flex: 1 }} />
          <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: 10, color: MX.fgFaint }}>168 bytes</span>
        </button>

        <div style={{
          display: 'flex', alignItems: 'flex-start', gap: 8,
          padding: '9px 11px',
          background: MX.amberDim, border: `1px solid ${MX.amberBorder}`,
          borderRadius: 10, color: MX.amber, fontSize: 11,
        }}>
          <MI.warn size={13} stroke={MX.amber} />
          <span>Once signed, this is broadcast to {c.name} ({c.net}) and cannot be reversed.</span>
        </div>
      </div>

      <div style={{ padding: 14, display: 'flex', gap: 8, borderTop: `1px solid ${MX.border}`, position: 'relative', zIndex: 2 }}>
        <MSecondary>Reject</MSecondary>
        <MPrimary>
          <span>Confirm</span>
          <MI.next size={14} stroke="#03130a" />
        </MPrimary>
      </div>
    </MPopup>
  );
}

function KV2({ label, value, strong }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
      <span style={{ fontSize: 11, color: MX.fgMute, fontWeight: strong ? 700 : 600 }}>{label}</span>
      <span style={{
        fontSize: strong ? 12.5 : 11.5, fontWeight: strong ? 800 : 600,
        color: strong ? MX.fg : MX.fg,
        fontFamily: 'ui-monospace, monospace',
        fontVariantNumeric: 'tabular-nums',
        textAlign: 'right',
      }}>{value}</span>
    </div>
  );
}

// ─── Screen 11 — Activity (cross-chain history) ───────────────────────────
function MScreenActivity() {
  const items = [
    { kind: 'send', chain: 'eth', asset: 'USDT', amount: '−100.00 USDT', usd: '$100.00', to: '0x9F2b…cE48', when: '2m ago', status: 'pending' },
    { kind: 'recv', chain: 'bch', asset: 'BCH',  amount: '+204.50 BCH', usd: '$204.50', to: 'bitcoincash:qr…vhm9', when: '1h ago', status: 'done' },
    { kind: 'swap', chain: 'sol', asset: 'SOL→USDC', amount: '−2.0 SOL', usd: '$304.20', to: 'Jupiter v6', when: '3h ago', status: 'done' },
    { kind: 'send', chain: 'btc', asset: 'BTC', amount: '−0.001 BTC', usd: '$87.20', to: 'tb1q…vk2', when: 'yesterday', status: 'done' },
    { kind: 'recv', chain: 'eth', asset: 'ETH', amount: '+0.05 ETH', usd: '$167.30', to: '0x7a2c…f3e9', when: '2d ago', status: 'done' },
  ];
  return (
    <MPopup>
      <MTopBar title="Activity" onBack />

      <div style={{ padding: '10px 12px 4px', display: 'flex', gap: 6, position: 'relative', zIndex: 1 }}>
        {['All', 'ETH', 'BCH', 'SOL', 'BTC'].map((f, i) => (
          <button key={f} style={{
            padding: '5px 10px', borderRadius: 99,
            background: i === 0 ? MX.primaryDim : 'hsl(0, 0%, 100%, 0.03)',
            border: `1px solid ${i === 0 ? MX.primaryBorder : MX.border}`,
            color: i === 0 ? MX.primary : MX.fgMute,
            fontSize: 10.5, fontWeight: 700, cursor: 'pointer',
          }}>{f}</button>
        ))}
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '6px 12px 12px', display: 'flex', flexDirection: 'column', gap: 5, position: 'relative', zIndex: 1 }}>
        {items.map((it, i) => <ActivityRow key={i} {...it} />)}
      </div>
    </MPopup>
  );
}

function ActivityRow({ kind, chain, asset, amount, usd, to, when, status }) {
  const c = CHAIN[chain];
  const KindI = kind === 'send' ? MI.send : kind === 'recv' ? MI.down : MI.swap;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '10px 11px',
      background: 'hsl(0, 0%, 100%, 0.02)',
      border: `1px solid ${MX.border}`,
      borderRadius: 12,
    }}>
      <div style={{ position: 'relative' }}>
        <div style={{
          width: 32, height: 32, borderRadius: 10,
          background: MX.bg2, color: MX.fg,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <KindI size={15} />
        </div>
        <div style={{
          position: 'absolute', bottom: -2, right: -2,
          width: 14, height: 14, borderRadius: 99,
          background: MX.bg0, display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <ChainGlyph chain={chain} size={11} />
        </div>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12.5, fontWeight: 700, textTransform: 'capitalize' }}>{kind}</span>
          <span style={{ fontSize: 11, color: MX.fgMute }}>· {asset}</span>
          {status === 'pending' && (
            <span style={{ fontSize: 9, padding: '1px 6px', background: MX.amberDim, color: MX.amber, border: `1px solid ${MX.amberBorder}`, borderRadius: 5, fontWeight: 700 }}>
              PENDING
            </span>
          )}
        </div>
        <div style={{ fontSize: 10.5, color: MX.fgFaint, fontFamily: 'ui-monospace, monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {to} · {when}
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: amount.startsWith('+') ? MX.primary : MX.fg, fontVariantNumeric: 'tabular-nums' }}>{amount}</div>
        <div style={{ fontSize: 10.5, color: MX.fgFaint, fontVariantNumeric: 'tabular-nums' }}>{usd}</div>
      </div>
    </div>
  );
}

// ─── Screen 12 — Settings (per-chain networks) ────────────────────────────
function MScreenSettings() {
  return (
    <MPopup>
      <MTopBar title="Settings" onBack />

      <div style={{ flex: 1, overflow: 'auto', padding: '12px 12px 6px', display: 'flex', flexDirection: 'column', gap: 12, position: 'relative', zIndex: 1 }}>
        {/* Networks per chain */}
        <SGroup title="Networks">
          {[
            ['eth', ['Sepolia', 'Mainnet'], 0],
            ['bch', ['Chipnet', 'Mainnet'], 1],
            ['sol', ['Devnet', 'Mainnet'], 0],
            ['btc', ['Testnet', 'Mainnet'], 0],
          ].map(([chain, nets, on]) => {
            const c = CHAIN[chain];
            return (
              <div key={chain} style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <ChainGlyph chain={chain} size={22} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: c.color }}>{c.name}</div>
                  <div style={{ fontSize: 10, color: MX.fgFaint, letterSpacing: '0.04em' }}>{nets[on]} active</div>
                </div>
                <div style={{ display: 'flex', background: MX.bg2, borderRadius: 7, padding: 2, gap: 1 }}>
                  {nets.map((n, i) => (
                    <div key={n} style={{
                      padding: '4px 9px', borderRadius: 5,
                      background: i === on ? c.color : 'transparent',
                      color: i === on ? '#03130a' : MX.fgMute,
                      fontSize: 10, fontWeight: 700, letterSpacing: '0.02em',
                    }}>{n}</div>
                  ))}
                </div>
              </div>
            );
          }).reduce((acc, el, i) => acc.length === 0 ? [el] : [...acc, <SDiv key={`d${i}`} />, el], [])}
        </SGroup>

        <SGroup title="Security">
          <SNav label="Show Seed Phrase" sub="Requires password" />
          <SDiv />
          <SNav label="Change Password" />
          <SDiv />
          <SNav label="Auto-lock" trailing={<span style={{ fontSize: 11, color: MX.fgMute }}>5 min</span>} />
        </SGroup>

        <SGroup title="Connected Dapps">
          <div style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{
              width: 26, height: 26, borderRadius: 8,
              background: `linear-gradient(135deg, hsl(161, 100%, 41%), hsl(190, 100%, 50%))`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#03130a', fontWeight: 900, fontFamily: 'ui-monospace, monospace', fontSize: 13,
            }}>◇</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 700 }}>app.bch-intents.io</div>
              <div style={{ display: 'flex', gap: 3, marginTop: 3 }}>
                {['eth','bch','sol'].map(c => <ChainGlyph key={c} chain={c} size={10} />)}
              </div>
            </div>
            <button style={{
              padding: '4px 10px',
              background: MX.redDim, border: `1px solid ${MX.redBorder}`,
              borderRadius: 7, color: MX.red, fontSize: 10.5, fontWeight: 700, cursor: 'pointer',
            }}>Revoke</button>
          </div>
        </SGroup>

        <SGroup title="About">
          <div style={{ padding: '10px 12px', fontSize: 11.5, color: MX.fgMute, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span>BCH Intents Wallet</span>
            <span style={{ color: MX.fgFaint, fontFamily: 'ui-monospace, monospace' }}>v0.1.0</span>
          </div>
        </SGroup>
      </div>

      <div style={{ padding: '8px 12px 12px', borderTop: `1px solid ${MX.border}`, position: 'relative', zIndex: 2 }}>
        <MSecondary danger icon={<MI.logout size={13} stroke={MX.red} />}>Disconnect Wallet</MSecondary>
      </div>
    </MPopup>
  );
}

function SGroup({ title, children }) {
  return (
    <div>
      <div style={{ fontSize: 9.5, fontWeight: 700, color: MX.fgFaint, padding: '0 12px 6px', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
        {title}
      </div>
      <div style={{
        background: MX.bg1, border: `1px solid hsl(0, 0%, 100%, 0.05)`,
        borderRadius: 14, overflow: 'hidden',
      }}>
        {children}
      </div>
    </div>
  );
}
function SDiv() { return <div style={{ height: 1, background: MX.border, marginLeft: 12 }} />; }
function SNav({ label, sub, trailing }) {
  return (
    <button style={{
      display: 'flex', alignItems: 'center', gap: 10,
      width: '100%', padding: '10px 12px',
      background: 'transparent', border: 'none',
      color: MX.fg, cursor: 'pointer', textAlign: 'left',
    }}>
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 12.5, fontWeight: 700 }}>{label}</div>
        {sub && <div style={{ fontSize: 10.5, color: MX.fgFaint }}>{sub}</div>}
      </div>
      {trailing}
      <MI.chevR size={13} stroke={MX.fgFaint} />
    </button>
  );
}

Object.assign(window, { MScreenConnect, MScreenSign, MScreenActivity, MScreenSettings });
