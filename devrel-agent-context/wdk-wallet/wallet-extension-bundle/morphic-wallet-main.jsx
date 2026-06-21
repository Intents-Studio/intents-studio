// Morphic wallet — multichain wallet screens (Home, Addresses, Send, Receive, Activity)
// Built to mirror the dapp's WalletPopup model: stacked chain logos in the
// header, portfolio totals across chains, per-chain badges on every asset row.

// ─── shared: top bar with chain stack & network pill ──────────────────────
function MTopBar({ onBack, title }) {
  return (
    <div
      style={{
        position: 'relative', zIndex: 2,
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '11px 12px',
        borderBottom: `1px solid ${MX.border}`,
        background: 'hsl(0, 0%, 100%, 0.015)',
        backdropFilter: 'blur(12px)',
      }}
    >
      {onBack ? (
        <button
          style={{
            width: 28, height: 28, borderRadius: 8, border: `1px solid ${MX.border}`,
            background: 'hsl(0, 0%, 100%, 0.03)', color: MX.fg, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <MI.back size={13} />
        </button>
      ) : (
        <div style={{
          width: 26, height: 26, borderRadius: 8,
          background: `linear-gradient(135deg, hsl(161, 100%, 41%) 0%, hsl(161, 100%, 33%) 100%)`,
          color: '#03130a', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontWeight: 900, fontFamily: 'ui-monospace, monospace', fontSize: 14,
        }}>฿</div>
      )}

      {title ? (
        <div style={{ fontSize: 13.5, fontWeight: 700, flex: 1 }}>{title}</div>
      ) : (
        <>
          {/* Connected chain stack pill (mirrors ConnectWalletButton) */}
          <div
            style={{
              display: 'flex', alignItems: 'center', gap: 7,
              padding: '4px 8px 4px 7px',
              background: 'hsl(0, 0%, 4%, 0.6)',
              border: `1px solid ${MX.primaryBorder}`,
              borderRadius: 99,
              boxShadow: '0 0 0 1px hsl(161, 100%, 41%, 0.1) inset, 0 4px 20px -6px hsl(161, 100%, 41%, 0.35)',
            }}
          >
            <LiveDot size={6} />
            <ChainStack chains={['eth','bch','sol','btc']} size={13} overlap={4} />
            <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: 10.5, color: MX.primary, fontWeight: 700 }}>0x7a2c…f3e9</span>
            <MI.chevD size={10} stroke={MX.primary} />
          </div>
          <div style={{ flex: 1 }} />
        </>
      )}

      <button
        style={{
          width: 28, height: 28, borderRadius: 8,
          border: `1px solid ${MX.border}`, background: 'hsl(0, 0%, 100%, 0.03)',
          color: MX.fgMute, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        <MI.settings size={13} />
      </button>
    </div>
  );
}

// ─── shared: bottom nav ───────────────────────────────────────────────────
function MBottomNav({ active = 'home' }) {
  const items = [
    { id: 'home', label: 'Wallet', I: MI.home },
    { id: 'send', label: 'Send', I: MI.send },
    { id: 'recv', label: 'Receive', I: MI.down },
    { id: 'set', label: 'Settings', I: MI.settings },
  ];
  return (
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
      {items.map(({ id, label, I }) => {
        const on = id === active;
        return (
          <button
            key={id}
            style={{
              flex: 1, padding: '6px 0', borderRadius: 10,
              background: on ? MX.primaryDim : 'transparent',
              border: 'none', color: on ? MX.primary : MX.fgMute,
              cursor: 'pointer', display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: 3, fontSize: 9.5, fontWeight: 600,
              letterSpacing: '0.02em',
            }}
          >
            <I size={17} />
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

// ─── reusable: quick action chip ──────────────────────────────────────────
function QA({ icon, label, accent }) {
  return (
    <button
      style={{
        flex: 1, padding: '10px 0',
        borderRadius: 12,
        background: 'hsl(0, 0%, 100%, 0.03)',
        border: `1px solid ${MX.border}`,
        color: MX.fg, cursor: 'pointer',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5,
        fontSize: 10.5, fontWeight: 600,
      }}
    >
      <div
        style={{
          width: 26, height: 26, borderRadius: 8,
          background: accent ? MX.primaryDim : MX.bg2,
          color: accent ? MX.primary : MX.fg,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}
      >
        {icon}
      </div>
      {label}
    </button>
  );
}

// ─── Screen 05 — Home (multichain) ────────────────────────────────────────
function MScreenHome() {
  return (
    <MPopup>
      <MTopBar />

      <div style={{ padding: '12px 12px 6px', display: 'flex', flexDirection: 'column', gap: 10, position: 'relative', zIndex: 1 }}>
        {/* Portfolio bento card */}
        <Bento
          glow
          mesh="radial-gradient(ellipse 280px 160px at 20% 20%, hsl(161, 100%, 41%, 0.12), transparent 60%), radial-gradient(ellipse 220px 140px at 100% 100%, hsl(258, 90%, 66%, 0.08), transparent 60%)"
          style={{ padding: 16, borderRadius: 22 }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{
              fontSize: 9.5, fontWeight: 700, color: MX.fgMute,
              letterSpacing: '0.1em', textTransform: 'uppercase',
            }}>
              Total Portfolio
            </div>
            <button style={{
              width: 18, height: 18, borderRadius: 5, padding: 0,
              background: 'transparent', border: 'none', color: MX.fgFaint, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MI.refresh size={11} />
            </button>
            <button style={{
              width: 18, height: 18, borderRadius: 5, padding: 0,
              background: 'transparent', border: 'none', color: MX.fgFaint, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MI.eye size={11} />
            </button>
            <div style={{ flex: 1 }} />
            <span style={{
              fontSize: 9, fontFamily: 'ui-monospace, monospace', color: MX.fgFaint,
              background: 'hsl(0, 0%, 100%, 0.03)', padding: '2px 7px', borderRadius: 6,
            }}>
              0x7a2c…f3e9
            </span>
          </div>

          <div style={{ marginTop: 8, display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ fontSize: 30, fontWeight: 900, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums' }}>
              $4,287
            </span>
            <span style={{ fontSize: 18, fontWeight: 800, color: MX.fgMute, letterSpacing: '-0.02em' }}>.42</span>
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
              { c: 'eth', v: '$1,820' },
              { c: 'bch', v: '$1,204' },
              { c: 'sol', v: '$890' },
              { c: 'btc', v: '$372' },
            ].map(({ c, v }) => (
              <div key={c} style={{
                flex: 1, padding: '6px 4px',
                background: 'hsl(0, 0%, 100%, 0.025)',
                border: `1px solid ${MX.border}`,
                borderRadius: 9, textAlign: 'center',
              }}>
                <div style={{ display: 'flex', justifyContent: 'center' }}>
                  <ChainGlyph chain={c} size={13} />
                </div>
                <div style={{ marginTop: 3, fontSize: 10, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{v}</div>
              </div>
            ))}
          </div>

          {/* Quick actions */}
          <div style={{ marginTop: 12, display: 'flex', gap: 6 }}>
            <QA icon={<MI.send size={13} stroke={MX.primary} />} label="Send" accent />
            <QA icon={<MI.down size={13} stroke={MX.primary} />} label="Receive" accent />
            <QA icon={<MI.swap size={13} stroke={MX.primary} />} label="Swap" accent />
            <QA icon={<MI.plus size={13} />} label="Buy" />
          </div>
        </Bento>

        {/* Tab strip */}
        <div style={{ display: 'flex', gap: 2, borderBottom: `1px solid ${MX.border}`, padding: '0 4px' }}>
          {['Tokens', 'Activity', 'Addresses'].map((t, i) => (
            <button key={t} style={{
              padding: '8px 12px', background: 'transparent', border: 'none',
              color: i === 0 ? MX.fg : MX.fgMute,
              fontWeight: 700, fontSize: 12, cursor: 'pointer',
              borderBottom: i === 0 ? `2px solid ${MX.primary}` : '2px solid transparent',
              marginBottom: -1, letterSpacing: '-0.005em',
            }}>{t}</button>
          ))}
          <div style={{ flex: 1 }} />
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 4, padding: '4px 8px',
            background: 'hsl(0, 0%, 100%, 0.025)', border: `1px solid ${MX.border}`,
            borderRadius: 99, fontSize: 9.5, color: MX.fgMute, fontWeight: 600,
            alignSelf: 'center', marginBottom: 4,
          }}>
            12 assets
          </span>
        </div>
      </div>

      {/* Mixed-chain token list */}
      <div style={{ flex: 1, overflow: 'auto', padding: '4px 12px 8px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        <MTokenRow chain="eth" symbol="ETH" name="Ethereum" amount="0.4521" usd="$1,512.40" change="+1.2" />
        <MTokenRow chain="bch" symbol="BCH" name="Bitcoin Cash" amount="1,204.50" usd="$1,204.50" change="+3.1" />
        <MTokenRow chain="sol" symbol="SOL" name="Solana" amount="5.892" usd="$890.04" change="-0.8" />
        <MTokenRow chain="eth" symbol="USDT" name="Tether USD" amount="307.60" usd="$307.60" change="+0.0" />
        <MTokenRow chain="bch" symbol="MIST" name="CashToken · 81a2…" amount="10,000" usd="—" badge="CashToken" />
        <MTokenRow chain="btc" symbol="BTC" name="Bitcoin" amount="0.00428" usd="$372.18" change="+1.8" />
      </div>

      <MBottomNav active="home" />
    </MPopup>
  );
}

function MTokenRow({ chain, symbol, name, amount, usd, change, badge }) {
  const c = CHAIN[chain];
  const positive = change && change.startsWith('+') && change !== '+0.0';
  const negative = change && change.startsWith('-');
  return (
    <button
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '9px 10px',
        background: 'hsl(0, 0%, 100%, 0.02)',
        border: `1px solid ${MX.border}`,
        borderRadius: 12,
        color: MX.fg, cursor: 'pointer', textAlign: 'left',
      }}
    >
      {/* token icon with chain badge dot */}
      <div style={{ position: 'relative', flexShrink: 0 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 99,
          background: c.bg, border: `1px solid ${c.border}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: c.color, fontWeight: 800, fontSize: 12,
        }}>
          {symbol.slice(0, symbol.includes(' ') ? 1 : 3)}
        </div>
        <div style={{
          position: 'absolute', bottom: -2, right: -2,
          width: 14, height: 14, borderRadius: 99,
          background: MX.bg0, border: `1.5px solid ${MX.bg0}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <ChainGlyph chain={chain} size={11} />
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '-0.01em' }}>{symbol}</span>
          {badge && <ChainBadge chain={chain} />}
        </div>
        <div style={{ fontSize: 11, color: MX.fgMute, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {name}
        </div>
      </div>

      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 13, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{usd}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, justifyContent: 'flex-end' }}>
          <span style={{ fontSize: 10.5, color: MX.fgMute, fontVariantNumeric: 'tabular-nums' }}>{amount}</span>
          {change && (
            <span style={{
              fontSize: 9.5, fontWeight: 700,
              color: positive ? MX.primary : negative ? MX.red : MX.fgFaint,
              fontVariantNumeric: 'tabular-nums',
            }}>
              {change}%
            </span>
          )}
        </div>
      </div>
    </button>
  );
}

// ─── Screen 06 — Addresses (all chains) ───────────────────────────────────
function MScreenAddresses() {
  return (
    <MPopup>
      <MTopBar title="All Addresses" onBack />

      <div style={{ flex: 1, overflow: 'auto', padding: '12px 12px 8px', display: 'flex', flexDirection: 'column', gap: 8, position: 'relative', zIndex: 1 }}>
        {/* WDK self-custodial banner (mirrors WalletAddressesTab header) */}
        <Bento
          style={{ padding: 12, borderColor: MX.primaryBorder, borderRadius: 14 }}
          mesh="radial-gradient(ellipse 200px 100px at 100% 0%, hsl(161, 100%, 41%, 0.12), transparent 60%)"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 9,
              background: MX.primaryDim, border: `1px solid ${MX.primaryBorder}`,
              color: MX.primary, display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <MI.key size={13} />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: MX.primary, letterSpacing: '-0.01em' }}>WDK Self-Custodial</div>
              <div style={{ fontSize: 9.5, color: 'hsl(161, 100%, 41%, 0.6)', letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 600 }}>
                BIP-39 · single seed · 4 chains
              </div>
            </div>
          </div>
        </Bento>

        <ChainAddrRow chain="eth" address="0x7a2c4f9e8b1d3a6c2e9f8b1d3a6c2ef3e9" balance="0.4521 ETH" />
        <ChainAddrRow chain="bch" address="bitcoincash:qr3xkj9m2v7p8t4w5q6r9n0a1z2vhm9" balance="1,204.50 BCH" />
        <ChainAddrRow chain="sol" address="5oG2K8mF7sJ9nT4vP2cY1bRq6XaWzeUf3gHkLpQnVmZx" balance="5.892 SOL" />
        <ChainAddrRow chain="btc" address="tb1q9zpxyz3kj8m2vh7p4w5q6r9n0a1z2v0a1z2v" balance="0.00428 BTC" footer="testnet only" />
      </div>

      <div style={{ padding: '8px 12px 12px', position: 'relative', zIndex: 2 }}>
        <MSecondary icon={<MI.lock size={14} />}>Reveal Seed Phrase</MSecondary>
      </div>
    </MPopup>
  );
}

function ChainAddrRow({ chain, address, balance, footer }) {
  const c = CHAIN[chain];
  const short = address.length > 24 ? `${address.slice(0, 12)}…${address.slice(-6)}` : address;
  return (
    <div style={{
      padding: 11,
      background: 'hsl(0, 0%, 100%, 0.025)',
      border: `1px solid ${MX.border}`,
      borderRadius: 12,
      boxShadow: `0 0 0 0 ${c.color}00, inset 0 0 30px -25px ${c.color}55`,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 11,
          background: c.bg, border: `1px solid ${c.border}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <ChainGlyph chain={chain} size={22} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 2 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: c.color, letterSpacing: '-0.01em' }}>{c.name}</span>
            <ChainBadge chain={chain} network={c.net} />
          </div>
          <div style={{ fontFamily: 'ui-monospace, monospace', fontSize: 10.5, color: 'hsl(0, 0%, 100%, 0.5)' }}>
            {short}
          </div>
        </div>
        <button style={{
          width: 26, height: 26, borderRadius: 7, border: 'none',
          background: 'hsl(0, 0%, 100%, 0.04)', color: MX.fgMute, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}><MI.copy size={12} /></button>
        <button style={{
          width: 26, height: 26, borderRadius: 7, border: 'none',
          background: 'hsl(0, 0%, 100%, 0.04)', color: MX.fgMute, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}><MI.ext size={12} /></button>
      </div>
      {(balance || footer) && (
        <div style={{ marginTop: 8, paddingTop: 8, borderTop: `1px solid ${MX.border}`, display: 'flex', alignItems: 'center' }}>
          <span style={{ fontFamily: 'ui-monospace, monospace', fontSize: 11, fontWeight: 700, color: c.color }}>{balance}</span>
          <div style={{ flex: 1 }} />
          {footer && <span style={{ fontSize: 10, color: MX.fgFaint, fontStyle: 'italic' }}>{footer}</span>}
        </div>
      )}
    </div>
  );
}

// ─── Screen 07 — Send (chain picker → form) ───────────────────────────────
function MScreenSend() {
  return (
    <MPopup>
      <MTopBar title="Send" onBack />

      <div style={{ padding: 14, flex: 1, display: 'flex', flexDirection: 'column', gap: 12, overflow: 'auto', position: 'relative', zIndex: 1 }}>
        {/* From asset picker */}
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: MX.fgMute, marginBottom: 6, letterSpacing: '0.08em', textTransform: 'uppercase' }}>From</div>
          <button style={{
            width: '100%', padding: '12px 14px',
            background: 'hsl(0, 0%, 100%, 0.03)',
            border: `1px solid ${MX.border}`,
            borderRadius: 12,
            color: MX.fg, cursor: 'pointer',
            display: 'flex', alignItems: 'center', gap: 10, textAlign: 'left',
          }}>
            <div style={{ position: 'relative' }}>
              <div style={{
                width: 32, height: 32, borderRadius: 99,
                background: CHAIN.eth.bg, border: `1px solid ${CHAIN.eth.border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: CHAIN.eth.color, fontWeight: 800, fontSize: 11,
              }}>ETH</div>
              <div style={{
                position: 'absolute', bottom: -2, right: -2, width: 14, height: 14, borderRadius: 99,
                background: MX.bg0, border: `1.5px solid ${MX.bg0}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <ChainGlyph chain="eth" size={11} />
              </div>
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700 }}>ETH on Ethereum</div>
              <div style={{ fontSize: 10.5, color: MX.fgMute }}>Balance · 0.4521 ETH · $1,512.40</div>
            </div>
            <MI.chevD size={14} stroke={MX.fgMute} />
          </button>
        </div>

        {/* To */}
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: MX.fgMute, marginBottom: 6, letterSpacing: '0.08em', textTransform: 'uppercase' }}>To address</div>
          <MInput
            mono
            placeholder="0x… or ENS"
            value="0x9F2b…cE48"
            suffix={
              <button style={{
                background: MX.primaryDim, color: MX.primary, border: 'none',
                padding: '4px 9px', borderRadius: 7, fontSize: 10.5, fontWeight: 700, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 4,
              }}>
                <MI.paste size={11} /> Paste
              </button>
            }
          />
        </div>

        {/* Amount */}
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, color: MX.fgMute, marginBottom: 6, letterSpacing: '0.08em', textTransform: 'uppercase' }}>Amount</div>
          <Bento style={{ padding: 14, borderRadius: 14, borderColor: MX.primaryBorder, boxShadow: `0 0 0 3px ${MX.primaryDim}` }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <div style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em', flex: 1, fontVariantNumeric: 'tabular-nums' }}>
                0.250
              </div>
              <div style={{ fontSize: 13, fontWeight: 700, color: MX.fgMute }}>ETH</div>
            </div>
            <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 11, color: MX.fgMute }}>≈ $836.20 USD</span>
              <button style={{
                background: 'hsl(0, 0%, 100%, 0.04)', border: `1px solid ${MX.border}`,
                color: MX.primary, fontWeight: 700, padding: '3px 9px',
                borderRadius: 6, cursor: 'pointer', fontSize: 10,
              }}>MAX</button>
            </div>
          </Bento>
        </div>

        {/* Fee + total */}
        <div style={{ padding: '10px 12px', background: 'hsl(0, 0%, 100%, 0.02)', border: `1px solid ${MX.border}`, borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5 }}>
            <span style={{ color: MX.fgMute, fontWeight: 600 }}>Network fee</span>
            <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>~0.0008 ETH · $2.68</span>
          </div>
          <div style={{ height: 1, background: MX.border }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
            <span style={{ color: MX.primary, fontWeight: 800 }}>Total</span>
            <span style={{ fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>0.2508 ETH</span>
          </div>
        </div>
      </div>

      <div style={{ padding: '12px 14px 14px', borderTop: `1px solid ${MX.border}`, position: 'relative', zIndex: 2 }}>
        <MPrimary>
          <span>Review Transaction</span>
          <MI.next size={14} stroke="#03130a" />
        </MPrimary>
      </div>
    </MPopup>
  );
}

// ─── Screen 08 — Receive (chain switcher) ─────────────────────────────────
function MScreenReceive() {
  const activeChain = 'bch';
  const c = CHAIN[activeChain];
  const addr = 'bitcoincash:qr3xkj9m2v7p8t4w5q6r9n0a1z2vhm9';
  return (
    <MPopup>
      <MTopBar title="Receive" onBack />

      <div style={{ padding: '14px 14px 8px', flex: 1, display: 'flex', flexDirection: 'column', gap: 12, position: 'relative', zIndex: 1 }}>
        {/* Chain switcher tabs */}
        <div style={{ display: 'flex', gap: 4, background: 'hsl(0, 0%, 100%, 0.02)', border: `1px solid ${MX.border}`, borderRadius: 12, padding: 4 }}>
          {['eth','bch','sol','btc'].map((ch) => {
            const cc = CHAIN[ch];
            const on = ch === activeChain;
            return (
              <button key={ch} style={{
                flex: 1, padding: '7px 0', borderRadius: 8,
                background: on ? cc.bg : 'transparent',
                border: on ? `1px solid ${cc.border}` : '1px solid transparent',
                color: on ? cc.color : MX.fgMute,
                cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5,
                fontSize: 11, fontWeight: 700,
              }}>
                <ChainGlyph chain={ch} size={13} />
                {cc.short}
              </button>
            );
          })}
        </div>

        {/* QR card */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{
            padding: 12, background: MX.bg1, border: `1px solid ${c.border}`,
            borderRadius: 18, boxShadow: `0 0 70px -20px ${c.color}55`,
            position: 'relative',
          }}>
            <MQR size={158} seed={addr} color="#0b0b0b" />
            {/* center chain badge on QR */}
            <div style={{
              position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
              width: 36, height: 36, borderRadius: 11,
              background: '#fff',
              border: `2px solid ${c.color}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            }}>
              <ChainGlyph chain={activeChain} size={26} />
            </div>
          </div>
        </div>

        {/* Address card */}
        <Bento style={{ padding: 12, borderRadius: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <ChainBadge chain={activeChain} network={c.net} />
            <span style={{ fontSize: 10, color: MX.fgFaint }}>· tap to copy</span>
          </div>
          <div style={{
            fontFamily: 'ui-monospace, monospace', fontSize: 11.5,
            color: MX.fg, wordBreak: 'break-all', lineHeight: 1.5,
          }}>
            {addr}
          </div>
        </Bento>

        <div style={{ display: 'flex', gap: 8 }}>
          <MSecondary icon={<MI.copy size={14} />} h={40}>Copy</MSecondary>
          <MSecondary icon={<MI.ext size={14} />} h={40}>Explorer</MSecondary>
        </div>

        <div style={{ fontSize: 10.5, color: MX.fgFaint, textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
          <MI.warn size={11} stroke={MX.fgFaint} />
          Only send <span style={{ color: c.color, fontWeight: 700 }}>{c.short}</span> on {c.name} to this address.
        </div>
      </div>
    </MPopup>
  );
}

Object.assign(window, { MTopBar, MBottomNav, MScreenHome, MScreenAddresses, MScreenSend, MScreenReceive });
