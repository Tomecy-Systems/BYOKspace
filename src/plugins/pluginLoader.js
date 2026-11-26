/**
 * Byokspace Plugin Loader
 * Lädt Plugin-Code sicher als dynamisches ES-Modul oder isolierte Funktion.
 */

import { validatePlugin } from './pluginTypes.js';
import { t as i18nT } from '../i18n/index.js';

/**
 * Parst und instanziiert ein Plugin aus JavaScript-Quellcode.
 * @param {string} code 
 * @returns {Promise<object>} Plugin-Instanz
 */
export async function loadPluginFromSource(code) {
  if (!code || typeof code !== 'string') {
    throw new Error(i18nT('plugins.runtime.loader.noSource'));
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
      loadErrors.push(i18nT('plugins.runtime.loader.esmError', { error: err.message }));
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
      loadErrors.push(i18nT('plugins.runtime.loader.evalError', { error: fnErr.message }));
    }
  }

  // Strategie 3: Direktes Objekt-Literal (z.B. ({ id: "...", activate() { ... } }))
  if (!pluginInstance) {
    try {
      const fn = new Function(`return (${trimmed});`);
      pluginInstance = fn();
    } catch (objErr) {
      loadErrors.push(i18nT('plugins.runtime.loader.objectParseError', { error: objErr.message }));
    }
  }

  if (!pluginInstance || typeof pluginInstance !== 'object') {
    throw new Error(i18nT('plugins.runtime.loader.loadFailed', { errors: loadErrors.join(' | ') }));
  }

  // Validierung gegen Schema
  const validation = validatePlugin(pluginInstance);
  if (!validation.valid) {
    throw new Error(i18nT('plugins.runtime.loader.invalidDefinition', { errors: validation.errors.join(', ') }));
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
    throw new Error(i18nT('plugins.runtime.loader.invalidHttpsUrl'));
  }

  const response = await fetch(url, {
    headers: { 'Accept': 'application/javascript, text/javascript, text/plain' },
    cache: 'no-cache'
  });

  if (!response.ok) {
    throw new Error(i18nT('plugins.runtime.loader.downloadFailed', { status: response.status, statusText: response.statusText }));
  }

  const rawCode = await response.text();
  const plugin = await loadPluginFromSource(rawCode);

  return { plugin, rawCode };
}
