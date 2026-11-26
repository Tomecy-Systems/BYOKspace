import React from 'react';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
import { useNavigation } from '../context/NavigationContext';
import { useTranslation } from '../context/I18nContext';
import { DynamicIcon } from './Modals/PluginsModal';
import LanguageSelector from './LanguageSelector';
import { Code, Sparkles, Columns, Maximize2, Lock, Unlock, Settings, Puzzle, HelpCircle, ArrowUpDown, BrainCircuit, AudioLines, Film, Music } from 'lucide-react';

const CORE_STAGE_TAB_KEYS = {
  chat: 'plugins.core.chat.tabTitle',
  images: 'plugins.core.imageStudio.tabTitle',
  voice: 'plugins.core.voiceStudio.tabTitle',
  video: 'plugins.core.videoStudio.tabTitle',
  music: 'plugins.core.musicStudio.tabTitle',
  workflows: 'plugins.core.workflowHub.tabTitle'
};

export default function Header() {
  const { t } = useTranslation();
  const {
    appMode,
    setAppMode,
    viewMode,
    setViewMode,
    permissions,
    setIsPermissionsOpen,
    setIsFaqOpen,
    setIsImportExportOpen,
    setIsSettingsOpen,
    projectName,
    partnerReadAccess
  } = useApp();

  const {
    plugins,
    setIsPluginsModalOpen,
    headerActions,
    stageTabs,
    activeStageTabId,
    setActiveStageTabId
  } = usePlugins();

  const { navigateTo } = useNavigation();

  return (
    <header className="h-12 bg-ide-panel border-b border-ide-border flex items-center justify-between px-3 select-none flex-shrink-0 z-20">
      {/* Left: Brand & Primary Mode Switcher */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 pr-2 border-r border-ide-border">
          <div className="w-7 h-7 rounded-lg overflow-hidden flex items-center justify-center shadow-lg shadow-purple-900/40 bg-purple-950/40 border border-purple-500/20">
            <img src="/byokspace_logo.png" alt="Byokspace Logo" className="w-full h-full object-cover" />
          </div>
          <span className="font-semibold text-sm tracking-wide bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-300 bg-clip-text text-transparent">
            Byokspace
          </span>
          <span className="text-[10px] text-gray-500 font-mono hidden md:inline">
            v0.25
          </span>
        </div>

        {/* Primary Mode Tabs: Code vs Images */}
        <div className="flex items-center bg-ide-subpanel rounded-lg p-0.5 border border-ide-border">
          <button
            type="button"
            onClick={() => navigateTo('code')}
            className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
              appMode === 'code' && !activeStageTabId
                ? 'bg-ide-accent text-white shadow-sm'
                : 'text-gray-400 hover:text-gray-200'
            }`}
            title={t('common.header.codeTabTooltip')}
          >
            <Code className="w-3.5 h-3.5" />
            <span>{t('common.header.codeTab')}</span>
          </button>

          {stageTabs
            .slice()
            .sort((a, b) => (a.order || 50) - (b.order || 50))
            .map(tab => {
              const targetArea = tab.rawId || tab.id;
              const isSelected = (activeStageTabId === tab.id || activeStageTabId === tab.rawId || activeStageTabId === targetArea || tab.id?.endsWith(`:${activeStageTabId}`)) && appMode !== 'settings';
              const tabTitleKey = tab.titleKey || CORE_STAGE_TAB_KEYS[targetArea];
              const tabLabel = tabTitleKey ? t(tabTitleKey) : tab.title;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateTo(targetArea)}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                    isSelected
                      ? tab.activeGradient || 'bg-purple-600 text-white shadow-sm'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                  title={tabLabel}
                >
                  <DynamicIcon
                    name={tab.icon}
                    className={`w-3.5 h-3.5 ${isSelected ? 'text-white' : tab.colorClass || 'text-purple-300'}`}
                  />
                  <span>{tabLabel}</span>
                </button>
              );
            })}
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
              title={t('common.header.splitViewTooltip')}
            >
              <Columns className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{t('common.header.splitView')}</span>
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
            title={appMode === 'images' ? t('common.header.fullStageImagesTooltip') : t('common.header.fullStageEditorTooltip')}
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">{t('common.header.fullStage')}</span>
          </button>
        </div>
      </div>

      {/* Right: Dynamic Plugin Actions, Permissions & Settings */}
      <div className="flex items-center gap-2">
        {/* Dynamic Plugin Header Actions */}
        {headerActions.map(action => {
          const actionLabel = action.titleKey ? t(action.titleKey) : action.title;
          return (
            <button
              key={action.id}
              type="button"
              onClick={action.onClick}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-purple-950/40 text-purple-300 border border-purple-800/60 hover:bg-purple-900/50 hover:text-white transition-colors"
              title={actionLabel}
            >
              <DynamicIcon name={action.icon} className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden md:inline">{actionLabel}</span>
            </button>
          );
        })}

        {/* Language Switcher */}
        <LanguageSelector variant="compact" />

        {/* Import / Export All Settings Button */}
        <button
          type="button"
          onClick={() => setIsImportExportOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-ide-subpanel text-gray-300 border border-ide-border hover:bg-ide-card hover:text-white transition-colors"
          title={t('common.header.importExportTooltip')}
        >
          <ArrowUpDown className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden sm:inline">{t('common.header.importExport')}</span>
        </button>

        {/* FAQ Button */}
        <button
          type="button"
          onClick={() => setIsFaqOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-ide-subpanel text-gray-300 border border-ide-border hover:bg-ide-card hover:text-white transition-colors"
          title={t('common.header.faqTooltip')}
        >
          <HelpCircle className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden sm:inline">{t('common.header.faq')}</span>
        </button>

        {/* Plugin Manager Button */}
        <button
          type="button"
          onClick={() => setIsPluginsModalOpen(true)}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-ide-subpanel text-gray-300 border border-ide-border hover:bg-ide-card hover:text-white transition-colors"
          title={t('common.header.pluginsTooltip')}
        >
          <Puzzle className="w-3.5 h-3.5 text-purple-400" />
          <span className="hidden sm:inline">{t('common.header.plugins')}</span>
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
          title={t('common.header.accessTooltip')}
        >
          {permissions === 'rw' ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">
            {t('common.header.accessLabel')}: {permissions === 'rw' ? t('common.header.accessReadWrite') : t('common.header.accessReadOnly')}
          </span>
        </button>

        {/* Settings Navigation Button */}
        <button
          type="button"
          onClick={() => navigateTo(appMode === 'settings' ? 'code' : 'settings')}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium border transition-all ${
            appMode === 'settings'
              ? 'bg-purple-600 text-white border-purple-500 shadow-sm'
              : 'bg-ide-subpanel text-gray-300 border-ide-border hover:bg-ide-card hover:text-white'
          }`}
          title={t('common.header.settingsTooltip')}
        >
          <Settings className={`w-3.5 h-3.5 ${appMode === 'settings' ? 'text-white' : 'text-purple-400'}`} />
          <span className="hidden sm:inline">{t('common.header.settings')}</span>
        </button>
      </div>
    </header>
  );
}
