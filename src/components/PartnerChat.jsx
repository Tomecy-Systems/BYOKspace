import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
import { useTranslation } from '../context/I18nContext';
import { t as i18nT } from '../i18n';
import { streamChatCompletion, isVisionCapableModel } from '../utils/api';
import { readImageFileAsDataUrl, extractClipboardImages } from '../utils/imageAttachment';
import { buildWebSearchContextPrompt } from '../utils/webSearch';
import { pluginBus } from '../plugins/pluginBus';
import { readAllProjectFiles } from '../utils/fileSystem';
import ModelSelect from './ModelSelect';
import { isWorkflowJson, parseN8nWorkflow } from '../plugins/workflow-hub/adapters/n8nAdapter';
import {
  Send,
  Square,
  Trash2,
  Copy,
  Check,
  Bot,
  User,
  Sparkles,
  Download,
  Plus,
  MessageSquare,
  FolderOpen,
  Folder,
  Loader2,
  Clock,
  Edit2,
  X,
  BrainCircuit,
  ImagePlus,
  AlertTriangle,
  Lightbulb,
  ShieldAlert,
  ShieldCheck,
  Compass,
  ArrowRight,
  Globe,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Layers,
  Zap
} from 'lucide-react';

export function getEffectivePartnerMasterPrompt(settings = {}, lang = null) {
  const currentPrompts = settings?.partnerMasterPrompts || {};
  if (lang && currentPrompts[lang]?.trim()) {
    return currentPrompts[lang].trim();
  }
  // Try current active language in localStorage if lang not specified
  try {
    const activeLang = lang || (typeof window !== 'undefined' ? (localStorage.getItem('byokspace_language') || localStorage.getItem('mosaicoder_language')) : null) || 'en';
    if (currentPrompts[activeLang]?.trim()) {
      return currentPrompts[activeLang].trim();
    }
  } catch {}
  return i18nT('chat.partner.masterPrompt', {}, lang);
}

export const PARTNER_MASTER_PROMPT = i18nT('chat.partner.masterPrompt');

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

function WorkflowTemplateCard({ code, onTransfer }) {
  const { t } = useTranslation();
  const [transferred, setTransferred] = useState(false);
  const parsed = useMemo(() => {
    try {
      return parseN8nWorkflow(code);
    } catch {
      return null;
    }
  }, [code]);

  if (!parsed || !parsed.nodes || parsed.nodes.length === 0) return null;

  const handleTransfer = () => {
    if (onTransfer) {
      onTransfer(code);
    } else {
      pluginBus.emit('workflow:requestTransfer', code);
    }
    setTransferred(true);
    setTimeout(() => setTransferred(false), 3000);
  };

  return (
    <div className="my-2 p-3 rounded-xl bg-gradient-to-r from-emerald-950/40 via-ide-card to-teal-950/30 border border-emerald-500/40 shadow-lg select-none">
      <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center justify-center shadow-inner">
            <Zap className="w-4 h-4 fill-emerald-400" />
          </div>
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>{parsed.name || t('chat.partner.workflowCard.fallbackTitle')}</span>
              <span className="text-[9.5px] text-emerald-300 bg-emerald-500/20 border border-emerald-500/30 px-1.5 py-0.2 rounded font-sans font-medium">
                {t('chat.partner.workflowCard.badge')}
              </span>
            </div>
            <span className="text-[10.5px] text-gray-400 font-mono">
              {t('chat.partner.workflowCard.nodesEdgesStats', { nodes: parsed.nodes.length, edges: parsed.edges.length })}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleTransfer}
          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-950/50 hover:shadow-emerald-900/40 transition-all cursor-pointer active:scale-95"
          title={t('chat.partner.workflowCard.openStudioTooltip')}
        >
          {transferred ? (
            <>
              <Check className="w-3.5 h-3.5 text-white" />
              <span>{t('chat.partner.workflowCard.transferredBtn')}</span>
            </>
          ) : (
            <>
              <Zap className="w-3.5 h-3.5 fill-white" />
              <span>{t('chat.partner.workflowCard.transferBtn')}</span>
            </>
          )}
        </button>
      </div>

      {/* Sequence pill list */}
      <div className="flex items-center gap-1.5 flex-wrap py-1.5 px-2.5 rounded-lg bg-black/40 border border-ide-border/50 text-[10.5px] text-gray-300 font-mono">
        {parsed.nodes.slice(0, 5).map((node, idx) => (
          <React.Fragment key={node.id}>
            <span className="text-emerald-300 font-medium">
              {node.data?.label || node.id}
            </span>
            {idx < Math.min(parsed.nodes.length - 1, 4) && (
              <span className="text-gray-500">➔</span>
            )}
          </React.Fragment>
        ))}
        {parsed.nodes.length > 5 && (
          <span className="text-gray-500">{t('chat.partner.workflowCard.moreNodes', { count: parsed.nodes.length - 5 })}</span>
        )}
      </div>
    </div>
  );
}

function CodeBlock({ code, language, onTransferWorkflow }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const [transferred, setTransferred] = useState(false);

  const isWorkflow = useMemo(() => isWorkflowJson(code), [code]);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleTransfer = () => {
    if (onTransferWorkflow) {
      onTransferWorkflow(code);
    } else {
      pluginBus.emit('workflow:requestTransfer', code);
    }
    setTransferred(true);
    setTimeout(() => setTransferred(false), 3000);
  };

  return (
    <div className="my-2.5 rounded-lg bg-[#0d0e14] border border-ide-border overflow-hidden select-text">
      <div className="flex items-center justify-between px-3 py-1 bg-ide-panel border-b border-ide-border text-[11px] text-gray-400 select-none">
        <span className="font-mono text-blue-400">{language || 'code'}</span>
        <div className="flex items-center gap-2">
          {isWorkflow && (
            <button
              type="button"
              onClick={handleTransfer}
              className="hover:text-emerald-300 text-emerald-400 font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              title={t('chat.partner.codeBlock.transferTooltip')}
            >
              {transferred ? (
                <>
                  <Check className="w-3 h-3 text-emerald-300" />
                  <span>{t('chat.partner.codeBlock.transferredShort')}</span>
                </>
              ) : (
                <>
                  <Zap className="w-3 h-3 fill-emerald-400 text-emerald-400" />
                  <span>{t('chat.partner.codeBlock.transferShort')}</span>
                </>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
            title={t('chat.partner.codeBlock.copyTooltip')}
          >
            {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copied ? t('chat.partner.codeBlock.copied') : t('chat.partner.codeBlock.copy')}</span>
          </button>
        </div>
      </div>
      <pre className="p-3 text-xs font-mono text-gray-200 overflow-x-auto whitespace-pre select-text">
        <code className="select-text">{code}</code>
      </pre>
    </div>
  );
}

function renderTextWithLinks(text) {
  if (!text) return null;
  const linkRegex = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>()]+)/g;
  const tokens = text.split(linkRegex);

  return tokens.map((token, idx) => {
    const mdMatch = token.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (mdMatch) {
      return (
        <a
          key={idx}
          href={mdMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sky-400 hover:text-sky-300 underline decoration-sky-500/40 underline-offset-2 inline-flex items-center gap-0.5"
        >
          <span>{mdMatch[1]}</span>
          <ExternalLink className="w-2.5 h-2.5 inline opacity-75" />
        </a>
      );
    }

    if (/^https?:\/\/[^\s<>()]+$/.test(token)) {
      const cleaned = token.replace(/[.,;:!?]+$/, '');
      const trailing = token.slice(cleaned.length);
      return (
        <React.Fragment key={idx}>
          <a
            href={cleaned}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sky-400 hover:text-sky-300 underline decoration-sky-500/40 underline-offset-2 break-all"
          >
            {cleaned}
          </a>
          {trailing}
        </React.Fragment>
      );
    }

    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function FormattedContent({ text, onTransferWorkflow }) {
  if (!text) return null;
  const parts = text.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-2 text-xs leading-relaxed break-words select-text">
      {parts.map((part, i) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const firstLineEnd = part.indexOf('\n');
          const lang = part.slice(3, firstLineEnd).trim();
          const code = part.slice(firstLineEnd + 1, -3);
          const isWf = isWorkflowJson(code);
          return (
            <React.Fragment key={i}>
              {isWf && <WorkflowTemplateCard code={code} onTransfer={onTransferWorkflow} />}
              <CodeBlock key={i} code={code} language={lang} onTransferWorkflow={onTransferWorkflow} />
            </React.Fragment>
          );
        }
        return (
          <p key={i} className="whitespace-pre-wrap select-text">
            {renderTextWithLinks(part)}
          </p>
        );
      })}
    </div>
  );
}

function WebSourcesCard({ sources = [], query = '' }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  if (!Array.isArray(sources) || sources.length === 0) return null;

  return (
    <div className="mt-2.5 rounded-lg bg-sky-950/25 border border-sky-500/30 p-2 select-none">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-medium text-sky-300">
          <Globe className="w-3.5 h-3.5 text-sky-400 flex-shrink-0" />
          <span>{t('chat.partner.webSources.title', { count: sources.length })}</span>
          {query && (
            <span className="text-[10px] text-sky-400/70 truncate max-w-[200px] hidden sm:inline" title={query}>
              · "{query}"
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setExpanded(prev => !prev)}
          className="text-[10px] text-sky-300/80 hover:text-sky-200 flex items-center gap-0.5 px-1.5 py-0.5 rounded hover:bg-sky-500/10 transition-colors cursor-pointer"
        >
          <span>{expanded ? t('chat.partner.webSources.compact') : t('chat.partner.webSources.details')}</span>
          {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
        </button>
      </div>

      {!expanded ? (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {sources.map((src, idx) => (
            <a
              key={idx}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              title={`${src.title}\n${src.url}`}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0b1324] hover:bg-sky-900/40 border border-sky-500/25 hover:border-sky-400/50 text-[10.5px] text-sky-200 transition-colors max-w-[220px]"
            >
              <span className="text-sky-400 font-mono text-[9.5px]">[{idx + 1}]</span>
              <span className="truncate">{src.domain || src.title}</span>
              <ExternalLink className="w-2.5 h-2.5 text-sky-400/70 flex-shrink-0" />
            </a>
          ))}
        </div>
      ) : (
        <div className="mt-2 space-y-1.5">
          {sources.map((src, idx) => (
            <a
              key={idx}
              href={src.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block p-2 rounded-md bg-[#0b1324]/90 hover:bg-sky-950/50 border border-sky-500/20 hover:border-sky-400/40 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-sky-200 truncate">
                  [{idx + 1}] {src.title}
                </span>
                <ExternalLink className="w-3 h-3 text-sky-400 flex-shrink-0" />
              </div>
              <div className="text-[10px] text-sky-400/80 font-mono truncate mt-0.5">{src.url}</div>
              {src.snippet && (
                <p className="text-[10.5px] text-gray-300/90 mt-1 line-clamp-2 leading-snug">
                  {src.snippet}
                </p>
              )}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PartnerChat() {
  const {
    endpoints,
    settings,
    primaryEndpointId,
    getEffectiveEndpointConfig,
    getEndpointChatModels,
    primaryChatModels,
    rootHandle,
    pendingStoredHandle,
    restorePendingDirectoryHandle,
    handleOpenFolder,
    fileTree,
    projectName,
    partnerChatSessions,
    activePartnerChatId,
    activePartnerChat,
    partnerMessages,
    setPartnerMessages,
    createNewPartnerChat,
    switchPartnerChat,
    renamePartnerChat,
    deletePartnerChat,
    clearCurrentPartnerChat,
    partnerEndpointId,
    setPartnerEndpointId,
    partnerModel,
    setPartnerModel,
    partnerReadAccess,
    setPartnerReadAccess,
    zeroRetentionOnly,
    toggleZeroRetentionOnly,
    setAppMode,
    appMode
  } = useApp();

  const {
    t,
    tData,
    formatRelativeTime
  } = useTranslation();

  const {
    getInjectedPromptContext,
    webSearchProviders,
    runWebSearch,
    slashCommands,
    executeSlashCommand,
    stageTabs,
    setActiveStageTabId
  } = usePlugins();

  const handleTransferToWorkflow = useCallback((workflowOrJson) => {
    try {
      let parsed = null;
      if (typeof workflowOrJson === 'string') {
        parsed = parseN8nWorkflow(workflowOrJson);
      } else if (typeof workflowOrJson === 'object' && workflowOrJson !== null) {
        parsed = (workflowOrJson.connections || workflowOrJson.edges)
          ? parseN8nWorkflow(workflowOrJson)
          : workflowOrJson;
      }

      if (!parsed || !parsed.nodes || parsed.nodes.length === 0) {
        throw new Error(t('chat.partner.errors.noValidWorkflowNodes'));
      }

      // 1. Store in LocalStorage for persistent handover
      try {
        localStorage.setItem('vibe_pending_workflow', JSON.stringify(parsed));
      } catch (err) {
        console.warn('LocalStorage save failed:', err);
      }

      // 2. Emit live event via PluginEventBus
      pluginBus.emit('workflow:import', parsed);

      // 3. Switch stage tab to Workflows
      if (appMode === 'settings') {
        setAppMode('code');
      }

      const workflowTab = stageTabs?.find(
        (tab) => tab.rawId === 'workflows' || tab.id === 'com.byokspace.workflow-hub:workflows' || tab.id === 'com.mosaicoder.workflow-hub:workflows' || tab.id?.includes('workflow')
      );
      if (workflowTab) {
        setActiveStageTabId(workflowTab.id);
      } else {
        setActiveStageTabId('com.byokspace.workflow-hub:workflows');
      }

      return { success: true, name: parsed.name, count: parsed.nodes.length };
    } catch (err) {
      console.error('[PartnerChat] Workflow transfer error:', err);
      alert(t('chat.partner.errors.transferFailed', { error: err.message }));
      return { success: false, error: err.message };
    }
  }, [stageTabs, setActiveStageTabId, appMode, setAppMode, t]);

  useEffect(() => {
    const unsubTransfer = pluginBus.on('workflow:requestTransfer', (data) => {
      if (data) {
        handleTransferToWorkflow(data);
      }
    });

    // Workflow-Nachrichten aus dem Workflow Hub empfangen & im Chat anzeigen
    const unsubChatMessage = pluginBus.on('chat:incomingMessage', (msgData) => {
      if (msgData?.text) {
        setPartnerMessages((prev) => [
          ...prev,
          {
            id: `wf_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
            role: 'assistant',
            isWorkflowMessage: true,
            workflowSender: msgData.sender || 'Workflow Bot',
            model: msgData.workflowTitle || 'VibeFlow',
            roleBadge: 'Workflow',
            content: msgData.text,
            timestamp: msgData.timestamp || new Date().toISOString()
          }
        ]);
      }
    });

    return () => {
      unsubTransfer?.();
      unsubChatMessage?.();
    };
  }, [handleTransferToWorkflow]);

  const hasWebSearchPlugin = Array.isArray(webSearchProviders) && webSearchProviders.length > 0;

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
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSearchingWeb, setIsSearchingWeb] = useState(false);
  const [webSearchEnabled, setWebSearchEnabled] = useState(() => {
    try {
      return localStorage.getItem('vibe_partner_websearch') === 'true';
    } catch {
      return false;
    }
  });

  const toggleWebSearch = () => {
    setWebSearchEnabled(prev => {
      const next = !prev;
      try {
        localStorage.setItem('vibe_partner_websearch', String(next));
      } catch {}
      return next;
    });
  };
  const [copiedMessageIdx, setCopiedMessageIdx] = useState(null);
  const [copiedChatHistory, setCopiedChatHistory] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState(null);
  const [editSessionTitle, setEditSessionTitle] = useState('');
  const abortControllerRef = useRef(null);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const shouldAutoScrollRef = useRef(true);
  const textareaRef = useRef(null);
  const historyDropdownRef = useRef(null);

  // Filter connected endpoints
  const connectedEndpoints = useMemo(() => {
    const list = (endpoints || []).filter(Boolean);
    const connected = list.filter(ep => isEndpointConnected(ep, settings));
    return connected.length > 0 ? connected : list;
  }, [endpoints, settings]);

  const activeEpConfig = useMemo(() => {
    return getEffectiveEndpointConfig(partnerEndpointId || primaryEndpointId);
  }, [partnerEndpointId, primaryEndpointId, getEffectiveEndpointConfig]);

  const availableModels = useMemo(() => {
    return getEndpointChatModels(partnerEndpointId || primaryEndpointId) || primaryChatModels || [];
  }, [partnerEndpointId, primaryEndpointId, getEndpointChatModels, primaryChatModels]);

  const effectiveHandle = rootHandle || pendingStoredHandle;

  // Count files in fileTree for status badge
  const totalFilesCount = useMemo(() => {
    let count = 0;
    const countNodes = (nodes) => {
      if (!Array.isArray(nodes)) return;
      for (const n of nodes) {
        if (n.kind === 'file') count++;
        if (n.children) countNodes(n.children);
      }
    };
    countNodes(fileTree);
    return count;
  }, [fileTree]);

  const handleScroll = (e) => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    const isAtBottom = scrollHeight - scrollTop - clientHeight <= 100;
    shouldAutoScrollRef.current = isAtBottom;
  };

  useEffect(() => {
    if (shouldAutoScrollRef.current) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [partnerMessages]);

  // Click outside to close history dropdown
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (historyDropdownRef.current && !historyDropdownRef.current.contains(e.target)) {
        setIsHistoryOpen(false);
      }
    };
    if (isHistoryOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isHistoryOpen]);

  const handleCopyMessage = (content, idx) => {
    if (!content) return;
    navigator.clipboard.writeText(content);
    setCopiedMessageIdx(idx);
    setTimeout(() => setCopiedMessageIdx(null), 2000);
  };

  const handleExportChat = () => {
    if (!partnerMessages || partnerMessages.length === 0) return;
    const content = partnerMessages
      .map(m => `### ${m.role === 'user' ? t('chat.partner.ui.exportUserHeading') : t('chat.partner.ui.exportPartnerHeading')} (${m.timestamp || ''})\n\n${m.content || ''}\n`)
      .join('\n---\n\n');
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `byokspace-chat-${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleCopyChatHistory = async () => {
    if (!partnerMessages || partnerMessages.length === 0) return;
    const content = partnerMessages
      .map(m => `### ${m.role === 'user' ? t('chat.partner.ui.exportUserHeading') : t('chat.partner.ui.exportPartnerHeading')} (${m.timestamp || ''})\n\n${m.content || ''}`)
      .join('\n\n---\n\n');
    try {
      await navigator.clipboard.writeText(content);
      setCopiedChatHistory(true);
      setTimeout(() => setCopiedChatHistory(false), 2000);
    } catch (error) {
      console.warn('[PartnerChat] Could not copy chat history:', error);
    }
  };

  const handleClear = () => {
    if (confirm(t('chat.partner.errors.confirmClear'))) {
      clearCurrentPartnerChat();
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    setIsSearchingWeb(false);
    setIsGenerating(false);
  };

  const [attachedImages, setAttachedImages] = useState([]);
  const imageInputRef = useRef(null);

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

  const currentPartnerModelId = partnerModel || activeEpConfig?.defaultModel || '';
  const currentPartnerModelObj = availableModels?.find(m => m.id === currentPartnerModelId) || currentPartnerModelId;
  const isCurrentModelVision = isVisionCapableModel(currentPartnerModelObj);
  const isVisionBlocked = attachedImages.length > 0 && !isCurrentModelVision;

  const handleSend = async (forcedText) => {
    const textToSend = typeof forcedText === 'string' ? forcedText.trim() : input.trim();
    if ((!textToSend && attachedImages.length === 0) || isGenerating || isVisionBlocked) return;
    const imagesToSend = typeof forcedText === 'string' ? [] : [...attachedImages];

    // Check for registered Plugin Slash Commands (e.g. /websearch)
    if (textToSend.startsWith('/')) {
      const match = textToSend.match(/^\/([a-zA-Z0-9_-]+)(?:\s+([\s\S]*))?$/);
      if (match) {
        const cmdName = match[1].toLowerCase();
        const cmdArgs = (match[2] || '').trim();
        if (slashCommands[cmdName]) {
          shouldAutoScrollRef.current = true;
          setInput('');
          setPartnerMessages(prev => [
            ...prev,
            { role: 'user', content: textToSend, timestamp: new Date().toLocaleTimeString() }
          ]);
          try {
            const result = await executeSlashCommand(cmdName, cmdArgs);
            setPartnerMessages(prev => [
              ...prev,
              {
                id: `partner_cmd_${Date.now()}`,
                role: 'assistant',
                roleBadge: `Plugin /${cmdName}`,
                roleColor: 'text-sky-300 border-sky-500/30 bg-sky-500/10',
                content: result || t('chat.partner.errors.slashCommandSuccess', { name: cmdName }),
                timestamp: new Date().toLocaleTimeString()
              }
            ]);
          } catch (cmdErr) {
            setPartnerMessages(prev => [
              ...prev,
              {
                id: `partner_cmd_err_${Date.now()}`,
                role: 'assistant',
                content: t('chat.partner.errors.slashCommandError', { name: cmdName, error: cmdErr.message }),
                timestamp: new Date().toLocaleTimeString()
              }
            ]);
          }
          return;
        }
      }
    }

    if ((endpoints || []).length === 0) {
      alert(t('chat.partner.errors.noProviderConnected'));
      setAppMode('settings');
      return;
    }

    shouldAutoScrollRef.current = true;
    setInput('');
    setIsGenerating(true);
    abortControllerRef.current = new AbortController();
    pluginBus.emit('chat:beforeSend', { text: textToSend, mode: 'partner', role: 'partner' });

    const newMessages = [
      ...partnerMessages,
      {
        role: 'user',
        content: textToSend,
        ...(imagesToSend.length > 0 ? { images: imagesToSend } : {}),
        timestamp: new Date().toLocaleTimeString()
      }
    ];
    setPartnerMessages(newMessages);
    if (imagesToSend.length > 0) setAttachedImages([]);

    const m = partnerModel || activeEpConfig.defaultModel || 'gpt-5-2';
    const assistantMsgId = `partner_${Date.now()}`;

    setPartnerMessages(prev => [
      ...prev,
      {
        id: assistantMsgId,
        role: 'assistant',
        model: m,
        endpointName: activeEpConfig.name,
        roleBadge: t('chat.partner.ui.roleBadgeFallback'),
        roleColor: 'text-blue-300 border-blue-500/30 bg-blue-500/10',
        content: '',
        timestamp: new Date().toLocaleTimeString()
      }
    ]);

    let accumulatedOutput = '';

    try {
      // Optional: Model-agnostic Live Web Search via active Websearch Plugin
      let webSearchContext = '';
      if (hasWebSearchPlugin && webSearchEnabled) {
        setIsSearchingWeb(true);
        try {
          const searchRes = await runWebSearch(textToSend, {
            maxResults: 5,
            signal: abortControllerRef.current.signal
          });
          if (searchRes?.results?.length > 0) {
            webSearchContext = buildWebSearchContextPrompt(searchRes.query, searchRes.results);
            setPartnerMessages(prev =>
              prev.map(item =>
                item.id === assistantMsgId
                  ? { ...item, webSources: searchRes.results, webSearchQuery: searchRes.query }
                  : item
              )
            );
          }
        } catch (searchErr) {
          if (searchErr.name === 'AbortError') throw searchErr;
          console.warn('[PartnerChat WebSearch] Live search failed, proceeding without web context:', searchErr);
        } finally {
          setIsSearchingWeb(false);
        }
      }

      let currentHandle = rootHandle;
      if (!currentHandle && pendingStoredHandle) {
        try {
          currentHandle = await restorePendingDirectoryHandle();
        } catch (err) {
          console.debug('Failed to restore directory handle:', err);
        }
      }

      // Read workspace files ONLY if partnerReadAccess is true and folder is open
      let workspaceFilesSnippet = '';
      if (partnerReadAccess && currentHandle && fileTree && fileTree.length > 0) {
        try {
          workspaceFilesSnippet = await readAllProjectFiles(currentHandle, fileTree);
        } catch (rfErr) {
          console.warn('[PartnerChat] Could not read workspace files:', rfErr);
        }
      }

      // Format list of workspace files
      let filesListStr = '';
      if (partnerReadAccess) {
        const extractPaths = (nodes, prefix = '') => {
          const list = [];
          for (const n of (nodes || [])) {
            const full = prefix ? `${prefix}/${n.name}` : n.name;
            if (n.kind === 'file') list.push(full);
            if (n.children) list.push(...extractPaths(n.children, full));
          }
          return list;
        };
        const allPaths = extractPaths(fileTree);
        if (allPaths.length > 0) {
          filesListStr = allPaths.slice(0, 80).map(p => `- ${p}`).join('\n');
          if (allPaths.length > 80) filesListStr += t('chat.partner.workspaceContext.moreFiles', { count: allPaths.length - 80 });
        }
      }

      const workspaceContext = partnerReadAccess
        ? [
            t('chat.partner.workspaceContext.header'),
            t('chat.partner.workspaceContext.projectName', { name: projectName || t('chat.partner.workspaceContext.unnamed') }),
            currentHandle ? t('chat.partner.workspaceContext.folderOpenedYes') : t('chat.partner.workspaceContext.folderOpenedNo'),
            filesListStr ? t('chat.partner.workspaceContext.existingFiles', { files: filesListStr }) : t('chat.partner.workspaceContext.noFilesListed'),
            workspaceFilesSnippet ? t('chat.partner.workspaceContext.sharedContentsHeader', { content: workspaceFilesSnippet }) : ''
          ].filter(Boolean).join('\n')
        : [
            t('chat.partner.workspaceContext.header'),
            t('chat.partner.workspaceContext.projectName', { name: projectName || t('chat.partner.workspaceContext.unnamed') }),
            t('chat.partner.workspaceContext.readDisabled'),
            t('chat.partner.workspaceContext.noReadAccessNote')
          ].join('\n');

      const injectedContext = await getInjectedPromptContext();

      const masterPromptText = getEffectivePartnerMasterPrompt(settings);

      const effectiveSysPrompt = [
        masterPromptText,
        workspaceContext,
        injectedContext ? t('chat.partner.workspaceContext.pluginContextHeader', { context: injectedContext }) : '',
        settings?.sysPrompt ? t('chat.partner.workspaceContext.userInstructionHeader', { prompt: settings.sysPrompt }) : ''
      ].filter(Boolean).join('\n\n---\n\n');

      const chatHistory = newMessages
        .filter(msg => msg && msg.content && typeof msg.content === 'string')
        .map(msg => ({ role: msg.role, content: msg.content }))
        .slice(-12);

      if (webSearchContext && chatHistory.length > 0) {
        const lastIdx = chatHistory.length - 1;
        if (chatHistory[lastIdx].role === 'user') {
          chatHistory[lastIdx] = {
            ...chatHistory[lastIdx],
            content: `${chatHistory[lastIdx].content}\n\n---\n${webSearchContext}`
          };
        }
      }

      await streamChatCompletion({
        messages: chatHistory,
        endpoint: activeEpConfig.endpoint,
        apiKey: activeEpConfig.apiKey,
        model: m,
        sysPrompt: effectiveSysPrompt,
        corsMode: activeEpConfig.corsMode,
        signal: abortControllerRef.current.signal,
        onDelta: (accumulated) => {
          accumulatedOutput = accumulated;
          setPartnerMessages(prev =>
            prev.map(item => (item.id === assistantMsgId ? { ...item, content: accumulated } : item))
          );
        }
      });
      if (accumulatedOutput) {
        pluginBus.emit('ai:response', { content: accumulatedOutput, model: m, role: 'partner' });
      }
    } catch (err) {
      if (!abortControllerRef.current?.signal?.aborted) {
        console.warn('[PartnerChat] Error:', err);
        setPartnerMessages(prev =>
          prev.map(item =>
            item.id === assistantMsgId
              ? {
                  ...item,
                  content: item.content
                    ? `${item.content}\n\n${t('chat.partner.errors.partialError', { error: err.message })}`
                    : t('chat.partner.errors.fetchError', { endpoint: activeEpConfig.name, error: err.message })
                }
              : item
          )
        );
      }
    } finally {
      setIsSearchingWeb(false);
      setIsGenerating(false);
    }
  };

  const localizedStarters = Array.isArray(tData('chat.partner.starters')) ? tData('chat.partner.starters') : [];
  const starterIcons = [
    <BrainCircuit className="w-4 h-4 text-blue-400" />,
    <ShieldAlert className="w-4 h-4 text-amber-400" />,
    <Compass className="w-4 h-4 text-teal-400" />,
    <Lightbulb className="w-4 h-4 text-purple-400" />
  ];
  const promptStarters = localizedStarters.map((st, idx) => ({
    icon: starterIcons[idx] || <Sparkles className="w-4 h-4 text-blue-400" />,
    title: st.title,
    prompt: st.prompt
  }));

  return (
    <div className="flex-1 flex flex-col h-full bg-ide-panel border-l border-ide-border overflow-hidden">
      {/* Top Bar: Model Selector, File Access Badge, History & Actions */}
      <div className="bg-ide-panel border-b border-ide-border px-3 py-2 flex flex-col gap-2 flex-shrink-0 select-none">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {/* Left: Brand / Mode Header */}
          <div className="flex items-center gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
              <div className="w-5 h-5 rounded-md bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center shadow-sm">
                <BrainCircuit className="w-3.5 h-3.5 text-white" />
              </div>
              <span>{t('chat.partner.ui.brandTitle')}</span>
            </div>

            {/* Endpoint & Model Slot */}
            <div className="flex items-center gap-1.5 bg-ide-card/90 border border-blue-500/30 rounded-lg px-2 py-1 text-[11px] min-w-0">
              <select
                value={partnerEndpointId || primaryEndpointId}
                onChange={(e) => setPartnerEndpointId(e.target.value)}
                className="bg-transparent text-blue-300 font-semibold text-[11px] focus:outline-none cursor-pointer max-w-[130px] truncate border-r border-ide-border pr-1.5"
                title={t('chat.partner.ui.selectEndpointTooltip')}
              >
                {connectedEndpoints.length === 0 ? (
                  <option value="" className="bg-ide-panel text-gray-400">
                    {t('chat.partner.ui.noApiConnected')}
                  </option>
                ) : (
                  connectedEndpoints.map((ep) => (
                    <option key={ep.id} value={ep.id} className="bg-ide-panel text-white">
                      {ep.name}
                    </option>
                  ))
                )}
              </select>

              <ModelSelect
                value={partnerModel}
                onChange={setPartnerModel}
                models={availableModels}
                badge={t('chat.partner.ui.modelBadge')}
                badgeColor="text-blue-400"
                title={t('chat.partner.ui.activeModelTooltip', { model: partnerModel })}
                buttonClassName="bg-transparent hover:bg-blue-500/10 text-white font-mono text-[11px] px-1.5 py-0.5 rounded max-w-[290px] sm:max-w-[360px]"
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
              title={t('chat.partner.ui.zeroRetentionTooltip')}
            >
              <input
                type="checkbox"
                checked={zeroRetentionOnly}
                onChange={(e) => toggleZeroRetentionOnly(e.target.checked)}
                className="w-3.5 h-3.5 rounded bg-ide-panel border-ide-border text-emerald-500 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-emerald-500"
              />
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 flex-shrink-0" />
              <span className="font-medium text-emerald-400">
                {t('chat.partner.ui.zeroRetentionLabel')}
              </span>
            </label>

            {/* Read-Only File System Access Status Pill */}
            {effectiveHandle ? (
              <label
                className={`flex items-center gap-2 px-2.5 py-1 rounded-lg border text-[11px] select-none cursor-pointer transition-colors ${
                  partnerReadAccess
                    ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300 hover:border-emerald-500/60'
                    : 'bg-amber-950/30 border-amber-500/30 text-amber-300 hover:border-amber-500/60'
                }`}
                title={
                  partnerReadAccess
                    ? t('chat.partner.ui.readAccessOnTooltip')
                    : t('chat.partner.ui.readAccessOffTooltip')
                }
              >
                <input
                  type="checkbox"
                  checked={partnerReadAccess}
                  onChange={(e) => setPartnerReadAccess(e.target.checked)}
                  className="w-3.5 h-3.5 rounded bg-ide-panel border-ide-border text-emerald-500 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-emerald-500"
                />
                <Folder className="w-3.5 h-3.5 flex-shrink-0" />
                <span className="font-medium truncate max-w-[170px] sm:max-w-[220px]">
                  {projectName || t('chat.partner.ui.workspaceFallback')} ({t('chat.partner.ui.fileCount', { count: totalFilesCount })})
                </span>
                <span className="text-[10px] font-mono hidden md:inline">
                  {partnerReadAccess ? t('chat.partner.ui.readAccessActive') : t('chat.partner.ui.noReadAccess')}
                </span>
              </label>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleOpenFolder}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-950/30 border border-amber-500/30 hover:border-amber-500/60 text-[11px] text-amber-300 hover:text-white transition-colors cursor-pointer select-none"
                  title={t('chat.partner.ui.openFolderTooltip')}
                >
                  <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t('chat.partner.ui.shareFolderBtn')}</span>
                </button>
                <label
                  className="flex items-center gap-1.5 text-[11px] text-gray-400 select-none cursor-pointer hover:text-gray-200"
                  title={t('chat.partner.ui.toggleReadPermTooltip')}
                >
                  <input
                    type="checkbox"
                    checked={partnerReadAccess}
                    onChange={(e) => setPartnerReadAccess(e.target.checked)}
                    className="w-3.5 h-3.5 rounded accent-blue-500 cursor-pointer"
                  />
                  <span>{partnerReadAccess ? t('chat.partner.ui.readPermissionLabel') : t('chat.partner.ui.noReadAccess').replace('• ', '')}</span>
                </label>
              </div>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => createNewPartnerChat()}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-medium transition-colors shadow-sm cursor-pointer"
              title={t('chat.partner.ui.newChatTooltip')}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('chat.partner.ui.newChatBtn')}</span>
            </button>

            {/* History Dropdown */}
            <div className="relative" ref={historyDropdownRef}>
              <button
                type="button"
                onClick={() => setIsHistoryOpen(prev => !prev)}
                className={`p-1.5 rounded transition-colors flex items-center gap-1 border cursor-pointer ${
                  isHistoryOpen
                    ? 'bg-blue-600/25 text-blue-300 border-blue-500/50 shadow-sm'
                    : 'bg-ide-card/80 text-gray-300 hover:text-blue-300 hover:bg-ide-card border-ide-border'
                }`}
                title={t('chat.partner.ui.historyTooltip')}
              >
                <Clock className="w-3.5 h-3.5" />
              </button>

              {isHistoryOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-80 max-h-96 bg-[#111218] border border-ide-border rounded-xl shadow-2xl z-50 flex flex-col overflow-hidden animate-fade-in select-none">
                  <div className="px-3 py-2 border-b border-ide-border bg-ide-subpanel/60 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                      <Clock className="w-3.5 h-3.5 text-blue-400" />
                      <span>{t('chat.partner.ui.historyTitle', { count: partnerChatSessions.length })}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        createNewPartnerChat();
                        setIsHistoryOpen(false);
                      }}
                      className="text-[10px] text-blue-300 hover:text-white px-2 py-0.5 rounded bg-blue-600/30 hover:bg-blue-600/60 transition-colors flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{t('chat.partner.ui.newBtn')}</span>
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto p-1.5 space-y-1 max-h-72">
                    {partnerChatSessions.map((session) => {
                      const isActive = session.id === activePartnerChatId;
                      const isEditing = editingSessionId === session.id;
                      const msgCount = session.messages?.length || 0;
                      const timeAgo = formatRelativeTime(session.updatedAt || session.createdAt);

                      return (
                        <div
                          key={session.id}
                          onClick={() => {
                            if (!isEditing) {
                              switchPartnerChat(session.id);
                              setIsHistoryOpen(false);
                            }
                          }}
                          className={`group flex items-center justify-between px-2.5 py-2 rounded-lg text-xs cursor-pointer transition-all border ${
                            isActive
                              ? 'bg-blue-600/20 border-blue-500/50 text-white font-medium shadow-sm'
                              : 'border-transparent text-gray-300 hover:bg-ide-card/80 hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate min-w-0 flex-1">
                            {isActive ? (
                              <span className="w-2 h-2 rounded-full bg-blue-400 ring-2 ring-blue-500/30 flex-shrink-0" />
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
                                    if (e.key === 'Enter') {
                                      renamePartnerChat(session.id, editSessionTitle);
                                      setEditingSessionId(null);
                                    }
                                    if (e.key === 'Escape') setEditingSessionId(null);
                                  }}
                                  autoFocus
                                  className="w-full bg-[#0d0e14] border border-blue-500/50 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    renamePartnerChat(session.id, editSessionTitle);
                                    setEditingSessionId(null);
                                  }}
                                  title={t('common.actions.save')}
                                  className="p-1 text-emerald-400 hover:bg-emerald-500/20 rounded"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingSessionId(null);
                                  }}
                                  title={t('common.actions.cancel')}
                                  className="p-1 text-red-400 hover:bg-red-500/20 rounded"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="min-w-0 flex-1">
                                <div className="truncate text-left text-[11.5px] font-medium" title={session.title}>
                                  {session.title || t('chat.partner.ui.partnerChatFallback')}
                                </div>
                                <div className="text-[10px] text-gray-400 font-mono flex items-center gap-1.5">
                                  <span>{t('chat.partner.ui.msgCount', { count: msgCount })}</span>
                                  {timeAgo && <span>• {timeAgo}</span>}
                                </div>
                              </div>
                            )}
                          </div>

                          {!isEditing && (
                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity ml-2 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setEditingSessionId(session.id);
                                  setEditSessionTitle(session.title);
                                }}
                                className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-subpanel transition-colors"
                                title={t('chat.partner.ui.renameChatTooltip')}
                              >
                                <Edit2 className="w-3 h-3" />
                              </button>
                              {partnerChatSessions.length > 1 && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    deletePartnerChat(session.id);
                                  }}
                                  className="p-1 rounded text-gray-400 hover:text-red-400 hover:bg-ide-subpanel transition-colors"
                                  title={t('chat.partner.ui.deleteChatTooltip')}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={handleCopyChatHistory}
              disabled={!partnerMessages?.length}
              className="p-1.5 rounded text-gray-400 hover:text-blue-300 hover:bg-ide-card transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title={copiedChatHistory ? t('chat.partner.ui.copiedHistoryTooltip') : t('chat.partner.ui.copyHistoryTooltip')}
            >
              {copiedChatHistory ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={handleExportChat}
              className="p-1.5 rounded text-gray-400 hover:text-blue-300 hover:bg-ide-card transition-colors cursor-pointer"
              title={t('chat.partner.ui.exportChatTooltip')}
            >
              <Download className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleClear}
              className="p-1.5 rounded text-gray-400 hover:text-red-400 hover:bg-ide-card transition-colors cursor-pointer"
              title={t('chat.partner.ui.clearChatTooltip')}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Message History */}
      <div 
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-3.5 select-text"
      >
        {partnerMessages.map((msg, idx) => {
          const isUser = msg.role === 'user';
          const isCopied = copiedMessageIdx === idx;
          const msgId = msg.id || `msg_${idx}`;

          return (
            <div
              key={msgId}
              className={`flex gap-3 group ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 text-xs shadow-sm select-none ${
                  isUser
                    ? 'bg-blue-600 text-white'
                    : msg.isWorkflowMessage
                    ? 'bg-gradient-to-tr from-purple-900 to-emerald-900 border border-emerald-500/40 text-emerald-300'
                    : 'bg-gradient-to-tr from-indigo-950 to-blue-900 border border-blue-500/40 text-blue-300'
                }`}
              >
                {isUser ? <User className="w-4 h-4" /> : msg.isWorkflowMessage ? <Zap className="w-4 h-4 text-emerald-400" /> : <BrainCircuit className="w-4 h-4 text-blue-300" />}
              </div>

              <div
                className={`max-w-[85%] sm:max-w-[80%] rounded-2xl px-4 py-3 text-xs shadow-md select-text relative transition-all ${
                  isUser
                    ? 'bg-gradient-to-r from-blue-700 to-indigo-700 text-white rounded-tr-sm'
                    : msg.isWorkflowMessage
                    ? 'bg-[#0f121d] border border-purple-500/40 text-gray-200 rounded-tl-sm shadow-purple-950/20'
                    : 'bg-[#10121a] border border-ide-border text-gray-200 rounded-tl-sm'
                }`}
              >
                {!isUser ? (
                  <div className="flex items-center justify-between gap-2 mb-2 select-none border-b border-ide-border/50 pb-1.5">
                    <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                      {msg.isWorkflowMessage ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border text-emerald-300 border-emerald-500/40 bg-emerald-500/10 flex items-center gap-1">
                          <Zap className="w-3 h-3 text-emerald-400" />
                          <span>{t('chat.partner.ui.workflowBadgePrefix', { sender: msg.workflowSender || msg.model })}</span>
                        </span>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full border text-blue-300 border-blue-500/40 bg-blue-500/10">
                          {msg.roleBadge || t('chat.partner.ui.roleBadgeFallback')}
                        </span>
                      )}
                      {msg.endpointName && (
                        <span className="text-[10px] font-medium px-1.5 py-0.2 rounded bg-ide-card text-gray-300 border border-ide-border shrink-0">
                          {msg.endpointName}
                        </span>
                      )}
                      {msg.model && !msg.isWorkflowMessage && (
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
                        title={t('chat.partner.ui.copyResponseTooltip')}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>{t('chat.partner.ui.copied')}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>{t('chat.partner.ui.copy')}</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                ) : (
                  msg.content && (
                    <div className="flex items-center justify-end mb-1 select-none">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.content, idx)}
                        className={`text-[10px] flex items-center gap-1 px-1.5 py-0.2 rounded transition-all cursor-pointer ${
                          isCopied
                            ? 'text-emerald-200 bg-blue-900/60 opacity-100'
                            : 'text-blue-200/70 hover:text-white hover:bg-blue-800/60 opacity-0 group-hover:opacity-100'
                        }`}
                        title={t('chat.partner.ui.copyMessageTooltip')}
                      >
                        {isCopied ? <Check className="w-2.5 h-2.5 text-emerald-300" /> : <Copy className="w-2.5 h-2.5" />}
                      </button>
                    </div>
                  )
                )}

                {/* Loading indicator */}
                {isUser && Array.isArray(msg.images) && msg.images.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-1.5">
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

                {!isUser && !msg.content && isGenerating && (
                  <div className="flex items-center gap-2 py-2 text-blue-300 select-none">
                    {isSearchingWeb ? (
                      <>
                        <Globe className="w-4 h-4 animate-pulse text-sky-400" />
                        <span className="text-xs font-mono text-sky-300 animate-pulse">
                          {t('chat.partner.ui.searchingWeb')}
                        </span>
                      </>
                    ) : (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
                        <span className="text-xs font-mono animate-pulse">
                          {msg.model ? t('chat.partner.ui.modelThinking', { model: msg.model }) : t('chat.partner.ui.thinkingGeneric')}
                        </span>
                      </>
                    )}
                  </div>
                )}

                {!isUser && !msg.content && !isGenerating && (
                  <span className="text-gray-400 italic text-[11px] select-none">
                    {t('chat.partner.ui.noResponse')}
                  </span>
                )}

                <FormattedContent text={msg.content} onTransferWorkflow={handleTransferToWorkflow} />
                {!isUser && (
                  <WebSourcesCard sources={msg.webSources} query={msg.webSearchQuery} />
                )}
              </div>
            </div>
          );
        })}

        {/* Prompt Starters when chat is empty */}
        {partnerMessages.length === 0 && (
          <div className="pt-4 max-w-3xl mx-auto animate-fade-in select-none">
            <div className="text-center mb-4">
              <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                {t('chat.partner.ui.startersHeading')}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {promptStarters.map((starter, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSend(starter.prompt)}
                  className="p-3 rounded-xl bg-ide-card/80 hover:bg-ide-subpanel border border-ide-border hover:border-blue-500/40 text-left transition-all group flex flex-col justify-between cursor-pointer shadow-sm hover:shadow-md"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <div className="p-1 rounded-md bg-blue-500/10 border border-blue-500/20 group-hover:scale-105 transition-transform">
                      {starter.icon}
                    </div>
                    <span className="text-xs font-semibold text-white group-hover:text-blue-300 transition-colors">
                      {starter.title}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 line-clamp-2 leading-relaxed">
                    {starter.prompt}
                  </p>
                  <div className="mt-2 flex items-center gap-1 text-[10px] text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">
                    <span>{t('chat.partner.ui.askNow')}</span>
                    <ArrowRight className="w-3 h-3" />
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Dock */}
      <div className="p-3 border-t border-ide-border bg-ide-subpanel">
        {/* Dynamic Plugin Slash Commands Suggestions */}
        {input.startsWith('/') && Object.keys(slashCommands || {}).length > 0 && (
          <div className="mb-2 p-1.5 bg-ide-card border border-sky-500/30 rounded-lg flex flex-wrap gap-1.5 items-center animate-in fade-in">
            <span className="text-[10px] text-sky-400 font-mono flex items-center gap-1 pl-1">
              <Sparkles className="w-3 h-3" /> {t('chat.partner.ui.pluginCommandsLabel')}
            </span>
            {Object.values(slashCommands)
              .filter(cmd => `/${cmd.name}`.startsWith(input.trim().split(' ')[0].toLowerCase()))
              .map(cmd => (
                <button
                  key={cmd.name}
                  type="button"
                  onClick={() => setInput(`/${cmd.name} `)}
                  className="px-2 py-0.5 rounded bg-sky-600/20 hover:bg-sky-600/40 text-sky-200 border border-sky-500/30 text-xs font-mono transition-colors flex items-center gap-1.5 cursor-pointer"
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
          <div className="mb-2 flex flex-wrap gap-2 p-2 rounded-xl bg-ide-card border border-ide-border">
            {attachedImages.map((imgUrl, idx) => (
              <div key={idx} className="relative group">
                <img
                  src={imgUrl}
                  alt={`Preview ${idx + 1}`}
                  className="w-14 h-14 object-cover rounded-lg border border-ide-border"
                />
                <button
                  type="button"
                  onClick={() => setAttachedImages(prev => prev.filter((_, i) => i !== idx))}
                  className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-red-600 text-white flex items-center justify-center opacity-90 hover:opacity-100 shadow"
                  title={t('chat.partner.ui.removeImageTooltip', { defaultValue: 'Bild entfernen' })}
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {isVisionBlocked && (
          <div className="mb-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-200 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>{t('chat.partner.ui.visionRequiredWarning', { defaultValue: 'Das ausgewählte Modell unterstützt kein Vision. Bitte wähle ein Vision-fähiges Modell.' })}</span>
          </div>
        )}

        <div className="relative rounded-xl bg-ide-card border border-ide-border focus-within:border-blue-500/60 transition-colors shadow-inner">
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
            placeholder={t('chat.partner.ui.inputPlaceholder')}
            rows={2}
            className="w-full bg-transparent p-3 text-xs text-white placeholder-gray-500 resize-none focus:outline-none"
          />

          <div className="flex items-center justify-between px-3 pb-2 gap-2 select-none">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={isGenerating}
                className="p-1.5 rounded-lg bg-ide-subpanel/70 text-gray-400 hover:text-white border border-ide-border hover:border-gray-600 transition-colors cursor-pointer disabled:opacity-50"
                title={t('chat.partner.ui.attachImageTooltip', { defaultValue: 'Bild importieren (oder Strg+V)' })}
              >
                <ImagePlus className="w-3.5 h-3.5" />
              </button>
              {hasWebSearchPlugin && (
                <button
                  type="button"
                  onClick={toggleWebSearch}
                  disabled={isGenerating}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium border transition-all cursor-pointer disabled:opacity-50 ${
                    webSearchEnabled
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/50 shadow-sm shadow-sky-950/40'
                      : 'bg-ide-subpanel/70 text-gray-400 hover:text-gray-200 border-ide-border hover:border-gray-600'
                  }`}
                  title={
                    webSearchEnabled
                      ? t('chat.partner.ui.webSearchOnTooltip')
                      : t('chat.partner.ui.webSearchOffTooltip')
                  }
                >
                  <Globe className={`w-3.5 h-3.5 ${webSearchEnabled ? 'text-sky-400' : ''}`} />
                  <span>{t('chat.partner.ui.webSearchBtn')}</span>
                  {webSearchEnabled && (
                    <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" />
                  )}
                </button>
              )}
              <span className="text-[10px] text-gray-500 font-mono flex items-center gap-1.5 truncate">
                <BrainCircuit className="w-3 h-3 text-blue-400 flex-shrink-0" />
                <span className="truncate">
                  {hasWebSearchPlugin && webSearchEnabled
                    ? t('chat.partner.ui.webSourcesHint')
                    : t('chat.partner.ui.partnerFooterHint')}
                </span>
              </span>
            </div>

            {isGenerating ? (
              <button
                type="button"
                onClick={handleStop}
                className="flex items-center gap-1 px-3 py-1 rounded-lg bg-red-600/80 hover:bg-red-600 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>{t('chat.partner.ui.stopBtn')}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSend()}
                disabled={(!input.trim() && attachedImages.length === 0) || isVisionBlocked}
                className={`flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  (input.trim() || attachedImages.length > 0) && !isVisionBlocked
                    ? 'bg-blue-600 hover:bg-blue-500 text-white shadow-sm'
                    : 'bg-ide-border text-gray-500 cursor-not-allowed'
                }`}
              >
                <Send className="w-3 h-3" />
                <span>{t('chat.partner.ui.sendBtn')}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
