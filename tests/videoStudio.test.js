import test from 'node:test';
import assert from 'node:assert/strict';
import {
  VIDEO_STYLES,
  getModelDurationLimits,
  COMPATIBLE_VIDEO_MODELS
} from '../src/utils/videoService.js';

test('VIDEO_STYLES - supports "none" preset and existing presets', () => {
  const noneStyle = VIDEO_STYLES.find(s => s.id === 'none');
  assert.ok(noneStyle, 'VIDEO_STYLES should contain a "none" option');
  assert.equal(noneStyle.promptSuffix, '', '"none" style must have an empty promptSuffix');

  const cinematic = VIDEO_STYLES.find(s => s.id === 'cinematic');
  assert.ok(cinematic, 'Cinematic style must exist');
  assert.ok(cinematic.promptSuffix.length > 0, 'Cinematic must have promptSuffix');

  // Verify style swapping / stripping behavior
  let prompt = 'A futuristic car in the rain';
  // Apply cinematic
  prompt = `${prompt}${cinematic.promptSuffix}`;
  assert.ok(prompt.includes(cinematic.promptSuffix));

  // Swap to none
  let cleaned = prompt;
  VIDEO_STYLES.forEach(s => {
    if (s.promptSuffix) cleaned = cleaned.replace(s.promptSuffix, '');
  });
  prompt = cleaned.trim();
  assert.equal(prompt, 'A futuristic car in the rain');
});

test('getModelDurationLimits - accurately resolves model duration limits', () => {
  // Kling: [5, 10]
  const klingLimits = getModelDurationLimits('kling-1.5');
  assert.equal(klingLimits.min, 5);
  assert.equal(klingLimits.max, 10);
  assert.equal(klingLimits.step, 5);
  assert.deepEqual(klingLimits.allowed, [5, 10]);

  // Runway: [5, 10]
  const runwayLimits = getModelDurationLimits('runway-gen3');
  assert.equal(runwayLimits.min, 5);
  assert.equal(runwayLimits.max, 10);
  assert.equal(runwayLimits.step, 5);
  assert.deepEqual(runwayLimits.allowed, [5, 10]);

  // Hailuo / Minimax: fixed 6s
  const hailuoLimits = getModelDurationLimits('hailuo-video');
  assert.equal(hailuoLimits.min, 6);
  assert.equal(hailuoLimits.max, 6);
  assert.deepEqual(hailuoLimits.allowed, [6]);

  // Wan 2.1: 5s
  const wanLimits = getModelDurationLimits('wan-2.1-t2v');
  assert.equal(wanLimits.min, 5);
  assert.equal(wanLimits.max, 5);
  assert.deepEqual(wanLimits.allowed, [5]);

  // Sora Turbo: up to 20s
  const soraLimits = getModelDurationLimits('sora-turbo');
  assert.equal(soraLimits.min, 5);
  assert.equal(soraLimits.max, 20);
  assert.equal(soraLimits.step, 5);
  assert.deepEqual(soraLimits.allowed, [5, 10, 15, 20]);

  // Custom model object with explicit limits
  const customModel = {
    id: 'my-custom-video',
    minDuration: 3,
    maxDuration: 12,
    stepDuration: 3,
    allowedDurations: [3, 6, 9, 12]
  };
  const customLimits = getModelDurationLimits('my-custom-video', customModel);
  assert.equal(customLimits.min, 3);
  assert.equal(customLimits.max, 12);
  assert.deepEqual(customLimits.allowed, [3, 6, 9, 12]);

  // Unknown model fallback
  const fallbackLimits = getModelDurationLimits('unknown-gen-model');
  assert.equal(fallbackLimits.min, 5);
  assert.equal(fallbackLimits.max, 10);
});

test('COMPATIBLE_VIDEO_MODELS - all models define valid duration metadata', () => {
  for (const m of COMPATIBLE_VIDEO_MODELS) {
    assert.ok(m.minDuration > 0, `${m.id} should have positive minDuration`);
    assert.ok(m.maxDuration >= m.minDuration, `${m.id} maxDuration should be >= minDuration`);
    const limits = getModelDurationLimits(m.id, m);
    assert.ok(limits.min <= limits.max);
  }
});

test('resolveKieVideoModel - maps friendly and legacy model IDs to official Kie.ai slugs', async () => {
  const { resolveKieVideoModel } = await import('../src/utils/videoService.js');

  // Text-to-Video mappings
  assert.equal(resolveKieVideoModel('wan-2.1-t2v', false), 'wan/3-0-video-prime');
  assert.equal(resolveKieVideoModel('kling-1.5', false), 'kling-3.0/video');
  assert.equal(resolveKieVideoModel('hailuo-video', false), 'hailuo/02-text-to-video-standard');
  assert.equal(resolveKieVideoModel('runway-gen3', false), 'kling-3.0/video');
  assert.equal(resolveKieVideoModel('luma-dream-machine', false), 'kling-3.0/video');

  // Image-to-Video mappings
  assert.equal(resolveKieVideoModel('kling-1.5', true), 'kling-2.6/image-to-video');
  assert.equal(resolveKieVideoModel('wan-2.1-i2v', true), 'wan/2-6-flash-image-to-video');
  assert.equal(resolveKieVideoModel('hailuo-video', true), 'hailuo/02-image-to-video-standard');

  // Keep official Kie slugs untouched
  assert.equal(resolveKieVideoModel('kling-3.0/video', false), 'kling-3.0/video');
  assert.equal(resolveKieVideoModel('kling/v2-1-pro', true), 'kling/v2-1-pro');
  assert.equal(resolveKieVideoModel('bytedance/seedance-2-5-flash', false), 'bytedance/seedance-2-5-flash');
});

test('generateVideoRequest - validates missing API key before sending', async () => {
  const { generateVideoRequest } = await import('../src/utils/videoService.js');
  await assert.rejects(
    () => generateVideoRequest({
      prompt: 'A car driving on highway',
      model: 'kling-1.5',
      apiKey: ''
    }),
    /API.*key/i
  );
});

test('generateVideoRequest - reports provider error message when taskId is missing', async () => {
  const { generateVideoRequest } = await import('../src/utils/videoService.js');
  const originalFetch = globalThis.fetch;

  try {
    // Mock Kie.ai returning HTTP 200 with code 401 Unauthorized
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        code: 401,
        msg: 'Unauthorized – Authentication failed. Please check that your Authorization and Content-Type headers are correctly set.'
      })
    });

    await assert.rejects(
      () => generateVideoRequest({
        prompt: 'A car driving on highway',
        model: 'kling-1.5',
        apiKey: 'test_key'
      }),
      /Kie\.ai Error \(401\): Unauthorized/
    );
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('supportsTextToVideo & supportsImageToVideo accurately differentiate model modalities', async () => {
  const {
    supportsTextToVideo,
    supportsImageToVideo,
    isStrictlyImageToVideo,
    isStrictlyTextToVideo
  } = await import('../src/utils/videoService.js');

  // Strictly Image-to-video models (kling 2.1 pro, wan i2v, svd)
  assert.equal(isStrictlyImageToVideo('kling/v2-1-pro', { label: 'Affordable Kling 2.1 Pro API: Professional Image-to-Video Generation' }), true);
  assert.equal(supportsTextToVideo('kling/v2-1-pro', { label: 'Affordable Kling 2.1 Pro API: Professional Image-to-Video Generation' }), false);
  assert.equal(supportsImageToVideo('kling/v2-1-pro', { label: 'Affordable Kling 2.1 Pro API: Professional Image-to-Video Generation' }), true);

  assert.equal(supportsTextToVideo('wan-2.1-i2v'), false);
  assert.equal(supportsImageToVideo('wan-2.1-i2v'), true);

  assert.equal(supportsTextToVideo('stable-video-diffusion'), false);
  assert.equal(supportsImageToVideo('stable-video-diffusion'), true);

  // Strictly Text-to-video models (sora-turbo, wan 2.1 t2v, cogvideox)
  assert.equal(isStrictlyTextToVideo('sora-turbo'), true);
  assert.equal(supportsTextToVideo('sora-turbo'), true);
  assert.equal(supportsImageToVideo('sora-turbo'), false);

  assert.equal(isStrictlyTextToVideo('wan-2.1-t2v'), true);
  assert.equal(supportsTextToVideo('wan-2.1-t2v'), true);
  assert.equal(supportsImageToVideo('wan-2.1-t2v'), false);

  assert.equal(supportsTextToVideo('cogvideox-5b'), true);
  assert.equal(supportsImageToVideo('cogvideox-5b'), false);

  // Dual models (support both text and image conditioning)
  assert.equal(supportsTextToVideo('kling-1.5'), true);
  assert.equal(supportsImageToVideo('kling-1.5'), true);

  assert.equal(supportsTextToVideo('runway-gen3'), true);
  assert.equal(supportsImageToVideo('runway-gen3'), true);

  assert.equal(supportsTextToVideo('luma-dream-machine'), true);
  assert.equal(supportsImageToVideo('luma-dream-machine'), true);

  assert.equal(supportsTextToVideo('hailuo-video'), true);
  assert.equal(supportsImageToVideo('hailuo-video'), true);
});

test('getAvailableVideoModelsForEndpoint - strictly separates Text-to-Video and Image-to-Video models', async () => {
  const { getAvailableVideoModelsForEndpoint } = await import('../src/utils/videoService.js');

  const mockDynamicCache = {
    kie: {
      videoModels: [
        { id: 'kling/v2-1-pro', label: 'Affordable Kling 2.1 Pro (kling/v2-1-pro)', description: 'Image-to-Video Generation' },
        { id: 'wan-2.1-i2v', label: 'Wan 2.1 Image to Video' },
        { id: 'wan-2.1-t2v', label: 'Wan 2.1 Text to Video' },
        { id: 'sora-turbo', label: 'OpenAI Sora Turbo' },
        { id: 'kling-1.5', label: 'Kling 1.5 Video' },
        { id: 'runway-gen3', label: 'Runway Gen-3 Alpha' }
      ]
    }
  };

  const endpoint = { id: 'kie', type: 'kie', endpoint: 'https://api.kie.ai/api/v1/jobs/createTask' };

  // Text-to-video mode: ONLY text-capable models, strictly NO pure I2V models
  const t2vModels = getAvailableVideoModelsForEndpoint(endpoint, mockDynamicCache, 'text-to-video');
  assert.ok(!t2vModels.some(m => m.id === 'kling/v2-1-pro'), 'kling/v2-1-pro must NOT be in text-to-video models');
  assert.ok(!t2vModels.some(m => m.id === 'wan-2.1-i2v'), 'wan-2.1-i2v must NOT be in text-to-video models');
  assert.ok(t2vModels.some(m => m.id === 'kling-1.5'), 'kling-1.5 must be in text-to-video models');
  assert.ok(t2vModels.some(m => m.id === 'wan-2.1-t2v'), 'wan-2.1-t2v must be in text-to-video models');
  assert.ok(t2vModels.some(m => m.id === 'sora-turbo'), 'sora-turbo must be in text-to-video models');
  assert.equal(t2vModels[0].id, 'kling-1.5', 'Verified T2V model should be first by default');

  // Image-to-video mode: ONLY image-capable models, strictly NO pure T2V models
  const i2vModels = getAvailableVideoModelsForEndpoint(endpoint, mockDynamicCache, 'image-to-video');
  assert.ok(i2vModels.some(m => m.id === 'kling/v2-1-pro'), 'kling/v2-1-pro must be in image-to-video models');
  assert.ok(i2vModels.some(m => m.id === 'wan-2.1-i2v'), 'wan-2.1-i2v must be in image-to-video models');
  assert.ok(i2vModels.some(m => m.id === 'kling-1.5'), 'kling-1.5 must be in image-to-video models');
  assert.ok(i2vModels.some(m => m.id === 'runway-gen3'), 'runway-gen3 must be in image-to-video models');
  assert.ok(!i2vModels.some(m => m.id === 'sora-turbo'), 'sora-turbo must NOT be in image-to-video models');
  assert.ok(!i2vModels.some(m => m.id === 'wan-2.1-t2v'), 'wan-2.1-t2v must NOT be in image-to-video models');
  assert.equal(i2vModels[0].id, 'kling/v2-1-pro', 'Dedicated I2V model should be prioritized in image-to-video mode');
});

test('getAvailableVideoModelsForEndpoint - supports ANY provider even without connected API key or cache', async () => {
  const { getAvailableVideoModelsForEndpoint } = await import('../src/utils/videoService.js');

  // 1. Unconnected OpenAI endpoint
  const openaiEp = { id: 'openai', name: 'OpenAI Direct', endpoint: 'https://api.openai.com/v1/chat/completions', apiKey: '' };
  const openaiT2v = getAvailableVideoModelsForEndpoint(openaiEp, null, 'text-to-video');
  assert.ok(openaiT2v.some(m => m.id === 'sora-turbo'), 'OpenAI T2V must include sora-turbo');
  assert.ok(openaiT2v.every(m => !m.id.includes('i2v')), 'OpenAI T2V must not include i2v models');

  // 2. Unconnected Fal.ai endpoint
  const falEp = { id: 'fal', name: 'Fal.ai', endpoint: 'https://queue.fal.run', apiKey: '' };
  const falT2v = getAvailableVideoModelsForEndpoint(falEp, null, 'text-to-video');
  assert.ok(falT2v.every(m => !m.id.includes('image-to-video') && !m.id.includes('i2v') && !m.id.includes('svd')), 'Fal T2V must have 0 I2V models');
  const falI2v = getAvailableVideoModelsForEndpoint(falEp, null, 'image-to-video');
  assert.ok(falI2v.every(m => !m.id.endsWith('text-to-video') && !m.id.includes('t2v')), 'Fal I2V must have 0 pure T2V models');
  assert.ok(falI2v.some(m => m.id.includes('image-to-video') || m.id.includes('i2v') || m.id.includes('svd')), 'Fal I2V must include image-to-video models');

  // 3. Unconnected Gemini endpoint
  const geminiEp = { id: 'gemini', name: 'Google Gemini', endpoint: 'https://generativelanguage.googleapis.com', apiKey: '' };
  const geminiT2v = getAvailableVideoModelsForEndpoint(geminiEp, null, 'text-to-video');
  assert.ok(geminiT2v.some(m => m.id.includes('veo')), 'Gemini T2V must include Veo models');

  // 4. Custom endpoint with dynamic cache
  const customEp = { id: 'my-custom-provider', name: 'Custom Gateway', endpoint: 'https://my-llm.ai/v1', apiKey: '' };
  const customCache = {
    'my-custom-provider': {
      videoModels: [
        { id: 'custom-animator-i2v', label: 'Custom Animator I2V' },
        { id: 'custom-writer-t2v', label: 'Custom Writer T2V' }
      ]
    }
  };
  const customT2v = getAvailableVideoModelsForEndpoint(customEp, customCache, 'text-to-video');
  assert.ok(customT2v.some(m => m.id === 'custom-writer-t2v'));
  assert.ok(!customT2v.some(m => m.id === 'custom-animator-i2v'));

  const customI2v = getAvailableVideoModelsForEndpoint(customEp, customCache, 'image-to-video');
  assert.ok(customI2v.some(m => m.id === 'custom-animator-i2v'));
  assert.ok(!customI2v.some(m => m.id === 'custom-writer-t2v'));
});

test('generateVideoRequest - Universal Driver supports direct URL and task polling for any provider', async () => {
  const { generateVideoRequest } = await import('../src/utils/videoService.js');
  const originalFetch = globalThis.fetch;

  try {
    // 1. Direct URL response from generic provider
    globalThis.fetch = async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        video_url: 'https://example.com/generated_video.mp4'
      })
    });

    const res = await generateVideoRequest({
      prompt: 'A futuristic city at sunrise',
      model: 'sora-turbo',
      endpoint: 'https://api.openai.com/v1/videos',
      apiKey: 'sk-test-token'
    });

    assert.equal(res.videoUrl, 'https://example.com/generated_video.mp4');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

import { getVideoModelCapabilities } from '../src/utils/videoService.js';

test('getVideoModelCapabilities returns accurate model-specific flags', () => {
  const kling3 = getVideoModelCapabilities('kling-3.0/video');
  assert.equal(kling3.requiresMultiShots, true);
  assert.equal(kling3.supportsNegativePrompt, false);
  assert.equal(kling3.supportsMotion, false);
  assert.equal(kling3.supportsCfgScale, false);

  const wan = getVideoModelCapabilities('wan/2-2-a14b-text-to-video-turbo');
  assert.equal(wan.supportsNegativePrompt, true);
  assert.equal(wan.defaultResolution, '720P');

  const unknown = getVideoModelCapabilities('some-future-video-model');
  assert.equal(unknown.supportsNegativePrompt, false);
  assert.equal(unknown.supportsMotion, false);
  assert.equal(unknown.requiresMultiShots, false);
});
