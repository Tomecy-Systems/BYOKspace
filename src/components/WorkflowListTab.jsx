import React, { useState, useEffect, useCallback } from 'react';
import {
  Layers,
  Plus,
  Trash2,
  Edit2,
  Copy,
  Check,
  X,
  Search,
  Download,
  Folder,
  Workflow,
  Sparkles,
  ChevronDown,
  ChevronRight,
  Save,
  Play
} from 'lucide-react';
import { usePlugins } from '../context/PluginContext';
import { useTranslation } from '../context/I18nContext';
import { pluginBus } from '../plugins/pluginBus';
import {
  getSavedWorkflows,
  saveWorkflow,
  deleteWorkflow,
  duplicateWorkflow,
  renameWorkflow,
  getActiveWorkflowId,
  setActiveWorkflowId,
  createWorkflowFromTemplate
} from '../plugins/workflow-hub/workflowStorage';
import { CURATED_WORKFLOW_TEMPLATES } from '../plugins/workflow-hub/workflowTemplates';
import { exportToN8n } from '../plugins/workflow-hub/adapters/n8nAdapter';

function formatRelativeTimeShort(dateStr, t) {
  if (!dateStr) return '';
  const timestamp = new Date(dateStr).getTime();
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return t('common.time.justNowShort');
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return t('common.time.minutesShort', { count: diffMin });
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return t('common.time.hoursShort', { count: diffHours });
  const diffDays = Math.floor(diffHours / 24);
  return t('common.time.daysShort', { count: diffDays });
}

export default function WorkflowListTab() {
  const { t } = useTranslation();
  const { stageTabs, setActiveStageTabId } = usePlugins();

  const [workflows, setWorkflows] = useState(() => getSavedWorkflows());
  const [activeId, setActiveId] = useState(() => getActiveWorkflowId());
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');
  const [showTemplates, setShowTemplates] = useState(false);

  // Synchronisation bei Speicher- oder Löschevents
  const refreshList = useCallback(() => {
    setWorkflows(getSavedWorkflows());
    setActiveId(getActiveWorkflowId());
  }, []);

  useEffect(() => {
    const unsubSaved = pluginBus.on('workflow:saved', (savedItem) => {
      refreshList();
      if (savedItem?.id) setActiveId(savedItem.id);
    });

    const unsubDeleted = pluginBus.on('workflow:deleted', () => {
      refreshList();
    });

    const unsubActive = pluginBus.on('workflow:activeChanged', (id) => {
      setActiveId(id);
    });

    return () => {
      unsubSaved?.();
      unsubDeleted?.();
      unsubActive?.();
    };
  }, [refreshList]);

  // Wechselt in den Workflows-Tab und lädt den Workflow auf den Canvas
  const handleSelectWorkflow = (wf) => {
    setActiveId(wf.id);
    setActiveWorkflowId(wf.id);

    // 1. Stage-Tab auf Workflows wechseln
    const wfTab = stageTabs?.find(
      (t) => t.rawId === 'workflows' || t.id === 'com.byokspace.workflow-hub:workflows' || t.id === 'com.mosaicoder.workflow-hub:workflows' || t.id?.includes('workflow')
    );
    if (wfTab) {
      setActiveStageTabId(wfTab.id);
    } else {
      setActiveStageTabId('com.byokspace.workflow-hub:workflows');
    }

    // 2. Event emittieren und in LocalStorage vormerken
    try {
      localStorage.setItem('vibe_pending_workflow', JSON.stringify(wf));
    } catch {}

    setTimeout(() => {
      pluginBus.emit('workflow:load', wf);
    }, 100);
  };

  // Create a new empty workflow
  const handleCreateNewWorkflow = () => {
    const newWf = saveWorkflow({
      name: t('common.workflowList.newWorkflowName', { index: workflows.length + 1 }),
      nodes: [
        {
          id: 'start-trigger',
          type: 'triggerNode',
          position: { x: 120, y: 180 },
          data: { label: t('common.workflowList.manualStartLabel'), triggerType: 'manual', status: 'idle' }
        }
      ],
      edges: []
    });

    handleSelectWorkflow(newWf);
  };

  // Speichert den aktuell auf dem Canvas befindlichen Workflow
  const handleRequestSaveCurrent = () => {
    pluginBus.emit('workflow:requestCurrentSave');
  };

  // Inline-Umbenennen
  const handleStartRename = (e, wf) => {
    e.stopPropagation();
    setEditingId(wf.id);
    setEditName(wf.name);
  };

  const handleSaveRename = (e, id) => {
    e.stopPropagation();
    if (editName.trim()) {
      renameWorkflow(id, editName.trim());
    }
    setEditingId(null);
  };

  const handleCancelRename = (e) => {
    e.stopPropagation();
    setEditingId(null);
  };

  // Duplizieren
  const handleDuplicate = (e, id) => {
    e.stopPropagation();
    const cloned = duplicateWorkflow(id);
    if (cloned) {
      handleSelectWorkflow(cloned);
    }
  };

  // Delete
  const handleDelete = (e, id, name) => {
    e.stopPropagation();
    if (window.confirm(t('common.workflowList.deleteConfirm', { name }))) {
      deleteWorkflow(id);
    }
  };

  // Export as n8n JSON
  const handleExport = (e, wf) => {
    e.stopPropagation();
    try {
      const n8nJson = exportToN8n(wf.nodes || [], wf.edges || [], wf.name);
      const blob = new Blob([JSON.stringify(n8nJson, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${wf.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}_workflow.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      alert(t('common.workflowList.exportFailed', { error: err.message }));
    }
  };

  // Aus Vorlage erstellen
  const handleLoadTemplate = (tplId) => {
    const created = createWorkflowFromTemplate(tplId);
    if (created) {
      handleSelectWorkflow(created);
    }
  };

  // Filterung
  const filteredWorkflows = workflows.filter((w) =>
    (w.name || '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col h-full bg-ide-panel text-gray-200 select-none overflow-hidden font-sans">
      {/* 1. Header Toolbar */}
      <div className="p-2 border-b border-ide-border flex items-center justify-between bg-ide-subpanel/40">
        <div className="flex items-center gap-1.5 min-w-0">
          <Workflow className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="text-[11px] font-semibold text-gray-200 tracking-wide truncate">
            {t('common.workflowList.title')}
          </span>
          <span className="px-1.5 py-0.2 rounded-full bg-emerald-950/70 border border-emerald-800/60 text-emerald-300 text-[10px] font-mono">
            {workflows.length}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {/* AI Generator & Templates Trigger */}
          <button
            type="button"
            onClick={() => {
              const wfTab = stageTabs?.find(
                (t) => t.rawId === 'workflows' || t.id === 'com.byokspace.workflow-hub:workflows' || t.id === 'com.mosaicoder.workflow-hub:workflows' || t.id?.includes('workflow')
              );
              if (wfTab) {
                setActiveStageTabId(wfTab.id);
              } else {
                setActiveStageTabId('com.byokspace.workflow-hub:workflows');
              }
              pluginBus.emit('workflow:openCreator', { prompt: '' });
            }}
            className="flex items-center gap-1 px-1.5 py-1 rounded bg-purple-950/60 hover:bg-purple-900/80 text-purple-300 border border-purple-500/30 text-[11px] font-medium transition-all shadow-sm cursor-pointer"
            title={t('common.workflowList.aiGeneratorTooltip')}
          >
            <Sparkles className="w-3 h-3 text-purple-400" />
            <span className="hidden sm:inline">{t('common.workflowList.aiBadge')}</span>
          </button>

          {/* Save Button */}
          <button
            type="button"
            onClick={handleRequestSaveCurrent}
            className="flex items-center gap-1 px-2 py-1 rounded bg-[#161824] hover:bg-[#202235] text-emerald-300 border border-emerald-500/30 text-[11px] font-medium transition-all shadow-sm cursor-pointer"
            title={t('common.workflowList.saveTooltip')}
          >
            <Save className="w-3 h-3 text-emerald-400" />
            <span className="hidden sm:inline">{t('common.workflowList.saveBtn')}</span>
          </button>

          {/* New Workflow Button */}
          <button
            type="button"
            onClick={handleCreateNewWorkflow}
            className="flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium transition-all shadow-sm cursor-pointer"
            title={t('common.workflowList.newTooltip')}
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{t('common.workflowList.newBtn')}</span>
          </button>
        </div>
      </div>

      {/* 2. Search Bar */}
      <div className="p-2 border-b border-ide-border bg-ide-subpanel/20">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-gray-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('common.workflowList.searchPlaceholder')}
            className="w-full bg-ide-card/80 border border-ide-border rounded-md pl-8 pr-2.5 py-1 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* 3. Saved Workflows List */}
      <div className="flex-1 overflow-y-auto p-1.5 space-y-1">
        {filteredWorkflows.length === 0 ? (
          <div className="p-4 text-center text-gray-500 text-xs">
            {searchQuery ? t('common.workflowList.noMatchingWorkflows') : t('common.workflowList.noSavedWorkflows')}
          </div>
        ) : (
          filteredWorkflows.map((wf) => {
            const isSelected = wf.id === activeId;
            const isRenaming = editingId === wf.id;

            return (
              <div
                key={wf.id}
                onClick={() => handleSelectWorkflow(wf)}
                className={`group relative flex items-center justify-between p-2 rounded-lg cursor-pointer border transition-all ${
                  isSelected
                    ? 'bg-gradient-to-r from-emerald-950/60 to-[#121626] border-emerald-500/50 shadow-sm text-white ring-1 ring-emerald-500/30'
                    : 'bg-[#11121a]/70 hover:bg-[#181a28] border-ide-border/60 hover:border-gray-700 text-gray-300 hover:text-white'
                }`}
                title={t('common.workflowList.openInStudioTooltip')}
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-1">
                  <div
                    className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 text-xs ${
                      isSelected
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                        : 'bg-ide-subpanel text-gray-400 border border-ide-border'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    {isRenaming ? (
                      <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleSaveRename(e, wf.id);
                            if (e.key === 'Escape') handleCancelRename(e);
                          }}
                          autoFocus
                          className="w-full bg-[#0b0c10] border border-emerald-500 rounded px-1.5 py-0.5 text-xs text-white focus:outline-none font-medium"
                        />
                        <button
                          type="button"
                          onClick={(e) => handleSaveRename(e, wf.id)}
                          className="p-1 hover:text-emerald-400"
                        >
                          <Check className="w-3 h-3 text-emerald-400" />
                        </button>
                        <button
                          type="button"
                          onClick={handleCancelRename}
                          className="p-1 hover:text-gray-400"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="text-xs font-semibold truncate leading-tight flex items-center gap-1.5">
                          <span className="truncate">{wf.name}</span>
                          {isSelected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 shadow-sm" />
                          )}
                        </div>
                        <div className="flex items-center gap-2 text-[10px] text-gray-500 mt-0.5 font-mono">
                          <span>{t('common.workflowList.nodesCount', { count: (wf.nodes || []).length })}</span>
                          <span>•</span>
                          <span>{formatRelativeTimeShort(wf.updatedAt || wf.createdAt, t)}</span>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Hover Quick Actions */}
                {!isRenaming && (
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      onClick={(e) => handleStartRename(e, wf)}
                      className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
                      title={t('common.workflowList.renameTooltip')}
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDuplicate(e, wf.id)}
                      className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
                      title={t('common.workflowList.duplicateTooltip')}
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleExport(e, wf)}
                      className="p-1 rounded text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
                      title={t('common.workflowList.exportN8nTooltip')}
                    >
                      <Download className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, wf.id, wf.name)}
                      className="p-1 rounded text-gray-400 hover:text-rose-400 hover:bg-rose-950/40 transition-colors"
                      title={t('common.workflowList.deleteTooltip')}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* 4. Templates Accordion */}
        <div className="pt-3 border-t border-ide-border/60 mt-3">
          <button
            type="button"
            onClick={() => setShowTemplates(!showTemplates)}
            className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-semibold text-gray-400 hover:text-white bg-ide-subpanel/30 hover:bg-ide-subpanel transition-colors"
          >
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-purple-400" />
              <span>{t('common.workflowList.templatesHeader', { count: CURATED_WORKFLOW_TEMPLATES.length })}</span>
            </div>
            {showTemplates ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>

          {showTemplates && (
            <div className="mt-1.5 space-y-1 pl-1">
              {CURATED_WORKFLOW_TEMPLATES.map((tpl) => (
                <div
                  key={tpl.id}
                  onClick={() => handleLoadTemplate(tpl.id)}
                  className="flex items-center justify-between p-2 rounded-lg bg-[#0e1017] hover:bg-[#161824] border border-ide-border/40 hover:border-purple-500/40 cursor-pointer text-xs transition-all group"
                  title={t('common.workflowList.importAsNewTooltip')}
                >
                  <div className="min-w-0 pr-1">
                    <div className="font-medium text-[11px] text-gray-300 group-hover:text-purple-300 truncate">
                      {tpl.titleKey ? t(tpl.titleKey) : tpl.title}
                    </div>
                    <div className="text-[10px] text-gray-500 truncate">
                      {tpl.categoryKey ? t(tpl.categoryKey) : tpl.category} • {t('common.workflowList.nodesCount', { count: (tpl.workflow?.nodes || []).length })}
                    </div>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-gray-500 group-hover:text-purple-400 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
