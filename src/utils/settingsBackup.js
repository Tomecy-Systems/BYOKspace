/**
 * settingsBackup.js
 * Complete export & import of all Byokspace settings across all areas
 * (Settings, Endpoints/API-Keys, Code/Chat, Image/Voice/Video/Music Studios,
 * Workflow Hub, and Plugins) via localStorage + legacy v2.0 compatibility.
 */

import { t as i18nT } from '../i18n/index.js';

export const FULL_BACKUP_FORMAT = 'byokspace-full-settings';
export const LEGACY_BACKUP_FORMAT = 'mosaicoder-full-settings';
export const FULL_BACKUP_VERSION = '3.0';

function safeJsonParse(raw, fallback = null) {
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

/**
 * Collects all localStorage entries and key metadata into a portable backup object.
 * Supports options.includeApiKeys (default true for backward-compatibility, false to strip secrets).
 */
export function buildFullSettingsBackup(
  storage = typeof window !== 'undefined' ? window.localStorage : null,
  options = {}
) {
  if (!storage) {
    throw new Error('localStorage ist in dieser Umgebung nicht verfügbar.');
  }

  const { includeApiKeys = true } = options;

  const localStorageData = {};
  const keys = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key !== null) keys.push(key);
  }
  keys.sort();

  for (const key of keys) {
    const val = storage.getItem(key);
    if (val !== null) {
      if (!includeApiKeys && (key.startsWith('vibe_key_') || key.startsWith('vibe_api_key'))) {
        continue;
      }
      localStorageData[key] = val;
    }
  }

  let endpoints = safeJsonParse(localStorageData.vibe_endpoints_v3, []);
  if (!includeApiKeys && Array.isArray(endpoints)) {
    endpoints = endpoints.map(ep => {
      if (!ep || typeof ep !== 'object') return ep;
      const { apiKey: _k, ...rest } = ep;
      return { ...rest, apiKey: '' };
    });
    localStorageData.vibe_endpoints_v3 = JSON.stringify(endpoints);
  }

  return {
    format: FULL_BACKUP_FORMAT,
    version: FULL_BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    includesApiKeys: Boolean(includeApiKeys),
    totalKeys: Object.keys(localStorageData).length,
    endpoints: Array.isArray(endpoints) ? endpoints : [],
    primaryEndpointId: localStorageData.vibe_primary_endpoint_id || '',
    secondaryEndpointId: localStorageData.vibe_secondary_endpoint_id || '',
    imageEndpointId: localStorageData.vibe_image_endpoint_id || '',
    voiceEndpointId: localStorageData.vibe_voice_endpoint_id || '',
    videoEndpointId: localStorageData.vibe_video_endpoint_id || '',
    musicEndpointId: localStorageData.vibe_music_endpoint_id || '',
    localStorage: localStorageData
  };
}

/**
 * Summarizes the current localStorage contents by Mosaicoder area using real item counts
 * (rather than raw localStorage key counts).
 */
export function summarizeStorageAreas(storage = typeof window !== 'undefined' ? window.localStorage : null) {
  if (!storage) {
    return { totalKeys: 0, endpoints: 0, plugins: 0, workflows: 0, studioAndApp: 0 };
  }

  // 1. Endpoints & API Keys
  const parsedEndpoints = safeJsonParse(storage.getItem('vibe_endpoints_v3'), null);
  let endpoints = Array.isArray(parsedEndpoints) ? parsedEndpoints.length : 0;
  if (endpoints === 0) {
    for (let i = 0; i < storage.length; i += 1) {
      const k = storage.key(i);
      if (k && k.startsWith('vibe_key_') && (storage.getItem(k) || '').trim() !== '') {
        endpoints += 1;
      }
    }
  }

  // 2. Plugins (core states + custom installed)
  const corePlugins = safeJsonParse(storage.getItem('mosaicoder_core_plugins_state_v1'), {});
  const installedPlugins = safeJsonParse(storage.getItem('mosaicoder_installed_plugins_v1'), []);
  const coreCount = corePlugins && typeof corePlugins === 'object' ? Object.keys(corePlugins).length : 0;
  const installedCount = Array.isArray(installedPlugins) ? installedPlugins.length : 0;
  const plugins = coreCount + installedCount;

  // 3. Workflows
  const savedWorkflows = safeJsonParse(storage.getItem('mosaicoder_saved_workflows'), []);
  const workflows = Array.isArray(savedWorkflows) ? savedWorkflows.length : 0;

  // 4. Other Studio, Chat, Code & UI settings keys (non-empty)
  let studioAndApp = 0;
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (!key) continue;
    const isEndpointKey = key.includes('endpoint') || key.startsWith('vibe_key_') || key === 'vibe_configured_profiles' || key === 'vibe_providers_v2';
    const isPluginKey = key.includes('plugin') || key.startsWith('mosaicoder_core_plugins');
    const isWorkflowKey = key.includes('workflow');
    if (!isEndpointKey && !isPluginKey && !isWorkflowKey && (storage.getItem(key) || '').trim() !== '') {
      studioAndApp += 1;
    }
  }

  return {
    totalKeys: storage.length,
    endpoints,
    plugins,
    workflows,
    studioAndApp
  };
}

/**
 * Validates and inspects an imported JSON string (supports v3.0 full backup and v2.0 legacy settings).
 */
export function inspectSettingsBackup(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return { valid: false, error: i18nT('services.settingsBackup.emptyFile') };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    return { valid: false, error: i18nT('services.settingsBackup.invalidJson', { error: err.message }) };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { valid: false, error: i18nT('services.settingsBackup.invalidSettingsObject') };
  }

  const isFullBackup =
    parsed.format === FULL_BACKUP_FORMAT ||
    parsed.format === LEGACY_BACKUP_FORMAT ||
    parsed.format === 'mosaicoder-full-settings' ||
    (parsed.localStorage && typeof parsed.localStorage === 'object' && !Array.isArray(parsed.localStorage));

  const isLegacyBackup =
    !isFullBackup &&
    (Array.isArray(parsed.endpoints) || (parsed.settings && typeof parsed.settings === 'object'));

  if (!isFullBackup && !isLegacyBackup) {
    return {
      valid: false,
      error: i18nT('services.settingsBackup.unknownFormat')
    };
  }

  const totalKeys = isFullBackup
    ? Object.keys(parsed.localStorage).length
    : (Array.isArray(parsed.endpoints) ? 1 : 0) + (parsed.settings ? 1 : 0);

  const endpointsCount = Array.isArray(parsed.endpoints)
    ? parsed.endpoints.length
    : Array.isArray(safeJsonParse(parsed.localStorage?.vibe_endpoints_v3))
      ? safeJsonParse(parsed.localStorage.vibe_endpoints_v3).length
      : 0;

  return {
    valid: true,
    isFullBackup,
    isLegacyBackup,
    version: parsed.version || (isFullBackup ? FULL_BACKUP_VERSION : '2.0'),
    exportedAt: parsed.exportedAt || null,
    totalKeys,
    endpointsCount,
    data: parsed
  };
}

/**
 * Applies a validated backup object to localStorage.
 */
export function applySettingsBackup(
  parsedData,
  {
    storage = typeof window !== 'undefined' ? window.localStorage : null,
    clearExisting = false
  } = {}
) {
  if (!storage) {
    throw new Error(i18nT('services.settingsBackup.localStorageUnavailable'));
  }
  if (!parsedData || typeof parsedData !== 'object') {
    throw new Error(i18nT('services.settingsBackup.invalidBackupData'));
  }

  if (clearExisting) {
    storage.clear();
  }

  let appliedKeysCount = 0;

  if (parsedData.localStorage && typeof parsedData.localStorage === 'object' && !Array.isArray(parsedData.localStorage)) {
    for (const [key, value] of Object.entries(parsedData.localStorage)) {
      if (typeof key === 'string' && value !== undefined && value !== null) {
        storage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value));
        appliedKeysCount += 1;
      }
    }
    return { appliedKeysCount, mode: 'full' };
  }

  // Legacy v2.0 fallback (mosaicoder-settings-YYYY-MM-DD.json)
  if (Array.isArray(parsedData.endpoints)) {
    const serialized = JSON.stringify(parsedData.endpoints);
    storage.setItem('vibe_endpoints_v3', serialized);
    storage.setItem('vibe_configured_profiles', serialized);
    appliedKeysCount += 2;
  }
  if (parsedData.primaryEndpointId) {
    storage.setItem('vibe_primary_endpoint_id', String(parsedData.primaryEndpointId));
    appliedKeysCount += 1;
  }
  if (parsedData.secondaryEndpointId) {
    storage.setItem('vibe_secondary_endpoint_id', String(parsedData.secondaryEndpointId));
    appliedKeysCount += 1;
  }
  if (parsedData.imageEndpointId) {
    storage.setItem('vibe_image_endpoint_id', String(parsedData.imageEndpointId));
    appliedKeysCount += 1;
  }
  if (parsedData.voiceEndpointId) {
    storage.setItem('vibe_voice_endpoint_id', String(parsedData.voiceEndpointId));
    appliedKeysCount += 1;
  }
  if (parsedData.videoEndpointId) {
    storage.setItem('vibe_video_endpoint_id', String(parsedData.videoEndpointId));
    appliedKeysCount += 1;
  }
  if (parsedData.musicEndpointId) {
    storage.setItem('vibe_music_endpoint_id', String(parsedData.musicEndpointId));
    appliedKeysCount += 1;
  }
  if (parsedData.settings && typeof parsedData.settings === 'object') {
    const s = parsedData.settings;
    if (s.endpoint) { storage.setItem('vibe_endpoint', String(s.endpoint)); appliedKeysCount += 1; }
    if (s.imgEndpoint) { storage.setItem('vibe_img_endpoint', String(s.imgEndpoint)); appliedKeysCount += 1; }
    if (s.model) { storage.setItem('vibe_model', String(s.model)); appliedKeysCount += 1; }
    if (s.defaultImgModel) { storage.setItem('vibe_default_img_model', String(s.defaultImgModel)); appliedKeysCount += 1; }
    if (s.corsMode) { storage.setItem('vibe_cors_mode', String(s.corsMode)); appliedKeysCount += 1; }
    if (s.sysPrompt) { storage.setItem('vibe_sys_prompt', String(s.sysPrompt)); appliedKeysCount += 1; }
    if (s.partnerMasterPrompts) {
      storage.setItem('vibe_partner_master_prompts', typeof s.partnerMasterPrompts === 'string' ? s.partnerMasterPrompts : JSON.stringify(s.partnerMasterPrompts));
      appliedKeysCount += 1;
    }
    if (s.coderRolePrompts) {
      storage.setItem('vibe_coder_role_prompts', typeof s.coderRolePrompts === 'string' ? s.coderRolePrompts : JSON.stringify(s.coderRolePrompts));
      appliedKeysCount += 1;
    }
    if (s.keys && typeof s.keys === 'object') {
      for (const [k, v] of Object.entries(s.keys)) {
        if (v !== undefined && v !== null) {
          storage.setItem(`vibe_key_${k}`, String(v));
          appliedKeysCount += 1;
        }
      }
    }
  }

  return { appliedKeysCount, mode: 'legacy' };
}
