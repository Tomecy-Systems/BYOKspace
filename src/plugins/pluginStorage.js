/**
 * Mosaicoder Plugin Scoped Storage
 * Stellt jedem Plugin einen isolierten Speicherbereich im LocalStorage bereit.
 */

const STORAGE_PREFIX = 'mosaicoder_plugin_data:';

export class PluginStorage {
  constructor(pluginId) {
    this.pluginId = pluginId;
    this.prefix = `${STORAGE_PREFIX}${pluginId}:`;
  }

  /**
   * Liest einen gespeicherten Wert.
   * @param {string} key 
   * @param {*} [defaultValue] 
   */
  get(key, defaultValue = null) {
    try {
      const raw = localStorage.getItem(`${this.prefix}${key}`);
      if (raw === null) return defaultValue;
      return JSON.parse(raw);
    } catch (e) {
      console.warn(`[PluginStorage:${this.pluginId}] Lesefehler für "${key}":`, e);
      return defaultValue;
    }
  }

  /**
   * Speichert einen beliebigen serialisierbaren Wert.
   * @param {string} key 
   * @param {*} value 
   */
  set(key, value) {
    try {
      localStorage.setItem(`${this.prefix}${key}`, JSON.stringify(value));
    } catch (e) {
      console.error(`[PluginStorage:${this.pluginId}] Schreibfehler für "${key}":`, e);
    }
  }

  /**
   * Entfernt einen einzelnen Schlüssel.
   * @param {string} key 
   */
  remove(key) {
    localStorage.removeItem(`${this.prefix}${key}`);
  }

  /**
   * Löscht alle Daten dieses Plugins (wird beim Deinstallieren aufgerufen).
   */
  clear() {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(this.prefix)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach(k => localStorage.removeItem(k));
  }
}
