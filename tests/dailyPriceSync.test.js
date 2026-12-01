import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeModelSlug,
  isProviderCacheValid,
  getDailyPricingCache,
  saveDailyPricingCache,
  getDailyPriceForModel,
  getLocalEnginePricing,
  fetchMasterPricingRegistry,
  syncAllConnectedProviders,
  DAILY_PRICING_CACHE_KEY
} from '../src/utils/dailyPriceSync.js';

test('dailyPriceSync - normalizeModelSlug accurately normalizes model identifiers', () => {
  assert.equal(normalizeModelSlug('models/gemini-1.5-flash'), 'gemini15flash');
  assert.equal(normalizeModelSlug('openai/gpt-4o'), 'gpt4o');
  assert.equal(normalizeModelSlug('deepseek-chat:latest'), 'deepseekchatlatest');
  assert.equal(normalizeModelSlug(''), '');
  assert.equal(normalizeModelSlug(null), '');
});

test('dailyPriceSync - local engines return $0.00 / Free', () => {
  const local = getLocalEnginePricing();
  assert.equal(local._default.input, '$0.00');
  assert.equal(local._default.output, '$0.00');
  assert.equal(local._default.summary, 'Kostenlos (Lokal)');
});

test('dailyPriceSync - cache expiration and retrieval logic', () => {
  // Mock localStorage for node environment
  const mockStorage = {};
  globalThis.localStorage = {
    getItem: (k) => mockStorage[k] || null,
    setItem: (k, v) => { mockStorage[k] = String(v); },
    removeItem: (k) => { delete mockStorage[k]; }
  };

  const testCache = {
    gemini: {
      syncedAt: Date.now() - 1000, // 1 second ago
      models: {
        'gemini-1.5-flash': { input: '$0.075', output: '$0.30', summary: 'In: $0.075 | Out: $0.30' }
      }
    },
    openai: {
      syncedAt: Date.now() - (25 * 60 * 60 * 1000), // 25 hours ago (stale)
      models: {
        'gpt-4o': { input: '$2.50', output: '$10.00', summary: 'In: $2.50 | Out: $10.00' }
      }
    }
  };

  saveDailyPricingCache(testCache);
  assert.equal(isProviderCacheValid('gemini'), true);
  assert.equal(isProviderCacheValid('openai'), false);
  assert.equal(isProviderCacheValid('nonexistent'), false);

  const priceFlash = getDailyPriceForModel('models/gemini-1.5-flash', 'gemini');
  assert.ok(priceFlash);
  assert.equal(priceFlash.input, '$0.075');
  assert.equal(priceFlash.output, '$0.30');

  // Strictly returns null for unknown models
  const unknown = getDailyPriceForModel('totally-unknown-model-xyz', 'gemini');
  assert.equal(unknown, null);
});

test('dailyPriceSync - fetchMasterPricingRegistry filters strictly by requested providers', async () => {
  const data = await fetchMasterPricingRegistry(['deepseek', 'gemini']);
  assert.ok(data.deepseek, 'Should have deepseek entry');
  assert.ok(data.gemini, 'Should have gemini entry');
  assert.equal(data.openai, undefined, 'Should NOT have unrequested openai entry');

  // DeepSeek Chat should be present in deepseek map
  const dsKeys = Object.keys(data.deepseek);
  assert.ok(dsKeys.some(k => k.includes('deepseek-chat')), 'DeepSeek chat model should be indexed');

  const chatPrice = data.deepseek['deepseek-chat'];
  assert.ok(chatPrice, 'deepseek-chat pricing should exist');
  assert.ok(chatPrice.input.startsWith('$'), 'Input price formatted as dollar');
  assert.ok(chatPrice.output.startsWith('$'), 'Output price formatted as dollar');
});

test('dailyPriceSync - syncAllConnectedProviders strictly syncs only connected providers', async () => {
  const mockStorage = {};
  globalThis.localStorage = {
    getItem: (k) => mockStorage[k] || null,
    setItem: (k, v) => { mockStorage[k] = String(v); },
    removeItem: (k) => { delete mockStorage[k]; }
  };

  const endpoints = [
    { id: 'gemini', type: 'gemini', endpoint: 'https://generativelanguage.googleapis.com' },
    { id: 'ollama', type: 'ollama', endpoint: 'http://localhost:11434/v1/chat/completions' }
  ];
  const settings = {
    keys: {
      deepseek: 'sk-test-deepseek'
    }
  };

  const result = await syncAllConnectedProviders(endpoints, settings, { force: true });
  assert.ok(result.syncedCount >= 2, 'Should sync connected providers');

  const cache = getDailyPricingCache();
  assert.ok(cache.gemini, 'Gemini should be in cache');
  assert.ok(cache.ollama, 'Ollama should be in cache');
  assert.ok(cache.deepseek, 'DeepSeek should be in cache');
  assert.equal(cache.anthropic, undefined, 'Anthropic was not connected, so should not be in cache');
});
