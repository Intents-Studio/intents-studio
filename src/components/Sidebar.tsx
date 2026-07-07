import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  MessageSquare, Settings, LayoutDashboard, Shuffle, Wallet, User,
  Brain, Store, TerminalSquare, Boxes, Menu, X,
} from 'lucide-react';
import { useWDK } from '../context/WDKProvider';
import { WalletModals } from './wallet/WalletModals';

type NavItem = { to: string; label: string; icon: React.ElementType };

const primaryNav: NavItem[] = [
  { to: '/trade', label: 'Trade Chat', icon: Shuffle },
  { to: '/models', label: 'AI Models & Swarm', icon: Brain },
  { to: '/marketplace', label: 'Marketplace', icon: Store },
  { to: '/solvers', label: 'Solvers', icon: LayoutDashboard },
  { to: '/history', label: 'History', icon: MessageSquare },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'flex items-center gap-3 px-3 py-2.5 rounded-[9px] text-[13px] font-medium transition-colors border',
    isActive
      ? 'bg-gradient-to-r from-brand-700/25 to-brand2-500/10 text-white border-brand-700/40'
      : 'text-ink-400 border-transparent hover:bg-ink-850 hover:text-ink-100',
  ].join(' ');

const Sidebar: React.FC = () => {
  const { isInitialized, seedPhrase, bchAddress } = useWDK();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const connected = !!seedPhrase && isInitialized;
  const shortAddress = bchAddress ? `${bchAddress.slice(0, 8)}…${bchAddress.slice(-6)}` : '';
  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      {/* Mobile top bar — shown below the lg breakpoint; the aside below becomes a slide-in drawer */}
      <div className="lg:hidden fixed top-0 inset-x-0 z-20 h-14 flex items-center gap-3 px-4 bg-ink-950/90 backdrop-blur border-b border-ink-700/60">
        <button onClick={() => setMobileOpen(true)} className="ip-btn ip-btn-icon" aria-label="Open navigation">
          <Menu size={18} />
        </button>
        <div className="w-7 h-7 rounded-[8px] grid place-items-center text-white bg-gradient-to-br from-brand-500 to-brand2-500 shrink-0">
          <Boxes size={15} />
        </div>
        <span className="font-bold text-[13px] text-white">Intents</span>
      </div>

      {/* Backdrop */}
      {mobileOpen && (
        <div onClick={closeMobile} className="lg:hidden fixed inset-0 z-30 bg-black/60" aria-hidden="true" />
      )}

      <aside className={`w-64 h-screen flex flex-col shrink-0 bg-gradient-to-b from-[#0c0f15] to-[#0a0d12] border-r border-ink-700/60
        fixed inset-y-0 left-0 z-40 transform transition-transform duration-200
        lg:static lg:z-auto lg:translate-x-0
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Brand */}
        <div className="flex items-center gap-3 px-4 pt-4 pb-4">
          <div className="w-8 h-8 rounded-[9px] grid place-items-center text-white bg-gradient-to-br from-brand-500 to-brand2-500 shadow-glow shrink-0">
            <Boxes size={18} />
          </div>
          <div className="leading-tight flex-1">
            <div className="font-bold text-[13px] tracking-tight text-white">Intents</div>
            <div className="text-[10px] uppercase tracking-[0.14em] text-ink-500 font-medium">Protocol</div>
          </div>
          <button onClick={closeMobile} className="ip-btn ip-btn-icon lg:hidden" aria-label="Close navigation">
            <X size={16} />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3">
          <div className="flex flex-col gap-1">
            {primaryNav.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} className={linkClass} onClick={closeMobile}>
                <Icon size={17} className="shrink-0 opacity-90" />
                <span>{label}</span>
              </NavLink>
            ))}
          </div>

          <div className="h-px bg-ink-700/50 my-3 mx-1.5" />

          <div className="flex flex-col gap-1">
            <NavLink to="/developer" className={linkClass} onClick={closeMobile}>
              <TerminalSquare size={17} className="shrink-0 opacity-90" />
              <span>Developer</span>
              <span className="ml-auto text-[9px] font-bold uppercase tracking-wider text-brand-700 bg-brand-100 border border-brand-300 dark:text-brand-300 dark:bg-brand-700/20 dark:border-brand-700/40 px-1.5 py-0.5 rounded">
                Server
              </span>
            </NavLink>
          </div>
        </nav>

        {/* Footer / account */}
        <div className="p-3 border-t border-ink-700/50 space-y-1.5">
          {connected ? (
            <NavLink to="/profile" className={linkClass} onClick={closeMobile}>
              <User size={17} className="shrink-0" />
              <span className="truncate">Profile</span>
              <span className="ml-auto font-mono text-[10px] text-ink-500 truncate max-w-[92px]">{shortAddress}</span>
            </NavLink>
          ) : (
            <button
              onClick={() => { setIsModalOpen(true); closeMobile(); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-[9px] text-[13px] font-semibold text-white bg-gradient-to-r from-brand-700 to-brand-500 hover:brightness-110 transition shadow-glow"
            >
              <Wallet size={17} />
              <span>Connect WDK</span>
            </button>
          )}

          <NavLink to="/settings" className={linkClass} onClick={closeMobile}>
            <Settings size={17} className="shrink-0" />
            <span>Settings</span>
          </NavLink>
        </div>

        <WalletModals isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
      </aside>
    </>
  );
};

export default Sidebar;
