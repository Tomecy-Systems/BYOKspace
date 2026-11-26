import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FULL_BACKUP_FORMAT,
  FULL_BACKUP_VERSION,
  buildFullSettingsBackup,
  summarizeStorageAreas,
  inspectSettingsBackup,
  applySettingsBackup
} from '../src/utils/settingsBackup.js';

function createMockStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    key(index) {
      return Array.from(map.keys())[index] ?? null;
    },
    getItem(k) {
      return map.has(k) ? map.get(k) : null;
    },
    setItem(k, v) {
      map.set(String(k), String(v));
    },
    removeItem(k) {
      map.delete(k);
    },
    clear() {
      map.clear();
    },
    _dump() {
      return Object.fromEntries(map.entries());
    }
  };
}

test('buildFullSettingsBackup exports all localStorage keys across all Mosaicoder areas', () => {
  const storage = createMockStorage({
    vibe_endpoints_v3: JSON.stringify([{ id: 'ep1', name: 'OpenAI' }]),
    vibe_primary_endpoint_id: 'ep1',
    vibe_video_endpoint_id: 'ep1',
    vibe_music_endpoint_id: 'ep1',
    vibe_coding_mode: 'dual',
    mosaicoder_core_plugins_state_v1: JSON.stringify({ 'com.mosaicoder.chat': 'active' }),
    mosaicoder_workflow_roles_v2: JSON.stringify({ coder: 'gpt-4o' }),
    workflow_edge_routing_mode: 'smart'
  });

  const backup = buildFullSettingsBackup(storage);
  assert.equal(backup.format, FULL_BACKUP_FORMAT);
  assert.equal(backup.version, FULL_BACKUP_VERSION);
  assert.equal(backup.totalKeys, 8);
  assert.equal(backup.endpoints.length, 1);
  assert.equal(backup.primaryEndpointId, 'ep1');
  assert.equal(backup.videoEndpointId, 'ep1');
  assert.equal(backup.musicEndpointId, 'ep1');
  assert.equal(backup.localStorage.vibe_coding_mode, 'dual');
  assert.equal(backup.localStorage.workflow_edge_routing_mode, 'smart');
});

test('buildFullSettingsBackup strips API keys when includeApiKeys is false', () => {
  const storage = createMockStorage({
    vibe_endpoints_v3: JSON.stringify([{ id: 'ep1', name: 'OpenAI', apiKey: 'sk-secret123' }]),
    vibe_key_openai: 'sk-secret123',
    vibe_coding_mode: 'dual'
  });

  const safeBackup = buildFullSettingsBackup(storage, { includeApiKeys: false });
  assert.equal(safeBackup.includesApiKeys, false);
  assert.equal(safeBackup.endpoints[0].apiKey, '');
  assert.equal(safeBackup.localStorage.vibe_key_openai, undefined);
  const parsedEndpoints = JSON.parse(safeBackup.localStorage.vibe_endpoints_v3);
  assert.equal(parsedEndpoints[0].apiKey, '');
});

test('summarizeStorageAreas counts real endpoints, plugins, workflows, and studio/app entries', () => {
  const storage = createMockStorage({
    vibe_endpoints_v3: JSON.stringify([{ id: 'ep1' }, { id: 'ep2' }, { id: 'ep3' }, { id: 'ep4' }]),
    vibe_key_openai: '',
    vibe_key_anthropic: '',
    mosaicoder_core_plugins_state_v1: JSON.stringify({ 'com.mosaicoder.chat': 'active', 'com.mosaicoder.image-studio': 'active' }),
    mosaicoder_installed_plugins_v1: JSON.stringify([{ id: 'custom.1' }]),
    mosaicoder_saved_workflows: JSON.stringify([{ id: 'wf_1', name: 'Mein Workflow' }]),
    mosaicoder_workflow_roles_v2: '{}',
    vibe_coding_mode: 'dual'
  });

  const summary = summarizeStorageAreas(storage);
  assert.equal(summary.totalKeys, 8);
  assert.equal(summary.endpoints, 4);
  assert.equal(summary.plugins, 3);
  assert.equal(summary.workflows, 1);
  assert.equal(summary.studioAndApp, 1);
});

test('inspectSettingsBackup validates v3.0 full backup and v2.0 legacy backup and rejects invalid JSON', () => {
  const full = inspectSettingsBackup(JSON.stringify({
    format: FULL_BACKUP_FORMAT,
    version: '3.0',
    exportedAt: '2026-11-25T15:00:00Z',
    endpoints: [{ id: 'a' }],
    localStorage: { vibe_coding_mode: 'parallel', workflow_edge_routing_mode: 'n8n' }
  }));
  assert.equal(full.valid, true);
  assert.equal(full.isFullBackup, true);
  assert.equal(full.totalKeys, 2);
  assert.equal(full.endpointsCount, 1);

  const legacy = inspectSettingsBackup(JSON.stringify({
    version: '2.0',
    endpoints: [{ id: 'ep1' }, { id: 'ep2' }],
    settings: { model: 'gpt-4o' }
  }));
  assert.equal(legacy.valid, true);
  assert.equal(legacy.isLegacyBackup, true);
  assert.equal(legacy.endpointsCount, 2);

  const invalid = inspectSettingsBackup('{broken');
  assert.equal(invalid.valid, false);
  assert.ok(invalid.error);

  const unknown = inspectSettingsBackup(JSON.stringify({ foo: 'bar' }));
  assert.equal(unknown.valid, false);
});

test('applySettingsBackup restores full backups with merge or clearExisting and handles legacy backups', () => {
  const target = createMockStorage({ old_key: 'keep_me', vibe_coding_mode: 'single' });
  const resultMerge = applySettingsBackup({
    localStorage: {
      vibe_coding_mode: 'dual',
      mosaicoder_workflow_roles_v2: '{"coder":"deepseek"}'
    }
  }, { storage: target, clearExisting: false });

  assert.equal(resultMerge.mode, 'full');
  assert.equal(resultMerge.appliedKeysCount, 2);
  assert.equal(target.getItem('old_key'), 'keep_me');
  assert.equal(target.getItem('vibe_coding_mode'), 'dual');
  assert.equal(target.getItem('mosaicoder_workflow_roles_v2'), '{"coder":"deepseek"}');

  const resultClear = applySettingsBackup({
    localStorage: { vibe_coding_mode: 'parallel' }
  }, { storage: target, clearExisting: true });

  assert.equal(resultClear.appliedKeysCount, 1);
  assert.equal(target.getItem('old_key'), null);
  assert.equal(target.getItem('vibe_coding_mode'), 'parallel');

  const legacyTarget = createMockStorage();
  const legacyRes = applySettingsBackup({
    endpoints: [{ id: 'ep1' }],
    primaryEndpointId: 'ep1',
    settings: { model: 'gpt-4o', keys: { openai: 'sk-test' } }
  }, { storage: legacyTarget });

  assert.equal(legacyRes.mode, 'legacy');
  assert.equal(legacyTarget.getItem('vibe_primary_endpoint_id'), 'ep1');
  assert.equal(legacyTarget.getItem('vibe_model'), 'gpt-4o');
  assert.equal(legacyTarget.getItem('vibe_key_openai'), 'sk-test');
});
