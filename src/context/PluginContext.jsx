import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useApp } from './AppContext';
import { PluginManager } from '../plugins/pluginManager';
import { readFileContent, writeFileContent, createNewFileInDirectory } from '../utils/fileSystem';
import { pluginBus } from '../plugins/pluginBus';

const PluginContext = createContext(null);

export function PluginProvider({ children }) {
  const {
    activeFile,
    activeFilePath,
    updateFileContent,
    fileTree,
    refreshFileTree,
    rootHandle,
    permissions
  } = useApp();

  // State
  const [plugins, setPlugins] = useState([]);
  const [isPluginsModalOpen, setIsPluginsModalOpen] = useState(false);
  const [sidebarTabs, setSidebarTabs] = useState([]);
  const [activeSidebarTab, setActiveSidebarTab] = useState('files'); // 'files' | plugin tab id
  const [headerActions, setHeaderActions] = useState([]);
  const [slashCommands, setSlashCommands] = useState({});
  const [promptContextProviders, setPromptContextProviders] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [customModal, setCustomModal] = useState(null);

  // References to latest state values to avoid stale closures in bridge functions
  const stateRef = useRef({
    activeFile,
    activeFilePath,
    fileTree,
    rootHandle,
    permissions
  });

  useEffect(() => {
    stateRef.current = {
      activeFile,
      activeFilePath,
      fileTree,
      rootHandle,
      permissions
    };
  }, [activeFile, activeFilePath, fileTree, rootHandle, permissions]);

  // Toast System
  const showToast = useCallback((message, type = 'info') => {
    const id = Date.now() + Math.random().toString(36).substring(2, 9);
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  // Bridge Implementation
  const bridgeRef = useRef({});

  // Helper to find file node in tree
  const findNodeByPath = (nodes, path) => {
    for (const node of nodes) {
      if (node.path === path) return node;
      if (node.children) {
        const found = findNodeByPath(node.children, path);
        if (found) return found;
      }
    }
    return null;
  };

  bridgeRef.current = {
    showToast,

    openCustomModal: (pluginId, modalConfig) => {
      setCustomModal({ pluginId, ...modalConfig });
    },

    registerSidebarTab: (pluginId, config) => {
      const tabId = `${pluginId}:${config.id || 'tab'}`;
      const entry = { ...config, id: tabId, rawId: config.id, pluginId };

      setSidebarTabs(prev => {
        const filtered = prev.filter(t => t.id !== tabId);
        return [...filtered, entry];
      });

      return () => {
        setSidebarTabs(prev => prev.filter(t => t.id !== tabId));
        setActiveSidebarTab(curr => (curr === tabId ? 'files' : curr));
      };
    },

    registerHeaderAction: (pluginId, config) => {
      const actionId = `${pluginId}:${config.id || 'action'}`;
      const entry = { ...config, id: actionId, rawId: config.id, pluginId };

      setHeaderActions(prev => {
        const filtered = prev.filter(a => a.id !== actionId);
        return [...filtered, entry];
      });

      return () => {
        setHeaderActions(prev => prev.filter(a => a.id !== actionId));
      };
    },

    registerSlashCommand: (pluginId, config) => {
      const cmdName = (config.name || '').replace(/^\//, '').toLowerCase();
      if (!cmdName) return () => {};

      const entry = { ...config, name: cmdName, pluginId };
      setSlashCommands(prev => ({
        ...prev,
        [cmdName]: entry
      }));

      return () => {
        setSlashCommands(prev => {
          const next = { ...prev };
          delete next[cmdName];
          return next;
        });
      };
    },

    registerPromptContext: (pluginId, fn) => {
      const entry = { pluginId, fn };
      setPromptContextProviders(prev => [...prev, entry]);

      return () => {
        setPromptContextProviders(prev => prev.filter(p => p !== entry));
      };
    },

    clearPluginRegistrations: (pluginId) => {
      setSidebarTabs(prev => prev.filter(t => t.pluginId !== pluginId));
      setActiveSidebarTab(curr => (curr.startsWith(`${pluginId}:`) ? 'files' : curr));
      setHeaderActions(prev => prev.filter(a => a.pluginId !== pluginId));
      setSlashCommands(prev => {
        const next = { ...prev };
        for (const [key, cmd] of Object.entries(next)) {
          if (cmd.pluginId === pluginId) delete next[key];
        }
        return next;
      });
      setPromptContextProviders(prev => prev.filter(p => p.pluginId !== pluginId));
    },

    getActiveFile: () => {
      const { activeFile } = stateRef.current;
      if (!activeFile) return null;
      return {
        name: activeFile.name,
        path: activeFile.path,
        content: activeFile.content
      };
    },

    insertEditorText: (text) => {
      const { activeFile, activeFilePath } = stateRef.current;
      if (!activeFile || !activeFilePath) {
        showToast('Keine Datei im Editor geöffnet.', 'warning');
        return;
      }
      const newContent = activeFile.content + (activeFile.content ? '\n' : '') + text;
      updateFileContent(activeFilePath, newContent);
      pluginBus.emit('editor:change', { path: activeFilePath, content: newContent });
    },

    replaceEditorSelection: (text) => {
      const { activeFile, activeFilePath } = stateRef.current;
      if (!activeFile || !activeFilePath) return;
      updateFileContent(activeFilePath, text);
      pluginBus.emit('editor:change', { path: activeFilePath, content: text });
    },

    getWorkspaceFiles: () => {
      return stateRef.current.fileTree || [];
    },

    readWorkspaceFile: async (path) => {
      const { fileTree } = stateRef.current;
      const node = findNodeByPath(fileTree, path);
      if (!node || node.kind !== 'file' || !node.handle) {
        throw new Error(`Datei nicht gefunden: ${path}`);
      }
      return await readFileContent(node.handle);
    },

    writeWorkspaceFile: async (path, content, pluginName) => {
      const { rootHandle, permissions, fileTree } = stateRef.current;
      if (permissions !== 'rw') {
        throw new Error('Projekt befindet sich im Nur-Lese-Modus (Read Only).');
      }
      if (!rootHandle) {
        throw new Error('Kein Projektordner geöffnet.');
      }

      // Sicherheitsbestätigung für Schreibzugriffe
      const confirmed = window.confirm(
        `Das Plugin "${pluginName}" möchte die folgende Datei modifizieren oder erstellen:\n\n${path}\n\nFortfahren?`
      );
      if (!confirmed) {
        return false;
      }

      let node = findNodeByPath(fileTree, path);
      if (!node) {
        const parts = path.split('/');
        const fileName = parts.pop();
        const handle = await createNewFileInDirectory(rootHandle, fileName);
        await writeFileContent(handle, content);
      } else {
        await writeFileContent(node.handle, content);
      }

      await refreshFileTree();
      pluginBus.emit('file:save', { path, content });
      return true;
    }
  };

  // Instantiate PluginManager
  const managerRef = useRef(null);
  if (!managerRef.current) {
    managerRef.current = new PluginManager(bridgeRef.current);
  } else {
    managerRef.current.setBridge(bridgeRef.current);
  }

  // Initialize plugins on mount
  useEffect(() => {
    const manager = managerRef.current;
    const unsubscribe = manager.subscribe(updatedList => {
      setPlugins([...updatedList]);
    });

    manager.init().then(() => {
      setPlugins(manager.getAll());
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Public Methods for Consumers
  const installPluginFromCode = async (code, source = 'custom') => {
    try {
      const record = await managerRef.current.install(code, source);
      showToast(`Plugin "${record.name}" erfolgreich installiert!`, 'success');
      return record;
    } catch (err) {
      showToast(`Fehler bei Installation: ${err.message}`, 'error');
      throw err;
    }
  };

  const installPluginFromUrl = async (url) => {
    try {
      const record = await managerRef.current.installFromUrl(url);
      showToast(`Plugin "${record.name}" erfolgreich von URL geladen!`, 'success');
      return record;
    } catch (err) {
      showToast(`Download-Fehler: ${err.message}`, 'error');
      throw err;
    }
  };

  const installPluginFromFile = async (file) => {
    try {
      const text = await file.text();
      return await installPluginFromCode(text, `file:${file.name}`);
    } catch (err) {
      showToast(`Fehler beim Lesen der Datei: ${err.message}`, 'error');
      throw err;
    }
  };

  const uninstallPlugin = async (pluginId, deleteStorage = true) => {
    try {
      const target = plugins.find(p => p.id === pluginId);
      const name = target ? target.name : pluginId;
      await managerRef.current.uninstall(pluginId, deleteStorage);
      showToast(`Plugin "${name}" wurde restlos deinstalliert.`, 'info');
    } catch (err) {
      showToast(`Fehler beim Deinstallieren: ${err.message}`, 'error');
      throw err;
    }
  };

  const togglePlugin = async (pluginId) => {
    try {
      await managerRef.current.toggle(pluginId);
    } catch (err) {
      showToast(`Fehler: ${err.message}`, 'error');
    }
  };

  const executeSlashCommand = async (commandName, args) => {
    const cmd = slashCommands[commandName.toLowerCase()];
    if (!cmd || typeof cmd.execute !== 'function') {
      return null;
    }

    try {
      const result = await cmd.execute(args, {
        activeFile: stateRef.current.activeFile,
        fileTree: stateRef.current.fileTree
      });
      return result;
    } catch (err) {
      console.error(`[PluginSlashCommand:${commandName}] Fehler:`, err);
      return `Fehler bei Befehl /${commandName}: ${err.message}`;
    }
  };

  const getInjectedPromptContext = async () => {
    if (promptContextProviders.length === 0) return '';
    const contexts = [];
    for (const provider of promptContextProviders) {
      try {
        const ctx = await provider.fn({
          activeFile: stateRef.current.activeFile,
          fileTree: stateRef.current.fileTree
        });
        if (ctx && typeof ctx === 'string') {
          contexts.push(ctx.trim());
        }
      } catch (e) {
        console.warn('[PluginContext] Fehler bei promptContext:', e);
      }
    }
    return contexts.join('\n\n');
  };

  return (
    <PluginContext.Provider value={{
      plugins,
      isPluginsModalOpen,
      setIsPluginsModalOpen,
      sidebarTabs,
      activeSidebarTab,
      setActiveSidebarTab,
      headerActions,
      slashCommands,
      toasts,
      removeToast,
      customModal,
      setCustomModal,
      installPluginFromCode,
      installPluginFromUrl,
      installPluginFromFile,
      uninstallPlugin,
      togglePlugin,
      executeSlashCommand,
      getInjectedPromptContext
    }}>
      {children}

      {/* Floating Global Toasts */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
          {toasts.map(toast => (
            <div
              key={toast.id}
              onClick={() => removeToast(toast.id)}
              className={`pointer-events-auto px-4 py-2.5 rounded-lg shadow-xl text-xs flex items-center justify-between gap-3 border transition-all animate-in fade-in slide-in-from-bottom-2 ${
                toast.type === 'success'
                  ? 'bg-emerald-950/90 text-emerald-200 border-emerald-700/60 shadow-emerald-950/40'
                  : toast.type === 'error'
                  ? 'bg-rose-950/90 text-rose-200 border-rose-700/60 shadow-rose-950/40'
                  : toast.type === 'warning'
                  ? 'bg-amber-950/90 text-amber-200 border-amber-700/60 shadow-amber-950/40'
                  : 'bg-ide-panel/95 text-gray-200 border-ide-border shadow-black/40'
              }`}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                className="opacity-60 hover:opacity-100 text-gray-400 font-bold"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Custom Plugin Modal */}
      {customModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-ide-panel border border-ide-border rounded-xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-ide-border bg-ide-subpanel/50">
              <h3 className="text-sm font-semibold text-white">{customModal.title || 'Plugin Dialog'}</h3>
              <button
                type="button"
                onClick={() => {
                  customModal.onClose?.();
                  setCustomModal(null);
                }}
                className="text-gray-400 hover:text-white text-lg font-bold"
              >
                ×
              </button>
            </div>
            <div className="p-4 text-xs text-gray-200 max-h-[70vh] overflow-y-auto">
              {typeof customModal.content === 'function' ? customModal.content() : customModal.content}
            </div>
          </div>
        </div>
      )}
    </PluginContext.Provider>
  );
}

export function usePlugins() {
  const context = useContext(PluginContext);
  if (!context) {
    throw new Error('usePlugins must be used within a PluginProvider');
  }
  return context;
}
