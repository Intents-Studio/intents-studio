import React, { useState, useEffect } from 'react';
import { qvacChat, getSystemSpecs, getModelRegistryList, autoSelectModel } from '../../lib/qvac-client';
import type { SystemSpecs, ModelRegistryEntry, Modality } from '../../lib/qvac-client';
import { useBCHSwap } from '@/context/BCHSwapContext';
import { useWDK } from '@/context/WDKProvider';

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
}

export const ChatFeed: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', sender: 'agent', text: 'Hello! I am your local Intent Agent. What would you like to do today?' }
  ]);
  const [input, setInput] = useState('');

  // Routing State
  const [routingPolicy, setRoutingPolicy] = useState<'auto' | 'local' | 'p2p'>('auto');
  const [systemSpecs, setSystemSpecs] = useState<SystemSpecs | null>(null);
  const [registry, setRegistry] = useState<ModelRegistryEntry[]>([]);

  useEffect(() => {
    getSystemSpecs().then(setSystemSpecs);
    getModelRegistryList().then(setRegistry);
  }, []);

  const { executeSwap, detectSwapType } = useBCHSwap();
  const { bchAddress } = useWDK();

  const processSwapTool = async (args: any, messageIdToUpdate: string) => {
    // mock tokens based on args
    const sellToken: any = {
        symbol: args.tokenIn || 'BCH',
        name: args.tokenIn || 'Bitcoin Cash',
        decimals: 8,
        chain: 'bch',
        type: args.tokenIn === 'BCH' ? 'native' : 'cashtoken',
        categoryId: args.tokenIn === 'USDT' ? '9ddfe665d1d6a6d091e9f1a0ba7592cf1a2c3eb23a1a681fffc5e6b19a16f86a' : undefined
    };
    const buyToken: any = {
        symbol: args.tokenOut || 'USDT',
        name: args.tokenOut || 'USDT',
        decimals: args.tokenOut === 'USDT' ? 18 : 8,
        chain: 'bch', 
        type: args.tokenOut === 'BCH' ? 'native' : 'cashtoken',
        categoryId: args.tokenOut === 'USDT' ? '9ddfe665d1d6a6d091e9f1a0ba7592cf1a2c3eb23a1a681fffc5e6b19a16f86a' : undefined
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

        // Update message to completed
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

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const newUserMsg: Message = { id: Date.now().toString(), sender: 'user', text: input };
    setMessages(prev => [...prev, newUserMsg]);
    setInput('');

    // --- Dynamic Routing Phase ---
    let selectedMode: 'local' | 'p2p' = 'local';
    let modality: Modality = 'text';
    
    if (routingPolicy === 'auto') {
      const routingDecision = await autoSelectModel(input, systemSpecs, registry);
      selectedMode = routingDecision.mode;
      modality = routingDecision.modality;
      
      const routeMsgId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, {
        id: routeMsgId,
        sender: 'agent',
        text: `[SYSTEM] Analyzed intent for ${modality}. Requires ~${routingDecision.requiredRamGB.toFixed(1)}GB RAM. Device has ${systemSpecs ? parseFloat(systemSpecs.freeMemoryGB).toFixed(1) : '?'}GB free. Auto-routing to: ${selectedMode.toUpperCase()} inference.`,
        thought: `Hardware Check Complete. ${selectedMode === 'p2p' ? 'Insufficient local resources for advanced model. Falling back to P2P marketplace.' : 'Local resources sufficient. Running directly on hardware.'}`
      }]);
    } else {
      selectedMode = routingPolicy;
      // Basic modality parse still useful even if mode is forced
      modality = input.toLowerCase().includes('image') ? 'image' : 'text';
    }

    if (selectedMode === 'p2p') {
      // PHASE 5: Pre-Paid Auto Swap AI Compute
      const paymentMsgId = (Date.now() + 2).toString();
      const paymentToolCall: Message = {
        id: paymentMsgId,
        sender: 'agent',
        thought: "User selected P2P Shared Network. Initiating auto-swap to pay 1 USDT for decentralized AI compute.",
        text: "",
        tools: [{
          toolName: "prepare_bch_swap",
          status: "paused",
          args: { tokenIn: "BCH", tokenOut: "USDT", amountIn: 1, isComputePayment: true },
          message: "Awaiting WDK Wallet Signature to pay for compute."
        }]
      };
      
      setMessages(prev => [...prev, paymentToolCall]);

      // Execute WDK signing flow
      await processSwapTool(paymentToolCall.tools![0].args, paymentMsgId);

      // Compute is paid! Now actually execute the prompt
      const aiResponse = await qvacChat(newUserMsg.text, 'p2p', modality);
      
      const newAgentMsgId = (Date.now() + 3).toString();
      const newAgentMsg: Message = {
        id: newAgentMsgId,
        sender: 'agent',
        thought: aiResponse.thought,
        text: aiResponse.text,
        tools: aiResponse.toolCall ? [{
          toolName: aiResponse.toolCall.toolName,
          status: 'paused',
          args: aiResponse.toolCall.args,
          message: 'Signature requested from WDK Wallet.'
        }] : undefined
      };

      setMessages(prev => [...prev, newAgentMsg]);

      if (aiResponse.toolCall) {
        await processSwapTool(aiResponse.toolCall.args, newAgentMsgId);
      }
      
      return;
    }

    // Default Local Hardware execution (No compute fee)
    const aiResponse = await qvacChat(newUserMsg.text, 'local', modality);
    
    const newAgentMsgId = (Date.now() + 2).toString();
    const newAgentMsg: Message = {
      id: newAgentMsgId,
      sender: 'agent',
      thought: aiResponse.thought,
      text: aiResponse.text,
      tools: aiResponse.toolCall ? [{
        toolName: aiResponse.toolCall.toolName,
        status: 'paused',
        args: aiResponse.toolCall.args,
        message: 'Signature requested from WDK Wallet.'
      }] : undefined
    };

    setMessages(prev => [...prev, newAgentMsg]);

    // If there is a tool call, we execute the WDK wallet signature resolution
    if (aiResponse.toolCall) {
      await processSwapTool(aiResponse.toolCall.args, newAgentMsgId);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-950 text-white">
      <div className="flex-1 overflow-y-auto p-8 space-y-6">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-2xl rounded-2xl p-4 ${msg.sender === 'user' ? 'bg-orange-600 text-white' : 'bg-gray-800 border border-gray-700'}`}>
              
              {/* Claude Code Style Thought Renderer */}
              {msg.thought && (
                <details className="mb-4 text-sm bg-gray-900 border border-gray-700 rounded-lg overflow-hidden group">
                  <summary className="p-3 cursor-pointer text-gray-400 font-mono font-bold hover:text-gray-300 transition-colors list-none flex items-center">
                    <span className="mr-2">🧠</span>
                    Agent Reasoning Process
                  </summary>
                  <div className="p-4 pt-0 text-gray-400 font-mono whitespace-pre-wrap border-t border-gray-800">
                    {msg.thought}
                  </div>
                </details>
              )}

              <p className="mb-2 whitespace-pre-wrap">{msg.text}</p>
              
              {/* Claude Code Style Tool Renderer */}
              {msg.tools?.map((tool, idx) => (
                <div key={idx} className="mt-4 bg-gray-900 rounded-lg p-4 border border-gray-700 font-mono text-sm">
                  <div className="flex items-center gap-2 mb-2 font-bold text-gray-300">
                    <span>🛠️ Running tool `{tool.toolName}`</span>
                  </div>
                  <pre className="text-gray-400 bg-black p-3 rounded mb-3 overflow-x-auto">
                    {JSON.stringify(tool.args, null, 2)}
                  </pre>
                  
                  {tool.status === 'paused' && (
                    <div className="text-yellow-500 flex items-center gap-2">
                      <span>🟡 Tool paused: User Action Required</span>
                      <span className="text-gray-400 block text-xs mt-1">- {tool.message}</span>
                    </div>
                  )}
                  {tool.status === 'completed' && (
                    <div className="text-emerald-500 flex items-center gap-2">
                      <span>🟢 Tool completed</span>
                      <span className="text-gray-400 block text-xs mt-1">- Output: {tool.result}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      
      <div className="p-4 border-t border-gray-800 bg-gray-900">
        <div className="max-w-4xl mx-auto flex gap-4">
          <select 
            value={routingPolicy}
            onChange={(e) => setRoutingPolicy(e.target.value as 'auto' | 'local' | 'p2p')}
            className="bg-gray-800 text-white px-4 py-4 rounded-xl border border-gray-700 focus:outline-none focus:border-orange-500 cursor-pointer"
          >
            <option value="auto">Auto (Hardware Aware)</option>
            <option value="local">Force Local Hardware</option>
            <option value="p2p">Force P2P Premium</option>
          </select>
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
            placeholder="E.g. Swap 50 USDT to BCH..."
            className="flex-1 bg-gray-800 text-white px-6 py-4 rounded-xl border border-gray-700 focus:outline-none focus:border-orange-500 transition-colors"
          />
          <button 
            onClick={handleSend}
            className="bg-orange-500 hover:bg-orange-600 px-8 py-4 rounded-xl font-bold transition-colors"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
};
