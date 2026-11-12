import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyModelId } from '../src/utils/api.js';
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
    'o3-mini'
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
