import React, { useState, useEffect, useRef, useCallback } from 'react';
import { NavLink } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import {
  qvacChat, getSystemSpecs, getModelRegistryList, autoSelectModel, getActiveModel,
  cancelInference, onInferenceStarted, onQvacToken, onQvacThinking, onQvacStreamDone,
} from '../../lib/qvac-client';
import type { SystemSpecs, ModelRegistryEntry, Modality } from '../../lib/qvac-client';
import {
  loadConversations, saveConversations, createConversation, sortConversations,
  deriveTitle, relativeTime, DEFAULT_TITLE,
  type Conversation, type ChatMessage,
} from '@/lib/conversations';
import { getPreferences } from '@/lib/preferences';
import { useBCHSwap } from '@/context/BCHSwapContext';
import { useWDK } from '@/context/WDKProvider';
import { PreflightCard } from '@/components/PreflightCard';
import {
  Send, Square, Brain, Copy, Check, Sparkles, ChevronRight,
  ArrowDownCircle, Wallet, CheckCircle2, Menu, Plus, Pin, Trash2,
  Pencil, RefreshCw, ThumbsUp, ThumbsDown, X as XIcon,
} from 'lucide-react';

const QUICK_PROMPTS = [
  'Swap 50 USDT to BCH',
  'What tokens are supported?',
  'Explain how P2P compute payment works',
];

// ── Markdown code block (with copy) ──────────────────────────────────────────
const CodeBlock: React.FC<{ className?: string; children?: React.ReactNode }> = ({ className, children }) => {
  const [copied, setCopied] = useState(false);
  const lang = /language-(\w+)/.exec(className || '')?.[1];
  const text = String(children).replace(/\n$/, '');

  return (
    <div className="my-2.5 rounded-lg border border-ink-700/60 bg-ink-950/90 overflow-hidden text-left">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-ink-700/50 bg-ink-900/60">
        <span className="text-[10.5px] uppercase tracking-wider text-ink-500 font-semibold">{lang || 'text'}</span>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(text).catch(() => {});
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
          className="text-[11px] text-ink-400 hover:text-white flex items-center gap-1 transition-colors"
        >
          {copied ? <><Check size={11} /> Copied</> : <><Copy size={11} /> Copy</>}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-[12.5px] leading-relaxed"><code className="ip-mono text-ink-100">{text}</code></pre>
    </div>
  );
};

const mdComponents = {
  code({ className, children }: any) {
    if (className) return <CodeBlock className={className}>{children}</CodeBlock>;
    return <code className="ip-mono text-[0.9em] px-1.5 py-0.5 rounded bg-ink-800/80 border border-ink-700/50">{children}</code>;
  },
  a(props: any) { return <a {...props} target="_blank" rel="noreferrer" className="text-brand2-400 hover:underline" />; },
  p(props: any) { return <p className="mb-2 last:mb-0 leading-relaxed" {...props} />; },
  ul(props: any) { return <ul className="list-disc pl-5 mb-2 space-y-1" {...props} />; },
  ol(props: any) { return <ol className="list-decimal pl-5 mb-2 space-y-1" {...props} />; },
  h1(props: any) { return <h1 className="text-lg font-bold mb-2 mt-1" {...props} />; },
  h2(props: any) { return <h2 className="text-base font-bold mb-2 mt-1" {...props} />; },
  h3(props: any) { return <h3 className="text-sm font-bold mb-1.5 mt-1" {...props} />; },
  blockquote(props: any) { return <blockquote className="border-l-2 border-brand-500/50 pl-3 text-ink-400 italic my-2" {...props} />; },
};

const TOOL_STRIPE: Record<'running' | 'paused' | 'completed', string> = {
  running: 'border-l-brand2-500',
  paused: 'border-l-amber-500',
  completed: 'border-l-emerald-500',
};

export const ChatFeed: React.FC = () => {
  // ── Conversations ──────────────────────────────────────────────────────────
  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const stored = loadConversations();
    return stored.length > 0 ? stored : [createConversation()];
  });
  const [activeId, setActiveId] = useState<string>(() => conversations[0].id);
  // Starts open on wide windows, collapsed on narrow ones — always toggleable either way
  const [railOpen, setRailOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 1024);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const pendingDeleteTimer = useRef<number | undefined>(undefined);
  const saveTimer = useRef<number | undefined>(undefined);

  const activeConversation = conversations.find(c => c.id === activeId) ?? conversations[0];
  const messages = activeConversation.messages;

  useEffect(() => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => saveConversations(conversations), 300);
    return () => window.clearTimeout(saveTimer.current);
  }, [conversations]);

  const updateMessagesFor = (convId: string, updater: (msgs: ChatMessage[]) => ChatMessage[]) => {
    setConversations(prev => prev.map(c => (c.id === convId ? { ...c, messages: updater(c.messages), updatedAt: Date.now() } : c)));
  };

  const patchMessageFor = (convId: string, msgId: string, patch: Partial<ChatMessage>) => {
    updateMessagesFor(convId, msgs => msgs.map(m => (m.id === msgId ? { ...m, ...patch } : m)));
  };

  const patchConversation = (convId: string, patch: (c: Conversation) => Partial<Conversation>) => {
    setConversations(prev => prev.map(c => (c.id === convId ? { ...c, ...patch(c) } : c)));
  };

  const maybeTitleConversation = (convId: string, text: string) => {
    patchConversation(convId, c => (c.title === DEFAULT_TITLE ? { title: deriveTitle(text) } : {}));
  };

  const handleNewChat = () => {
    const fresh = createConversation();
    setConversations(prev => [fresh, ...prev]);
    setActiveId(fresh.id);
  };

  // Lets the command palette (Ctrl/Cmd+K → "New chat") trigger this from outside
  useEffect(() => {
    const onNewChat = () => handleNewChat();
    window.addEventListener('ip:new-chat', onNewChat);
    return () => window.removeEventListener('ip:new-chat', onNewChat);
  }, []);

  const handlePin = (convId: string) => {
    patchConversation(convId, c => ({ pinned: !c.pinned }));
  };

  const startRename = (conv: Conversation) => {
    setRenamingId(conv.id);
    setRenameText(conv.title);
  };

  const commitRename = () => {
    if (!renamingId) return;
    const title = renameText.trim() || DEFAULT_TITLE;
    patchConversation(renamingId, () => ({ title }));
    setRenamingId(null);
  };

  const requestDelete = (convId: string) => {
    if (pendingDeleteId === convId) {
      window.clearTimeout(pendingDeleteTimer.current);
      setConversations(prev => {
        const rest = prev.filter(c => c.id !== convId);
        if (rest.length === 0) {
          const fresh = createConversation();
          setActiveId(fresh.id);
          return [fresh];
        }
        if (convId === activeId) setActiveId(rest[0].id);
        return rest;
      });
      setPendingDeleteId(null);
      return;
    }
    setPendingDeleteId(convId);
    window.clearTimeout(pendingDeleteTimer.current);
    pendingDeleteTimer.current = window.setTimeout(() => setPendingDeleteId(null), 2500);
  };

  // ── Model / hardware info ────────────────────────────────────────────────
  const [input, setInput] = useState('');
  const [routingPolicy, setRoutingPolicy] = useState<'auto' | 'local' | 'p2p'>('auto');
  const [systemSpecs, setSystemSpecs] = useState<SystemSpecs | null>(null);
  const [registry, setRegistry] = useState<ModelRegistryEntry[]>([]);
  const [activeModelInfo, setActiveModelInfo] = useState<{ modelId: string | null; mode: 'local' | 'p2p' }>({ modelId: null, mode: 'local' });
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatingConvId, setGeneratingConvId] = useState<string | null>(null);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [openThoughts, setOpenThoughts] = useState<Set<string>>(new Set());
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [isNearBottom, setIsNearBottom] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  // Re-read on each render so a Settings change (another mounted instance) takes effect
  // immediately without requiring a remount — this call is cheap (a JSON.parse of a
  // small localStorage blob), not worth memoizing.
  const prefs = getPreferences();

  const { executeSwap, detectSwapType } = useBCHSwap();
  const { bchAddress } = useWDK();

  const refreshActiveModel = useCallback(async () => {
    const r = await getActiveModel();
    setActiveModelInfo({ modelId: r?.modelId ?? null, mode: (r?.mode as 'local' | 'p2p') ?? 'local' });
  }, []);

  useEffect(() => {
    getSystemSpecs().then(setSystemSpecs).catch(console.error);
    getModelRegistryList().then(setRegistry).catch(console.error);
    refreshActiveModel();
  }, [refreshActiveModel]);

  useEffect(() => {
    if (isNearBottom) bottomRef.current?.scrollIntoView({ block: 'end' });
  }, [messages, isNearBottom]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setIsNearBottom(el.scrollHeight - el.scrollTop - el.clientHeight < 96);
  };

  const jumpToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    setIsNearBottom(true);
  };

  // ── Swap tool execution (unchanged business logic, now conversation-scoped) ─
  const processSwapTool = async (args: any, messageIdToUpdate: string, convId: string) => {
    const sellToken: any = {
      symbol: args.tokenIn || 'BCH',
      name: args.tokenIn || 'Bitcoin Cash',
      decimals: 8,
      chain: 'bch',
      type: args.tokenIn === 'BCH' ? 'native' : 'cashtoken',
      categoryId: args.tokenIn === 'USDT' ? '9ddfe665d1d6a6d091e9f1a0ba7592cf1a2c3eb23a1a681fffc5e6b19a16f86a' : undefined,
    };
    const buyToken: any = {
      symbol: args.tokenOut || 'USDT',
      name: args.tokenOut || 'USDT',
      decimals: args.tokenOut === 'USDT' ? 18 : 8,
      chain: 'bch',
      type: args.tokenOut === 'BCH' ? 'native' : 'cashtoken',
      categoryId: args.tokenOut === 'USDT' ? '9ddfe665d1d6a6d091e9f1a0ba7592cf1a2c3eb23a1a681fffc5e6b19a16f86a' : undefined,
    };

    const swapType = detectSwapType(sellToken.chain, buyToken.chain);

    try {
      await executeSwap({
        sellToken,
        buyToken,
        sellAmount: Number(args.amountIn) || 1,
        buyAmount: Number(args.amountOut || (Number(args.amountIn) || 1) * 0.9),
        swapType,
        orderType: 'market',
      }, bchAddress || 'bitcoincash:qpz6f5x60nuzwpx83f7t305vjngfcz8kkgd6gzhq8w');

      updateMessagesFor(convId, msgs => msgs.map(m => (m.id === messageIdToUpdate && m.tools
        ? { ...m, tools: [{ ...m.tools[0], status: 'completed', result: 'Transaction signed and broadcasted successfully.' }] }
        : m)));
    } catch (e: any) {
      updateMessagesFor(convId, msgs => msgs.map(m => (m.id === messageIdToUpdate && m.tools
        ? { ...m, tools: [{ ...m.tools[0], status: 'completed', result: `Error: ${e.message}` }] }
        : m)));
    }
  };

  // ── Streaming completion wired to qvac-token/qvac-thinking IPC events ──────
  const runStreamingChat = async (convId: string, agentMsgId: string, text: string, modality: Modality) => {
    let contentBuf = '';
    let thinkBuf = '';
    setIsGenerating(true);
    setGeneratingConvId(convId);

    const unsubStart = onInferenceStarted(({ requestId }) => setActiveRequestId(requestId));
    // "Stream tokens" off → skip live deltas entirely; the final qvacChat() result
    // (awaited below) still fills in the message once generation completes.
    const unsubToken = prefs.streamTokens ? onQvacToken((t) => {
      contentBuf += t;
      patchMessageFor(convId, agentMsgId, { text: contentBuf, streaming: true });
    }) : () => {};
    const unsubThink = prefs.streamTokens ? onQvacThinking((t) => {
      const wasEmpty = thinkBuf.length === 0;
      thinkBuf += t;
      patchMessageFor(convId, agentMsgId, { thought: thinkBuf });
      if (wasEmpty && prefs.showReasoningByDefault) setOpenThoughts(prev => new Set(prev).add(agentMsgId));
    }) : () => {};
    const unsubDone = onQvacStreamDone(() => {});

    try {
      const aiResponse = await qvacChat(text, modality);
      patchMessageFor(convId, agentMsgId, {
        text: aiResponse.text || contentBuf,
        thought: aiResponse.thought || thinkBuf || undefined,
        streaming: false,
        tools: aiResponse.toolCall ? [{
          toolName: aiResponse.toolCall.toolName,
          status: 'paused',
          args: aiResponse.toolCall.args,
          message: 'Signature requested from WDK Wallet.',
        }] : undefined,
      });
      return aiResponse;
    } catch (e: any) {
      patchMessageFor(convId, agentMsgId, { text: contentBuf || `Inference failed: ${e.message}`, streaming: false, error: true });
      return null;
    } finally {
      unsubStart(); unsubToken(); unsubThink(); unsubDone();
      setIsGenerating(false);
      setGeneratingConvId(null);
      setActiveRequestId(null);
    }
  };

  const handleStop = async () => {
    if (activeRequestId) await cancelInference(activeRequestId);
  };

  // ── Core turn: routing decision → (optional P2P pre-pay) → streamed reply ──
  const runTurn = async (convId: string, text: string) => {
    let selectedMode: 'local' | 'p2p' = 'local';
    let modality: Modality = 'text';

    if (routingPolicy === 'auto') {
      const routingDecision = await autoSelectModel(text, systemSpecs, registry);
      selectedMode = routingDecision.mode;
      modality = routingDecision.modality;

      updateMessagesFor(convId, msgs => [...msgs, {
        id: crypto.randomUUID(),
        sender: 'agent',
        text: `Analyzed intent for **${modality}**. Requires ~${routingDecision.requiredRamGB.toFixed(1)} GB RAM · ${systemSpecs ? parseFloat(systemSpecs.freeMemoryGB).toFixed(1) : '?'} GB free. Routing to **${selectedMode.toUpperCase()}**.`,
      }]);
    } else {
      selectedMode = routingPolicy;
      modality = text.toLowerCase().includes('image') ? 'image' : 'text';
    }

    if (selectedMode === 'p2p') {
      const paymentMsgId = crypto.randomUUID();
      const paymentToolCall: ChatMessage = {
        id: paymentMsgId,
        sender: 'agent',
        thought: 'User selected P2P Shared Network. Initiating auto-swap to pay 1 USDT for decentralized AI compute.',
        text: '',
        tools: [{
          toolName: 'prepare_bch_swap',
          status: 'paused',
          args: { tokenIn: 'BCH', tokenOut: 'USDT', amountIn: 1, isComputePayment: true },
          message: 'Awaiting WDK Wallet Signature to pay for compute.',
        }],
      };
      updateMessagesFor(convId, msgs => [...msgs, paymentToolCall]);
      await processSwapTool(paymentToolCall.tools![0].args, paymentMsgId, convId);

      const agentMsgId = crypto.randomUUID();
      updateMessagesFor(convId, msgs => [...msgs, { id: agentMsgId, sender: 'agent', text: '', streaming: true, mode: 'p2p' }]);
      const aiResponse = await runStreamingChat(convId, agentMsgId, text, modality);
      if (aiResponse?.toolCall) await processSwapTool(aiResponse.toolCall.args, agentMsgId, convId);
      await refreshActiveModel();
      return;
    }

    const agentMsgId = crypto.randomUUID();
    updateMessagesFor(convId, msgs => [...msgs, { id: agentMsgId, sender: 'agent', text: '', streaming: true, mode: 'local' }]);
    const aiResponse = await runStreamingChat(convId, agentMsgId, text, modality);
    if (aiResponse?.toolCall) await processSwapTool(aiResponse.toolCall.args, agentMsgId, convId);
    await refreshActiveModel();
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || isGenerating) return;
    const convId = activeId;

    const newUserMsg: ChatMessage = { id: crypto.randomUUID(), sender: 'user', text };
    updateMessagesFor(convId, msgs => [...msgs, newUserMsg]);
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    maybeTitleConversation(convId, text);

    await runTurn(convId, text);
  };

  // ── Message actions ──────────────────────────────────────────────────────
  const handleRegenerate = async (agentMsgId: string) => {
    if (isGenerating) return;
    const convId = activeId;
    let userText: string | null = null;
    updateMessagesFor(convId, prevMsgs => {
      const agentIdx = prevMsgs.findIndex(m => m.id === agentMsgId);
      if (agentIdx === -1) return prevMsgs;
      let userIdx = -1;
      for (let i = agentIdx - 1; i >= 0; i--) {
        if (prevMsgs[i].sender === 'user') { userIdx = i; break; }
      }
      if (userIdx === -1) return prevMsgs;
      userText = prevMsgs[userIdx].text;
      return prevMsgs.slice(0, userIdx + 1);
    });
    if (userText) await runTurn(convId, userText);
  };

  const startEdit = (msg: ChatMessage) => {
    setEditingId(msg.id);
    setEditingText(msg.text);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingText('');
  };

  const submitEdit = async () => {
    if (!editingId || isGenerating) return;
    const convId = activeId;
    const text = editingText.trim();
    if (!text) return;
    const targetId = editingId;
    const newUserMsg: ChatMessage = { id: crypto.randomUUID(), sender: 'user', text };

    updateMessagesFor(convId, prevMsgs => {
      const idx = prevMsgs.findIndex(m => m.id === targetId);
      if (idx === -1) return prevMsgs;
      return [...prevMsgs.slice(0, idx), newUserMsg];
    });
    setEditingId(null);
    setEditingText('');
    maybeTitleConversation(convId, text);
    await runTurn(convId, text);
  };

  const handleDeleteMessage = (msgId: string) => {
    if (isGenerating) return;
    updateMessagesFor(activeId, msgs => msgs.filter(m => m.id !== msgId));
  };

  const handleRate = (msgId: string, rating: 'up' | 'down') => {
    updateMessagesFor(activeId, msgs => msgs.map(m => (m.id === msgId ? { ...m, rating: m.rating === rating ? undefined : rating } : m)));
  };

  const handleCopy = (msg: ChatMessage) => {
    navigator.clipboard?.writeText(msg.text).catch(() => {});
    setCopiedMsgId(msg.id);
    setTimeout(() => setCopiedMsgId(null), 1200);
  };

  const onComposerChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    const el = e.target;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 200) + 'px';
  };

  const onComposerKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const sendKeyPressed = prefs.sendOnEnter ? (e.key === 'Enter' && !e.shiftKey) : (e.key === 'Enter' && (e.metaKey || e.ctrlKey));
    if (sendKeyPressed) {
      e.preventDefault();
      handleSend();
    }
  };

  const isEmptyThread = messages.length <= 1;
  const loadedModelSize = registry.find(m => m.modelId === activeModelInfo.modelId)?.expectedSize;
  const railList = sortConversations(conversations);

  return (
    <div className="flex h-full ip-surface">
      {/* History rail */}
      <aside className={`shrink-0 border-r border-ink-700/50 flex flex-col overflow-hidden transition-all duration-200 ${railOpen ? 'w-64' : 'w-0'}`}>
        <div className="w-64 flex flex-col h-full">
          <div className="flex items-center gap-2 px-3 py-3 border-b border-ink-700/50">
            <span className="text-xs font-bold uppercase tracking-wider text-ink-500 flex-1">Chats</span>
            <button onClick={handleNewChat} className="ip-btn ip-btn-icon" title="New chat"><Plus size={14} /></button>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            {railList.map(conv => (
              <div
                key={conv.id}
                onClick={() => setActiveId(conv.id)}
                className={`group/rail px-2.5 py-2 rounded-[9px] cursor-pointer border ${
                  conv.id === activeId ? 'bg-brand-700/15 border-brand-700/40' : 'border-transparent hover:bg-ink-900/60'
                }`}
              >
                {renamingId === conv.id ? (
                  <input
                    autoFocus
                    value={renameText}
                    onChange={e => setRenameText(e.target.value)}
                    onClick={e => e.stopPropagation()}
                    onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') setRenamingId(null); }}
                    onBlur={commitRename}
                    className="w-full bg-ink-950 border border-ink-700 rounded px-1.5 py-0.5 text-xs text-ink-100 outline-none"
                  />
                ) : (
                  <div className="flex items-center gap-1.5">
                    {conv.pinned && <Pin size={10} className="text-brand-400 shrink-0" />}
                    <span className="text-[12.5px] text-ink-200 truncate flex-1">{conv.title}</span>
                  </div>
                )}
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10.5px] text-ink-600">{relativeTime(conv.updatedAt)}</span>
                  <div className="flex items-center gap-0.5 opacity-0 group-hover/rail:opacity-100 transition-opacity">
                    <button onClick={e => { e.stopPropagation(); startRename(conv); }} className="p-1 rounded text-ink-500 hover:text-ink-200" title="Rename">
                      <Pencil size={11} />
                    </button>
                    <button onClick={e => { e.stopPropagation(); handlePin(conv.id); }} className="p-1 rounded text-ink-500 hover:text-brand-400" title={conv.pinned ? 'Unpin' : 'Pin'}>
                      <Pin size={11} />
                    </button>
                    <button
                      onClick={e => { e.stopPropagation(); requestDelete(conv.id); }}
                      className={`p-1 rounded ${pendingDeleteId === conv.id ? 'text-red-400' : 'text-ink-500 hover:text-red-400'}`}
                      title={pendingDeleteId === conv.id ? 'Click again to delete' : 'Delete'}
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <div className="flex flex-col flex-1 min-w-0">
        {/* Header */}
        <div className="flex items-center gap-3 px-6 py-3 border-b border-ink-700/50 shrink-0">
          <button onClick={() => setRailOpen(o => !o)} className="ip-btn ip-btn-icon" title="Toggle history">
            <Menu size={15} />
          </button>
          <NavLink
            to="/models"
            className="flex items-center gap-2 px-3 py-1.5 rounded-[9px] bg-ink-900/60 border border-ink-700/60 hover:border-ink-600 transition-colors"
            title="Change model in the Models tab"
          >
            <Brain size={14} className="text-brand-400" />
            <span className="ip-mono text-xs text-ink-200 truncate max-w-[220px]">
              {activeModelInfo.modelId ?? 'No model loaded'}
            </span>
            {activeModelInfo.modelId && (
              <span className={`ip-chip ${activeModelInfo.mode === 'p2p' ? 'ip-chip-p2p' : 'ip-chip-local'}`}>
                {activeModelInfo.mode === 'p2p' ? 'P2P' : 'Local'}
              </span>
            )}
            <ChevronRight size={12} className="text-ink-600" />
          </NavLink>
          <div className="flex-1" />
          {systemSpecs && (
            <PreflightCard systemSpecs={systemSpecs} modelSizeBytes={loadedModelSize} compact />
          )}
        </div>

        {/* Messages */}
        <div ref={scrollRef} onScroll={handleScroll} className="flex-1 overflow-y-auto px-6 py-6 relative">
          {isEmptyThread && (
            <div className="max-w-xl mx-auto mt-10 text-center">
              <div className="w-12 h-12 rounded-2xl mx-auto mb-4 grid place-items-center bg-brand-100 text-brand-700 dark:bg-none dark:bg-gradient-to-br dark:from-brand-700/40 dark:to-brand2-500/25 dark:text-brand-300">
                <Sparkles size={22} />
              </div>
              <div className="flex flex-col gap-2 mt-6">
                {QUICK_PROMPTS.map(p => (
                  <button
                    key={p}
                    onClick={() => handleSend(p)}
                    className="text-left text-sm px-4 py-3 rounded-[12px] bg-ink-900/60 border border-ink-700/60 hover:border-brand-700/50 hover:bg-ink-850 transition-colors text-ink-300"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="max-w-3xl mx-auto space-y-5">
            {messages.map((msg, idx) => {
              const isLast = idx === messages.length - 1;
              const canRegenerate = msg.sender === 'agent' && isLast && !msg.streaming && !isGenerating && !!msg.text;
              const canDelete = !msg.streaming && msg.id !== 'welcome';

              return (
                <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`group max-w-[80%] rounded-2xl px-4 py-3 text-[13.5px] ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-br from-brand-700 to-brand-600 text-white'
                      : msg.error
                        ? 'bg-red-500/[.07] border border-red-500/30 text-red-200'
                        : 'ip-card text-ink-100'
                  }`}>
                    {msg.thought && (
                      <details
                        className="mb-3 text-xs rounded-lg overflow-hidden border border-ink-700/60 bg-ink-950/60"
                        open={openThoughts.has(msg.id)}
                        onToggle={(e) => {
                          const isOpen = (e.target as HTMLDetailsElement).open;
                          setOpenThoughts(prev => {
                            const next = new Set(prev);
                            if (isOpen) next.add(msg.id); else next.delete(msg.id);
                            return next;
                          });
                        }}
                      >
                        <summary className="px-3 py-2 cursor-pointer text-ink-500 font-semibold list-none flex items-center gap-2 hover:text-ink-300 select-none">
                          <Brain size={12} />
                          Reasoning
                        </summary>
                        <div className="px-3 pb-3 pt-0 text-ink-400 ip-mono whitespace-pre-wrap border-t border-ink-800">
                          {msg.thought}
                        </div>
                      </details>
                    )}

                    {editingId === msg.id ? (
                      <div className="flex flex-col gap-2 min-w-[240px]">
                        <textarea
                          autoFocus
                          value={editingText}
                          onChange={e => setEditingText(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitEdit(); }
                            if (e.key === 'Escape') cancelEdit();
                          }}
                          rows={Math.min(8, editingText.split('\n').length + 1)}
                          className="bg-black/20 rounded-lg p-2 text-[13.5px] outline-none resize-none w-full placeholder:text-white/40"
                        />
                        <div className="flex gap-2 justify-end">
                          <button onClick={cancelEdit} className="ip-btn ip-btn-ghost !py-1 !px-2.5 text-xs"><XIcon size={12} /> Cancel</button>
                          <button onClick={submitEdit} className="ip-btn ip-btn-primary !py-1 !px-2.5 text-xs"><Send size={12} /> Save &amp; resend</button>
                        </div>
                      </div>
                    ) : (
                      <>
                        {msg.text && (
                          <div className={msg.sender === 'user' ? 'whitespace-pre-wrap' : ''}>
                            {msg.sender === 'user'
                              ? msg.text
                              : <ReactMarkdown components={mdComponents}>{msg.text}</ReactMarkdown>}
                          </div>
                        )}
                        {msg.streaming && (
                          <span className="inline-block w-1.5 h-3.5 bg-brand-400 ml-0.5 align-middle animate-pulse rounded-sm" />
                        )}
                      </>
                    )}

                    {msg.tools?.map((tool, tidx) => (
                      <div key={tidx} className={`mt-3 bg-ink-950/70 rounded-lg p-3.5 border border-ink-700/60 border-l-2 ${TOOL_STRIPE[tool.status]} ip-mono text-xs`}>
                        <div className="flex items-center gap-2 mb-2 font-bold text-ink-300">
                          <Wallet size={13} className="text-brand-400" />
                          <span>{tool.toolName}</span>
                        </div>
                        <pre className="text-ink-400 bg-black/40 p-2.5 rounded mb-2.5 overflow-x-auto">
                          {JSON.stringify(tool.args, null, 2)}
                        </pre>
                        {tool.status === 'paused' && (
                          <div className="text-amber-400 flex items-start gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-1.5 shrink-0" />
                            <span>Awaiting signature — {tool.message}</span>
                          </div>
                        )}
                        {tool.status === 'completed' && (
                          <div className="text-emerald-400 flex items-start gap-2">
                            <CheckCircle2 size={13} className="mt-0.5 shrink-0" />
                            <span>{tool.result}</span>
                          </div>
                        )}
                      </div>
                    ))}

                    {/* Message action toolbar */}
                    {editingId !== msg.id && !msg.streaming && (
                      <div className="mt-2 flex items-center gap-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        {msg.text && (
                          <button onClick={() => handleCopy(msg)} className="text-[11px] flex items-center gap-1 text-ink-500 hover:text-ink-200">
                            {copiedMsgId === msg.id ? <><Check size={11} /> Copied</> : <><Copy size={11} /> Copy</>}
                          </button>
                        )}
                        {msg.sender === 'user' && (
                          <button onClick={() => startEdit(msg)} className="text-[11px] flex items-center gap-1 text-ink-500 hover:text-ink-200">
                            <Pencil size={11} /> Edit
                          </button>
                        )}
                        {canRegenerate && (
                          <button onClick={() => handleRegenerate(msg.id)} className="text-[11px] flex items-center gap-1 text-ink-500 hover:text-ink-200">
                            <RefreshCw size={11} /> Regenerate
                          </button>
                        )}
                        {msg.sender === 'agent' && msg.text && (
                          <>
                            <button onClick={() => handleRate(msg.id, 'up')} className={`text-[11px] flex items-center gap-1 ${msg.rating === 'up' ? 'text-emerald-400' : 'text-ink-500 hover:text-ink-200'}`}>
                              <ThumbsUp size={11} />
                            </button>
                            <button onClick={() => handleRate(msg.id, 'down')} className={`text-[11px] flex items-center gap-1 ${msg.rating === 'down' ? 'text-red-400' : 'text-ink-500 hover:text-ink-200'}`}>
                              <ThumbsDown size={11} />
                            </button>
                          </>
                        )}
                        {canDelete && (
                          <button onClick={() => handleDeleteMessage(msg.id)} className="text-[11px] flex items-center gap-1 text-ink-500 hover:text-red-400 ml-auto">
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {!isNearBottom && (
            <button
              onClick={jumpToBottom}
              className="fixed bottom-28 left-1/2 -translate-x-1/2 ip-btn ip-btn-ghost shadow-panel"
            >
              <ArrowDownCircle size={14} /> Jump to latest
            </button>
          )}
        </div>

        {/* Composer */}
        <div className="p-4 border-t border-ink-700/50 shrink-0">
          <div className="max-w-3xl mx-auto">
            <div className="flex items-center gap-1.5 mb-2">
              {(['auto', 'local', 'p2p'] as const).map(p => (
                <button
                  key={p}
                  onClick={() => setRoutingPolicy(p)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors ${
                    routingPolicy === p
                      ? 'bg-brand-100 border-brand-300 text-brand-700 dark:bg-brand-700/25 dark:border-brand-700/50 dark:text-brand-200'
                      : 'bg-ink-900/60 border-ink-700/60 text-ink-500 hover:text-ink-300'
                  }`}
                >
                  {p === 'auto' ? 'Auto' : p === 'local' ? 'Local (free)' : 'P2P (paid)'}
                </button>
              ))}
            </div>

            <div className="flex items-end gap-3 ip-card !rounded-2xl px-3 py-2.5">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={onComposerChange}
                onKeyDown={onComposerKeyDown}
                placeholder="E.g. Swap 50 USDT to BCH…"
                rows={1}
                className="flex-1 bg-transparent resize-none outline-none text-[13.5px] text-ink-100 placeholder:text-ink-600 py-1.5 max-h-[200px]"
              />
              {isGenerating && generatingConvId === activeId ? (
                <button onClick={handleStop} className="ip-btn ip-btn-danger shrink-0">
                  <Square size={13} /> Stop
                </button>
              ) : (
                <button onClick={() => handleSend()} disabled={!input.trim() || isGenerating} className="ip-btn ip-btn-primary shrink-0 disabled:opacity-40">
                  <Send size={13} /> Send
                </button>
              )}
            </div>
            <p className="text-[10.5px] text-ink-600 mt-1.5 px-1">
              {isGenerating && generatingConvId !== activeId
                ? <span className="text-amber-400">Another conversation is still generating a response…</span>
                : prefs.sendOnEnter ? 'Enter to send · Shift+Enter for a new line' : 'Ctrl/Cmd+Enter to send · Enter for a new line'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
