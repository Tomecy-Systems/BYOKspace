/**
 * Mosaicoder Plugin Manager
 * Verwaltet den gesamten Lebenszyklus aller installierten Plugins.
 */

import { loadPluginFromSource, loadPluginFromUrl } from './pluginLoader';
import { createPluginAPI } from './pluginAPI';
import { pluginBus } from './pluginBus';
import { PluginStorage } from './pluginStorage';

const PLUGINS_STORAGE_KEY = 'mosaicoder_installed_plugins_v1';

export class PluginManager {
  constructor(bridge) {
    this.bridge = bridge;
    this.plugins = new Map(); // id -> pluginRecord
    this.cleanupMap = new Map(); // id -> Array of cleanup functions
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
          const instance = await loadPluginFromSource(item.rawCode);
          const record = {
            id: instance.id,
            name: instance.name,
            version: instance.version || '1.0.0',
            author: instance.author || 'Unbekannt',
            description: instance.description || '',
            icon: instance.icon || 'Puzzle',
            permissions: instance.permissions || [],
            instance,
            rawCode: item.rawCode,
            source: item.source || 'custom',
            enabled: item.enabled !== false,
            status: 'disabled',
            error: null
          };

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
   * @returns {Promise<object>}
   */
  async install(rawCode, source = 'custom') {
    const instance = await loadPluginFromSource(rawCode);

    // Falls bereits vorhanden: vorher sauber deinstallieren / deaktivieren
    if (this.plugins.has(instance.id)) {
      await this.deactivatePlugin(instance.id);
    }

    const record = {
      id: instance.id,
      name: instance.name,
      version: instance.version || '1.0.0',
      author: instance.author || 'Unbekannt',
      description: instance.description || '',
      icon: instance.icon || 'Puzzle',
      permissions: instance.permissions || [],
      instance,
      rawCode,
      source,
      enabled: true,
      status: 'disabled',
      error: null
    };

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
    const { plugin, rawCode } = await loadPluginFromUrl(url);
    return await this.install(rawCode, `url:${url}`);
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
      if (!record.instance) {
        record.instance = await loadPluginFromSource(record.rawCode);
      }

      const cleanups = [];
      const bridgeWithCleanup = {
        ...this.bridge,
        registerSidebarTab: (id, config) => {
          const unreg = this.bridge.registerSidebarTab?.(id, config);
          if (typeof unreg === 'function') cleanups.push(unreg);
          return unreg;
        },
        registerHeaderAction: (id, config) => {
          const unreg = this.bridge.registerHeaderAction?.(id, config);
          if (typeof unreg === 'function') cleanups.push(unreg);
          return unreg;
        },
        registerSlashCommand: (id, config) => {
          const unreg = this.bridge.registerSlashCommand?.(id, config);
          if (typeof unreg === 'function') cleanups.push(unreg);
          return unreg;
        },
        registerPromptContext: (id, fn) => {
          const unreg = this.bridge.registerPromptContext?.(id, fn);
          if (typeof unreg === 'function') cleanups.push(unreg);
          return unreg;
        }
      };

      const api = createPluginAPI(record.instance, bridgeWithCleanup);
      const result = await record.instance.activate(api);

      if (typeof result === 'function') {
        cleanups.push(result);
      }

      this.cleanupMap.set(pluginId, cleanups);
      record.status = 'active';
      record.enabled = true;
      record.error = null;
      this._persist();
      this._notify();
      return true;
    } catch (err) {
      console.error(`[PluginManager] Fehler beim Aktivieren von ${pluginId}:`, err);
      record.status = 'error';
      record.error = err.message || 'Unbekannter Aktivierungsfehler';
      this._persist();
      this._notify();
      return false;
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
