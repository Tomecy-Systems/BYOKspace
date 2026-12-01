/**
 * dailyPriceSync.js
 * Universal daily price synchronization engine for ALL connected AI providers.
 *
 * Principles:
 * 1. 100% Deterministic & AI-Free: Pure JSON and HTML table parsing.
 * 2. Strictly Selective: Only downloads and syncs prices for providers that the user
 *    has actually connected / configured in Settings.
 * 3. No Static Fallbacks: Actual prices parsed from official pricing tables & registries.
 *    If an unknown model has no data in the pricing table, strictly returns null (rendered as '-').
 * 4. 24-Hour Local Cache: Cached in localStorage ('vibe_daily_pricing_cache') with timestamps.
 */

import { fetchRequestyApprovedModels, formatApiPrice } from './api.js';

export const DAILY_PRICING_CACHE_KEY = 'vibe_daily_pricing_cache';
export const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

/**
 * Maps application provider IDs to LiteLLM / registry provider keys.
 */
export const PROVIDER_TO_REGISTRY_MAP = {
  gemini: ['gemini', 'vertex_ai'],
  openai: ['openai'],
  anthropic: ['anthropic'],
  deepseek: ['deepseek'],
  mistral: ['mistral', 'codestral'],
  xai: ['xai'],
  groq: ['groq'],
  cohere: ['cohere', 'cohere_chat'],
  bedrock: ['bedrock', 'bedrock_converse'],
  azure: ['azure', 'azure_ai'],
  openrouter: ['openrouter'],
  together: ['together', 'together_ai'],
  fireworks: ['fireworks', 'fireworks_ai'],
  perplexity: ['perplexity'],
  sambanova: ['sambanova'],
  cerebras: ['cerebras'],
  baseten: ['baseten'],
  anyscale: ['anyscale'],
  octoai: ['octoai'],
  lepton: ['lepton'],
  replicate: ['replicate'],
  fal: ['fal', 'fal_ai'],
  elevenlabs: ['elevenlabs'],
  deepgram: ['deepgram'],
  cloudflare: ['cloudflare', 'clf_ai_gateway']
};

/**
 * Returns current cache from localStorage.
 */
export function getDailyPricingCache() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(DAILY_PRICING_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

/**
 * Saves cache to localStorage.
 */
export function saveDailyPricingCache(cache) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(DAILY_PRICING_CACHE_KEY, JSON.stringify(cache));
  } catch (err) {
    console.warn('[dailyPriceSync] Failed to persist cache:', err);
  }
}

/**
 * Checks whether the cache for a given provider is still fresh (< 24 hours).
 */
export function isProviderCacheValid(providerId, maxAgeMs = CACHE_TTL_MS) {
  const cache = getDailyPricingCache();
  const entry = cache[providerId];
  if (!entry || !entry.syncedAt || !entry.models) return false;
  return (Date.now() - entry.syncedAt) < maxAgeMs;
}

/**
 * Normalizes a model identifier for flexible matching.
 * Examples: 'models/gemini-1.5-flash' -> 'gemini-1.5-flash'
 *           'openai/gpt-4o' -> 'gpt-4o'
 */
export function normalizeModelSlug(id) {
  if (!id || typeof id !== 'string') return '';
  let clean = id.trim().toLowerCase();
  if (clean.startsWith('models/')) clean = clean.slice(7);
  if (clean.includes('/')) {
    const parts = clean.split('/');
    clean = parts[parts.length - 1];
  }
  return clean.replace(/[:._-]/g, '');
}

/**
 * Fetches and parses Kie.ai's official live pricing table from https://kie.ai/pricing.
 * Extracts credits & USD rates per request/second.
 */
export async function fetchKiePricingTable({ corsMode = 'auto' } = {}) {
  const targetUrl = 'https://kie.ai/pricing';
  let html = '';

  // 1. Try direct fetch first
  if (corsMode !== 'proxy') {
    try {
      const res = await fetch(targetUrl, { method: 'GET' });
      if (res.ok) {
        html = await res.text();
      }
    } catch {}
  }

  // 2. Proxy fallback via /api/chat if direct fetch failed (e.g. browser CORS)
  if (!html && typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
    try {
      const pRes = await fetch('/api/chat', {
        method: 'GET',
        headers: { 'x-api-endpoint': targetUrl }
      });
      if (pRes.ok) {
        html = await pRes.text();
      }
    } catch {}
  }

  const modelMap = {};
  if (!html) return modelMap;

  try {
    // Extract __NEXT_DATA__
    const nextMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
    if (!nextMatch) return modelMap;

    const data = JSON.parse(nextMatch[1]);
    const rows = data?.props?.pageProps?.pricingSeed?.rows || [];

    for (const row of rows) {
      if (!row) continue;
      const desc = row.modelDescription || '';
      const anchor = row.anchor || '';
      const creditNum = row.creditPrice ? Number(row.creditPrice) : null;
      const usdNum = row.usdPrice ? Number(row.usdPrice) : null;
      const unit = row.creditUnit || '';

      const creditsStr = creditNum !== null && !isNaN(creditNum) ? `${creditNum} Cr` : null;
      const usdStr = usdNum !== null && !isNaN(usdNum) ? `$${usdNum}` : null;
      const summary = creditsStr ? (usdStr ? `${creditsStr} (${usdStr})` : creditsStr) : (usdStr || null);

      if (!summary) continue;

      const pricingObj = {
        type: row.interfaceType || 'chat',
        input: null,
        output: usdStr,
        credits: creditsStr,
        summary: summary + (unit ? ` ${unit}` : '')
      };

      // Extract model candidate from anchor URL e.g. "?model=kie%2Fnsfw-moderation" or "?model=ltx%2F2-5-pro-image-to-video"
      if (anchor.includes('model=')) {
        try {
          const u = new URL(anchor, 'https://kie.ai');
          const mParam = decodeURIComponent(u.searchParams.get('model') || '');
          if (mParam) {
            modelMap[mParam.toLowerCase()] = pricingObj;
            const pure = mParam.includes('/') ? mParam.split('/')[1] : mParam;
            modelMap[pure.toLowerCase()] = pricingObj;
          }
        } catch {}
      }

      // Also map primary keyword tokens from modelDescription e.g. "LTX 2.5 Pro", "KIE NSFW Moderation", "FLUX.1 Schnell"
      const firstComma = desc.split(',')[0].trim();
      if (firstComma) {
        modelMap[firstComma.toLowerCase()] = pricingObj;
        modelMap[firstComma.toLowerCase().replace(/\s+/g, '-')] = pricingObj;
      }
    }
  } catch (err) {
    console.warn('[dailyPriceSync] Kie pricing parse error:', err);
  }

  return modelMap;
}

/**
 * Fetches the master machine-readable daily pricing registry (LiteLLM Open CI/CD Registry).
 * Only filters models for the specified list of requested providers.
 */
export async function fetchMasterPricingRegistry(requestedProviders = []) {
  if (!Array.isArray(requestedProviders) || requestedProviders.length === 0) {
    return {};
  }

  // Compile list of litellm_provider identifiers to accept
  const allowedRegistryProviders = new Set();
  for (const p of requestedProviders) {
    const list = PROVIDER_TO_REGISTRY_MAP[p.toLowerCase()] || [p.toLowerCase()];
    list.forEach(item => allowedRegistryProviders.add(item.toLowerCase()));
  }

  const url = 'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json';
  let rawJson = null;

  try {
    const res = await fetch(url, { method: 'GET' });
    if (res.ok) {
      rawJson = await res.json();
    }
  } catch (err) {
    console.warn('[dailyPriceSync] Master registry fetch error:', err);
  }

  if (!rawJson || typeof rawJson !== 'object') {
    return {};
  }

  const resultByProvider = {};
  for (const p of requestedProviders) {
    resultByProvider[p.toLowerCase()] = {};
  }

  for (const [modelKey, mInfo] of Object.entries(rawJson)) {
    if (!mInfo || typeof mInfo !== 'object') continue;
    const litellmProv = (mInfo.litellm_provider || '').toLowerCase();

    // Check if this model belongs to any requested provider
    for (const targetProvider of requestedProviders) {
      const matchProviders = PROVIDER_TO_REGISTRY_MAP[targetProvider.toLowerCase()] || [targetProvider.toLowerCase()];
      const isMatch = matchProviders.includes(litellmProv) || modelKey.toLowerCase().startsWith(`${targetProvider.toLowerCase()}/`);

      if (isMatch) {
        const rawInput = mInfo.input_cost_per_token;
        const rawOutput = mInfo.output_cost_per_token;

        const inputVal = formatApiPrice(rawInput, false);
        const outputVal = formatApiPrice(rawOutput, false);

        if (inputVal || outputVal) {
          const summaryParts = [];
          if (inputVal) summaryParts.push(`In: ${inputVal}`);
          if (outputVal) summaryParts.push(`Out: ${outputVal}`);

          const pricingObj = {
            type: mInfo.mode || 'chat',
            input: inputVal || null,
            output: outputVal || null,
            credits: null,
            summary: summaryParts.join(' | ')
          };

          const pMap = resultByProvider[targetProvider.toLowerCase()];
          if (pMap) {
            pMap[modelKey.toLowerCase()] = pricingObj;
            // Also index clean name without prefix (e.g. 'gemini-1.5-flash' from 'gemini/gemini-1.5-flash')
            if (modelKey.includes('/')) {
              const baseName = modelKey.split('/').slice(1).join('/');
              pMap[baseName.toLowerCase()] = pricingObj;
            }
          }
        }
      }
    }
  }

  return resultByProvider;
}

/**
 * Fetches Requesty pricing from the live Requesty router.
 */
export async function fetchRequestyPricingTable({ apiKey = '', corsMode = 'auto' } = {}) {
  const modelMap = {};
  try {
    const res = await fetchRequestyApprovedModels({ apiKey, corsMode });
    const all = [...(res.chatModels || []), ...(res.imageModels || [])];
    for (const m of all) {
      if (m.pricing) {
        modelMap[m.id.toLowerCase()] = m.pricing;
        if (m.id.includes('/')) {
          const pure = m.id.split('/').slice(1).join('/');
          modelMap[pure.toLowerCase()] = m.pricing;
        }
      }
    }
  } catch (err) {
    console.warn('[dailyPriceSync] Requesty router fetch error:', err);
  }
  return modelMap;
}

/**
 * Returns zero-cost pricing for local engines.
 */
export function getLocalEnginePricing() {
  return {
    _default: {
      type: 'chat',
      input: '$0.00',
      output: '$0.00',
      credits: null,
      summary: 'Kostenlos (Lokal)'
    }
  };
}

/**
 * Synchronizes daily prices strictly for all connected / configured providers.
 */
export async function syncAllConnectedProviders(endpoints = [], settings = {}, { force = false, corsMode = 'auto' } = {}) {
  // 1. Identify which providers are actively configured
  const connectedProviders = new Set();

  if (Array.isArray(endpoints)) {
    for (const ep of endpoints) {
      if (!ep) continue;
      const type = (ep.type || ep.id || '').toLowerCase();
      if (type) connectedProviders.add(type);
      // Check endpoint URL keywords
      const url = (ep.endpoint || '').toLowerCase();
      if (url.includes('kie.ai')) connectedProviders.add('kie');
      else if (url.includes('requesty.ai')) connectedProviders.add('requesty');
      else if (url.includes('openai.com')) connectedProviders.add('openai');
      else if (url.includes('generativelanguage.googleapis.com')) connectedProviders.add('gemini');
      else if (url.includes('anthropic.com')) connectedProviders.add('anthropic');
      else if (url.includes('deepseek.com')) connectedProviders.add('deepseek');
      else if (url.includes('groq.com')) connectedProviders.add('groq');
      else if (url.includes('mistral.ai')) connectedProviders.add('mistral');
      else if (url.includes('11434')) connectedProviders.add('ollama');
      else if (url.includes('1234')) connectedProviders.add('lmstudio');
    }
  }

  // Check settings keys
  if (settings?.keys && typeof settings.keys === 'object') {
    for (const [k, v] of Object.entries(settings.keys)) {
      if (typeof v === 'string' && v.trim().length > 0) {
        connectedProviders.add(k.toLowerCase());
      }
    }
  }

  // Check legacy settings apiKey
  if (settings?.apiKey && settings.apiKey.trim().length > 0) {
    const ep = (settings.endpoint || '').toLowerCase();
    if (ep.includes('kie.ai') || !ep) connectedProviders.add('kie');
    else if (ep.includes('requesty.ai')) connectedProviders.add('requesty');
    else if (ep.includes('generativelanguage.googleapis.com')) connectedProviders.add('gemini');
    else if (ep.includes('openai.com')) connectedProviders.add('openai');
    else if (ep.includes('anthropic.com')) connectedProviders.add('anthropic');
    else if (ep.includes('deepseek.com')) connectedProviders.add('deepseek');
  }

  const providersToSync = [...connectedProviders];
  if (providersToSync.length === 0) {
    return { syncedCount: 0, cache: getDailyPricingCache() };
  }

  // 2. Filter out providers that still have valid 24h cache (unless force = true)
  const currentCache = getDailyPricingCache();
  const needingSync = force
    ? providersToSync
    : providersToSync.filter(p => !isProviderCacheValid(p));

  if (needingSync.length === 0) {
    return { syncedCount: 0, cache: currentCache };
  }

  const updatedCache = { ...currentCache };
  const registryProviders = [];

  // 3. Dispatch fetches
  const syncPromises = [];

  for (const prov of needingSync) {
    if (prov === 'kie') {
      syncPromises.push(
        fetchKiePricingTable({ corsMode }).then(models => {
          updatedCache['kie'] = { syncedAt: Date.now(), models };
        })
      );
    } else if (prov === 'requesty') {
      const reqKey = settings?.keys?.requesty || '';
      syncPromises.push(
        fetchRequestyPricingTable({ apiKey: reqKey, corsMode }).then(models => {
          updatedCache['requesty'] = { syncedAt: Date.now(), models };
        })
      );
    } else if (prov === 'ollama' || prov === 'lmstudio' || prov === 'local' || prov === 'vllm') {
      updatedCache[prov] = { syncedAt: Date.now(), models: getLocalEnginePricing() };
    } else {
      registryProviders.push(prov);
    }
  }

  if (registryProviders.length > 0) {
    syncPromises.push(
      fetchMasterPricingRegistry(registryProviders).then(registryData => {
        for (const [pId, models] of Object.entries(registryData)) {
          updatedCache[pId] = { syncedAt: Date.now(), models };
        }
      })
    );
  }

  await Promise.allSettled(syncPromises);

  // 4. Persist updated cache
  saveDailyPricingCache(updatedCache);

  return {
    syncedCount: needingSync.length,
    cache: updatedCache
  };
}

/**
 * Retrieves the daily pricing object for a given model and provider.
 * Strictly returns null if no valid price exists (ensuring UI renders '-').
 */
export function getDailyPriceForModel(modelId, providerId = null) {
  if (!modelId || typeof modelId !== 'string') return null;

  const cache = getDailyPricingCache();
  const cleanModelId = modelId.trim().toLowerCase();
  const slug = normalizeModelSlug(cleanModelId);

  // If provider specified, check that provider first
  const targetProviders = providerId
    ? [providerId.toLowerCase(), 'custom']
    : Object.keys(cache);

  for (const pId of targetProviders) {
    const entry = cache[pId];
    if (!entry || !entry.models) continue;

    // 1. Direct exact match
    if (entry.models[cleanModelId]) {
      return entry.models[cleanModelId];
    }

    // 2. Base slug match (e.g. without 'openai/' or 'gemini/' prefix)
    if (cleanModelId.includes('/')) {
      const pure = cleanModelId.split('/').slice(1).join('/');
      if (entry.models[pure]) {
        return entry.models[pure];
      }
    }

    // 3. Local engine default ($0.00)
    if (entry.models._default && (pId === 'ollama' || pId === 'lmstudio' || pId === 'local' || pId === 'vllm')) {
      return entry.models._default;
    }

    // 4. Normalized slug search
    for (const [cachedKey, pricingObj] of Object.entries(entry.models)) {
      if (cachedKey === '_default') continue;
      if (normalizeModelSlug(cachedKey) === slug) {
        return pricingObj;
      }
    }
  }

  // Strictly no fallback: If not in daily table, return null (renders '-')
  return null;
}
