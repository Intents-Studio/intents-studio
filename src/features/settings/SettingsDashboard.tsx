import React, { useEffect, useState } from 'react';
import { useWDK } from '@/context/WDKProvider';
import { useTheme } from '@/context/theme-provider';
import { getPreferences, savePreferences, type Preferences } from '@/lib/preferences';
import { getLocalServerStatus, startLocalServer, stopLocalServer } from '@/lib/qvac-client';
import { NavLink } from 'react-router-dom';
import {
  Eye, ShieldAlert, Palette, MessageSquare, TerminalSquare,
  Keyboard, Construction, Sun, Moon, Monitor, ChevronRight,
} from 'lucide-react';

type SectionId = 'appearance' | 'chat' | 'local-server' | 'wallet' | 'shortcuts' | 'coming-soon';

interface SectionDef {
  id: SectionId;
  label: string;
  icon: React.ElementType;
  comingSoonTitle?: string;
  comingSoonNote?: string;
}

const SECTIONS: SectionDef[] = [
  { id: 'appearance', label: 'Appearance', icon: Palette },
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: 'local-server', label: 'Local Server', icon: TerminalSquare },
  { id: 'wallet', label: 'Wallet & Security', icon: ShieldAlert },
  { id: 'shortcuts', label: 'Keyboard Shortcuts', icon: Keyboard },
];

const COMING_SOON: { id: string; label: string; note: string }[] = [
  { id: 'general', label: 'General', note: 'Default landing page, startup behavior, confirm-before-quit.' },
  { id: 'models', label: 'Models & Inference', note: 'Default model, cache location, GPU backend, generation defaults.' },
  { id: 'network', label: 'Network & P2P', note: 'Provider mode, deterministic seed, firewall allowlist, pricing.' },
  { id: 'privacy', label: 'Privacy & Data', note: 'Telemetry controls, clear cache/conversations, export data.' },
  { id: 'advanced', label: 'Advanced', note: 'Log level, reset to defaults, open config folder.' },
];

const SHORTCUTS: { keys: string; action: string }[] = [
  { keys: 'Ctrl/Cmd + K', action: 'Open the command palette — navigate, new chat, toggle server/theme' },
  { keys: 'Enter', action: 'Send message (when "Send on Enter" is on)' },
  { keys: 'Shift + Enter', action: 'New line in the composer' },
  { keys: 'Escape', action: 'Cancel editing a message' },
];

const Row: React.FC<{ label: string; sub?: string; children: React.ReactNode }> = ({ label, sub, children }) => (
  <div className="flex items-center justify-between py-3 border-t border-ink-700/50 first:border-t-0 first:pt-0">
    <div className="pr-4">
      <div className="text-[13px] text-ink-100">{label}</div>
      {sub && <div className="text-[11.5px] text-ink-500 mt-0.5">{sub}</div>}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

const Toggle: React.FC<{ on: boolean; onClick: () => void }> = ({ on, onClick }) => (
  <button onClick={onClick} className={`ip-sw ${on ? 'on' : ''}`} role="switch" aria-checked={on} />
);

export const SettingsDashboard: React.FC = () => {
  const { hasStoredWallet, seedPhrase, unlockWallet } = useWDK();
  const { theme, setTheme } = useTheme();

  const [activeSection, setActiveSection] = useState<SectionId>('appearance');
  const [prefs, setPrefs] = useState<Preferences>(() => getPreferences());
  const [serverRunning, setServerRunning] = useState(false);
  const [serverBusy, setServerBusy] = useState(false);

  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [revealedSeed, setRevealedSeed] = useState<string | null>(null);

  useEffect(() => {
    getLocalServerStatus().then(s => setServerRunning(s.running)).catch(() => {});
  }, []);

  const updatePref = (patch: Partial<Preferences>) => setPrefs(savePreferences(patch));

  const toggleServer = async () => {
    setServerBusy(true);
    try {
      if (serverRunning) await stopLocalServer();
      else await startLocalServer();
      const s = await getLocalServerStatus();
      setServerRunning(s.running);
    } finally {
      setServerBusy(false);
    }
  };

  const handleReveal = async () => {
    setError('');
    if (!password) {
      setError('Please enter your encryption password.');
      return;
    }
    const success = await unlockWallet(password);
    if (success && seedPhrase) {
      setRevealedSeed(seedPhrase);
      setPassword('');
    } else {
      setError('Invalid password.');
    }
  };

  const copyToClipboard = () => {
    if (revealedSeed) navigator.clipboard?.writeText(revealedSeed).catch(() => {});
  };

  return (
    <div className="h-full overflow-y-auto ip-surface">
      <div className="max-w-4xl mx-auto p-4 sm:p-6 md:p-8">
        <h1 className="text-[22px] font-bold tracking-tight text-white mb-1">Settings</h1>
        <p className="text-ink-400 text-[13px] mb-6">Preferences, appearance, and wallet security.</p>

        <div className="grid md:grid-cols-[200px_1fr] gap-5">
          {/* Section nav */}
          <nav className="flex md:flex-col gap-1 overflow-x-auto md:overflow-visible pb-2 md:pb-0">
            {SECTIONS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveSection(id)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-[9px] text-[13px] font-medium whitespace-nowrap transition-colors ${
                  activeSection === id ? 'bg-brand-100 text-brand-700 dark:bg-brand-700/20 dark:text-brand-200' : 'text-ink-400 hover:bg-ink-900/60 hover:text-ink-100'
                }`}
              >
                <Icon size={15} /> {label}
              </button>
            ))}
            <div className="h-px bg-ink-700/50 my-1 hidden md:block" />
            {COMING_SOON.map(cs => (
              <button
                key={cs.id}
                onClick={() => setActiveSection('coming-soon')}
                className="flex items-center gap-2.5 px-3 py-2 rounded-[9px] text-[13px] font-medium whitespace-nowrap text-ink-500 hover:bg-ink-900/60 hover:text-ink-300 transition-colors"
              >
                <Construction size={15} /> {cs.label}
              </button>
            ))}
          </nav>

          {/* Content */}
          <div className="min-w-0">
            {activeSection === 'appearance' && (
              <div className="ip-card">
                <div className="ip-card-hd"><Palette size={16} /><span>Appearance</span></div>
                <div className="ip-card-bd">
                  <div className="text-[11px] uppercase tracking-wider text-ink-500 mb-2 font-semibold">Theme</div>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { id: 'light', label: 'Light', icon: Sun },
                      { id: 'dark', label: 'Dark', icon: Moon },
                      { id: 'system', label: 'System', icon: Monitor },
                    ] as const).map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        onClick={() => setTheme(id)}
                        className={`flex flex-col items-center gap-1.5 py-3 rounded-[10px] border text-[12px] font-medium transition-colors ${
                          theme === id ? 'border-brand-500 bg-brand-100 text-brand-700 dark:bg-brand-700/15 dark:text-brand-200' : 'border-ink-700/60 text-ink-400 hover:border-ink-600'
                        }`}
                      >
                        <Icon size={17} /> {label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11.5px] text-ink-500 mt-3.5">
                    Light theme is rolling out page-by-page. Chat, Developer, Settings, and the sidebar are fully themed —
                    a few other pages are still dark-only for now.
                  </p>
                </div>
              </div>
            )}

            {activeSection === 'chat' && (
              <div className="ip-card">
                <div className="ip-card-hd"><MessageSquare size={16} /><span>Chat</span></div>
                <div className="ip-card-bd">
                  <Row label="Send on Enter" sub="When off, Enter always inserts a new line.">
                    <Toggle on={prefs.sendOnEnter} onClick={() => updatePref({ sendOnEnter: !prefs.sendOnEnter })} />
                  </Row>
                  <Row label="Show reasoning by default" sub="Auto-expand the reasoning panel as thinking tokens arrive.">
                    <Toggle on={prefs.showReasoningByDefault} onClick={() => updatePref({ showReasoningByDefault: !prefs.showReasoningByDefault })} />
                  </Row>
                  <Row label="Stream tokens" sub="Render replies as they generate instead of waiting for the full response.">
                    <Toggle on={prefs.streamTokens} onClick={() => updatePref({ streamTokens: !prefs.streamTokens })} />
                  </Row>
                </div>
              </div>
            )}

            {activeSection === 'local-server' && (
              <div className="ip-card">
                <div className="ip-card-hd"><TerminalSquare size={16} /><span>Local Server</span></div>
                <div className="ip-card-bd">
                  <Row label="Start automatically on launch" sub="Serve your loaded model over HTTP as soon as the app opens.">
                    <Toggle on={prefs.localServerAutoStart} onClick={() => updatePref({ localServerAutoStart: !prefs.localServerAutoStart })} />
                  </Row>
                  <Row label={serverRunning ? 'Server is running' : 'Server is stopped'} sub="Port, API key, CORS, and the public tunnel live in the Developer tab.">
                    <button onClick={toggleServer} disabled={serverBusy} className={`ip-btn ${serverRunning ? 'ip-btn-danger' : 'ip-btn-primary'} disabled:opacity-50`}>
                      {serverRunning ? 'Stop' : 'Start'}
                    </button>
                  </Row>
                  <NavLink to="/developer" className="mt-3 flex items-center gap-1.5 text-[12.5px] text-brand2-500 hover:underline w-max">
                    Open full server settings <ChevronRight size={13} />
                  </NavLink>
                </div>
              </div>
            )}

            {activeSection === 'shortcuts' && (
              <div className="ip-card">
                <div className="ip-card-hd"><Keyboard size={16} /><span>Keyboard Shortcuts</span></div>
                <div className="ip-card-bd">
                  {SHORTCUTS.map(s => (
                    <div key={s.keys} className="flex items-center justify-between py-2.5 border-t border-ink-700/50 first:border-t-0 first:pt-0">
                      <span className="text-[13px] text-ink-300">{s.action}</span>
                      <kbd className="ip-mono text-[11px] px-2 py-1 rounded-md bg-ink-900/70 border border-ink-700/60 text-ink-300">{s.keys}</kbd>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSection === 'wallet' && (
              <div className="ip-card">
                <div className="ip-card-hd"><ShieldAlert size={16} /><span>Wallet Security</span></div>
                <div className="ip-card-bd">
                  <p className="text-[12.5px] text-ink-400 mb-4">View or back up your local WDK seed phrase.</p>

                  {!hasStoredWallet ? (
                    <div className="bg-ink-950/60 p-6 rounded-xl border border-ink-700/60 text-center">
                      <p className="text-ink-400 text-sm">No local WDK wallet is currently encrypted in storage.</p>
                      <p className="text-xs text-ink-600 mt-2">Connect your wallet from the sidebar to create one.</p>
                    </div>
                  ) : revealedSeed ? (
                    <div className="space-y-4">
                      <div className="bg-ink-950/60 p-6 rounded-xl border border-brand-500/30 relative group">
                        <p className="ip-mono text-lg text-ink-100 text-center leading-relaxed">{revealedSeed}</p>
                        <button
                          onClick={copyToClipboard}
                          className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity ip-btn ip-btn-ghost !py-1.5 !px-2.5 text-xs"
                        >
                          Copy
                        </button>
                      </div>
                      <div className="flex justify-between items-center">
                        <p className="text-sm text-brand2-500 flex items-center gap-2">
                          <ShieldAlert size={16} /> Never share this phrase with anyone!
                        </p>
                        <button onClick={() => setRevealedSeed(null)} className="ip-btn ip-btn-ghost text-sm">
                          Hide Seed Phrase
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3 max-w-md">
                      <p className="text-sm text-ink-400">Enter your local encryption password to reveal your seed phrase.</p>
                      <div className="flex gap-3">
                        <input
                          type="password"
                          value={password}
                          onChange={e => setPassword(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && handleReveal()}
                          placeholder="Encryption password…"
                          className="flex-1 ip-input px-4 py-2.5 text-sm bg-ink-950/60 border border-ink-700 rounded-lg focus:outline-none focus:border-brand-500 transition-colors text-ink-100 placeholder:text-ink-600"
                        />
                        <button onClick={handleReveal} className="ip-btn ip-btn-primary">
                          <Eye size={15} /> Reveal
                        </button>
                      </div>
                      {error && <p className="text-sm text-red-400 mt-1">{error}</p>}
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeSection === 'coming-soon' && (
              <div className="space-y-3">
                {COMING_SOON.map(cs => (
                  <div key={cs.id} className="ip-card">
                    <div className="ip-card-bd flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg grid place-items-center bg-ink-900/60 border border-ink-700/60 text-ink-500 shrink-0">
                        <Construction size={14} />
                      </div>
                      <div>
                        <div className="text-[13px] font-semibold text-ink-200 flex items-center gap-2">
                          {cs.label}
                          <span className="text-[9.5px] font-bold uppercase tracking-wider text-ink-500 bg-ink-900/70 border border-ink-700/60 px-1.5 py-0.5 rounded">Coming soon</span>
                        </div>
                        <p className="text-[12px] text-ink-500 mt-1">{cs.note}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
