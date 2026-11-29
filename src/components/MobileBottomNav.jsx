import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
import { useNavigation } from '../context/NavigationContext';
import { useTranslation } from '../context/I18nContext';
import { DynamicIcon } from './Modals/PluginsModal';
import {
  Folder,
  Code,
  MessageSquare,
  Sparkles,
  Settings,
  X,
  ChevronUp,
  Layers,
  Workflow,
  Wand2,
  Music,
  Film,
  AudioLines
} from 'lucide-react';

const STUDIO_ICONS = {
  images: Wand2,
  music: Music,
  video: Film,
  voice: AudioLines,
  workflows: Workflow
};

export default function MobileBottomNav() {
  const { t } = useTranslation();
  const {
    appMode,
    viewMode,
    setViewMode,
    isMobileSidebarOpen,
    setIsMobileSidebarOpen,
    projects = [],
    openFiles = []
  } = useApp();

  const {
    stageTabs,
    activeStageTabId
  } = usePlugins();

  const { navigateTo } = useNavigation();
  const [isStudiosMenuOpen, setIsStudiosMenuOpen] = useState(false);
  const studiosMenuRef = useRef(null);

  // Close studios menu on outside click
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (studiosMenuRef.current && !studiosMenuRef.current.contains(e.target)) {
        setIsStudiosMenuOpen(false);
      }
    };
    if (isStudiosMenuOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
      document.addEventListener('touchstart', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
    };
  }, [isStudiosMenuOpen]);

  const isCodeActive = appMode === 'code' && !activeStageTabId && (viewMode === 'code' || viewMode === 'split');
  const isChatActive = appMode === 'code' && (activeStageTabId === 'chat' || activeStageTabId?.includes('chat') || viewMode === 'chat');
  const isStudioActive = Boolean(activeStageTabId && !activeStageTabId.includes('chat') && appMode !== 'settings');
  const isSettingsActive = appMode === 'settings';

  const studioTabs = stageTabs.filter(tab => {
    const targetArea = tab.rawId || tab.id;
    return targetArea !== 'chat' && !tab.id?.includes('chat');
  });

  return (
    <>
      {/* Studios Popup Bottom Sheet */}
      {isStudiosMenuOpen && (
        <div className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden animate-fade-in" onClick={() => setIsStudiosMenuOpen(false)}>
          <div
            ref={studiosMenuRef}
            onClick={(e) => e.stopPropagation()}
            className="fixed bottom-14 left-2 right-2 bg-[#12131c] border border-ide-border rounded-2xl p-3 shadow-2xl z-50 animate-in slide-in-from-bottom-2 duration-150"
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-ide-border/60">
              <span className="text-xs font-semibold text-gray-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                <span>{t('common.mobile.studiosTab')}</span>
              </span>
              <button
                type="button"
                onClick={() => setIsStudiosMenuOpen(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {studioTabs.map(tab => {
                const targetArea = tab.rawId || tab.id;
                const isSelected = activeStageTabId === tab.id || activeStageTabId === tab.rawId || tab.id?.endsWith(`:${activeStageTabId}`);
                const tabTitle = tab.titleKey ? t(tab.titleKey) : tab.title;
                const FallbackIcon = STUDIO_ICONS[targetArea] || Layers;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      navigateTo(targetArea);
                      setIsStudiosMenuOpen(false);
                    }}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'bg-purple-600/20 border-purple-500/50 text-white shadow-sm'
                        : 'bg-ide-subpanel/70 border-ide-border text-gray-300 hover:bg-ide-card hover:text-white'
                    }`}
                  >
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-purple-600 text-white' : 'bg-ide-card text-purple-400'
                    }`}>
                      {tab.icon ? (
                        <DynamicIcon name={tab.icon} className="w-4 h-4" />
                      ) : (
                        <FallbackIcon className="w-4 h-4" />
                      )}
                    </div>
                    <span className="text-xs font-medium truncate">{tabTitle}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Bottom Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0e1017]/95 backdrop-blur-md border-t border-ide-border flex items-center justify-around px-1 py-1 pb-safe flex-shrink-0 select-none shadow-2xl"
      >
        {/* 1. Files / Sidebar Trigger */}
        <button
          type="button"
          onClick={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[56px] transition-all relative ${
            isMobileSidebarOpen
              ? 'text-purple-400'
              : 'text-gray-400 hover:text-gray-200'
          }`}
          title={t('common.mobile.openSidebar')}
        >
          <Folder className="w-4 h-4" />
          <span className="text-[10px] font-medium mt-0.5">{t('common.sidebar.explorer')}</span>
          {(projects.length > 0 || openFiles.length > 0) && (
            <span className="absolute top-1 right-2.5 w-1.5 h-1.5 rounded-full bg-purple-500" />
          )}
        </button>

        {/* 2. Code Tab */}
        <button
          type="button"
          onClick={() => {
            navigateTo('code');
            setViewMode('code');
            setIsStudiosMenuOpen(false);
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[56px] transition-all ${
            isCodeActive
              ? 'text-purple-400 font-semibold'
              : 'text-gray-400 hover:text-gray-200'
          }`}
          title={t('common.header.codeTabTooltip')}
        >
          <Code className="w-4 h-4" />
          <span className="text-[10px] font-medium mt-0.5">{t('common.header.codeTab')}</span>
        </button>

        {/* 3. Chat Tab */}
        <button
          type="button"
          onClick={() => {
            const chatTab = stageTabs.find(t => t.rawId === 'chat' || t.id?.includes('chat'));
            if (chatTab) {
              navigateTo(chatTab.rawId || chatTab.id);
            } else {
              setViewMode('chat');
            }
            setIsStudiosMenuOpen(false);
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[56px] transition-all ${
            isChatActive
              ? 'text-blue-400 font-semibold'
              : 'text-gray-400 hover:text-gray-200'
          }`}
          title={t('common.mobile.chatTab')}
        >
          <MessageSquare className="w-4 h-4" />
          <span className="text-[10px] font-medium mt-0.5">{t('common.mobile.chatTab')}</span>
        </button>

        {/* 4. Studios Menu Trigger */}
        <button
          type="button"
          onClick={() => setIsStudiosMenuOpen(prev => !prev)}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[56px] transition-all relative ${
            isStudioActive || isStudiosMenuOpen
              ? 'text-emerald-400 font-semibold'
              : 'text-gray-400 hover:text-gray-200'
          }`}
          title={t('common.mobile.studiosTab')}
        >
          <Sparkles className="w-4 h-4" />
          <span className="text-[10px] font-medium mt-0.5">{t('common.mobile.studiosTab')}</span>
          {isStudioActive && (
            <span className="absolute top-1 right-2.5 w-1.5 h-1.5 rounded-full bg-emerald-500" />
          )}
        </button>

        {/* 5. Settings Tab */}
        <button
          type="button"
          onClick={() => {
            navigateTo(appMode === 'settings' ? 'code' : 'settings');
            setIsStudiosMenuOpen(false);
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl min-w-[56px] transition-all ${
            isSettingsActive
              ? 'text-purple-400 font-semibold'
              : 'text-gray-400 hover:text-gray-200'
          }`}
          title={t('common.header.settings')}
        >
          <Settings className="w-4 h-4" />
          <span className="text-[10px] font-medium mt-0.5">{t('common.header.settings')}</span>
        </button>
      </nav>
    </>
  );
}
