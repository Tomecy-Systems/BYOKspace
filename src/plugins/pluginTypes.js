/**
 * Mosaicoder Plugin System - Types & Validation
 */

export const PLUGIN_PERMISSIONS = {
  UI_SIDEBAR: 'ui:sidebar',
  UI_HEADER: 'ui:header',
  UI_TOAST: 'ui:toast',
  UI_MODAL: 'ui:modal',
  EDITOR_READ: 'editor:read',
  EDITOR_WRITE: 'editor:write',
  CHAT_COMMANDS: 'chat:commands',
  CHAT_CONTEXT: 'chat:context',
  WORKSPACE_READ: 'workspace:read',
  WORKSPACE_WRITE: 'workspace:write',
  STORAGE: 'storage',
  EVENTS_LISTEN: 'events:listen',
  EVENTS_EMIT: 'events:emit'
};

export const PERMISSION_DESCRIPTIONS = {
  [PLUGIN_PERMISSIONS.UI_SIDEBAR]: 'Erstellt eigene Tabs und Panels in der linken Seitenleiste',
  [PLUGIN_PERMISSIONS.UI_HEADER]: 'Fügt Schnellzugriff-Schaltflächen in der Kopfleiste hinzu',
  [PLUGIN_PERMISSIONS.UI_TOAST]: 'Zeigt Benachrichtigungen und Alerts an',
  [PLUGIN_PERMISSIONS.UI_MODAL]: 'Öffnet eigene Dialogfenster',
  [PLUGIN_PERMISSIONS.EDITOR_READ]: 'Liest den aktuell geöffneten Code und die Cursor-Position',
  [PLUGIN_PERMISSIONS.EDITOR_WRITE]: 'Fügt Code in den Editor ein oder verändert ihn',
  [PLUGIN_PERMISSIONS.CHAT_COMMANDS]: 'Registriert eigene /slash-Befehle im KI-Chat',
  [PLUGIN_PERMISSIONS.CHAT_CONTEXT]: 'Erweitert KI-Prompts um zusätzlichen Kontext',
  [PLUGIN_PERMISSIONS.WORKSPACE_READ]: 'Liest Projektdateien und Verzeichnisstrukturen',
  [PLUGIN_PERMISSIONS.WORKSPACE_WRITE]: 'Erstellt oder modifiziert Dateien auf deiner Festplatte',
  [PLUGIN_PERMISSIONS.STORAGE]: 'Speichert Einstellungen im Browser (LocalStorage)',
  [PLUGIN_PERMISSIONS.EVENTS_LISTEN]: 'Reagiert auf IDE-Ereignisse (z.B. Dateispeicherung)',
  [PLUGIN_PERMISSIONS.EVENTS_EMIT]: 'Sendet benutzerdefinierte Ereignisse'
};

/**
 * Validiert das Manifest eines Plugins.
 * @param {object} plugin 
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validatePlugin(plugin) {
  const errors = [];

  if (!plugin || typeof plugin !== 'object') {
    return { valid: false, errors: ['Plugin muss ein gültiges Objekt exportieren.'] };
  }

  if (!plugin.id || typeof plugin.id !== 'string' || !plugin.id.trim()) {
    errors.push('Plugin benötigt eine eindeutige "id" (z.B. "my-user.my-plugin").');
  } else if (!/^[a-zA-Z0-9_.-]+$/.test(plugin.id)) {
    errors.push('Plugin-ID darf nur Buchstaben, Zahlen, Punkte, Binde- und Unterstriche enthalten.');
  }

  if (!plugin.name || typeof plugin.name !== 'string' || !plugin.name.trim()) {
    errors.push('Plugin benötigt einen gültigen "name".');
  }

  if (plugin.version && typeof plugin.version !== 'string') {
    errors.push('"version" muss ein String sein (z.B. "1.0.0").');
  }

  if (typeof plugin.activate !== 'function') {
    errors.push('Plugin muss eine "activate(api)" Funktion implementieren.');
  }

  if (plugin.permissions && !Array.isArray(plugin.permissions)) {
    errors.push('"permissions" muss ein Array von Berechtigungen sein.');
  }

  return {
    valid: errors.length === 0,
    errors
  };
}
