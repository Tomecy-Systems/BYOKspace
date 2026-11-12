/**
 * Mosaicoder Plugin Event Bus
 * Erlaubt entkoppelte Kommunikation zwischen Core und Plugins mit automatischem Cleanup.
 */

export class PluginEventBus {
  constructor() {
    this.listeners = new Map(); // event -> Set of { handler, pluginId }
  }

  /**
   * Abonniert ein Ereignis.
   * @param {string} event 
   * @param {function} handler 
   * @param {string} [pluginId]
   * @returns {function} unregister function
   */
  on(event, handler, pluginId = null) {
    if (typeof handler !== 'function') return () => {};

    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }

    const entry = { handler, pluginId };
    this.listeners.get(event).add(entry);

    return () => {
      this.off(event, handler);
    };
  }

  /**
   * Entfernt einen Handler.
   */
  off(event, handler) {
    const set = this.listeners.get(event);
    if (!set) return;

    for (const entry of set) {
      if (entry.handler === handler) {
        set.delete(entry);
        break;
      }
    }

    if (set.size === 0) {
      this.listeners.delete(event);
    }
  }

  /**
   * Löst ein Ereignis mit Daten aus.
   */
  emit(event, data) {
    const set = this.listeners.get(event);
    if (!set) return;

    // Kopie iterieren für den Fall, dass Handler während emit entfernt werden
    for (const entry of Array.from(set)) {
      try {
        entry.handler(data);
      } catch (err) {
        console.error(`[PluginEventBus] Fehler im Event-Handler für "${event}":`, err);
      }
    }
  }

  /**
   * Entfernt alle registrierten Handler eines bestimmten Plugins (Lifecycle Cleanup).
   * @param {string} pluginId 
   */
  clearForPlugin(pluginId) {
    if (!pluginId) return;

    for (const [event, set] of this.listeners.entries()) {
      for (const entry of Array.from(set)) {
        if (entry.pluginId === pluginId) {
          set.delete(entry);
        }
      }
      if (set.size === 0) {
        this.listeners.delete(event);
      }
    }
  }

  /**
   * Löscht alle Listener.
   */
  clearAll() {
    this.listeners.clear();
  }
}

export const pluginBus = new PluginEventBus();
