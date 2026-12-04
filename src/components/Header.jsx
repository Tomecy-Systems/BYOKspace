import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
import { useNavigation } from '../context/NavigationContext';
import { useTranslation } from '../context/I18nContext';
import { DynamicIcon } from './Modals/PluginsModal';
import LanguageSelector from './LanguageSelector';
import {
  Code,
  Sparkles,
  Columns,
  Maximize2,
  Lock,
  Unlock,
  Settings,
  Puzzle,
  HelpCircle,
  ArrowUpDown,
  BrainCircuit,
  AudioLines,
  Film,
  Music,
  Menu,
  MoreVertical,
  X,
  Bot
} from 'lucide-react';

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
    setIsRecommendedAiOpen,
    setIsImportExportOpen,
    setIsSettingsOpen,
    projectName,
    partnerReadAccess,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen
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
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef(null);

  // Close mobile menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target)) {
        setIsMobileMenuOpen(false);
      }
    };
    if (isMobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isMobileMenuOpen]);

  return (
    <header className="h-12 bg-ide-panel border-b border-ide-border flex items-center justify-between px-2 sm:px-3 select-none flex-shrink-0 z-20 relative">
      {/* Left: Hamburger (Mobile) + Brand & Primary Mode Switcher */}
      <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
        {/* Mobile Hamburger to toggle File Explorer / Sidebar */}
        <button
          type="button"
          onClick={() => setIsMobileSidebarOpen(prev => !prev)}
          className="md:hidden p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-ide-subpanel transition-colors flex-shrink-0"
          title={t('common.mobile.openSidebar')}
          aria-label={t('common.mobile.openSidebar')}
        >
          <Menu className="w-4 h-4 text-purple-400" />
        </button>

        {/* Brand Logo */}
        <div className="flex items-center gap-1.5 sm:gap-2 pr-1.5 sm:pr-2 border-r border-ide-border flex-shrink-0">
          <div className="flex items-center">
            <img
              src="/byokspace_logo_white.png"
              alt="Byokspace"
              style={{ height: '2rem' }}
              className="w-auto object-contain select-none"
            />
          </div>
          <span className="text-[10px] text-gray-500 font-mono hidden md:inline self-end mb-1">
            v0.25
          </span>
        </div>

        {/* Primary Mode Tabs: Code vs Dynamic Studios (Smooth horizontal scroll on mobile) */}
        <div className="flex items-center bg-ide-subpanel rounded-lg p-0.5 border border-ide-border overflow-x-auto no-scrollbar flex-nowrap shrink min-w-0 max-w-[50vw] sm:max-w-none">
          <button
            type="button"
            onClick={() => navigateTo('code')}
            className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap flex-shrink-0 ${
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
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap flex-shrink-0 ${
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

        {/* Layout View Modes (Desktop Only) */}
        <div className="hidden sm:flex items-center bg-ide-subpanel rounded-lg p-0.5 border border-ide-border flex-shrink-0">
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
      <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
        {/* Dynamic Plugin Header Actions (visible on all screens) */}
        {headerActions.map(action => {
          const actionLabel = action.titleKey ? t(action.titleKey) : action.title;
          return (
            <button
              key={action.id}
              type="button"
              onClick={action.onClick}
              className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-md text-xs font-medium bg-purple-950/40 text-purple-300 border border-purple-800/60 hover:bg-purple-900/50 hover:text-white transition-colors"
              title={actionLabel}
            >
              <DynamicIcon name={action.icon} className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden md:inline">{actionLabel}</span>
            </button>
          );
        })}

        {/* Desktop Actions (hidden on mobile, moved into Mobile Menu) */}
        <div className="hidden md:flex items-center gap-2">
          {/* Recommended AI-API Button */}
          <button
            type="button"
            onClick={() => setIsRecommendedAiOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold bg-orange-600 hover:bg-orange-500 text-white border border-orange-500 shadow-sm transition-colors whitespace-nowrap"
            title={t('common.header.recommendedAiApiTooltip')}
          >
            <Sparkles className="w-3.5 h-3.5 text-white" />
            <span>{t('common.header.recommendedAiApi')}</span>
          </button>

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

        {/* Mobile "More" Menu Toggle Button */}
        <div className="relative md:hidden" ref={mobileMenuRef}>
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(prev => !prev)}
            className={`p-1.5 rounded-lg border transition-colors ${
              isMobileMenuOpen
                ? 'bg-purple-600/30 text-purple-300 border-purple-500/50'
                : 'bg-ide-subpanel text-gray-300 border-ide-border hover:text-white hover:bg-ide-card'
            }`}
            title={t('common.mobile.moreOptions')}
            aria-label={t('common.mobile.moreOptions')}
          >
            <MoreVertical className="w-4 h-4 text-purple-400" />
          </button>

          {/* Mobile Popover Dropdown */}
          {isMobileMenuOpen && (
            <div className="absolute right-0 top-full mt-2 w-64 bg-[#12131c] border border-ide-border rounded-2xl shadow-2xl z-50 p-2.5 space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150">
              <div className="px-2 py-1 text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center justify-between border-b border-ide-border/60 pb-1.5">
                <span>{t('common.mobile.menu')}</span>
                <button
                  type="button"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1 rounded text-gray-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Recommended AI-API */}
              <button
                type="button"
                onClick={() => {
                  setIsRecommendedAiOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-orange-600/20 hover:bg-orange-600/30 text-orange-300 border border-orange-500/40 text-xs font-semibold text-left transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                <span>{t('common.header.recommendedAiApi')}</span>
              </button>

              {/* Language Selector */}
              <div className="px-2 py-1 flex items-center justify-between">
                <span className="text-xs text-gray-300 font-medium">{t('common.header.languageMenuLabel')}</span>
                <LanguageSelector variant="compact" />
              </div>

              {/* Permissions Button */}
              <button
                type="button"
                onClick={() => {
                  setIsPermissionsOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl bg-ide-subpanel/70 hover:bg-ide-card text-xs text-left transition-colors"
              >
                <div className="flex items-center gap-2">
                  {permissions === 'rw' ? <Unlock className="w-3.5 h-3.5 text-emerald-400" /> : <Lock className="w-3.5 h-3.5 text-amber-400" />}
                  <span className="text-gray-200">{t('common.header.accessLabel')}</span>
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono ${
                  permissions === 'rw' ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                }`}>
                  {permissions === 'rw' ? 'RW' : 'RO'}
                </span>
              </button>

              {/* Plugins Manager Button */}
              <button
                type="button"
                onClick={() => {
                  setIsPluginsModalOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl bg-ide-subpanel/70 hover:bg-ide-card text-xs text-left transition-colors"
              >
                <div className="flex items-center gap-2">
                  <Puzzle className="w-3.5 h-3.5 text-purple-400" />
                  <span className="text-gray-200">{t('common.header.plugins')}</span>
                </div>
                {plugins.filter(p => p.status === 'active').length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-500/20 text-purple-300 font-mono">
                    {plugins.filter(p => p.status === 'active').length}
                  </span>
                )}
              </button>

              {/* Import / Export Settings */}
              <button
                type="button"
                onClick={() => {
                  setIsImportExportOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-ide-subpanel/70 hover:bg-ide-card text-xs text-gray-200 text-left transition-colors"
              >
                <ArrowUpDown className="w-3.5 h-3.5 text-purple-400" />
                <span>{t('common.header.importExport')}</span>
              </button>

              {/* FAQ */}
              <button
                type="button"
                onClick={() => {
                  setIsFaqOpen(true);
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-ide-subpanel/70 hover:bg-ide-card text-xs text-gray-200 text-left transition-colors"
              >
                <HelpCircle className="w-3.5 h-3.5 text-purple-400" />
                <span>{t('common.header.faq')}</span>
              </button>

              {/* Settings Link */}
              <button
                type="button"
                onClick={() => {
                  navigateTo('settings');
                  setIsMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2 px-2.5 py-2 rounded-xl bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/40 text-xs font-semibold text-left transition-colors"
              >
                <Settings className="w-3.5 h-3.5 text-purple-400" />
                <span>{t('common.header.settings')}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
