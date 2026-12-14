import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyModelId,
  generateProbeUrls,
  getDetailedPricing,
  isFreeModel,
  isGenerativeUtilityModel,
  normalizeRawApiResponse,
  testProviderConnection
} from '../src/utils/api.js';
import { getAvailableTTSModelsForEndpoint, getAvailableSTTModelsForEndpoint } from '../src/utils/voiceUtils.js';

test('classifyModelId - accurately classifies Video models', () => {
  const videoExamples = [
    'kling-1.5',
    'kling-video-pro',
    'runway-gen3-alpha',
    'luma-dream-machine',
    'sora-turbo',
    'openai/sora',
    'pika-2.0',
    'hailuo-video-01',
    'minimax-video-v1',
    'svd-xt',
    'stable-video-diffusion',
    'wan-2.1-t2v-14b',
    'wan-2.1-i2v-720p',
    'cogvideox-5b',
    'animatediff-v3'
  ];

  for (const m of videoExamples) {
    assert.equal(classifyModelId(m), 'video', `Model "${m}" should be classified as video`);
  }
});

test('classifyModelId - accurately classifies Music & SFX models', () => {
  const musicExamples = [
    'suno-v3.5',
    'suno-v4',
    'udio-130',
    'facebook/musicgen-large',
    'audiocraft-melody',
    'riffusion-v1',
    'stable-audio-open-1.0',
    'beatoven-music',
    'cyberpunk-sfx-generator'
  ];

  for (const m of musicExamples) {
    assert.equal(classifyModelId(m), 'music', `Model "${m}" should be classified as music`);
  }
});

test('classifyModelId - accurately classifies Voice / TTS / STT models', () => {
  const voiceExamples = [
    // Alle 6 Kie.ai TTS Modelle
    'elevenlabs/text-to-speech-multilingual-v2',
    'elevenlabs/text-to-speech-turbo-2-5',
    'elevenlabs/text-to-dialogue-v3',
    'google/gemini-3-1-flash-tts',
    'tts-1',
    'tts-1-hd',
    // Kie.ai STT Modelle
    'whisper-1',
    'nvidia/nemotron-3-5-transcribe',
    // Weitere TTS & STT Provider
    'whisper-large-v3',
    'elevenlabs/multilingual-v2',
    'eleven_turbo_v2',
    'cosyvoice-300m',
    'f5-tts-base',
    'sensevoice-small',
    'fish-audio-s2'
  ];

  for (const m of voiceExamples) {
    assert.equal(classifyModelId(m), 'voice', `Model "${m}" should be classified as voice`);
  }
});

test('classifyModelId - accurately classifies Image models', () => {
  const imageExamples = [
    'flux-1-schnell',
    'flux-kontext',
    'dall-e-3',
    'dall-e-2',
    'sdxl-turbo',
    'stable-diffusion-3.5-large',
    'nano-banana-pro',
    'seedream-v1',
    'ideogram-v2',
    'recraft-v3',
    '4o-image-api'
  ];

  for (const m of imageExamples) {
    assert.equal(classifyModelId(m), 'image', `Model "${m}" should be classified as image`);
  }
});

test('classifyModelId - defaults and classifies LLM & Code models as Chat', () => {
  const chatExamples = [
    'gpt-4o',
    'gpt-4o-mini',
    'claude-3-7-sonnet',
    'claude-3-5-haiku',
    'deepseek-chat',
    'deepseek-reasoner',
    'deepseek-r1',
    'meta-llama/llama-3.3-70b-instruct',
    'qwen/qwen2.5-coder-32b-instruct',
    'mistralai/codestral-2501',
    'gemini-2.0-flash',
    'o3-mini',
    'inkling-2-small:cloud'
  ];

  for (const m of chatExamples) {
    assert.equal(classifyModelId(m), 'chat', `Model "${m}" should be classified as chat`);
  }
});

test('classifyModelId - honors explicit category in metadata', () => {
  assert.equal(classifyModelId('custom-model-x', { category: 'video' }), 'video');
  assert.equal(classifyModelId('custom-model-y', { category: 'music' }), 'music');
  assert.equal(classifyModelId('custom-model-z', { type: 'tts' }), 'voice');
  assert.equal(classifyModelId('custom-model-w', { kind: 'image' }), 'image');
  assert.equal(classifyModelId('custom-model-a', { modality: 'text' }), 'chat');
});

test('voiceUtils - accurately provides all 6 Kie.ai TTS models', () => {
  const kieEndpoint = { id: 'kie', name: 'Kie.ai Universal Gateway', endpoint: 'https://api.kie.ai/openai/v1/chat/completions' };
  const models = getAvailableTTSModelsForEndpoint(kieEndpoint);
  
  assert.equal(models.length, 6, 'Kie.ai should provide exactly 6 verified TTS models');

  const modelIds = models.map(m => m.id);
  assert.ok(modelIds.includes('elevenlabs/text-to-speech-multilingual-v2'));
  assert.ok(modelIds.includes('elevenlabs/text-to-speech-turbo-2-5'));
  assert.ok(modelIds.includes('elevenlabs/text-to-dialogue-v3'));
  assert.ok(modelIds.includes('google/gemini-3-1-flash-tts'));
  assert.ok(modelIds.includes('tts-1'));
  assert.ok(modelIds.includes('tts-1-hd'));
});

test('voiceUtils - dynamicModelsCache takes precedence and filters out STT models from TTS dropdown', () => {
  const kieEndpoint = { id: 'kie', name: 'Kie.ai Gateway' };
  const dynamicCache = {
    kie: {
      voiceModels: [
        { id: 'elevenlabs/text-to-speech-multilingual-v2', label: 'ElevenLabs Multilingual v2' },
        { id: 'elevenlabs/text-to-speech-turbo-2-5', label: 'ElevenLabs Turbo 2.5' },
        { id: 'elevenlabs/text-to-dialogue-v3', label: 'Eleven V3' },
        { id: 'google/gemini-3-1-flash-tts', label: 'Gemini Flash TTS' },
        { id: 'tts-1', label: 'tts-1' },
        { id: 'tts-1-hd', label: 'tts-1-hd' },
        { id: 'whisper-1', label: 'Whisper 1 (STT only)' },
        { id: 'nvidia/nemotron-3-5-transcribe', label: 'Nemotron Transcribe (STT only)' }
      ]
    }
  };

  const ttsModels = getAvailableTTSModelsForEndpoint(kieEndpoint, dynamicCache);
  assert.equal(ttsModels.length, 6, 'STT models whisper and transcribe should be filtered out from TTS dropdown');
  assert.ok(!ttsModels.some(m => m.id.includes('whisper')));
  assert.ok(!ttsModels.some(m => m.id.includes('transcribe')));

  const sttModels = getAvailableSTTModelsForEndpoint(kieEndpoint, dynamicCache);
  assert.equal(sttModels.length, 2, 'STT dropdown should only contain whisper and transcribe models');
  assert.ok(sttModels.some(m => m.id === 'whisper-1'));
  assert.ok(sttModels.some(m => m.id === 'nvidia/nemotron-3-5-transcribe'));
});

test('generateProbeUrls - derives intelligent probe candidates from any base endpoint', () => {
  const urls = generateProbeUrls('https://openrouter.ai/api/v1/chat/completions');
  assert.ok(urls.includes('https://openrouter.ai/api/v1/models'));
  assert.ok(urls.includes('https://openrouter.ai/models'));
  assert.ok(urls.includes('https://openrouter.ai/v1/models'));
  assert.ok(urls.includes('https://openrouter.ai/api/tags'));
  assert.ok(urls.includes('https://openrouter.ai/openai/v1/models'));

  const ollamaUrls = generateProbeUrls('https://ollama.com/api/chat');
  assert.ok(ollamaUrls.includes('https://ollama.com/api/tags'), 'Should derive https://ollama.com/api/tags');
  assert.ok(ollamaUrls.includes('https://ollama.com/v1/models'), 'Should derive https://ollama.com/v1/models');
  assert.ok(!ollamaUrls.some(u => u.includes('/api/chat/')), 'Should not append directly to /api/chat');
});

test('isGenerativeUtilityModel - filters out embeddings, rerankers, moderation and non-generative models', () => {
  const rejectedNonGenerative = [
    'text-embedding-3-small',
    'text-embedding-3-large',
    'bge-large-en-v1.5',
    'sentence-transformers/all-MiniLM-L6-v2',
    'text-similarity-davinci-001',
    'bge-reranker-large',
    'cohere-rerank-v3',
    'omni-moderation-latest',
    'text-moderation-007',
    'llama-guard-3-8b',
    'bert-base-uncased',
    'sentiment-analysis-roberta',
    'reward-model-deberta-v3'
  ];

  for (const m of rejectedNonGenerative) {
    assert.equal(isGenerativeUtilityModel(m), false, `Model "${m}" should be discarded as non-generative`);
  }

  const acceptedGenerative = [
    'gpt-4o',
    'claude-3-7-sonnet',
    'deepseek-r1',
    'flux-1-schnell',
    'elevenlabs/text-to-speech-multilingual-v2',
    'whisper-1',
    'kling-1.5',
    'suno-v3.5'
  ];

  for (const m of acceptedGenerative) {
    assert.equal(isGenerativeUtilityModel(m), true, `Generative model "${m}" should be retained`);
  }
});

test('normalizeRawApiResponse - normalizes heterogeneous JSON structures into clean arrays', () => {
  // 1. Wrapped in data
  const res1 = normalizeRawApiResponse({ data: [{ id: 'model-a' }, { id: 'model-b' }] });
  assert.equal(res1.length, 2);

  // 2. Ollama format (models array)
  const res2 = normalizeRawApiResponse({ models: [{ name: 'llama3:latest' }] });
  assert.equal(res2.length, 1);
  assert.equal(res2[0].name, 'llama3:latest');

  // 3. Category dictionaries
  const res3 = normalizeRawApiResponse({
    audio: [{ id: 'tts-1' }],
    video: [{ id: 'kling-1' }]
  });
  assert.equal(res3.length, 2);
  assert.equal(res3.find(m => m.id === 'tts-1')?.category, 'audio');
  assert.equal(res3.find(m => m.id === 'kling-1')?.category, 'video');
});

test('voiceUtils - honors disabledModels on endpoint and filters them out', () => {
  const kieEndpoint = {
    id: 'kie',
    name: 'Kie.ai Gateway',
    disabledModels: ['tts-1', 'elevenlabs/text-to-speech-multilingual-v2']
  };

  const ttsModels = getAvailableTTSModelsForEndpoint(kieEndpoint);
  assert.equal(ttsModels.length, 4, 'Should exclude the 2 disabled models');
  assert.ok(!ttsModels.some(m => m.id === 'tts-1'));
  assert.ok(!ttsModels.some(m => m.id === 'elevenlabs/text-to-speech-multilingual-v2'));
  assert.ok(ttsModels.some(m => m.id === 'tts-1-hd'));
});

test('voiceUtils - validates Gemini TTS style enum and does not pass invalid style="Natural"', async () => {
  let capturedBody = null;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    if (options?.method === 'POST') {
      capturedBody = JSON.parse(options.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({ code: 200, data: { taskId: 'mock_task_123' } })
      };
    }
    // GET poll response: immediate success
    if (url.includes('recordInfo')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            successFlag: 1,
            state: 'success',
            resultUrls: ['https://example.com/audio.mp3']
          }
        })
      };
    }
    // blob download
    return {
      ok: true,
      blob: async () => new Blob(['audio'], { type: 'audio/mpeg' })
    };
  };

  try {
    const { generateKieTTS } = await import('../src/utils/voiceUtils.js');
    // Call with invalid style 'Natural'
    await generateKieTTS({
      text: 'Test',
      apiKey: 'mock_key',
      model: 'google/gemini-3-1-flash-tts',
      voice: 'alloy',
      style: 'Natural'
    });

    assert.ok(capturedBody, 'createTask payload should have been sent');
    assert.equal(capturedBody.model, 'google/gemini-3-1-flash-tts');
    const speaker = capturedBody.input.speakers[0];
    assert.equal(speaker.voice_name, 'Puck');
    assert.equal(speaker.style, undefined, 'style="Natural" must be omitted to prevent Kie.ai 400 error');

    // Call with valid style 'Deadpan'
    await generateKieTTS({
      text: 'Test',
      apiKey: 'mock_key',
      model: 'google/gemini-3-1-flash-tts',
      voice: 'Fenrir',
      style: 'Deadpan'
    });

    assert.equal(capturedBody.input.speakers[0].style, 'Deadpan', 'Valid enum style "Deadpan" should be passed');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('voiceUtils - speakWithBrowser sets pitch, rate, and voice in proper sequence', async () => {
  const { speakWithBrowser } = await import('../src/utils/voiceUtils.js');

  let spokeUtterance = null;
  const mockVoices = [
    { name: 'Microsoft Hedda Desktop - German', lang: 'de-DE', localService: true },
    { name: 'Google Deutsch', lang: 'de-DE', localService: false }
  ];

  class MockSpeechSynthesisUtterance {
    constructor(text) {
      this.text = text;
      this.voice = null;
      this.rate = 1;
      this.pitch = 1;
      this.volume = 1;
    }
  }

  const originalWindow = globalThis.window;
  const originalSpeechSynthesisUtterance = globalThis.SpeechSynthesisUtterance;

  globalThis.SpeechSynthesisUtterance = MockSpeechSynthesisUtterance;
  globalThis.window = {
    speechSynthesis: {
      paused: false,
      cancel: () => {},
      resume: () => {},
      getVoices: () => mockVoices,
      speak: (u) => {
        spokeUtterance = u;
      }
    }
  };

  try {
    const utterance = speakWithBrowser({
      text: 'Guten Tag',
      voiceName: 'Microsoft Hedda Desktop - German',
      rate: 1.2,
      pitch: 0.5
    });

    assert.ok(utterance, 'Utterance should be created');
    assert.equal(utterance.text, 'Guten Tag');
    assert.equal(utterance.voice?.name, 'Microsoft Hedda Desktop - German');
    assert.equal(utterance.pitch, 0.5, 'Pitch should be set to 0.5');
    assert.equal(utterance.rate, 1.2, 'Rate should be set to 1.2');
  } finally {
    globalThis.window = originalWindow;
    globalThis.SpeechSynthesisUtterance = originalSpeechSynthesisUtterance;
  }
});

test('testProviderConnection - uses defaultModel when model parameter is omitted', async () => {
  const originalFetch = globalThis.fetch;
  let sentBody = null;
  globalThis.fetch = async (url, options) => {
    if (options?.method === 'GET') {
      return { ok: false, status: 404 };
    }
    if (options?.body) {
      sentBody = JSON.parse(options.body);
    }
    return {
      ok: true,
      status: 200,
      clone() { return this; },
      json: async () => ({ choices: [{ message: { content: 'pong' } }] })
    };
  };

  try {
    const res = await testProviderConnection({
      endpoint: 'https://ollama.com/api/chat',
      apiKey: 'test-key',
      defaultModel: 'deepseek-v4.1-flash:cloud'
    });

    assert.equal(res.success, true);
    assert.ok(sentBody, 'Request body should have been sent');
    assert.equal(sentBody.model, 'deepseek-v4.1-flash:cloud', 'Payload should carry defaultModel instead of falling back to gpt-4o-mini');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('getDetailedPricing - parses OpenRouter per-token pricing into per 1M tokens without fallback', () => {
  const openRouterModel = {
    id: 'anthropic/claude-3.5-sonnet',
    name: 'Claude 3.5 Sonnet',
    pricing: {
      prompt: '0.000003',
      completion: '0.000015'
    }
  };

  const pricing = getDetailedPricing(openRouterModel, openRouterModel.id, 'chat');
  assert.ok(pricing, 'Pricing should be returned for OpenRouter model');
  assert.equal(pricing.input, '$3.00', 'Prompt token price should scale to $3.00 / 1M tokens');
  assert.equal(pricing.output, '$15.00', 'Completion token price should scale to $15.00 / 1M tokens');
  assert.equal(pricing.summary, 'In: $3.00 | Out: $15.00');
});

test('getDetailedPricing - handles direct dollar prices and numeric per-1M prices', () => {
  const modelWithDirectPrices = {
    id: 'custom-model',
    pricing: {
      input: '$0.50',
      output: '$2.00'
    }
  };

  const pricing = getDetailedPricing(modelWithDirectPrices, 'custom-model', 'chat');
  assert.ok(pricing);
  assert.equal(pricing.input, '$0.50');
  assert.equal(pricing.output, '$2.00');

  const modelWithNumericPrices = {
    id: 'api-model',
    input_price: 2.5,
    output_price: 10
  };
  const pricingNumeric = getDetailedPricing(modelWithNumericPrices, 'api-model', 'chat');
  assert.ok(pricingNumeric);
  assert.equal(pricingNumeric.input, '$2.50');
  assert.equal(pricingNumeric.output, '$10.00');
});

test('getDetailedPricing - strictly returns null when no pricing provided by API (no fallback)', () => {
  // Standard OpenAI response format (no pricing included)
  const openAiModel = {
    id: 'gpt-4o',
    object: 'model',
    created: 1715368132,
    owned_by: 'system'
  };

  assert.equal(getDetailedPricing(openAiModel, 'gpt-4o', 'chat'), null, 'OpenAI model without pricing must return null (no fallback)');

  // Ollama format (no pricing)
  const ollamaModel = {
    name: 'llama3:latest',
    model: 'llama3:latest',
    size: 4661224676
  };
  assert.equal(getDetailedPricing(ollamaModel, 'llama3:latest', 'chat'), null, 'Ollama model without pricing must return null');

  // Google Gemini API format (no pricing included)
  const geminiModel = {
    name: 'models/gemini-1.5-flash',
    displayName: 'Gemini 1.5 Flash',
    inputTokenLimit: 1048576,
    outputTokenLimit: 8192
  };
  assert.equal(getDetailedPricing(geminiModel, 'gemini-1.5-flash', 'chat'), null, 'Gemini model without pricing must return null');

  // Empty or invalid objects
  assert.equal(getDetailedPricing(null, 'null-model'), null);
  assert.equal(getDetailedPricing({}, 'empty-model'), null);
});

test('getDetailedPricing - accurately parses LiteLLM gateway price attributes from /model/info', () => {
  const litellmModel = {
    model_name: 'claude-3-5-sonnet',
    model_info: {
      input_cost_per_token: 0.000003,
      output_cost_per_token: 0.000015,
      litellm_provider: 'anthropic'
    }
  };

  const pricing = getDetailedPricing(litellmModel, 'claude-3-5-sonnet', 'chat');
  assert.ok(pricing, 'LiteLLM model pricing should be parsed');
  assert.equal(pricing.input, '$3.00');
  assert.equal(pricing.output, '$15.00');

  const litellmDirectModel = {
    id: 'gpt-4o',
    input_cost_per_token: 0.0000025,
    output_cost_per_token: 0.00001
  };
  const pricingDirect = getDetailedPricing(litellmDirectModel, 'gpt-4o', 'chat');
  assert.ok(pricingDirect);
  assert.equal(pricingDirect.input, '$2.50');
  assert.equal(pricingDirect.output, '$10.00');
});

test('isFreeModel - detects free models only from explicit zero pricing', () => {
  assert.equal(isFreeModel({ id: 'free-chat', pricing: { input: '$0.00', output: '$0.00', credits: null } }), true);
  assert.equal(isFreeModel({ id: 'local', pricing: { input: '$0.00', output: '$0.00', summary: 'Kostenlos (Lokal)' } }), true);
  assert.equal(isFreeModel({ id: 'zero-credits', pricing: { credits: '0 Cr' } }), true);
  assert.equal(isFreeModel({ id: 'free-word', pricing: { summary: 'Free tier' } }), true);
  assert.equal(isFreeModel({ id: 'paid', pricing: { input: '$0.15', output: '$0.60' } }), false);
  assert.equal(isFreeModel({ id: 'mixed', pricing: { input: '$0.00', output: '$0.60' } }), false);
  assert.equal(isFreeModel({ id: 'unknown', pricing: { input: '-', output: '-' } }), false);
  assert.equal(isFreeModel({ id: 'no-pricing' }), false);
  assert.equal(isFreeModel(null), false);
});
