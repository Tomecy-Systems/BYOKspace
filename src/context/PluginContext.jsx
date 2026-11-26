import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useApp } from './AppContext';
import { PluginManager } from '../plugins/pluginManager';
import { inspectPluginInSandbox } from '../plugins/pluginSandbox';
import { readFileContent } from '../utils/fileSystem';
import { pluginBus } from '../plugins/pluginBus';
import { streamChatCompletion, generateImageRequest } from '../utils/api';
import PluginDomContainer from '../components/PluginDomContainer';
import { BUILTIN_CORE_PLUGINS } from '../plugins/builtin';
import { t as i18nT } from '../i18n/index.js';

const defaultPluginContext = {
  plugins: [],
  isPluginsModalOpen: false,
  setIsPluginsModalOpen: () => {},
  sidebarTabs: [],
  activeSidebarTab: 'files',
  setActiveSidebarTab: () => {},
  stageTabs: [],
  activeStageTabId: null,
  setActiveStageTabId: () => {},
  settingsPanels: [],
  headerActions: [],
  slashCommands: {},
  webSearchProviders: [],
  runWebSearch: async () => [],
  aiTools: [],
  executePluginAiTool: async () => {},
  imagePresetPacks: [],
  toasts: [],
  removeToast: () => {},
  customModal: null,
  setCustomModal: () => {},
  installPluginFromCode: async () => {},
  installPluginFromUrl: async () => {},
  installPluginFromFile: async () => {},
  previewPluginFromCode: async () => {},
  previewPluginFromUrl: async () => {},
  updatePlugin: async () => {},
  setPluginSandboxMode: () => {},
  uninstallPlugin: async () => {},
  togglePlugin: async () => {},
  executeSlashCommand: async () => {},
  getInjectedPromptContext: async () => ''
};

const PluginContext = createContext(defaultPluginContext);

function PluginModalBody({ modal, onClose }) {
  if (typeof modal?.render === 'function') {
    return (
      <PluginDomContainer
        renderFn={modal.render}
        extraArgs={[onClose]}
        label="PluginModal"
      />
    );
  }

  return typeof modal?.content === 'function' ? modal.content(onClose) : modal?.content ?? null;
}

export function PluginProvider({ children }) {
  const {
    activeFile,
    activeFilePath,
    updateFileContent,
    fileTree,
    rootHandle,
    permissions,
    saveFileToProject,
    editorViewRef,
    cursorPos,
    getEffectiveEndpointConfig,
    primaryEndpointId,
    primaryModel,
    getEffectiveImageEndpoint,
    getEffectiveApiKey,
    settings,
    imageHistory,
    setImageHistory,
    activeImageItem,
    setActiveImageItem,
    currentRatio
  } = useApp();

  // State
  const [plugins, setPlugins] = useState([]);
  const [isPluginsModalOpen, setIsPluginsModalOpen] = useState(false);
  const [sidebarTabs, setSidebarTabs] = useState([]);
  const [activeSidebarTab, setActiveSidebarTab] = useState('files'); // 'files' | plugin tab id
  const [stageTabs, setStageTabs] = useState([]);
  const [activeStageTabId, setActiveStageTabId] = useState(null);
  const [settingsPanels, setSettingsPanels] = useState([]);
  const [headerActions, setHeaderActions] = useState([]);
  const [slashCommands, setSlashCommands] = useState({});
  const [promptContextProviders, setPromptContextProviders] = useState([]);
  const [webSearchProviders, setWebSearchProviders] = useState([]);
  const [aiTools, setAiTools] = useState([]);
  const [imagePresetPacks, setImagePresetPacks] = useState([]);
  const [toasts, setToasts] = useState([]);
  const [customModal, setCustomModal] = useState(null);

  // References to latest state values to avoid stale closures in bridge functions
  const stateRef = useRef({
    activeFile,
    activeFilePath,
    fileTree,
    rootHandle,
    permissions,
    cursorPos,
    imageHistory,
    activeImageItem,
    imagePresetPacks,
    settings,
    primaryEndpointId,
    primaryModel,
    currentRatio
  });

  useEffect(() => {
    stateRef.current = {
      activeFile,
      activeFilePath,
      fileTree,
      rootHandle,
      permissions,
      cursorPos,
      imageHistory,
      activeImageItem,
      imagePresetPacks,
      settings,
      primaryEndpointId,
      primaryModel,
      currentRatio
    };
  }, [
    activeFile,
    activeFilePath,
    fileTree,
    rootHandle,
    permissions,
    cursorPos,
    imageHistory,
    activeImageItem,
    imagePresetPacks,
    settings,
    primaryEndpointId,
    primaryModel,
    currentRatio
  ]);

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

    registerWebSearchProvider: (pluginId, config) => {
      const providerId = `${pluginId}:${config?.id || 'websearch'}`;
      const entry = {
        id: providerId,
        pluginId,
        name: config?.name || i18nT('plugins.runtime.context.websearchFallbackName'),
        description: config?.description || '',
        search: config?.search
      };

      setWebSearchProviders(prev => {
        const filtered = prev.filter(p => p.id !== providerId);
        return [...filtered, entry];
      });

      return () => {
        setWebSearchProviders(prev => prev.filter(p => p.id !== providerId));
      };
    },

    registerStageTab: (pluginId, config) => {
      const stageId = `${pluginId}:${config?.id || 'stage'}`;
      const entry = { ...config, id: stageId, rawId: config?.id, pluginId };
      setStageTabs(prev => [...prev.filter(t => t.id !== stageId), entry]);

      return () => {
        setStageTabs(prev => prev.filter(t => t.id !== stageId));
        setActiveStageTabId(curr => (curr === stageId ? null : curr));
      };
    },

    registerSettingsPanel: (pluginId, config) => {
      const panelId = `${pluginId}:${config?.id || 'settings'}`;
      const entry = { ...config, id: panelId, rawId: config?.id, pluginId };
      setSettingsPanels(prev => [...prev.filter(p => p.id !== panelId), entry]);

      return () => {
        setSettingsPanels(prev => prev.filter(p => p.id !== panelId));
      };
    },

    registerAiTool: (pluginId, config) => {
      const name = String(config?.name || '').trim();
      if (!name || typeof config?.execute !== 'function') return () => {};
      const entry = {
        pluginId,
        name,
        description: config.description || '',
        parameters: config.parameters || { type: 'object', properties: {} },
        execute: config.execute
      };
      setAiTools(prev => [...prev.filter(t => t.name !== name), entry]);

      return () => {
        setAiTools(prev => prev.filter(t => !(t.pluginId === pluginId && t.name === name)));
      };
    },

    invokeAiStream: async (pluginId, options = {}) => {
      const { primaryEndpointId: defEpId, primaryModel: defModel } = stateRef.current;
      const epConfig = getEffectiveEndpointConfig(options.endpointId || defEpId);
      if (!epConfig || !epConfig.endpoint) {
        throw new Error(i18nT('plugins.runtime.context.noApiProvider'));
      }
      const isLocal = epConfig.endpoint.includes('localhost') || epConfig.endpoint.includes('127.0.0.1');
      if (!isLocal && !epConfig.apiKey) {
        throw new Error(i18nT('plugins.runtime.context.noApiKeyForEndpoint', { name: epConfig.name }));
      }

      const messages = Array.isArray(options.messages) && options.messages.length > 0
        ? options.messages
        : (options.prompt ? [{ role: 'user', content: String(options.prompt) }] : []);

      if (messages.length === 0) {
        throw new Error(i18nT('plugins.runtime.context.missingMessagesOrPrompt'));
      }

      const model = options.model || defModel || epConfig.defaultModel;
      const res = await streamChatCompletion({
        messages,
        endpoint: epConfig.endpoint,
        apiKey: epConfig.apiKey,
        model,
        sysPrompt: options.sysPrompt || '',
        corsMode: epConfig.corsMode || 'auto',
        onDelta: options.onDelta,
        signal: options.signal
      });

      return {
        content: res?.content || '',
        toolCalls: res?.toolCalls || [],
        finishReason: res?.finishReason || 'stop',
        model
      };
    },

    invokeAiComplete: async (pluginId, options = {}) => {
      return await bridgeRef.current.invokeAiStream(pluginId, { ...options, onDelta: undefined });
    },

    getImageHistory: () => {
      return (stateRef.current.imageHistory || []).map(item => ({
        id: item.id,
        prompt: item.prompt,
        fullPrompt: item.fullPrompt,
        model: item.model,
        ratio: item.ratio,
        size: item.size,
        timestamp: item.timestamp,
        dataUrl: item.dataUrl
      }));
    },

    getActiveImageItem: () => {
      const item = stateRef.current.activeImageItem;
      if (!item) return null;
      return {
        id: item.id,
        prompt: item.prompt,
        fullPrompt: item.fullPrompt,
        model: item.model,
        ratio: item.ratio,
        size: item.size,
        timestamp: item.timestamp,
        dataUrl: item.dataUrl
      };
    },

    getImagePresets: () => {
      return (stateRef.current.imagePresetPacks || []).flatMap(pack =>
        (pack.presets || []).map(p => ({ ...p, packId: pack.id, packName: pack.name }))
      );
    },

    registerImagePresetPack: (pluginId, packConfig) => {
      const packId = `${pluginId}:${packConfig?.id || 'presets'}`;
      const presets = Array.isArray(packConfig?.presets)
        ? packConfig.presets.filter(p => p && p.label && typeof p.style === 'string')
        : [];
      const entry = {
        id: packId,
        pluginId,
        name: packConfig?.name || i18nT('plugins.runtime.context.presetsFallbackName'),
        presets
      };
      setImagePresetPacks(prev => [...prev.filter(p => p.id !== packId), entry]);

      return () => {
        setImagePresetPacks(prev => prev.filter(p => p.id !== packId));
      };
    },

    invokeImageGenerate: async (pluginId, options = {}) => {
      const { settings: curSettings, currentRatio: defRatio } = stateRef.current;
      const promptText = String(options.prompt || '').trim();
      if (!promptText) {
        throw new Error(i18nT('plugins.runtime.context.missingImagePrompt'));
      }

      const endpoint = getEffectiveImageEndpoint();
      const apiKey = getEffectiveApiKey('image');
      const isLocal = (endpoint || '').includes('localhost') || (endpoint || '').includes('127.0.0.1');
      if (!isLocal && !apiKey) {
        throw new Error(i18nT('plugins.runtime.context.noImageApiKey'));
      }

      const model = options.model || curSettings?.defaultImgModel || '4o-image-api';
      const data = await generateImageRequest({
        prompt: promptText,
        model,
        size: options.size || '1024x1024',
        negPrompt: options.negPrompt || '',
        seed: options.seed ?? -1,
        cfgScale: options.cfgScale ?? 7.0,
        strength: options.strength ?? 0.65,
        endpoint,
        apiKey,
        corsMode: curSettings?.corsMode || 'auto'
      });

      const rawItems = data?.data || [];
      const createdItems = [];
      for (const imgItem of rawItems) {
        let imageUrl = '';
        let blob = null;
        if (imgItem.b64_json) {
          imageUrl = `data:image/png;base64,${imgItem.b64_json}`;
        } else if (imgItem.url) {
          imageUrl = imgItem.url;
          const res = await fetch(imageUrl).catch(() => null);
          if (res && res.ok) blob = await res.blob();
        }
        if (imageUrl) {
          const item = {
            id: Date.now() + Math.floor(Math.random() * 1000),
            dataUrl: imageUrl,
            blob,
            prompt: promptText,
            fullPrompt: promptText,
            model,
            ratio: options.ratio || defRatio || '1:1',
            size: options.size || defRatio || '1:1',
            timestamp: new Date().toLocaleTimeString()
          };
          createdItems.push(item);
        }
      }

      if (createdItems.length === 0) {
        throw new Error(i18nT('plugins.runtime.context.noImageData'));
      }

      setImageHistory(prev => [...createdItems, ...prev]);
      setActiveImageItem(createdItems[0]);

      pluginBus.emit('image:generated', {
        mode: 'plugin',
        pluginId,
        items: createdItems.map(({ id, prompt: p, fullPrompt: fp, model: m, ratio, timestamp }) => ({
          id,
          prompt: p,
          fullPrompt: fp,
          model: m,
          ratio,
          timestamp
        }))
      });

      return createdItems;
    },

    clearPluginRegistrations: (pluginId) => {
      setSidebarTabs(prev => prev.filter(t => t.pluginId !== pluginId));
      setActiveSidebarTab(curr => (curr.startsWith(`${pluginId}:`) ? 'files' : curr));
      setStageTabs(prev => prev.filter(t => t.pluginId !== pluginId));
      setActiveStageTabId(curr => (curr && curr.startsWith(`${pluginId}:`) ? null : curr));
      setSettingsPanels(prev => prev.filter(p => p.pluginId !== pluginId));
      setHeaderActions(prev => prev.filter(a => a.pluginId !== pluginId));
      setSlashCommands(prev => {
        const next = { ...prev };
        for (const [key, cmd] of Object.entries(next)) {
          if (cmd.pluginId === pluginId) delete next[key];
        }
        return next;
      });
      setPromptContextProviders(prev => prev.filter(p => p.pluginId !== pluginId));
      setWebSearchProviders(prev => prev.filter(p => p.pluginId !== pluginId));
      setAiTools(prev => prev.filter(t => t.pluginId !== pluginId));
      setImagePresetPacks(prev => prev.filter(p => p.pluginId !== pluginId));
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

    getEditorSelection: () => {
      const { activeFile, cursorPos: pos } = stateRef.current;
      if (!activeFile) return null;
      const view = editorViewRef?.current;
      if (!view) {
        return {
          text: '',
          from: 0,
          to: 0,
          line: pos?.line || 1,
          col: pos?.col || 1
        };
      }
      const { from, to, head } = view.state.selection.main;
      const lineObj = view.state.doc.lineAt(head);
      return {
        text: view.state.sliceDoc(from, to),
        from,
        to,
        line: lineObj.number,
        col: head - lineObj.from + 1
      };
    },

    insertEditorText: (text) => {
      const { activeFile, activeFilePath } = stateRef.current;
      if (!activeFile || !activeFilePath) {
        showToast(i18nT('plugins.runtime.context.noOpenFile'), 'warning');
        return;
      }
      const str = String(text ?? '');
      const view = editorViewRef?.current;
      if (view) {
        const { from, to } = view.state.selection.main;
        view.dispatch({
          changes: { from, to, insert: str },
          selection: { anchor: from + str.length }
        });
        return;
      }
      const newContent = activeFile.content + (activeFile.content ? '\n' : '') + str;
      updateFileContent(activeFilePath, newContent);
    },

    replaceEditorSelection: (text) => {
      const { activeFile, activeFilePath } = stateRef.current;
      if (!activeFile || !activeFilePath) return;
      const str = String(text ?? '');
      const view = editorViewRef?.current;
      if (view) {
        const { from, to } = view.state.selection.main;
        if (from !== to) {
          view.dispatch({
            changes: { from, to, insert: str },
            selection: { anchor: from + str.length }
          });
          return;
        }
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: str },
          selection: { anchor: Math.min(str.length, view.state.selection.main.head) }
        });
        return;
      }
      updateFileContent(activeFilePath, str);
    },

    replaceEditorContent: (text) => {
      const { activeFile, activeFilePath } = stateRef.current;
      if (!activeFile || !activeFilePath) return;
      const str = String(text ?? '');
      const view = editorViewRef?.current;
      if (view) {
        view.dispatch({
          changes: { from: 0, to: view.state.doc.length, insert: str },
          selection: { anchor: 0 }
        });
        return;
      }
      updateFileContent(activeFilePath, str);
    },

    getWorkspaceFiles: () => {
      return stateRef.current.fileTree || [];
    },

    readWorkspaceFile: async (path) => {
      const { fileTree } = stateRef.current;
      const normalized = String(path || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '').trim();
      const node = findNodeByPath(fileTree, normalized);
      if (!node || node.kind !== 'file' || !node.handle) {
        throw new Error(i18nT('plugins.runtime.context.fileNotFound', { path }));
      }
      return await readFileContent(node.handle);
    },

    writeWorkspaceFile: async (path, content, pluginName) => {
      const { rootHandle, permissions } = stateRef.current;
      if (permissions !== 'rw') {
        throw new Error(i18nT('plugins.runtime.context.readOnlyProject'));
      }
      if (!rootHandle) {
        throw new Error(i18nT('plugins.runtime.context.noProjectFolder'));
      }

      const normalized = String(path || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '').trim();
      if (!normalized) {
        throw new Error(i18nT('plugins.runtime.context.invalidFilePath'));
      }

      // Sicherheitsbestätigung für Schreibzugriffe
      const confirmed = window.confirm(
        i18nT('plugins.runtime.context.confirmWriteFile', { pluginName, path: normalized })
      );
      if (!confirmed) {
        return false;
      }

      await saveFileToProject(normalized, String(content ?? ''), false, rootHandle);
      return true;
    },

    getSandboxInitialState: () => {
      const stripHandles = (nodes = []) =>
        (nodes || []).map(n => ({
          name: n.name,
          path: n.path,
          kind: n.kind,
          ...(n.children ? { children: stripHandles(n.children) } : {})
        }));
      return {
        activeFile: bridgeRef.current.getActiveFile(),
        selection: bridgeRef.current.getEditorSelection(),
        workspaceFiles: stripHandles(stateRef.current.fileTree),
        imageHistory: bridgeRef.current.getImageHistory(),
        activeImageItem: bridgeRef.current.getActiveImageItem(),
        imagePresets: bridgeRef.current.getImagePresets()
      };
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

    manager.init(BUILTIN_CORE_PLUGINS).then(() => {
      setPlugins(manager.getAll());
    });

    return () => {
      unsubscribe();
    };
  }, []);

  // Push reactive state updates into active sandboxed plugin iframes
  useEffect(() => {
    if (!managerRef.current) return;
    managerRef.current.syncSandboxState(bridgeRef.current.getSandboxInitialState());
  }, [activeFile, fileTree, imageHistory, activeImageItem, imagePresetPacks, cursorPos]);

  // Public Methods for Consumers
  const installPluginFromCode = async (code, source = 'custom', options = {}) => {
    try {
      const record = await managerRef.current.install(code, source, options);
      showToast(i18nT('plugins.runtime.context.installSuccess', { name: record.name }), 'success');
      return record;
    } catch (err) {
      showToast(i18nT('plugins.runtime.context.installError', { error: err.message }), 'error');
      throw err;
    }
  };

  const installPluginFromUrl = async (url) => {
    try {
      const record = await managerRef.current.installFromUrl(url);
      showToast(i18nT('plugins.runtime.context.urlLoadSuccess', { name: record.name }), 'success');
      return record;
    } catch (err) {
      showToast(i18nT('plugins.runtime.context.downloadError', { error: err.message }), 'error');
      throw err;
    }
  };

  const previewPluginFromCode = async (code, source = 'custom') => {
    try {
      const manifest = await inspectPluginInSandbox(code);
      return { plugin: manifest, rawCode: code, source };
    } catch (err) {
      showToast(i18nT('plugins.runtime.context.invalidPluginError', { error: err.message }), 'error');
      throw err;
    }
  };

  const previewPluginFromUrl = async (url) => {
    try {
      if (!url || typeof url !== 'string' || !url.startsWith('http')) {
        throw new Error(i18nT('plugins.runtime.context.invalidHttpsUrl'));
      }
      const response = await fetch(url, {
        headers: { Accept: 'application/javascript, text/javascript, text/plain' },
        cache: 'no-cache'
      });
      if (!response.ok) {
        throw new Error(i18nT('plugins.runtime.context.downloadFailed', { status: response.status, statusText: response.statusText }));
      }
      const rawCode = await response.text();
      const manifest = await inspectPluginInSandbox(rawCode);
      return { plugin: manifest, rawCode, source: `url:${url}` };
    } catch (err) {
      showToast(i18nT('plugins.runtime.context.downloadError', { error: err.message }), 'error');
      throw err;
    }
  };

  const setPluginSandboxMode = async (pluginId, sandboxed) => {
    try {
      await managerRef.current.setSandboxMode(pluginId, sandboxed);
      showToast(
        sandboxed
          ? i18nT('plugins.runtime.context.sandboxEnabled')
          : i18nT('plugins.runtime.context.directModeEnabled'),
        'info'
      );
    } catch (err) {
      showToast(i18nT('plugins.runtime.context.modeSwitchError', { error: err.message }), 'error');
    }
  };

  const updatePlugin = async (pluginId) => {
    try {
      const updated = await managerRef.current.updatePlugin(pluginId);
      showToast(i18nT('plugins.runtime.context.updateSuccess', { name: updated.name, version: updated.version }), 'success');
      return updated;
    } catch (err) {
      showToast(i18nT('plugins.runtime.context.updateError', { error: err.message }), 'error');
      throw err;
    }
  };

  const installPluginFromFile = async (file) => {
    try {
      const text = await file.text();
      return await installPluginFromCode(text, `file:${file.name}`);
    } catch (err) {
      showToast(i18nT('plugins.runtime.context.fileReadError', { error: err.message }), 'error');
      throw err;
    }
  };

  const uninstallPlugin = async (pluginId, deleteStorage = true) => {
    try {
      const target = plugins.find(p => p.id === pluginId);
      const name = target ? target.name : pluginId;
      await managerRef.current.uninstall(pluginId, deleteStorage);
      showToast(i18nT('plugins.runtime.context.uninstallSuccess', { name }), 'info');
    } catch (err) {
      showToast(i18nT('plugins.runtime.context.uninstallError', { error: err.message }), 'error');
      throw err;
    }
  };

  const togglePlugin = async (pluginId) => {
    try {
      await managerRef.current.toggle(pluginId);
    } catch (err) {
      showToast(i18nT('plugins.runtime.context.genericError', { error: err.message }), 'error');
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

  const runWebSearch = async (query, options = {}) => {
    const activeProvider = webSearchProviders.find(p => typeof p.search === 'function');
    if (!activeProvider) {
      return { query, results: [] };
    }
    return await activeProvider.search(query, options);
  };

  const executePluginAiTool = async (toolCall) => {
    const fnName = toolCall?.function?.name || toolCall?.name;
    const tool = aiTools.find(t => t.name === fnName);
    if (!tool) return null;

    let args = toolCall?.function?.arguments || toolCall?.input || toolCall?.arguments || {};
    if (typeof args === 'string') {
      try {
        args = JSON.parse(args);
      } catch {
        args = { raw: args };
      }
    }

    try {
      const output = await tool.execute(args, {
        activeFile: stateRef.current.activeFile,
        fileTree: stateRef.current.fileTree
      });
      return {
        name: fnName,
        pluginId: tool.pluginId,
        isError: false,
        output: typeof output === 'string' ? output : JSON.stringify(output, null, 2)
      };
    } catch (err) {
      return {
        name: fnName,
        pluginId: tool.pluginId,
        isError: true,
        output: `Fehler in Plugin-Tool "${fnName}": ${err.message}`
      };
    }
  };

  return (
    <PluginContext.Provider value={{
      plugins,
      isPluginsModalOpen,
      setIsPluginsModalOpen,
      sidebarTabs,
      activeSidebarTab,
      setActiveSidebarTab,
      stageTabs,
      activeStageTabId,
      setActiveStageTabId,
      settingsPanels,
      headerActions,
      slashCommands,
      webSearchProviders,
      runWebSearch,
      aiTools,
      executePluginAiTool,
      imagePresetPacks,
      toasts,
      removeToast,
      customModal,
      setCustomModal,
      installPluginFromCode,
      installPluginFromUrl,
      installPluginFromFile,
      previewPluginFromCode,
      previewPluginFromUrl,
      updatePlugin,
      setPluginSandboxMode,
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
        <div
          onClick={() => {
            customModal.onClose?.();
            setCustomModal(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-ide-panel border border-ide-border rounded-xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-ide-border bg-ide-subpanel/50">
              <h3 className="text-sm font-semibold text-white">{customModal.title || i18nT('plugins.runtime.context.dialogFallbackTitle')}</h3>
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
              <PluginModalBody
                modal={customModal}
                onClose={() => {
                  customModal.onClose?.();
                  setCustomModal(null);
                }}
              />
            </div>
          </div>
        </div>
      )}
    </PluginContext.Provider>
  );
}

export function usePlugins() {
  const context = useContext(PluginContext);
  return context || defaultPluginContext;
}
