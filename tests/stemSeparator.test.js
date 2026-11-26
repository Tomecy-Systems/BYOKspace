import { describe, it } from 'node:test';
import assert from 'node:assert';
import {
  DEFAULT_STEM_MODELS,
  STEM_DEFINITIONS,
  isStemCapableEndpoint,
  getStemCapableEndpoints,
  getAvailableStemModelsForEndpoint,
  createStemSetFromUrls
} from '../src/utils/stemSeparatorService.js';

describe('Stem Separator Service - Endpoint Detection & Models', () => {
  it('provides curated default Stem Separation models', () => {
    assert.ok(Array.isArray(DEFAULT_STEM_MODELS));
    assert.ok(DEFAULT_STEM_MODELS.length >= 4);

    const modelIds = DEFAULT_STEM_MODELS.map(m => m.id);
    assert.ok(modelIds.includes('htdemucs'));
    assert.ok(modelIds.includes('htdemucs_6s'));
    assert.ok(modelIds.includes('htdemucs_ft'));
    assert.ok(modelIds.includes('mdx_extra'));

    DEFAULT_STEM_MODELS.forEach(m => {
      assert.ok(m.id, 'Model must have id');
      assert.ok(m.name, 'Model must have name');
      assert.ok(m.stemsCount > 0, 'Model must specify stemsCount');
      assert.ok(Array.isArray(m.stems), 'Model must specify stems list');
    });
  });

  it('defines stem metadata with colors and icons', () => {
    assert.ok(STEM_DEFINITIONS.vocals);
    assert.ok(STEM_DEFINITIONS.drums);
    assert.ok(STEM_DEFINITIONS.bass);
    assert.ok(STEM_DEFINITIONS.melody);
    assert.strictEqual(STEM_DEFINITIONS.vocals.name, 'Vocals');
    assert.strictEqual(STEM_DEFINITIONS.drums.name, 'Drums');
  });

  it('isStemCapableEndpoint accurately identifies capable endpoints', () => {
    // 1. Invalide oder leere Endpunkte
    assert.strictEqual(isStemCapableEndpoint(null), false);
    assert.strictEqual(isStemCapableEndpoint({}), false);
    assert.strictEqual(isStemCapableEndpoint({ id: 'openai', apiKey: 'sk-123' }), false);

    // 2. Endpunkt ohne Key und nicht lokal
    assert.strictEqual(isStemCapableEndpoint({ id: 'demucs', endpoint: 'https://remote.api/separate' }), false);

    // 3. Lokaler Demucs Server (auch ohne Key gültig)
    const localDemucs = {
      id: 'local-demucs',
      name: 'Lokaler Demucs Server',
      endpoint: 'http://localhost:8000/api/v1/separate'
    };
    assert.strictEqual(isStemCapableEndpoint(localDemucs), true);

    // 4. Endpunkt mit expliziter Capability 'stems'
    const customWithStems = {
      id: 'custom-ai',
      apiKey: 'key-123',
      endpoint: 'https://my-server.com/api',
      capabilities: ['chat', 'stems']
    };
    assert.strictEqual(isStemCapableEndpoint(customWithStems), true);

    // 5. Replicate Endpunkt mit Demucs
    const replicateEp = {
      id: 'replicate',
      type: 'replicate',
      apiKey: 'r8_secret',
      endpoint: 'https://api.replicate.com/v1/predictions',
      defaultModel: 'cjwbw/demucs'
    };
    assert.strictEqual(isStemCapableEndpoint(replicateEp), true);
  });

  it('getStemCapableEndpoints filters out incapable endpoints', () => {
    const list = [
      { id: 'gemini', apiKey: 'aiza', type: 'gemini', capabilities: ['chat', 'audio'] },
      { id: 'deepseek', apiKey: 'sk-ds', type: 'deepseek', capabilities: ['chat'] },
      { id: 'local-demucs', endpoint: 'http://localhost:8000/api/v1/separate' },
      { id: 'custom-demucs', apiKey: 'secret', endpoint: 'https://api.uvr.ai/separate', capabilities: ['stems'] }
    ];

    const filtered = getStemCapableEndpoints(list);
    assert.strictEqual(filtered.length, 2);
    assert.strictEqual(filtered[0].id, 'local-demucs');
    assert.strictEqual(filtered[1].id, 'custom-demucs');
  });

  it('getAvailableStemModelsForEndpoint returns models for endpoint', () => {
    const demucsEp = { id: 'demucs', endpoint: 'http://localhost:8000/api/v1/separate' };
    const models = getAvailableStemModelsForEndpoint(demucsEp);
    assert.ok(models.length >= 4);
    assert.strictEqual(models[0].id, 'htdemucs');

    const replicateEp = { id: 'replicate', type: 'replicate', endpoint: 'https://api.replicate.com/v1/predictions' };
    const repModels = getAvailableStemModelsForEndpoint(replicateEp);
    assert.ok(repModels.some(m => m.id === 'cjwbw/demucs'));
  });

  it('createStemSetFromUrls produces structured stem collection', async () => {
    const fakeUrls = {
      vocals: 'https://storage.example.com/vocals.wav',
      drums: 'https://storage.example.com/drums.wav',
      bass: 'https://storage.example.com/bass.wav',
      melody: 'https://storage.example.com/melody.wav'
    };

    const result = await createStemSetFromUrls({
      urls: fakeUrls,
      trackTitle: 'Neon Highway',
      modelId: 'htdemucs'
    });

    assert.strictEqual(result.title, 'Neon Highway');
    assert.strictEqual(result.modelId, 'htdemucs');
    assert.ok(result.stems.vocals);
    assert.ok(result.stems.drums);
    assert.ok(result.stems.bass);
    assert.ok(result.stems.melody);
  });
});
