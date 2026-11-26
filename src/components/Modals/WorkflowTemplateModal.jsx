import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  Sparkles,
  Play,
  ArrowRight,
  Send,
  Code2,
  FileText,
  Webhook,
  Bot,
  Layers,
  Check,
  AlertCircle,
  Copy,
  Zap,
  Globe,
  Palette,
  ShieldCheck,
  RefreshCw,
  Terminal,
  Square,
  Cpu,
  Settings
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { streamChatCompletion } from '../../utils/api';
import ModelSelect from '../ModelSelect';
import { isWorkflowJson, parseN8nWorkflow } from '../../plugins/workflow-hub/adapters/n8nAdapter';
import { CURATED_WORKFLOW_TEMPLATES } from '../../plugins/workflow-hub/workflowTemplates';
import { useTranslation } from '../../context/I18nContext';

const ICON_MAP = {
  Bot,
  Sparkles,
  Webhook,
  Palette,
  ShieldCheck,
  Layers
};

export { CURATED_WORKFLOW_TEMPLATES };

export default function WorkflowTemplateModal({
  isOpen,
  onClose,
  onTransferToWorkflow,
  onInsertToChat,
  initialPrompt = ''
}) {
  const { t, tData } = useTranslation();
  const {
    endpoints = [],
    primaryEndpointId,
    primaryModel,
    primaryChatModels = [],
    getEffectiveEndpointConfig,
    getEndpointChatModels
  } = useApp();

  const curatedDict = tData('workflows.curatedTemplates') || {};
  const suggestions = Array.isArray(tData('workflows.templateModal.suggestions'))
    ? tData('workflows.templateModal.suggestions')
    : [];

  const [activeTab, setActiveTab] = useState('templates'); // 'templates' | 'generator' | 'json'
  const [copiedId, setCopiedId] = useState(null);

  // Model & Endpoint Selection State for AI Generator
  const [selectedEndpointId, setSelectedEndpointId] = useState(() => primaryEndpointId || (endpoints[0]?.id || ''));
  const [selectedModel, setSelectedModel] = useState(() => primaryModel || '');

  // AI Generator Tab State
  const [generatorPrompt, setGeneratorPrompt] = useState(initialPrompt || '');
  const [isGenerating, setIsGenerating] = useState(false);
  const [streamingOutput, setStreamingOutput] = useState('');
  const [generatedWorkflow, setGeneratedWorkflow] = useState(null);
  const [generatorError, setGeneratorError] = useState(null);
  const abortControllerRef = useRef(null);

  // Custom JSON Tab State
  const [customJson, setCustomJson] = useState('');
  const [jsonValidationResult, setJsonValidationResult] = useState(null);

  // Sync endpoint from primary if empty
  useEffect(() => {
    if (!selectedEndpointId && primaryEndpointId) {
      setSelectedEndpointId(primaryEndpointId);
    }
  }, [primaryEndpointId, selectedEndpointId]);

  // Available chat models for selected endpoint
  const availableModels = useMemo(() => {
    const list = getEndpointChatModels(selectedEndpointId || primaryEndpointId) || primaryChatModels || [];
    return list;
  }, [selectedEndpointId, primaryEndpointId, getEndpointChatModels, primaryChatModels]);

  // Sync selectedModel from primaryModel or first available
  useEffect(() => {
    if (!selectedModel && availableModels.length > 0) {
      const match = availableModels.find((m) => m.id === primaryModel) || availableModels[0];
      if (match) setSelectedModel(match.id);
    }
  }, [availableModels, primaryModel, selectedModel]);

  useEffect(() => {
    if (initialPrompt) {
      setGeneratorPrompt(initialPrompt);
      setActiveTab('generator');
    }
  }, [initialPrompt]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  if (!isOpen) return null;

  const handleCopyJson = (workflow, id) => {
    try {
      navigator.clipboard.writeText(JSON.stringify(workflow, null, 2));
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch (err) {
      console.warn('Clipboard copy failed:', err);
    }
  };

  // Echte KI-Workflow-Generierung über streamChatCompletion mit dem gewählten Modell
  const handleGenerateWorkflow = async () => {
    setGeneratorError(null);
    const p = generatorPrompt.trim();
    if (!p) {
      setGeneratorError(t('workflows.templateModal.emptyPromptError'));
      return;
    }

    const epConfig = getEffectiveEndpointConfig(selectedEndpointId || primaryEndpointId);
    if (!epConfig || !epConfig.endpoint) {
      setGeneratorError(t('workflows.templateModal.missingEndpointError'));
      return;
    }

    setIsGenerating(true);
    setStreamingOutput('');
    abortControllerRef.current = new AbortController();

    let accumulatedText = '';

    try {
      await streamChatCompletion({
        messages: [
          {
            role: 'user',
            content: t('workflows.templateModal.userPromptTemplate', { prompt: p })
          }
        ],
        endpoint: epConfig.endpoint,
        apiKey: epConfig.apiKey,
        model: selectedModel || primaryModel || 'gpt-4o-mini',
        sysPrompt: t('workflows.templateModal.generatorSystemPrompt'),
        corsMode: epConfig.corsMode,
        signal: abortControllerRef.current.signal,
        onDelta: (accumulated) => {
          accumulatedText = accumulated;
          setStreamingOutput(accumulated);
        }
      });

      const parsed = parseN8nWorkflow(accumulatedText);
      if (!parsed || !parsed.nodes || parsed.nodes.length === 0) {
        throw new Error(t('workflows.templateModal.noNodesError'));
      }

      setGeneratedWorkflow(parsed);
      setStreamingOutput('');
    } catch (err) {
      if (err.name === 'AbortError') {
        setGeneratorError(t('workflows.templateModal.abortedError'));
      } else {
        console.error('[WorkflowTemplateModal] AI error:', err);
        setGeneratorError(t('workflows.templateModal.aiGenerationError', { error: err.message || t('workflows.templateModal.unknownError') }));
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleStopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
  };

  // Heuristic offline generation fallback when no API connection is available
  const handleGenerateFallback = () => {
    setGeneratorError(null);
    const p = generatorPrompt.trim();
    if (!p) return;

    try {
      const lower = p.toLowerCase();
      const nodes = [
        {
          id: 'gen-start',
          type: 'triggerNode',
          position: { x: 80, y: 180 },
          data: {
            label: lower.includes('webhook')
              ? t('workflows.templateModal.fallbackNodes.inboundWebhook')
              : t('workflows.templateModal.fallbackNodes.manualStart'),
            triggerType: lower.includes('webhook') ? 'webhook' : 'manual',
            status: 'idle'
          }
        }
      ];

      let lastNodeId = 'gen-start';
      const edges = [];
      let xOffset = 380;

      if (lower.includes('datei') || lower.includes('file') || lower.includes('code') || lower.includes('lesen') || lower.includes('plik') || lower.includes('archivo')) {
        const fileNodeId = 'gen-file-read';
        nodes.push({
          id: fileNodeId,
          type: 'fileNode',
          position: { x: xOffset, y: 180 },
          data: {
            label: t('workflows.templateModal.fallbackNodes.readSourceFile'),
            mode: 'read',
            filePath: 'src/App.jsx',
            status: 'idle'
          }
        });
        edges.push({ id: `e_${lastNodeId}_${fileNodeId}`, source: lastNodeId, target: fileNodeId, type: 'deletable', style: { strokeWidth: 2 } });
        lastNodeId = fileNodeId;
        xOffset += 300;
      }

      if (lower.includes('api') || lower.includes('http') || lower.includes('fetch')) {
        const httpNodeId = 'gen-http';
        nodes.push({
          id: httpNodeId,
          type: 'httpNode',
          position: { x: xOffset, y: 180 },
          data: {
            label: t('workflows.templateModal.fallbackNodes.httpApiCall'),
            url: 'https://api.example.com/data',
            method: 'GET',
            status: 'idle'
          }
        });
        edges.push({ id: `e_${lastNodeId}_${httpNodeId}`, source: lastNodeId, target: httpNodeId, type: 'deletable', style: { strokeWidth: 2 } });
        lastNodeId = httpNodeId;
        xOffset += 300;
      }

      const llmNodeId = 'gen-llm';
      nodes.push({
        id: llmNodeId,
        type: 'llmNode',
        position: { x: xOffset, y: 180 },
        data: {
          label: t('workflows.templateModal.fallbackNodes.aiProcessingAgent'),
          model: selectedModel || 'gpt-4o-mini',
          prompt: t('workflows.templateModal.fallbackNodes.promptInputTemplate', { prompt: p, input: '{{input}}' }),
          status: 'idle'
        }
      });
      edges.push({ id: `e_${lastNodeId}_${llmNodeId}`, source: lastNodeId, target: llmNodeId, type: 'deletable', style: { strokeWidth: 2 } });
      lastNodeId = llmNodeId;
      xOffset += 300;

      const saveNodeId = 'gen-save';
      nodes.push({
        id: saveNodeId,
        type: 'fileNode',
        position: { x: xOffset, y: 180 },
        data: {
          label: t('workflows.templateModal.fallbackNodes.saveResult'),
          mode: 'write',
          filePath: 'workflow_output.txt',
          content: t('workflows.templateModal.fallbackNodes.outputContentTemplate', { input: '{{input}}' }),
          status: 'idle'
        }
      });
      edges.push({ id: `e_${lastNodeId}_${saveNodeId}`, source: lastNodeId, target: saveNodeId, type: 'deletable', style: { strokeWidth: 2 } });

      const name = p.length > 35 ? p.substring(0, 32) + '...' : p;
      setGeneratedWorkflow({
        name: t('workflows.templateModal.fallbackNodes.workflowNamePrefix', { name }),
        nodes,
        edges
      });
      setStreamingOutput('');
    } catch (err) {
      setGeneratorError(t('workflows.templateModal.fallbackError', { error: err.message }));
    }
  };

  const handleValidateCustomJson = () => {
    setJsonValidationResult(null);
    try {
      const parsed = parseN8nWorkflow(customJson);
      setJsonValidationResult({
        valid: true,
        workflow: parsed,
        nodeCount: parsed.nodes?.length || 0,
        edgeCount: parsed.edges?.length || 0,
        name: parsed.name
      });
    } catch (err) {
      setJsonValidationResult({
        valid: false,
        error: err.message
      });
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90vh] bg-ide-panel border border-ide-border rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-ide-border bg-ide-subpanel/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-950/50">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-white flex items-center gap-2">
                <span>{t('workflows.templateModal.title')}</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {t('workflows.templateModal.studioBadge')}
                </span>
              </h2>
              <p className="text-[11px] text-gray-400">
                {t('workflows.templateModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card transition-colors cursor-pointer"
            title={t('workflows.templateModal.closeTooltip')}
            aria-label={t('workflows.templateModal.closeTooltip')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-5 pt-3 border-b border-ide-border bg-ide-subpanel/30">
          <button
            type="button"
            onClick={() => setActiveTab('templates')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-all flex items-center gap-2 border-b-2 -mb-[1px] ${
              activeTab === 'templates'
                ? 'border-emerald-500 text-white bg-ide-panel'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 text-emerald-400" />
            <span>{t('workflows.templateModal.tabTemplates', { count: CURATED_WORKFLOW_TEMPLATES.length })}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('generator')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-all flex items-center gap-2 border-b-2 -mb-[1px] ${
              activeTab === 'generator'
                ? 'border-purple-500 text-white bg-ide-panel'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-400" />
            <span>{t('workflows.templateModal.tabGenerator')}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('json')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-t-lg transition-all flex items-center gap-2 border-b-2 -mb-[1px] ${
              activeTab === 'json'
                ? 'border-teal-500 text-white bg-ide-panel'
                : 'border-transparent text-gray-400 hover:text-gray-200'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 text-teal-400" />
            <span>{t('workflows.templateModal.tabJson')}</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 select-text">
          {/* TAB 1: CURATED TEMPLATES */}
          {activeTab === 'templates' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {CURATED_WORKFLOW_TEMPLATES.map((tpl) => {
                  const Icon = tpl.icon || ICON_MAP[tpl.iconName] || Layers;
                  const isCopied = copiedId === tpl.id;
                  const nodeCount = tpl.workflow.nodes.length;
                  const edgeCount = tpl.workflow.edges.length;
                  const locTpl = curatedDict[tpl.id] || {};
                  const title = locTpl.title || tpl.title;
                  const category = locTpl.category || tpl.category;
                  const description = locTpl.description || tpl.description;

                  return (
                    <div
                      key={tpl.id}
                      className="p-4 rounded-xl bg-ide-card/80 border border-ide-border hover:border-emerald-500/40 transition-all flex flex-col justify-between group shadow-sm"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                              <Icon className="w-3.5 h-3.5" />
                            </div>
                            <div>
                              <h3 className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors">
                                {title}
                              </h3>
                              <span className={`text-[9.5px] font-medium px-1.5 py-0.2 rounded border ${tpl.badgeColor}`}>
                                {category}
                              </span>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-gray-400 shrink-0 bg-ide-subpanel px-2 py-0.5 rounded border border-ide-border">
                            {t('workflows.templateModal.nodesEdgesStats', { nodes: nodeCount, edges: edgeCount })}
                          </span>
                        </div>

                        <p className="text-[11px] text-gray-300 leading-relaxed mb-3">
                          {description}
                        </p>

                        {/* Node Flow Sequence Pill List */}
                        <div className="flex items-center gap-1.5 flex-wrap mb-4 py-1.5 px-2 rounded-lg bg-black/40 border border-ide-border/50 text-[10px] text-gray-400 font-mono">
                          {tpl.workflow.nodes.map((node, nIdx) => (
                            <React.Fragment key={node.id}>
                              <span className="text-gray-200 font-medium">
                                {node.data?.label || node.id}
                              </span>
                              {nIdx < tpl.workflow.nodes.length - 1 && (
                                <ArrowRight className="w-2.5 h-2.5 text-emerald-500/80 shrink-0" />
                              )}
                            </React.Fragment>
                          ))}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-ide-border/50">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyJson(tpl.workflow, tpl.id)}
                            className="px-2 py-1 rounded text-[11px] font-medium text-gray-400 hover:text-white hover:bg-ide-subpanel transition-colors flex items-center gap-1 cursor-pointer"
                            title={t('workflows.templateModal.copyJsonTooltip')}
                          >
                            {isCopied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                            <span>{isCopied ? t('workflows.templateModal.copiedBtn') : t('workflows.templateModal.jsonBtn')}</span>
                          </button>
                          {onInsertToChat && (
                            <button
                              type="button"
                              onClick={() => {
                                onInsertToChat(tpl.workflow);
                                onClose();
                              }}
                              className="px-2 py-1 rounded text-[11px] font-medium text-purple-300 hover:text-white hover:bg-purple-950/40 border border-purple-500/20 transition-colors flex items-center gap-1 cursor-pointer"
                              title={t('workflows.templateModal.insertToChatTooltip')}
                            >
                              <Send className="w-3 h-3" />
                              <span>{t('workflows.templateModal.inChatBtn')}</span>
                            </button>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            onTransferToWorkflow(tpl.workflow);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-950/40 transition-all cursor-pointer active:scale-95"
                          title={t('workflows.templateModal.openInStudioTooltip')}
                        >
                          <Zap className="w-3 h-3 fill-white" />
                          <span>{t('workflows.templateModal.openWorkflowBtn')}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: REAL AI GENERATOR WITH MODEL SELECTION */}
          {activeTab === 'generator' && (
            <div className="space-y-4 max-w-2xl mx-auto">
              <div className="p-4 rounded-xl bg-purple-950/30 border border-purple-500/30 space-y-3">
                {/* Model & Endpoint Selector Bar */}
                <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-black/40 border border-purple-500/20 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Cpu className="w-3.5 h-3.5 text-purple-400" />
                    <span className="text-xs font-semibold text-white">{t('workflows.templateModal.modelBarLabel')}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Endpoint Selector if multiple exist */}
                    {endpoints && endpoints.length > 1 && (
                      <select
                        value={selectedEndpointId}
                        onChange={(e) => setSelectedEndpointId(e.target.value)}
                        className="bg-[#10121a] text-gray-300 text-[11px] font-mono px-2 py-1 rounded border border-ide-border focus:outline-none focus:border-purple-500"
                        title={t('workflows.templateModal.selectEndpointTooltip')}
                      >
                        {endpoints.map((ep) => (
                          <option key={ep.id} value={ep.id}>
                            {ep.label || ep.name || ep.id}
                          </option>
                        ))}
                      </select>
                    )}

                    {/* Integrated ModelSelect Component */}
                    <ModelSelect
                      value={selectedModel}
                      onChange={setSelectedModel}
                      models={availableModels}
                      badge={t('workflows.templateModal.modelSelectBadge')}
                      badgeColor="text-purple-400"
                      title={t('workflows.templateModal.modelSelectTooltip', { model: selectedModel })}
                      buttonClassName="bg-[#10121a] hover:bg-purple-500/10 text-white font-mono text-[11px] px-2 py-1 rounded border border-purple-500/30 max-w-[200px]"
                      showPrice={true}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5 flex items-center gap-2">
                    <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                    <span>{t('workflows.templateModal.promptLabel')}</span>
                  </label>
                  <textarea
                    value={generatorPrompt}
                    onChange={(e) => setGeneratorPrompt(e.target.value)}
                    placeholder={t('workflows.templateModal.promptPlaceholder')}
                    rows={3}
                    disabled={isGenerating}
                    className="w-full p-2.5 rounded-lg bg-[#0d0e14] border border-ide-border text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 resize-none font-sans disabled:opacity-50"
                  />
                </div>

                {/* Quick suggestions */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] text-gray-400 font-mono">{t('workflows.templateModal.suggestionsLabel')}</span>
                  {suggestions.map((sugg, sIdx) => (
                    <button
                      key={sIdx}
                      type="button"
                      disabled={isGenerating}
                      onClick={() => setGeneratorPrompt(sugg)}
                      className="px-2 py-0.5 rounded text-[10px] bg-ide-card hover:bg-ide-subpanel text-purple-200 border border-purple-500/20 transition-colors cursor-pointer disabled:opacity-40"
                    >
                      {sugg}
                    </button>
                  ))}
                </div>

                {generatorError && (
                  <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-500/40 text-xs text-red-200 flex flex-col gap-1.5">
                    <div className="flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-400" />
                      <span>{generatorError}</span>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleGenerateFallback}
                        className="text-[11px] text-amber-300 hover:text-amber-200 underline font-medium cursor-pointer"
                      >
                        {t('workflows.templateModal.fallbackAlternativeBtn')}
                      </button>
                    </div>
                  </div>
                )}

                {/* Live Streaming Indicator */}
                {isGenerating && streamingOutput && (
                  <div className="p-2.5 rounded-lg bg-black/60 border border-purple-500/30 text-[10.5px] font-mono text-purple-300 max-h-28 overflow-y-auto">
                    <span className="animate-pulse">{t('workflows.templateModal.streamingBanner')}</span>
                    <pre className="text-gray-400 mt-1 whitespace-pre-wrap">{streamingOutput.slice(-300)}</pre>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <div className="text-[10px] text-gray-400 font-mono">
                    {selectedModel ? t('workflows.templateModal.architectFooter', { model: selectedModel }) : t('workflows.templateModal.selectModelPrompt')}
                  </div>

                  <div className="flex items-center gap-2">
                    {isGenerating ? (
                      <button
                        type="button"
                        onClick={handleStopGeneration}
                        className="px-3 py-1.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md transition-all cursor-pointer"
                      >
                        <Square className="w-3 h-3 fill-white" />
                        <span>{t('workflows.templateModal.cancelBtn')}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleGenerateWorkflow}
                        disabled={!generatorPrompt.trim()}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold text-xs flex items-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-50"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{t('workflows.templateModal.generateAiBtn')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Generated Workflow Preview */}
              {generatedWorkflow && (
                <div className="p-4 rounded-xl bg-ide-card border border-emerald-500/40 shadow-xl space-y-3 animate-fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-white flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>{generatedWorkflow.name}</span>
                      </h4>
                      <span className="text-[10px] text-gray-400 font-mono">
                        {t('workflows.templateModal.generatedNodesEdges', {
                          nodes: generatedWorkflow.nodes.length,
                          edges: generatedWorkflow.edges.length
                        })}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyJson(generatedWorkflow, 'generated')}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-gray-300 hover:text-white bg-ide-subpanel hover:bg-ide-subpanel/80 border border-ide-border transition-colors flex items-center gap-1 cursor-pointer"
                        title={t('workflows.templateModal.copyClipboardTooltip')}
                      >
                        {copiedId === 'generated' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedId === 'generated' ? t('workflows.templateModal.copiedBtn') : t('workflows.templateModal.jsonBtn')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onTransferToWorkflow(generatedWorkflow);
                          onClose();
                        }}
                        className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-950/40 transition-all cursor-pointer active:scale-95"
                      >
                        <Zap className="w-3.5 h-3.5 fill-white" />
                        <span>{t('workflows.templateModal.openWorkflowBtn')}</span>
                      </button>
                    </div>
                  </div>

                  {/* Flow Sequence */}
                  <div className="flex items-center gap-1.5 flex-wrap py-2 px-3 rounded-lg bg-black/40 border border-ide-border text-[11px] text-gray-300 font-mono">
                    {generatedWorkflow.nodes.map((node, idx) => (
                      <React.Fragment key={node.id}>
                        <span className="bg-ide-subpanel px-2 py-0.5 rounded border border-ide-border text-emerald-300">
                          {node.data?.label || node.id}
                        </span>
                        {idx < generatedWorkflow.nodes.length - 1 && (
                          <ArrowRight className="w-3 h-3 text-emerald-500/80 shrink-0" />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CUSTOM JSON / N8N */}
          {activeTab === 'json' && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  {t('workflows.templateModal.customJsonLabel')}
                </label>
                <textarea
                  value={customJson}
                  onChange={(e) => {
                    setCustomJson(e.target.value);
                    setJsonValidationResult(null);
                  }}
                  placeholder={t('workflows.templateModal.customJsonPlaceholder')}
                  rows={10}
                  className="w-full p-3 rounded-xl bg-[#0d0e14] border border-ide-border text-xs text-white font-mono focus:outline-none focus:border-teal-500 resize-y"
                />
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={handleValidateCustomJson}
                  disabled={!customJson.trim()}
                  className="px-3.5 py-1.5 rounded-lg bg-ide-card hover:bg-ide-subpanel text-white text-xs font-medium border border-ide-border transition-colors cursor-pointer disabled:opacity-40"
                >
                  {t('workflows.templateModal.validateBtn')}
                </button>

                {jsonValidationResult?.valid && (
                  <button
                    type="button"
                    onClick={() => {
                      onTransferToWorkflow(jsonValidationResult.workflow);
                      onClose();
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-emerald-950/40 transition-all cursor-pointer active:scale-95"
                  >
                    <Zap className="w-3.5 h-3.5 fill-white" />
                    <span>{t('workflows.templateModal.loadIntoStudioBtn')}</span>
                  </button>
                )}
              </div>

              {jsonValidationResult && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                    jsonValidationResult.valid
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                      : 'bg-red-950/30 border-red-500/40 text-red-300'
                  }`}
                >
                  {jsonValidationResult.valid ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>
                        {t('workflows.templateModal.validWorkflowSummary', {
                          name: jsonValidationResult.name,
                          nodes: jsonValidationResult.nodeCount,
                          edges: jsonValidationResult.edgeCount
                        })}
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                      <span>{t('workflows.templateModal.validationErrorPrefix', { error: jsonValidationResult.error })}</span>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
