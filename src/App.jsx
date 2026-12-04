import React, { Component, useState, useEffect } from 'react';
import { useApp } from './context/AppContext';
import { usePlugins } from './context/PluginContext';
import { t, getLocaleBcp47, subscribeLanguage } from './i18n';
import PluginDomContainer from './components/PluginDomContainer';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Editor from './components/Editor';
import Chat from './components/Chat';
import SettingsView from './components/Settings/SettingsView';
import ApiProfileModal from './components/Modals/ApiProfileModal';
import PermissionModal from './components/Modals/PermissionModal';
import FaqModal from './components/Modals/FaqModal';
import RecommendedAiModal from './components/Modals/RecommendedAiModal';
import ImportExportModal from './components/Modals/ImportExportModal';
import PluginsModal from './components/Modals/PluginsModal';
import ImageModal from './components/Modals/ImageModal';
import LoraModal from './components/Modals/LoraModal';
import NewProjectModal from './components/Modals/NewProjectModal';
import MobileBottomNav from './components/MobileBottomNav';
import { AlertTriangle, RefreshCw, Copy, Check, ChevronDown, ChevronUp, Code, Bot } from 'lucide-react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      copied: false,
      showDetails: false
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidMount() {
    this._unsubLang = subscribeLanguage(() => {
      if (this.state.hasError) {
        this.forceUpdate();
      }
    });
  }

  componentWillUnmount() {
    this._unsubLang?.();
  }

  componentDidCatch(error, errorInfo) {
    console.error('Unhandled Application Error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleCopyError = async () => {
    const { error, errorInfo } = this.state;
    const errorDetails = [
      t('common.errorBoundary.reportTitle'),
      t('common.errorBoundary.reportError', { message: error?.message || t('common.errorBoundary.reportUnknown') }),
      t('common.errorBoundary.reportType', { name: error?.name || 'Error' }),
      t('common.errorBoundary.reportTime', { time: new Date().toLocaleString(getLocaleBcp47()) }),
      t('common.errorBoundary.reportUrl', { url: typeof window !== 'undefined' ? window.location.href : 'n/a' }),
      '',
      t('common.errorBoundary.reportStackHeader'),
      error?.stack || t('common.errorBoundary.reportNoStack'),
      '',
      t('common.errorBoundary.reportCompHeader'),
      errorInfo?.componentStack || t('common.errorBoundary.reportNoComp')
    ].join('\n');

    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(errorDetails);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = errorDetails;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      this.setState({ copied: true });
      setTimeout(() => this.setState({ copied: false }), 3000);
    } catch (copyErr) {
      console.warn('Could not copy error to clipboard:', copyErr);
    }
  };

  handleResetAndReload = () => {
    try {
      localStorage.removeItem('vibe_endpoints_v3');
      localStorage.removeItem('vibe_configured_profiles');
      localStorage.removeItem('vibe_providers_v2');
      localStorage.removeItem('vibe_primary_endpoint_id');
      localStorage.removeItem('vibe_secondary_endpoint_id');
      localStorage.removeItem('vibe_image_endpoint_id');
    } catch {}
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const errorMsg = this.state.error?.message || t('common.errorBoundary.unknownAppError');
      const stack = this.state.error?.stack || '';
      const compStack = this.state.errorInfo?.componentStack || '';

      return (
        <div className="w-screen h-screen flex flex-col items-center justify-center bg-[#0b0c10] text-gray-200 p-6">
          <div className="max-w-xl w-full p-6 rounded-2xl bg-[#111218] border border-red-500/30 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto mb-4 text-red-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            
            <h2 className="text-base font-bold text-white mb-2">{t('common.errorBoundary.heading')}</h2>
            
            <p className="text-xs text-gray-300 mb-3 text-center">
              {t('common.errorBoundary.instructions')}
            </p>

            {/* Error Message Box - Selectable text with Copy pill */}
            <div className="relative mb-3 text-left">
              <div className="text-xs text-red-300 font-mono bg-black/60 p-3 pr-24 rounded-lg border border-red-500/30 overflow-auto max-h-36 select-text cursor-text leading-relaxed">
                {errorMsg}
              </div>
              <button
                type="button"
                onClick={this.handleCopyError}
                className={`absolute top-2 right-2 px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1.5 transition-all shadow-md ${
                  this.state.copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-purple-600 hover:bg-purple-500 text-white'
                }`}
                title={t('common.errorBoundary.copyPillTooltip')}
              >
                {this.state.copied ? (
                  <>
                    <Check className="w-3 h-3 text-white" />
                    <span>{t('common.errorBoundary.copiedPill')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>{t('common.errorBoundary.copyPill')}</span>
                  </>
                )}
              </button>
            </div>

            {/* Collapsible Details */}
            {(stack || compStack) && (
              <div className="mb-4 text-left">
                <button
                  type="button"
                  onClick={() => this.setState(prev => ({ showDetails: !prev.showDetails }))}
                  className="text-[11px] text-gray-400 hover:text-gray-200 flex items-center gap-1 transition-colors select-none"
                >
                  {this.state.showDetails ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  <span>{this.state.showDetails ? t('common.errorBoundary.hideDetails') : t('common.errorBoundary.showDetails')}</span>
                </button>
                {this.state.showDetails && (
                  <pre className="mt-2 p-3 bg-black/80 rounded-lg border border-ide-border text-[10px] text-gray-400 font-mono overflow-auto max-h-48 select-text cursor-text whitespace-pre-wrap leading-tight">
                    {stack}
                    {compStack && `\n\n${t('common.errorBoundary.componentStackLabel')}${compStack}`}
                  </pre>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={this.handleCopyError}
                className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg transition-all ${
                  this.state.copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white'
                }`}
              >
                {this.state.copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{t('common.errorBoundary.copiedError')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t('common.errorBoundary.copyError')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white border border-ide-border text-xs font-medium flex items-center justify-center gap-2 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t('common.errorBoundary.reload')}</span>
              </button>

              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="px-3 py-2 rounded-xl bg-ide-card/60 hover:bg-ide-subpanel text-gray-400 hover:text-white border border-ide-border text-xs font-medium transition-all"
                title={t('common.errorBoundary.resetCacheTooltip')}
              >
                {t('common.errorBoundary.resetCache')}
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
  const { appMode, viewMode, apiProfileModalState, closeApiProfileModal, isMobileSidebarOpen, setIsMobileSidebarOpen } = useApp();
  const { plugins, stageTabs, activeStageTabId } = usePlugins();
  const [mobileSplitView, setMobileSplitView] = useState('editor'); // 'editor' | 'chat'

  const activeStageTab = appMode !== 'settings' && activeStageTabId
    ? stageTabs.find(t => t.id === activeStageTabId || t.rawId === activeStageTabId || t.id?.endsWith(`:${activeStageTabId}`))
    : null;

  const isChatActive = plugins.some(p => (p.id === 'com.byokspace.chat' || p.id === 'com.mosaicoder.chat') && p.status === 'active');

  return (
    <div className="w-screen h-screen flex flex-col bg-ide-bg text-gray-200 overflow-hidden font-sans select-none">
      {/* 1. Global Navigation Header */}
      <Header />

      {/* Mobile Sidebar Backdrop & Drawer (Global across all modes) */}
      <div
        className={`fixed inset-0 z-40 bg-black/60 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          isMobileSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsMobileSidebarOpen(false)}
      />
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-ide-panel shadow-2xl transition-transform duration-300 ease-in-out md:hidden ${
          isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar onCloseMobile={() => setIsMobileSidebarOpen(false)} />
      </div>

      {/* 2. Main Content Layout */}
      <div className="flex-1 flex overflow-hidden pb-12 md:pb-0">
        {appMode === 'settings' ? (
          <SettingsView />
        ) : activeStageTab ? (
          <div className="flex-1 flex overflow-hidden">
            <div className="hidden md:flex flex-shrink-0 h-full">
              <Sidebar />
            </div>
            <div className="flex-1 flex overflow-hidden bg-ide-bg">
              {activeStageTab.component ? (
                <activeStageTab.component />
              ) : (
                <PluginDomContainer
                  renderFn={activeStageTab.render}
                  className="flex-1 h-full overflow-y-auto"
                  label="PluginStageTab"
                />
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex overflow-hidden">
            {/* Desktop Docked Left Sidebar */}
            <div className="hidden md:flex flex-shrink-0 h-full">
              <Sidebar />
            </div>

            {/* Center / Right Split View (Code Editor + Chat if active) */}
            {viewMode === 'split' && (
              <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
                {/* Mobile Segmented Switcher for Split View */}
                {isChatActive && (
                  <div className="md:hidden flex items-center bg-ide-subpanel border-b border-ide-border px-3 py-1.5 flex-shrink-0">
                    <div className="flex items-center bg-ide-card p-0.5 rounded-lg border border-ide-border w-full">
                      <button
                        type="button"
                        onClick={() => setMobileSplitView('editor')}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded-md text-xs font-medium transition-all ${
                          mobileSplitView === 'editor'
                            ? 'bg-ide-accent text-white shadow-sm'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        <Code className="w-3.5 h-3.5" />
                        <span>{t('common.mobile.editorTab')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileSplitView('chat')}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-1 rounded-md text-xs font-medium transition-all ${
                          mobileSplitView === 'chat'
                            ? 'bg-purple-600 text-white shadow-sm'
                            : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        <Bot className="w-3.5 h-3.5" />
                        <span>{t('common.mobile.chatTab')}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Editor Container */}
                <div
                  className={`${
                    isChatActive
                      ? mobileSplitView === 'editor'
                        ? 'flex-1 flex md:flex-[1.2] overflow-hidden'
                        : 'hidden md:flex md:flex-[1.2] overflow-hidden'
                      : 'flex-1 flex overflow-hidden'
                  }`}
                >
                  <Editor />
                </div>

                {/* Chat Container */}
                {isChatActive && (
                  <div
                    className={`${
                      mobileSplitView === 'chat'
                        ? 'flex-1 flex overflow-hidden'
                        : 'hidden md:flex flex-1 overflow-hidden'
                    }`}
                  >
                    <Chat />
                  </div>
                )}
              </div>
            )}

            {/* Focused Center Chat View (only if Chat plugin active) */}
            {viewMode === 'chat' && isChatActive && (
              <div className="flex-1 flex overflow-hidden justify-center bg-ide-subpanel/40">
                <div className="w-full max-w-4xl flex overflow-hidden shadow-2xl md:border-x border-ide-border">
                  <Chat />
                </div>
              </div>
            )}

            {/* Full Stage Code Editor View (or fallback if chat is disabled in chat viewMode) */}
            {(viewMode === 'code' || (viewMode === 'chat' && !isChatActive)) && (
              <div className="flex-1 flex overflow-hidden">
                <Editor />
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Mobile Bottom Navigation Bar */}
      <MobileBottomNav />

      {/* 4. Floating Configuration Modals */}
      <ApiProfileModal
        isOpen={apiProfileModalState?.isOpen}
        onClose={closeApiProfileModal}
        endpoint={apiProfileModalState?.endpoint}
      />
      <PermissionModal />
      <FaqModal />
      <RecommendedAiModal />
      <ImportExportModal />
      <PluginsModal />
      <ImageModal />
      <LoraModal />
      <NewProjectModal />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
