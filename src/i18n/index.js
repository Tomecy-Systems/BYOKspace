/**
 * Mosaicoder i18n Core (Zero-Dependency, React + Node ESM compatible)
 * Primary / default language: English ('en')
 * Supported languages: 'en', 'de', 'pl', 'es'
 */

import { locales } from './locales/index.js';

export const DEFAULT_LANGUAGE = 'en';
export const LANGUAGE_STORAGE_KEY = 'mosaicoder_language';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', shortLabel: 'EN', nativeName: 'English', bcp47: 'en-US' },
  { code: 'de', shortLabel: 'DE', nativeName: 'Deutsch', bcp47: 'de-DE' },
  { code: 'pl', shortLabel: 'PL', nativeName: 'Polski', bcp47: 'pl-PL' },
  { code: 'es', shortLabel: 'ES', nativeName: 'Español', bcp47: 'es-ES' }
];

const SUPPORTED_CODES = new Set(SUPPORTED_LANGUAGES.map(l => l.code));
const listeners = new Set();

function safeReadStoredLanguage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
      if (saved && SUPPORTED_CODES.has(saved)) {
        return saved;
      }
    }
  } catch {
    // Ignore storage errors in restricted contexts / SSR / Node tests
  }
  return DEFAULT_LANGUAGE;
}

function syncDocumentLang(lang) {
  try {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = lang;
    }
  } catch {
    // Ignore in Node test environments
  }
}

let currentLanguage = safeReadStoredLanguage();
syncDocumentLang(currentLanguage);

export function isSupportedLanguage(lang) {
  return typeof lang === 'string' && SUPPORTED_CODES.has(lang);
}

export function getLanguage() {
  return currentLanguage;
}

export function getLocaleBcp47(langOverride = null) {
  const lang = isSupportedLanguage(langOverride) ? langOverride : currentLanguage;
  return SUPPORTED_LANGUAGES.find(l => l.code === lang)?.bcp47 || 'en-US';
}

export function setLanguage(lang) {
  const next = isSupportedLanguage(lang) ? lang : DEFAULT_LANGUAGE;
  currentLanguage = next;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next);
    }
  } catch {
    // Ignore storage errors
  }
  syncDocumentLang(next);
  listeners.forEach(fn => {
    try {
      fn(next);
    } catch {
      // Ignore listener errors
    }
  });
  return next;
}

export function subscribeLanguage(listener) {
  if (typeof listener !== 'function') return () => {};
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resolveNestedKey(obj, key) {
  if (!obj || typeof key !== 'string') return undefined;
  if (Object.prototype.hasOwnProperty.call(obj, key)) {
    return obj[key];
  }
  const parts = key.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length; i += 1) {
    if (cur === null || cur === undefined || typeof cur !== 'object') {
      return undefined;
    }
    cur = cur[parts[i]];
  }
  return cur;
}

export function interpolate(template, params = {}) {
  if (typeof template !== 'string') return template;
  if (!params || typeof params !== 'object') return template;
  return template.replace(/\{\{(\w+)\}\}/g, (match, token) => {
    if (Object.prototype.hasOwnProperty.call(params, token) && params[token] !== undefined && params[token] !== null) {
      return String(params[token]);
    }
    return match;
  });
}

/**
 * Translates a key into the active language (or langOverride), falling back to English ('en').
 * Supports optional {{param}} interpolation and { one, other } plural objects when params.count is provided.
 */
export function t(key, params = {}, langOverride = null) {
  const lang = isSupportedLanguage(langOverride) ? langOverride : currentLanguage;
  let value = resolveNestedKey(locales[lang], key);
  if (value === undefined && lang !== DEFAULT_LANGUAGE) {
    value = resolveNestedKey(locales[DEFAULT_LANGUAGE], key);
  }
  if (value === undefined) {
    return key;
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const count = typeof params?.count === 'number' ? params.count : 0;
    const pluralForm = count === 1 && typeof value.one === 'string'
      ? value.one
      : (typeof value.other === 'string' ? value.other : undefined);
    if (pluralForm !== undefined) {
      return interpolate(pluralForm, params);
    }
    return key;
  }
  return interpolate(String(value), params);
}

/**
 * Returns raw structured translation values (e.g. arrays or objects for FAQs / templates).
 */
export function tData(key, langOverride = null) {
  const lang = isSupportedLanguage(langOverride) ? langOverride : currentLanguage;
  let value = resolveNestedKey(locales[lang], key);
  if (value === undefined && lang !== DEFAULT_LANGUAGE) {
    value = resolveNestedKey(locales[DEFAULT_LANGUAGE], key);
  }
  return value;
}

export function formatRelativeTime(timestamp, langOverride = null) {
  if (!timestamp) return '';
  const diffSec = Math.floor((Date.now() - timestamp) / 1000);
  if (diffSec < 60) return t('common.time.justNow', {}, langOverride);
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return t('common.time.minutesAgo', { count: diffMin }, langOverride);
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return t('common.time.hoursAgo', { count: diffHours }, langOverride);
  const diffDays = Math.floor(diffHours / 24);
  return t('common.time.daysAgo', { count: diffDays }, langOverride);
}
