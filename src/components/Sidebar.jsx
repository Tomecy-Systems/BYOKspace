import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { usePlugins } from '../context/PluginContext';
import { DynamicIcon } from './Modals/PluginsModal';
import { openDirectoryPicker, scanDirectoryTree, createNewFileInDirectory } from '../utils/fileSystem';
import ChatListTab from './ChatListTab';
import {
  FolderOpen,
  FilePlus,
  Save,
  RotateCw,
  Folder,
  FolderClosed,
  FileText,
  FileCode,
  FileJson,
  Image as ImageIcon,
  ChevronRight,
  ChevronDown,
  Files,
  MessageSquare
} from 'lucide-react';

function PluginTabContainer({ tab }) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || !tab) return;
    const container = containerRef.current;
    container.innerHTML = '';
    let cleanup = null;
    try {
      if (typeof tab.render === 'function') {
        cleanup = tab.render(container);
      }
    } catch (err) {
      console.error('[PluginSidebarTab] Render-Fehler:', err);
      container.innerHTML = `<div style="padding: 12px; color: #f87171; font-size: 11px;">Fehler beim Rendern des Plugin-Tabs:<br/><pre style="margin-top: 4px; font-size: 10px;">${err.message}</pre></div>`;
    }

    return () => {
      if (typeof cleanup === 'function') {
        try {
          cleanup();
        } catch (e) {
          console.warn('[PluginSidebarTab] Cleanup-Fehler:', e);
        }
      }
      if (container) {
        container.innerHTML = '';
      }
    };
  }, [tab]);

  if (tab.component) {
    const Component = tab.component;
    return <Component />;
  }

  return <div ref={containerRef} className="h-full overflow-y-auto" />;
}

function FileIcon({ name }) {
  const ext = name.split('.').pop().toLowerCase();
  switch (ext) {
    case 'js':
    case 'jsx':
    case 'ts':
    case 'tsx':
      return <FileCode className="w-3.5 h-3.5 text-yellow-400" />;
    case 'html':
      return <FileCode className="w-3.5 h-3.5 text-orange-400" />;
    case 'css':
      return <FileCode className="w-3.5 h-3.5 text-blue-400" />;
    case 'json':
      return <FileJson className="w-3.5 h-3.5 text-green-400" />;
    case 'png':
    case 'jpg':
    case 'jpeg':
    case 'svg':
    case 'webp':
      return <ImageIcon className="w-3.5 h-3.5 text-pink-400" />;
    default:
      return <FileText className="w-3.5 h-3.5 text-gray-400" />;
  }
}

function TreeNode({ node, level = 0 }) {
  const { openFile, activeFilePath } = useApp();
  const [isOpen, setIsOpen] = useState(level < 2);

  if (node.kind === 'directory') {
    return (
      <div>
        <div
          onClick={() => setIsOpen(!isOpen)}
          className="flex items-center gap-1.5 px-2 py-1 text-xs text-gray-300 hover:bg-ide-card rounded cursor-pointer select-none transition-colors"
          style={{ paddingLeft: `${Math.max(8, level * 14)}px` }}
        >
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-gray-500" />
          )}
          {isOpen ? (
            <FolderOpen className="w-4 h-4 text-purple-400" />
          ) : (
            <FolderClosed className="w-4 h-4 text-purple-400" />
          )}
          <span className="truncate">{node.name}</span>
        </div>
        {isOpen && node.children && (
          <div>
            {node.children.map(child => (
              <TreeNode key={child.path} node={child} level={level + 1} />
            ))}
          </div>
        )}
      </div>
    );
  }

  const isActive = activeFilePath === node.path;

  return (
    <div
      onClick={() => openFile(node)}
      className={`flex items-center gap-1.5 px-2 py-1 text-xs rounded cursor-pointer select-none transition-colors ${
        isActive
          ? 'bg-ide-accent/20 text-white font-medium border-l-2 border-ide-accent'
          : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/60'
      }`}
      style={{ paddingLeft: `${Math.max(16, level * 14 + 14)}px` }}
      title={node.path}
    >
      <FileIcon name={node.name} />
      <span className="truncate">{node.name}</span>
    </div>
  );
}

export default function Sidebar() {
  const {
    rootHandle,
    setRootHandle,
    pendingStoredHandle,
    restorePendingDirectoryHandle,
    projectName,
    setProjectName,
    fileTree,
    setFileTree,
    refreshFileTree,
    saveActiveFile,
    activeFile,
    handleOpenFolder,
    appMode
  } = useApp();

  const [activeTabType, setActiveTabType] = useState('auto'); // 'auto' | 'files' | 'chats'
  const effectiveTab = activeTabType === 'auto' ? (appMode === 'chat' ? 'chats' : 'files') : activeTabType;

  const {
    sidebarTabs,
    activeSidebarTab,
    setActiveSidebarTab
  } = usePlugins();

  const activePluginTab = sidebarTabs.find(t => t.id === activeSidebarTab);

  const handleNewFile = async () => {
    if (!rootHandle) {
      alert('Please open a folder first!');
      return;
    }
    const filename = prompt('Enter new file name (e.g. index.js, App.jsx):');
    if (!filename || !filename.trim()) return;
    try {
      await createNewFileInDirectory(rootHandle, filename.trim());
      await refreshFileTree();
    } catch (err) {
      alert(`Could not create file: ${err.message}`);
    }
  };

  return (
    <aside className="w-60 bg-ide-panel border-r border-ide-border flex flex-col flex-shrink-0 select-none overflow-hidden">
      {/* Top Tab Switcher (Dateien vs Chats vs Plugins) */}
      <div className="flex items-center bg-ide-subpanel border-b border-ide-border px-1 py-1 gap-1 overflow-x-auto flex-shrink-0">
        <button
          type="button"
          onClick={() => {
            setActiveTabType('files');
            setActiveSidebarTab('files');
          }}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors flex-shrink-0 cursor-pointer ${
            effectiveTab === 'files' && !activePluginTab
              ? 'bg-ide-card text-white font-medium shadow-sm'
              : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
          }`}
          title="Dateien Explorer"
        >
          <Files className="w-3.5 h-3.5 text-purple-400" />
          <span>Dateien</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveTabType('chats');
            setActiveSidebarTab('files');
          }}
          className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors flex-shrink-0 cursor-pointer ${
            effectiveTab === 'chats' && !activePluginTab
              ? 'bg-ide-card text-white font-medium shadow-sm'
              : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
          }`}
          title={appMode === 'chat' ? 'KI-Partner Chats' : 'Chat-Historie'}
        >
          <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
          <span>Chats</span>
        </button>

        {sidebarTabs.map(tab => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSidebarTab(tab.id)}
            className={`flex items-center gap-1.5 px-2 py-1 rounded text-xs transition-colors flex-shrink-0 cursor-pointer ${
              activeSidebarTab === tab.id
                ? 'bg-ide-card text-white font-medium shadow-sm'
                : 'text-gray-400 hover:text-gray-200 hover:bg-ide-card/50'
            }`}
            title={tab.title}
          >
            <DynamicIcon name={tab.icon} className="w-3.5 h-3.5 text-purple-400" />
            <span className="truncate max-w-[80px]">{tab.title}</span>
          </button>
        ))}
      </div>

      {/* Main sidebar content: Plugin or Chat List or File Explorer */}
      {activePluginTab ? (
        <div className="flex-1 flex flex-col overflow-hidden bg-ide-panel">
          <PluginTabContainer tab={activePluginTab} />
        </div>
      ) : effectiveTab === 'chats' ? (
        <ChatListTab />
      ) : (
        <>
          {/* Top action toolbar */}
          <div className="p-2 border-b border-ide-border flex items-center justify-between">
            <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider flex items-center gap-1.5 truncate">
              <Folder className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
              <span className="truncate">{projectName}</span>
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleNewFile}
                className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
                title="New File"
              >
                <FilePlus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={saveActiveFile}
                disabled={!activeFile || !activeFile.dirty}
                className={`p-1 rounded transition-colors ${
                  activeFile?.dirty
                    ? 'text-purple-400 hover:text-purple-300 hover:bg-ide-card'
                    : 'text-gray-600 cursor-not-allowed'
                }`}
                title="Save Active File (Ctrl + S)"
              >
                <Save className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={refreshFileTree}
                className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
                title="Refresh File Tree"
              >
                <RotateCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Explorer Tree or Empty Prompt */}
          <div className="flex-1 overflow-y-auto p-1 text-xs">
            {fileTree.length > 0 ? (
              <div className="space-y-0.5">
                {fileTree.map(node => (
                  <TreeNode key={node.path} node={node} level={0} />
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-4 text-center">
                <FolderOpen className="w-8 h-8 text-gray-600 mb-2" />
                {pendingStoredHandle ? (
                  <>
                    <p className="text-xs text-purple-300 mb-1 font-semibold truncate max-w-[180px]">
                      {projectName}
                    </p>
                    <p className="text-[11px] text-gray-400 mb-3">
                      Zugriff nach Seiten-Neuladen reaktivieren
                    </p>
                    <button
                      type="button"
                      onClick={restorePendingDirectoryHandle}
                      className="px-3 py-1.5 rounded-md bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium shadow transition-colors flex items-center gap-1.5 cursor-pointer mb-2"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Zugriff erlauben</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleOpenFolder}
                      className="text-[10px] text-gray-500 hover:text-gray-300 underline cursor-pointer"
                    >
                      Anderen Ordner wählen
                    </button>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-gray-400 mb-3">Kein Ordner geöffnet</p>
                    <button
                      type="button"
                      onClick={handleOpenFolder}
                      className="px-3 py-1.5 rounded-md bg-ide-accent text-white text-xs font-medium hover:bg-ide-accentHover shadow transition-colors flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>Projektordner öffnen</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
