import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  getLanguage,
  setLanguage,
  t,
  tData,
  getLocaleBcp47,
  formatRelativeTime
} from '../src/i18n/index.js';
import { locales } from '../src/i18n/locales/index.js';

function collectLeafKeys(obj, prefix = '', out = new Map()) {
  if (obj === null || obj === undefined) return out;
  if (typeof obj === 'string') {
    out.set(prefix, obj);
    return out;
  }
  if (Array.isArray(obj)) {
    out.set(prefix, obj);
    return out;
  }
  if (typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) {
      const nextKey = prefix ? `${prefix}.${k}` : k;
      collectLeafKeys(v, nextKey, out);
    }
  }
  return out;
}

function extractPlaceholders(str) {
  if (typeof str !== 'string') return [];
  const matches = str.match(/\{\{(\w+)\}\}/g) || [];
  return [...new Set(matches)].sort();
}

test('i18n core defaults to English and supports en, de, pl, es', () => {
  assert.equal(DEFAULT_LANGUAGE, 'en');
  assert.deepEqual(
    SUPPORTED_LANGUAGES.map(l => l.code),
    ['en', 'de', 'pl', 'es']
  );

  setLanguage('en');
  assert.equal(getLanguage(), 'en');
  assert.equal(getLocaleBcp47('en'), 'en-US');
  assert.equal(t('common.header.settings'), 'Settings');

  setLanguage('de');
  assert.equal(t('common.header.settings'), 'Einstellungen');
  assert.equal(getLocaleBcp47('de'), 'de-DE');

  setLanguage('pl');
  assert.equal(t('common.header.settings'), 'Ustawienia');
  assert.equal(getLocaleBcp47('pl'), 'pl-PL');

  setLanguage('es');
  assert.equal(t('common.header.settings'), 'Ajustes');
  assert.equal(getLocaleBcp47('es'), 'es-ES');

  // Invalid language falls back to DEFAULT_LANGUAGE ('en')
  setLanguage('fr');
  assert.equal(getLanguage(), 'en');
});

test('i18n interpolation, plurals, and relative time formatting work in all languages', () => {
  setLanguage('en');
  assert.equal(t('common.sidebar.projectsCount', { count: 3 }), 'Projects (3)');
  assert.equal(t('settings.view.profilesActive', { count: 1 }), '1 profile active');
  assert.equal(t('settings.view.profilesActive', { count: 4 }), '4 profiles active');

  const twoMinsAgo = Date.now() - 2 * 60 * 1000;
  assert.equal(formatRelativeTime(twoMinsAgo, 'en'), '2m ago');
  assert.equal(formatRelativeTime(twoMinsAgo, 'de'), 'vor 2m');
  assert.equal(formatRelativeTime(twoMinsAgo, 'pl'), '2 min temu');
  assert.equal(formatRelativeTime(twoMinsAgo, 'es'), 'hace 2m');

  // Unknown key returns key itself
  assert.equal(t('non.existent.translation.key'), 'non.existent.translation.key');
});

test('all locale catalogs (de, pl, es) have 100% key and placeholder parity with primary English (en)', () => {
  const baseKeys = collectLeafKeys(locales.en);
  assert.ok(baseKeys.size > 0, 'English base locale must not be empty');

  for (const lang of ['de', 'pl', 'es']) {
    const langKeys = collectLeafKeys(locales[lang]);

    for (const [key, enVal] of baseKeys.entries()) {
      assert.ok(langKeys.has(key), `[${lang}] Missing translation key: ${key}`);
      const targetVal = langKeys.get(key);

      if (typeof enVal === 'string') {
        assert.equal(typeof targetVal, 'string', `[${lang}] Key "${key}" should be a string`);
        assert.ok(targetVal.trim().length > 0, `[${lang}] Key "${key}" must not be empty`);

        const enPlaceholders = extractPlaceholders(enVal);
        const targetPlaceholders = extractPlaceholders(targetVal);
        assert.deepEqual(
          targetPlaceholders,
          enPlaceholders,
          `[${lang}] Placeholder mismatch for "${key}": expected ${JSON.stringify(enPlaceholders)}, got ${JSON.stringify(targetPlaceholders)}`
        );
      } else if (Array.isArray(enVal)) {
        assert.ok(Array.isArray(targetVal), `[${lang}] Key "${key}" should be an array`);
        assert.equal(
          targetVal.length,
          enVal.length,
          `[${lang}] Array length mismatch for "${key}": expected ${enVal.length}, got ${targetVal.length}`
        );
      }
    }

    for (const extraKey of langKeys.keys()) {
      assert.ok(baseKeys.has(extraKey), `[${lang}] Orphan translation key not present in en: ${extraKey}`);
    }
  }
});

test('tData returns structured arrays/objects when requested', () => {
  const langs = tData('common.languages', 'en');
  assert.equal(langs.en, 'English');
});
