import React, { useState } from 'react';
import { qvacChat } from '../lib/qvac-client';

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
  tools?: ToolExecution[];
}

export const ChatFeed: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', sender: 'agent', text: 'Hello! I am your local Intent Agent. What would you like to do today?' }
  ]);
  const [input, setInput] = useState('');

  const [modelType, setModelType] = useState<'local' | 'qvac'>('local');

  const handleSend = async () => {
    if (!input.trim()) return;
    
    const newUserMsg: Message = { id: Date.now().toString(), sender: 'user', text: input };
    setMessages(prev => [...prev, newUserMsg]);
    setInput('');

    // Call the QVAC Engine via IPC
    const aiResponse = await qvacChat(newUserMsg.text, modelType);
    
    const newAgentMsg: Message = {
      id: (Date.now() + 1).toString(),
      sender: 'agent',
      text: aiResponse.text,
      tools: aiResponse.toolCall ? [{
        toolName: aiResponse.toolCall.toolName,
        status: 'paused',
        args: aiResponse.toolCall.args,
        message: 'Signature requested from WDK Wallet.'
      }] : undefined
    };

    setMessages(prev => [...prev, newAgentMsg]);

    // If there is a tool call, we simulate the WDK wallet signature resolution
    if (aiResponse.toolCall) {
      setTimeout(() => {
        setMessages(prev => {
          const updated = [...prev];
          const lastMsg = updated[updated.length - 1];
          if (lastMsg.tools) {
            lastMsg.tools[0].status = 'completed';
            lastMsg.tools[0].result = 'Transaction signed and broadcasted via Intent Network. TxID: 0xabc123...';
          }
          return updated;
        });
      }, 3000);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-950 text-white">
      <div className="flex-1 overflow-y-auto p-8 space-y-6">
        {messages.map(msg => (
          <div key={msg.id} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-2xl rounded-2xl p-4 ${msg.sender === 'user' ? 'bg-orange-600 text-white' : 'bg-gray-800 border border-gray-700'}`}>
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
            value={modelType}
            onChange={(e) => setModelType(e.target.value as 'local' | 'qvac')}
            className="bg-gray-800 text-white px-4 py-4 rounded-xl border border-gray-700 focus:outline-none focus:border-orange-500 cursor-pointer"
          >
            <option value="local">Local Hardware Model</option>
            <option value="qvac">QVAC Shared Network (USDT)</option>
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
