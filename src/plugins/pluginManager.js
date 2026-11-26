/**
 * Byokspace Plugin Manager
 * Verwaltet den gesamten Lebenszyklus aller installierten Plugins.
 */

import { loadPluginFromSource, loadPluginFromUrl } from './pluginLoader.js';
import { createPluginAPI } from './pluginAPI.js';
import { pluginBus } from './pluginBus.js';
import { PluginStorage } from './pluginStorage.js';
import { inspectPluginInSandbox, createSandboxedPluginRuntime } from './pluginSandbox.js';
import { t as i18nT } from '../i18n/index.js';

const PLUGINS_STORAGE_KEY = 'byokspace_installed_plugins_v1';
const LEGACY_PLUGINS_STORAGE_KEY = 'mosaicoder_installed_plugins_v1';
const CORE_STATE_STORAGE_KEY = 'byokspace_core_plugins_state_v1';
const LEGACY_CORE_STATE_STORAGE_KEY = 'mosaicoder_core_plugins_state_v1';

export class PluginManager {
  constructor(bridge) {
    this.bridge = bridge;
    this.plugins = new Map(); // id -> pluginRecord
    this.cleanupMap = new Map(); // id -> Array of cleanup functions
    this.sandboxRuntimes = new Map(); // id -> sandbox runtime
    this.onStateChangeCallbacks = new Set();
  }

  /**
   * Setzt oder aktualisiert die Bridge zu Core und UI.
   */
  setBridge(bridge) {
    this.bridge = bridge;
  }

  /**
   * Registriert einen Callback für Zustandsänderungen (für React-Reaktivität).
   */
  subscribe(callback) {
    this.onStateChangeCallbacks.add(callback);
    return () => this.onStateChangeCallbacks.delete(callback);
  }

  _notify() {
    const list = this.getAll();
    this.onStateChangeCallbacks.forEach(cb => {
      try {
        cb(list);
      } catch (e) {
        console.error('[PluginManager] Fehler im State-Callback:', e);
      }
    });
  }

  _isExternalSource(source = '') {
    return source.startsWith('url:') || source.startsWith('file:') || source === 'pasted';
  }

  _buildRecord(instance, rawCode, source = 'custom', enabled = true, options = {}) {
    const isVerified = source === 'catalog' || String(instance.id || '').startsWith('com.byokspace.') || String(instance.id || '').startsWith('com.mosaicoder.');
    const defaultSandboxed = !isVerified && this._isExternalSource(source);
    const sandboxed = options.sandboxed !== undefined ? Boolean(options.sandboxed) : defaultSandboxed;

    return {
      id: instance.id,
      name: instance.name,
      version: instance.version || '1.0.0',
      author: instance.author || i18nT('plugins.runtime.manager.unknownAuthor'),
      description: instance.description || '',
      icon: instance.icon || 'Puzzle',
      permissions: instance.permissions || [],
      homepage: instance.homepage || '',
      updateUrl: instance.updateUrl || '',
      minAppVersion: instance.minAppVersion || '',
      pricing: instance.pricing || 'free',
      tags: Array.isArray(instance.tags) ? instance.tags : [],
      verified: isVerified,
      sandboxed,
      instance: sandboxed ? null : instance,
      rawCode,
      source,
      enabled,
      status: 'disabled',
      error: null
    };
  }

  /**
   * Gibt alle registrierten Plugins als Array zurück.
   */
  getAll() {
    return Array.from(this.plugins.values()).map(p => ({
      id: p.id,
      name: p.name,
      version: p.version || '1.0.0',
      author: p.author || i18nT('plugins.runtime.manager.unknownAuthor'),
      description: p.description || '',
      icon: p.icon || 'Puzzle',
      permissions: p.permissions || [],
      homepage: p.homepage || '',
      updateUrl: p.updateUrl || '',
      minAppVersion: p.minAppVersion || '',
      pricing: p.pricing || 'free',
      tags: p.tags || [],
      verified: Boolean(p.verified || p.source === 'catalog' || p.isCore || String(p.id || '').startsWith('com.byokspace.') || String(p.id || '').startsWith('com.mosaicoder.')),
      isCore: Boolean(p.isCore),
      sandboxed: Boolean(p.sandboxed),
      enabled: p.enabled,
      status: p.status, // 'active' | 'disabled' | 'error'
      error: p.error || null,
      source: p.source || 'custom',
      rawCode: p.rawCode
    }));
  }

  /**
   * Initialisiert und lädt alle gespeicherten Plugins sowie Core-Plugins beim Start.
   * @param {Array} [corePlugins=[]]
   */
  async init(corePlugins = []) {
    try {
      // 1. Core-Plugins laden & Zustand synchronisieren
      let coreStates = {};
      try {
        const savedCoreStates = localStorage.getItem(CORE_STATE_STORAGE_KEY) || localStorage.getItem(LEGACY_CORE_STATE_STORAGE_KEY);
        if (savedCoreStates) {
          coreStates = JSON.parse(savedCoreStates);
        }
      } catch (err) {
        console.warn('[PluginManager] Fehler beim Lesen des Core-Plugin-Zustands:', err);
      }

      for (const cp of (corePlugins || [])) {
        if (!cp || !cp.id) continue;
        const isEnabled = coreStates[cp.id] !== undefined ? Boolean(coreStates[cp.id]) : true;
        const record = {
          id: cp.id,
          name: cp.name,
          version: cp.version || '1.0.0',
          author: cp.author || 'Byokspace Core',
          description: cp.description || '',
          icon: cp.icon || 'Puzzle',
          permissions: cp.permissions || [],
          homepage: cp.homepage || '',
          updateUrl: '',
          minAppVersion: cp.minAppVersion || '',
          pricing: 'free',
          tags: cp.tags || ['Core', 'Studio'],
          verified: true,
          isCore: true,
          sandboxed: false,
          instance: cp,
          rawCode: '',
          source: 'core',
          enabled: isEnabled,
          status: 'disabled',
          error: null
        };

        this.plugins.set(record.id, record);

        if (isEnabled) {
          await this.activatePlugin(record.id);
        }
      }

      // 2. Gespeicherte Community & Custom Plugins laden
      const savedRaw = localStorage.getItem(PLUGINS_STORAGE_KEY) || localStorage.getItem(LEGACY_PLUGINS_STORAGE_KEY);
      if (savedRaw) {
        const savedList = JSON.parse(savedRaw);
        for (const item of savedList) {
          if (this.plugins.has(item.id)) continue;
          try {
            const useSandbox = Boolean(item.sandboxed) && typeof document !== 'undefined';
            const instance = useSandbox
              ? await inspectPluginInSandbox(item.rawCode)
              : await loadPluginFromSource(item.rawCode);
            const record = this._buildRecord(
              instance,
              item.rawCode,
              item.source || 'custom',
              item.enabled !== false,
              { sandboxed: item.sandboxed }
            );

            this.plugins.set(record.id, record);

            if (record.enabled) {
              await this.activatePlugin(record.id);
            }
          } catch (loadErr) {
            console.error(`[PluginManager] Fehler beim Wiederherstellen von Plugin ${item.id}:`, loadErr);
            this.plugins.set(item.id, {
              ...item,
              status: 'error',
              error: loadErr.message
            });
          }
        }
      }
      this._notify();
    } catch (e) {
      console.error('[PluginManager] Fehler beim Laden der Plugin-Registry:', e);
    }
  }

  _persist() {
    try {
      const coreStates = {};
      const customList = [];

      for (const p of this.plugins.values()) {
        if (p.isCore) {
          coreStates[p.id] = Boolean(p.enabled);
        } else {
          customList.push({
            id: p.id,
            name: p.name,
            version: p.version,
            author: p.author,
            description: p.description,
            icon: p.icon,
            permissions: p.permissions,
            homepage: p.homepage,
            updateUrl: p.updateUrl,
            minAppVersion: p.minAppVersion,
            pricing: p.pricing,
            tags: p.tags,
            verified: p.verified,
            sandboxed: Boolean(p.sandboxed),
            enabled: p.enabled,
            source: p.source,
            rawCode: p.rawCode
          });
        }
      }

      localStorage.setItem(CORE_STATE_STORAGE_KEY, JSON.stringify(coreStates));
      localStorage.setItem(PLUGINS_STORAGE_KEY, JSON.stringify(customList));
    } catch (e) {
      console.error('[PluginManager] Fehler beim Persistieren der Plugins:', e);
    }
  }

  /**
   * Installiert ein Plugin aus Quellcode.
   * @param {string} rawCode 
   * @param {string} [source='custom'] 
   * @param {object} [options={}]
   * @returns {Promise<object>}
   */
  async install(rawCode, source = 'custom', options = {}) {
    const useSandbox =
      options.sandboxed !== undefined
        ? Boolean(options.sandboxed)
        : this._isExternalSource(source);

    const instance = useSandbox && typeof document !== 'undefined'
      ? await inspectPluginInSandbox(rawCode)
      : await loadPluginFromSource(rawCode);

    // Falls bereits vorhanden: vorher sauber deinstallieren / deaktivieren
    if (this.plugins.has(instance.id)) {
      await this.deactivatePlugin(instance.id);
    }

    const record = this._buildRecord(instance, rawCode, source, true, { sandboxed: useSandbox });

    this.plugins.set(record.id, record);
    this._persist();

    // Direkt aktivieren
    await this.activatePlugin(record.id);
    this._notify();

    return record;
  }

  /**
   * Installiert ein Plugin von einer URL.
   * @param {string} url 
   */
  async installFromUrl(url) {
    const { rawCode } = await loadPluginFromUrl(url);
    return await this.install(rawCode, `url:${url}`);
  }

  /**
   * Aktualisiert ein installiertes Plugin über dessen updateUrl oder source URL.
   * @param {string} pluginId
   */
  async updatePlugin(pluginId) {
    const record = this.plugins.get(pluginId);
    if (!record) throw new Error(i18nT('plugins.runtime.manager.pluginNotFound'));
    const targetUrl = record.updateUrl || (record.source?.startsWith('url:') ? record.source.slice(4) : '');
    if (!targetUrl) {
      throw new Error(i18nT('plugins.runtime.manager.noUpdateUrl'));
    }
    const { plugin: nextPlugin, rawCode } = await loadPluginFromUrl(targetUrl);
    if (nextPlugin.id !== record.id) {
      throw new Error(i18nT('plugins.runtime.manager.updateIdMismatch', { nextId: nextPlugin.id, id: record.id }));
    }
    await this.install(rawCode, record.source || `url:${targetUrl}`);
    return this.plugins.get(record.id);
  }

  /**
   * Aktiviert ein Plugin.
   * @param {string} pluginId 
   */
  async activatePlugin(pluginId) {
    const record = this.plugins.get(pluginId);
    if (!record) return false;

    // Vorherige Cleanups ausführen falls noch vorhanden
    this._runCleanups(pluginId);

    try {
      const cleanups = [];
      const trackCleanup = (methodName) => (id, arg) => {
        const unreg = this.bridge[methodName]?.(id, arg);
        if (typeof unreg === 'function') cleanups.push(unreg);
        return unreg;
      };

      const bridgeWithCleanup = {
        ...this.bridge,
        registerSidebarTab: trackCleanup('registerSidebarTab'),
        registerStageTab: trackCleanup('registerStageTab'),
        registerSettingsPanel: trackCleanup('registerSettingsPanel'),
        registerHeaderAction: trackCleanup('registerHeaderAction'),
        registerSlashCommand: trackCleanup('registerSlashCommand'),
        registerPromptContext: trackCleanup('registerPromptContext'),
        registerWebSearchProvider: trackCleanup('registerWebSearchProvider'),
        registerAiTool: trackCleanup('registerAiTool'),
        registerImagePresetPack: trackCleanup('registerImagePresetPack')
      };

      if (record.sandboxed && typeof document !== 'undefined') {
        const initialState = this.bridge.getSandboxInitialState?.() || {};
        const runtime = createSandboxedPluginRuntime(record, bridgeWithCleanup, initialState);
        this.sandboxRuntimes.set(pluginId, runtime);
        cleanups.push(() => {
          runtime.destroy();
          this.sandboxRuntimes.delete(pluginId);
        });
        await runtime.ready;
      } else {
        if (!record.instance) {
          record.instance = await loadPluginFromSource(record.rawCode);
        }
        const api = createPluginAPI(record.instance, bridgeWithCleanup);
        const result = await record.instance.activate(api);

        if (typeof result === 'function') {
          cleanups.push(result);
        }
      }

      this.cleanupMap.set(pluginId, cleanups);
      record.status = 'active';
      record.enabled = true;
      record.error = null;
      this._persist();
      this._notify();
      return true;
    } catch (err) {
      this._runCleanups(pluginId);
      console.error(`[PluginManager] Fehler beim Aktivieren von ${pluginId}:`, err);
      record.status = 'error';
      record.error = err.message || i18nT('plugins.runtime.manager.unknownActivationError');
      this._persist();
      this._notify();
      return false;
    }
  }

  syncSandboxState(stateSnapshot) {
    for (const runtime of this.sandboxRuntimes.values()) {
      try {
        runtime.syncState(stateSnapshot);
      } catch (e) {
        console.warn('[PluginManager] Sandbox syncState Fehler:', e);
      }
    }
  }

  async setSandboxMode(pluginId, sandboxed) {
    const record = this.plugins.get(pluginId);
    if (!record) return;
    const wasActive = record.status === 'active';
    if (wasActive) {
      await this.deactivatePlugin(pluginId);
    }
    record.sandboxed = Boolean(sandboxed);
    if (record.sandboxed) record.instance = null;
    this._persist();
    if (wasActive) {
      await this.activatePlugin(pluginId);
    } else {
      this._notify();
    }
  }

  _runCleanups(pluginId) {
    const cleanups = this.cleanupMap.get(pluginId) || [];
    cleanups.forEach(fn => {
      try {
        fn();
      } catch (err) {
        console.warn(`[PluginManager] Cleanup-Fehler für ${pluginId}:`, err);
      }
    });
    this.cleanupMap.delete(pluginId);

    // EventBus Listener dieses Plugins abräumen
    pluginBus.clearForPlugin(pluginId);

    // UI-Registrierungen in der Bridge abräumen
    this.bridge.clearPluginRegistrations?.(pluginId);
  }

  /**
   * Deaktiviert ein Plugin.
   * @param {string} pluginId 
   */
  async deactivatePlugin(pluginId) {
    const record = this.plugins.get(pluginId);
    if (!record) return;

    this._runCleanups(pluginId);

    if (record.instance && typeof record.instance.deactivate === 'function') {
      try {
        await record.instance.deactivate();
      } catch (err) {
        console.warn(`[PluginManager] Fehler in deactivate() von ${pluginId}:`, err);
      }
    }

    record.status = 'disabled';
    record.enabled = false;
    this._persist();
    this._notify();
  }

  /**
   * Schaltet ein Plugin an oder aus.
   */
  async toggle(pluginId) {
    const record = this.plugins.get(pluginId);
    if (!record) return;

    if (record.status === 'active') {
      await this.deactivatePlugin(pluginId);
    } else {
      await this.activatePlugin(pluginId);
    }
  }

  /**
   * Deinstalliert ein Plugin vollständig und löscht dessen Daten.
   * @param {string} pluginId 
   * @param {boolean} [deleteStorage=true] 
   */
  async uninstall(pluginId, deleteStorage = true) {
    const record = this.plugins.get(pluginId);
    if (!record) return;

    // Core-Plugins können nicht vollständig deinstalliert werden, sondern werden nur deaktiviert
    if (record.isCore) {
      await this.deactivatePlugin(pluginId);
      return;
    }

    // 1. Deaktivieren & Aufräumen
    await this.deactivatePlugin(pluginId);

    // 2. Speicher löschen
    if (deleteStorage) {
      const storage = new PluginStorage(pluginId);
      storage.clear();
    }

    // 3. Aus Registry entfernen
    this.plugins.delete(pluginId);
    this.cleanupMap.delete(pluginId);
    this._persist();
    this._notify();
  }
}
