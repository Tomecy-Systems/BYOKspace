import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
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
  Loader2,
  Download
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
    activeProvider,
    activeChatModels,
    isLoadingModels,
    syncProviderModels,
    clearChatMessages
  } = useApp();

  const {
    slashCommands,
    executeSlashCommand,
    getInjectedPromptContext
  } = usePlugins();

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

    // Check for registered Plugin Slash Commands
    if (userText.startsWith('/')) {
      const match = userText.match(/^\/([a-zA-Z0-9_-]+)(?:\s+([\s\S]*))?$/);
      if (match) {
        const cmdName = match[1].toLowerCase();
        const cmdArgs = (match[2] || '').trim();

        if (slashCommands[cmdName]) {
          const newMessages = [
            ...messages,
            { role: 'user', content: userText, timestamp: new Date().toLocaleTimeString() }
          ];
          setMessages(newMessages);

          try {
            const result = await executeSlashCommand(cmdName, cmdArgs);
            setMessages(prev => [
              ...prev,
              {
                role: 'assistant',
                content: result || `Befehl /${cmdName} erfolgreich ausgeführt.`,
                timestamp: new Date().toLocaleTimeString()
              }
            ]);
          } catch (cmdErr) {
            setMessages(prev => [
              ...prev,
              {
                role: 'assistant',
                content: `Fehler bei der Ausführung von /${cmdName}: ${cmdErr.message}`,
                timestamp: new Date().toLocaleTimeString()
              }
            ]);
          }
          return;
        }
      }
    }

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
      // Dynamic Prompt context injected by active plugins
      const injectedContext = await getInjectedPromptContext();
      const effectiveSysPrompt = injectedContext
        ? `${settings.sysPrompt}\n\n[Erweiterter Plugin-Kontext]:\n${injectedContext}`
        : settings.sysPrompt;

      await streamChatCompletion({
        messages: newMessages.map(m => ({ role: m.role, content: m.content })),
        endpoint: settings.endpoint,
        apiKey,
        model: settings.model,
        sysPrompt: effectiveSysPrompt,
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
    if (confirm('Chatverlauf wirklich löschen?')) {
      const initial = [
        {
          role: 'assistant',
          content: 'Chatverlauf wurde geleert. Wie kann ich dir helfen?',
          timestamp: new Date().toLocaleTimeString()
        }
      ];
      setMessages(initial);
      clearChatMessages();
    }
  };

  const handleExportChat = () => {
    if (!messages || messages.length === 0) return;
    const content = messages
      .map(m => `### ${m.role === 'user' ? '👤 Benutzer' : '🤖 Assistant'} (${m.timestamp || ''})\n\n${m.content}\n`)
      .join('\n---\n\n');
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `vibe-chat-${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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
          {/* Universal Model Picker: Shows strictly available/approved models for active provider */}
          {isLoadingModels && activeChatModels.length === 0 ? (
            <div className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-purple-500/10 text-purple-300 border border-purple-500/20 text-[11px] font-mono">
              <Loader2 className="w-3 h-3 animate-spin text-purple-400" />
              <span>Modelle laden...</span>
            </div>
          ) : activeChatModels.length > 0 ? (
            <div className="flex items-center gap-1">
              <select
                value={settings.model}
                onChange={(e) => updateSettings({ ...settings, model: e.target.value })}
                className="bg-ide-subpanel border border-ide-border text-gray-200 text-xs rounded px-2 py-0.5 focus:outline-none focus:border-ide-accent font-mono max-w-[210px] truncate"
                title={`Aktives Modell (${activeProvider}): ${settings.model}`}
              >
                {activeChatModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label || m.id}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => syncProviderModels(activeProvider)}
                className="p-1 rounded text-gray-400 hover:text-purple-300 hover:bg-ide-card transition-colors"
                title={`Freigeschaltete ${activeProvider.toUpperCase()}-Modelle neu synchronisieren`}
              >
                <RefreshCw className={`w-3 h-3 ${isLoadingModels ? 'animate-spin text-purple-400' : ''}`} />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => syncProviderModels(activeProvider)}
              className="px-2 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 text-[11px] hover:bg-purple-500/25 flex items-center gap-1 transition-colors"
              title={`Click to fetch approved models for ${activeProvider.toUpperCase()}`}
            >
              <RefreshCw className="w-2.5 h-2.5 text-purple-400" />
              <span>Load approved models</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleExportChat}
            className="p-1 rounded text-gray-500 hover:text-purple-300 hover:bg-ide-card transition-colors"
            title="Chatverlauf als Markdown (.md) herunterladen"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="p-1 rounded text-gray-500 hover:text-red-400 hover:bg-ide-card transition-colors"
            title="Chatverlauf leeren"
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
        {/* Dynamic Plugin Slash Commands Suggestions */}
        {input.startsWith('/') && Object.keys(slashCommands).length > 0 && (
          <div className="mb-2 p-1.5 bg-ide-card border border-purple-500/30 rounded-lg flex flex-wrap gap-1.5 items-center animate-in fade-in">
            <span className="text-[10px] text-purple-400 font-mono flex items-center gap-1 pl-1">
              <Sparkles className="w-3 h-3" /> Plugin Commands:
            </span>
            {Object.values(slashCommands)
              .filter(cmd => `/${cmd.name}`.startsWith(input.trim().split(' ')[0].toLowerCase()))
              .map(cmd => (
                <button
                  key={cmd.name}
                  type="button"
                  onClick={() => {
                    setInput(`/${cmd.name} `);
                  }}
                  className="px-2 py-0.5 rounded bg-purple-600/20 hover:bg-purple-600/40 text-purple-200 border border-purple-500/30 text-xs font-mono transition-colors flex items-center gap-1.5"
                  title={cmd.description}
                >
                  <span className="font-semibold">/{cmd.name}</span>
                  {cmd.description && (
                    <span className="text-[10px] text-gray-400 font-sans hidden sm:inline">
                      - {cmd.description}
                    </span>
                  )}
                </button>
              ))}
          </div>
        )}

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
