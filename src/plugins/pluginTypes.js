/**
 * Byokspace Plugin System - Types & Validation
 */

import { t as i18nT } from '../i18n/index.js';

export const PLUGIN_PERMISSIONS = {
  UI_SIDEBAR: 'ui:sidebar',
  UI_HEADER: 'ui:header',
  UI_TOAST: 'ui:toast',
  UI_MODAL: 'ui:modal',
  UI_STAGE: 'ui:stage',
  UI_SETTINGS: 'ui:settings',
  EDITOR_READ: 'editor:read',
  EDITOR_WRITE: 'editor:write',
  CHAT_COMMANDS: 'chat:commands',
  CHAT_CONTEXT: 'chat:context',
  CHAT_WEBSEARCH: 'chat:websearch',
  AI_INVOKE: 'ai:invoke',
  AI_TOOLS: 'ai:tools',
  IMAGE_READ: 'image:read',
  IMAGE_GENERATE: 'image:generate',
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
  [PLUGIN_PERMISSIONS.UI_STAGE]: 'Erstellt eigene Hauptansichten in der Bühne',
  [PLUGIN_PERMISSIONS.UI_SETTINGS]: 'Fügt eigene Konfigurationsbereiche in den Einstellungen hinzu',
  [PLUGIN_PERMISSIONS.EDITOR_READ]: 'Liest den aktuell geöffneten Code, Auswahl und Cursor-Position',
  [PLUGIN_PERMISSIONS.EDITOR_WRITE]: 'Fügt Code an der Cursor-Position ein oder verändert den Dateiinhalt',
  [PLUGIN_PERMISSIONS.CHAT_COMMANDS]: 'Registriert eigene /slash-Befehle im KI-Chat',
  [PLUGIN_PERMISSIONS.CHAT_CONTEXT]: 'Erweitert KI-Prompts um zusätzlichen Kontext',
  [PLUGIN_PERMISSIONS.CHAT_WEBSEARCH]: 'Aktiviert Live-Websuche mit Quellen im KI-Chat',
  [PLUGIN_PERMISSIONS.AI_INVOKE]: 'Führt KI-Anfragen über dein konfiguriertes API-Profil aus',
  [PLUGIN_PERMISSIONS.AI_TOOLS]: 'Registriert eigene Tool-Aufrufe für den KI-Agenten',
  [PLUGIN_PERMISSIONS.IMAGE_READ]: 'Liest Bild-Historie und aktive Studio-Einstellungen',
  [PLUGIN_PERMISSIONS.IMAGE_GENERATE]: 'Erzeugt Bilder und registriert Presets im Image Studio',
  [PLUGIN_PERMISSIONS.WORKSPACE_READ]: 'Liest Projektdateien und Verzeichnisstrukturen',
  [PLUGIN_PERMISSIONS.WORKSPACE_WRITE]: 'Erstellt oder modifiziert Dateien auf deiner Festplatte',
  [PLUGIN_PERMISSIONS.STORAGE]: 'Speichert Einstellungen im Browser (LocalStorage)',
  [PLUGIN_PERMISSIONS.EVENTS_LISTEN]: 'Reagiert auf IDE-Ereignisse (z.B. Dateispeicherung)',
  [PLUGIN_PERMISSIONS.EVENTS_EMIT]: 'Sendet benutzerdefinierte Ereignisse'
};

export const APP_VERSION = '2.5.0';

export const HIGH_RISK_PERMISSIONS = new Set([
  PLUGIN_PERMISSIONS.WORKSPACE_WRITE,
  PLUGIN_PERMISSIONS.EDITOR_WRITE,
  PLUGIN_PERMISSIONS.AI_INVOKE,
  PLUGIN_PERMISSIONS.IMAGE_GENERATE
]);

/**
 * Validiert das Manifest eines Plugins.
 * @param {object} plugin 
 * @returns {{ valid: boolean, errors: string[] }}
 */
export function validatePlugin(plugin) {
  const errors = [];

  if (!plugin || typeof plugin !== 'object') {
    return { valid: false, errors: [i18nT('plugins.runtime.validation.invalidObject')] };
  }

  if (!plugin.id || typeof plugin.id !== 'string' || !plugin.id.trim()) {
    errors.push(i18nT('plugins.runtime.validation.missingId'));
  } else if (!/^[a-zA-Z0-9_.-]+$/.test(plugin.id)) {
    errors.push(i18nT('plugins.runtime.validation.invalidIdChars'));
  }

  if (!plugin.name || typeof plugin.name !== 'string' || !plugin.name.trim()) {
    errors.push(i18nT('plugins.runtime.validation.missingName'));
  }

  if (plugin.version && typeof plugin.version !== 'string') {
    errors.push(i18nT('plugins.runtime.validation.invalidVersion'));
  }

  if (typeof plugin.activate !== 'function') {
    errors.push(i18nT('plugins.runtime.validation.missingActivate'));
  }

  if (plugin.permissions && !Array.isArray(plugin.permissions)) {
    errors.push(i18nT('plugins.runtime.validation.invalidPermissions'));
  }

  if (plugin.homepage && typeof plugin.homepage !== 'string') {
    errors.push(i18nT('plugins.runtime.validation.invalidHomepage'));
  }

  if (plugin.updateUrl && (typeof plugin.updateUrl !== 'string' || !plugin.updateUrl.startsWith('http'))) {
    errors.push(i18nT('plugins.runtime.validation.invalidUpdateUrl'));
  }

  if (plugin.minAppVersion && typeof plugin.minAppVersion !== 'string') {
    errors.push(i18nT('plugins.runtime.validation.invalidMinAppVersion'));
  }

  if (plugin.pricing && !['free', 'pro'].includes(plugin.pricing)) {
    errors.push(i18nT('plugins.runtime.validation.invalidPricing'));
  }

  if (plugin.tags && !Array.isArray(plugin.tags)) {
    errors.push(i18nT('plugins.runtime.validation.invalidTags'));
  }

  return {
    valid: errors.length === 0,
    errors
  };
}
