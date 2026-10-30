/**
 * Mosaicoder Plugin API Facade
 * Erzeugt die sichere Schnittstelle (api), die einem Plugin bei activate(api) übergeben wird.
 */

import { PLUGIN_PERMISSIONS } from './pluginTypes';
import { PluginStorage } from './pluginStorage';
import { pluginBus } from './pluginBus';

/**
 * Erstellt das Scoped API-Objekt für ein konkretes Plugin.
 * @param {object} plugin 
 * @param {object} bridge - Brücke zu Core-Funktionen und UI-Registries
 * @returns {object} PluginAPI
 */
export function createPluginAPI(plugin, bridge) {
  const permissions = new Set(plugin.permissions || []);
  const storage = new PluginStorage(plugin.id);

  const checkPermission = (perm, actionDesc) => {
    if (!permissions.has(perm)) {
      console.warn(`[Plugin:${plugin.id}] Fehlende Berechtigung "${perm}" für Aktion: ${actionDesc}`);
      bridge.showToast?.(`Plugin "${plugin.name}" benötigt die Berechtigung "${perm}".`, 'warning');
      return false;
    }
    return true;
  };

  const api = {
    pluginId: plugin.id,
    manifest: {
      id: plugin.id,
      name: plugin.name,
      version: plugin.version,
      author: plugin.author,
      description: plugin.description
    },

    // 1. UI Extensions
    ui: {
      registerSidebarTab: (tabConfig) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.UI_SIDEBAR, 'registerSidebarTab')) return () => {};
        return bridge.registerSidebarTab(plugin.id, tabConfig);
      },

      registerHeaderAction: (actionConfig) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.UI_HEADER, 'registerHeaderAction')) return () => {};
        return bridge.registerHeaderAction(plugin.id, actionConfig);
      },

      showToast: (message, type = 'info') => {
        bridge.showToast?.(message, type);
      },

      openModal: (modalConfig) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.UI_MODAL, 'openModal')) return;
        bridge.openCustomModal?.(plugin.id, modalConfig);
      }
    },

    // 2. Editor Extensions
    editor: {
      getActiveFile: () => {
        if (!checkPermission(PLUGIN_PERMISSIONS.EDITOR_READ, 'getActiveFile')) return null;
        return bridge.getActiveFile?.();
      },

      insertText: (text) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.EDITOR_WRITE, 'insertText')) return;
        bridge.insertEditorText?.(text);
      },

      replaceSelection: (text) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.EDITOR_WRITE, 'replaceSelection')) return;
        bridge.replaceEditorSelection?.(text);
      }
    },

    // 3. Chat & AI Extensions
    chat: {
      registerSlashCommand: (commandConfig) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.CHAT_COMMANDS, 'registerSlashCommand')) return () => {};
        return bridge.registerSlashCommand(plugin.id, commandConfig);
      },

      injectPromptContext: (providerFn) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.CHAT_CONTEXT, 'injectPromptContext')) return () => {};
        return bridge.registerPromptContext(plugin.id, providerFn);
      }
    },

    // 4. Workspace & File System
    workspace: {
      getFiles: () => {
        if (!checkPermission(PLUGIN_PERMISSIONS.WORKSPACE_READ, 'getFiles')) return [];
        return bridge.getWorkspaceFiles?.();
      },

      readFile: async (path) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.WORKSPACE_READ, `readFile: ${path}`)) return null;
        return await bridge.readWorkspaceFile?.(path);
      },

      writeFile: async (path, content) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.WORKSPACE_WRITE, `writeFile: ${path}`)) return false;
        return await bridge.writeWorkspaceFile?.(path, content, plugin.name);
      }
    },

    // 5. Scoped Persistent Storage
    storage: {
      get: (key, defaultValue) => storage.get(key, defaultValue),
      set: (key, value) => storage.set(key, value),
      remove: (key) => storage.remove(key)
    },

    // 6. Event Bus
    events: {
      on: (event, handler) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.EVENTS_LISTEN, `on(${event})`)) return () => {};
        return pluginBus.on(event, handler, plugin.id);
      },

      emit: (event, data) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.EVENTS_EMIT, `emit(${event})`)) return;
        pluginBus.emit(event, data);
      }
    }
  };

  return api;
}
