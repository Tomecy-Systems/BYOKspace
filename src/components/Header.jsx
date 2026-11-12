import React from 'react';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
import { DynamicIcon } from './Modals/PluginsModal';
import { Code, Sparkles, Columns, Maximize2, Lock, Unlock, Settings, Puzzle, BrainCircuit, AudioLines, Film, Music } from 'lucide-react';

export default function Header() {
  const {
    appMode,
    setAppMode,
    viewMode,
    setViewMode,
    permissions,
    setIsPermissionsOpen,
    setIsSettingsOpen,
    projectName,
    partnerReadAccess,
    setPartnerReadAccess
  } = useApp();

  const {
    plugins,
    setIsPluginsModalOpen,
    headerActions,
    stageTabs,
    activeStageTabId,
    setActiveStageTabId
  } = usePlugins();

  return (
    <header className="h-12 bg-ide-panel border-b border-ide-border flex items-center justify-between px-3 select-none flex-shrink-0 z-20">
      {/* Left: Brand & Primary Mode Switcher */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 pr-2 border-r border-ide-border">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-purple-600 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-900/40">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-sm tracking-wide bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-300 bg-clip-text text-transparent">
            Mosaicoder
          </span>
          <span className="text-[10px] text-gray-500 font-mono hidden md:inline">
            v2.0
          </span>
        </div>

        {/* Primary Mode Tabs: Code vs Images */}
        <div className="flex items-center bg-ide-subpanel rounded-lg p-0.5 border border-ide-border">
          <button
            type="button"
            onClick={() => {
              setActiveStageTabId(null);
              setAppMode('code');
            }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
              appMode === 'code' && !activeStageTabId
                ? 'bg-ide-accent text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            title="Switch to Code Editor"
          >
            <Code className="w-3.5 h-3.5" />
            <span>Code</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveStageTabId(null);
              setAppMode('images');
              setViewMode('code');
            }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
              appMode === 'images' && !activeStageTabId
                ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            title="Switch to Image Studio Workbench (Full Stage)"
          >
            <Sparkles className="w-3.5 h-3.5 text-pink-300" />
            <span>Images</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveStageTabId(null);
              setAppMode('chat');
              setViewMode('code');
            }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
              appMode === 'chat' && !activeStageTabId
                ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            title={
              partnerReadAccess
                ? "Zu KI-Partner Chat wechseln (Lesezugriff auf Projektdateien aktiv)"
                : "Zu KI-Partner Chat wechseln (Projekt-Lesezugriff entzogen)"
            }
          >
            <BrainCircuit className="w-3.5 h-3.5 text-blue-300" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveStageTabId(null);
              setAppMode('voice');
              setViewMode('code');
            }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
              appMode === 'voice' && !activeStageTabId
                ? 'bg-gradient-to-r from-cyan-600 to-emerald-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            title="Zu Voice Studio wechseln (Text to Speech, Voice Cloning & Speech to Text)"
          >
            <AudioLines className="w-3.5 h-3.5 text-cyan-300" />
            <span>Voice</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveStageTabId(null);
              setAppMode('video');
              setViewMode('code');
            }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
              appMode === 'video' && !activeStageTabId
                ? 'bg-gradient-to-r from-violet-600 to-indigo-600 text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            title="Zu Video Studio wechseln (Text-to-Video & Image-to-Video Animation)"
          >
            <Film className="w-3.5 h-3.5 text-violet-300" />
            <span>Video</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveStageTabId(null);
              setAppMode('music');
              setViewMode('code');
            }}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
              appMode === 'music' && !activeStageTabId
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-black shadow-sm font-semibold'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            title="Zu Music Studio wechseln (Text-to-Music, Songs, Sound FX & Stems)"
          >
            <Music className="w-3.5 h-3.5 text-amber-300" />
            <span>Music</span>
          </button>

          {stageTabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (appMode === 'settings') setAppMode('code');
                setActiveStageTabId(tab.id);
              }}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                activeStageTabId === tab.id && appMode !== 'settings'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
              title={tab.title}
            >
              <DynamicIcon name={tab.icon} className="w-3.5 h-3.5 text-purple-300" />
              <span className="truncate max-w-[100px]">{tab.title}</span>
            </button>
          ))}

          {/* Häkchen für Projekt-Leseberechtigung des Chats */}
          <label
            className="flex items-center gap-1.5 px-2 py-1 ml-0.5 pl-2 border-l border-ide-border text-xs cursor-pointer select-none transition-colors group"
            title={
              partnerReadAccess
                ? "KI-Partner Chat hat Lesezugriff auf das Projekt. Häkchen entfernen, um Lesezugriff zu entziehen."
                : "KI-Partner Chat hat KEINEN Lesezugriff auf das Projekt. Häkchen setzen, um Lesezugriff zu gewähren."
            }
          >
            <input
              type="checkbox"
              checked={partnerReadAccess}
              onChange={(e) => setPartnerReadAccess(e.target.checked)}
              className="w-3.5 h-3.5 rounded bg-ide-panel border-ide-border text-blue-500 focus:ring-0 focus:ring-offset-0 cursor-pointer accent-blue-500"
            />
            <span
              className={`text-[11px] whitespace-nowrap transition-colors ${
                partnerReadAccess
                  ? 'text-blue-300 group-hover:text-blue-200 font-medium'
                  : 'text-gray-400 line-through group-hover:text-gray-300'
              }`}
            >
              <span className="hidden md:inline">{partnerReadAccess ? 'Leseberechtigung' : 'Kein Lesezugriff'}</span>
              <span className="md:hidden">{partnerReadAccess ? 'Lesen' : 'Aus'}</span>
            </span>
          </label>
        </div>

        {/* Layout View Modes */}
        <div className="hidden sm:flex items-center bg-ide-subpanel rounded-lg p-0.5 border border-ide-border">
          {appMode === 'code' && (
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs transition-all ${
                viewMode === 'split'
                  ? 'bg-ide-card text-white'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
              title="Split view (Editor + Chat)"
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">Split</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setViewMode('code')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs transition-all ${
              viewMode === 'code'
                ? 'bg-ide-card text-white'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            title={appMode === 'images' ? 'Full Stage (Studio only)' : 'Full Stage (Editor only)'}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Full Stage</span>
          </button>
        </div>
      </div>

      {/* Right: Dynamic Plugin Actions, Permissions & Settings */}
      <div className="flex items-center gap-2">
        {/* Dynamic Plugin Header Actions */}
        {headerActions.map(action => (
          <button
            key={action.id}
            type="button"
            onClick={action.onClick}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-purple-950/40 text-purple-300 border border-purple-800/60 hover:bg-purple-900/50 hover:text-white transition-colors"
            title={action.title}
          >
            <DynamicIcon name={action.icon} className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden md:inline">{action.title}</span>
          </button>
        ))}

        {/* Plugin Manager Button */}
        <button
          type="button"
          onClick={() => setIsPluginsModalOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-ide-subpanel text-gray-300 border border-ide-border hover:bg-ide-card hover:text-white transition-colors"
          title="Plugin Manager (Erweiterungen verwalten, installieren & programmieren)"
        >
          <Puzzle className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden sm:inline">Plugins</span>
          {plugins.filter(p => p.status === 'active').length > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 font-mono">
              {plugins.filter(p => p.status === 'active').length}
            </span>
          )}
        </button>

        {/* Permission Toggle */}
        <button
          type="button"
          onClick={() => setIsPermissionsOpen(true)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
            permissions === 'rw'
              ? 'bg-emerald-950/40 text-emerald-400 border-emerald-800/60 hover:bg-emerald-900/50'
              : 'bg-amber-950/40 text-amber-400 border-amber-800/60 hover:bg-amber-900/50'
          }`}
          title="Click to manage disk permissions"
        >
          {permissions === 'rw' ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">
            Access: {permissions === 'rw' ? 'Read / Write' : 'Read Only'}
          </span>
        </button>

        {/* Settings Navigation Button */}
        <button
          type="button"
          onClick={() => {
            setActiveStageTabId(null);
            setAppMode(appMode === 'settings' ? 'code' : 'settings');
          }}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-all ${
            appMode === 'settings'
              ? 'bg-purple-600 text-white border-purple-500 shadow-sm'
              : 'bg-ide-subpanel text-gray-300 border-ide-border hover:bg-ide-card hover:text-white'
          }`}
          title="Settings & API-Konfiguration"
        >
          <Settings className={`w-3.5 h-3.5 ${appMode === 'settings' ? 'text-white' : 'text-purple-400'}`} />
          <span className="hidden sm:inline">Settings</span>
        </button>
      </div>
    </header>
  );
}
