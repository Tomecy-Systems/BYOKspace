import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isZeroRetentionModel, fetchRequestyApprovedModels } from '../src/utils/api.js';

describe('Zero Data Retention (ZDR) - Model Classification & Filtering', () => {
  it('identifies explicit zeroRetention flag on model object', () => {
    assert.equal(isZeroRetentionModel({ id: 'custom-model', zeroRetention: true }), true);
    assert.equal(isZeroRetentionModel({ id: 'custom-model', zeroRetention: false }), false);
  });

  it('identifies ZDR from Requesty / Gateway metadata attributes', () => {
    // data_retention: false -> Provider retains nothing
    assert.equal(isZeroRetentionModel({ id: 'vertex/claude-3-5-sonnet', data_retention: false }), true);
    assert.equal(isZeroRetentionModel({ id: 'vertex/claude-3-5-sonnet', dataRetention: false }), true);

    // data_retention_days: 0 -> 0 days retention
    assert.equal(isZeroRetentionModel({ id: 'bedrock/llama-3.3', data_retention_days: 0 }), true);
    assert.equal(isZeroRetentionModel({ id: 'bedrock/llama-3.3', dataRetentionDays: 0 }), true);

    // Standard retention (e.g. 30 days abuse monitoring)
    assert.equal(isZeroRetentionModel({ id: 'openai/gpt-4o', data_retention: true, data_retention_days: 30 }), false);
  });

  it('identifies local inference engines (Ollama, LM Studio, localhost) as Zero Retention', () => {
    // Endpoints
    assert.equal(isZeroRetentionModel({ id: 'llama3.3' }, { endpoint: 'http://localhost:11434/v1' }), true);
    assert.equal(isZeroRetentionModel({ id: 'qwen' }, { endpoint: 'http://127.0.0.1:1234/v1' }), true);
    assert.equal(isZeroRetentionModel({ id: 'mistral' }, { id: 'ollama' }), true);

    // Model labels
    assert.equal(isZeroRetentionModel({ id: 'llama3.3', label: 'Llama 3.3 (Ollama)' }), true);
    assert.equal(isZeroRetentionModel({ id: 'qwen2.5', label: 'Qwen 2.5 (LM Studio)' }), true);
  });

  it('fetchRequestyApprovedModels correctly parses ZDR flags into model objects', async () => {
    // Mock global fetch
    const originalFetch = global.fetch;
    global.fetch = async (url) => {
      if (url.includes('/models/chat')) {
        return {
          ok: true,
          json: async () => ({
            data: [
              {
                id: 'vertex/claude-sonnet-4-5',
                data_retention: false,
                data_retention_days: 0,
                data_used_for_training: false,
                description: 'Vertex ZDR route'
              },
              {
                id: 'openai/gpt-4o',
                data_retention: true,
                data_retention_days: 30,
                data_used_for_training: false,
                description: 'OpenAI standard route'
              }
            ]
          })
        };
      }
      if (url.includes('/models/image')) {
        return {
          ok: true,
          json: async () => ({
            data: [
              {
                id: 'azure/openai/gpt-image-1',
                data_retention: false,
                data_retention_days: 0,
                description: 'Azure ZDR image proxy'
              }
            ]
          })
        };
      }
      return { ok: false, status: 404, text: async () => 'Not found' };
    };

    try {
      const result = await fetchRequestyApprovedModels({ apiKey: 'test-key', corsMode: 'direct' });
      assert.equal(result.chatModels.length, 2);

      const zdrChat = result.chatModels.find(m => m.id === 'vertex/claude-sonnet-4-5');
      assert.ok(zdrChat);
      assert.equal(zdrChat.zeroRetention, true);
      assert.equal(zdrChat.dataRetentionDays, 0);
      assert.equal(zdrChat.dataUsedForTraining, false);

      const standardChat = result.chatModels.find(m => m.id === 'openai/gpt-4o');
      assert.ok(standardChat);
      assert.equal(standardChat.zeroRetention, false);
      assert.equal(standardChat.dataRetentionDays, 30);

      const zdrImage = result.imageModels.find(m => m.id === 'azure/openai/gpt-image-1');
      assert.ok(zdrImage);
      assert.equal(zdrImage.zeroRetention, true);
      assert.equal(zdrImage.dataRetentionDays, 0);

      // Verify filtering logic simulation
      const filteredChat = result.chatModels.filter(m => m.zeroRetention);
      assert.equal(filteredChat.length, 1);
      assert.equal(filteredChat[0].id, 'vertex/claude-sonnet-4-5');
    } finally {
      global.fetch = originalFetch;
    }
  });
});
