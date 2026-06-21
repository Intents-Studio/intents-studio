// Onboarding + unlock screens (1-4)

// ─── Screen 1 — Welcome ───────────────────────────────────────────────────
function ScreenWelcome() {
  return (
    <Popup>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '48px 24px 24px' }}>
        {/* Logo card */}
        <div
          style={{
            width: 80,
            height: 80,
            borderRadius: 22,
            background: `linear-gradient(135deg, rgba(0,210,106,0.18), rgba(0,210,106,0.05))`,
            border: `1px solid ${WT.accentBorder}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 40px rgba(0,210,106,0.3), inset 0 1px 0 rgba(255,255,255,0.05)',
            position: 'relative',
          }}
        >
          <BCHMark size={48} />
          {/* sparkle dots */}
          <div style={{ position: 'absolute', top: 12, right: 14, width: 3, height: 3, borderRadius: 99, background: WT.accent, opacity: 0.8 }} />
          <div style={{ position: 'absolute', bottom: 14, left: 12, width: 2, height: 2, borderRadius: 99, background: WT.accent, opacity: 0.6 }} />
        </div>

        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 24, fontWeight: 900, letterSpacing: '-0.02em' }}>BCH Intents Wallet</div>
          <div style={{ marginTop: 6, fontSize: 14, color: WT.textSecondary }}>One seed. All chains.</div>
        </div>

        {/* chain pills */}
        <div
          style={{
            marginTop: 24,
            display: 'flex',
            background: 'rgba(255,255,255,0.03)',
            border: `1px solid ${WT.border}`,
            borderRadius: 99,
            padding: 4,
            gap: 2,
          }}
        >
          {['BCH', 'EVM', 'SOL', 'BTC'].map((c, i) => (
            <div
              key={c}
              style={{
                padding: '6px 14px',
                borderRadius: 99,
                background: i === 0 ? WT.accentDim : 'transparent',
                color: i === 0 ? WT.accent : WT.textSecondary,
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: '0.02em',
              }}
            >
              {c}
            </div>
          ))}
        </div>

        <div style={{ flex: 1 }} />

        <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <PrimaryButton icon={<Icon.plus size={16} />}>Create New Wallet</PrimaryButton>
          <SecondaryButton icon={<Icon.arrowDown size={16} />}>Import Seed Phrase</SecondaryButton>
        </div>

        <div style={{ marginTop: 16, fontSize: 11, color: WT.textMuted, textAlign: 'center' }}>
          v0.1.0 · open source · audited locally
        </div>
      </div>
    </Popup>
  );
}

// ─── Screen 2 — Seed phrase (after reveal) ────────────────────────────────
function ScreenSeed({ revealed = true }) {
  const words = [
    'witch', 'solar', 'blend',
    'fossil', 'north', 'trace',
    'canal', 'vague', 'eager',
    'plant', 'grain', 'jewel',
  ];

  return (
    <Popup>
      {/* header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 12px' }}>
        <button
          style={{
            width: 32, height: 32, borderRadius: 8, border: `1px solid ${WT.border}`,
            background: 'rgba(255,255,255,0.03)', color: WT.textPrimary, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Icon.arrowLeft size={16} />
        </button>
        <div style={{ fontSize: 15, fontWeight: 700 }}>Your Seed Phrase</div>
      </div>

      <div style={{ padding: '0 16px', flex: 1, overflow: 'auto' }}>
        {/* warning */}
        <div
          style={{
            display: 'flex',
            gap: 10,
            padding: '10px 12px',
            background: 'rgba(245,158,11,0.08)',
            border: '1px solid rgba(245,158,11,0.2)',
            borderRadius: 12,
            color: WT.warning,
            fontSize: 12,
            fontWeight: 500,
          }}
        >
          <Icon.warning size={16} />
          <span style={{ color: '#fbbf24' }}>Write this down. Never share it.</span>
        </div>

        {/* seed grid */}
        <div style={{ marginTop: 14, position: 'relative' }}>
          <div
            style={{
              padding: 12,
              background: WT.bgSurface,
              border: `1px solid ${WT.border}`,
              borderRadius: 16,
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 8,
              filter: revealed ? 'none' : 'blur(8px)',
              transition: 'filter 200ms ease-out',
            }}
          >
            {words.map((w, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '10px 10px',
                  background: WT.bgElevated,
                  border: `1px solid ${WT.border}`,
                  borderRadius: 10,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                  fontSize: 12,
                  fontWeight: 500,
                }}
              >
                <span style={{ color: WT.textMuted, fontSize: 10, width: 14 }}>{i + 1}.</span>
                <span>{w}</span>
              </div>
            ))}
          </div>
          {!revealed && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
              }}
            >
              <div
                style={{
                  padding: '10px 16px',
                  background: 'rgba(0,0,0,0.6)',
                  border: `1px solid ${WT.accentBorder}`,
                  borderRadius: 99,
                  color: WT.accent,
                  fontSize: 13,
                  fontWeight: 600,
                  backdropFilter: 'blur(4px)',
                }}
              >
                👁  Click to reveal
              </div>
            </div>
          )}
        </div>

        <div style={{ marginTop: 12 }}>
          <SecondaryButton icon={<Icon.copy size={15} />}>Copy Seed Phrase</SecondaryButton>
        </div>
      </div>

      <div style={{ padding: 16 }}>
        <PrimaryButton>
          <span>I've Saved It</span>
          <Icon.arrowRight size={15} />
        </PrimaryButton>
      </div>
    </Popup>
  );
}

// ─── Screen 3 — Set password ──────────────────────────────────────────────
function ScreenPassword() {
  const strength = 'Strong'; // demo
  const segments = 4;
  const filled = 4;
  return (
    <Popup>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '16px 16px 4px' }}>
        <button
          style={{
            width: 32, height: 32, borderRadius: 8, border: `1px solid ${WT.border}`,
            background: 'rgba(255,255,255,0.03)', color: WT.textPrimary, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Icon.arrowLeft size={16} />
        </button>
        <div style={{ fontSize: 15, fontWeight: 700 }}>Secure Your Wallet</div>
      </div>

      <div style={{ padding: '12px 20px', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            width: 56, height: 56, borderRadius: 16,
            background: WT.accentDim, color: WT.accent,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '8px 0 16px',
            border: `1px solid ${WT.accentBorder}`,
          }}
        >
          <Icon.lock size={24} />
        </div>

        <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: '-0.02em' }}>Set a Password</div>
        <div style={{ marginTop: 6, fontSize: 13, color: WT.textSecondary, lineHeight: 1.5 }}>
          Encrypts your seed locally. You'll need this to unlock the wallet.
        </div>

        <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <TextInput placeholder="Password (min 8 chars)" value="••••••••••••" type="password" suffix={<Icon.eye size={16} stroke={WT.textMuted} />} />
          <TextInput placeholder="Confirm Password" value="••••••••••••" type="password" focused />
        </div>

        {/* strength bar */}
        <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ display: 'flex', gap: 4, flex: 1 }}>
            {Array.from({ length: segments }).map((_, i) => (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: 4,
                  borderRadius: 2,
                  background: i < filled ? WT.accent : 'rgba(255,255,255,0.06)',
                }}
              />
            ))}
          </div>
          <div style={{ fontSize: 11, color: WT.accent, fontWeight: 600 }}>{strength}</div>
        </div>

        <div style={{ flex: 1 }} />

        <PrimaryButton icon={<Icon.lock size={15} />}>Encrypt &amp; Save</PrimaryButton>
      </div>
    </Popup>
  );
}

// ─── Screen 4 — Unlock ────────────────────────────────────────────────────
function ScreenUnlock() {
  return (
    <Popup>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '64px 24px 24px' }}>
        <div
          style={{
            width: 72, height: 72, borderRadius: 20,
            background: `linear-gradient(135deg, rgba(0,210,106,0.18), rgba(0,210,106,0.05))`,
            border: `1px solid ${WT.accentBorder}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 40px rgba(0,210,106,0.25)',
          }}
        >
          <BCHMark size={40} />
        </div>

        <div style={{ marginTop: 22, textAlign: 'center' }}>
          <div style={{ fontSize: 20, fontWeight: 900, letterSpacing: '-0.02em' }}>Welcome Back</div>
          <div style={{ marginTop: 4, fontSize: 13, color: WT.textSecondary }}>BCH Intents Wallet</div>
        </div>

        <div style={{ width: '100%', marginTop: 36 }}>
          <TextInput
            placeholder="Password"
            value="••••••••••••"
            type="password"
            focused
            suffix={<Icon.eye size={16} stroke={WT.textMuted} />}
          />
        </div>

        <div style={{ width: '100%', marginTop: 12 }}>
          <PrimaryButton icon={<Icon.lock size={15} />}>Unlock</PrimaryButton>
        </div>

        <div style={{ flex: 1 }} />

        <button
          style={{
            background: 'transparent', border: 'none',
            color: WT.textMuted, fontSize: 12, cursor: 'pointer',
            padding: 8,
          }}
        >
          Use a different wallet
        </button>
      </div>
    </Popup>
  );
}

Object.assign(window, { ScreenWelcome, ScreenSeed, ScreenPassword, ScreenUnlock });
