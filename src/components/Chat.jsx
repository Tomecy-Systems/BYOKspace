import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
import { streamChatCompletion } from '../utils/api';
import { parseMessageFiles, buildAgenticSystemPrompt } from '../utils/fileParser';
import { readAllProjectFiles } from '../utils/fileSystem';
import ModelSelect from './ModelSelect';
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
  Download,
  Plus,
  MessageSquare,
  Save,
  FolderOpen,
  FileCode,
  FolderPlus,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Zap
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
    <div className="my-2 rounded-lg bg-[#0d0e14] border border-ide-border overflow-hidden select-text">
      <div className="flex items-center justify-between px-3 py-1 bg-ide-panel border-b border-ide-border text-[11px] text-gray-400 select-none">
        <span className="font-mono text-purple-400">{language || 'code'}</span>
        <div className="flex items-center gap-2">
          {activeFile && (
            <button
              type="button"
              onClick={handleInsert}
              className="hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
              title="Append code to active editor file"
            >
              <Code2 className="w-3 h-3" />
              <span>Apply to Editor</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
            title="Code kopieren"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
      </div>
      <pre className="p-3 text-xs font-mono text-gray-200 overflow-x-auto whitespace-pre select-text">
        <code className="select-text">{code}</code>
      </pre>
    </div>
  );
}

function FormattedContent({ text }) {
  if (!text) return null;
  // Simple markdown renderer splitting code blocks
  const parts = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-xs leading-relaxed break-words select-text">
      {parts.map((part, i) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const firstLineEnd = part.indexOf('\n');
          const lang = part.slice(3, firstLineEnd).trim();
          const code = part.slice(firstLineEnd + 1, -3);
          return <CodeBlock key={i} code={code} language={lang} />;
        }
        return (
          <p key={i} className="whitespace-pre-wrap select-text">
            {part}
          </p>
        );
      })}
    </div>
  );
}

function AgentFileCard({
  file,
  onSave,
  onOpen,
  saveStatus,
  errorMsg,
  rootHandle,
  onOpenFolder
}) {
  const [copied, setCopied] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(file.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const lineCount = (file.content.match(/\n/g) || []).length + 1;

  return (
    <div className="my-2.5 rounded-xl bg-[#0b0c11] border border-purple-500/30 overflow-hidden shadow-lg transition-all hover:border-purple-500/50 select-text">
      {/* Card Header */}
      <div className="flex items-center justify-between px-3 py-2 bg-gradient-to-r from-ide-subpanel to-ide-panel border-b border-ide-border flex-wrap gap-2 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode className="w-4 h-4 text-purple-400 flex-shrink-0" />
          <span className="font-mono text-xs font-semibold text-gray-200 truncate" title={file.path}>
            {file.path}
          </span>
          <span className="text-[10px] text-gray-500 font-mono hidden sm:inline">
            ({lineCount} {lineCount === 1 ? 'Zeile' : 'Zeilen'})
          </span>

          {/* Status Badge */}
          {saveStatus === 'saving' && (
            <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 font-sans">
              <Loader2 className="w-2.5 h-2.5 animate-spin" />
              <span>Speichere...</span>
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 font-sans font-medium">
              <Check className="w-3 h-3 text-emerald-400" />
              <span>Auf Festplatte gespeichert</span>
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="text-[10px] bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 font-sans" title={errorMsg}>
              <AlertCircle className="w-2.5 h-2.5 text-red-400" />
              <span className="truncate max-w-[120px]">{errorMsg || 'Fehler'}</span>
            </span>
          )}
          {!saveStatus && !file.isClosed && (
            <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse font-sans">
              <Loader2 className="w-2.5 h-2.5 animate-spin" />
              <span>Wird generiert...</span>
            </span>
          )}
          {!saveStatus && file.isClosed && (
            <span className="text-[10px] bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-sans">
              Bereit zum Speichern
            </span>
          )}
        </div>

        {/* Card Actions */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {!rootHandle ? (
            <button
              type="button"
              onClick={onOpenFolder}
              className="px-2 py-1 rounded bg-amber-600/30 hover:bg-amber-600/50 text-amber-300 border border-amber-500/40 text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
              title="Projektordner auswählen, um die Datei direkt zu speichern"
            >
              <FolderOpen className="w-3 h-3" />
              <span>Ordner öffnen</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSave}
              disabled={saveStatus === 'saving'}
              className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-all cursor-pointer ${
                saveStatus === 'saved'
                  ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-900/40'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
              }`}
              title="Datei auf deine lokale Festplatte schreiben"
            >
              <Save className="w-3 h-3" />
              <span>{saveStatus === 'saved' ? 'Erneut speichern' : 'Speichern'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpen}
            className="px-2 py-1 rounded bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white border border-ide-border text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
            title="Datei im CodeMirror Editor anzeigen"
          >
            <ExternalLink className="w-3 h-3 text-purple-400" />
            <span className="hidden sm:inline">Editor</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="px-2 py-1 rounded bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white border border-ide-border text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
            title="Code kopieren"
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span className="hidden sm:inline">{copied ? 'Kopiert' : 'Kopieren'}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors cursor-pointer"
            title={isCollapsed ? 'Code ausklappen' : 'Code einklappen'}
          >
            {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Code Block Content */}
      {!isCollapsed && (
        <pre className="p-3 text-xs font-mono text-gray-200 overflow-x-auto whitespace-pre max-h-[380px] overflow-y-auto leading-relaxed select-text bg-[#08090d]">
          <code className="select-text">{file.content}</code>
        </pre>
      )}
    </div>
  );
}

function AssistantMessageBody({
  message,
  msgId,
  rootHandle,
  onOpenFolder,
  onSaveSingleFile,
  onSaveAllFiles,
  onOpenFile,
  fileSaveStatuses,
  fileErrors,
  activeFilePath,
  fileTree
}) {
  const { segments, files } = parseMessageFiles(message.content || '', { activeFilePath, fileTree });

  if (files.length === 0) {
    return <FormattedContent text={message.content} />;
  }

  const allSaved = files.every(f => fileSaveStatuses[`${msgId}_${f.path}`] === 'saved');
  const anySaving = files.some(f => fileSaveStatuses[`${msgId}_${f.path}`] === 'saving');

  return (
    <div className="space-y-3">
      {/* Batch Files Summary Banner */}
      <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/30 flex items-center justify-between gap-2 flex-wrap shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300">
            <FolderPlus className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-xs font-semibold text-white block">
              {files.length} {files.length === 1 ? 'Projektdatei' : 'Projektdateien'} generiert
            </span>
            <span className="text-[10px] text-gray-400">
              {allSaved ? '✓ Alle Dateien auf deiner Festplatte gespeichert' : 'Bereit zur Übernahme in deinen lokalen Projektordner'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!rootHandle ? (
            <button
              type="button"
              onClick={onOpenFolder}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium shadow transition-all cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Projektordner öffnen</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSaveAllFiles(files, msgId)}
              disabled={anySaving}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold shadow-md transition-all cursor-pointer ${
                allSaved
                  ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-900/60'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white'
              }`}
            >
              {anySaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Speichere alle...</span>
                </>
              ) : allSaved ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Alle gespeichert</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Alle {files.length} auf Festplatte speichern</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Segments: Text & File Cards */}
      {segments.map((seg, idx) => {
        if (seg.type === 'text') {
          return <FormattedContent key={idx} text={seg.content} />;
        }
        if (seg.type === 'file') {
          const fileKey = `${msgId}_${seg.path}`;
          return (
            <AgentFileCard
              key={idx}
              file={seg}
              rootHandle={rootHandle}
              saveStatus={fileSaveStatuses[fileKey]}
              errorMsg={fileErrors[fileKey]}
              onOpenFolder={onOpenFolder}
              onSave={() => onSaveSingleFile(seg.path, seg.content, fileKey)}
              onOpen={() => onOpenFile(seg.path)}
            />
          );
        }
        return null;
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
    chatSessions,
    activeChatId,
    activeChat,
    createNewChat,
    switchChat,
    deleteChat,
    clearCurrentChat,
    settings,
    updateSettings,
    getEffectiveApiKey,
    providers,
    activeProvider,
    activeChatModels,
    isLoadingModels,
    syncProviderModels,
    clearChatMessages,
    codingMode,
    updateCodingMode,
    primaryModel,
    updatePrimaryModel,
    primaryRole,
    updatePrimaryRole,
    secondaryModel,
    updateSecondaryModel,
    secondaryRole,
    updateSecondaryRole,
    CODING_ROLES,
    rootHandle,
    pendingStoredHandle,
    restorePendingDirectoryHandle,
    projectName,
    permissions,
    fileTree,
    activeFilePath,
    activeFile,
    openFiles,
    handleOpenFolder,
    saveFileToProject,
    saveMultipleFilesToProject,
    openFileByPath
  } = useApp();

  const {
    slashCommands,
    executeSlashCommand,
    getInjectedPromptContext
  } = usePlugins();

  const [input, setInput] = useState('');
  const [copiedMessageIdx, setCopiedMessageIdx] = useState(null);
  const [fileSaveStatuses, setFileSaveStatuses] = useState({});
  const [fileErrors, setFileErrors] = useState({});
  const [autoWrite, setAutoWrite] = useState(() => {
    try {
      const saved = localStorage.getItem('vibe_chat_autowrite');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);

  const handleCopyMessage = (text, idx) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedMessageIdx(idx);
    setTimeout(() => {
      setCopiedMessageIdx(null);
    }, 2000);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSaveSingleFile = async (filePath, content, key) => {
    setFileSaveStatuses(prev => ({ ...prev, [key]: 'saving' }));
    try {
      await saveFileToProject(filePath, content, false);
      setFileSaveStatuses(prev => ({ ...prev, [key]: 'saved' }));
    } catch (err) {
      setFileSaveStatuses(prev => ({ ...prev, [key]: 'error' }));
      setFileErrors(prev => ({ ...prev, [key]: err.message }));
    }
  };

  const handleSaveAllFiles = async (filesList, msgId) => {
    for (const f of filesList) {
      const key = `${msgId}_${f.path}`;
      setFileSaveStatuses(prev => ({ ...prev, [key]: 'saving' }));
    }
    try {
      await saveMultipleFilesToProject(filesList);
      setFileSaveStatuses(prev => {
        const next = { ...prev };
        for (const f of filesList) {
          next[`${msgId}_${f.path}`] = 'saved';
        }
        return next;
      });
    } catch (err) {
      alert(`Fehler beim Speichern: ${err.message}`);
      setFileSaveStatuses(prev => {
        const next = { ...prev };
        for (const f of filesList) {
          if (next[`${msgId}_${f.path}`] === 'saving') {
            next[`${msgId}_${f.path}`] = 'error';
          }
        }
        return next;
      });
    }
  };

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

    let effectiveHandle = rootHandle;
    if (!effectiveHandle && pendingStoredHandle) {
      try {
        effectiveHandle = await restorePendingDirectoryHandle();
      } catch (rErr) {
        console.debug('Failed to restore pending handle:', rErr);
      }
    }
    if (!effectiveHandle && autoWrite) {
      // Prompt user to pick their workspace folder once so the AI can write directly
      try {
        effectiveHandle = await handleOpenFolder();
      } catch (fErr) {
        console.debug('Folder selection skipped:', fErr);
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

    const isSingleMode = codingMode !== 'dual';
    const role1 = isSingleMode
      ? {
          id: 'general',
          name: '',
          badge: '',
          color: 'text-purple-300 border-purple-500/30 bg-purple-500/10',
          promptPrefix: 'Du bist ein erfahrener KI-Entwickler und autonomer Programmier-Assistent.'
        }
      : (CODING_ROLES?.find(r => r.id === primaryRole) || {
          id: 'planner',
          name: 'Architekt & Planer',
          badge: 'Architekt',
          color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
          promptPrefix: 'Du bist der Software-Architekt und Planer.'
        });

    const role2 = CODING_ROLES?.find(r => r.id === secondaryRole) || {
      id: 'coder',
      name: 'Lead Developer / Coder',
      badge: 'Entwickler',
      color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
      promptPrefix: 'Du bist der Lead Developer.'
    };

    const m1 = primaryModel || settings.model || 'gpt-5-2';
    const m2 = secondaryModel || 'deepseek-r1';

    // Unique ID for Model 1 assistant placeholder
    const msgId1 = `ast_${Date.now()}_1`;
    setMessages(prev => [
      ...prev,
      {
        id: msgId1,
        role: 'assistant',
        model: m1,
        roleTitle: role1.name,
        roleBadge: role1.badge,
        roleColor: role1.color,
        content: '',
        timestamp: new Date().toLocaleTimeString()
      }
    ]);

    let model1Output = '';
    let model2Output = '';
    let msgId2 = null;

    try {
      // Dynamic Prompt context injected by active plugins
      const injectedContext = await getInjectedPromptContext();

      // Read ALL project files from disk for full directory read access
      let projectFilesContext = '';
      if (effectiveHandle && fileTree && fileTree.length > 0) {
        try {
          projectFilesContext = await readAllProjectFiles(effectiveHandle, fileTree);
        } catch (rfErr) {
          console.warn('[DirectRead] Could not read project files:', rfErr);
        }
      }

      // Build Agentic System Prompt with full workspace file awareness
      const effectiveSysPrompt1 = buildAgenticSystemPrompt({
        rolePrefix: role1.promptPrefix,
        userSysPrompt: settings.sysPrompt,
        projectName,
        rootHandle: effectiveHandle,
        permissions,
        fileTree,
        activeFilePath,
        activeFile,
        openFiles,
        injectedContext,
        projectFilesContext
      });

      // Phase 1: Run Model 1
      const chatHistory1 = newMessages
        .filter(m => m && m.content && typeof m.content === 'string' && m.content.trim())
        .filter(m => !m.content.trim().startsWith('[Fehler:'))
        .map(m => {
          let cleanContent = m.content;
          if (m.role === 'assistant') {
            // Strip hallucinated system limitations so the model doesn't repeat them
            cleanContent = cleanContent
              .replace(/Wichtig:\s*Ich kann (?:hier )?nicht direkt in deinen lokalen[^\n.]*[.\n]?/gi, '')
              .replace(/Eine wichtige Einschränkung:[^\n.]*nicht selbst bestätigen[^\n.]*[.\n]?/gi, '')
              .replace(/Ich kann den lokalen (?:Mosaicoder-)?Speichervorgang[^\n.]*[.\n]?/gi, '')
              .trim();
          }
          return { role: m.role, content: cleanContent || m.content };
        })
        .slice(-10);

      const writtenFilesMap = new Set();
      const saveParsedFilesStream = async (textChunk, parentMsgId, isFinal = false) => {
        if (!autoWrite || !effectiveHandle || permissions !== 'rw') return;
        const parsed = parseMessageFiles(textChunk, { activeFilePath, fileTree });
        for (const file of parsed.files) {
          if ((file.isClosed || isFinal) && !writtenFilesMap.has(file.path)) {
            writtenFilesMap.add(file.path);
            const statusKey = `${parentMsgId}_${file.path}`;
            setFileSaveStatuses(prev => ({ ...prev, [statusKey]: 'saving' }));
            try {
              await saveFileToProject(file.path, file.content, true, effectiveHandle);
              setFileSaveStatuses(prev => ({ ...prev, [statusKey]: 'saved' }));
            } catch (wErr) {
              console.warn('[DirectWrite] Error saving file to disk:', file.path, wErr);
              setFileSaveStatuses(prev => ({ ...prev, [statusKey]: 'error' }));
              setFileErrors(prev => ({ ...prev, [statusKey]: wErr.message }));
            }
          }
        }
      };

      await streamChatCompletion({
        messages: chatHistory1,
        endpoint: settings.endpoint,
        apiKey,
        model: m1,
        sysPrompt: effectiveSysPrompt1,
        corsMode: settings.corsMode,
        signal: abortControllerRef.current.signal,
        onDelta: (accumulated) => {
          model1Output = accumulated;
          setMessages(prev =>
            prev.map(m => (m.id === msgId1 ? { ...m, content: accumulated } : m))
          );
          // Directly save closed file blocks as they finish streaming
          saveParsedFilesStream(accumulated, msgId1, false);
        }
      });
      // Save any final file blocks when stream concludes
      if (model1Output) {
        await saveParsedFilesStream(model1Output, msgId1, true);
      }

      // Phase 2: If Dual-Model mode is active, run Model 2 (Partner)
      if (codingMode === 'dual' && !abortControllerRef.current.signal.aborted && model1Output.trim()) {
        try {
          msgId2 = `ast_${Date.now()}_2`;
          setMessages(prev => [
            ...prev,
            {
              id: msgId2,
              role: 'assistant',
              model: m2,
              roleTitle: role2.name,
              roleBadge: role2.badge,
              roleColor: role2.color,
              content: '',
              timestamp: new Date().toLocaleTimeString()
            }
          ]);

          const partnerPromptMessages = [
            ...chatHistory1.slice(-6),
            { role: 'assistant', content: model1Output },
            {
              role: 'user',
              content: `[Anweisung an Partner-Modell (${m2} - ${role2.name})]: Analysiere, überprüfe oder setze die Ausarbeitung von Modell 1 (${m1} - ${role1.name}) gemäß deiner Rolle (${role2.name}) fort.`
            }
          ];

          const effectiveSysPrompt2 = buildAgenticSystemPrompt({
            rolePrefix: role2.promptPrefix,
            userSysPrompt: settings.sysPrompt,
            projectName,
            rootHandle: effectiveHandle,
            permissions,
            fileTree,
            activeFilePath,
            activeFile,
            openFiles,
            injectedContext,
            projectFilesContext
          });

          await streamChatCompletion({
            messages: partnerPromptMessages,
            endpoint: settings.endpoint,
            apiKey,
            model: m2,
            sysPrompt: effectiveSysPrompt2,
            corsMode: settings.corsMode,
            signal: abortControllerRef.current.signal,
            onDelta: (accumulated) => {
              model2Output = accumulated;
              setMessages(prev =>
                prev.map(m => (m.id === msgId2 ? { ...m, content: accumulated } : m))
              );
              saveParsedFilesStream(accumulated, msgId2, false);
            }
          });
          if (model2Output && msgId2) {
            await saveParsedFilesStream(model2Output, msgId2, true);
          }
        } catch (m2Err) {
          console.warn('[DualMode] Model 2 encountered an error:', m2Err);
          setMessages(prev =>
            prev.map(m => (m.id === msgId2 ? {
              ...m,
              content: m.content
                ? `${m.content}\n\n[Fehler bei Partner-Modell "${m2}": ${m2Err.message}]`
                : `[Fehler bei Partner-Modell "${m2}": ${m2Err.message}]`
            } : m))
          );
        }
      }

      // Final Auto-Write verification: ensure any files not captured during streaming are written
      if (autoWrite && effectiveHandle && permissions === 'rw') {
        const filesToAutoSave = [];
        if (model1Output) {
          const p1 = parseMessageFiles(model1Output, { activeFilePath, fileTree });
          for (const f of p1.files) {
            if (!writtenFilesMap.has(f.path)) {
              filesToAutoSave.push({ ...f, parentMsgId: msgId1 });
            }
          }
        }
        if (model2Output && msgId2) {
          const p2 = parseMessageFiles(model2Output, { activeFilePath, fileTree });
          for (const f of p2.files) {
            if (!writtenFilesMap.has(f.path)) {
              filesToAutoSave.push({ ...f, parentMsgId: msgId2 });
            }
          }
        }

        if (filesToAutoSave.length > 0) {
          try {
            await saveMultipleFilesToProject(filesToAutoSave, effectiveHandle);
            setFileSaveStatuses(prev => {
              const next = { ...prev };
              for (const f of filesToAutoSave) {
                next[`${f.parentMsgId}_${f.path}`] = 'saved';
              }
              return next;
            });
          } catch (autoErr) {
            console.warn('[AutoWrite] Auto-save error:', autoErr);
          }
        }
      }
    } catch (err) {
      if (err.name !== 'AbortError') {
        const errText = err.message || 'Verbindung zu Kie.ai fehlgeschlagen';
        setMessages(prev => {
          const next = [...prev];
          const target = next.find(m => m.id === msgId1) || next[next.length - 1];
          if (target && target.role === 'assistant') {
            target.content = target.content
              ? `${target.content}\n\n[Fehler: ${errText}]`
              : `[Fehler: ${errText}]`;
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
    <div className="flex-1 flex flex-col h-full bg-ide-panel border-l border-ide-border overflow-hidden">
      {/* Top Bar: Model Selector, Duo Pair, Auto-Write & Actions */}
      <div className="h-auto min-h-[38px] bg-ide-panel border-b border-ide-border px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 flex-shrink-0 select-none">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-200">
            <Bot className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">AI Coder:</span>
          </div>

          {/* Mode Selector: Single vs Duo Pair */}
          <div className="flex items-center bg-ide-card/90 rounded-lg p-0.5 border border-ide-border text-[11px]">
            <button
              type="button"
              onClick={() => updateCodingMode('single')}
              className={`px-2 py-0.5 rounded font-medium transition-colors ${
                codingMode === 'single'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
              title="Einzelnes KI-Modell"
            >
              1 Modell
            </button>
            <button
              type="button"
              onClick={() => updateCodingMode('dual')}
              className={`px-2 py-0.5 rounded font-medium transition-colors flex items-center gap-1 ${
                codingMode === 'dual'
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
              title="Pair Programming: 2 Modelle mit Rollen arbeiten zusammen"
            >
              <span>👥 2 Modelle (Duo)</span>
            </button>
          </div>

          {/* Single-Model Mode: Hide Role dropdown, show only clean Model selector */}
          {codingMode !== 'dual' ? (
            <div className="flex items-center gap-1 bg-ide-card/80 border border-purple-500/30 rounded-lg px-1.5 py-0.5 text-[11px]">
              <ModelSelect
                value={primaryModel}
                onChange={updatePrimaryModel}
                models={activeChatModels}
                badge="Modell:"
                badgeColor="text-purple-400"
                title={`Aktives Modell (${activeProvider}): ${primaryModel}`}
                buttonClassName="bg-transparent hover:bg-purple-500/10 text-white font-mono text-[11px] px-1 py-0.5 rounded max-w-[200px]"
                showPrice={true}
                align="left"
              />
            </div>
          ) : (
            <>
              {/* Dual-Model Mode: Model 1 & Role 1 with Role-based Top 3 Recommendations */}
              <div className="flex items-center gap-1 bg-ide-card/80 border border-blue-500/30 rounded-lg px-1.5 py-0.5 text-[11px]">
                <ModelSelect
                  value={primaryModel}
                  onChange={updatePrimaryModel}
                  models={activeChatModels}
                  recommendedModelIds={CODING_ROLES.find((r) => r.id === primaryRole)?.recommendedKeywords || []}
                  badge="M1:"
                  badgeColor="text-blue-400"
                  title={`Modell 1 (${activeProvider}): ${primaryModel}`}
                  buttonClassName="bg-transparent hover:bg-blue-500/10 text-white font-mono text-[11px] px-1 py-0.5 rounded max-w-[145px]"
                  showPrice={true}
                  align="left"
                />
                <span className="text-gray-500">|</span>
                <select
                  value={primaryRole}
                  onChange={(e) => updatePrimaryRole(e.target.value)}
                  className="bg-transparent text-blue-300 font-medium text-[11px] focus:outline-none cursor-pointer max-w-[130px] truncate"
                  title="Rolle für Modell 1"
                >
                  {CODING_ROLES.map((r) => (
                    <option key={r.id} value={r.id} className="bg-ide-panel text-white">
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Dual-Model Mode: Model 2 & Role 2 with Role-based Top 3 Recommendations */}
              <div className="flex items-center gap-1 bg-ide-card/80 border border-emerald-500/30 rounded-lg px-1.5 py-0.5 text-[11px] animate-fade-in">
                <ModelSelect
                  value={secondaryModel}
                  onChange={updateSecondaryModel}
                  models={activeChatModels}
                  recommendedModelIds={CODING_ROLES.find((r) => r.id === secondaryRole)?.recommendedKeywords || []}
                  badge="M2:"
                  badgeColor="text-emerald-400"
                  title={`Modell 2 (${activeProvider}): ${secondaryModel}`}
                  buttonClassName="bg-transparent hover:bg-emerald-500/10 text-white font-mono text-[11px] px-1 py-0.5 rounded max-w-[145px]"
                  showPrice={true}
                  align="left"
                />
                <span className="text-gray-500">|</span>
                <select
                  value={secondaryRole}
                  onChange={(e) => updateSecondaryRole(e.target.value)}
                  className="bg-transparent text-emerald-300 font-medium text-[11px] focus:outline-none cursor-pointer max-w-[130px] truncate"
                  title="Rolle für Modell 2"
                >
                  {CODING_ROLES.map((r) => (
                    <option key={r.id} value={r.id} className="bg-ide-panel text-white">
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* Auto-Write Toggle Button */}
          <label
            className="flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-ide-card/80 border border-ide-border hover:border-purple-500/40 text-[11px] text-gray-300 hover:text-white cursor-pointer select-none transition-colors"
            title="Dateien nach der Generierung automatisch direkt auf die lokale Festplatte schreiben"
          >
            <input
              type="checkbox"
              checked={autoWrite}
              onChange={(e) => {
                setAutoWrite(e.target.checked);
                try {
                  localStorage.setItem('vibe_chat_autowrite', String(e.target.checked));
                } catch {}
              }}
              className="w-3 h-3 rounded accent-purple-600 cursor-pointer"
            />
            <span className="flex items-center gap-1 font-medium text-purple-300">
              <Zap className="w-3 h-3 text-amber-400" />
              <span>Auto-Write</span>
            </span>
          </label>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => createNewChat()}
            className="flex items-center gap-1 px-2 py-1 rounded bg-purple-600/80 hover:bg-purple-600 text-white text-[11px] font-medium transition-colors shadow-sm"
            title="Neuen Chat beginnen"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Neuer Chat</span>
          </button>
          <button
            type="button"
            onClick={() => syncProviderModels(activeProvider)}
            className="p-1 rounded text-gray-400 hover:text-purple-300 hover:bg-ide-card transition-colors"
            title={`Freigeschaltete ${activeProvider.toUpperCase()}-Modelle neu synchronisieren`}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingModels ? 'animate-spin text-purple-400' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleExportChat}
            className="p-1 rounded text-gray-400 hover:text-purple-300 hover:bg-ide-card transition-colors"
            title="Chatverlauf als Markdown (.md) herunterladen"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="p-1 rounded text-gray-400 hover:text-red-400 hover:bg-ide-card transition-colors"
            title="Chatverlauf leeren"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Message History */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 select-text">
        {messages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          const isCopied = copiedMessageIdx === idx;
          const msgId = msg.id || `msg_${idx}`;

          return (
            <div
              key={msgId}
              className={`flex gap-2.5 group ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 text-xs shadow-sm select-none ${
                  isUser
                    ? 'bg-purple-600 text-white'
                    : 'bg-ide-card border border-ide-border text-pink-400'
                }`}
              >
                {isUser ? <User className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`max-w-[85%] rounded-xl px-3 py-2 text-xs shadow-sm select-text relative transition-all ${
                  isUser
                    ? 'bg-purple-700/80 text-white'
                    : 'bg-ide-subpanel border border-ide-border text-gray-200'
                }`}
              >
                {!isUser ? (
                  <div className="flex items-center justify-between gap-1.5 mb-1.5 select-none border-b border-ide-border/50 pb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border shrink-0 ${msg.roleColor || 'text-purple-300 border-purple-500/30 bg-purple-500/10'}`}>
                        {msg.roleBadge || msg.roleTitle || 'AI Assistant'}
                      </span>
                      {msg.model && (
                        <span className="text-[10px] font-mono text-gray-400 truncate">
                          {msg.model}
                        </span>
                      )}
                    </div>
                    {msg.content && (
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.content, idx)}
                        className={`text-[10px] flex items-center gap-1 px-1.5 py-0.5 rounded transition-all cursor-pointer ${
                          isCopied
                            ? 'text-emerald-300 bg-emerald-500/20 opacity-100'
                            : 'text-gray-400 hover:text-white hover:bg-ide-card opacity-0 group-hover:opacity-100'
                        }`}
                        title="Nachricht kopieren"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>Kopiert</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Kopieren</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                ) : (
                  msg.content && (
                    <div className="flex items-center justify-end mb-1 -mt-0.5 select-none">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.content, idx)}
                        className={`text-[10px] flex items-center gap-1 px-1.5 py-0.2 rounded transition-all cursor-pointer ${
                          isCopied
                            ? 'text-emerald-200 bg-purple-900/60 opacity-100'
                            : 'text-purple-200/70 hover:text-white hover:bg-purple-800/60 opacity-0 group-hover:opacity-100'
                        }`}
                        title="Nachricht kopieren"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-2.5 h-2.5 text-emerald-300" />
                            <span>Kopiert</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-2.5 h-2.5" />
                            <span>Kopieren</span>
                          </>
                        )}
                      </button>
                    </div>
                  )
                )}

                {/* Loading state indicator when generating and empty */}
                {!isUser && !msg.content && isGeneratingChat && (
                  <div className="flex items-center gap-2 py-1 text-purple-300 select-none">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-purple-400" />
                    <span className="text-[11px] font-mono animate-pulse">
                      {msg.model ? `${msg.model} antwortet...` : 'Antwort wird generiert...'}
                    </span>
                  </div>
                )}

                {/* Fallback if finished without text */}
                {!isUser && !msg.content && !isGeneratingChat && (
                  <span className="text-gray-400 italic text-[11px] select-none">
                    [Keine Antwort von Kie.ai empfangen]
                  </span>
                )}

                {/* Message Content: User plain text or Assistant with Agent File Cards */}
                {isUser ? (
                  <FormattedContent text={msg.content} />
                ) : (
                  <AssistantMessageBody
                    message={msg}
                    msgId={msgId}
                    rootHandle={rootHandle}
                    onOpenFolder={handleOpenFolder}
                    onSaveSingleFile={handleSaveSingleFile}
                    onSaveAllFiles={handleSaveAllFiles}
                    onOpenFile={openFileByPath}
                    fileSaveStatuses={fileSaveStatuses}
                    fileErrors={fileErrors}
                    activeFilePath={activeFilePath}
                    fileTree={fileTree}
                  />
                )}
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
            placeholder="Beschreibe deine gewünschte App oder Feature... (Enter zum Senden, Shift+Enter für Zeilenumbruch)"
            rows={2}
            className="w-full bg-transparent p-2 text-xs text-white placeholder-gray-500 resize-none focus:outline-none"
          />

          <div className="flex items-center justify-between px-2 pb-1.5">
            <span className="text-[10px] text-gray-500 font-mono">
              Autonome Workspace-Engine & Markdown unterstützt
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
