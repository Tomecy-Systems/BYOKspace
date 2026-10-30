import React from 'react';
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
    </div>
  );
}

export default function App() {
  return (
    <PluginProvider>
      <AppContent />
    </PluginProvider>
  );
}
