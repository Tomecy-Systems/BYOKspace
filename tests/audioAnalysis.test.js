import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getAudioAnalysisCapableEndpoints,
  getAudioModelsForEndpoint,
  isAudioCapableModelId,
  optimizeAudioForAnalysis,
  extractJsonFromText,
  buildAudioAnalysisPrompt,
  saveScannedSongToDB,
  getStoredScannedSongs,
  deleteScannedSongFromDB,
  clearAllScannedSongsFromDB
} from '../src/utils/audioAnalysisService.js';

test('audioAnalysisService - Intelligent Endpoint Filtering & Model Detection', async (t) => {

  await t.test('isAudioCapableModelId accurately identifies audio-capable LLMs', () => {
    assert.equal(isAudioCapableModelId('gemini-1.5-flash'), true);
    assert.equal(isAudioCapableModelId('gemini-2.0-flash'), true);
    assert.equal(isAudioCapableModelId('gemini-1.5-pro'), true);
    assert.equal(isAudioCapableModelId('gpt-4o-audio-preview'), true);
    assert.equal(isAudioCapableModelId('qwen-audio-chat'), true);
    assert.equal(isAudioCapableModelId('whisper-large-v3'), true);

    // Negative tests for text-only models
    assert.equal(isAudioCapableModelId('deepseek-chat'), false);
    assert.equal(isAudioCapableModelId('llama-3.3-70b-versatile'), false);
    assert.equal(isAudioCapableModelId('claude-3-5-sonnet'), false);
    assert.equal(isAudioCapableModelId('gpt-4o-mini'), false);
    assert.equal(isAudioCapableModelId(null), false);
  });

  await t.test('getAudioAnalysisCapableEndpoints filters out endpoints without API key', () => {
    const endpoints = [
      {
        id: 'gemini-test',
        name: 'Google Gemini',
        type: 'gemini',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
        apiKey: '' // Kein Key
      },
      {
        id: 'openai-test',
        name: 'OpenAI Direct',
        type: 'openai',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        apiKey: '   ' // Leere Leerzeichen
      }
    ];

    const result = getAudioAnalysisCapableEndpoints(endpoints);
    assert.equal(result.length, 0, 'Endpoints ohne gültigen API-Key müssen herausgefiltert werden');
  });

  await t.test('getAudioAnalysisCapableEndpoints accurately identifies endpoints with real audio capability', () => {
    const endpoints = [
      {
        id: 'gemini-1',
        name: 'Google Gemini Pro',
        type: 'gemini',
        endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
        apiKey: 'AIzaSyFakeKey123'
      },
      {
        id: 'openai-1',
        name: 'OpenAI Direct',
        type: 'openai',
        endpoint: 'https://api.openai.com/v1/chat/completions',
        apiKey: 'sk-proj-FakeOpenAIKey'
      },
      {
        id: 'kie-1',
        name: 'Kie.ai',
        type: 'kie',
        endpoint: 'https://api.kie.ai/openai/v1/chat/completions',
        apiKey: 'fake-key'
      },
      {
        id: 'no-key-gemini',
        name: 'Unconfigured Gemini',
        type: 'gemini',
        endpoint: 'https://generativelanguage.googleapis.com',
        apiKey: ''
      }
    ];

    const result = getAudioAnalysisCapableEndpoints(endpoints);
    
    // Sollte gemini-1 und openai-1 enthalten, aber kie-1 (keine Audio-Modelle) und no-key-gemini ausschließen
    assert.equal(result.length, 2);
    const ids = result.map(e => e.id);
    assert.ok(ids.includes('gemini-1'), 'Google Gemini muss erkannt werden');
    assert.ok(ids.includes('openai-1'), 'OpenAI muss erkannt werden');
    assert.equal(ids.includes('kie-1'), false, 'Kie.ai darf nicht angezeigt werden, da keine Audio-Modelle vorhanden sind');
    assert.equal(ids.includes('no-key-gemini'), false, 'Endpunkte ohne Key müssen ausgeschlossen werden');
  });

  await t.test('getAudioModelsForEndpoint returns Gemini models for Gemini endpoints', () => {
    const ep = {
      id: 'gemini-prod',
      type: 'gemini',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models'
    };

    const models = getAudioModelsForEndpoint(ep);
    assert.ok(Array.isArray(models));
    assert.ok(models.length >= 2);
    assert.ok(models.some(m => m.id === 'gemini-3.8-flash'));
    assert.ok(models.some(m => m.id === 'gemini-3.6-flash'));
  });

  await t.test('getAudioModelsForEndpoint prioritizes endpoint.defaultModel at the very top', () => {
    const ep = {
      id: 'gemini-custom',
      type: 'gemini',
      endpoint: 'https://generativelanguage.googleapis.com',
      defaultModel: 'gemini-3.8-flash'
    };

    const models = getAudioModelsForEndpoint(ep);
    assert.equal(models[0].id, 'gemini-3.8-flash');
    assert.ok(models[0].label.includes('Standard in Einstellungen'));
  });

  await t.test('getAudioModelsForEndpoint returns OpenAI audio models for OpenAI endpoints', () => {
    const ep = {
      id: 'openai-prod',
      type: 'openai',
      endpoint: 'https://api.openai.com/v1/chat/completions'
    };

    const models = getAudioModelsForEndpoint(ep);
    assert.ok(Array.isArray(models));
    assert.ok(models.some(m => m.id === 'gpt-4o-audio-preview'));
  });

  await t.test('optimizeAudioForAnalysis handles server-side / fallback gracefully', async () => {
    const mockFile = { name: 'test-song.mp3', size: 5 * 1024 * 1024 };
    const res = await optimizeAudioForAnalysis(mockFile, 60);
    assert.ok(res);
    assert.equal(res.file.name, 'test-song.mp3');
  });

  await t.test('buildAudioAnalysisPrompt generates comprehensive production prompt instructions', () => {
    const prompt = buildAudioAnalysisPrompt();
    assert.ok(prompt.includes('sunoPrompt'));
    assert.ok(prompt.includes('detailedStylePrompt'));
    assert.ok(prompt.includes('keySignature'));
    assert.ok(prompt.includes('energyLevel'));
    assert.ok(prompt.includes('lyricsStructureSuggestions'));
    assert.ok(prompt.includes('350-500'));
  });

  await t.test('extractJsonFromText robustly parses direct, fenced, and surrounded JSON', () => {
    // 1. Direct JSON
    const direct = '{"genre": "Synthwave", "bpm": "120 BPM"}';
    assert.deepEqual(extractJsonFromText(direct), { genre: 'Synthwave', bpm: '120 BPM' });

    // 2. Fenced Markdown JSON
    const fenced = 'Hier ist die Analyse:\n```json\n{"genre": "Electro", "bpm": "128 BPM"}\n```\nViel Erfolg!';
    assert.deepEqual(extractJsonFromText(fenced), { genre: 'Electro', bpm: '128 BPM' });

    // 3. Conversational surrounding text without fences
    const conversational = 'Sehr gerne! Hier ist das Ergebnis: {"genre": "Lo-Fi", "bpm": "85 BPM"} - Perfekt für Suno.';
    assert.deepEqual(extractJsonFromText(conversational), { genre: 'Lo-Fi', bpm: '85 BPM' });

    // 4. JSON with unescaped newlines in string and trailing comma
    const rawWithNewlines = '{\n  "genre": "Synthwave",\n  "detailedStylePrompt": "[Genre]: Synthwave\n[BPM]: 120",\n}';
    const parsedRepaired = extractJsonFromText(rawWithNewlines);
    assert.ok(parsedRepaired);
    assert.equal(parsedRepaired.genre, 'Synthwave');

    // 5. Fallback from scratchpad / bullet-point text (reported user scenario)
    const userScratchpad = `to-do: Output purely valid JSON, matching exact requested structure, detail, and character constraints.

1. Analyze Audio:
- Genre: Afro House / Melodic Techno / Deep Synthwave / Electro Pop
- BPM: 122 BPM
- Instruments: Analog synth pads, sub bass, punchy kick, syncopated percussion
- Key: D Minor
- Energy: Hoch / Treibend
- Prompt: Afro House meets Melodic Techno, 122 BPM, driving kick drum, analog synth arpeggios, atmospheric female vocals, deep bass groove`;

    const extracted = extractJsonFromText(userScratchpad);
    assert.ok(extracted);
    assert.equal(extracted.genre, 'Afro House / Melodic Techno / Deep Synthwave / Electro Pop');
    assert.equal(extracted.bpm, '122 BPM');
    assert.equal(extracted.keySignature, 'D Minor');
    assert.ok(Array.isArray(extracted.instruments));
    assert.ok(extracted.sunoPrompt.includes('Afro House meets Melodic Techno'));

    // 6. Invalid text
    assert.equal(extractJsonFromText('Kein Audio vorhanden'), null);
    assert.equal(extractJsonFromText(''), null);
    assert.equal(extractJsonFromText(null), null);
  });

  await t.test('getAudioAnalysisCapableEndpoints dynamically filters out providers without audio models (like Kie.ai) and includes router with audio models', () => {
    const endpoints = [
      {
        id: 'kie_1',
        name: 'Kie.ai',
        type: 'kie',
        endpoint: 'https://api.kie.ai/openai/v1/chat/completions',
        apiKey: 'fake-key'
      },
      {
        id: 'openrouter_1',
        name: 'OpenRouter',
        type: 'openrouter',
        endpoint: 'https://openrouter.ai/api/v1/chat/completions',
        apiKey: 'sk-or-fake-key'
      }
    ];

    const providerModelsCache = {
      openrouter_1: {
        chatModels: [
          { id: 'anthropic/claude-3.5-sonnet', name: 'Claude 3.5 Sonnet' },
          { id: 'qwen/qwen-2-audio-7b-instruct', name: 'Qwen 2 Audio' }
        ]
      },
      kie_1: {
        chatModels: [
          { id: 'gpt-6.2-sol', name: 'GPT-6.2 Sol' },
          { id: 'gpt-6.1-terra', name: 'GPT-6.1 Terra' }
        ]
      }
    };

    // Kie.ai hat keine Audio-Modelle -> getAudioModelsForEndpoint liefert []
    const kieModels = getAudioModelsForEndpoint(endpoints[0], providerModelsCache);
    assert.equal(kieModels.length, 0, 'Kie.ai hat keine echten Audio-Modelle und darf keine Modelle im Dropdown anzeigen');

    // OpenRouter hat qwen/qwen-2-audio-7b-instruct im Cache -> getAudioModelsForEndpoint liefert genau dieses
    const routerModels = getAudioModelsForEndpoint(endpoints[1], providerModelsCache);
    assert.equal(routerModels.length, 1);
    assert.equal(routerModels[0].id, 'qwen/qwen-2-audio-7b-instruct');

    // In der Endpunkt-Auswahl wird Kie.ai ausgeschlossen und nur OpenRouter angezeigt
    const capable = getAudioAnalysisCapableEndpoints(endpoints, providerModelsCache);
    assert.equal(capable.length, 1);
    assert.equal(capable[0].id, 'openrouter_1');
  });

  await t.test('scanned songs storage handles headless/node environments gracefully and persists with localStorage fallback', async () => {
    // 1. Without window/localStorage (pure headless)
    const emptyList = await getStoredScannedSongs();
    assert.deepEqual(emptyList, []);

    // 2. Setup mock localStorage environment
    const storageStore = new Map();
    const mockLocalStorage = {
      getItem: (key) => storageStore.get(key) || null,
      setItem: (key, val) => storageStore.set(key, String(val)),
      removeItem: (key) => storageStore.delete(key),
      clear: () => storageStore.clear()
    };

    globalThis.window = { localStorage: mockLocalStorage };

    try {
      // Initially empty
      const initial = await getStoredScannedSongs();
      assert.deepEqual(initial, []);

      // Save a scanned song
      const sampleScan = {
        id: 'scan-1',
        title: 'Cyberpunk Odyssey',
        fileName: 'track_01.mp3',
        formattedSunoPrompt: 'synthwave, cyberpunk, 120 bpm, analog synth',
        genre: 'Synthwave',
        subgenre: 'Cyberpunk',
        bpm: 120,
        musicalKey: 'D Minor',
        createdAt: 1000
      };

      const saved = await saveScannedSongToDB(sampleScan);
      assert.equal(saved.id, 'scan-1');
      assert.equal(saved.title, 'Cyberpunk Odyssey');

      // Verify fetch returns the saved item
      const listAfterOne = await getStoredScannedSongs();
      assert.equal(listAfterOne.length, 1);
      assert.equal(listAfterOne[0].title, 'Cyberpunk Odyssey');

      // Save second scan
      const sampleScan2 = {
        id: 'scan-2',
        title: 'Deep House Sunset',
        fileName: 'track_02.wav',
        formattedSunoPrompt: 'deep house, 124 bpm, warm bass, melodic',
        genre: 'Deep House',
        bpm: 124,
        createdAt: 2000
      };
      await saveScannedSongToDB(sampleScan2);

      // Verify descending order (newest first)
      const listAfterTwo = await getStoredScannedSongs();
      assert.equal(listAfterTwo.length, 2);
      assert.equal(listAfterTwo[0].id, 'scan-2'); // higher createdAt
      assert.equal(listAfterTwo[1].id, 'scan-1');

      // Delete scan-1
      await deleteScannedSongFromDB('scan-1');
      const listAfterDelete = await getStoredScannedSongs();
      assert.equal(listAfterDelete.length, 1);
      assert.equal(listAfterDelete[0].id, 'scan-2');

      // Clear all
      await clearAllScannedSongsFromDB();
      const listAfterClear = await getStoredScannedSongs();
      assert.equal(listAfterClear.length, 0);
    } finally {
      delete globalThis.window;
    }
  });
});
