import React, { useEffect, useState } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
import { useTheme } from '@/context/theme-provider';
import { startLocalServer, stopLocalServer, getLocalServerStatus } from '@/lib/qvac-client';
import {
  Shuffle, Brain, Store, LayoutDashboard, TerminalSquare, User, Settings,
  Sun, Moon, Monitor, Play, Square, Plus,
} from 'lucide-react';

// Built directly on cmdk's primitive rather than src/components/ui/command.tsx —
// that wrapper's classes (bg-popover, bg-accent, text-muted-foreground, …) reference
// shadcn CSS variables that were never defined in this project's stylesheet, so it
// renders unstyled. This uses the app's own ink/brand tokens instead.

const NAV_ITEMS = [
  { to: '/trade', label: 'Go to Trade Chat', icon: Shuffle },
  { to: '/models', label: 'Go to AI Models & Swarm', icon: Brain },
  { to: '/marketplace', label: 'Go to Marketplace', icon: Store },
  { to: '/solvers', label: 'Go to Solvers', icon: LayoutDashboard },
  { to: '/developer', label: 'Go to Developer / Local Server', icon: TerminalSquare },
  { to: '/profile', label: 'Go to Profile', icon: User },
  { to: '/settings', label: 'Go to Settings', icon: Settings },
];

export const CommandPalette: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [serverRunning, setServerRunning] = useState(false);
  const navigate = useNavigate();
  const { setTheme } = useTheme();

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen(o => !o);
      }
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    getLocalServerStatus().then(s => setServerRunning(s.running)).catch(() => {});
  }, [open]);

  const run = (fn: () => void) => {
    fn();
    setOpen(false);
  };

  const toggleServer = async () => {
    if (serverRunning) await stopLocalServer();
    else await startLocalServer();
    setOpen(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-start justify-center pt-[15vh] bg-black/50 backdrop-blur-[2px]" onClick={() => setOpen(false)}>
      <div className="w-full max-w-lg ip-card shadow-panel overflow-hidden" onClick={e => e.stopPropagation()}>
        <Command shouldFilter loop>
          <div className="flex items-center gap-2.5 px-4 border-b border-ink-700/50">
            <Command.Input
              autoFocus
              placeholder="Type a command or search…"
              className="flex-1 bg-transparent outline-none py-3.5 text-[13.5px] text-ink-100 placeholder:text-ink-600"
            />
            <kbd className="ip-mono text-[10px] text-ink-600 border border-ink-700/60 rounded px-1.5 py-0.5">Esc</kbd>
          </div>
          <Command.List className="max-h-[360px] overflow-y-auto p-2">
            <Command.Empty className="py-6 text-center text-[13px] text-ink-500">No matching command.</Command.Empty>

            <Command.Group heading="Navigate" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ink-500 [&_[cmdk-group-heading]]:font-semibold">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <Command.Item
                  key={to}
                  onSelect={() => run(() => navigate(to))}
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[13px] text-ink-200 cursor-pointer data-[selected=true]:bg-brand-700/15 data-[selected=true]:text-white"
                >
                  <Icon size={15} className="text-ink-500" /> {label}
                </Command.Item>
              ))}
            </Command.Group>

            <Command.Group heading="Chat" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ink-500 [&_[cmdk-group-heading]]:font-semibold">
              <Command.Item
                onSelect={() => run(() => { navigate('/trade'); window.dispatchEvent(new CustomEvent('ip:new-chat')); })}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[13px] text-ink-200 cursor-pointer data-[selected=true]:bg-brand-700/15 data-[selected=true]:text-white"
              >
                <Plus size={15} className="text-ink-500" /> New chat
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Local Server" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ink-500 [&_[cmdk-group-heading]]:font-semibold">
              <Command.Item
                onSelect={toggleServer}
                className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[13px] text-ink-200 cursor-pointer data-[selected=true]:bg-brand-700/15 data-[selected=true]:text-white"
              >
                {serverRunning ? <Square size={15} className="text-ink-500" /> : <Play size={15} className="text-ink-500" />}
                {serverRunning ? 'Stop local server' : 'Start local server'}
              </Command.Item>
            </Command.Group>

            <Command.Group heading="Theme" className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-wider [&_[cmdk-group-heading]]:text-ink-500 [&_[cmdk-group-heading]]:font-semibold">
              <Command.Item onSelect={() => run(() => setTheme('light'))} className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[13px] text-ink-200 cursor-pointer data-[selected=true]:bg-brand-700/15 data-[selected=true]:text-white">
                <Sun size={15} className="text-ink-500" /> Light theme
              </Command.Item>
              <Command.Item onSelect={() => run(() => setTheme('dark'))} className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[13px] text-ink-200 cursor-pointer data-[selected=true]:bg-brand-700/15 data-[selected=true]:text-white">
                <Moon size={15} className="text-ink-500" /> Dark theme
              </Command.Item>
              <Command.Item onSelect={() => run(() => setTheme('system'))} className="flex items-center gap-2.5 px-2.5 py-2 rounded-[8px] text-[13px] text-ink-200 cursor-pointer data-[selected=true]:bg-brand-700/15 data-[selected=true]:text-white">
                <Monitor size={15} className="text-ink-500" /> System theme
              </Command.Item>
            </Command.Group>
          </Command.List>
        </Command>
      </div>
    </div>
  );
};

export default CommandPalette;
