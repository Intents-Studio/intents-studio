// Morphic wallet — Onboarding + Unlock screens
// Welcome / Seed / Password / Unlock — multichain-aware where it matters
// (Welcome features chain stack; Addresses preview comes after seed reveal).

// ─── SHARED: back/header strip ────────────────────────────────────────────
function MHeader({ title, sub, onBack, right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 16px 8px', position: 'relative', zIndex: 2 }}>
      {onBack && (
        <button
          style={{
            width: 30, height: 30, borderRadius: 9, border: `1px solid ${MX.border}`,
            background: 'hsl(0, 0%, 100%, 0.03)', color: MX.fg, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            backdropFilter: 'blur(8px)',
          }}
        >
          <MI.back size={14} />
        </button>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: '-0.01em' }}>{title}</div>
        {sub && <div style={{ fontSize: 11, color: MX.fgMute, marginTop: 1 }}>{sub}</div>}
      </div>
      {right}
    </div>
  );
}

// ─── Screen 01 — Welcome (multichain hero) ────────────────────────────────
function MScreenWelcome() {
  return (
    <MPopup>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '52px 22px 22px', position: 'relative', zIndex: 1 }}>
        {/* Halo logo card */}
        <div
          style={{
            position: 'relative',
            width: 84, height: 84, borderRadius: 24,
            background: `linear-gradient(135deg, hsl(161, 100%, 41%, 0.18), hsl(161, 100%, 41%, 0.04))`,
            border: `1px solid ${MX.primaryBorder}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 80px -10px hsl(161, 100%, 41%, 0.5), inset 0 1px 0 rgba(255,255,255,0.06)',
          }}
        >
          <div
            style={{
              width: 52, height: 52, borderRadius: 16,
              background: `linear-gradient(135deg, hsl(161, 100%, 41%) 0%, hsl(161, 100%, 33%) 100%)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#03130a', fontWeight: 900, fontSize: 24,
              fontFamily: 'ui-monospace, monospace',
            }}
          >
            ฿
          </div>
          {/* orbiting chain micro-logos */}
          <div style={{ position: 'absolute', inset: -2, pointerEvents: 'none' }}>
            <div style={{ position: 'absolute', top: -4, right: 6 }}><ChainGlyph chain="eth" size={16} /></div>
            <div style={{ position: 'absolute', bottom: -4, left: 4 }}><ChainGlyph chain="sol" size={14} /></div>
            <div style={{ position: 'absolute', top: 18, left: -6 }}><ChainGlyph chain="btc" size={12} /></div>
          </div>
        </div>

        <div style={{ marginTop: 22, textAlign: 'center' }}>
          <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: '-0.02em' }}>BCH Intents Wallet</div>
          <div style={{ marginTop: 4, fontSize: 13, color: MX.fgMute }}>One seed. Four chains. Self-custodial.</div>
        </div>

        {/* Chain pill row */}
        <div style={{ marginTop: 22, display: 'flex', flexDirection: 'column', gap: 6, width: '100%' }}>
          {[
            ['eth', 'Ethereum', 'EVM · Sepolia'],
            ['bch', 'Bitcoin Cash', 'BCH · CashTokens'],
            ['sol', 'Solana', 'SPL · Devnet'],
            ['btc', 'Bitcoin', 'BTC · Testnet'],
          ].map(([c, name, sub]) => (
            <div
              key={c}
              style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: '7px 10px',
                background: 'hsl(0, 0%, 100%, 0.025)',
                border: `1px solid ${MX.border}`,
                borderRadius: 10,
              }}
            >
              <ChainGlyph chain={c} size={20} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12, fontWeight: 700 }}>{name}</div>
                <div style={{ fontSize: 10, color: MX.fgFaint }}>{sub}</div>
              </div>
              <MI.check size={13} stroke={MX.primary} />
            </div>
          ))}
        </div>

        <div style={{ flex: 1 }} />

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
          <MPrimary icon={<MI.plus size={15} />}>Create New Wallet</MPrimary>
          <MSecondary icon={<MI.download size={15} />}>Import Seed Phrase</MSecondary>
        </div>

        <div style={{ marginTop: 12, fontSize: 10.5, color: MX.fgFaint, textAlign: 'center', letterSpacing: '0.02em' }}>
          BIP-39 · keys never leave this device
        </div>
      </div>
    </MPopup>
  );
}

// ─── Screen 02 — Seed (revealed) ──────────────────────────────────────────
function MScreenSeed({ revealed = true }) {
  const words = ['witch','solar','blend','fossil','north','trace','canal','vague','eager','plant','grain','jewel'];
  return (
    <MPopup>
      <MHeader title="Your Seed Phrase" sub="12-word BIP-39 · backs up all chains" onBack />

      <div style={{ padding: '4px 16px', flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {/* warning */}
        <div
          style={{
            display: 'flex', gap: 9,
            padding: '10px 12px',
            background: MX.amberDim,
            border: `1px solid ${MX.amberBorder}`,
            borderRadius: 12,
            color: MX.amber, fontSize: 11.5, fontWeight: 500, lineHeight: 1.45,
          }}
        >
          <MI.warn size={15} />
          <span>Anyone with these 12 words can drain your wallet on all four chains. Never share.</span>
        </div>

        {/* seed grid in a bento card */}
        <Bento style={{ padding: 12 }}>
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6,
            filter: revealed ? 'none' : 'blur(10px)',
            transition: 'filter 200ms ease-out',
          }}>
            {words.map((w, i) => (
              <div key={i}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  padding: '8px 8px',
                  background: MX.bg2,
                  border: `1px solid ${MX.border}`,
                  borderRadius: 9,
                  fontFamily: 'ui-monospace, monospace',
                  fontSize: 11.5, fontWeight: 500,
                }}>
                <span style={{ color: MX.fgFaint, fontSize: 9, minWidth: 12 }}>{i + 1}</span>
                <span>{w}</span>
              </div>
            ))}
          </div>
        </Bento>

        {/* derive preview */}
        <div style={{ padding: '10px 12px', background: 'hsl(0, 0%, 100%, 0.02)', border: `1px solid ${MX.border}`, borderRadius: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <MI.key size={11} stroke={MX.primary} />
            <span style={{ fontSize: 10, fontWeight: 700, color: MX.primary, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
              Derives 4 addresses
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <ChainStack chains={['eth','bch','sol','btc']} size={16} overlap={5} />
            <div style={{ fontSize: 10.5, color: MX.fgMute, marginLeft: 4 }}>
              ETH · BCH · SOL · BTC
            </div>
          </div>
        </div>

        <MSecondary icon={<MI.copy size={14} />} h={40}>Copy Seed Phrase</MSecondary>
      </div>

      <div style={{ padding: '12px 16px 16px', position: 'relative', zIndex: 2 }}>
        <MPrimary>
          <span>I've Saved It</span>
          <MI.next size={14} stroke="#03130a" />
        </MPrimary>
      </div>
    </MPopup>
  );
}

// ─── Screen 03 — Set password ─────────────────────────────────────────────
function MScreenPassword() {
  return (
    <MPopup>
      <MHeader title="Secure Your Wallet" sub="Encrypts your seed locally" onBack />

      <div style={{ padding: '4px 18px 16px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            width: 52, height: 52, borderRadius: 16,
            background: MX.primaryDim, color: MX.primary,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '12px 0 14px',
            border: `1px solid ${MX.primaryBorder}`,
            boxShadow: '0 0 30px -10px hsl(161, 100%, 41%, 0.4)',
          }}
        >
          <MI.lock size={22} />
        </div>

        <div style={{ fontSize: 19, fontWeight: 900, letterSpacing: '-0.02em' }}>Set a Password</div>
        <div style={{ marginTop: 5, fontSize: 12.5, color: MX.fgMute, lineHeight: 1.5 }}>
          Encrypts your seed in this browser. You'll enter it to unlock and reveal.
        </div>

        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <MInput placeholder="Password (min 8 chars)" value="••••••••••••" type="password" suffix={<MI.eye size={15} stroke={MX.fgFaint} />} />
          <MInput placeholder="Confirm Password" value="••••••••••••" type="password" focused />
        </div>

        {/* strength bar */}
        <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', gap: 4, flex: 1 }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} style={{ flex: 1, height: 4, borderRadius: 2, background: i < 4 ? MX.primary : 'hsl(0, 0%, 100%, 0.06)' }} />
            ))}
          </div>
          <div style={{ fontSize: 10.5, color: MX.primary, fontWeight: 700, letterSpacing: '0.03em' }}>STRONG</div>
        </div>

        <div style={{ flex: 1 }} />

        <MPrimary icon={<MI.lock size={14} stroke="#03130a" />}>Encrypt & Save</MPrimary>
      </div>
    </MPopup>
  );
}

// ─── Screen 04 — Unlock ───────────────────────────────────────────────────
function MScreenUnlock() {
  return (
    <MPopup>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '64px 22px 22px', position: 'relative', zIndex: 1 }}>
        <div
          style={{
            width: 72, height: 72, borderRadius: 20,
            background: `linear-gradient(135deg, hsl(161, 100%, 41%, 0.18), hsl(161, 100%, 41%, 0.04))`,
            border: `1px solid ${MX.primaryBorder}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 60px -15px hsl(161, 100%, 41%, 0.4)',
            animation: 'mxfloat 4s ease-in-out infinite',
          }}
        >
          <div
            style={{
              width: 44, height: 44, borderRadius: 14,
              background: `linear-gradient(135deg, hsl(161, 100%, 41%) 0%, hsl(161, 100%, 33%) 100%)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#03130a', fontWeight: 900, fontSize: 22, fontFamily: 'ui-monospace, monospace',
            }}
          >
            ฿
          </div>
        </div>

        <div style={{ marginTop: 22, textAlign: 'center' }}>
          <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: '-0.02em' }}>Welcome Back</div>
          <div style={{ marginTop: 4, fontSize: 12, color: MX.fgMute }}>BCH Intents Wallet</div>
        </div>

        {/* mini chain stack */}
        <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, padding: '5px 11px', background: 'hsl(0, 0%, 100%, 0.025)', border: `1px solid ${MX.border}`, borderRadius: 99 }}>
          <LiveDot size={6} />
          <ChainStack chains={['eth','bch','sol','btc']} size={14} overlap={4} />
          <div style={{ fontSize: 10.5, color: MX.fgMute, fontFamily: 'ui-monospace, monospace' }}>0x7a2c…f3e9</div>
        </div>

        <div style={{ width: '100%', marginTop: 28 }}>
          <MInput placeholder="Password" value="••••••••••••" type="password" focused
            suffix={<MI.eye size={15} stroke={MX.fgFaint} />} />
        </div>

        <div style={{ width: '100%', marginTop: 10 }}>
          <MPrimary icon={<MI.lock size={14} stroke="#03130a" />}>Unlock</MPrimary>
        </div>

        <div style={{ flex: 1 }} />

        <button
          style={{ background: 'transparent', border: 'none', color: MX.fgFaint, fontSize: 11.5, cursor: 'pointer', padding: 6 }}
        >
          Forgot password? Restore with seed
        </button>
      </div>
    </MPopup>
  );
}

Object.assign(window, { MHeader, MScreenWelcome, MScreenSeed, MScreenPassword, MScreenUnlock });
