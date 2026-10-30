import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { streamChatCompletion } from '../utils/api';
import {
  Send,
  Square,
  Trash2,
  Copy,
  Check,
  Code2,
  Bot,
  User,
  Sparkles,
  RefreshCw,
  Loader2
} from 'lucide-react';

function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);
  const { activeFile, updateFileContent, activeFilePath } = useApp();

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleInsert = () => {
    if (activeFile && activeFilePath) {
      updateFileContent(activeFilePath, activeFile.content + '\n\n' + code);
    }
  };

  return (
    <div className="my-2 rounded-lg bg-[#0d0e14] border border-ide-border overflow-hidden">
      <div className="flex items-center justify-between px-3 py-1 bg-ide-panel border-b border-ide-border text-[11px] text-gray-400">
        <span className="font-mono text-purple-400">{language || 'code'}</span>
        <div className="flex items-center gap-2">
          {activeFile && (
            <button
              type="button"
              onClick={handleInsert}
              className="hover:text-white flex items-center gap-1 transition-colors"
              title="Append code to active editor file"
            >
              <Code2 className="w-3 h-3" />
              <span>Apply to Editor</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="hover:text-white flex items-center gap-1 transition-colors"
          >
            {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
      <pre className="p-3 text-xs font-mono text-gray-200 overflow-x-auto whitespace-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function FormattedContent({ text }) {
  // Simple markdown renderer splitting code blocks
  const parts = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-xs leading-relaxed break-words">
      {parts.map((part, i) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const firstLineEnd = part.indexOf('\n');
          const lang = part.slice(3, firstLineEnd).trim();
          const code = part.slice(firstLineEnd + 1, -3);
          return <CodeBlock key={i} code={code} language={lang} />;
        }
        return (
          <p key={i} className="whitespace-pre-wrap">
            {part}
          </p>
        );
      })}
    </div>
  );
}

export default function Chat() {
  const {
    messages,
    setMessages,
    isGeneratingChat,
    setIsGeneratingChat,
    settings,
    updateSettings,
    getEffectiveApiKey,
    providers,
    requestyApprovedModels,
    isLoadingRequestyModels,
    syncRequestyModels
  } = useApp();

  const [input, setInput] = useState('');
  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isGeneratingChat) return;

    const userText = input.trim();
    setInput('');

    const newMessages = [
      ...messages,
      { role: 'user', content: userText, timestamp: new Date().toLocaleTimeString() }
    ];
    setMessages(newMessages);

    const apiKey = getEffectiveApiKey('chat');
    if (!apiKey) {
      alert('Please set your API Key in Settings (top right gear icon).');
      return;
    }

    setIsGeneratingChat(true);
    abortControllerRef.current = new AbortController();

    // Placeholder assistant message
    const assistantIndex = newMessages.length;
    setMessages(prev => [
      ...prev,
      { role: 'assistant', content: '', timestamp: new Date().toLocaleTimeString() }
    ]);

    try {
      await streamChatCompletion({
        messages: newMessages.map(m => ({ role: m.role, content: m.content })),
        endpoint: settings.endpoint,
        apiKey,
        model: settings.model,
        sysPrompt: settings.sysPrompt,
        corsMode: settings.corsMode,
        signal: abortControllerRef.current.signal,
        onDelta: (accumulated) => {
          setMessages(prev => {
            const next = [...prev];
            if (next[assistantIndex]) {
              next[assistantIndex] = {
                ...next[assistantIndex],
                content: accumulated
              };
            }
            return next;
          });
        }
      });
    } catch (err) {
      if (err.name !== 'AbortError') {
        setMessages(prev => {
          const next = [...prev];
          if (next[assistantIndex]) {
            next[assistantIndex] = {
              ...next[assistantIndex],
              content: `Error: ${err.message}`
            };
          }
          return next;
        });
      }
    } finally {
      setIsGeneratingChat(false);
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsGeneratingChat(false);
    }
  };

  const handleClear = () => {
    if (confirm('Clear chat history?')) {
      setMessages([]);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-ide-panel border-l border-ide-border overflow-hidden select-none">
      {/* Top Bar: Model Selector & Actions */}
      <div className="h-9 bg-ide-panel border-b border-ide-border px-3 flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <Bot className="w-3.5 h-3.5 text-purple-400" />
          <span className="text-xs font-medium text-gray-300">AI Pair Programmer</span>
        </div>

        <div className="flex items-center gap-2">
          {/* Model picker */}
          {settings.endpoint?.includes('requesty.ai') ? (
            isLoadingRequestyModels && requestyApprovedModels.length === 0 ? (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20 text-[11px] font-mono">
                <Loader2 className="w-3 h-3 animate-spin text-purple-400" />
                <span>Loading approved models...</span>
              </div>
            ) : requestyApprovedModels.length > 0 ? (
              <div className="flex items-center gap-1">
                <select
                  value={settings.model}
                  onChange={(e) => updateSettings({ ...settings, model: e.target.value })}
                  className="bg-ide-subpanel border border-ide-border text-gray-200 text-xs rounded px-2 py-0.5 focus:outline-none focus:border-ide-accent font-mono max-w-[210px] truncate"
                  title={`Requesty approved model: ${settings.model}`}
                >
                  {requestyApprovedModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => syncRequestyModels()}
                  className="p-1 rounded text-gray-400 hover:text-purple-300 hover:bg-ide-card transition-colors"
                  title="Resync approved Requesty models"
                >
                  <RefreshCw className={`w-3 h-3 ${isLoadingRequestyModels ? 'animate-spin text-purple-400' : ''}`} />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => syncRequestyModels()}
                className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 text-[11px] hover:bg-purple-500/25 flex items-center gap-1 transition-colors"
                title="Click to fetch approved models from your Requesty account"
              >
                <RefreshCw className="w-2.5 h-2.5 text-purple-400" />
                <span>Load approved models</span>
              </button>
            )
          ) : (
            <select
              value={settings.model}
              onChange={(e) => updateSettings({ ...settings, model: e.target.value })}
              className="bg-ide-subpanel border border-ide-border text-gray-300 text-xs rounded px-2 py-0.5 focus:outline-none focus:border-ide-accent"
            >
              <option value="openai/gpt-4o-mini">GPT-4o Mini (Fast)</option>
              <option value="openai/gpt-4o">GPT-4o (Smart)</option>
              <option value="anthropic/claude-3.5-sonnet">Claude 3.5 Sonnet</option>
              <option value="deepseek/deepseek-chat">DeepSeek Chat</option>
              <option value="google/gemini-2.0-flash">Gemini 2.0 Flash</option>
            </select>
          )}

          <button
            type="button"
            onClick={handleClear}
            className="p-1 rounded text-gray-500 hover:text-gray-300 hover:bg-ide-card transition-colors"
            title="Clear Chat"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Message History */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={idx}
              className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 text-xs shadow-sm ${
                  isUser
                    ? 'bg-purple-600 text-white'
                    : 'bg-ide-card border border-ide-border text-pink-400'
                }`}
              >
                {isUser ? <User className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`max-w-[85%] rounded-xl px-3 py-2 text-xs shadow-sm ${
                  isUser
                    ? 'bg-purple-700/80 text-white'
                    : 'bg-ide-subpanel border border-ide-border text-gray-200'
                }`}
              >
                <FormattedContent text={msg.content} />
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Dock */}
      <div className="p-2.5 border-t border-ide-border bg-ide-subpanel">
        <div className="relative rounded-lg bg-ide-card border border-ide-border focus-within:border-ide-accent transition-colors">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Ask coding question, request refactoring or bug fix... (Enter to send, Shift+Enter for newline)"
            rows={2}
            className="w-full bg-transparent p-2 text-xs text-white placeholder-gray-500 resize-none focus:outline-none"
          />

          <div className="flex items-center justify-between px-2 pb-1.5">
            <span className="text-[10px] text-gray-500 font-mono">
              Markdown & Codeblocks supported
            </span>

            {isGeneratingChat ? (
              <button
                type="button"
                onClick={handleStop}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-red-600/80 hover:bg-red-600 text-white text-xs font-medium transition-colors"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={!input.trim()}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  input.trim()
                    ? 'bg-ide-accent hover:bg-ide-accentHover text-white shadow-sm'
                    : 'bg-ide-border text-gray-500 cursor-not-allowed'
                }`}
              >
                <Send className="w-3 h-3" />
                <span>Send</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
