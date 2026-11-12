/**
 * Mosaicoder Plugin Loader
 * Lädt Plugin-Code sicher als dynamisches ES-Modul oder isolierte Funktion.
 */

import { validatePlugin } from './pluginTypes.js';

/**
 * Parst und instanziiert ein Plugin aus JavaScript-Quellcode.
 * @param {string} code 
 * @returns {Promise<object>} Plugin-Instanz
 */
export async function loadPluginFromSource(code) {
  if (!code || typeof code !== 'string') {
    throw new Error('Kein Quellcode übergeben.');
  }

  const trimmed = code.trim();
  let pluginInstance = null;
  let loadErrors = [];

  // Strategie 1: Native ES-Module via Blob-URL (bevorzugt)
  if (trimmed.includes('export default') || trimmed.includes('export const') || trimmed.includes('export function')) {
    let blobUrl = null;
    try {
      const blob = new Blob([trimmed], { type: 'application/javascript;charset=utf-8' });
      blobUrl = URL.createObjectURL(blob);
      const module = await import(/* @vite-ignore */ blobUrl);
      pluginInstance = module.default || module;
    } catch (err) {
      loadErrors.push(`ESM-Ladefehler: ${err.message}`);
    } finally {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    }
  }

  // Strategie 2: Function-Wrapper Fallback (CommonJS, Object oder Function Return)
  if (!pluginInstance) {
    try {
      const wrappedCode = `
        const module = { exports: {} };
        const exports = module.exports;
        ${trimmed}
        return module.exports && Object.keys(module.exports).length > 0
          ? (module.exports.default || module.exports)
          : (typeof plugin !== 'undefined' ? plugin : null);
      `;
      const fn = new Function(wrappedCode);
      pluginInstance = fn();
    } catch (fnErr) {
      loadErrors.push(`Evaluierungsfehler: ${fnErr.message}`);
    }
  }

  // Strategie 3: Direktes Objekt-Literal (z.B. ({ id: "...", activate() { ... } }))
  if (!pluginInstance) {
    try {
      const fn = new Function(`return (${trimmed});`);
      pluginInstance = fn();
    } catch (objErr) {
      loadErrors.push(`Objekt-Parsefehler: ${objErr.message}`);
    }
  }

  if (!pluginInstance || typeof pluginInstance !== 'object') {
    throw new Error(`Plugin konnte nicht geladen werden. Fehler: ${loadErrors.join(' | ')}`);
  }

  // Validierung gegen Schema
  const validation = validatePlugin(pluginInstance);
  if (!validation.valid) {
    throw new Error(`Ungültige Plugin-Definition: ${validation.errors.join(', ')}`);
  }

  return pluginInstance;
}

/**
 * Lädt ein Plugin von einer externen URL (z.B. GitHub Raw, Gist, CDN).
 * @param {string} url 
 * @returns {Promise<{ plugin: object, rawCode: string }>}
 */
export async function loadPluginFromUrl(url) {
  if (!url || typeof url !== 'string' || !url.startsWith('http')) {
    throw new Error('Bitte gib eine gültige HTTPS-URL an.');
  }

  const response = await fetch(url, {
    headers: { 'Accept': 'application/javascript, text/javascript, text/plain' },
    cache: 'no-cache'
  });

  if (!response.ok) {
    throw new Error(`Download fehlgeschlagen (HTTP ${response.status}: ${response.statusText})`);
  }

  const rawCode = await response.text();
  const plugin = await loadPluginFromSource(rawCode);

  return { plugin, rawCode };
}
