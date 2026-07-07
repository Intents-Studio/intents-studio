import React, { useState, useEffect, useRef, useCallback } from 'react';
import { NavLink } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import {
  qvacChat, getSystemSpecs, getModelRegistryList, autoSelectModel, getActiveModel,
  cancelInference, onInferenceStarted, onQvacToken, onQvacThinking, onQvacStreamDone,
} from '../../lib/qvac-client';
import type { SystemSpecs, ModelRegistryEntry, Modality } from '../../lib/qvac-client';
import { useBCHSwap } from '@/context/BCHSwapContext';
import { useWDK } from '@/context/WDKProvider';
import { PreflightCard } from '@/components/PreflightCard';
import {
  Send, Square, Brain, Copy, Check, Sparkles, ChevronRight,
  ArrowDownCircle, Wallet, CheckCircle2,
} from 'lucide-react';

// ── Types ──────────────────────────────────────────────────────────────────
interface ToolExecution {
  toolName: string;
  status: 'running' | 'paused' | 'completed';
  args: any;
  result?: string;
  message?: string;
}

interface Message {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  thought?: string;
  tools?: ToolExecution[];
  streaming?: boolean;
  mode?: 'local' | 'p2p';
  error?: boolean;
}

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

export const ChatFeed: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { id: 'welcome', sender: 'agent', text: 'Hello! I am your local Intent Agent. What would you like to do today?' },
  ]);
  const [input, setInput] = useState('');
  const [routingPolicy, setRoutingPolicy] = useState<'auto' | 'local' | 'p2p'>('auto');
  const [systemSpecs, setSystemSpecs] = useState<SystemSpecs | null>(null);
  const [registry, setRegistry] = useState<ModelRegistryEntry[]>([]);
  const [activeModelInfo, setActiveModelInfo] = useState<{ modelId: string | null; mode: 'local' | 'p2p' }>({ modelId: null, mode: 'local' });
  const [isGenerating, setIsGenerating] = useState(false);
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [openThoughts, setOpenThoughts] = useState<Set<string>>(new Set());
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [isNearBottom, setIsNearBottom] = useState(true);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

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

  const patchMessage = (id: string, patch: Partial<Message>) => {
    setMessages(prev => prev.map(m => (m.id === id ? { ...m, ...patch } : m)));
  };

  // ── Swap tool execution (unchanged business logic) ─────────────────────────
  const processSwapTool = async (args: any, messageIdToUpdate: string) => {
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

      setMessages(prev => {
        const updated = [...prev];
        const targetMsg = updated.find(m => m.id === messageIdToUpdate);
        if (targetMsg?.tools) {
          targetMsg.tools[0].status = 'completed';
          targetMsg.tools[0].result = 'Transaction signed and broadcasted successfully.';
        }
        return updated;
      });
    } catch (e: any) {
      setMessages(prev => {
        const updated = [...prev];
        const targetMsg = updated.find(m => m.id === messageIdToUpdate);
        if (targetMsg?.tools) {
          targetMsg.tools[0].status = 'completed';
          targetMsg.tools[0].result = `Error: ${e.message}`;
        }
        return updated;
      });
    }
  };

  // ── Streaming completion wired to qvac-token/qvac-thinking IPC events ──────
  const runStreamingChat = async (agentMsgId: string, text: string, modality: Modality) => {
    let contentBuf = '';
    let thinkBuf = '';
    setIsGenerating(true);

    const unsubStart = onInferenceStarted(({ requestId }) => setActiveRequestId(requestId));
    const unsubToken = onQvacToken((t) => {
      contentBuf += t;
      patchMessage(agentMsgId, { text: contentBuf, streaming: true });
    });
    const unsubThink = onQvacThinking((t) => {
      const wasEmpty = thinkBuf.length === 0;
      thinkBuf += t;
      patchMessage(agentMsgId, { thought: thinkBuf });
      if (wasEmpty) setOpenThoughts(prev => new Set(prev).add(agentMsgId));
    });
    const unsubDone = onQvacStreamDone(() => {});

    try {
      const aiResponse = await qvacChat(text, modality);
      patchMessage(agentMsgId, {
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
      patchMessage(agentMsgId, { text: contentBuf || `Inference failed: ${e.message}`, streaming: false, error: true });
      return null;
    } finally {
      unsubStart(); unsubToken(); unsubThink(); unsubDone();
      setIsGenerating(false);
      setActiveRequestId(null);
    }
  };

  const handleStop = async () => {
    if (activeRequestId) await cancelInference(activeRequestId);
  };

  const handleSend = async (overrideText?: string) => {
    const text = (overrideText ?? input).trim();
    if (!text || isGenerating) return;

    const newUserMsg: Message = { id: crypto.randomUUID(), sender: 'user', text };
    setMessages(prev => [...prev, newUserMsg]);
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

    let selectedMode: 'local' | 'p2p' = 'local';
    let modality: Modality = 'text';

    if (routingPolicy === 'auto') {
      const routingDecision = await autoSelectModel(text, systemSpecs, registry);
      selectedMode = routingDecision.mode;
      modality = routingDecision.modality;

      setMessages(prev => [...prev, {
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
      const paymentToolCall: Message = {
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
      setMessages(prev => [...prev, paymentToolCall]);
      await processSwapTool(paymentToolCall.tools![0].args, paymentMsgId);

      const agentMsgId = crypto.randomUUID();
      setMessages(prev => [...prev, { id: agentMsgId, sender: 'agent', text: '', streaming: true, mode: 'p2p' }]);
      const aiResponse = await runStreamingChat(agentMsgId, text, modality);
      if (aiResponse?.toolCall) await processSwapTool(aiResponse.toolCall.args, agentMsgId);
      await refreshActiveModel();
      return;
    }

    const agentMsgId = crypto.randomUUID();
    setMessages(prev => [...prev, { id: agentMsgId, sender: 'agent', text: '', streaming: true, mode: 'local' }]);
    const aiResponse = await runStreamingChat(agentMsgId, text, modality);
    if (aiResponse?.toolCall) await processSwapTool(aiResponse.toolCall.args, agentMsgId);
    await refreshActiveModel();
  };

  const handleCopy = (msg: Message) => {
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
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const isEmptyThread = messages.length <= 1;
  const loadedModelSize = registry.find(m => m.modelId === activeModelInfo.modelId)?.expectedSize;

  return (
    <div className="flex flex-col h-full ip-surface">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-3 border-b border-ink-700/50 shrink-0">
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
            <div className="w-12 h-12 rounded-2xl mx-auto mb-4 grid place-items-center bg-gradient-to-br from-brand-700/40 to-brand2-500/25 text-brand-300">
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
          {messages.map(msg => (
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

                {msg.tools?.map((tool, idx) => (
                  <div key={idx} className="mt-3 bg-ink-950/70 rounded-lg p-3.5 border border-ink-700/60 ip-mono text-xs">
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

                {!msg.streaming && msg.text && (
                  <button
                    onClick={() => handleCopy(msg)}
                    className="mt-2 opacity-0 group-hover:opacity-100 transition-opacity text-[11px] flex items-center gap-1 text-ink-500 hover:text-ink-200"
                  >
                    {copiedMsgId === msg.id ? <><Check size={11} /> Copied</> : <><Copy size={11} /> Copy</>}
                  </button>
                )}
              </div>
            </div>
          ))}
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
                    ? 'bg-brand-700/25 border-brand-700/50 text-brand-200'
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
            {isGenerating ? (
              <button onClick={handleStop} className="ip-btn ip-btn-danger shrink-0">
                <Square size={13} /> Stop
              </button>
            ) : (
              <button onClick={() => handleSend()} disabled={!input.trim()} className="ip-btn ip-btn-primary shrink-0 disabled:opacity-40">
                <Send size={13} /> Send
              </button>
            )}
          </div>
          <p className="text-[10.5px] text-ink-600 mt-1.5 px-1">Enter to send · Shift+Enter for a new line</p>
        </div>
      </div>
    </div>
  );
};
