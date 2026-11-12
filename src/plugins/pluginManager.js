/**
 * Mosaicoder Plugin Manager
 * Verwaltet den gesamten Lebenszyklus aller installierten Plugins.
 */

import { loadPluginFromSource, loadPluginFromUrl } from './pluginLoader.js';
import { createPluginAPI } from './pluginAPI.js';
import { pluginBus } from './pluginBus.js';
import { PluginStorage } from './pluginStorage.js';
import { inspectPluginInSandbox, createSandboxedPluginRuntime } from './pluginSandbox.js';

const PLUGINS_STORAGE_KEY = 'mosaicoder_installed_plugins_v1';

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
    const isVerified = source === 'catalog' || String(instance.id || '').startsWith('com.mosaicoder.');
    const defaultSandboxed = !isVerified && this._isExternalSource(source);
    const sandboxed = options.sandboxed !== undefined ? Boolean(options.sandboxed) : defaultSandboxed;

    return {
      id: instance.id,
      name: instance.name,
      version: instance.version || '1.0.0',
      author: instance.author || 'Unbekannt',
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
      author: p.author || 'Unbekannt',
      description: p.description || '',
      icon: p.icon || 'Puzzle',
      permissions: p.permissions || [],
      homepage: p.homepage || '',
      updateUrl: p.updateUrl || '',
      minAppVersion: p.minAppVersion || '',
      pricing: p.pricing || 'free',
      tags: p.tags || [],
      verified: Boolean(p.verified || p.source === 'catalog' || String(p.id || '').startsWith('com.mosaicoder.')),
      sandboxed: Boolean(p.sandboxed),
      enabled: p.enabled,
      status: p.status, // 'active' | 'disabled' | 'error'
      error: p.error || null,
      source: p.source || 'custom',
      rawCode: p.rawCode
    }));
  }

  /**
   * Initialisiert und lädt alle gespeicherten Plugins beim Start.
   */
  async init() {
    try {
      const savedRaw = localStorage.getItem(PLUGINS_STORAGE_KEY);
      if (!savedRaw) return;

      const savedList = JSON.parse(savedRaw);
      for (const item of savedList) {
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
      this._notify();
    } catch (e) {
      console.error('[PluginManager] Fehler beim Laden der Plugin-Registry:', e);
    }
  }

  _persist() {
    try {
      const toSave = Array.from(this.plugins.values()).map(p => ({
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
      }));
      localStorage.setItem(PLUGINS_STORAGE_KEY, JSON.stringify(toSave));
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
    if (!record) throw new Error('Plugin nicht gefunden.');
    const targetUrl = record.updateUrl || (record.source?.startsWith('url:') ? record.source.slice(4) : '');
    if (!targetUrl) {
      throw new Error('Dieses Plugin besitzt keine Update-URL.');
    }
    const { plugin: nextPlugin, rawCode } = await loadPluginFromUrl(targetUrl);
    if (nextPlugin.id !== record.id) {
      throw new Error(`Update-ID (${nextPlugin.id}) stimmt nicht mit "${record.id}" überein.`);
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
      record.error = err.message || 'Unbekannter Aktivierungsfehler';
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
