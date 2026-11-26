import React, { useState } from 'react';
import { usePlugins } from '../../context/PluginContext';
import {
  Puzzle,
  X,
  Plus,
  Trash2,
  Power,
  Globe,
  Upload,
  Code,
  CheckCircle2,
  AlertTriangle,
  Play,
  Download,
  Info,
  ExternalLink,
  Sparkles,
  Zap,
  Eye,
  FileText,
  Wrench,
  Terminal,
  Settings as SettingsIcon,
  ShieldAlert,
  ShieldCheck,
  Store,
  Search,
  RefreshCw,
  Lock,
  Shield,
  Film,
  Music,
  AudioLines,
  BrainCircuit,
  MessageSquare,
  Mic,
  Video,
  Workflow,
  Image as ImageIcon
} from 'lucide-react';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import { javascript } from '@codemirror/lang-javascript';
import { PERMISSION_DESCRIPTIONS, HIGH_RISK_PERMISSIONS } from '../../plugins/pluginTypes';
import { BUILTIN_PLUGIN_CATALOG } from '../../plugins/builtinCatalog';
import { useTranslation } from '../../context/I18nContext';

const CORE_PLUGIN_KEY_MAP = {
  'com.byokspace.chat': 'chat',
  'com.byokspace.image-studio': 'imageStudio',
  'com.byokspace.voice-studio': 'voiceStudio',
  'com.byokspace.video-studio': 'videoStudio',
  'com.byokspace.music-studio': 'musicStudio',
  'com.byokspace.workflow-hub': 'workflowHub',
  'com.mosaicoder.chat': 'chat',
  'com.mosaicoder.image-studio': 'imageStudio',
  'com.mosaicoder.voice-studio': 'voiceStudio',
  'com.mosaicoder.video-studio': 'videoStudio',
  'com.mosaicoder.music-studio': 'musicStudio',
  'com.mosaicoder.workflow-hub': 'workflowHub'
};

// Helper for dynamic Lucide icons
export function DynamicIcon({ name, className = 'w-4 h-4' }) {
  const iconMap = {
    Puzzle,
    Sparkles,
    Zap,
    Eye,
    FileText,
    Wrench,
    Terminal,
    Code,
    Settings: SettingsIcon,
    Globe,
    Info,
    Film,
    Music,
    AudioLines,
    BrainCircuit,
    MessageSquare,
    Mic,
    Video,
    Workflow,
    Image: ImageIcon
  };
  const IconComponent = iconMap[name] || Puzzle;
  return <IconComponent className={className} />;
}

const STARTER_PLUGIN_TEMPLATE = `/**
 * Byokspace Plugin Template
 */
export default {
  id: "com.developer.my-plugin",
  name: "My Custom Plugin",
  version: "1.0.0",
  author: "Your Name",
  description: "Extends Byokspace with sidebar tabs, header actions, and slash commands.",
  icon: "Sparkles",
  permissions: [
    "ui:sidebar",
    "ui:header",
    "editor:read",
    "chat:commands"
  ],

  activate(api) {
    // 1. Register sidebar panel
    api.ui.registerSidebarTab({
      id: "my-panel",
      title: "Plugin Tab",
      icon: "Sparkles",
      render: (container) => {
        container.innerHTML = \`
          <div style="padding: 14px; font-family: sans-serif; color: #d1d5db;">
            <h4 style="color: #fff; font-weight: 600; margin-bottom: 8px;">🚀 My Plugin Panel</h4>
            <p style="font-size: 11px; margin-bottom: 12px; color: #9ca3af;">
              Active file: <span style="color: #c084fc; font-family: monospace;">\${api.editor.getActiveFile()?.name || 'No file open'}</span>
            </p>
            <button id="demo-btn" style="padding: 6px 12px; background: #9333ea; color: white; border: none; border-radius: 6px; cursor: pointer; font-size: 12px; font-weight: 500;">
              Click me
            </button>
          </div>
        \`;

        container.querySelector('#demo-btn')?.addEventListener('click', () => {
          api.ui.showToast('Triggered successfully from plugin!', 'success');
        });
      }
    });

    // 2. Quick action button in header
    api.ui.registerHeaderAction({
      id: "quick-action",
      title: "Plugin Quick Action",
      icon: "Zap",
      onClick: () => {
        api.ui.showToast("Header action executed!", "info");
      }
    });

    // 3. /slash command for AI Chat
    api.chat.registerSlashCommand({
      name: "mycommand",
      description: "Outputs information about the plugin",
      execute: (args) => {
        return \`Plugin response: args were "\${args || '(empty)'}".\`;
      }
    });

    api.ui.showToast("Plugin activated successfully!", "success");
  },

  deactivate() {
    console.log("Plugin deactivated.");
  }
};
`;

export function PluginsManagerView({ embedded = false, onClose }) {
  const { t, tData } = useTranslation();
  const {
    plugins,
    installPluginFromCode,
    previewPluginFromCode,
    previewPluginFromUrl,
    updatePlugin,
    setPluginSandboxMode,
    uninstallPlugin,
    togglePlugin
  } = usePlugins();

  const permissionsDict = tData('plugins.permissions') || {};
  const catalogDict = tData('plugins.catalog') || {};
  const getPermissionDesc = (perm) => permissionsDict[perm] || PERMISSION_DESCRIPTIONS[perm] || perm;
  const getPluginMeta = (plugin) => {
    const coreKey = CORE_PLUGIN_KEY_MAP[plugin.id];
    if (coreKey) {
      return {
        name: t(`plugins.core.${coreKey}.name`),
        description: t(`plugins.core.${coreKey}.description`)
      };
    }
    const cat = catalogDict[plugin.id];
    if (cat) {
      return {
        name: cat.name || plugin.name,
        description: cat.description || plugin.description
      };
    }
    return {
      name: plugin.name,
      description: plugin.description
    };
  };
  const getCatalogMeta = (item) => {
    const cat = catalogDict[item.id] || {};
    return {
      name: cat.name || item.name,
      badge: cat.badge || item.badge,
      priceLabel: cat.priceLabel || item.priceLabel,
      description: cat.description || item.description
    };
  };

  const [activeTab, setActiveTab] = useState('installed'); // 'installed' | 'catalog' | 'install' | 'sandbox'
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogFilter, setCatalogFilter] = useState('all'); // 'all' | 'free' | 'pro'
  const [pendingInstall, setPendingInstall] = useState(null); // { plugin, rawCode, source }
  const [pendingSandboxed, setPendingSandboxed] = useState(true);
  const [isConfirmingInstall, setIsConfirmingInstall] = useState(false);
  const [updatingPluginId, setUpdatingPluginId] = useState(null);
  
  // URL Input
  const [urlInput, setUrlInput] = useState('');
  const [isDownloading, setIsDownloading] = useState(false);
  
  // Raw Paste
  const [pasteCode, setPasteCode] = useState('');

  // Sandbox Code Editor
  const [sandboxCode, setSandboxCode] = useState(STARTER_PLUGIN_TEMPLATE);
  const [isSandboxRunning, setIsSandboxRunning] = useState(false);

  // Inspector for an installed plugin
  const [inspectedPlugin, setInspectedPlugin] = useState(null);

  const handleInstallFromUrl = async (e) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setIsDownloading(true);
    try {
      const preview = await previewPluginFromUrl(urlInput.trim());
      setPendingSandboxed(true);
      setPendingInstall(preview);
    } catch {
      // Toast handles display
    } finally {
      setIsDownloading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const preview = await previewPluginFromCode(text, `file:${file.name}`);
      setPendingSandboxed(true);
      setPendingInstall(preview);
      e.target.value = '';
    } catch {
      // Toast handles display
    }
  };

  const handleInstallFromPaste = async () => {
    if (!pasteCode.trim()) return;
    try {
      const preview = await previewPluginFromCode(pasteCode.trim(), 'pasted');
      setPendingSandboxed(true);
      setPendingInstall(preview);
    } catch {
      // Toast handles display
    }
  };

  const handleConfirmPendingInstall = async () => {
    if (!pendingInstall) return;
    setIsConfirmingInstall(true);
    try {
      await installPluginFromCode(pendingInstall.rawCode, pendingInstall.source, {
        sandboxed: pendingSandboxed
      });
      if (pendingInstall.source?.startsWith('url:')) setUrlInput('');
      if (pendingInstall.source === 'pasted') setPasteCode('');
      setPendingInstall(null);
      setActiveTab('installed');
    } catch {
      // Toast handles display
    } finally {
      setIsConfirmingInstall(false);
    }
  };

  const handleRunSandbox = async () => {
    setIsSandboxRunning(true);
    try {
      await installPluginFromCode(sandboxCode.trim(), 'sandbox');
      setActiveTab('installed');
    } catch (err) {
      // Toast handles display
    } finally {
      setIsSandboxRunning(false);
    }
  };

  const handleDownloadSandbox = () => {
    const blob = new Blob([sandboxCode], { type: 'application/javascript;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-plugin.js';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      onClick={embedded ? undefined : (e) => e.stopPropagation()}
      className={embedded
        ? 'flex-1 flex flex-col overflow-hidden text-gray-200 bg-ide-bg'
        : 'bg-ide-panel border border-ide-border rounded-xl shadow-2xl max-w-4xl w-full h-[620px] flex flex-col overflow-hidden text-gray-200'
      }
    >
      {/* Header */}
      <div className={`${embedded ? 'px-6 py-3.5 bg-ide-panel/50' : 'h-14 px-5 bg-ide-subpanel/50'} border-b border-ide-border flex flex-wrap items-center justify-between gap-3 flex-shrink-0`}>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Puzzle className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                {t('plugins.manager.title')}
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-300 border border-purple-500/20 font-normal">
                  {t('plugins.manager.activeCountBadge', { count: plugins.filter(p => p.status === 'active').length })}
                </span>
              </h2>
              <p className="text-[11px] text-gray-400">
                {t('plugins.manager.subtitle')}
              </p>
            </div>
          </div>

          {/* Tab Navigation */}
          <div className="flex items-center bg-ide-subpanel rounded-lg p-0.5 border border-ide-border">
            <button
              type="button"
              onClick={() => setActiveTab('installed')}
              className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                activeTab === 'installed'
                  ? 'bg-ide-accent text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {t('plugins.manager.tabInstalled', { count: plugins.length })}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('catalog')}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-all ${
                activeTab === 'catalog'
                  ? 'bg-ide-accent text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>{t('plugins.manager.tabCatalog')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('install')}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-all ${
                activeTab === 'install'
                  ? 'bg-ide-accent text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('plugins.manager.tabInstall')}</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('sandbox')}
              className={`flex items-center gap-1.5 px-3 py-1 text-xs font-medium rounded-md transition-all ${
                activeTab === 'sandbox'
                  ? 'bg-ide-accent text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>{t('plugins.manager.tabSandbox')}</span>
            </button>
          </div>

          {!embedded && onClose && (
            <button
              type="button"
              onClick={onClose}
              title={t('common.actions.close')}
              aria-label={t('common.actions.close')}
              className="text-gray-400 hover:text-white p-1 rounded-md hover:bg-ide-card transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* TAB 1: INSTALLED PLUGINS */}
          {activeTab === 'installed' && (
            <div className="space-y-4">
              {plugins.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-ide-border rounded-xl bg-ide-subpanel/20">
                  <Puzzle className="w-12 h-12 text-gray-600 mb-3" />
                  <h3 className="text-sm font-semibold text-gray-300 mb-1">
                    {t('plugins.manager.emptyTitle')}
                  </h3>
                  <p className="text-xs text-gray-500 max-w-md mb-5 leading-relaxed">
                    {t('plugins.manager.emptyDesc')}
                  </p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('catalog')}
                      className="px-3.5 py-1.5 rounded-lg bg-ide-accent hover:bg-ide-accentHover text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <Store className="w-3.5 h-3.5" />
                      <span>{t('plugins.manager.exploreCatalogBtn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('install')}
                      className="px-3.5 py-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-gray-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{t('plugins.manager.installManuallyBtn')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('sandbox')}
                      className="px-3.5 py-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-gray-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <Code className="w-3.5 h-3.5" />
                      <span>{t('plugins.manager.createOwnPluginBtn')}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {plugins.map((plugin) => {
                    const isActive = plugin.status === 'active';
                    const hasError = plugin.status === 'error';
                    const meta = getPluginMeta(plugin);

                    return (
                      <div
                        key={plugin.id}
                        className={`p-4 rounded-xl border transition-all ${
                          hasError
                            ? 'bg-rose-950/20 border-rose-800/50'
                            : isActive
                            ? 'bg-ide-card/80 border-ide-border hover:border-purple-500/40'
                            : 'bg-ide-subpanel/40 border-ide-border/50 opacity-75'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-start gap-3">
                            <div
                              className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${
                                isActive
                                  ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30'
                                  : 'bg-gray-800 text-gray-400 border border-gray-700'
                              }`}
                            >
                              <DynamicIcon name={plugin.icon} className="w-5 h-5" />
                            </div>

                            <div>
                              <div className="flex items-center gap-2">
                                <h4 className="text-sm font-semibold text-white">
                                  {meta.name}
                                </h4>
                                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-ide-subpanel border border-ide-border text-gray-400">
                                  v{plugin.version}
                                </span>
                                {plugin.author && (
                                  <span className="text-[10px] text-gray-500">
                                    {t('plugins.manager.byAuthor', { author: plugin.author })}
                                  </span>
                                )}
                                {plugin.isCore && (
                                  <span
                                    className="text-[10px] px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30 font-semibold"
                                    title={t('plugins.manager.coreBadgeTooltip')}
                                  >
                                    {t('plugins.manager.coreBadge')}
                                  </span>
                                )}
                                {plugin.verified && !plugin.isCore && (
                                  <span
                                    className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30"
                                    title={t('plugins.manager.verifiedBadgeTooltip')}
                                  >
                                    <ShieldCheck className="w-3 h-3" />
                                    <span>{t('plugins.manager.verifiedBadge')}</span>
                                  </span>
                                )}
                                {plugin.pricing === 'pro' && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold">
                                    {t('plugins.manager.proBadge')}
                                  </span>
                                )}
                                {plugin.sandboxed && (
                                  <span
                                    className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30"
                                    title={t('plugins.manager.sandboxBadgeTooltip')}
                                  >
                                    <Shield className="w-3 h-3" />
                                    <span>{t('plugins.manager.sandboxBadge')}</span>
                                  </span>
                                )}

                                {/* Status Badge */}
                                {hasError ? (
                                  <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                                    <AlertTriangle className="w-3 h-3" />
                                    <span>{t('plugins.manager.statusError')}</span>
                                  </span>
                                ) : isActive ? (
                                  <span className="flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                    <CheckCircle2 className="w-3 h-3" />
                                    <span>{t('plugins.manager.statusActive')}</span>
                                  </span>
                                ) : (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-700/50 text-gray-400 border border-gray-600/40">
                                    {t('plugins.manager.statusDisabled')}
                                  </span>
                                )}
                              </div>

                              <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                                {meta.description || t('plugins.manager.noDescription')}
                              </p>

                              {/* Permissions List */}
                              {plugin.permissions && plugin.permissions.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                                  <span className="text-[10px] text-gray-500 font-mono">{t('plugins.manager.permissionsLabel')}</span>
                                  {plugin.permissions.map(perm => (
                                    <span
                                      key={perm}
                                      className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-ide-subpanel text-gray-300 border border-ide-border"
                                      title={getPermissionDesc(perm)}
                                    >
                                      {perm}
                                    </span>
                                  ))}
                                </div>
                              )}

                              {/* Error Message if any */}
                              {hasError && plugin.error && (
                                <div className="mt-2.5 p-2 rounded bg-rose-950/40 border border-rose-900/60 text-rose-300 text-[11px] font-mono whitespace-pre-wrap">
                                  {plugin.error}
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Action Controls */}
                          <div className="flex items-center gap-2 flex-shrink-0">
                            {(plugin.updateUrl || plugin.source?.startsWith('url:')) && (
                              <button
                                type="button"
                                disabled={updatingPluginId === plugin.id}
                                onClick={async () => {
                                  setUpdatingPluginId(plugin.id);
                                  try {
                                    await updatePlugin(plugin.id);
                                  } finally {
                                    setUpdatingPluginId(null);
                                  }
                                }}
                                className="p-1.5 rounded-md hover:bg-ide-subpanel text-gray-400 hover:text-sky-300 transition-colors"
                                title={t('plugins.manager.checkUpdateTooltip')}
                              >
                                <RefreshCw className={`w-4 h-4 ${updatingPluginId === plugin.id ? 'animate-spin text-sky-400' : ''}`} />
                              </button>
                            )}

                            {/* Sandbox / Direct Mode Toggle */}
                            {!plugin.verified && (
                              <button
                                type="button"
                                onClick={() => setPluginSandboxMode(plugin.id, !plugin.sandboxed)}
                                className={`p-1.5 rounded-md transition-colors ${
                                  plugin.sandboxed
                                    ? 'text-indigo-300 hover:bg-indigo-950/40'
                                    : 'text-amber-400 hover:bg-amber-950/40'
                                }`}
                                title={
                                  plugin.sandboxed
                                    ? t('plugins.manager.sandboxToggleToDirectTooltip')
                                    : t('plugins.manager.sandboxToggleToSandboxTooltip')
                                }
                              >
                                <Shield className="w-4 h-4" />
                              </button>
                            )}

                            {/* Source inspector */}
                            <button
                              type="button"
                              onClick={() => setInspectedPlugin(plugin)}
                              className="p-1.5 rounded-md hover:bg-ide-subpanel text-gray-400 hover:text-gray-200 transition-colors"
                              title={t('plugins.manager.showCodeTooltip')}
                            >
                              <Code className="w-4 h-4" />
                            </button>

                            {/* Enable / Disable Toggle */}
                            <button
                              type="button"
                              onClick={() => togglePlugin(plugin.id)}
                              className={`p-1.5 rounded-md transition-colors ${
                                isActive
                                  ? 'text-emerald-400 hover:bg-emerald-950/40'
                                  : 'text-gray-500 hover:bg-gray-800'
                              }`}
                              title={isActive ? t('plugins.manager.disablePluginTooltip') : t('plugins.manager.enablePluginTooltip')}
                            >
                              <Power className="w-4 h-4" />
                            </button>

                            {/* Uninstall Button (third-party / custom plugins only) */}
                            {!plugin.isCore && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(t('plugins.manager.uninstallConfirm', { name: meta.name }))) {
                                    uninstallPlugin(plugin.id, true);
                                  }
                                }}
                                className="p-1.5 rounded-md hover:bg-rose-950/40 text-gray-500 hover:text-rose-400 transition-colors"
                                title={t('plugins.manager.uninstallTooltip')}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CATALOG & PRO STORE */}
          {activeTab === 'catalog' && (
            <div className="space-y-4">
              {/* Filter & Search Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-ide-border">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder={t('plugins.manager.searchCatalogPlaceholder')}
                    className="w-full bg-ide-subpanel border border-ide-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-ide-accent"
                  />
                </div>

                <div className="flex items-center bg-ide-subpanel rounded-lg p-0.5 border border-ide-border self-start sm:self-auto">
                  {[
                    { id: 'all', label: t('plugins.manager.filterAll') },
                    { id: 'free', label: t('plugins.manager.filterFree') },
                    { id: 'pro', label: t('plugins.manager.filterPro') }
                  ].map(chip => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setCatalogFilter(chip.id)}
                      className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${
                        catalogFilter === chip.id
                          ? 'bg-ide-accent text-white shadow-sm'
                          : 'text-gray-400 hover:text-gray-200'
                      }`}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Catalog Items */}
              <div className="grid grid-cols-1 gap-3">
                {BUILTIN_PLUGIN_CATALOG.filter(item => {
                  const catMeta = getCatalogMeta(item);
                  const matchesFilter = catalogFilter === 'all' || (item.pricing || 'free') === catalogFilter;
                  const q = catalogSearch.trim().toLowerCase();
                  if (!q) return matchesFilter;
                  const haystack = `${catMeta.name} ${catMeta.description} ${item.name} ${item.description} ${(item.tags || []).join(' ')}`.toLowerCase();
                  return matchesFilter && haystack.includes(q);
                }).map(item => {
                  const catMeta = getCatalogMeta(item);
                  const installedRecord = plugins.find(p => p.id === item.id);
                  const isInstalled = Boolean(installedRecord);
                  const isPro = item.pricing === 'pro';

                  return (
                    <div
                      key={item.id}
                      className={`p-4 rounded-xl border flex items-start justify-between gap-4 transition-all ${
                        isPro
                          ? 'border-amber-500/30 bg-gradient-to-br from-amber-950/15 via-ide-card/80 to-ide-card/60'
                          : 'border-ide-border bg-ide-card/75 hover:border-sky-500/40'
                      }`}
                    >
                      <div className="flex items-start gap-3 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-lg border flex items-center justify-center flex-shrink-0 ${
                            isPro
                              ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
                              : 'bg-sky-500/15 border-sky-500/30 text-sky-400'
                          }`}
                        >
                          <DynamicIcon name={item.icon} className="w-5 h-5" />
                        </div>

                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-semibold text-white">{catMeta.name}</span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-ide-subpanel border border-ide-border text-gray-400">
                              v{item.version}
                            </span>
                            {item.verified && (
                              <span
                                className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30"
                                title={t('plugins.manager.verifiedBadgeTooltip')}
                              >
                                <ShieldCheck className="w-3 h-3" />
                                <span>{t('plugins.manager.verifiedBadge')}</span>
                              </span>
                            )}
                            {isPro ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold">
                                {catMeta.priceLabel || t('plugins.manager.filterPro')}
                              </span>
                            ) : catMeta.badge ? (
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                                {catMeta.badge}
                              </span>
                            ) : null}
                          </div>

                          <p className="text-xs text-gray-400 mt-1 leading-relaxed">
                            {catMeta.description}
                          </p>

                          <div className="flex flex-wrap gap-1 mt-2.5">
                            {item.permissions.map(perm => (
                              <span
                                key={perm}
                                className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-ide-subpanel text-gray-300 border border-ide-border"
                                title={getPermissionDesc(perm)}
                              >
                                {perm}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        {isInstalled ? (
                          <button
                            type="button"
                            onClick={() => {
                              if (confirm(t('plugins.manager.uninstallConfirm', { name: catMeta.name }))) {
                                uninstallPlugin(item.id, true);
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-500/40 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>{t('plugins.manager.removeBtn')}</span>
                          </button>
                        ) : item.rawCode ? (
                          <button
                            type="button"
                            onClick={async () => {
                              await installPluginFromCode(item.rawCode, 'catalog');
                              setActiveTab('installed');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{t('plugins.manager.installBtn')}</span>
                          </button>
                        ) : item.purchaseUrl ? (
                          <a
                            href={item.purchaseUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>{t('plugins.manager.getProBtn')}</span>
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveTab('install')}
                            className="px-3 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-300 border border-amber-500/40 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                            title={t('plugins.manager.loadJsTooltip')}
                          >
                            <Lock className="w-3.5 h-3.5" />
                            <span>{t('plugins.manager.loadJsBtn')}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: INSTALL */}
          {activeTab === 'install' && (
            <div className="space-y-6 max-w-2xl mx-auto py-2">
              <div className="p-3 rounded-xl border border-amber-500/30 bg-amber-950/20 flex items-start gap-2.5 text-[11px] text-amber-200">
                <ShieldAlert className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <span>
                  {t('plugins.manager.installWarningNotice')}
                </span>
              </div>

              {/* Method A: Remote URL */}
              <div className="p-4 rounded-xl border border-ide-border bg-ide-card/60 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-white">{t('plugins.manager.installFromUrlTitle')}</h3>
                    <p className="text-[11px] text-gray-400">
                      {t('plugins.manager.installFromUrlDesc')}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleInstallFromUrl} className="flex gap-2">
                  <input
                    type="url"
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="https://raw.githubusercontent.com/.../plugin.js"
                    className="flex-1 bg-ide-subpanel border border-ide-border rounded-lg px-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-ide-accent font-mono"
                  />
                  <button
                    type="submit"
                    disabled={isDownloading || !urlInput.trim()}
                    className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      isDownloading || !urlInput.trim()
                        ? 'bg-ide-subpanel text-gray-500 cursor-not-allowed'
                        : 'bg-ide-accent hover:bg-ide-accentHover text-white'
                    }`}
                  >
                    {isDownloading ? t('plugins.manager.downloadingBtn') : t('plugins.manager.installBtn')}
                  </button>
                </form>
              </div>

              {/* Method B: File Upload */}
              <div className="p-4 rounded-xl border border-ide-border bg-ide-card/60 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-white">{t('plugins.manager.installLocalFileTitle')}</h3>
                    <p className="text-[11px] text-gray-400">
                      {t('plugins.manager.installLocalFileDesc')}
                    </p>
                  </div>
                </div>

                <label className="border-2 border-dashed border-ide-border hover:border-purple-500/60 rounded-xl p-6 flex flex-col items-center justify-center cursor-pointer transition-colors bg-ide-subpanel/30">
                  <Upload className="w-8 h-8 text-gray-500 mb-2" />
                  <span className="text-xs font-medium text-gray-300">
                    {t('plugins.manager.dropJsPrompt')}
                  </span>
                  <span className="text-[10px] text-gray-500 mt-1">
                    {t('plugins.manager.dropJsHint')}
                  </span>
                  <input
                    type="file"
                    accept=".js,.mjs"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Method C: Paste Raw Code */}
              <div className="p-4 rounded-xl border border-ide-border bg-ide-card/60 space-y-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-pink-500/20 text-pink-400 flex items-center justify-center">
                    <Code className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-white">{t('plugins.manager.pasteCodeTitle')}</h3>
                    <p className="text-[11px] text-gray-400">
                      {t('plugins.manager.pasteCodeDesc')}
                    </p>
                  </div>
                </div>

                <textarea
                  value={pasteCode}
                  onChange={(e) => setPasteCode(e.target.value)}
                  placeholder="export default { id: '...', activate(api) { ... } };"
                  rows={4}
                  className="w-full bg-ide-subpanel border border-ide-border rounded-lg p-2.5 text-xs text-white placeholder-gray-500 font-mono resize-none focus:outline-none focus:border-ide-accent"
                />

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={handleInstallFromPaste}
                    disabled={!pasteCode.trim()}
                    className={`px-4 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      pasteCode.trim()
                        ? 'bg-ide-accent hover:bg-ide-accentHover text-white'
                        : 'bg-ide-subpanel text-gray-500 cursor-not-allowed'
                    }`}
                  >
                    {t('plugins.manager.installCodeBtn')}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: DEVELOPER STUDIO (SANDBOX) */}
          {activeTab === 'sandbox' && (
            <div className="flex flex-col h-full gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xs font-semibold text-white flex items-center gap-2">
                    {t('plugins.manager.sandboxHeading')}
                  </h3>
                  <p className="text-[11px] text-gray-400">
                    {t('plugins.manager.sandboxDesc')}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadSandbox}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-ide-subpanel hover:bg-ide-card border border-ide-border text-xs text-gray-300 transition-colors"
                    title={t('plugins.manager.downloadJsTooltip')}
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{t('plugins.manager.exportJsBtn')}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRunSandbox}
                    disabled={isSandboxRunning}
                    className="flex items-center gap-1.5 px-3 py-1 rounded-md bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-medium transition-all shadow-md shadow-purple-900/30"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>{t('plugins.manager.runAndInstallBtn')}</span>
                  </button>
                </div>
              </div>

              {/* CodeMirror Studio Editor */}
              <div className="flex-1 rounded-xl border border-ide-border overflow-hidden bg-[#0d0e14]">
                <CodeMirror
                  value={sandboxCode}
                  height="390px"
                  theme={oneDark}
                  extensions={[javascript()]}
                  onChange={(val) => setSandboxCode(val)}
                  className="text-xs font-mono"
                />
              </div>
            </div>
          )}
        </div>

        {/* Permission Consent Dialog (Modal in Modal) */}
        {pendingInstall && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              setPendingInstall(null);
            }}
            className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 backdrop-blur-md p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-ide-panel border border-amber-500/40 rounded-xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 border-b border-ide-border flex items-center justify-between bg-amber-950/20">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-400" />
                  <span className="text-xs font-semibold text-white">
                    {t('plugins.manager.confirmPermissionsTitle')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingInstall(null)}
                  title={t('common.actions.close')}
                  aria-label={t('common.actions.close')}
                  className="text-gray-400 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 space-y-3 text-xs">
                <div className="p-3 rounded-lg bg-ide-subpanel border border-ide-border">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-white text-sm">{pendingInstall.plugin.name}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-ide-card border border-ide-border text-gray-400">
                      v{pendingInstall.plugin.version || '1.0.0'}
                    </span>
                  </div>
                  <div className="text-[11px] text-gray-400 mt-1">
                    ID: <span className="font-mono text-gray-300">{pendingInstall.plugin.id}</span>
                    {pendingInstall.plugin.author ? ` · ${t('plugins.manager.authorLabel', { author: pendingInstall.plugin.author })}` : ''}
                  </div>
                  <div className="text-[10px] text-gray-500 mt-1 truncate">
                    {t('plugins.manager.sourceLabel', { source: pendingInstall.source })}
                  </div>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-gray-300 mb-1.5">
                    {t('plugins.manager.requestedPermissionsCount', { count: (pendingInstall.plugin.permissions || []).length })}
                  </div>
                  {(pendingInstall.plugin.permissions || []).length === 0 ? (
                    <div className="text-[11px] text-gray-400 italic">
                      {t('plugins.manager.noSpecialPermissions')}
                    </div>
                  ) : (
                    <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                      {pendingInstall.plugin.permissions.map(perm => {
                        const isHighRisk = HIGH_RISK_PERMISSIONS.has(perm);
                        return (
                          <div
                            key={perm}
                            className={`p-2 rounded-lg border text-[11px] flex items-start justify-between gap-2 ${
                              isHighRisk
                                ? 'bg-rose-950/25 border-rose-500/40 text-rose-200'
                                : 'bg-ide-subpanel/70 border-ide-border text-gray-300'
                            }`}
                          >
                            <div>
                              <div className="font-mono font-semibold text-white">{perm}</div>
                              <div className="text-[10px] text-gray-400">
                                {permissionsDict[perm] || PERMISSION_DESCRIPTIONS[perm] || t('plugins.manager.customPermissionFallback')}
                              </div>
                            </div>
                            {isHighRisk && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 whitespace-nowrap">
                                {t('plugins.manager.elevatedPermissionBadge')}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <label className="flex items-start gap-2.5 p-2.5 rounded-lg bg-indigo-950/25 border border-indigo-500/30 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={pendingSandboxed}
                    onChange={(e) => setPendingSandboxed(e.target.checked)}
                    className="mt-0.5 accent-indigo-500 cursor-pointer"
                  />
                  <div>
                    <div className="text-[11px] font-semibold text-indigo-200 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5 text-indigo-400" />
                      <span>{t('plugins.manager.runInSandboxTitle')}</span>
                    </div>
                    <p className="text-[10px] text-gray-400 mt-0.5 leading-relaxed">
                      {t('plugins.manager.runInSandboxDescPre')}<span className="font-mono">localStorage</span>{t('plugins.manager.runInSandboxDescPost')}
                    </p>
                  </div>
                </label>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-ide-border">
                  <button
                    type="button"
                    onClick={() => setPendingInstall(null)}
                    className="px-3 py-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-gray-300 text-xs"
                  >
                    {t('plugins.manager.cancelBtn')}
                  </button>
                  <button
                    type="button"
                    disabled={isConfirmingInstall}
                    onClick={handleConfirmPendingInstall}
                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{isConfirmingInstall ? t('plugins.manager.installingBtn') : t('plugins.manager.acceptAndInstallBtn')}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Code Inspector Dialog (Modal in Modal) */}
        {inspectedPlugin && (() => {
          const inspectedMeta = getPluginMeta(inspectedPlugin);
          return (
            <div
              onClick={(e) => {
                e.stopPropagation();
                setInspectedPlugin(null);
              }}
              className="fixed inset-0 z-60 flex items-center justify-center bg-black/80 backdrop-blur-md p-6"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-ide-panel border border-ide-border rounded-xl shadow-2xl max-w-2xl w-full flex flex-col h-[500px] overflow-hidden"
              >
                <div className="px-4 py-3 border-b border-ide-border flex items-center justify-between bg-ide-subpanel/50">
                  <div className="flex items-center gap-2">
                    <Code className="w-4 h-4 text-purple-400" />
                    <span className="text-xs font-semibold text-white">
                      {t('plugins.manager.sourceCodeModalTitle', { name: inspectedMeta.name })}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedPlugin(null)}
                    title={t('common.actions.close')}
                    aria-label={t('common.actions.close')}
                    className="text-gray-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex-1 overflow-auto bg-[#0d0e14] p-3">
                  <pre className="text-xs font-mono text-gray-300 leading-relaxed whitespace-pre-wrap select-text">
                    <code>
                      {inspectedPlugin.rawCode ||
                        `/**\n * ${t('plugins.manager.corePluginHeader')}\n * ID: ${inspectedPlugin.id}\n * Name: ${inspectedMeta.name}\n * Version: ${inspectedPlugin.version}\n * Status: ${inspectedPlugin.status}\n * ${t('plugins.manager.permissionsLabel')} ${(inspectedPlugin.permissions || []).join(', ') || t('plugins.manager.noneLabel')}\n * Description: ${inspectedMeta.description}\n */\nexport default {\n  id: "${inspectedPlugin.id}",\n  name: "${inspectedMeta.name}",\n  version: "${inspectedPlugin.version}",\n  isCore: true\n};`}
                    </code>
                  </pre>
                </div>
              </div>
            </div>
          );
        })()}
    </div>
  );
}

export default function PluginsModal() {
  const { isPluginsModalOpen, setIsPluginsModalOpen } = usePlugins();

  if (!isPluginsModalOpen) return null;

  return (
    <div
      onClick={() => setIsPluginsModalOpen(false)}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-in fade-in select-none"
    >
      <PluginsManagerView embedded={false} onClose={() => setIsPluginsModalOpen(false)} />
    </div>
  );
}
