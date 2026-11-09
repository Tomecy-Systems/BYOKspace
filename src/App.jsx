import React, { Component } from 'react';
import { useApp } from './context/AppContext';
import { PluginProvider } from './context/PluginContext';
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import Editor from './components/Editor';
import Chat from './components/Chat';
import ImageStudio from './components/ImageStudio/ImageStudio';
import SettingsModal from './components/Modals/SettingsModal';
import PermissionModal from './components/Modals/PermissionModal';
import PluginsModal from './components/Modals/PluginsModal';
import ImageModal from './components/Modals/ImageModal';
import LoraModal from './components/Modals/LoraModal';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Unhandled Application Error:', error, errorInfo);
  }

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
      return (
        <div className="w-screen h-screen flex flex-col items-center justify-center bg-[#0b0c10] text-gray-200 p-6 select-none">
          <div className="max-w-md w-full p-6 rounded-2xl bg-[#111218] border border-red-500/30 shadow-2xl text-center">
            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto mb-4 text-red-400">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-white mb-2">Ein Anwendungsfehler ist aufgetreten</h2>
            <p className="text-xs text-gray-400 mb-4 font-mono bg-black/40 p-3 rounded-lg border border-ide-border text-left overflow-auto max-h-32">
              {this.state.error?.message || 'Unbekannter Anwendungsfehler'}
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-lg transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Neu laden</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="px-3 py-2 rounded-xl bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white border border-ide-border text-xs font-medium transition-all"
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
  const { appMode, viewMode } = useApp();

  return (
    <div className="w-screen h-screen flex flex-col bg-ide-bg text-gray-200 overflow-hidden font-sans select-none">
      {/* 1. Global Navigation Header */}
      <Header />

      {/* 2. Main Content Layout */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left: Project File Explorer */}
        <Sidebar />

        {/* Center / Right Split View */}
        {viewMode === 'split' && (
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
        {viewMode === 'chat' && (
          <div className="flex-1 flex overflow-hidden justify-center bg-ide-subpanel/40">
            <div className="w-full max-w-4xl flex overflow-hidden shadow-2xl border-x border-ide-border">
              <Chat />
            </div>
          </div>
        )}

        {/* Full Stage View (Editor or Studio only) */}
        {viewMode === 'code' && (
          <div className="flex-1 flex overflow-hidden">
            {appMode === 'code' ? <Editor /> : <ImageStudio />}
          </div>
        )}
      </div>

      {/* 3. Floating Configuration Modals */}
      <SettingsModal />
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
