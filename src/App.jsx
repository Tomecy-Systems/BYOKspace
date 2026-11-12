import React, { Component } from 'react';
import { useApp } from './context/AppContext';
import { PluginProvider, usePlugins } from './context/PluginContext';
import PluginDomContainer from './components/PluginDomContainer';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Editor from './components/Editor';
import Chat from './components/Chat';
import PartnerChat from './components/PartnerChat';
import VoiceStudio from './components/VoiceStudio/VoiceStudio';
import VideoStudio from './components/VideoStudio/VideoStudio';
import MusicStudio from './components/MusicStudio/MusicStudio';
import ImageStudio from './components/ImageStudio/ImageStudio';
import SettingsView from './components/Settings/SettingsView';
import ApiProfileModal from './components/Modals/ApiProfileModal';
import PermissionModal from './components/Modals/PermissionModal';
import PluginsModal from './components/Modals/PluginsModal';
import ImageModal from './components/Modals/ImageModal';
import LoraModal from './components/Modals/LoraModal';
import { AlertTriangle, RefreshCw, Copy, Check, ChevronDown, ChevronUp } from 'lucide-react';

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

  componentDidCatch(error, errorInfo) {
    console.error('Unhandled Application Error:', error, errorInfo);
    this.setState({ errorInfo });
  }

  handleCopyError = async () => {
    const { error, errorInfo } = this.state;
    const errorDetails = [
      '=== MOSAICODER ANWENDUNGSFEHLER ===',
      `Fehler: ${error?.message || 'Unbekannter Fehler'}`,
      `Typ: ${error?.name || 'Error'}`,
      `Zeitpunkt: ${new Date().toLocaleString()}`,
      `URL: ${typeof window !== 'undefined' ? window.location.href : 'n/a'}`,
      '',
      '--- STACK TRACE ---',
      error?.stack || '(Kein Stack Trace vorhanden)',
      '',
      '--- COMPONENT TRACE ---',
      errorInfo?.componentStack || '(Kein Component Trace vorhanden)'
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
      const errorMsg = this.state.error?.message || 'Unbekannter Anwendungsfehler';
      const stack = this.state.error?.stack || '';
      const compStack = this.state.errorInfo?.componentStack || '';

      return (
        <div className="w-screen h-screen flex flex-col items-center justify-center bg-[#0b0c10] text-gray-200 p-6">
          <div className="max-w-xl w-full p-6 rounded-2xl bg-[#111218] border border-red-500/30 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto mb-4 text-red-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            
            <h2 className="text-base font-bold text-white mb-2">Ein Anwendungsfehler ist aufgetreten</h2>
            
            <p className="text-xs text-gray-300 mb-3 text-center">
              Kopiere den Fehlercode mit einem Klick und füge ihn direkt in die Konversation ein:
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
                title="Fehler & Details für den Entwickler in die Zwischenablage kopieren"
              >
                {this.state.copied ? (
                  <>
                    <Check className="w-3 h-3 text-white" />
                    <span>Kopiert! ✓</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Kopieren</span>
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
                  <span>{this.state.showDetails ? 'Details & Stack Trace ausblenden' : 'Details & Stack Trace anzeigen'}</span>
                </button>
                {this.state.showDetails && (
                  <pre className="mt-2 p-3 bg-black/80 rounded-lg border border-ide-border text-[10px] text-gray-400 font-mono overflow-auto max-h-48 select-text cursor-text whitespace-pre-wrap leading-tight">
                    {stack}
                    {compStack && `\n\nComponent Stack:${compStack}`}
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
                    <span>Fehler kopiert!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Fehler kopieren</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white border border-ide-border text-xs font-medium flex items-center justify-center gap-2 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Neu laden</span>
              </button>

              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="px-3 py-2 rounded-xl bg-ide-card/60 hover:bg-ide-subpanel text-gray-400 hover:text-white border border-ide-border text-xs font-medium transition-all"
                title="Setzt die Endpoint-Konfigurationen im Cache zurück"
              >
                Cache zurücksetzen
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
  const { appMode, viewMode, apiProfileModalState, closeApiProfileModal } = useApp();
  const { stageTabs, activeStageTabId } = usePlugins();
  const activeStageTab = appMode !== 'settings' && activeStageTabId
    ? stageTabs.find(t => t.id === activeStageTabId)
    : null;

  return (
    <div className="w-screen h-screen flex flex-col bg-ide-bg text-gray-200 overflow-hidden font-sans select-none">
      {/* 1. Global Navigation Header */}
      <Header />

      {/* 2. Main Content Layout */}
      {appMode === 'settings' ? (
        <SettingsView />
      ) : activeStageTab ? (
        <div className="flex-1 flex overflow-hidden">
          <Sidebar />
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
          {/* Left: Project File Explorer */}
          <Sidebar />

          {/* Dedicated KI-Partner Chat Mode */}
          {appMode === 'chat' && (
            <div className="flex-1 flex overflow-hidden">
              <PartnerChat />
            </div>
          )}

          {/* Dedicated Voice Studio Mode */}
          {appMode === 'voice' && (
            <div className="flex-1 flex overflow-hidden">
              <VoiceStudio />
            </div>
          )}

          {/* Dedicated Video Studio Mode */}
          {appMode === 'video' && (
            <div className="flex-1 flex overflow-hidden">
              <VideoStudio />
            </div>
          )}

          {/* Dedicated Music Studio Mode */}
          {appMode === 'music' && (
            <div className="flex-1 flex overflow-hidden">
              <MusicStudio />
            </div>
          )}

          {/* Center / Right Split View */}
          {appMode !== 'chat' && appMode !== 'voice' && appMode !== 'video' && appMode !== 'music' && viewMode === 'split' && (
            <div className="flex-1 flex overflow-hidden">
              {/* Center Stage: Editor OR Image Creation Studio */}
              <div className="flex-[1.2] flex overflow-hidden">
                {appMode === 'code' ? <Editor /> : <ImageStudio />}
              </div>

              {/* Right: AI Chat Interface */}
              <div className="flex-1 flex overflow-hidden">
                <Chat />
              </div>
            </div>
          )}

          {/* Focused Center Chat View */}
          {appMode !== 'chat' && appMode !== 'voice' && appMode !== 'video' && appMode !== 'music' && viewMode === 'chat' && (
            <div className="flex-1 flex overflow-hidden justify-center bg-ide-subpanel/40">
              <div className="w-full max-w-4xl flex overflow-hidden shadow-2xl border-x border-ide-border">
                <Chat />
              </div>
            </div>
          )}

          {/* Full Stage View (Editor or Studio only) */}
          {appMode !== 'chat' && appMode !== 'voice' && appMode !== 'video' && appMode !== 'music' && viewMode === 'code' && (
            <div className="flex-1 flex overflow-hidden">
              {appMode === 'code' ? <Editor /> : <ImageStudio />}
            </div>
          )}
        </div>
      )}

      {/* 3. Floating Configuration Modals */}
      <ApiProfileModal
        isOpen={apiProfileModalState?.isOpen}
        onClose={closeApiProfileModal}
        endpoint={apiProfileModalState?.endpoint}
      />
      <PermissionModal />
      <PluginsModal />
      <ImageModal />
      <LoraModal />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PluginProvider>
        <AppContent />
      </PluginProvider>
    </ErrorBoundary>
  );
}
