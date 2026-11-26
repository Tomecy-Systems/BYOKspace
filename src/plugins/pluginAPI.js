/**
 * Byokspace Plugin API Facade
 * Erzeugt die sichere Schnittstelle (api), die einem Plugin bei activate(api) übergeben wird.
 */

import { PLUGIN_PERMISSIONS } from './pluginTypes.js';
import { PluginStorage } from './pluginStorage.js';
import { pluginBus } from './pluginBus.js';
import { t as i18nT } from '../i18n/index.js';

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
      bridge.showToast?.(i18nT('plugins.runtime.api.missingPermissionToast', { name: plugin.name, perm }), 'warning');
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
      },

      registerStageTab: (tabConfig) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.UI_STAGE, 'registerStageTab')) return () => {};
        return bridge.registerStageTab(plugin.id, tabConfig);
      },

      registerSettingsPanel: (panelConfig) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.UI_SETTINGS, 'registerSettingsPanel')) return () => {};
        return bridge.registerSettingsPanel(plugin.id, panelConfig);
      }
    },

    // 2. Editor Extensions
    editor: {
      getActiveFile: () => {
        if (!checkPermission(PLUGIN_PERMISSIONS.EDITOR_READ, 'getActiveFile')) return null;
        return bridge.getActiveFile?.();
      },

      getSelection: () => {
        if (!checkPermission(PLUGIN_PERMISSIONS.EDITOR_READ, 'getSelection')) return null;
        return bridge.getEditorSelection?.() ?? null;
      },

      insertText: (text) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.EDITOR_WRITE, 'insertText')) return;
        bridge.insertEditorText?.(text);
      },

      replaceSelection: (text) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.EDITOR_WRITE, 'replaceSelection')) return;
        bridge.replaceEditorSelection?.(text);
      },

      replaceContent: (text) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.EDITOR_WRITE, 'replaceContent')) return;
        bridge.replaceEditorContent?.(text);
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
      },

      registerWebSearchProvider: (providerConfig) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.CHAT_WEBSEARCH, 'registerWebSearchProvider')) return () => {};
        return bridge.registerWebSearchProvider(plugin.id, providerConfig);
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
      get: (key, defaultValue) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.STORAGE, `storage.get(${key})`)) return defaultValue;
        return storage.get(key, defaultValue);
      },
      set: (key, value) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.STORAGE, `storage.set(${key})`)) return;
        storage.set(key, value);
      },
      remove: (key) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.STORAGE, `storage.remove(${key})`)) return;
        storage.remove(key);
      }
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
    },

    // 7. AI Invocation & Agent Tool Extensions
    ai: {
      complete: async (options = {}) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.AI_INVOKE, 'ai.complete')) {
          throw new Error(i18nT('plugins.runtime.api.missingPermissionError', { perm: PLUGIN_PERMISSIONS.AI_INVOKE }));
        }
        return await bridge.invokeAiComplete?.(plugin.id, options);
      },

      stream: async (options = {}) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.AI_INVOKE, 'ai.stream')) {
          throw new Error(i18nT('plugins.runtime.api.missingPermissionError', { perm: PLUGIN_PERMISSIONS.AI_INVOKE }));
        }
        return await bridge.invokeAiStream?.(plugin.id, options);
      },

      registerTool: (toolConfig) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.AI_TOOLS, 'ai.registerTool')) return () => {};
        return bridge.registerAiTool(plugin.id, toolConfig);
      }
    },

    // 8. Image Studio Extensions
    image: {
      getHistory: () => {
        if (!checkPermission(PLUGIN_PERMISSIONS.IMAGE_READ, 'image.getHistory')) return [];
        return bridge.getImageHistory?.() || [];
      },

      getActiveItem: () => {
        if (!checkPermission(PLUGIN_PERMISSIONS.IMAGE_READ, 'image.getActiveItem')) return null;
        return bridge.getActiveImageItem?.() || null;
      },

      getPresets: () => {
        if (!checkPermission(PLUGIN_PERMISSIONS.IMAGE_READ, 'image.getPresets')) return [];
        return bridge.getImagePresets?.() || [];
      },

      registerPresetPack: (packConfig) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.IMAGE_GENERATE, 'image.registerPresetPack')) return () => {};
        return bridge.registerImagePresetPack(plugin.id, packConfig);
      },

      generate: async (options = {}) => {
        if (!checkPermission(PLUGIN_PERMISSIONS.IMAGE_GENERATE, 'image.generate')) {
          throw new Error(i18nT('plugins.runtime.api.missingPermissionError', { perm: PLUGIN_PERMISSIONS.IMAGE_GENERATE }));
        }
        return await bridge.invokeImageGenerate?.(plugin.id, options);
      }
    },

    // 9. License Verification Helper (for Pro plugins)
    license: {
      getStatus: () => {
        return storage.get('__byokspace_license') || storage.get('__mosaicoder_license', { valid: false, status: 'unlicensed' });
      },

      clear: () => {
        storage.remove('__byokspace_license');
        storage.remove('__mosaicoder_license');
      },

      verify: async ({ licenseKey, provider = 'lemonsqueezy', productId = '', instanceName = 'Byokspace Browser' } = {}) => {
        const cleanKey = String(licenseKey || '').trim();
        if (!cleanKey) {
          return { valid: false, status: 'invalid', error: i18nT('plugins.runtime.api.missingLicenseKey') };
        }

        const res = await fetch('/api/verify-license', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            licenseKey: cleanKey,
            provider,
            productId,
            instanceName
          })
        });

        const data = await res.json().catch(() => ({ valid: false, error: i18nT('plugins.runtime.api.invalidServerResponse') }));
        const statusRecord = {
          valid: Boolean(data?.valid),
          provider,
          status: data?.status || (data?.valid ? 'active' : 'invalid'),
          expiresAt: data?.expiresAt || null,
          verifiedAt: new Date().toISOString(),
          keyPreview: cleanKey.length > 8 ? `${cleanKey.slice(0, 4)}...${cleanKey.slice(-4)}` : '****',
          error: data?.error || null
        };

        if (statusRecord.valid) {
          storage.set('__byokspace_license', statusRecord);
          storage.set('__mosaicoder_license', statusRecord);
        }
        return statusRecord;
      }
    }
  };

  return api;
}
