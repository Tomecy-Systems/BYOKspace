import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
import { useTranslation } from '../context/I18nContext';
import { streamChatCompletion, isVisionCapableModel, hasIncompleteCodeOutput } from '../utils/api';
import { readImageFileAsDataUrl, extractClipboardImages } from '../utils/imageAttachment';
import { parseMessageFiles, buildAgenticSystemPrompt } from '../utils/fileParser';
import { readAllProjectFiles, readAllProjectFilesWithMeta, readFileFromPath } from '../utils/fileSystem';
import { WORKSPACE_TOOLS, extractFilesFromToolCalls, executeWorkspaceToolCall } from '../utils/aiTools';
import { pluginBus } from '../plugins/pluginBus';
import ModelSelect from './ModelSelect';
import ReasoningBlock from './ReasoningBlock';

const ACTION_PATTERN = /(<<<FILE:|<file\s+path=|```[\w+-]*\s*[:{ ]|function\s+\w+\s*\(|class\s+\w+|import\s+[\w{*]|export\s+(?:default|const|function|class)|def\s+\w+\s*\(|public\s+(?:class|void|static)|#include\s*<|SELECT\s+.+\s+FROM)/i;

/**
 * Language-neutral check: did this turn actually produce something actionable?
 * A tool call, a complete file block or a closed code block counts as work –
 * plain prose, plans and truncated code do not.
 * This deliberately avoids any keyword/verb matching so it works for every language.
 */
function hasActionableOutput(text, toolCalls) {
  if (Array.isArray(toolCalls) && toolCalls.length > 0) return true;
  const raw = typeof text === 'string' ? text : String(text || '');
  const clean = raw.trim();
  if (!clean) return false;
  if (!ACTION_PATTERN.test(clean)) return false;
  return !hasIncompleteCodeOutput(clean);
}

function roleWritesFiles(roleId) {
  return roleId === 'coder' || roleId === 'tester';
}

/** Turns executed tool results into a plain-text user message the model can act on. */
function formatToolResultsForModel(results) {
  const parts = results.map(({ name, res }) => {
    const body = res?.files
      ? res.files.join('\n')
      : (res?.message || res?.content || '');
    const status = res?.isError ? 'ERROR' : (res?.written ? 'WRITTEN' : 'OK');
    return `[${name}] ${status}${res?.path ? ` ${res.path}` : ''}\n${body}`;
  });
  return `Tool results:\n\n${parts.join('\n\n')}\n\nContinue the task now. Call further tools if needed, or give the final answer when done.`;
}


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
  ImagePlus,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  Zap,
  Clock,
  History,
  Edit2,
  Undo2,
  X,
  Shield,
  ShieldOff,
  ShieldCheck
} from 'lucide-react';

function isEndpointConnected(ep, settings = {}) {
  if (!ep) return false;
  if (ep.connected === true || ep.isConfigured === true) return true;
  if (typeof ep.apiKey === 'string' && ep.apiKey.trim().length > 0) return true;
  const keys = settings?.keys || {};
  const epType = ep.type || ep.id;
  if (keys[epType] && typeof keys[epType] === 'string' && keys[epType].trim().length > 0) return true;
  if (keys[ep.id] && typeof keys[ep.id] === 'string' && keys[ep.id].trim().length > 0) return true;
  if ((epType === 'kie' || ep.id === 'kie' || (ep.endpoint && ep.endpoint.includes('kie.ai'))) && (settings?.apiKey?.trim() || keys.kie?.trim())) {
    return true;
  }
  if (ep.id?.startsWith('custom_') && ep.endpoint?.trim()) {
    return true;
  }
  return false;
}

function CodeBlock({ code, language }) {
  const { t } = useTranslation();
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
              title={t('chat.coderChat.codeBlock.applyTooltip')}
            >
              <Code2 className="w-3 h-3" />
              <span>{t('chat.coderChat.codeBlock.applyBtn')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
            title={t('chat.coderChat.codeBlock.copyTooltip')}
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? t('chat.coderChat.codeBlock.copied') : t('chat.coderChat.codeBlock.copy')}</span>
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
  onUndo,
  hasSnapshot,
  saveStatus,
  errorMsg,
  rootHandle,
  onOpenFolder
}) {
  const { t } = useTranslation();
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
            ({t('chat.coderChat.fileCard.lines', { count: lineCount })})
          </span>

          {/* Status Badge */}
          {saveStatus === 'saving' && (
            <span className="text-[10px] bg-blue-500/20 text-blue-300 border border-blue-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 font-sans">
              <Loader2 className="w-2.5 h-2.5 animate-spin" />
              <span>{t('chat.coderChat.fileCard.saving')}</span>
            </span>
          )}
          {saveStatus === 'saved' && (
            <span className="text-[10px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 font-sans font-medium">
              <Check className="w-3 h-3 text-emerald-400" />
              <span>{t('chat.coderChat.fileCard.savedToDisk')}</span>
            </span>
          )}
          {saveStatus === 'reverted' && (
            <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 font-sans font-medium">
              <Undo2 className="w-2.5 h-2.5 text-amber-400" />
              <span>{t('chat.coderChat.fileCard.reverted')}</span>
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="text-[10px] bg-red-500/20 text-red-300 border border-red-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 font-sans" title={errorMsg}>
              <AlertCircle className="w-2.5 h-2.5 text-red-400" />
              <span className="truncate max-w-[120px]">{errorMsg || t('chat.coderChat.fileCard.errorFallback')}</span>
            </span>
          )}
          {!saveStatus && !file.isClosed && (
            <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/40 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse font-sans">
              <Loader2 className="w-2.5 h-2.5 animate-spin" />
              <span>{t('chat.coderChat.fileCard.generating')}</span>
            </span>
          )}
          {!saveStatus && file.isClosed && (
            <span className="text-[10px] bg-amber-500/10 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-sans">
              {t('chat.coderChat.fileCard.readyToSave')}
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
              title={t('chat.coderChat.fileCard.openFolderTooltip')}
            >
              <FolderOpen className="w-3 h-3" />
              <span>{t('chat.coderChat.fileCard.openFolderBtn')}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onSave}
                disabled={saveStatus === 'saving'}
                className={`px-2.5 py-1 rounded text-[11px] font-medium flex items-center gap-1 transition-all cursor-pointer ${
                  saveStatus === 'saved'
                    ? 'bg-emerald-950/40 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-900/40'
                    : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm'
                }`}
                title={t('chat.coderChat.fileCard.saveToDiskTooltip')}
              >
                <Save className="w-3 h-3" />
                <span>{saveStatus === 'saved' ? t('chat.coderChat.fileCard.saveAgain') : t('chat.coderChat.fileCard.save')}</span>
              </button>

              {hasSnapshot && (
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={saveStatus === 'saving'}
                  className="px-2 py-1 rounded bg-amber-950/40 hover:bg-amber-900/60 text-amber-300 hover:text-amber-200 border border-amber-500/40 text-[11px] font-medium flex items-center gap-1 transition-all cursor-pointer"
                  title={t('chat.coderChat.fileCard.undoFileTooltip')}
                >
                  <Undo2 className="w-3 h-3 text-amber-400" />
                  <span>{t('chat.coderChat.fileCard.undoBtn')}</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={onOpen}
            className="px-2 py-1 rounded bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white border border-ide-border text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
            title={t('chat.coderChat.fileCard.openInEditorTooltip')}
          >
            <ExternalLink className="w-3 h-3 text-purple-400" />
            <span className="hidden sm:inline">{t('chat.coderChat.fileCard.editorBtn')}</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="px-2 py-1 rounded bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white border border-ide-border text-[11px] flex items-center gap-1 transition-colors cursor-pointer"
            title={t('chat.coderChat.codeBlock.copyTooltip')}
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span className="hidden sm:inline">{copied ? t('chat.coderChat.codeBlock.copied') : t('chat.coderChat.codeBlock.copy')}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors cursor-pointer"
            title={isCollapsed ? t('chat.coderChat.fileCard.expandCodeTooltip') : t('chat.coderChat.fileCard.collapseCodeTooltip')}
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
  onUndoSingleFile,
  onUndoAllChanges,
  onOpenFile,
  fileSaveStatuses,
  fileErrors,
  activeFilePath,
  fileTree,
  isStreaming = false
}) {
  const { t } = useTranslation();
  const { segments, files } = parseMessageFiles(message.content || '', {
    activeFilePath,
    fileTree,
    toolCalls: message.toolCalls
  });

  if (files.length === 0) {
    return (
      <div className="space-y-1.5">
        <ReasoningBlock text={message.reasoning} isStreaming={isStreaming} />
        {message.content && <FormattedContent text={message.content} />}
      </div>
    );
  }

  const allSaved = files.every(f => fileSaveStatuses[`${msgId}_${f.path}`] === 'saved');
  const anySaving = files.some(f => fileSaveStatuses[`${msgId}_${f.path}`] === 'saving');
  const snapshots = message.fileSnapshots || {};
  const hasAnySnapshots = Object.keys(snapshots).length > 0;
  const hasToolCalls = Array.isArray(message.toolCalls) && message.toolCalls.length > 0;

  return (
    <div className="space-y-3">
      <ReasoningBlock text={message.reasoning} isStreaming={isStreaming} />
      {/* Batch Files Summary Banner */}
      <div className="p-2.5 rounded-xl bg-purple-950/40 border border-purple-500/30 flex items-center justify-between gap-2 flex-wrap shadow-sm">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-purple-600/30 border border-purple-500/40 flex items-center justify-center text-purple-300">
            <FolderPlus className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-white block">
                {t('chat.coderChat.multiCard.generatedCount', { count: files.length })}
              </span>
              {hasToolCalls && (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1" title={t('chat.coderChat.multiCard.toolCallTooltip')}>
                  <Zap className="w-2.5 h-2.5 text-emerald-400" />
                  {t('chat.coderChat.multiCard.toolCallBadge')}
                </span>
              )}
            </div>
            <span className="text-[10px] text-gray-400">
              {message.changesReverted
                ? t('chat.coderChat.multiCard.statusReverted')
                : allSaved
                ? t('chat.coderChat.multiCard.statusAllSaved')
                : t('chat.coderChat.multiCard.statusReady')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {hasAnySnapshots && (
            <button
              type="button"
              onClick={() => onUndoAllChanges(msgId)}
              disabled={anySaving}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-950/50 hover:bg-amber-900/60 text-amber-300 hover:text-amber-200 border border-amber-500/40 text-xs font-medium shadow transition-all cursor-pointer disabled:opacity-50"
              title={t('chat.coderChat.multiCard.undoAllTooltip')}
            >
              <Undo2 className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('chat.coderChat.multiCard.undoAllBtn')}</span>
            </button>
          )}

          {!rootHandle ? (
            <button
              type="button"
              onClick={onOpenFolder}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium shadow transition-all cursor-pointer"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{t('chat.coderChat.multiCard.openProjectFolderBtn')}</span>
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
                  <span>{t('chat.coderChat.multiCard.savingAll')}</span>
                </>
              ) : allSaved ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('chat.coderChat.multiCard.allSavedBtn')}</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>{t('chat.coderChat.multiCard.saveAllBtn', { count: files.length })}</span>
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
          const cleanPath = seg.path.replace(/\\/g, '/').replace(/^\/+/, '').trim();
          const hasSnapshot = Boolean(snapshots[cleanPath]);
          return (
            <AgentFileCard
              key={idx}
              file={seg}
              rootHandle={rootHandle}
              saveStatus={fileSaveStatuses[fileKey]}
              errorMsg={fileErrors[fileKey]}
              hasSnapshot={hasSnapshot}
              onOpenFolder={onOpenFolder}
              onSave={() => onSaveSingleFile(seg.path, seg.content, fileKey, msgId)}
              onUndo={() => onUndoSingleFile(msgId, seg.path)}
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
    renameChat,
    deleteChat,
    clearCurrentChat,
    setIsSettingsOpen,
    settings,
    updateSettings,
    getEffectiveApiKey,
    providers,
    activeProvider,
    activeChatModels,
    isLoadingModels,
    syncProviderModels,
    isSyncingDailyPrices,
    syncDailyPrices,
    clearChatMessages,
    endpoints,
    primaryEndpointId,
    setPrimaryEndpointId,
    secondaryEndpointId,
    setSecondaryEndpointId,
    getEffectiveEndpointConfig,
    primaryChatModels,
    secondaryChatModels,
    zeroRetentionOnly,
    toggleZeroRetentionOnly,
    censorshipEnabled,
    updateCensorshipEnabled,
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
    revertFileSnapshot,
    openFileByPath,
    appMode,
    setAppMode
  } = useApp();

  const {
    t,
    formatRelativeTime
  } = useTranslation();

  const attachReasoning = (msgId) => (reasoning) => {
    if (!msgId || !reasoning) return;
    setMessages(prev => prev.map(m => (m.id === msgId ? { ...m, reasoning } : m)));
  };

  const {
    slashCommands,
    executeSlashCommand,
    getInjectedPromptContext,
    aiTools,
    executePluginAiTool
  } = usePlugins();

  const effectiveTools = useMemo(() => {
    const customDefs = (aiTools || []).map(t => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description || '',
        parameters: t.parameters || { type: 'object', properties: {} }
      }
    }));
    return [...WORKSPACE_TOOLS, ...customDefs];
  }, [aiTools]);

  const coderTools = useMemo(() => {
    // Include all workspace tools (write_file, read_file, list_files) so the model
    // can still inspect files on demand if any were skipped or modified.
    const customDefs = (aiTools || []).map(t => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description || '',
        parameters: t.parameters || { type: 'object', properties: {} }
      }
    }));
    return [...WORKSPACE_TOOLS, ...customDefs].filter(Boolean);
  }, [aiTools]);

  const runPluginToolCalls = async (toolCalls, targetMsgId) => {
    if (!Array.isArray(toolCalls) || toolCalls.length === 0 || !aiTools?.length) return;
    const outputs = [];
    for (const tc of toolCalls) {
      const res = await executePluginAiTool(tc);
      if (res) {
        pluginBus.emit('ai:toolCall', res);
        outputs.push(t('chat.coderChat.prompts.pluginToolOutput', { name: res.name, output: res.output }));
      }
    }
    if (outputs.length > 0 && targetMsgId) {
      const appendix = outputs.join('\n\n');
      setMessages(prev =>
        prev.map(m =>
          m.id === targetMsgId
            ? { ...m, content: m.content ? `${m.content}\n\n${appendix}` : appendix }
            : m
        )
      );
    }
  };

  // Executes the built-in workspace tools (write_file / read_file / list_files).
  // Without this, a model that answers with a tool call instead of a <<<FILE>>> block
  // never writes anything – the turn looks successful but nothing happens on disk.
  const runWorkspaceToolCalls = async (toolCalls, targetMsgId, handle) => {
    if (!Array.isArray(toolCalls) || toolCalls.length === 0) return;
    const results = [];
    for (const tc of toolCalls) {
      const fnName = tc?.function?.name || tc?.name;
      if (!['write_file', 'read_file', 'list_files'].includes(fnName)) continue;
      try {
        const res = await executeWorkspaceToolCall({
          toolCall: tc,
          rootHandle: handle,
          effectiveHandle: handle,
          fileTree,
          permissions,
          saveFileToProject,
          readFileFromPath,
          captureFileSnapshotBeforeWrite
        });
        results.push({ name: fnName, res });
        if (fnName === 'write_file' && res && !res.isError && res.written && targetMsgId) {
          const statusKey = `${targetMsgId}_${res.path}`;
          setFileSaveStatuses(prev => ({ ...prev, [statusKey]: 'saved' }));
        }
      } catch (toolErr) {
        console.warn('[WorkspaceTool] Execution failed:', fnName, toolErr);
        results.push({ name: fnName, res: { isError: true, content: toolErr.message } });
      }
    }
    console.info('[Byokspace] Workspace tool calls executed', JSON.stringify(
      results.map(r => ({
        name: r.name,
        isError: !!r.res?.isError,
        written: !!r.res?.written,
        path: r.res?.path,
        message: r.res?.message || r.res?.content
      }))
    ));
    return results;
  };

  /**
   * Executes workspace tools and feeds their results back to the model until it stops
   * calling tools (max 4 rounds). Used by the parallel mode where both models run at once.
   */
  const runToolFollowUpLoop = async ({ tools, output, msgId, history, endpoint, model, sysPrompt, toolsDef, handle, label }) => {
    let currentTools = tools;
    let currentOutput = output;
    for (let round = 1; round <= 4 && currentTools.length > 0; round++) {
      if (abortControllerRef.current?.signal?.aborted) break;
      const toolResults = await runWorkspaceToolCalls(currentTools, msgId, handle);
      if (!toolResults?.length) break;
      let roundText = '';
      const followUp = await streamChatCompletion({
        messages: [
          ...history,
          { role: 'assistant', content: currentOutput },
          { role: 'user', content: formatToolResultsForModel(toolResults) }
        ],
        endpoint: endpoint.endpoint,
        apiKey: endpoint.apiKey,
        model,
        sysPrompt,
        censorshipEnabled,
        tools: toolsDef,
        tool_choice: 'auto',
        corsMode: endpoint.corsMode,
        signal: abortControllerRef.current.signal,
        onReasoning: attachReasoning(msgId),
        onDelta: (accumulated) => {
          roundText = accumulated;
          const combined = currentOutput ? `${currentOutput}\n\n${roundText}` : roundText;
          setMessages(prev =>
            prev.map(m => (m.id === msgId ? { ...m, content: combined } : m))
          );
        },
        onToolDelta: (nextTools) => {
          setMessages(prev =>
            prev.map(m => (m.id === msgId ? { ...m, toolCalls: nextTools } : m))
          );
        }
      });
      if (roundText) currentOutput = currentOutput ? `${currentOutput}\n\n${roundText}` : roundText;
      currentTools = followUp?.toolCalls?.length ? followUp.toolCalls : [];
      console.info(`[Byokspace] ${label} tool follow-up round`, round, JSON.stringify({
        chars: roundText.length,
        toolCalls: currentTools.length,
        finishReason: followUp?.finishReason
      }));
    }
  };

  const [input, setInput] = useState('');

  // Check for prefilled text from Voice Studio or other components
  useEffect(() => {
    try {
      const pending = sessionStorage.getItem('vibe_pending_chat_prompt');
      if (pending) {
        setInput(pending);
        sessionStorage.removeItem('vibe_pending_chat_prompt');
      }
    } catch {}

    const handleCustomInput = (e) => {
      if (e.detail) {
        setInput(e.detail);
      }
    };
    window.addEventListener('byokspace:chat-input', handleCustomInput);
    window.addEventListener('mosaicoder:chat-input', handleCustomInput);
    return () => {
      window.removeEventListener('byokspace:chat-input', handleCustomInput);
      window.removeEventListener('mosaicoder:chat-input', handleCustomInput);
    };
  }, []);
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

  const [askBeforeCoder, setAskBeforeCoder] = useState(() => {
    try {
      const saved = localStorage.getItem('vibe_ask_before_coder');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [pendingCoderHandover, setPendingCoderHandover] = useState(null);
  const pendingCoderHandoverRef = useRef(null);
  const messagesRef = useRef([]);
  messagesRef.current = messages;
  const setPendingHandover = (value) => {
    pendingCoderHandoverRef.current = value;
    setPendingCoderHandover(value);
  };
  const [attachedImages, setAttachedImages] = useState([]);
  const imageInputRef = useRef(null);
  const textareaRef = useRef(null);

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [editSessionTitle, setEditSessionTitle] = useState('');
  const historyDropdownRef = useRef(null);

  // Filter endpoints to only show those that are actually connected / configured
  const connectedEndpoints = useMemo(() => {
    const list = (endpoints || []).filter(Boolean);
    const connected = list.filter(ep => isEndpointConnected(ep, settings));
    const result = [...connected];
    
    // Always ensure the currently selected active endpoints are visible so select value is never broken
    [primaryEndpointId, secondaryEndpointId].forEach(selId => {
      if (selId && !result.some(e => e.id === selId)) {
        const found = list.find(e => e.id === selId);
        if (found) result.push(found);
      }
    });

    // Fallback: If nothing connected, return existing endpoints or empty list
    if (result.length === 0) {
      if (list.length > 0) return [list[0]];
      return [];
    }

    return result;
  }, [endpoints, settings, primaryEndpointId, secondaryEndpointId]);

  // Click outside listener for history dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (historyDropdownRef.current && !historyDropdownRef.current.contains(e.target)) {
        setIsHistoryOpen(false);
        setEditingSessionId(null);
      }
    };
    if (isHistoryOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isHistoryOpen]);

  const handleStartRenameSession = (e, session) => {
    e.stopPropagation();
    setEditingSessionId(session.id);
    setEditSessionTitle(session.title || '');
  };

  const handleSaveRenameSession = (e, sessionId) => {
    e.stopPropagation();
    if (editSessionTitle.trim() && renameChat) {
      renameChat(sessionId, editSessionTitle.trim());
    }
    setEditingSessionId(null);
  };

  const handleDeleteSession = (e, sessionId) => {
    e.stopPropagation();
    if (window.confirm(t('chat.coderChat.confirmsErrors.confirmDeleteChat'))) {
      deleteChat(sessionId);
    }
  };

  const handleEndpointChange = (slot, value) => {
    if (value === '__open_settings__') {
      setIsSettingsOpen(true);
      return;
    }
    if (slot === 'primary') {
      setPrimaryEndpointId(value);
    } else if (slot === 'secondary') {
      setSecondaryEndpointId(value);
    }
  };

  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const shouldAutoScrollRef = useRef(true);

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    // Wenn der Abstand zum unteren Ende <= 100px ist, automatisches Scrollen aktiv halten
    const isAtBottom = scrollHeight - scrollTop - clientHeight <= 100;
    shouldAutoScrollRef.current = isAtBottom;
  };

  const handleCopyMessage = (text, idx) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedMessageIdx(idx);
    setTimeout(() => {
      setCopiedMessageIdx(null);
    }, 2000);
  };

  const scrollToBottom = () => {
    if (shouldAutoScrollRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const captureFileSnapshotBeforeWrite = async (filePath, targetMsgId, customHandle = null) => {
    const handleToUse = customHandle || rootHandle || pendingStoredHandle;
    if (!handleToUse) return;
    const cleanPath = filePath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
    try {
      const prevContent = await readFileFromPath(handleToUse, cleanPath);
      const isNew = prevContent === null;
      setMessages(prev =>
        prev.map(m => {
          if (m.id !== targetMsgId) return m;
          const currentSnapshots = m.fileSnapshots || {};
          // Only capture the first state before this message modified it
          if (currentSnapshots[cleanPath]) return m;
          return {
            ...m,
            fileSnapshots: {
              ...currentSnapshots,
              [cleanPath]: {
                path: cleanPath,
                previousContent: prevContent,
                isNew,
                savedAt: Date.now()
              }
            }
          };
        })
      );
    } catch (sErr) {
      console.warn('[Snapshot] Could not snapshot file before write:', cleanPath, sErr);
    }
  };

  const handleSaveSingleFile = async (filePath, content, key, msgId) => {
    setFileSaveStatuses(prev => ({ ...prev, [key]: 'saving' }));
    try {
      if (msgId) {
        await captureFileSnapshotBeforeWrite(filePath, msgId);
      }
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
      for (const f of filesList) {
        await captureFileSnapshotBeforeWrite(f.path, msgId);
      }
      await saveMultipleFilesToProject(filesList);
      setFileSaveStatuses(prev => {
        const next = { ...prev };
        for (const f of filesList) {
          next[`${msgId}_${f.path}`] = 'saved';
        }
        return next;
      });
    } catch (err) {
      alert(t('chat.coderChat.confirmsErrors.saveError', { error: err.message }));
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

  const handleUndoSingleFile = async (msgId, filePath) => {
    const msg = messages.find(m => m.id === msgId);
    if (!msg || !msg.fileSnapshots) return;
    const cleanPath = filePath.replace(/\\/g, '/').replace(/^\/+/, '').trim();
    const snapshot = msg.fileSnapshots[cleanPath];
    if (!snapshot) {
      alert(t('chat.coderChat.confirmsErrors.noSnapshotForFile', { filePath }));
      return;
    }

    const key = `${msgId}_${cleanPath}`;
    setFileSaveStatuses(prev => ({ ...prev, [key]: 'saving' }));
    try {
      await revertFileSnapshot(snapshot);
      setFileSaveStatuses(prev => ({ ...prev, [key]: 'reverted' }));
      setMessages(prev =>
        prev.map(m => {
          if (m.id !== msgId) return m;
          const updatedSnapshots = { ...(m.fileSnapshots || {}) };
          delete updatedSnapshots[cleanPath];
          return { ...m, fileSnapshots: updatedSnapshots };
        })
      );
    } catch (uErr) {
      alert(t('chat.coderChat.confirmsErrors.undoError', { error: uErr.message }));
      setFileSaveStatuses(prev => ({ ...prev, [key]: 'error' }));
      setFileErrors(prev => ({ ...prev, [key]: uErr.message }));
    }
  };

  const handleUndoAllMessageChanges = async (msgId) => {
    const msg = messages.find(m => m.id === msgId);
    if (!msg || !msg.fileSnapshots || Object.keys(msg.fileSnapshots).length === 0) {
      alert(t('chat.coderChat.confirmsErrors.noChangesToUndo'));
      return;
    }

    const snapshots = Object.values(msg.fileSnapshots);
    for (const snap of snapshots) {
      const key = `${msgId}_${snap.path}`;
      setFileSaveStatuses(prev => ({ ...prev, [key]: 'saving' }));
    }

    let errorCount = 0;
    for (const snap of snapshots) {
      const key = `${msgId}_${snap.path}`;
      try {
        await revertFileSnapshot(snap);
        setFileSaveStatuses(prev => ({ ...prev, [key]: 'reverted' }));
      } catch (err) {
        errorCount++;
        setFileSaveStatuses(prev => ({ ...prev, [key]: 'error' }));
        setFileErrors(prev => ({ ...prev, [key]: err.message }));
      }
    }

    if (errorCount === 0) {
      setMessages(prev =>
        prev.map(m => (m.id === msgId ? { ...m, fileSnapshots: {}, changesReverted: true } : m))
      );
    }
  };

  const executeCoderPhase = async (handoverData, userAdjustmentText = '') => {
    if (!handoverData) return;
    console.info('[Byokspace] executeCoderPhase started', JSON.stringify({
      parentMsgId: handoverData.parentMsgId,
      model: handoverData.m2,
      endpoint: handoverData.epConfig2?.endpoint
    }));
    const {
      parentMsgId,
      planContent,
      role1,
      role2,
      m1,
      m2,
      epConfig2,
      effectiveSysPrompt2,
      chatHistory
    } = handoverData;

    if (!epConfig2) {
      alert(t('chat.coderChat.confirmsErrors.coderEndpointMissing'));
      return;
    }

    const isLocal2 = (epConfig2.endpoint || '').includes('localhost') || (epConfig2.endpoint || '').includes('127.0.0.1');
    if (!isLocal2 && !epConfig2.apiKey) {
      alert(t('chat.coderChat.confirmsErrors.enterCoderApiKey', { name: epConfig2.name }));
      return;
    }

    setIsGeneratingChat(true);
    abortControllerRef.current = new AbortController();

    const activeMsgId2 = `ast_${Date.now()}_2`;
    setMessages(prev => [
      ...prev.map(m => m.id === parentMsgId ? { ...m, awaitingCoderConfirmation: false, coderStarted: true } : m),
      {
        id: activeMsgId2,
        role: 'assistant',
        model: m2,
        endpointName: epConfig2.name,
        roleTitle: role2.name,
        roleBadge: role2.badge,
        roleColor: role2.color,
        content: '',
        timestamp: new Date().toLocaleTimeString()
      }
    ]);

    setPendingHandover(null);

    let effectiveHandle = rootHandle;
    if (!effectiveHandle && pendingStoredHandle) {
      try {
        effectiveHandle = await restorePendingDirectoryHandle();
      } catch (rErr) {
        console.debug('Failed to restore pending handle:', rErr);
      }
    }
    if (!effectiveHandle && autoWrite) {
      try {
        effectiveHandle = await handleOpenFolder();
      } catch (fErr) {
        console.debug('Folder selection skipped in Coder Phase:', fErr);
      }
    }

    let model2Output = '';
    let model2Tools = [];
    let wroteFilesViaTools = false;
    const writtenFilesMap = new Set();
    const saveParsedFilesStream = async (textChunk, parentId, isFinal = false, toolCallsList = null) => {
      if (!autoWrite || !effectiveHandle || permissions !== 'rw') return;
      const parsed = parseMessageFiles(textChunk, {
        activeFilePath,
        fileTree,
        toolCalls: toolCallsList || model2Tools
      });
      for (const file of parsed.files) {
        if ((file.isClosed || isFinal) && !writtenFilesMap.has(file.path)) {
          writtenFilesMap.add(file.path);
          const statusKey = `${parentId}_${file.path}`;
          setFileSaveStatuses(prev => ({ ...prev, [statusKey]: 'saving' }));
          try {
            await captureFileSnapshotBeforeWrite(file.path, parentId, effectiveHandle);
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

    try {
      let partnerInstruction = '';
      if (role1.id === 'planner' && role2.id === 'coder') {
        const extraNote = userAdjustmentText && userAdjustmentText.trim()
          ? t('chat.coderChat.prompts.userExtraNote', { note: userAdjustmentText.trim() })
          : '';
        partnerInstruction = t('chat.coderChat.prompts.coderPhaseInstruction', {
          model: m2,
          endpoint: epConfig2.name,
          architect: m1,
          extraNote
        });
      } else {
        const extraNote = userAdjustmentText && userAdjustmentText.trim()
          ? t('chat.coderChat.prompts.userExtraNote', { note: userAdjustmentText.trim() })
          : '';
        partnerInstruction = t('chat.coderChat.prompts.partnerFollowupInstruction', {
          model: m2,
          role: role2.name,
          endpoint: epConfig2.name,
          m1,
          role1: role1.name,
          extraNote
        });
      }

      const partnerPromptMessages = [
        ...(chatHistory || []).slice(-6),
        { role: 'assistant', content: planContent },
        {
          role: 'user',
          content: partnerInstruction
        }
      ];

      const res2 = await streamChatCompletion({
        messages: partnerPromptMessages,
        endpoint: epConfig2.endpoint,
        apiKey: epConfig2.apiKey,
        model: m2,
        sysPrompt: effectiveSysPrompt2,
        censorshipEnabled,
        tools: role2.id === 'coder' ? coderTools : (aiTools?.length ? effectiveTools.slice(WORKSPACE_TOOLS.length) : undefined),
        tool_choice: (role2.id === 'coder' || aiTools?.length) ? 'auto' : undefined,
        corsMode: epConfig2.corsMode,
        signal: abortControllerRef.current.signal,
        onReasoning: attachReasoning(activeMsgId2),
        onDelta: (accumulated) => {
          model2Output = accumulated;
          setMessages(prev =>
            prev.map(m => (m.id === activeMsgId2 ? { ...m, content: accumulated } : m))
          );
          saveParsedFilesStream(accumulated, activeMsgId2, false, model2Tools);
        },
        onToolDelta: (currentTools) => {
          model2Tools = currentTools;
          setMessages(prev =>
            prev.map(m => (m.id === activeMsgId2 ? { ...m, toolCalls: currentTools } : m))
          );
          saveParsedFilesStream(model2Output, activeMsgId2, false, currentTools);
        }
      });

      if (res2?.toolCalls?.length) {
        model2Tools = res2.toolCalls;
      }

      console.info('[Byokspace] Coder stream finished', JSON.stringify({
        chars: model2Output.length,
        toolCalls: model2Tools.length,
        finishReason: res2?.finishReason,
        preview: model2Output.slice(0, 200)
      }));

      // Execute built-in workspace tools (write_file/read_file/list_files) – a model
      // that answers with a tool call instead of a <<<FILE>>> block must still write.
      // Tool results are fed back as text so the coder can continue (up to 4 rounds).
      for (let round = 1; round <= 4 && model2Tools.length > 0; round++) {
        if (abortControllerRef.current?.signal?.aborted) break;
        const toolResults = await runWorkspaceToolCalls(model2Tools, activeMsgId2, effectiveHandle);
        if (!toolResults?.length) break;
        if (toolResults.some(r => r.res?.written)) wroteFilesViaTools = true;
        let roundText = '';
        const followUp = await streamChatCompletion({
          messages: [
            ...partnerPromptMessages,
            { role: 'assistant', content: model2Output },
            { role: 'user', content: formatToolResultsForModel(toolResults) }
          ],
          endpoint: epConfig2.endpoint,
          apiKey: epConfig2.apiKey,
          model: m2,
          sysPrompt: effectiveSysPrompt2,
          censorshipEnabled,
          tools: role2.id === 'coder' ? coderTools : (aiTools?.length ? effectiveTools.slice(WORKSPACE_TOOLS.length) : undefined),
          tool_choice: (role2.id === 'coder' || aiTools?.length) ? 'auto' : undefined,
          corsMode: epConfig2.corsMode,
          signal: abortControllerRef.current.signal,
          onReasoning: attachReasoning(activeMsgId2),
          onDelta: (accumulated) => {
            roundText = accumulated;
            const combined = model2Output ? `${model2Output}\n\n${roundText}` : roundText;
            setMessages(prev =>
              prev.map(m => (m.id === activeMsgId2 ? { ...m, content: combined } : m))
            );
            saveParsedFilesStream(combined, activeMsgId2, false, model2Tools);
          },
          onToolDelta: (currentTools) => {
            setMessages(prev =>
              prev.map(m => (m.id === activeMsgId2 ? { ...m, toolCalls: currentTools } : m))
            );
          }
        });
        if (roundText) model2Output = model2Output ? `${model2Output}\n\n${roundText}` : roundText;
        model2Tools = followUp?.toolCalls?.length ? followUp.toolCalls : [];
        console.info('[Byokspace] Coder tool follow-up round', round, JSON.stringify({
          chars: roundText.length,
          toolCalls: model2Tools.length,
          finishReason: followUp?.finishReason
        }));
      }

      // Guard: the coder produced no file/tool call at all. Retry with an explicit nudge
      // so the turn does not silently stall. Language-neutral: only the presence of
      // actionable output is checked, never the wording of the reply.
      // Up to 2 attempts – some models need a second push before they actually write.
      const shouldNudgeFiles = roleWritesFiles(role2.id);
      for (let attempt = 1; shouldNudgeFiles && attempt <= 2; attempt++) {
        if (wroteFilesViaTools || hasActionableOutput(model2Output, model2Tools) || abortControllerRef.current?.signal?.aborted) break;
        console.warn(`[DualMode] Coder produced no actionable output – nudge attempt ${attempt}/2.`);
        const nudgeMessages = [
          ...partnerPromptMessages,
          { role: 'assistant', content: model2Output },
          { role: 'user', content: t('chat.coderChat.prompts.actionNudge') }
        ];
        const nudgeRes = await streamChatCompletion({
          messages: nudgeMessages,
          endpoint: epConfig2.endpoint,
          apiKey: epConfig2.apiKey,
          model: m2,
          sysPrompt: effectiveSysPrompt2,
          censorshipEnabled,
          tools: role2.id === 'coder' ? coderTools : (aiTools?.length ? effectiveTools.slice(WORKSPACE_TOOLS.length) : undefined),
          tool_choice: (role2.id === 'coder' || aiTools?.length) ? 'auto' : undefined,
          corsMode: epConfig2.corsMode,
          signal: abortControllerRef.current.signal,
          onReasoning: attachReasoning(activeMsgId2),
          onDelta: (accumulated) => {
            model2Output = accumulated;
            setMessages(prev =>
              prev.map(m => (m.id === activeMsgId2 ? { ...m, content: accumulated } : m))
            );
            saveParsedFilesStream(accumulated, activeMsgId2, false, model2Tools);
          },
          onToolDelta: (currentTools) => {
            model2Tools = currentTools;
            setMessages(prev =>
              prev.map(m => (m.id === activeMsgId2 ? { ...m, toolCalls: currentTools } : m))
            );
            saveParsedFilesStream(model2Output, activeMsgId2, false, currentTools);
          }
        });
        if (nudgeRes?.toolCalls?.length) {
          model2Tools = nudgeRes.toolCalls;
          const nudgeToolResults = await runWorkspaceToolCalls(model2Tools, activeMsgId2, effectiveHandle);
          if (nudgeToolResults?.some(r => r.res?.written)) {
            wroteFilesViaTools = true;
            break;
          }
        }
      }

      // Still nothing actionable after the nudges: make it visible instead of silent.
      if (shouldNudgeFiles && !wroteFilesViaTools && !hasActionableOutput(model2Output, model2Tools) && activeMsgId2) {
        console.warn('[Byokspace] Coder produced no actionable output after nudges', JSON.stringify({
          chars: model2Output.length,
          toolCalls: model2Tools.length,
          preview: model2Output.slice(0, 300)
        }));
        setMessages(prev =>
          prev.map(m => (m.id === activeMsgId2 ? { ...m, noActionableOutput: true } : m))
        );
      }

      if ((model2Output || model2Tools.length > 0) && activeMsgId2) {
        await saveParsedFilesStream(model2Output, activeMsgId2, true, model2Tools);
        await runPluginToolCalls(model2Tools, activeMsgId2);
      }
      if (model2Output) {
        pluginBus.emit('ai:response', { content: model2Output, model: m2, role: role2.id });
      }
    } catch (m2Err) {
      if (!abortControllerRef.current?.signal?.aborted) {
        console.warn('[DualMode] Model 2 encountered an error:', m2Err);
        setMessages(prev =>
          prev.map(m => (m.id === activeMsgId2 ? {
            ...m,
            content: m.content
              ? `${m.content}\n\n${t('chat.coderChat.confirmsErrors.partnerModelError', { model: m2, endpoint: epConfig2.name, error: m2Err.message })}`
              : t('chat.coderChat.confirmsErrors.partnerModelError', { model: m2, endpoint: epConfig2.name, error: m2Err.message })
          } : m))
        );
      }
    } finally {
      setIsGeneratingChat(false);
      if (autoWrite && effectiveHandle && permissions === 'rw' && (model2Output || model2Tools.length > 0)) {
        const p2 = parseMessageFiles(model2Output, {
          activeFilePath,
          fileTree,
          toolCalls: model2Tools
        });
        for (const f of p2.files) {
          if (!writtenFilesMap.has(f.path)) {
            writtenFilesMap.add(f.path);
            const statusKey = `${activeMsgId2}_${f.path}`;
            setFileSaveStatuses(prev => ({ ...prev, [statusKey]: 'saving' }));
            try {
              await captureFileSnapshotBeforeWrite(f.path, activeMsgId2, effectiveHandle);
              await saveFileToProject(f.path, f.content, true, effectiveHandle);
              setFileSaveStatuses(prev => ({ ...prev, [statusKey]: 'saved' }));
            } catch (err) {
              setFileSaveStatuses(prev => ({ ...prev, [statusKey]: 'error' }));
              setFileErrors(prev => ({ ...prev, [statusKey]: err.message }));
            }
          }
        }
      }
    }
  };

  const handleImageFiles = async (files) => {
    if (!files || files.length === 0) return;
    const validFiles = Array.from(files).filter(f => f && f.type?.startsWith('image/'));
    if (validFiles.length === 0) return;
    try {
      const dataUrls = await Promise.all(validFiles.map(f => readImageFileAsDataUrl(f)));
      setAttachedImages(prev => [...prev, ...dataUrls]);
    } catch (err) {
      console.error('Failed to read image attachment:', err);
    }
  };

  const handlePaste = async (e) => {
    const imgFiles = extractClipboardImages(e.clipboardData);
    if (imgFiles.length > 0) {
      e.preventDefault();
      await handleImageFiles(imgFiles);
    }
  };

  const currentEpConfig1 = getEffectiveEndpointConfig(primaryEndpointId);
  const currentModelId1 = primaryModel || currentEpConfig1?.defaultModel || '';
  const currentModelObj1 = activeChatModels?.find(m => m.id === currentModelId1) || currentModelId1;
  const isCurrentModelVision = isVisionCapableModel(currentModelObj1);
  const isVisionBlocked = attachedImages.length > 0 && !isCurrentModelVision;

  const handleSend = async () => {
    if ((!input.trim() && attachedImages.length === 0) || isGeneratingChat || isVisionBlocked) return;

    shouldAutoScrollRef.current = true;
    const userText = input.trim();
    const imagesToSend = [...attachedImages];
    setInput('');
    setAttachedImages([]);

    // Check if the user is confirming the pending Coder Handover
    const isHandoverConfirmation = (text) => {
      if (!text) return false;
      const clean = text.trim().toLowerCase().replace(/[!.,?]/g, '');
      const confirmWords = [
        'ja', 'ja bitte', 'ja fang an', 'ja fange an', 'ja starte', 'ja leg los',
        'fang an', 'fange an', 'ich fange jetzt an', 'fangen wir an', 'fange jetzt an',
        'starte', 'starte coder', 'start', 'starten', 'los', 'leg los', 'los gehts', "los geht's",
        'mach', 'mach das', 'bitte machen', 'bitte umsetzen', 'umsetzen', 'plan umsetzen',
        'ok', 'okay', 'alles klar', 'go', 'yes', 'do it', 'weiter', 'abfahrt',
        'tak', 'zacznij', 'zaczynaj', 'uruchom', 'wdroż', 'wdroz', 'zrób to', 'zrob to',
        'si', 'sí', 'empieza', 'comienza', 'hazlo', 'adelante', 'iniciar', 'dale'
      ];
      if (confirmWords.includes(clean)) return true;
      if (/^(?:ja|ok|okay|yes|tak|si|sí)\b.*(?:fang|start|umsetz|mach|los|go|weiter|do it|zacznij|empieza|hazlo)/i.test(clean)) return true;
      if (/^(?:fang|starte|leg|beginn|mach|start|run|implement|execute)\b.*(?:an|los|jetzt|now|coder|plan)?/i.test(clean)) return true;
      return false;
    };

    if (pendingCoderHandoverRef.current && isHandoverConfirmation(userText)) {
      const handover = pendingCoderHandoverRef.current;
      setPendingHandover(null);
      setMessages(prev => [
        ...prev.map(m => m.id === handover.parentMsgId ? { ...m, awaitingCoderConfirmation: false, coderStarted: true } : m),
        { role: 'user', content: userText, timestamp: new Date().toLocaleTimeString() }
      ]);
      await executeCoderPhase(handover, userText);
      return;
    }

    setPendingHandover(null);

    // Check for registered Plugin Slash Commands
    if (userText.startsWith('/')) {
      const match = userText.match(/^\/([a-zA-Z0-9_-]+)(?:\s+([\s\S]*))?$/);
      if (match) {
        const cmdName = match[1].toLowerCase();
        const cmdArgs = (match[2] || '').trim();

        if (slashCommands[cmdName]) {
          const newMessages = [
            ...messagesRef.current,
            { role: 'user', content: userText, timestamp: new Date().toLocaleTimeString() }
          ];
          setMessages(newMessages);

          try {
            const result = await executeSlashCommand(cmdName, cmdArgs);
            setMessages(prev => [
              ...prev,
              {
                role: 'assistant',
                content: result || t('chat.coderChat.confirmsErrors.slashCommandSuccess', { name: cmdName }),
                timestamp: new Date().toLocaleTimeString()
              }
            ]);
          } catch (cmdErr) {
            setMessages(prev => [
              ...prev,
              {
                role: 'assistant',
                content: t('chat.coderChat.confirmsErrors.slashCommandError', { name: cmdName, error: cmdErr.message }),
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
      ...messagesRef.current,
      {
        role: 'user',
        content: userText,
        ...(imagesToSend.length > 0 ? { images: imagesToSend } : {}),
        timestamp: new Date().toLocaleTimeString()
      }
    ];
    setMessages(newMessages);

    if ((endpoints || []).length === 0) {
      alert(t('chat.coderChat.confirmsErrors.noProviderConnected'));
      setAppMode('settings');
      return;
    }

    const epConfig1 = getEffectiveEndpointConfig(primaryEndpointId);
    const isMultiMode = codingMode === 'dual' || codingMode === 'parallel';
    const epConfig2 = isMultiMode ? getEffectiveEndpointConfig(secondaryEndpointId) : null;

    // Check API Key for Cloud Endpoints (skip for local endpoints like Ollama / LM Studio)
    const isLocal1 = (epConfig1.endpoint || '').includes('localhost') || (epConfig1.endpoint || '').includes('127.0.0.1');
    if (!isLocal1 && !epConfig1.apiKey) {
      alert(t('chat.coderChat.confirmsErrors.enterPrimaryApiKey', { name: epConfig1.name }));
      return;
    }

    if (epConfig2) {
      const isLocal2 = (epConfig2.endpoint || '').includes('localhost') || (epConfig2.endpoint || '').includes('127.0.0.1');
      if (!isLocal2 && !epConfig2.apiKey) {
        alert(t('chat.coderChat.confirmsErrors.enterSecondaryApiKey', { name: epConfig2.name }));
        return;
      }
    }

    setIsGeneratingChat(true);
    abortControllerRef.current = new AbortController();
    pluginBus.emit('chat:beforeSend', { text: userText, mode: codingMode, role: primaryRole });

    const isSingleMode = codingMode === 'single';
    const isParallelMode = codingMode === 'parallel';

    const role1 = isParallelMode
      ? {
          id: 'parallel_1',
          name: t('chat.coderChat.prompts.parallel1Name', { name: epConfig1.name }),
          badge: `${t('chat.coderChat.ui.ep1Badge')} ${epConfig1.name}`,
          color: 'text-purple-300 border-purple-500/30 bg-purple-500/10',
          promptPrefix: t('chat.coderChat.prompts.parallelPromptPrefix')
        }
      : (CODING_ROLES?.find(r => r.id === primaryRole) || {
          id: 'planner',
          name: t('chat.roles.planner.name'),
          badge: t('chat.roles.planner.badge'),
          color: 'text-blue-400 bg-blue-500/10 border-blue-500/30',
          promptPrefix: t('chat.roles.planner.promptPrefix')
        });

    const role2 = isParallelMode
      ? {
          id: 'parallel_2',
          name: t('chat.coderChat.prompts.parallel2Name', { name: epConfig2?.name || 'Endpoint 2' }),
          badge: `${t('chat.coderChat.ui.ep2Badge')} ${epConfig2?.name || 'Endpoint 2'}`,
          color: 'text-teal-300 border-teal-500/30 bg-teal-500/10',
          promptPrefix: t('chat.coderChat.prompts.parallel2PromptPrefix')
        }
      : (CODING_ROLES?.find(r => r.id === secondaryRole) || {
          id: 'coder',
          name: t('chat.roles.coder.name'),
          badge: t('chat.roles.coder.badge'),
          color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
          promptPrefix: t('chat.roles.coder.promptPrefix')
        });

    const m1 = primaryModel || epConfig1.defaultModel || 'gpt-5-2';
    const m2 = secondaryModel || epConfig2?.defaultModel || 'deepseek-r1';

    // Unique IDs for assistant placeholders
    const msgId1 = `ast_${Date.now()}_1`;
    const msgId2 = isParallelMode ? `ast_${Date.now()}_2` : null;

    if (isParallelMode) {
      setMessages(prev => [
        ...prev,
        {
          id: msgId1,
          role: 'assistant',
          model: m1,
          endpointName: epConfig1.name,
          roleTitle: role1.name,
          roleBadge: role1.badge,
          roleColor: role1.color,
          content: '',
          timestamp: new Date().toLocaleTimeString()
        },
        {
          id: msgId2,
          role: 'assistant',
          model: m2,
          endpointName: epConfig2.name,
          roleTitle: role2.name,
          roleBadge: role2.badge,
          roleColor: role2.color,
          content: '',
          timestamp: new Date().toLocaleTimeString()
        }
      ]);
    } else {
      setMessages(prev => [
        ...prev,
        {
          id: msgId1,
          role: 'assistant',
          model: m1,
          endpointName: epConfig1.name,
          roleTitle: role1.name,
          roleBadge: role1.badge,
          roleColor: role1.color,
          content: '',
          timestamp: new Date().toLocaleTimeString()
        }
      ]);
    }

    let model1Output = '';
    let model2Output = '';
    let activeMsgId2 = msgId2;

    try {
      // Dynamic Prompt context injected by active plugins
      const injectedContext = await getInjectedPromptContext();

      // Read project files from disk; warn and let user decide if limits are exceeded
      let projectFilesContext = '';
      if (effectiveHandle && fileTree && fileTree.length > 0) {
        try {
          const meta = await readAllProjectFilesWithMeta(effectiveHandle, fileTree);
          if (meta.limitReasons.length > 0) {
            const loadAll = window.confirm(
              t('chat.coderChat.contextLimitConfirm', { count: meta.skippedFiles })
            );
            projectFilesContext = loadAll
              ? await readAllProjectFiles(effectiveHandle, fileTree, {
                  maxFiles: Infinity,
                  maxSizeBytes: Infinity,
                  maxTotalBytes: Infinity
                })
              : meta.content;
          } else {
            projectFilesContext = meta.content;
          }
        } catch (rfErr) {
          console.warn('[DirectRead] Could not read project files:', rfErr);
        }
      }

      // Build Agentic System Prompt with full workspace file awareness & Endpoint Vorab-Prompt
      const baseSysPrompt1 = buildAgenticSystemPrompt({
        roleId: role1.id,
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

      const effectiveSysPrompt1 = epConfig1.customPrompt?.trim()
        ? t('chat.coderChat.prompts.endpointPrefixTemplate', {
            name: epConfig1.name,
            prompt: epConfig1.customPrompt.trim(),
            base: baseSysPrompt1
          })
        : baseSysPrompt1;

      // Phase 1: Run Model 1
      const chatHistory1 = newMessages
        .filter(m => m && m.content && typeof m.content === 'string' && m.content.trim())
        .filter(m => !m.content.trim().startsWith('[Fehler:') && !m.content.trim().startsWith('[Error:') && !m.content.trim().startsWith('[Błąd:'))
        .map(m => {
          let cleanContent = m.content;
          if (m.role === 'assistant') {
            // Strip hallucinated system limitations so the model doesn't repeat them
            cleanContent = cleanContent
              .replace(/Wichtig:\s*Ich kann (?:hier )?nicht direkt in deinen lokalen[^\n.]*[.\n]?/gi, '')
              .replace(/Eine wichtige Einschränkung:[^\n.]*nicht selbst bestätigen[^\n.]*[.\n]?/gi, '')
              .replace(/Ich kann den lokalen (?:Byokspace-|Mosaicoder-)?Speichervorgang[^\n.]*[.\n]?/gi, '')
              .trim();
          }
          return { role: m.role, content: cleanContent || m.content };
        })
        .slice(-10);

      let model1Tools = [];
      let model2Tools = [];
      let wroteFilesViaTools = false;
      const writtenFilesMap = new Set();
      const saveParsedFilesStream = async (textChunk, parentMsgId, isFinal = false, currentTools = null) => {
        if (!autoWrite || !effectiveHandle || permissions !== 'rw') return;
        // Safeguard: Never write files to disk if the output comes from the planner role
        if (parentMsgId === msgId1 && role1.id === 'planner') return;
        const activeTools = currentTools || (parentMsgId === msgId1 ? model1Tools : model2Tools);
        const parsed = parseMessageFiles(textChunk, {
          activeFilePath,
          fileTree,
          toolCalls: activeTools
        });
        for (const file of parsed.files) {
          if ((file.isClosed || isFinal) && !writtenFilesMap.has(file.path)) {
            writtenFilesMap.add(file.path);
            const statusKey = `${parentMsgId}_${file.path}`;
            setFileSaveStatuses(prev => ({ ...prev, [statusKey]: 'saving' }));
            try {
              await captureFileSnapshotBeforeWrite(file.path, parentMsgId, effectiveHandle);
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

      const baseSysPrompt2 = isMultiMode
        ? buildAgenticSystemPrompt({
            roleId: role2.id,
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
          })
        : '';

      const effectiveSysPrompt2 = (epConfig2?.customPrompt?.trim() && baseSysPrompt2)
        ? t('chat.coderChat.prompts.endpointPrefixTemplate', {
            name: epConfig2.name,
            prompt: epConfig2.customPrompt.trim(),
            base: baseSysPrompt2
          })
        : baseSysPrompt2;

      if (isParallelMode) {
        // Parallel / Simultaneous Mode: Query both API endpoints concurrently
        const p1 = streamChatCompletion({
          messages: chatHistory1,
          endpoint: epConfig1.endpoint,
          apiKey: epConfig1.apiKey,
          model: m1,
          sysPrompt: effectiveSysPrompt1,
          censorshipEnabled,
          tools: coderTools,
          tool_choice: 'auto',
          corsMode: epConfig1.corsMode,
          signal: abortControllerRef.current.signal,
          onReasoning: attachReasoning(msgId1),
          onDelta: (accumulated) => {
            model1Output = accumulated;
            setMessages(prev =>
              prev.map(m => (m.id === msgId1 ? { ...m, content: accumulated } : m))
            );
            saveParsedFilesStream(accumulated, msgId1, false, model1Tools);
          },
          onToolDelta: (currentTools) => {
            model1Tools = currentTools;
            setMessages(prev =>
              prev.map(m => (m.id === msgId1 ? { ...m, toolCalls: currentTools } : m))
            );
            saveParsedFilesStream(model1Output, msgId1, false, currentTools);
          }
        });

        const p2 = streamChatCompletion({
          messages: chatHistory1,
          endpoint: epConfig2.endpoint,
          apiKey: epConfig2.apiKey,
          model: m2,
          sysPrompt: effectiveSysPrompt2,
          censorshipEnabled,
          tools: coderTools,
          tool_choice: 'auto',
          corsMode: epConfig2.corsMode,
          signal: abortControllerRef.current.signal,
          onReasoning: attachReasoning(activeMsgId2),
          onDelta: (accumulated) => {
            model2Output = accumulated;
            setMessages(prev =>
              prev.map(m => (m.id === activeMsgId2 ? { ...m, content: accumulated } : m))
            );
            saveParsedFilesStream(accumulated, activeMsgId2, false, model2Tools);
          },
          onToolDelta: (currentTools) => {
            model2Tools = currentTools;
            setMessages(prev =>
              prev.map(m => (m.id === activeMsgId2 ? { ...m, toolCalls: currentTools } : m))
            );
            saveParsedFilesStream(model2Output, activeMsgId2, false, currentTools);
          }
        });

        const parallelResults = await Promise.allSettled([p1, p2]);

        if (parallelResults[0].status === 'rejected') {
          const err1 = parallelResults[0].reason;
          if (!abortControllerRef.current.signal.aborted) {
            setMessages(prev =>
              prev.map(m => (m.id === msgId1 ? {
                ...m,
                content: m.content
                  ? `${m.content}\n\n${t('chat.coderChat.confirmsErrors.endpointError', { endpoint: epConfig1.name, error: err1.message })}`
                  : t('chat.coderChat.confirmsErrors.endpointError', { endpoint: epConfig1.name, error: err1.message })
              } : m))
            );
          }
        } else if (model1Output || model1Tools.length > 0) {
          await saveParsedFilesStream(model1Output, msgId1, true, model1Tools);
          await runPluginToolCalls(model1Tools, msgId1);
          if (model1Output) {
            pluginBus.emit('ai:response', { content: model1Output, model: m1, role: role1.id });
          }
          await runToolFollowUpLoop({
            tools: model1Tools,
            output: model1Output,
            msgId: msgId1,
            history: chatHistory1,
            endpoint: epConfig1,
            model: m1,
            sysPrompt: effectiveSysPrompt1,
            toolsDef: coderTools,
            handle: effectiveHandle,
            label: 'Parallel model 1'
          });
        }

        if (parallelResults[1].status === 'rejected') {
          const err2 = parallelResults[1].reason;
          if (!abortControllerRef.current.signal.aborted) {
            setMessages(prev =>
              prev.map(m => (m.id === activeMsgId2 ? {
                ...m,
                content: m.content
                  ? `${m.content}\n\n${t('chat.coderChat.confirmsErrors.endpointError', { endpoint: epConfig2.name, error: err2.message })}`
                  : t('chat.coderChat.confirmsErrors.endpointError', { endpoint: epConfig2.name, error: err2.message })
              } : m))
            );
          }
        } else if ((model2Output || model2Tools.length > 0) && activeMsgId2) {
          await saveParsedFilesStream(model2Output, activeMsgId2, true, model2Tools);
          await runPluginToolCalls(model2Tools, activeMsgId2);
          if (model2Output) {
            pluginBus.emit('ai:response', { content: model2Output, model: m2, role: role2.id });
          }
          await runToolFollowUpLoop({
            tools: model2Tools,
            output: model2Output,
            msgId: activeMsgId2,
            history: chatHistory1,
            endpoint: epConfig2,
            model: m2,
            sysPrompt: effectiveSysPrompt2,
            toolsDef: coderTools,
            handle: effectiveHandle,
            label: 'Parallel model 2'
          });
        }
      } else {
        // Single or Duo Mode: Stream Model 1 first
        const res1 = await streamChatCompletion({
          messages: chatHistory1,
          endpoint: epConfig1.endpoint,
          apiKey: epConfig1.apiKey,
          model: m1,
          sysPrompt: effectiveSysPrompt1,
          censorshipEnabled,
          tools: role1.id !== 'planner' ? (role1.id === 'coder' ? coderTools : effectiveTools) : (aiTools?.length ? effectiveTools.slice(WORKSPACE_TOOLS.length) : undefined),
          tool_choice: (role1.id !== 'planner' || aiTools?.length) ? 'auto' : undefined,
          corsMode: epConfig1.corsMode,
          signal: abortControllerRef.current.signal,
          onReasoning: attachReasoning(msgId1),
          onDelta: (accumulated) => {
            model1Output = accumulated;
            setMessages(prev =>
              prev.map(m => (m.id === msgId1 ? { ...m, content: accumulated } : m))
            );
            // Directly save closed file blocks as they finish streaming
            saveParsedFilesStream(accumulated, msgId1, false, model1Tools);
          },
          onToolDelta: (currentTools) => {
            model1Tools = currentTools;
            setMessages(prev =>
              prev.map(m => (m.id === msgId1 ? { ...m, toolCalls: currentTools } : m))
            );
            saveParsedFilesStream(model1Output, msgId1, false, currentTools);
          }
        });

        if (res1?.toolCalls?.length) {
          model1Tools = res1.toolCalls;
        }

        console.info('[Byokspace] Model 1 stream finished', JSON.stringify({
          chars: model1Output.length,
          toolCalls: model1Tools.length,
          finishReason: res1?.finishReason,
          preview: model1Output.slice(0, 200)
        }));

        // Execute built-in workspace tools (write_file/read_file/list_files) – a model
        // that answers with a tool call instead of a <<<FILE>>> block must still write.
        // Tool results are fed back as text so the model can continue (up to 4 rounds).
        for (let round = 1; round <= 4 && model1Tools.length > 0; round++) {
          if (abortControllerRef.current?.signal?.aborted) break;
          const toolResults = await runWorkspaceToolCalls(model1Tools, msgId1, effectiveHandle);
          if (!toolResults?.length) break;
          if (toolResults.some(r => r.res?.written)) wroteFilesViaTools = true;
          let roundText = '';
          const followUp = await streamChatCompletion({
            messages: [
              ...chatHistory1,
              { role: 'assistant', content: model1Output },
              { role: 'user', content: formatToolResultsForModel(toolResults) }
            ],
            endpoint: epConfig1.endpoint,
            apiKey: epConfig1.apiKey,
            model: m1,
            sysPrompt: effectiveSysPrompt1,
            censorshipEnabled,
            tools: role1.id !== 'planner' ? (role1.id === 'coder' ? coderTools : effectiveTools) : (aiTools?.length ? effectiveTools.slice(WORKSPACE_TOOLS.length) : undefined),
            tool_choice: (role1.id !== 'planner' || aiTools?.length) ? 'auto' : undefined,
            corsMode: epConfig1.corsMode,
            signal: abortControllerRef.current.signal,
            onReasoning: attachReasoning(msgId1),
            onDelta: (accumulated) => {
              roundText = accumulated;
              const combined = model1Output ? `${model1Output}\n\n${roundText}` : roundText;
              setMessages(prev =>
                prev.map(m => (m.id === msgId1 ? { ...m, content: combined } : m))
              );
              saveParsedFilesStream(combined, msgId1, false, model1Tools);
            },
            onToolDelta: (currentTools) => {
              setMessages(prev =>
                prev.map(m => (m.id === msgId1 ? { ...m, toolCalls: currentTools } : m))
              );
            }
          });
          if (roundText) model1Output = model1Output ? `${model1Output}\n\n${roundText}` : roundText;
          model1Tools = followUp?.toolCalls?.length ? followUp.toolCalls : [];
          console.info('[Byokspace] Tool follow-up round', round, JSON.stringify({
            chars: roundText.length,
            toolCalls: model1Tools.length,
            finishReason: followUp?.finishReason
          }));
        }

        // Guard: no file/tool call at all. Retry with an explicit nudge so the turn does
        // not silently stall. Planner role is intentionally read-only/planning-only.
        // Up to 2 attempts – some models need a second push before they actually write.
        const shouldNudgeFiles = roleWritesFiles(role1.id);
        for (let attempt = 1; shouldNudgeFiles && attempt <= 2; attempt++) {
          if (wroteFilesViaTools || hasActionableOutput(model1Output, model1Tools) || abortControllerRef.current?.signal?.aborted) break;
          console.warn(`[Chat] Model produced no actionable output – nudge attempt ${attempt}/2.`);
          const nudgeMessages = [
            ...chatHistory1,
            { role: 'assistant', content: model1Output },
            { role: 'user', content: t('chat.coderChat.prompts.actionNudge') }
          ];
          const nudgeRes = await streamChatCompletion({
            messages: nudgeMessages,
            endpoint: epConfig1.endpoint,
            apiKey: epConfig1.apiKey,
            model: m1,
            sysPrompt: effectiveSysPrompt1,
            censorshipEnabled,
            tools: role1.id !== 'planner' ? (role1.id === 'coder' ? coderTools : effectiveTools) : (aiTools?.length ? effectiveTools.slice(WORKSPACE_TOOLS.length) : undefined),
            tool_choice: (role1.id !== 'planner' || aiTools?.length) ? 'auto' : undefined,
            corsMode: epConfig1.corsMode,
            signal: abortControllerRef.current.signal,
            onReasoning: attachReasoning(msgId1),
            onDelta: (accumulated) => {
              model1Output = accumulated;
              setMessages(prev =>
                prev.map(m => (m.id === msgId1 ? { ...m, content: accumulated } : m))
              );
              saveParsedFilesStream(accumulated, msgId1, false, model1Tools);
            },
            onToolDelta: (currentTools) => {
              model1Tools = currentTools;
              setMessages(prev =>
                prev.map(m => (m.id === msgId1 ? { ...m, toolCalls: currentTools } : m))
              );
              saveParsedFilesStream(model1Output, msgId1, false, currentTools);
            }
          });
          if (nudgeRes?.toolCalls?.length) {
            model1Tools = nudgeRes.toolCalls;
            const nudgeToolResults = await runWorkspaceToolCalls(model1Tools, msgId1, effectiveHandle);
            if (nudgeToolResults?.some(r => r.res?.written)) {
              wroteFilesViaTools = true;
              break;
            }
          }
        }

        // Still nothing actionable after the nudges: make it visible instead of silent.
        if (shouldNudgeFiles && !wroteFilesViaTools && !hasActionableOutput(model1Output, model1Tools)) {
        console.warn('[Byokspace] Model 1 produced no actionable output after nudges', JSON.stringify({
          chars: model1Output.length,
          toolCalls: model1Tools.length,
          preview: model1Output.slice(0, 300)
        }));
          setMessages(prev =>
            prev.map(m => (m.id === msgId1 ? { ...m, noActionableOutput: true } : m))
          );
        }

        // Save any final file blocks when stream concludes
        if (model1Output || model1Tools.length > 0) {
          await saveParsedFilesStream(model1Output, msgId1, true, model1Tools);
          await runPluginToolCalls(model1Tools, msgId1);
        }
        if (model1Output) {
          pluginBus.emit('ai:response', { content: model1Output, model: m1, role: role1.id });
        }

        // Phase 2: If Dual-Model mode is active, run Model 2 (Partner) on Endpoint 2
        if (codingMode === 'dual' && !abortControllerRef.current.signal.aborted && (model1Output.trim() || model1Tools.length > 0)) {
          const handoverData = {
            parentMsgId: msgId1,
            planContent: model1Output,
            role1,
            role2,
            m1,
            m2,
            epConfig1,
            epConfig2,
            effectiveSysPrompt2,
            chatHistory: chatHistory1
          };

          if (askBeforeCoder && role1.id === 'planner') {
            // Interactive Handover: Pause and display choice card in Chat
            setPendingHandover(handoverData);
            setMessages(prev =>
              prev.map(m =>
                m.id === msgId1
                  ? {
                      ...m,
                      isArchitectPlan: true,
                      awaitingCoderConfirmation: true,
                      handoverData
                    }
                  : m
              )
            );
          } else {
            // Auto-start Coder directly
            await executeCoderPhase(handoverData);
          }
        }
      }

      // Final Auto-Write verification: ensure any files not captured during streaming are written
      if (autoWrite && effectiveHandle && permissions === 'rw') {
        const filesToAutoSave = [];
        if (model1Output || model1Tools.length > 0) {
          const p1 = parseMessageFiles(model1Output, {
            activeFilePath,
            fileTree,
            toolCalls: model1Tools
          });
          for (const f of p1.files) {
            if (!writtenFilesMap.has(f.path)) {
              filesToAutoSave.push({ ...f, parentMsgId: msgId1 });
            }
          }
        }
        if ((model2Output || model2Tools.length > 0) && msgId2) {
          const p2 = parseMessageFiles(model2Output, {
            activeFilePath,
            fileTree,
            toolCalls: model2Tools
          });
          for (const f of p2.files) {
            if (!writtenFilesMap.has(f.path)) {
              filesToAutoSave.push({ ...f, parentMsgId: msgId2 });
            }
          }
        }

        if (filesToAutoSave.length > 0) {
          try {
            for (const f of filesToAutoSave) {
              await captureFileSnapshotBeforeWrite(f.path, f.parentMsgId, effectiveHandle);
            }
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
        const errText = err.message || t('chat.coderChat.confirmsErrors.connectionFailed');
        setMessages(prev => {
          const next = [...prev];
          const target = next.find(m => m.id === msgId1) || next[next.length - 1];
          if (target && target.role === 'assistant') {
            target.content = target.content
              ? `${target.content}\n\n${t('chat.coderChat.confirmsErrors.genericErrorPrefix', { error: errText })}`
              : t('chat.coderChat.confirmsErrors.genericErrorPrefix', { error: errText });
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
    if (confirm(t('chat.coderChat.confirmsErrors.confirmClearHistory'))) {
      const initial = [
        {
          role: 'assistant',
          content: t('chat.coderChat.prompts.clearedAssistantMessage'),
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
      .map(m => `### ${m.role === 'user' ? t('chat.coderChat.ui.exportUserHeading') : t('chat.coderChat.ui.exportAssistantHeading')} (${m.timestamp || ''})\n\n${m.content}\n`)
      .join('\n---\n\n');
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `byokspace-code-chat-${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-ide-panel border-l border-ide-border overflow-hidden">
      {/* Top Bar: Always structured with dedicated rows for each Provider + Model */}
      <div className="bg-ide-panel border-b border-ide-border px-3 py-2 flex flex-col gap-2 flex-shrink-0 select-none">
        {/* Row 1: Mode Switcher & Global Actions */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Left: AI Coder & Mode Switcher */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-200">
              <Bot className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden sm:inline">{t('chat.coderChat.ui.headerLabel')}</span>
            </div>

            {/* Mode Selector: Single vs Duo Pair vs Simultan */}
            <div className="flex items-center bg-ide-card/90 rounded-lg p-0.5 border border-ide-border text-[11px]">
              <button
                type="button"
                onClick={() => updateCodingMode('single')}
                className={`px-2.5 py-1 rounded font-medium transition-colors ${
                  codingMode === 'single'
                    ? 'bg-purple-600 text-white shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
                title={t('chat.coderChat.ui.modeSingleTooltip')}
              >
                {t('chat.coderChat.ui.modeSingle')}
              </button>
              <button
                type="button"
                onClick={() => updateCodingMode('dual')}
                className={`px-2.5 py-1 rounded font-medium transition-colors flex items-center gap-1 ${
                  codingMode === 'dual'
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
                title={t('chat.coderChat.ui.modeDualTooltip')}
              >
                <span>{t('chat.coderChat.ui.modeDual')}</span>
              </button>
              <button
                type="button"
                onClick={() => updateCodingMode('parallel')}
                className={`px-2.5 py-1 rounded font-medium transition-colors flex items-center gap-1 ${
                  codingMode === 'parallel'
                    ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-sm'
                    : 'text-gray-400 hover:text-white'
                }`}
                title={t('chat.coderChat.ui.modeParallelTooltip')}
              >
                <span>{t('chat.coderChat.ui.modeParallel')}</span>
              </button>
            </div>
          </div>

          {/* Right: Actions (New Chat, History Dropdown, Sync, Export, Clear) */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => createNewChat()}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-purple-600 hover:bg-purple-500 text-white text-[11px] font-medium transition-colors shadow-sm"
              title={t('chat.coderChat.ui.newChatTooltip')}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('chat.coderChat.ui.newChatBtn')}</span>
            </button>

            {/* History Popover */}
            <div className="relative" ref={historyDropdownRef}>
              <button
                type="button"
                onClick={() => setIsHistoryOpen(prev => !prev)}
                className={`p-1.5 rounded transition-colors flex items-center gap-1 border ${
                  isHistoryOpen
                    ? 'bg-purple-600/25 text-purple-300 border-purple-500/50 shadow-sm'
                    : 'bg-ide-card/80 text-gray-300 hover:text-purple-300 hover:bg-ide-card border-ide-border'
                }`}
                title={t('chat.coderChat.ui.historyTooltip')}
              >
                <Clock className="w-3.5 h-3.5" />
              </button>

              {/* History Dropdown Menu */}
              {isHistoryOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-80 max-h-96 bg-[#111218] border border-ide-border rounded-xl shadow-2xl z-50 flex flex-col overflow-hidden animate-fade-in select-none">
                  {/* Dropdown Header */}
                  <div className="px-3 py-2 border-b border-ide-border bg-ide-subpanel/60 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <Clock className="w-3.5 h-3.5 text-purple-400" />
                      <span>{t('chat.coderChat.ui.historyTitle', { count: chatSessions.length })}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        createNewChat();
                        setIsHistoryOpen(false);
                      }}
                      className="text-[10px] text-purple-300 hover:text-white px-2 py-0.5 rounded bg-purple-600/30 hover:bg-purple-600/60 transition-colors flex items-center gap-1"
                      title={t('chat.coderChat.ui.newShortTooltip')}
                    >
                      <Plus className="w-3 h-3" />
                      <span>{t('chat.coderChat.ui.newShortBtn')}</span>
                    </button>
                  </div>

                  {/* Dropdown Session List */}
                  <div className="flex-1 overflow-y-auto p-1.5 space-y-1 max-h-72">
                    {chatSessions.length === 0 ? (
                      <div className="p-4 text-center text-xs text-gray-500">
                        {t('chat.coderChat.ui.noPastChats')}
                      </div>
                    ) : (
                      chatSessions.map((session) => {
                        const isActive = session.id === activeChatId;
                        const isEditing = editingSessionId === session.id;
                        const msgCount = session.messages?.length || 0;
                        const timeAgo = formatRelativeTime(session.updatedAt || session.createdAt);

                        return (
                          <div
                            key={session.id}
                            onClick={() => {
                              if (!isEditing) {
                                switchChat(session.id);
                                setIsHistoryOpen(false);
                              }
                            }}
                            className={`group flex items-center justify-between px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-all border ${
                              isActive
                                ? 'bg-purple-600/20 border-purple-500/50 text-white font-medium shadow-sm'
                                : 'border-transparent text-gray-300 hover:bg-ide-card/80 hover:text-white'
                            }`}
                          >
                            <div className="flex items-center gap-2 truncate min-w-0 flex-1">
                              {isActive ? (
                                <span className="w-2 h-2 rounded-full bg-purple-400 ring-2 ring-purple-500/30 flex-shrink-0" />
                              ) : (
                                <MessageSquare className="w-3.5 h-3.5 text-gray-500 group-hover:text-gray-300 flex-shrink-0 transition-colors" />
                              )}

                              {isEditing ? (
                                <div className="flex items-center gap-1 flex-1 min-w-0" onClick={(e) => e.stopPropagation()}>
                                  <input
                                    type="text"
                                    value={editSessionTitle}
                                    onChange={(e) => setEditSessionTitle(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') handleSaveRenameSession(e, session.id);
                                      if (e.key === 'Escape') setEditingSessionId(null);
                                    }}
                                    autoFocus
                                    className="w-full bg-[#0d0e14] border border-purple-500/50 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={(e) => handleSaveRenameSession(e, session.id)}
                                    className="p-1 text-emerald-400 hover:bg-emerald-500/20 rounded"
                                    title={t('chat.coderChat.ui.saveBtnTooltip')}
                                  >
                                    <Check className="w-3 h-3" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setEditingSessionId(null);
                                    }}
                                    className="p-1 text-red-400 hover:bg-red-500/20 rounded"
                                    title={t('chat.coderChat.ui.cancelBtnTooltip')}
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <div className="min-w-0 flex-1">
                                  <div className="truncate text-left text-[11.5px] font-medium" title={session.title}>
                                    {session.title || t('chat.coderChat.ui.unnamedChat')}
                                  </div>
                                  <div className="text-[10px] text-gray-400 font-mono flex items-center gap-1.5">
                                    <span>{t('chat.coderChat.ui.msgCount', { count: msgCount })}</span>
                                    {timeAgo && <span>• {timeAgo}</span>}
                                  </div>
                                </div>
                              )}
                            </div>

                            {!isEditing && (
                              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ml-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => handleStartRenameSession(e, session)}
                                  className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-subpanel transition-colors"
                                  title={t('chat.coderChat.ui.renameChatTooltip')}
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                                {chatSessions.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={(e) => handleDeleteSession(e, session.id)}
                                    className="p-1 rounded text-gray-400 hover:text-red-400 hover:bg-ide-subpanel transition-colors"
                                    title={t('chat.coderChat.ui.deleteChatTooltip')}
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                syncProviderModels(activeProvider);
                if (typeof syncDailyPrices === 'function') syncDailyPrices(true);
              }}
              className="p-1.5 rounded text-gray-400 hover:text-purple-300 hover:bg-ide-card transition-colors"
              title={t('chat.coderChat.ui.syncModelsTooltip', { provider: (activeProvider || 'API').toUpperCase() })}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoadingModels || isSyncingDailyPrices ? 'animate-spin text-purple-400' : ''}`} />
            </button>
            <button
              type="button"
              onClick={handleExportChat}
              className="p-1.5 rounded text-gray-400 hover:text-purple-300 hover:bg-ide-card transition-colors"
              title={t('chat.coderChat.ui.exportChatTooltip')}
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded text-gray-400 hover:text-red-400 hover:bg-ide-card transition-colors"
              title={t('chat.coderChat.ui.clearChatTooltip')}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Row 2 (and Row 3): Provider + Model rows */}
        {/* Mode 1: Single Mode */}
        {codingMode === 'single' && (
          <div className="flex flex-col gap-1.5 pt-0.5">
            <div className="flex items-center gap-1.5 bg-ide-card/90 border border-purple-500/30 rounded-lg px-2 py-1 text-[11px] min-w-0 w-full">
              <select
                value={primaryEndpointId}
                onChange={(e) => handleEndpointChange('primary', e.target.value)}
                className="bg-transparent text-purple-300 font-semibold text-[11px] focus:outline-none cursor-pointer max-w-[135px] truncate border-r border-ide-border pr-1.5"
                title={t('chat.coderChat.ui.selectEndpointTooltip')}
              >
                {connectedEndpoints.length === 0 && (
                  <option value="" className="bg-ide-panel text-gray-400">
                    {t('chat.coderChat.ui.noApiConnected')}
                  </option>
                )}
                {connectedEndpoints.map((ep) => (
                  <option key={ep.id} value={ep.id} className="bg-ide-panel text-white">
                    {ep.name}
                  </option>
                ))}
                <option value="__open_settings__" className="bg-ide-subpanel text-purple-300">
                  {t('chat.coderChat.ui.connectProviderOption')}
                </option>
              </select>
              <ModelSelect
                value={primaryModel}
                onChange={updatePrimaryModel}
                models={primaryChatModels}
                recommendedModelIds={CODING_ROLES.find((r) => r.id === primaryRole)?.recommendedKeywords || []}
                badge={t('chat.coderChat.ui.modelBadge')}
                badgeColor="text-purple-400"
                title={t('chat.coderChat.ui.activeModelTooltip', { model: primaryModel })}
                className="flex-1 min-w-0"
                buttonClassName="w-full bg-transparent hover:bg-purple-500/10 text-white font-mono text-[11px] px-1.5 py-0.5 rounded"
                showPrice={true}
                align="left"
              />
              <span className="text-gray-500">|</span>
              <select
                value={primaryRole}
                onChange={(e) => updatePrimaryRole(e.target.value)}
                className="bg-transparent text-purple-300 font-medium text-[11px] focus:outline-none cursor-pointer max-w-[140px] truncate"
                title={t('chat.coderChat.ui.modelRoleTooltip')}
              >
                {CODING_ROLES.map((r) => (
                  <option key={r.id} value={r.id} className="bg-ide-panel text-white">
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {/* Zero-Retention Toggle */}
              <label
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer select-none transition-colors shrink-0 ${
                  zeroRetentionOnly
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                    : 'bg-ide-card/80 border-ide-border hover:border-emerald-500/40 text-gray-300 hover:text-white'
                }`}
                title={t('chat.coderChat.ui.zeroRetentionTooltip')}
              >
                <input
                  type="checkbox"
                  checked={zeroRetentionOnly}
                  onChange={(e) => toggleZeroRetentionOnly(e.target.checked)}
                  className="w-3 h-3 rounded accent-emerald-500 cursor-pointer"
                />
                <span className="flex items-center gap-1 font-medium text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('chat.coderChat.ui.zeroRetentionLabel')}</span>
                </span>
              </label>

              {/* Auto-Write Toggle aligned right */}
              <label
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ide-card/80 border border-ide-border hover:border-purple-500/40 text-[11px] text-gray-300 hover:text-white cursor-pointer select-none transition-colors shrink-0"
                title={t('chat.coderChat.ui.autoWriteTooltip')}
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
                  <span>{t('chat.coderChat.ui.autoWriteLabel')}</span>
                </span>
              </label>
            </div>
          </div>
        )}

        {/* Mode 2: Dual Mode */}
        {codingMode === 'dual' && (
          <div className="flex flex-col gap-1.5 pt-0.5">
            {/* Row 1: M1 Slot */}
            <div className="flex items-center gap-1.5 bg-ide-card/90 border border-blue-500/30 rounded-lg px-2 py-1 text-[11px] self-start min-w-0">
              <select
                value={primaryEndpointId}
                onChange={(e) => handleEndpointChange('primary', e.target.value)}
                className="bg-transparent text-blue-300 font-semibold text-[11px] focus:outline-none cursor-pointer max-w-[130px] truncate border-r border-ide-border pr-1.5"
                title={t('chat.coderChat.ui.endpointM1Tooltip')}
              >
                {connectedEndpoints.map((ep) => (
                  <option key={ep.id} value={ep.id} className="bg-ide-panel text-white">
                    M1: {ep.name}
                  </option>
                ))}
                <option value="__open_settings__" className="bg-ide-subpanel text-purple-300">
                  {t('chat.coderChat.ui.connectProviderOption')}
                </option>
              </select>
              <ModelSelect
                value={primaryModel}
                onChange={updatePrimaryModel}
                models={primaryChatModels}
                recommendedModelIds={CODING_ROLES.find((r) => r.id === primaryRole)?.recommendedKeywords || []}
                badge={t('chat.coderChat.ui.modelBadge')}
                badgeColor="text-blue-400"
                title={t('chat.coderChat.ui.model1Tooltip', { model: primaryModel })}
                buttonClassName="bg-transparent hover:bg-blue-500/10 text-white font-mono text-[11px] px-1.5 py-0.5 rounded max-w-[260px] sm:max-w-[330px]"
                showPrice={true}
                align="left"
              />
              <span className="text-gray-500">|</span>
              <select
                value={primaryRole}
                onChange={(e) => updatePrimaryRole(e.target.value)}
                className="bg-transparent text-blue-300 font-medium text-[11px] focus:outline-none cursor-pointer max-w-[125px] truncate"
                title={t('chat.coderChat.ui.role1Tooltip')}
              >
                {CODING_ROLES.map((r) => (
                  <option key={r.id} value={r.id} className="bg-ide-panel text-white">
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Row 2: M2 Slot + Auto-Write */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 bg-ide-card/90 border border-emerald-500/30 rounded-lg px-2 py-1 text-[11px] min-w-0 max-w-full">
                <select
                  value={secondaryEndpointId}
                  onChange={(e) => handleEndpointChange('secondary', e.target.value)}
                  className="bg-transparent text-emerald-300 font-semibold text-[11px] focus:outline-none cursor-pointer max-w-[130px] truncate border-r border-ide-border pr-1.5"
                  title={t('chat.coderChat.ui.endpointM2Tooltip')}
                >
                  {connectedEndpoints.length === 0 && (
                    <option value="" className="bg-ide-panel text-gray-400">
                      {t('chat.coderChat.ui.noApiConnected')}
                    </option>
                  )}
                  {connectedEndpoints.map((ep) => (
                    <option key={ep.id} value={ep.id} className="bg-ide-panel text-white">
                      M2: {ep.name}
                    </option>
                  ))}
                  <option value="__open_settings__" className="bg-ide-subpanel text-purple-300">
                    {t('chat.coderChat.ui.connectProviderOption')}
                  </option>
                </select>
                <ModelSelect
                  value={secondaryModel}
                  onChange={updateSecondaryModel}
                  models={secondaryChatModels}
                  recommendedModelIds={CODING_ROLES.find((r) => r.id === secondaryRole)?.recommendedKeywords || []}
                  badge={t('chat.coderChat.ui.modelBadge')}
                  badgeColor="text-emerald-400"
                  title={t('chat.coderChat.ui.model2Tooltip', { model: secondaryModel })}
                  buttonClassName="bg-transparent hover:bg-emerald-500/10 text-white font-mono text-[11px] px-1.5 py-0.5 rounded max-w-[260px] sm:max-w-[330px]"
                  showPrice={true}
                  align="left"
                />
                <span className="text-gray-500">|</span>
                <select
                  value={secondaryRole}
                  onChange={(e) => updateSecondaryRole(e.target.value)}
                  className="bg-transparent text-emerald-300 font-medium text-[11px] focus:outline-none cursor-pointer max-w-[125px] truncate"
                  title={t('chat.coderChat.ui.role2Tooltip')}
                >
                  {CODING_ROLES.map((r) => (
                    <option key={r.id} value={r.id} className="bg-ide-panel text-white">
                      {r.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Ask Before Coder Handover Toggle */}
                <label
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ide-card/80 border border-ide-border hover:border-blue-500/40 text-[11px] text-gray-300 hover:text-white cursor-pointer select-none transition-colors shrink-0"
                  title={t('chat.coderChat.ui.askBeforeCoderTooltip')}
                >
                  <input
                    type="checkbox"
                    checked={askBeforeCoder}
                    onChange={(e) => {
                      setAskBeforeCoder(e.target.checked);
                      try {
                        localStorage.setItem('vibe_ask_before_coder', String(e.target.checked));
                      } catch {}
                    }}
                    className="w-3 h-3 rounded accent-blue-600 cursor-pointer"
                  />
                  <span className="flex items-center gap-1 font-medium text-blue-300">
                    <span>{t('chat.coderChat.ui.askBeforeCoderLabel')}</span>
                  </span>
                </label>

                {/* Zero-Retention Toggle */}
                <label
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer select-none transition-colors shrink-0 ${
                    zeroRetentionOnly
                      ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                      : 'bg-ide-card/80 border-ide-border hover:border-emerald-500/40 text-gray-300 hover:text-white'
                  }`}
                  title={t('chat.coderChat.ui.zeroRetentionTooltip')}
                >
                  <input
                    type="checkbox"
                    checked={zeroRetentionOnly}
                    onChange={(e) => toggleZeroRetentionOnly(e.target.checked)}
                    className="w-3 h-3 rounded accent-emerald-500 cursor-pointer"
                  />
                  <span className="flex items-center gap-1 font-medium text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t('chat.coderChat.ui.zeroRetentionLabel')}</span>
                  </span>
                </label>

                {/* Auto-Write Toggle */}
                <label
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ide-card/80 border border-ide-border hover:border-purple-500/40 text-[11px] text-gray-300 hover:text-white cursor-pointer select-none transition-colors shrink-0"
                  title={t('chat.coderChat.ui.autoWriteTooltip')}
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
                    <span>{t('chat.coderChat.ui.autoWriteLabel')}</span>
                  </span>
                </label>
              </div>
            </div>
          </div>
        )}

        {/* Mode 3: Parallel Mode */}
        {codingMode === 'parallel' && (
          <div className="flex flex-col gap-1.5 pt-0.5">
            {/* Row 1: EP 1 Slot */}
            <div className="flex items-center gap-1.5 bg-ide-card/90 border border-purple-500/40 rounded-lg px-2 py-1 text-[11px] self-start min-w-0">
              <span className="text-[10px] font-bold text-purple-400 px-1 py-0.2 rounded bg-purple-500/15 shrink-0">{t('chat.coderChat.ui.ep1Badge')}</span>
              <select
                value={primaryEndpointId}
                onChange={(e) => handleEndpointChange('primary', e.target.value)}
                className="bg-transparent text-purple-300 font-semibold text-[11px] focus:outline-none cursor-pointer max-w-[130px] truncate border-r border-ide-border pr-1.5"
                title={t('chat.coderChat.ui.firstEndpointTooltip')}
              >
                {connectedEndpoints.length === 0 && (
                  <option value="" className="bg-ide-panel text-gray-400">
                    {t('chat.coderChat.ui.noApiConnected')}
                  </option>
                )}
                {connectedEndpoints.map((ep) => (
                  <option key={ep.id} value={ep.id} className="bg-ide-panel text-white">
                    {ep.name}
                  </option>
                ))}
                <option value="__open_settings__" className="bg-ide-subpanel text-purple-300">
                  {t('chat.coderChat.ui.connectProviderOption')}
                </option>
              </select>
              <ModelSelect
                value={primaryModel}
                onChange={updatePrimaryModel}
                models={primaryChatModels}
                title={t('chat.coderChat.ui.model1Tooltip', { model: primaryModel })}
                buttonClassName="bg-transparent hover:bg-purple-500/10 text-white font-mono text-[11px] px-1.5 py-0.5 rounded max-w-[290px] sm:max-w-[360px]"
                showPrice={true}
                align="left"
              />
            </div>

            {/* Row 2: EP 2 Slot + Auto-Write + Filter */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 bg-ide-card/90 border border-teal-500/40 rounded-lg px-2 py-1 text-[11px] min-w-0">
                <span className="text-[10px] font-bold text-teal-400 px-1 py-0.2 rounded bg-teal-500/15 shrink-0">{t('chat.coderChat.ui.ep2Badge')}</span>
                <select
                  value={secondaryEndpointId}
                  onChange={(e) => handleEndpointChange('secondary', e.target.value)}
                  className="bg-transparent text-teal-300 font-semibold text-[11px] focus:outline-none cursor-pointer max-w-[130px] truncate border-r border-ide-border pr-1.5"
                  title={t('chat.coderChat.ui.secondEndpointTooltip')}
                >
                  {connectedEndpoints.length === 0 && (
                    <option value="" className="bg-ide-panel text-gray-400">
                      {t('chat.coderChat.ui.noApiConnected')}
                    </option>
                  )}
                  {connectedEndpoints.map((ep) => (
                    <option key={ep.id} value={ep.id} className="bg-ide-panel text-white">
                      {ep.name}
                    </option>
                  ))}
                  <option value="__open_settings__" className="bg-ide-subpanel text-purple-300">
                    {t('chat.coderChat.ui.connectProviderOption')}
                  </option>
                </select>
                <ModelSelect
                  value={secondaryModel}
                  onChange={updateSecondaryModel}
                  models={secondaryChatModels}
                  title={t('chat.coderChat.ui.model2Tooltip', { model: secondaryModel })}
                  buttonClassName="bg-transparent hover:bg-teal-500/10 text-white font-mono text-[11px] px-1.5 py-0.5 rounded max-w-[290px] sm:max-w-[360px]"
                  showPrice={true}
                  align="left"
                />
              </div>

              {/* Zero-Retention Toggle */}
              <label
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer select-none transition-colors shrink-0 ${
                  zeroRetentionOnly
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300'
                    : 'bg-ide-card/80 border-ide-border hover:border-emerald-500/40 text-gray-300 hover:text-white'
                }`}
                title={t('chat.coderChat.ui.zeroRetentionTooltip')}
              >
                <input
                  type="checkbox"
                  checked={zeroRetentionOnly}
                  onChange={(e) => toggleZeroRetentionOnly(e.target.checked)}
                  className="w-3 h-3 rounded accent-emerald-500 cursor-pointer"
                />
                <span className="flex items-center gap-1 font-medium text-emerald-400">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('chat.coderChat.ui.zeroRetentionLabel')}</span>
                </span>
              </label>

              {/* Auto-Write Toggle */}
              <label
                className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ide-card/80 border border-ide-border hover:border-purple-500/40 text-[11px] text-gray-300 hover:text-white cursor-pointer select-none transition-colors shrink-0"
                title={t('chat.coderChat.ui.autoWriteTooltip')}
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
                  <span>{t('chat.coderChat.ui.autoWriteLabel')}</span>
                </span>
              </label>

              {/* Censorship Toggle */}
              {updateCensorshipEnabled && (
                <button
                  type="button"
                  onClick={() => updateCensorshipEnabled(!censorshipEnabled)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer select-none transition-all shrink-0 ${
                    censorshipEnabled
                      ? 'bg-amber-950/40 border-amber-800/60 text-amber-300 hover:bg-amber-900/50'
                      : 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300 hover:bg-emerald-900/50'
                  }`}
                  title={
                    censorshipEnabled
                      ? t('chat.coderChat.ui.censorshipOnTooltip')
                      : t('chat.coderChat.ui.censorshipOffTooltip')
                  }
                >
                  {censorshipEnabled ? (
                    <Shield className="w-3 h-3 text-amber-400" />
                  ) : (
                    <ShieldOff className="w-3 h-3 text-emerald-400" />
                  )}
                  <span>{t('chat.coderChat.ui.censorshipLabel')} <strong>{censorshipEnabled ? t('chat.coderChat.ui.censorshipOn') : t('chat.coderChat.ui.censorshipOff')}</strong></span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Message History */}
      <div 
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-3 space-y-3 select-text"
      >
        {messages.length === 0 && (
          <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center p-6 text-gray-500 select-none animate-fade-in">
            <Sparkles className="w-8 h-8 text-purple-400/40 mb-2" />
            <p className="text-xs text-gray-400 font-medium">{t('chat.coderChat.ui.emptyTitle')}</p>
            <p className="text-[11px] text-gray-500 mt-1 max-w-xs">
              {t('chat.coderChat.ui.emptySubtitle')}
            </p>
          </div>
        )}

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
                        {msg.roleBadge || msg.roleTitle || t('chat.coderChat.ui.aiAssistantFallback')}
                      </span>
                      {msg.endpointName && (
                        <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-ide-card text-gray-300 border border-ide-border shrink-0 flex items-center gap-1">
                          <span className="text-[9px]">🌐</span> {msg.endpointName}
                        </span>
                      )}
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
                        title={t('chat.coderChat.ui.copyMessageTooltip')}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>{t('chat.coderChat.ui.copiedBtn')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>{t('chat.coderChat.ui.copyBtn')}</span>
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
                        title={t('chat.coderChat.ui.copyMessageTooltip')}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-2.5 h-2.5 text-emerald-300" />
                            <span>{t('chat.coderChat.ui.copiedBtn')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-2.5 h-2.5" />
                            <span>{t('chat.coderChat.ui.copyBtn')}</span>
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
                      {msg.model ? t('chat.coderChat.ui.modelResponding', { model: msg.model }) : t('chat.coderChat.ui.generatingResponse')}
                    </span>
                  </div>
                )}

                {/* Fallback if finished without text */}
                {!isUser && !msg.content && !msg.reasoning && !(Array.isArray(msg.toolCalls) && msg.toolCalls.length > 0) && !isGeneratingChat && (
                  <span className="text-gray-400 italic text-[11px] select-none">
                    {msg.model ? t('chat.coderChat.ui.noResponseFromModel', { model: msg.model }) : t('chat.coderChat.ui.noResponseGeneric')}
                  </span>
                )}

                {/* Model answered with prose only – no file, no tool call, no code */}
                {!isUser && msg.content && msg.noActionableOutput && !isGeneratingChat && (
                  <div className="mt-2 flex items-start gap-2 p-2 rounded-lg bg-amber-950/40 border border-amber-500/40 text-[11px] text-amber-200 select-none">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <span>{t('chat.coderChat.ui.noActionableOutput')}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setInput(t('chat.coderChat.prompts.actionNudge'));
                          textareaRef.current?.focus();
                        }}
                        className="ml-2 underline hover:text-amber-100 cursor-pointer"
                      >
                        {t('chat.coderChat.ui.noActionableOutputRetry')}
                      </button>
                    </div>
                  </div>
                )}

                {/* Message Content: User plain text or Assistant with Agent File Cards */}
                {isUser ? (
                  <div className="space-y-1.5">
                    {Array.isArray(msg.images) && msg.images.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {msg.images.map((imgUrl, imgIdx) => (
                          <img
                            key={imgIdx}
                            src={imgUrl}
                            alt={`Attachment ${imgIdx + 1}`}
                            className="max-h-40 max-w-[200px] rounded-lg border border-white/20 object-cover"
                          />
                        ))}
                      </div>
                    )}
                    {msg.content && <FormattedContent text={msg.content} />}
                  </div>
                ) : (
                  <AssistantMessageBody
                    message={msg}
                    msgId={msgId}
                    rootHandle={rootHandle}
                    onOpenFolder={handleOpenFolder}
                    onSaveSingleFile={handleSaveSingleFile}
                    onSaveAllFiles={handleSaveAllFiles}
                    onUndoSingleFile={handleUndoSingleFile}
                    onUndoAllChanges={handleUndoAllMessageChanges}
                    onOpenFile={openFileByPath}
                    fileSaveStatuses={fileSaveStatuses}
                    fileErrors={fileErrors}
                    activeFilePath={activeFilePath}
                    fileTree={fileTree}
                    isStreaming={isGeneratingChat && idx === messages.length - 1}
                  />
                )}

                {/* Handover Choice Card for Architect -> Coder */}
                {!isUser && msg.awaitingCoderConfirmation && (
                  <div className="mt-3 p-3 rounded-xl bg-gradient-to-r from-blue-950/60 via-[#0e1329] to-indigo-950/50 border border-blue-500/40 shadow-xl select-none">
                    <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shadow-inner">
                          <Sparkles className="w-3.5 h-3.5 text-blue-300" />
                        </div>
                        <div className="text-xs font-semibold text-white flex items-center gap-1.5 flex-wrap">
                          <span>{t('chat.coderChat.ui.handoverTitle')}</span>
                          <span className="text-[10px] text-blue-300 bg-blue-500/20 border border-blue-500/30 px-2 py-0.5 rounded-full font-sans font-medium">
                            {t('chat.coderChat.ui.handoverInteractiveBadge')}
                          </span>
                        </div>
                      </div>
                    </div>

                    <p className="text-[11.5px] text-gray-300 leading-relaxed mb-3">
                      {t('chat.coderChat.ui.handoverBody', { model: msg.handoverData?.m2 || secondaryModel || 'Coder' })}
                    </p>

                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => executeCoderPhase(msg.handoverData || pendingCoderHandover)}
                        disabled={isGeneratingChat}
                        className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-950/50 hover:shadow-emerald-900/40 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                        title={t('chat.coderChat.ui.startCoderTooltip')}
                      >
                        <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                        <span>{t('chat.coderChat.ui.startCoderBtn')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (textareaRef.current) {
                            textareaRef.current.focus();
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-ide-card hover:bg-ide-subpanel text-blue-200 hover:text-white border border-blue-500/40 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
                        title={t('chat.coderChat.ui.askArchitectTooltip')}
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
                        <span>{t('chat.coderChat.ui.askArchitectBtn')}</span>
                      </button>
                    </div>
                  </div>
                )}

                {!isUser && msg.coderStarted && (
                  <div className="mt-2.5 px-2.5 py-1 rounded-md bg-emerald-950/40 border border-emerald-500/30 text-[10.5px] text-emerald-300 flex items-center gap-1.5 font-sans select-none">
                    <Check className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
                    <span>{t('chat.coderChat.ui.handoverExecutedBanner')}</span>
                  </div>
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
              <Sparkles className="w-3 h-3" /> {t('chat.coderChat.ui.pluginCommandsLabel')}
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

        {attachedImages.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-2 p-2 rounded-lg bg-ide-card border border-ide-border">
            {attachedImages.map((imgUrl, idx) => (
              <div key={idx} className="relative group">
                <img
                  src={imgUrl}
                  alt={`Preview ${idx + 1}`}
                  className="w-14 h-14 object-cover rounded-md border border-ide-border"
                />
                <button
                  type="button"
                  onClick={() => setAttachedImages(prev => prev.filter((_, i) => i !== idx))}
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 shadow"
                  title={t('chat.coderChat.ui.removeImageTooltip', { defaultValue: 'Bild entfernen' })}
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {isVisionBlocked && (
          <div className="mb-2 px-2.5 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-200 text-[11px] flex items-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{t('chat.coderChat.ui.visionRequiredWarning', { defaultValue: 'Das ausgewählte Modell unterstützt kein Vision. Bitte wähle ein Vision-fähiges Modell.' })}</span>
          </div>
        )}

        <div className="relative rounded-lg bg-ide-card border border-ide-border focus-within:border-ide-accent transition-colors">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              handleImageFiles(e.target.files);
              e.target.value = '';
            }}
          />
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onPaste={handlePaste}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={t('chat.coderChat.ui.inputPlaceholder')}
            rows={2}
            className="w-full bg-transparent p-2 text-xs text-white placeholder-gray-500 resize-none focus:outline-none"
          />

          <div className="flex items-center justify-between px-2 pb-1.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="p-1 rounded hover:bg-ide-border/60 text-gray-400 hover:text-white transition-colors"
                title={t('chat.coderChat.ui.attachImageTooltip', { defaultValue: 'Bild importieren (oder Strg+V)' })}
              >
                <ImagePlus className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] text-gray-500 font-mono">
                {t('chat.coderChat.ui.footerHint')}
              </span>
            </div>

            {isGeneratingChat ? (
              <button
                type="button"
                onClick={handleStop}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-red-600/80 hover:bg-red-600 text-white text-xs font-medium transition-colors"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>{t('chat.coderChat.ui.stopBtn')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={(!input.trim() && attachedImages.length === 0) || isVisionBlocked}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                  (input.trim() || attachedImages.length > 0) && !isVisionBlocked
                    ? 'bg-ide-accent hover:bg-ide-accentHover text-white shadow-sm'
                    : 'bg-ide-border text-gray-500 cursor-not-allowed'
                }`}
              >
                <Send className="w-3 h-3" />
                <span>{t('chat.coderChat.ui.sendBtn')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
