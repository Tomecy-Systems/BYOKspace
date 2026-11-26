/**
 * musicService.js - Multi-Modal Music & Sound FX Service für Byokspace
 * Bietet Text-to-Song (Suno/MusicGen), Sound FX Synthese, Web Audio Fallback & IndexedDB
 */

import { t as i18nT } from '../i18n/index.js';

const MUSIC_DB_NAME = 'Byokspace_MusicDB_v1';
const LEGACY_MUSIC_DB_NAME = 'Mosaicoder_MusicDB_v1';
const MUSIC_DB_VERSION = 1;
const STORE_MUSIC = 'generated_tracks';

export const COMPATIBLE_MUSIC_MODELS = [
  { id: 'suno-v3.5', get name() { return i18nT('services.music.models.suno35Name'); }, provider: 'kie', get desc() { return i18nT('services.music.models.suno35Desc'); } },
  { id: 'suno-v4', get name() { return i18nT('services.music.models.suno4Name'); }, provider: 'kie', get desc() { return i18nT('services.music.models.suno4Desc'); } },
  { id: 'musicgen-large', get name() { return i18nT('services.music.models.musicgenName'); }, provider: 'kie', get desc() { return i18nT('services.music.models.musicgenDesc'); } },
  { id: 'stable-audio-open-1.0', get name() { return i18nT('services.music.models.stableAudioName'); }, provider: 'kie', get desc() { return i18nT('services.music.models.stableAudioDesc'); } }
];

export const MUSIC_GENRES = [
  { id: 'lofi', label: 'Lo-Fi Chill & Study', icon: '☕', promptSuffix: ', mellow electric piano, subtle vinyl crackle, laid-back boom bap drum beat, calm relaxing vibe' },
  { id: 'synthwave', label: 'Synthwave / Retro 80s', icon: '🌆', promptSuffix: ', 80s analog synthesizers, punchy gated reverb drums, neon bassline, nostalgic energetic retro' },
  { id: 'cinematic', label: 'Cinematic Orchestral', icon: '🎻', promptSuffix: ', sweeping orchestral strings, dramatic brass swells, deep cinematic percussion, Hans Zimmer style' },
  { id: 'cyberpunk', label: 'Cyberpunk & Industrial', icon: '🤖', promptSuffix: ', aggressive reese bass, distorted synth leads, dark electronic driving rhythm, dystopian' },
  { id: 'ambient', label: 'Ambient & Deep Focus', icon: '🌌', promptSuffix: ', lush warm atmospheric pads, gentle reverberant soundscape, serene, meditative flow' },
  { id: 'edm', label: 'EDM & Future Bass', icon: '⚡', promptSuffix: ', melodic supersaw chords, heavy sidechained drop, punchy drums, festival dance anthem' },
  { id: 'acoustic', label: 'Indie Acoustic & Folk', icon: '🎸', promptSuffix: ', warm acoustic guitar fingerpicking, subtle cello, organic drums, heartfelt indie folk' },
  { id: 'rock', label: 'Modern Rock & Riffs', icon: '🔥', promptSuffix: ', powerful electric guitar riffs, punchy bass groove, high energy rock drums' }
];

export const SOUND_FX_PRESETS = [
  { id: 'ui_confirm', label: 'UI Click / Bestätigung', prompt: 'futuristic crisp UI confirmation click, modern software button beep', duration: 1 },
  { id: 'laser', label: 'Sci-Fi Laser / Blaster', prompt: 'sci-fi laser beam blast, clean energetic synth pew sound effect', duration: 2 },
  { id: 'impact', label: 'Cinematic Sub-Impact', prompt: 'deep cinematic cinematic sub-bass trailer boom impact with subtle reverb tail', duration: 3 },
  { id: 'whoosh', label: 'Cyberpunk Fast Whoosh', prompt: 'high-speed futuristic holographic transition whoosh sound effect', duration: 2 },
  { id: 'magic', label: 'Magic Chime & Sparkle', prompt: 'mystical enchanted glockenspiel sparkle, positive magic spell chime', duration: 3 }
];

// ==========================================
// 1. IndexedDB Datenbank für Musik-Verlauf
// ==========================================

let musicDbPromise = null;

function getMusicDB() {
  if (musicDbPromise) return musicDbPromise;

  musicDbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error(i18nT('services.music.indexedDbUnsupported')));
      return;
    }

    const req = window.indexedDB.open(MUSIC_DB_NAME, MUSIC_DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_MUSIC)) {
        const store = db.createObjectStore(STORE_MUSIC, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      console.error('[musicService] IndexedDB Fehler:', req.error);
      reject(req.error);
    };
  });

  return musicDbPromise;
}

export async function saveMusicToDB(musicItem) {
  try {
    const db = await getMusicDB();
    const itemToSave = {
      id: musicItem.id || `trk_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: musicItem.title || 'Neuer Track',
      prompt: musicItem.prompt || '',
      lyrics: musicItem.lyrics || '',
      genre: musicItem.genre || 'electronic',
      isInstrumental: Boolean(musicItem.isInstrumental),
      model: musicItem.model || 'suno-v3.5',
      duration: musicItem.duration || 60,
      audioUrl: musicItem.audioUrl || null,
      audioBlob: musicItem.audioBlob || null,
      createdAt: musicItem.createdAt || Date.now()
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MUSIC, 'readwrite');
      const store = tx.objectStore(STORE_MUSIC);
      const req = store.put(itemToSave);
      req.onsuccess = () => resolve(itemToSave);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('saveMusicToDB Fehler:', err);
    return null;
  }
}

export async function getStoredMusic() {
  try {
    const db = await getMusicDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MUSIC, 'readonly');
      const store = tx.objectStore(STORE_MUSIC);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = req.result || [];
        const withUrls = list.map(item => ({
          ...item,
          audioUrl: item.audioBlob ? URL.createObjectURL(item.audioBlob) : item.audioUrl || null
        })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        resolve(withUrls);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('getStoredMusic Warnung:', err);
    return [];
  }
}

export async function deleteMusicFromDB(id) {
  try {
    const db = await getMusicDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_MUSIC, 'readwrite');
      const store = tx.objectStore(STORE_MUSIC);
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('deleteMusicFromDB Fehler:', err);
    return false;
  }
}

// ==========================================
// 2. Verfügbare Modelle für Endpunkte ermitteln
// ==========================================

export function getAvailableMusicModelsForEndpoint(endpoint, dynamicModelsCache = null) {
  if (!endpoint) return COMPATIBLE_MUSIC_MODELS;

  const epType = (endpoint.type || endpoint.id || '').toLowerCase();
  const epUrl = (endpoint.endpoint || '').toLowerCase();
  const isKie = epType === 'kie' || epUrl.includes('kie.ai') || endpoint.id === 'kie';

  if (isKie) {
    if (dynamicModelsCache?.['kie']?.musicModels?.length > 0) {
      return dynamicModelsCache['kie'].musicModels;
    }
    return COMPATIBLE_MUSIC_MODELS;
  }

  if (dynamicModelsCache) {
    const list = dynamicModelsCache[endpoint.id]?.musicModels || dynamicModelsCache[epType]?.musicModels || [];
    if (list.length > 0) return list;
  }

  return COMPATIBLE_MUSIC_MODELS;
}

// ==========================================
// 3. Web Audio API Prozeduraler Synthesizer (Offline-Fallback)
// ==========================================

/**
 * Erzeugt bei Bedarf direkt im Browser einen hochwertigen synthetischen Audio-Track (WAV),
 * falls keine API-Schlüssel hinterlegt sind oder eine Offline-Vorschau gewünscht ist.
 */
export async function generateSyntheticTrack({
  bpm = 110,
  duration = 15,
  genre = 'synthwave'
}) {
  const sampleRate = 44100;
  const numFrames = Math.floor(sampleRate * duration);
  const offlineCtx = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, numFrames, sampleRate);

  const beatDuration = 60 / bpm;
  const numBeats = Math.floor(duration / beatDuration);

  // Akkord-Progression (i - VI - III - VII in A-Moll: Am, F, C, G)
  const rootFreqs = [220.0, 174.61, 261.63, 196.0]; // A3, F3, C4, G3

  // 1. Synthesizer Pads & Bass
  for (let b = 0; b < numBeats; b++) {
    const chordIdx = Math.floor(b / 4) % rootFreqs.length;
    const baseFreq = rootFreqs[chordIdx];
    const time = b * beatDuration;

    // Bass Synth
    const bassOsc = offlineCtx.createOscillator();
    const bassGain = offlineCtx.createGain();
    bassOsc.type = genre === 'lofi' ? 'sine' : 'sawtooth';
    bassOsc.frequency.setValueAtTime(baseFreq / 2, time);

    bassGain.gain.setValueAtTime(0.2, time);
    bassGain.gain.exponentialRampToValueAtTime(0.001, time + beatDuration * 0.9);

    bassOsc.connect(bassGain);
    bassGain.connect(offlineCtx.destination);

    bassOsc.start(time);
    bassOsc.stop(time + beatDuration);

    // Drum Kick auf Beat 0 & 2
    if (b % 2 === 0) {
      const kickOsc = offlineCtx.createOscillator();
      const kickGain = offlineCtx.createGain();
      kickOsc.frequency.setValueAtTime(140, time);
      kickOsc.frequency.exponentialRampToValueAtTime(35, time + 0.12);

      kickGain.gain.setValueAtTime(0.6, time);
      kickGain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);

      kickOsc.connect(kickGain);
      kickGain.connect(offlineCtx.destination);

      kickOsc.start(time);
      kickOsc.stop(time + 0.25);
    }

    // Snare / Hi-Hat auf Beat 1 & 3
    if (b % 2 === 1) {
      const snareFilter = offlineCtx.createBiquadFilter();
      snareFilter.type = 'highpass';
      snareFilter.frequency.setValueAtTime(800, time);

      const snareGain = offlineCtx.createGain();
      snareGain.gain.setValueAtTime(0.25, time);
      snareGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

      const snareBuffer = offlineCtx.createBuffer(1, Math.floor(sampleRate * 0.1), sampleRate);
      const data = snareBuffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1);

      const noise = offlineCtx.createBufferSource();
      noise.buffer = snareBuffer;
      noise.connect(snareFilter);
      snareFilter.connect(snareGain);
      snareGain.connect(offlineCtx.destination);

      noise.start(time);
      noise.stop(time + 0.1);
    }
  }

  const renderedBuffer = await offlineCtx.startRendering();

  // WAV Encode
  const wavBlob = audioBufferToWavBlob(renderedBuffer);
  const audioUrl = URL.createObjectURL(wavBlob);
  return { audioBlob: wavBlob, audioUrl };
}

export function audioBufferToWavBlob(buffer) {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numChannels * bytesPerSample;

  const length = buffer.length * blockAlign;
  const bufferArray = new ArrayBuffer(44 + length);
  const view = new DataView(bufferArray);

  const writeString = (offset, str) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(36, 'data');
  view.setUint32(40, length, true);

  // Interleave channels
  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7FFF, true);
      offset += 2;
    }
  }

  return new Blob([view], { type: 'audio/wav' });
}

// ==========================================
// 4. KI-Cloud-Musik-Generierung (Task-Polling)
// ==========================================

export async function generateMusicRequest({
  prompt,
  lyrics = '',
  title = '',
  genre = 'synthwave',
  isInstrumental = true,
  model = 'suno-v3.5',
  endpoint,
  apiKey,
  corsMode = 'auto',
  onProgress = null
}) {
  if (!prompt || !prompt.trim()) {
    throw new Error(i18nT('services.music.missingPrompt'));
  }

  const cleanKey = apiKey ? apiKey.trim() : '';

  // Fallback zu lokalem Synthesizer wenn kein API-Key hinterlegt ist
  if (!cleanKey) {
    if (onProgress) {
      onProgress({ state: 'synthesizing', percent: 40, message: i18nT('services.music.noKeySynth') });
    }
    const synRes = await generateSyntheticTrack({ bpm: 115, duration: 16, genre });
    if (onProgress) {
      onProgress({ state: 'finished', percent: 100, message: i18nT('services.music.trackReady') });
    }
    return {
      audioUrl: synRes.audioUrl,
      audioBlob: synRes.audioBlob,
      title: title || `${genre.toUpperCase()} Synth Loop`,
      model: 'web-audio-synth',
      isSynthetic: true
    };
  }

  const targetEndpoint = (endpoint && endpoint.trim()) ? endpoint.trim() : 'https://api.kie.ai/api/v1/jobs/createTask';
  const isKie = targetEndpoint.includes('kie.ai') || model.includes('suno') || model.includes('musicgen');

  if (onProgress) {
    onProgress({ state: 'queued', percent: 15, message: i18nT('services.music.initializingTask') });
  }

  if (isKie) {
    let taskUrl = targetEndpoint.includes('/jobs/createTask')
      ? targetEndpoint
      : 'https://api.kie.ai/api/v1/jobs/createTask';

    const inputPayload = {
      prompt: prompt.trim(),
      make_instrumental: Boolean(isInstrumental),
      title: title || 'Byokspace Song'
    };

    if (lyrics && lyrics.trim() && !isInstrumental) {
      inputPayload.lyrics = lyrics.trim();
    }

    const taskPayload = {
      model,
      input: inputPayload
    };

    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${cleanKey}`
    };

    let proxyUrl = taskUrl;
    if (!taskUrl.includes('kie.ai') && (corsMode === 'proxy' || (corsMode === 'auto' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')))) {
      proxyUrl = '/api/chat';
      headers['x-api-endpoint'] = taskUrl;
    }

    let res = await fetch(proxyUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(taskPayload)
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      throw new Error(i18nT('services.music.initFailed', { status: res.status, error: errTxt }));
    }

    const json = await res.json();
    const taskId = json.data?.taskId || json.taskId || json.id;

    if (!taskId) {
      if (json.data?.audio_url || json.audio_url || json.data?.url) {
        const audioUrl = json.data?.audio_url || json.audio_url || json.data?.url;
        return { audioUrl, taskId: null };
      }
      throw new Error(i18nT('services.music.noTaskId'));
    }

    // Polling recordInfo
    const recordInfoUrl = `https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`;
    const pollHeaders = {
      'Authorization': `Bearer ${cleanKey}`,
      'Content-Type': 'application/json'
    };

    let pollProxyUrl = recordInfoUrl;
    if (!recordInfoUrl.includes('kie.ai') && (corsMode === 'proxy' || (corsMode === 'auto' && typeof window !== 'undefined' && window.location.protocol.startsWith('http')))) {
      pollProxyUrl = '/api/chat';
      pollHeaders['x-api-endpoint'] = recordInfoUrl;
    }

    for (let i = 0; i < 75; i++) {
      await new Promise(r => setTimeout(r, 2000));
      const progressPercent = Math.min(95, 20 + Math.floor((i / 60) * 75));

      if (onProgress) {
        onProgress({
          state: 'processing',
          percent: progressPercent,
          message: i18nT('services.music.composingProgress', { model, seconds: i * 2 })
        });
      }

      let pollRes = await fetch(pollProxyUrl, {
        method: 'GET',
        headers: pollHeaders
      }).catch(() => null);

      if (!pollRes || !pollRes.ok) continue;
      const pollJson = await pollRes.json().catch(() => null);
      if (!pollJson) continue;

      const taskData = pollJson.data || pollJson;
      const successFlag = taskData.successFlag;
      const state = (taskData.state || taskData.status || '').toLowerCase();

      if (successFlag === -1 || state === 'fail' || state === 'failed') {
        throw new Error(taskData.errorMessage || taskData.failReason || i18nT('services.music.generationFailed'));
      }

      if (successFlag === 1 || state === 'success' || state === 'completed') {
        let resultUrl = '';

        if (taskData.resultJson) {
          try {
            const parsed = typeof taskData.resultJson === 'string'
              ? JSON.parse(taskData.resultJson)
              : taskData.resultJson;
            resultUrl = parsed.audio_url || parsed.resultUrls?.[0] || parsed.url || parsed.audio || '';
          } catch {
            if (typeof taskData.resultJson === 'string' && taskData.resultJson.startsWith('http')) {
              resultUrl = taskData.resultJson;
            }
          }
        }

        if (!resultUrl && Array.isArray(taskData.resultUrls) && taskData.resultUrls[0]) {
          resultUrl = taskData.resultUrls[0];
        }

        if (!resultUrl && (taskData.audio_url || taskData.url)) {
          resultUrl = taskData.audio_url || taskData.url;
        }

        if (resultUrl) {
          if (onProgress) {
            onProgress({ state: 'finished', percent: 100, message: i18nT('services.music.generatedSuccess') });
          }

          let audioBlob = null;
          try {
            const audRes = await fetch(resultUrl);
            if (audRes.ok) audioBlob = await audRes.blob();
          } catch {}

          return {
            audioUrl: resultUrl,
            audioBlob,
            taskId,
            title: title || 'Neuer Song',
            model,
            genre
          };
        }
      }
    }

    throw new Error(i18nT('services.music.timeout'));
  }

  throw new Error(i18nT('services.music.noDriver', { endpoint: targetEndpoint }));
}
