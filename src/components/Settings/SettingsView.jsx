import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { usePlugins } from '../../context/PluginContext';
import { useAreaTab } from '../../context/NavigationContext';
import { useTranslation } from '../../context/I18nContext';
import { t as rawT } from '../../i18n/index.js';
import { DynamicIcon, PluginsManagerView } from '../Modals/PluginsModal';
import PluginDomContainer from '../PluginDomContainer';
import LanguageSelector from '../LanguageSelector';
import { PROVIDER_OPTIONS, CAPABILITY_OPTIONS } from '../Modals/ApiProfileModal';
import ModelInspectorModal from '../Modals/ModelInspectorModal';
import { testProviderConnection } from '../../utils/api';
import {
  Key,
  Layers,
  Plus,
  Trash2,
  Edit3,
  Download,
  Upload,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Zap,
  Globe,
  Sparkles,
  Puzzle,
  Lock,
  Unlock,
  Settings as SettingsIcon,
  HelpCircle,
  Check,
  RefreshCw,
  Shield,
  ShieldOff,
  MessageSquare,
  RotateCcw
} from 'lucide-react';

export default function SettingsView() {
  const { t, language, languages } = useTranslation();
  const {
    endpoints,
    setEndpoints,
    primaryEndpointId,
    setPrimaryEndpointId,
    secondaryEndpointId,
    setSecondaryEndpointId,
    imageEndpointId,
    setImageEndpointId,
    voiceEndpointId,
    setVoiceEndpointId,
    videoEndpointId,
    setVideoEndpointId,
    musicEndpointId,
    setMusicEndpointId,
    deleteEndpoint,
    settings,
    updateSettings,
    censorshipEnabled,
    updateCensorshipEnabled,
    setAppMode,
    openApiProfileModal,
    setIsPermissionsOpen,
    permissions,
    providerModelsCache,
    syncProviderModels,
    isLoadingModels,
    dailyPricingCache,
    isSyncingDailyPrices,
    syncDailyPrices
  } = useApp();

  const [activeMenuTab, setActiveMenuTab] = useAreaTab('settings', 'api'); // 'api' | 'plugins' | 'permissions' | panelId
  const [healthStatusMap, setHealthStatusMap] = useState({}); // { [epId]: { loading, success, message, latencyMs } }
  const [feedbackNotice, setFeedbackNotice] = useState(null);
  const [selectedEndpointForInspector, setSelectedEndpointForInspector] = useState(null);
  const [scanningEndpointId, setScanningEndpointId] = useState(null);
  const [promptSubTab, setPromptSubTab] = useState('partner'); // 'partner' | 'coder' | 'sysprompt'
  const [selectedCoderRoleId, setSelectedCoderRoleId] = useState('coder');
  const [promptEditLanguage, setPromptEditLanguage] = useState(language || 'en');
  const [promptTextState, setPromptTextState] = useState('');
  const [promptNotice, setPromptNotice] = useState(null);
  const { settingsPanels, plugins = [] } = usePlugins();
  const activePluginPanel = settingsPanels.find(p => p.id === activeMenuTab) || null;

  // Sync promptTextState whenever promptSubTab, selectedCoderRoleId, promptEditLanguage, or settings changes
  useEffect(() => {
    if (promptSubTab === 'partner') {
      const customPrompts = settings?.partnerMasterPrompts || {};
      if (customPrompts[promptEditLanguage] !== undefined) {
        setPromptTextState(customPrompts[promptEditLanguage]);
      } else {
        const defaultForLang = rawT('chat.partner.masterPrompt', {}, promptEditLanguage);
        setPromptTextState(defaultForLang);
      }
    } else if (promptSubTab === 'coder') {
      const customRolePrompts = settings?.coderRolePrompts?.[promptEditLanguage] || {};
      if (customRolePrompts[selectedCoderRoleId] !== undefined) {
        setPromptTextState(customRolePrompts[selectedCoderRoleId]);
      } else {
        const defaultForLang = rawT(`chat.roles.${selectedCoderRoleId}.promptPrefix`, {}, promptEditLanguage);
        setPromptTextState(defaultForLang);
      }
    } else if (promptSubTab === 'sysprompt') {
      setPromptTextState(settings?.sysPrompt || rawT('chat.appContext.defaultSysPrompt', {}, promptEditLanguage));
    }
  }, [promptSubTab, selectedCoderRoleId, promptEditLanguage, settings?.partnerMasterPrompts, settings?.coderRolePrompts, settings?.sysPrompt]);

  const handleSavePrompt = () => {
    if (promptSubTab === 'partner') {
      const customPrompts = { ...(settings?.partnerMasterPrompts || {}) };
      customPrompts[promptEditLanguage] = promptTextState;
      updateSettings({
        ...settings,
        partnerMasterPrompts: customPrompts
      });
    } else if (promptSubTab === 'coder') {
      const allRolePrompts = { ...(settings?.coderRolePrompts || {}) };
      const langRoles = { ...(allRolePrompts[promptEditLanguage] || {}) };
      langRoles[selectedCoderRoleId] = promptTextState;
      allRolePrompts[promptEditLanguage] = langRoles;
      updateSettings({
        ...settings,
        coderRolePrompts: allRolePrompts
      });
    } else if (promptSubTab === 'sysprompt') {
      updateSettings({
        ...settings,
        sysPrompt: promptTextState
      });
    }
    setPromptNotice({ success: true, message: t('settings.view.savedPromptNotice') });
    setTimeout(() => setPromptNotice(null), 3000);
  };

  const handleResetPrompt = () => {
    if (promptSubTab === 'partner') {
      const customPrompts = { ...(settings?.partnerMasterPrompts || {}) };
      delete customPrompts[promptEditLanguage];
      updateSettings({
        ...settings,
        partnerMasterPrompts: customPrompts
      });
      const defaultForLang = rawT('chat.partner.masterPrompt', {}, promptEditLanguage);
      setPromptTextState(defaultForLang);
    } else if (promptSubTab === 'coder') {
      const allRolePrompts = { ...(settings?.coderRolePrompts || {}) };
      if (allRolePrompts[promptEditLanguage]) {
        const langRoles = { ...allRolePrompts[promptEditLanguage] };
        delete langRoles[selectedCoderRoleId];
        allRolePrompts[promptEditLanguage] = langRoles;
        updateSettings({
          ...settings,
          coderRolePrompts: allRolePrompts
        });
      }
      const defaultForLang = rawT(`chat.roles.${selectedCoderRoleId}.promptPrefix`, {}, promptEditLanguage);
      setPromptTextState(defaultForLang);
    } else if (promptSubTab === 'sysprompt') {
      const defaultForLang = rawT('chat.appContext.defaultSysPrompt', {}, promptEditLanguage);
      updateSettings({
        ...settings,
        sysPrompt: defaultForLang
      });
      setPromptTextState(defaultForLang);
    }
    setPromptNotice({ success: true, message: t('settings.view.resetPromptNotice') });
    setTimeout(() => setPromptNotice(null), 3000);
  };

  const handleQuickScan = async (e, ep) => {
    e.stopPropagation();
    setScanningEndpointId(ep.id);
    try {
      await syncProviderModels(ep.id, {
        endpoint: ep.endpoint,
        apiKey: ep.apiKey,
        customModels: ep.customModels || []
      });
    } finally {
      setScanningEndpointId(null);
    }
  };

  // Ping / Health-Check for a specific endpoint card
  const handleTestEndpointCard = async (e, ep) => {
    e.stopPropagation();
    setHealthStatusMap(prev => ({
      ...prev,
      [ep.id]: { loading: true, message: t('settings.view.testingConnection') }
    }));

    try {
      const res = await testProviderConnection({
        endpoint: ep.endpoint,
        apiKey: ep.apiKey,
        type: ep.type,
        model: ep.defaultModel,
        defaultModel: ep.defaultModel
      });

      setHealthStatusMap(prev => ({
        ...prev,
        [ep.id]: {
          loading: false,
          success: res.success,
          message: res.message,
          latencyMs: res.latencyMs
        }
      }));
    } catch (err) {
      setHealthStatusMap(prev => ({
        ...prev,
        [ep.id]: {
          loading: false,
          success: false,
          message: err.message || t('settings.view.connectionError')
        }
      }));
    }
  };

  // Export configuration
  const handleExport = () => {
    const hasKeys = endpoints.some(e => e.apiKey && e.apiKey.trim());
    let includeKeys = false;
    if (hasKeys) {
      includeKeys = window.confirm(
        'Sollen deine geheimen API-Keys in die Export-Datei aufgenommen werden?\n\n' +
        '• OK = MIT API-Keys exportieren (vertrauliches Backup, niemals veröffentlichen!)\n' +
        '• Abbrechen = SICHER OHNE API-Keys exportieren (empfohlen zum Teilen von Profilen)'
      );
    }

    const safeEndpoints = endpoints.map(ep => {
      if (includeKeys) return ep;
      const { apiKey: _k, ...rest } = ep || {};
      return { ...rest, apiKey: '' };
    });

    const exportData = {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      includesApiKeys: includeKeys,
      endpoints: safeEndpoints,
      primaryEndpointId,
      secondaryEndpointId,
      imageEndpointId,
      voiceEndpointId,
      settings
    };
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `byokspace-settings-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setFeedbackNotice({ success: true, message: t('settings.view.exportSuccess') });
    setTimeout(() => setFeedbackNotice(null), 3500);
  };

  // Import configuration
  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        if (Array.isArray(parsed.endpoints)) {
          setEndpoints(parsed.endpoints);
          localStorage.setItem('vibe_endpoints_v3', JSON.stringify(parsed.endpoints));
        }
        if (parsed.primaryEndpointId) setPrimaryEndpointId(parsed.primaryEndpointId);
        if (parsed.secondaryEndpointId) setSecondaryEndpointId(parsed.secondaryEndpointId);
        if (parsed.imageEndpointId) setImageEndpointId(parsed.imageEndpointId);
        if (parsed.voiceEndpointId) setVoiceEndpointId(parsed.voiceEndpointId);
        if (parsed.settings) updateSettings(parsed.settings);

        setFeedbackNotice({ success: true, message: t('settings.view.importSuccess') });
        setTimeout(() => setFeedbackNotice(null), 3500);
      } catch (err) {
        setFeedbackNotice({ success: false, message: t('settings.view.importParseError', { error: err.message }) });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const configuredEndpoints = (endpoints || []).filter(Boolean);
  const currentLangMeta = languages.find(l => l.code === language) || languages[0];

  return (
    <div className="flex-1 flex flex-col md:flex-row overflow-hidden bg-ide-bg text-gray-200">
      {/* 1. LEFT SIDEBAR MENU (Desktop) */}
      <aside className="hidden md:flex w-64 border-r border-ide-border bg-ide-panel/90 flex-col justify-between flex-shrink-0 select-none">
        <div>
          {/* Settings Sidebar Header */}
          <div className="p-4 border-b border-ide-border/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex items-center justify-center">
                <img src="/byokspace_logo_white.png" alt="Byokspace Logo" style={{ height: '2rem' }} className="w-auto object-contain" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">{t('settings.view.sidebarTitle')}</h2>
                <p className="text-[10px] text-gray-400">{t('settings.view.sidebarSubtitle')}</p>
              </div>
            </div>
          </div>

          {/* Navigation Items */}
          <nav className="p-3 space-y-1.5">
            <button
              type="button"
              onClick={() => setActiveMenuTab('api')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeMenuTab === 'api'
                  ? 'bg-purple-600/20 text-white border border-purple-500/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Key className={`w-4 h-4 ${activeMenuTab === 'api' ? 'text-purple-400' : 'text-gray-500'}`} />
                <span>{t('settings.view.navApiConfig')}</span>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-medium ${
                configuredEndpoints.length > 0
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'bg-gray-800 text-gray-400'
              }`}>
                {configuredEndpoints.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMenuTab('plugins')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeMenuTab === 'plugins'
                  ? 'bg-purple-600/20 text-white border border-purple-500/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Puzzle className={`w-4 h-4 ${activeMenuTab === 'plugins' ? 'text-purple-400' : 'text-gray-500'}`} />
                <span>{t('settings.view.navPlugins')}</span>
              </div>
              <span className={`text-[10px] px-2 py-0.5 rounded-full font-mono font-medium ${
                plugins.filter(p => p.status === 'active').length > 0
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'bg-gray-800 text-gray-400'
              }`}>
                {plugins.filter(p => p.status === 'active').length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMenuTab('language')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeMenuTab === 'language'
                  ? 'bg-purple-600/20 text-white border border-purple-500/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Globe className={`w-4 h-4 ${activeMenuTab === 'language' ? 'text-purple-400' : 'text-gray-500'}`} />
                <span>{t('settings.view.navLanguage')}</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-medium bg-purple-500/20 text-purple-300 border border-purple-500/40">
                {currentLangMeta.shortLabel}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMenuTab('prompts')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeMenuTab === 'prompts'
                  ? 'bg-purple-600/20 text-white border border-purple-500/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <MessageSquare className={`w-4 h-4 ${activeMenuTab === 'prompts' ? 'text-purple-400' : 'text-gray-500'}`} />
                <span>{t('settings.view.navPrompts')}</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-mono font-medium bg-purple-500/20 text-purple-300 border border-purple-500/40">
                AI
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveMenuTab('context')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeMenuTab === 'context'
                  ? 'bg-purple-600/20 text-white border border-purple-500/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Layers className={`w-4 h-4 ${activeMenuTab === 'context' ? 'text-purple-400' : 'text-gray-500'}`} />
                <span>{t('settings.view.navContext')}</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveMenuTab('permissions');
                if (typeof setIsPermissionsOpen === 'function') {
                  setIsPermissionsOpen(true);
                }
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeMenuTab === 'permissions'
                  ? 'bg-purple-600/20 text-white border border-purple-500/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                {permissions === 'rw' ? (
                  <Unlock className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Lock className="w-4 h-4 text-amber-400" />
                )}
                <span>{t('settings.view.navFilesystemAccess')}</span>
              </div>
              <span className={`text-[9px] px-1.5 py-0.5 rounded font-mono ${
                permissions === 'rw' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
              }`}>
                {permissions === 'rw' ? 'RW' : 'RO'}
              </span>
            </button>

            {settingsPanels.length > 0 && (
              <div className="pt-3 mt-3 border-t border-ide-border/60 space-y-1">
                <div className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-wider text-gray-500">
                  {t('settings.view.pluginSettingsSection')}
                </div>
                {settingsPanels.map(panel => (
                  <button
                    key={panel.id}
                    type="button"
                    onClick={() => setActiveMenuTab(panel.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                      activeMenuTab === panel.id
                        ? 'bg-purple-600/20 text-white border border-purple-500/40 shadow-sm'
                        : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/60'
                    }`}
                  >
                    <DynamicIcon name={panel.icon || 'Puzzle'} className="w-4 h-4 text-purple-400" />
                    <span className="truncate">{panel.titleKey ? t(panel.titleKey) : (panel.title || 'Plugin')}</span>
                  </button>
                ))}
              </div>
            )}
          </nav>
        </div>

        {/* Back to Workspace Button at the Bottom */}
        <div className="p-3 border-t border-ide-border/80">
          <button
            type="button"
            onClick={() => setAppMode('code')}
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white border border-ide-border text-xs font-medium transition-all shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t('settings.view.backToWorkspace')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Navigation Tab Bar for Settings */}
      <div className="md:hidden flex items-center bg-ide-panel border-b border-ide-border p-1.5 gap-1.5 overflow-x-auto no-scrollbar flex-shrink-0">
        <button
          type="button"
          onClick={() => setAppMode('code')}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-ide-card text-gray-300 text-xs font-medium whitespace-nowrap flex-shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>{t('common.actions.back')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveMenuTab('api')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all ${
            activeMenuTab === 'api' ? 'bg-purple-600 text-white shadow-sm' : 'bg-ide-subpanel text-gray-300'
          }`}
        >
          <Key className="w-3.5 h-3.5" />
          <span>{t('settings.view.navApiConfig')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveMenuTab('plugins')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all ${
            activeMenuTab === 'plugins' ? 'bg-purple-600 text-white shadow-sm' : 'bg-ide-subpanel text-gray-300'
          }`}
        >
          <Puzzle className="w-3.5 h-3.5" />
          <span>{t('settings.view.navPlugins')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveMenuTab('language')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all ${
            activeMenuTab === 'language' ? 'bg-purple-600 text-white shadow-sm' : 'bg-ide-subpanel text-gray-300'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>{t('settings.view.navLanguage')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveMenuTab('models')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all ${
            activeMenuTab === 'models' ? 'bg-purple-600 text-white shadow-sm' : 'bg-ide-subpanel text-gray-300'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>{t('settings.view.navRoleModels')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveMenuTab('prompts')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all ${
            activeMenuTab === 'prompts' ? 'bg-purple-600 text-white shadow-sm' : 'bg-ide-subpanel text-gray-300'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5" />
          <span>{t('settings.view.navPrompts')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveMenuTab('context')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all ${
            activeMenuTab === 'context' ? 'bg-purple-600 text-white shadow-sm' : 'bg-ide-subpanel text-gray-300'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>{t('settings.view.navContext')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveMenuTab('permissions')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all ${
            activeMenuTab === 'permissions' ? 'bg-purple-600 text-white shadow-sm' : 'bg-ide-subpanel text-gray-300'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>{t('settings.view.navFilesystemAccess')}</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveMenuTab('backup')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all ${
            activeMenuTab === 'backup' ? 'bg-purple-600 text-white shadow-sm' : 'bg-ide-subpanel text-gray-300'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          <span>{t('settings.view.navBackup')}</span>
        </button>
        {settingsPanels.map(panel => (
          <button
            key={panel.id}
            type="button"
            onClick={() => setActiveMenuTab(panel.id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex-shrink-0 transition-all ${
              activeMenuTab === panel.id ? 'bg-purple-600 text-white shadow-sm' : 'bg-ide-subpanel text-gray-300'
            }`}
          >
            <DynamicIcon name={panel.icon || 'Puzzle'} className="w-3.5 h-3.5" />
            <span>{panel.titleKey ? t(panel.titleKey) : (panel.title || 'Plugin')}</span>
          </button>
        ))}
      </div>

      {/* 2. RIGHT MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col overflow-hidden bg-ide-bg">
        {activePluginPanel ? (
          <>
            <div className="px-6 py-4 border-b border-ide-border/80 bg-ide-panel/50 flex-shrink-0">
              <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-1">
                <span>{t('settings.view.breadcrumbSettings')}</span>
                <span>›</span>
                <span className="text-purple-400 font-medium">{activePluginPanel.titleKey ? t(activePluginPanel.titleKey) : activePluginPanel.title}</span>
              </div>
              <h1 className="text-lg font-bold text-white flex items-center gap-2.5">
                <DynamicIcon name={activePluginPanel.icon || 'Puzzle'} className="w-5 h-5 text-purple-400" />
                <span>{activePluginPanel.titleKey ? t(activePluginPanel.titleKey) : activePluginPanel.title}</span>
              </h1>
              {activePluginPanel.description && (
                <p className="text-xs text-gray-400 mt-0.5">{activePluginPanel.description}</p>
              )}
            </div>
            <PluginDomContainer
              renderFn={activePluginPanel.render}
              className="flex-1 overflow-y-auto p-6"
              label="PluginSettingsPanel"
            />
          </>
        ) : activeMenuTab === 'context' ? (
          <>
            <div className="px-6 py-4 border-b border-ide-border/80 bg-ide-panel/50 flex-shrink-0">
              <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-1">
                <span>{t('settings.view.breadcrumbSettings')}</span>
                <span>›</span>
                <span className="text-purple-400 font-medium">{t('settings.view.breadcrumbContext')}</span>
              </div>
              <h1 className="text-lg font-bold text-white flex items-center gap-2.5">
                <Layers className="w-5 h-5 text-purple-400" />
                <span>{t('settings.view.contextSectionTitle')}</span>
              </h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {t('settings.view.contextSectionDesc')}
              </p>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-3xl p-5 rounded-2xl bg-ide-panel/80 border border-ide-border space-y-3">
                <label htmlFor="project-context-limit-behavior" className="block text-sm font-semibold text-white">
                  {t('settings.view.contextLimitBehaviorLabel')}
                </label>
                <select
                  id="project-context-limit-behavior"
                  value={settings?.projectContextLimitBehavior || 'ask'}
                  onChange={e => updateSettings({
                    ...settings,
                    projectContextLimitBehavior: e.target.value
                  })}
                  className="w-full max-w-xl bg-ide-card border border-ide-border rounded-xl px-3 py-2 text-sm text-gray-200 focus:outline-none focus:border-purple-500/80"
                >
                  <option value="ask">{t('settings.view.contextLimitBehaviorAsk')}</option>
                  <option value="limited">{t('settings.view.contextLimitBehaviorLimited')}</option>
                  <option value="all">{t('settings.view.contextLimitBehaviorAll')}</option>
                </select>
                <p className="text-xs text-gray-400">
                  {t('settings.view.contextLimitBehaviorNote')}
                </p>
              </div>
            </div>
          </>
        ) : activeMenuTab === 'prompts' ? (
          <>
            <div className="px-6 py-4 border-b border-ide-border/80 bg-ide-panel/50 flex-shrink-0">
              <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-1">
                <span>{t('settings.view.breadcrumbSettings')}</span>
                <span>›</span>
                <span className="text-purple-400 font-medium">{t('settings.view.breadcrumbPrompts')}</span>
              </div>
              <h1 className="text-lg font-bold text-white flex items-center gap-2.5">
                <MessageSquare className="w-5 h-5 text-purple-400" />
                <span>{t('settings.view.promptsSectionTitle')}</span>
              </h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {t('settings.view.promptsSectionDesc')}
              </p>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Category Sub-Navigation */}
              <div className="flex items-center gap-2 border-b border-ide-border pb-3 overflow-x-auto no-scrollbar flex-nowrap">
                <button
                  type="button"
                  onClick={() => setPromptSubTab('partner')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    promptSubTab === 'partner'
                      ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40 shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {t('settings.view.promptCategoryPartner')}
                </button>
                <button
                  type="button"
                  onClick={() => setPromptSubTab('coder')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    promptSubTab === 'coder'
                      ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40 shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {t('settings.view.promptCategoryCoder')}
                </button>
                <button
                  type="button"
                  onClick={() => setPromptSubTab('sysprompt')}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition-all ${
                    promptSubTab === 'sysprompt'
                      ? 'bg-purple-600/20 text-purple-300 border border-purple-500/40 shadow-sm'
                      : 'text-gray-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {t('settings.view.promptCategorySysPrompt')}
                </button>
              </div>

              <div className="max-w-4xl p-5 rounded-2xl bg-ide-panel/80 border border-ide-border space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-purple-400" />
                      {promptSubTab === 'partner'
                        ? t('settings.view.partnerMasterPromptTitle')
                        : promptSubTab === 'coder'
                        ? t('settings.view.coderRolesPromptTitle')
                        : t('settings.view.coderSysPromptTitle')}
                    </h2>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {promptSubTab === 'partner'
                        ? t('settings.view.partnerMasterPromptDesc')
                        : promptSubTab === 'coder'
                        ? t('settings.view.coderRolesPromptDesc')
                        : t('settings.view.coderSysPromptDesc')}
                    </p>
                  </div>

                  {/* Language Selector for Prompt */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-400">{t('settings.view.languageSelectLabel')}</span>
                    <div className="flex items-center gap-1 bg-ide-card p-1 rounded-xl border border-ide-border">
                      {languages.map(l => (
                        <button
                          key={l.code}
                          type="button"
                          onClick={() => setPromptEditLanguage(l.code)}
                          className={`px-2.5 py-1 text-xs rounded-lg font-medium transition-all ${
                            promptEditLanguage === l.code
                              ? 'bg-purple-600 text-white shadow-sm'
                              : 'text-gray-400 hover:text-white hover:bg-white/5'
                          }`}
                        >
                          {l.nativeName} ({l.shortLabel})
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Role Switcher if in 'coder' mode */}
                {promptSubTab === 'coder' && (
                  <div className="flex items-center gap-2 pt-1 border-t border-ide-border/50">
                    <span className="text-xs text-gray-400">{t('settings.view.selectRoleLabel')}</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { id: 'coder', name: t('chat.roles.coder.name') },
                        { id: 'planner', name: t('chat.roles.planner.name') },
                        { id: 'reviewer', name: t('chat.roles.reviewer.name') },
                        { id: 'security', name: t('chat.roles.security.name') },
                        { id: 'tester', name: t('chat.roles.tester.name') }
                      ].map(r => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setSelectedCoderRoleId(r.id)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                            selectedCoderRoleId === r.id
                              ? 'bg-purple-600/30 text-purple-200 border border-purple-500/50 shadow-sm'
                              : 'bg-ide-card/80 text-gray-400 hover:text-gray-200 border border-ide-border'
                          }`}
                        >
                          {r.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Textarea for Prompt */}
                <div className="space-y-2">
                  <textarea
                    rows={16}
                    value={promptTextState}
                    onChange={(e) => setPromptTextState(e.target.value)}
                    className="w-full bg-ide-card border border-ide-border rounded-xl p-3.5 text-xs text-gray-200 font-mono leading-relaxed focus:outline-none focus:border-purple-500/80 focus:ring-1 focus:ring-purple-500/40 resize-y"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-between pt-2">
                  <div className="flex items-center gap-2">
                    {promptNotice && (
                      <span className={`text-xs px-2.5 py-1 rounded-lg flex items-center gap-1.5 ${
                        promptNotice.success
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-red-500/20 text-red-300 border border-red-500/30'
                      }`}>
                        <Check className="w-3.5 h-3.5" />
                        {promptNotice.message}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetPrompt}
                      className="px-3 py-1.5 rounded-xl border border-ide-border bg-ide-card/60 text-xs text-gray-400 hover:text-gray-200 hover:bg-ide-card flex items-center gap-1.5 transition-all"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {t('settings.view.resetPromptBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={handleSavePrompt}
                      className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-xs text-white font-medium flex items-center gap-1.5 shadow-sm transition-all"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {t('settings.view.savePromptBtn')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : activeMenuTab === 'language' ? (
          <>
            <div className="px-6 py-4 border-b border-ide-border/80 bg-ide-panel/50 flex-shrink-0">
              <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-1">
                <span>{t('settings.view.breadcrumbSettings')}</span>
                <span>›</span>
                <span className="text-purple-400 font-medium">{t('settings.view.breadcrumbLanguage')}</span>
              </div>
              <h1 className="text-lg font-bold text-white flex items-center gap-2.5">
                <Globe className="w-5 h-5 text-purple-400" />
                <span>{t('settings.view.languageSectionTitle')}</span>
              </h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {t('settings.view.languageSectionDesc')}
              </p>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-3xl p-5 rounded-2xl bg-ide-panel/80 border border-ide-border space-y-4">
                <div>
                  <h2 className="text-sm font-semibold text-white">{t('settings.language.title')}</h2>
                  <p className="text-xs text-gray-400 mt-0.5">{t('settings.language.description')}</p>
                </div>
                <LanguageSelector variant="settings" />
              </div>
            </div>
          </>
        ) : activeMenuTab === 'plugins' ? (
          <>
            <div className="px-6 pt-4 pb-2 bg-ide-panel/50 flex-shrink-0">
              <div className="flex items-center gap-2 text-[11px] text-gray-400">
                <span>{t('settings.view.breadcrumbSettings')}</span>
                <span>›</span>
                <span className="text-purple-400 font-medium">{t('settings.view.breadcrumbPlugins')}</span>
              </div>
            </div>
            <PluginsManagerView embedded={true} />
          </>
        ) : (
        <>
        {/* Top Header of Main Area */}
        <div className="px-6 py-4 border-b border-ide-border/80 bg-ide-panel/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-shrink-0">
          <div>
            <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-1">
              <span>{t('settings.view.breadcrumbSettings')}</span>
              <span>›</span>
              <span className="text-purple-400 font-medium">{t('settings.view.breadcrumbApiConfig')}</span>
            </div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2.5">
              <span>{t('settings.view.apiHeading')}</span>
              <span className="text-[11px] font-normal px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                {t('settings.view.profilesActive', { count: configuredEndpoints.length })}
              </span>
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              {t('settings.view.apiSubheading')}
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
            {updateCensorshipEnabled && (
              <button
                type="button"
                onClick={() => updateCensorshipEnabled(!censorshipEnabled)}
                title={t('settings.view.censorshipTooltip')}
                className={`px-3 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 transition-all ${
                  censorshipEnabled
                    ? 'bg-amber-950/40 border-amber-800/60 text-amber-300 hover:bg-amber-900/50'
                    : 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300 hover:bg-emerald-900/50'
                }`}
              >
                {censorshipEnabled ? (
                  <Shield className="w-3.5 h-3.5 text-amber-400" />
                ) : (
                  <ShieldOff className="w-3.5 h-3.5 text-emerald-400" />
                )}
                <span>{t('settings.view.censorshipLabel')} <strong>{censorshipEnabled ? t('settings.view.censorshipOn') : t('settings.view.censorshipOff')}</strong></span>
              </button>
            )}

            <button
              type="button"
              onClick={handleExport}
              title={t('settings.view.exportTooltip')}
              className="px-3 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white text-xs flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>{t('settings.view.exportBtn')}</span>
            </button>

            <label
              title={t('settings.view.importTooltip')}
              className="px-3 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('settings.view.importBtn')}</span>
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() => openApiProfileModal(null)}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-medium flex items-center gap-1.5 transition-all shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>{t('settings.view.connectNewApi')}</span>
            </button>
          </div>
        </div>

        {/* Global Feedback Banner */}
        {feedbackNotice && (
          <div className={`px-6 py-2.5 text-xs flex items-center gap-2 border-b flex-shrink-0 ${
            feedbackNotice.success
              ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
              : 'bg-red-500/15 border-red-500/30 text-red-300'
          }`}>
            {feedbackNotice.success ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertCircle className="w-3.5 h-3.5" />}
            <span>{feedbackNotice.message}</span>
          </div>
        )}

        {/* Scrollable Cards & Content Container */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* CASE A: EMPTY STATE (NO PROFILES YET) */}
          {configuredEndpoints.length === 0 ? (
            <div className="max-w-2xl mx-auto my-12 p-8 rounded-2xl bg-gradient-to-b from-ide-panel to-ide-card/40 border border-ide-border shadow-2xl text-center space-y-5 animate-fade-in">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600/20 to-blue-600/20 border border-purple-500/30 flex items-center justify-center mx-auto text-purple-400 shadow-inner">
                <Key className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h3 className="text-lg font-bold text-white">{t('settings.view.emptyTitle')}</h3>
                <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                  {t('settings.view.emptyDesc')}
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => openApiProfileModal(null)}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-2 transition-all shadow-lg hover:scale-[1.02]"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('settings.view.connectNewApi')}</span>
                </button>
              </div>

              {/* Supported Provider Icons preview */}
              <div className="pt-4 border-t border-ide-border/60">
                <p className="text-[11px] text-gray-500 mb-2">{t('settings.view.supportedProvidersHint')}</p>
                <div className="flex items-center justify-center gap-3 text-lg opacity-80">
                  <span title="OpenAI">🤖</span>
                  <span title="Groq">⚡</span>
                  <span title="Requesty">🚀</span>
                  <span title="DeepSeek">🐋</span>
                  <span title="Anthropic">🎭</span>
                  <span title="Ollama">🦙</span>
                  <span title="LM Studio">💻</span>
                  <span title="Kie.ai">✨</span>
                </div>
              </div>
            </div>
          ) : (
            /* CASE B: PROFILE CARDS GRID */
            <div className="space-y-4">
              {/* Daily Pricing Status Banner */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-ide-card/60 border border-ide-border text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold shrink-0">
                    💰
                  </div>
                  <div>
                    <div className="font-semibold text-white flex items-center gap-2">
                      <span>{t('settings.view.dailyPricing.title')}</span>
                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                        {t('settings.view.dailyPricing.badge24h')}
                      </span>
                    </div>
                    <div className="text-gray-400 text-[11px] mt-0.5">
                      {t('settings.view.dailyPricing.statusDesc', {
                        count: Object.keys(dailyPricingCache || {}).length,
                        modelsCount: Object.values(dailyPricingCache || {}).reduce((acc, curr) => acc + Object.keys(curr?.models || {}).length, 0)
                      })}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => syncDailyPrices(true)}
                  disabled={isSyncingDailyPrices}
                  className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 hover:border-purple-500/50 transition-colors disabled:opacity-50 text-xs font-medium shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncingDailyPrices ? 'animate-spin text-purple-400' : ''}`} />
                  <span>{isSyncingDailyPrices ? t('settings.view.dailyPricing.syncing') : t('settings.view.dailyPricing.syncButton')}</span>
                </button>
              </div>

              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>{t('settings.view.editHintPrefix')} <strong>{t('settings.view.editHintAction')}</strong> {t('settings.view.editHintSuffix')}</span>
                <span>{t('settings.view.profilesConfigured', { count: configuredEndpoints.length })}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {configuredEndpoints.map((ep) => {
                  const isM1 = primaryEndpointId === ep.id;
                  const isM2 = secondaryEndpointId === ep.id;
                  const isImg = imageEndpointId === ep.id;
                  const isVoice = voiceEndpointId === ep.id;
                  const isVideo = videoEndpointId === ep.id;
                  const isMusic = musicEndpointId === ep.id;
                  const epProvider = PROVIDER_OPTIONS.find(p => p.id === ep.type) || { icon: '🌐', name: ep.name, tag: 'API' };
                  const epHealth = healthStatusMap[ep.id];
                  const rawCaps = Array.isArray(ep.capabilities) && ep.capabilities.length > 0 ? ep.capabilities : ['chat'];
                  const isKie = ep.id === 'kie' || ep.type === 'kie' || (ep.endpoint || '').includes('kie.ai');
                  const caps = isKie ? Array.from(new Set([...rawCaps, 'audio', 'video', 'music'])) : rawCaps;

                  return (
                    <div
                      key={ep.id}
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between select-text ${
                        isM1 || isM2
                          ? 'bg-ide-card border-purple-500/50 shadow-md ring-1 ring-purple-500/20'
                          : 'bg-ide-card/50 border-ide-border hover:border-gray-500'
                      }`}
                    >
                      <div>
                        {/* Card Header: Icon, Name, Provider Tag & Action Buttons */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-2xl shrink-0">{epProvider.icon}</span>
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                                <span className="truncate">{ep.name}</span>
                              </div>
                              <div className="text-[10px] text-gray-400 font-mono truncate max-w-[200px]" title={ep.endpoint}>
                                {ep.endpoint ? ep.endpoint.replace('https://', '').replace('http://', '') : t('settings.view.noEndpoint')}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openApiProfileModal(ep)}
                              className="p-1.5 rounded-lg bg-ide-panel hover:bg-ide-subpanel text-gray-300 hover:text-white transition-colors"
                              title={t('settings.view.editProfileTooltip')}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(t('settings.view.deleteProfileConfirm', { name: ep.name }))) {
                                  deleteEndpoint(ep.id);
                                }
                              }}
                              className="p-1.5 rounded-lg bg-ide-panel hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"
                              title={t('settings.view.deleteProfileTooltip')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Capabilities Badges */}
                        <div className="flex flex-wrap gap-1 my-2">
                          {caps.map(cId => {
                            const cMeta = CAPABILITY_OPTIONS.find(c => c.id === cId) || { label: cId, icon: '•' };
                            return (
                              <span
                                key={cId}
                                className="text-[9px] px-1.5 py-0.5 rounded bg-ide-subpanel text-gray-300 border border-ide-border flex items-center gap-1"
                              >
                                <span>{cMeta.icon}</span>
                                <span>{(cMeta.labelKey ? t(cMeta.labelKey) : cMeta.label).split(' ')[0]}</span>
                              </span>
                            );
                          })}
                          {ep.customPrompt && (
                            <span
                              className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-medium"
                              title={ep.customPrompt}
                            >
                              {t('settings.view.promptActiveBadge')}
                            </span>
                          )}
                          {dailyPricingCache?.[(ep.type || ep.id).toLowerCase()] && (
                            <span
                              className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-medium flex items-center gap-1"
                              title={t('settings.view.dailyPricing.endpointActiveTooltip')}
                            >
                              <span>💰</span>
                              <span>{t('settings.view.dailyPricing.endpointBadge', { count: Object.keys(dailyPricingCache[(ep.type || ep.id).toLowerCase()]?.models || {}).length })}</span>
                            </span>
                          )}
                        </div>

                        {/* Active Role Badges */}
                        <div className="flex flex-wrap gap-1 mt-1 mb-3">
                          {isM1 && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-medium border border-blue-500/40">
                              {t('settings.view.roleM1Badge')}
                            </span>
                          )}
                          {isM2 && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-medium border border-emerald-500/40">
                              {t('settings.view.roleM2Badge')}
                            </span>
                          )}
                          {isImg && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 font-medium border border-pink-500/40">
                              {t('settings.view.roleImageBadge')}
                            </span>
                          )}
                          {isVoice && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-medium border border-cyan-500/40">
                              {t('settings.view.roleVoiceBadge')}
                            </span>
                          )}
                          {isVideo && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 font-medium border border-violet-500/40">
                              {t('settings.view.roleVideoBadge')}
                            </span>
                          )}
                          {isMusic && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium border border-amber-500/40">
                              {t('settings.view.roleMusicBadge')}
                            </span>
                          )}
                        </div>

                        {/* Health Check Status Display */}
                        {epHealth && (
                          <div className={`p-2 rounded-lg border text-[11px] mb-3 flex items-center gap-1.5 ${
                            epHealth.loading
                              ? 'bg-ide-subpanel text-gray-300 border-ide-border'
                              : epHealth.success
                              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                              : 'bg-red-500/10 text-red-300 border-red-500/30'
                          }`}>
                            {epHealth.loading ? (
                              <Loader2 className="w-3 h-3 animate-spin text-purple-400" />
                            ) : epHealth.success ? (
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <AlertCircle className="w-3 h-3 text-red-400" />
                            )}
                            <span className="truncate">{epHealth.message}</span>
                            {epHealth.latencyMs !== undefined && (
                              <span className="font-mono text-[9px] text-gray-400 ml-auto shrink-0">
                                {epHealth.latencyMs}ms
                              </span>
                            )}
                          </div>
                        )}

                        {/* Models Count & Inspector Button */}
                        {(() => {
                          const epTypeKey = (ep.type || (ep.endpoint?.includes('kie.ai') ? 'kie' : ep.id)).toLowerCase();
                          const cachedEntry = providerModelsCache[ep.id] || providerModelsCache[epTypeKey] || null;
                          const chatC = cachedEntry?.chatModels?.length || 0;
                          const imgC = cachedEntry?.imageModels?.length || 0;
                          const voiceC = cachedEntry?.voiceModels?.length || 0;
                          const videoC = cachedEntry?.videoModels?.length || 0;
                          const musicC = cachedEntry?.musicModels?.length || 0;
                          const totalC = chatC + imgC + voiceC + videoC + musicC;
                          const isScanning = scanningEndpointId === ep.id;

                          return (
                            <div className="p-2.5 rounded-xl bg-ide-subpanel/80 border border-ide-border/70 mb-3 text-[11px]">
                              <div className="flex items-center justify-between mb-1.5">
                                <div className="flex items-center gap-1.5 text-gray-300 font-medium">
                                  <Layers className="w-3.5 h-3.5 text-purple-400" />
                                  <span>{totalC > 0 ? t('settings.view.modelsDetected', { count: totalC }) : t('settings.view.noModelsLoaded')}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => handleQuickScan(e, ep)}
                                    disabled={isScanning}
                                    className="p-1 rounded-lg hover:bg-ide-card text-gray-400 hover:text-white transition-colors"
                                    title={t('settings.view.deepScanTooltip')}
                                  >
                                    <RefreshCw className={`w-3 h-3 ${isScanning ? 'animate-spin text-purple-400' : ''}`} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedEndpointForInspector(ep);
                                    }}
                                    className="px-2 py-0.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/40 text-purple-300 border border-purple-500/30 text-[10px] font-medium transition-colors"
                                  >
                                    {t('settings.view.inspectBtn')}
                                  </button>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1 text-[10px] font-mono opacity-80">
                                {chatC > 0 && <span className="text-blue-300">💬 {chatC}</span>}
                                {imgC > 0 && <span className="text-emerald-300">🎨 {imgC}</span>}
                                {voiceC > 0 && <span className="text-cyan-300">🎙️ {voiceC}</span>}
                                {videoC > 0 && <span className="text-amber-300">🎬 {videoC}</span>}
                                {musicC > 0 && <span className="text-rose-300">🎵 {musicC}</span>}
                              </div>
                            </div>
                          );
                        })()}
                      </div>

                      {/* Card Footer: Quick-Assign Roles & Health Ping */}
                      <div className="pt-2 border-t border-ide-border/60 flex items-center justify-between text-[10px]">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setPrimaryEndpointId(ep.id)}
                            className={`px-1.5 py-0.5 rounded border transition-colors ${
                              isM1
                                ? 'bg-blue-600 text-white border-blue-500 font-semibold'
                                : 'bg-ide-subpanel hover:bg-ide-card text-gray-400 border-ide-border'
                            }`}
                            title={t('settings.view.setM1Tooltip')}
                          >
                            M1
                          </button>

                          <button
                            type="button"
                            onClick={() => setSecondaryEndpointId(ep.id)}
                            className={`px-1.5 py-0.5 rounded border transition-colors ${
                              isM2
                                ? 'bg-emerald-600 text-white border-emerald-500 font-semibold'
                                : 'bg-ide-subpanel hover:bg-ide-card text-gray-400 border-ide-border'
                            }`}
                            title={t('settings.view.setM2Tooltip')}
                          >
                            M2
                          </button>

                          {caps.includes('image') && (
                            <button
                              type="button"
                              onClick={() => setImageEndpointId(ep.id)}
                              className={`px-1.5 py-0.5 rounded border transition-colors ${
                                isImg
                                  ? 'bg-pink-600 text-white border-pink-500 font-semibold'
                                  : 'bg-ide-subpanel hover:bg-ide-card text-gray-400 border-ide-border'
                              }`}
                              title={t('settings.view.setImageTooltip')}
                            >
                              Image
                            </button>
                          )}

                          {(caps.includes('audio') || isKie || ep.id === 'elevenlabs' || ep.id === 'openai' || ep.id === 'groq' || (ep.endpoint || '').includes('kie.ai') || (ep.endpoint || '').includes('openai.com') || (ep.endpoint || '').includes('groq.com')) && (
                            <button
                              type="button"
                              onClick={() => setVoiceEndpointId(ep.id)}
                              className={`px-1.5 py-0.5 rounded border transition-colors ${
                                isVoice
                                  ? 'bg-cyan-600 text-white border-cyan-500 font-semibold'
                                  : 'bg-ide-subpanel hover:bg-ide-card text-gray-400 border-ide-border'
                              }`}
                              title={t('settings.view.setVoiceTooltip')}
                            >
                              Voice
                            </button>
                          )}

                          {(caps.includes('video') || isKie || (ep.endpoint || '').includes('kling') || (ep.endpoint || '').includes('runway') || (ep.endpoint || '').includes('luma')) && (
                            <button
                              type="button"
                              onClick={() => setVideoEndpointId(ep.id)}
                              className={`px-1.5 py-0.5 rounded border transition-colors ${
                                isVideo
                                  ? 'bg-violet-600 text-white border-violet-500 font-semibold'
                                  : 'bg-ide-subpanel hover:bg-ide-card text-gray-400 border-ide-border'
                              }`}
                              title={t('settings.view.setVideoTooltip')}
                            >
                              Video
                            </button>
                          )}

                          {(caps.includes('music') || isKie || (ep.endpoint || '').includes('suno') || (ep.endpoint || '').includes('udio')) && (
                            <button
                              type="button"
                              onClick={() => setMusicEndpointId(ep.id)}
                              className={`px-1.5 py-0.5 rounded border transition-colors ${
                                isMusic
                                  ? 'bg-amber-600 text-white border-amber-500 font-semibold'
                                  : 'bg-ide-subpanel hover:bg-ide-card text-gray-400 border-ide-border'
                              }`}
                              title={t('settings.view.setMusicTooltip')}
                            >
                              Music
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => handleTestEndpointCard(e, ep)}
                            disabled={epHealth?.loading}
                            className="px-2 py-0.5 rounded bg-ide-subpanel hover:bg-ide-card text-gray-300 border border-ide-border flex items-center gap-1 transition-colors"
                            title={t('settings.view.pingTooltip')}
                          >
                            {epHealth?.loading ? (
                              <Loader2 className="w-2.5 h-2.5 animate-spin" />
                            ) : (
                              <Zap className="w-2.5 h-2.5 text-amber-400" />
                            )}
                            <span>{t('settings.view.pingBtn')}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openApiProfileModal(ep)}
                            className="px-2 py-0.5 rounded bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 flex items-center gap-1 transition-colors"
                          >
                            <span>{t('settings.view.editBtn')}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
        </>
        )}
      </main>

      {/* Model Inspector Modal */}
      {selectedEndpointForInspector && (
        <ModelInspectorModal
          endpoint={endpoints.find(e => e.id === selectedEndpointForInspector.id) || selectedEndpointForInspector}
          isOpen={Boolean(selectedEndpointForInspector)}
          onClose={() => setSelectedEndpointForInspector(null)}
        />
      )}
    </div>
  );
}
