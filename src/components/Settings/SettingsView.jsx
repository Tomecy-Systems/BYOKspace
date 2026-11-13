import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { usePlugins } from '../../context/PluginContext';
import { DynamicIcon } from '../Modals/PluginsModal';
import PluginDomContainer from '../PluginDomContainer';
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
  RefreshCw
} from 'lucide-react';

export default function SettingsView() {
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
    setAppMode,
    openApiProfileModal,
    setIsPluginsModalOpen,
    setIsPermissionsOpen,
    permissions,
    providerModelsCache,
    syncProviderModels,
    isLoadingModels
  } = useApp();

  const [activeMenuTab, setActiveMenuTab] = useState('api'); // 'api' | 'plugins' | 'permissions' | panelId
  const [healthStatusMap, setHealthStatusMap] = useState({}); // { [epId]: { loading, success, message, latencyMs } }
  const [feedbackNotice, setFeedbackNotice] = useState(null);
  const [selectedEndpointForInspector, setSelectedEndpointForInspector] = useState(null);
  const [scanningEndpointId, setScanningEndpointId] = useState(null);
  const { settingsPanels } = usePlugins();
  const activePluginPanel = settingsPanels.find(p => p.id === activeMenuTab) || null;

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
      [ep.id]: { loading: true, message: 'Wird getestet...' }
    }));

    try {
      const res = await testProviderConnection({
        endpoint: ep.endpoint,
        apiKey: ep.apiKey,
        type: ep.type,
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
          message: err.message || 'Verbindungsfehler'
        }
      }));
    }
  };

  // Export configuration
  const handleExport = () => {
    const exportData = {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      endpoints,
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
    a.download = `mosaicoder-settings-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setFeedbackNotice({ success: true, message: 'Einstellungen erfolgreich exportiert!' });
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

        setFeedbackNotice({ success: true, message: 'Einstellungen erfolgreich importiert!' });
        setTimeout(() => setFeedbackNotice(null), 3500);
      } catch (err) {
        setFeedbackNotice({ success: false, message: 'Fehler beim Parsen der Datei: ' + err.message });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const configuredEndpoints = (endpoints || []).filter(Boolean);

  return (
    <div className="flex-1 flex overflow-hidden bg-ide-bg text-gray-200">
      {/* 1. LEFT SIDEBAR MENU */}
      <aside className="w-64 border-r border-ide-border bg-ide-panel/90 flex flex-col justify-between flex-shrink-0 select-none">
        <div>
          {/* Settings Sidebar Header */}
          <div className="p-4 border-b border-ide-border/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
                <SettingsIcon className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold text-white">Settings</h2>
                <p className="text-[10px] text-gray-400">Einstellungen & Konfiguration</p>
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
                <span>API Config</span>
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
              onClick={() => {
                setActiveMenuTab('plugins');
                if (typeof setIsPluginsModalOpen === 'function') {
                  setIsPluginsModalOpen(true);
                }
              }}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                activeMenuTab === 'plugins'
                  ? 'bg-purple-600/20 text-white border border-purple-500/40 shadow-sm'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Puzzle className="w-4 h-4 text-purple-400" />
                <span>Plugins</span>
              </div>
              <span className="text-[10px] text-gray-500">Manager ↗</span>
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
                <span>Dateisystem-Zugriff</span>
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
                  Plugin-Einstellungen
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
                    <span className="truncate">{panel.title || 'Plugin'}</span>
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
            <span>Zurück zum Workspace</span>
          </button>
        </div>
      </aside>

      {/* 2. RIGHT MAIN CONTENT AREA */}
      <main className="flex-1 flex flex-col overflow-hidden bg-ide-bg">
        {activePluginPanel ? (
          <>
            <div className="px-6 py-4 border-b border-ide-border/80 bg-ide-panel/50 flex-shrink-0">
              <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-1">
                <span>Settings</span>
                <span>›</span>
                <span className="text-purple-400 font-medium">{activePluginPanel.title}</span>
              </div>
              <h1 className="text-lg font-bold text-white flex items-center gap-2.5">
                <DynamicIcon name={activePluginPanel.icon || 'Puzzle'} className="w-5 h-5 text-purple-400" />
                <span>{activePluginPanel.title}</span>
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
        ) : (
        <>
        {/* Top Header of Main Area */}
        <div className="px-6 py-4 border-b border-ide-border/80 bg-ide-panel/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-shrink-0">
          <div>
            <div className="flex items-center gap-2 text-[11px] text-gray-400 mb-1">
              <span>Settings</span>
              <span>›</span>
              <span className="text-purple-400 font-medium">API Config</span>
            </div>
            <h1 className="text-lg font-bold text-white flex items-center gap-2.5">
              <span>API-Konfiguration & Profile</span>
              <span className="text-[11px] font-normal px-2.5 py-0.5 rounded-full bg-purple-500/15 text-purple-300 border border-purple-500/30">
                {configuredEndpoints.length} {configuredEndpoints.length === 1 ? 'Profil' : 'Profile'} aktiv
              </span>
            </h1>
            <p className="text-xs text-gray-400 mt-0.5">
              Verbinde deine KI-Provider, weise Modelle für Chat, Code und Bild-Generierung zu und definiere Vorab-Prompts.
            </p>
          </div>

          {/* Action Toolbar */}
          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <button
              type="button"
              onClick={handleExport}
              title="Einstellungen & Endpunkte als Backup-JSON exportieren"
              className="px-3 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white text-xs flex items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5 text-blue-400" />
              <span>Export</span>
            </button>

            <label
              title="Endpunkte aus Backup-JSON wiederherstellen"
              className="px-3 py-1.5 rounded-lg border border-ide-border bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-emerald-400" />
              <span>Import</span>
              <input type="file" accept=".json" onChange={handleImport} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() => openApiProfileModal(null)}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-medium flex items-center gap-1.5 transition-all shadow-md"
            >
              <Plus className="w-4 h-4" />
              <span>Neue API verbinden</span>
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
                <h3 className="text-lg font-bold text-white">Noch keine API verbunden</h3>
                <p className="text-xs text-gray-400 max-w-md mx-auto leading-relaxed">
                  Verbinde deinen ersten KI-Provider (z. B. <strong>OpenAI</strong>, <strong>Groq</strong>, <strong>Requesty</strong>, <strong>DeepSeek</strong>, <strong>Anthropic</strong> oder lokale Modelle wie <strong>Ollama</strong>), um mit Mosaicoder loszulegen.
                </p>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => openApiProfileModal(null)}
                  className="px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-2 transition-all shadow-lg hover:scale-[1.02]"
                >
                  <Plus className="w-4 h-4" />
                  <span>Neue API verbinden</span>
                </button>
              </div>

              {/* Supported Provider Icons preview */}
              <div className="pt-4 border-t border-ide-border/60">
                <p className="text-[11px] text-gray-500 mb-2">Unterstützt alle OpenAI-kompatiblen Gateways & lokalen Server:</p>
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
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>Klicke auf <strong>Bearbeiten</strong> an einer Karte, um das Konfigurations-Modal zu öffnen:</span>
                <span>{configuredEndpoints.length} Profile konfiguriert</span>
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
                                {ep.endpoint ? ep.endpoint.replace('https://', '').replace('http://', '') : 'Kein Endpunkt'}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openApiProfileModal(ep)}
                              className="p-1.5 rounded-lg bg-ide-panel hover:bg-ide-subpanel text-gray-300 hover:text-white transition-colors"
                              title="Profil bearbeiten"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Endpoint-Profil "${ep.name}" wirklich entfernen?`)) {
                                  deleteEndpoint(ep.id);
                                }
                              }}
                              className="p-1.5 rounded-lg bg-ide-panel hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"
                              title="Profil entfernen"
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
                                <span>{cMeta.label.split(' ')[0]}</span>
                              </span>
                            );
                          })}
                          {ep.customPrompt && (
                            <span
                              className="text-[9px] px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/30 font-medium"
                              title={ep.customPrompt}
                            >
                              📝 Prompt aktiv
                            </span>
                          )}
                        </div>

                        {/* Active Role Badges */}
                        <div className="flex flex-wrap gap-1 mt-1 mb-3">
                          {isM1 && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-medium border border-blue-500/40">
                              🟢 M1 (Primär)
                            </span>
                          )}
                          {isM2 && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-medium border border-emerald-500/40">
                              🔵 M2 (Sekundär)
                            </span>
                          )}
                          {isImg && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 font-medium border border-pink-500/40">
                              🎨 Bild-Studio
                            </span>
                          )}
                          {isVoice && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-medium border border-cyan-500/40">
                              🎙️ Voice-Studio
                            </span>
                          )}
                          {isVideo && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-violet-500/20 text-violet-300 font-medium border border-violet-500/40">
                              🎥 Video-Studio
                            </span>
                          )}
                          {isMusic && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-medium border border-amber-500/40">
                              🎵 Musik-Studio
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
                                  <span>{totalC > 0 ? `${totalC} Modelle erkannt` : 'Keine Modelle geladen'}</span>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={(e) => handleQuickScan(e, ep)}
                                    disabled={isScanning}
                                    className="p-1 rounded-lg hover:bg-ide-card text-gray-400 hover:text-white transition-colors"
                                    title="Modelle für diese API tiefenscannen"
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
                                    Inspizieren ↗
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
                            title="Als Primär-Modell M1 festlegen"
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
                            title="Als Sekundär-Modell M2 (Duo/Simultan) festlegen"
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
                              title="Als Bildgenerierungs-Provider für das Image Studio festlegen"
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
                              title="Als Audio-/Sprach-Provider für das Voice Studio festlegen"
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
                              title="Als Video-Provider für das Video Studio festlegen"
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
                              title="Als Musik-Provider für das Music Studio festlegen"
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
                            title="Verbindung prüfen (Ping)"
                          >
                            {epHealth?.loading ? (
                              <Loader2 className="w-2.5 h-2.5 animate-spin" />
                            ) : (
                              <Zap className="w-2.5 h-2.5 text-amber-400" />
                            )}
                            <span>Ping</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openApiProfileModal(ep)}
                            className="px-2 py-0.5 rounded bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 flex items-center gap-1 transition-colors"
                          >
                            <span>Bearbeiten</span>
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
