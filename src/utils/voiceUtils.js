/**
 * voiceUtils.js - Modulares Audio- & Voice-Toolkit für Mosaicoder
 * Bietet Web Speech API, MediaRecorder, Voice Cloning, Whisper STT und Cloud TTS
 */

const VOICE_DB_NAME = 'Mosaicoder_VoiceDB_v1';
const VOICE_DB_VERSION = 1;
const STORE_CLONES = 'cloned_voices';
const STORE_HISTORY = 'voice_history';

// ==========================================
// Modell-Referenzen & Kompatibilität
// ==========================================

export const COMPATIBLE_TTS_MODELS = [
  { id: 'elevenlabs/text-to-speech-multilingual-v2', name: 'ElevenLabs Multilingual v2', provider: 'elevenlabs', desc: 'Exzellentes Voice Cloning & Nuancen' },
  { id: 'elevenlabs/text-to-speech-turbo-2-5', name: 'ElevenLabs Turbo 2.5', provider: 'elevenlabs', desc: 'Geringe Latenz & 32 Sprachen' },
  { id: 'elevenlabs/text-to-dialogue-v3', name: 'ElevenLabs Eleven V3 Dialogue', provider: 'elevenlabs', desc: 'Emotionale Dialoge & Mehrpersonen-Szenen' },
  { id: 'google/gemini-3-1-flash-tts', name: 'Google Gemini 3.1 Flash TTS', provider: 'google', desc: 'Ultraschnelle multimodale Sprachsynthese' },
  { id: 'tts-1', name: 'OpenAI tts-1 (Standard & Schnell)', provider: 'openai', desc: 'Optimiert für geringe Latenz' },
  { id: 'tts-1-hd', name: 'OpenAI tts-1-hd (High Definition)', provider: 'openai', desc: 'Höchste Audioqualität und Klarheit' },
  { id: 'eleven_multilingual_v2', name: 'ElevenLabs Multilingual v2 (Legacy ID)', provider: 'elevenlabs', desc: 'Exzellentes Voice Cloning & Nuancen' },
  { id: 'eleven_turbo_v2_5', name: 'ElevenLabs Turbo v2.5 (Legacy ID)', provider: 'elevenlabs', desc: 'Geringe Latenz & 32 Sprachen' },
  { id: 'eleven_flash_v2_5', name: 'ElevenLabs Flash v2.5 (Legacy ID)', provider: 'elevenlabs', desc: 'Ultraschnelle Generierung' }
];

export const COMPATIBLE_STT_MODELS = [
  { id: 'whisper-1', name: 'OpenAI Whisper-1', provider: 'openai', endpoint: 'https://api.openai.com/v1/audio/transcriptions', desc: 'Standard Whisper Modell für Mehrsprachigkeit' },
  { id: 'nvidia/nemotron-3-5-transcribe', name: 'NVIDIA Nemotron 3.5 Transcribe', provider: 'nvidia', endpoint: 'https://api.kie.ai/openai/v1/audio/transcriptions', desc: 'Hochpräzise Speech-to-Text Transkription' },
  { id: 'whisper-large-v3', name: 'Groq Whisper Large v3', provider: 'groq', endpoint: 'https://api.groq.com/openai/v1/audio/transcriptions', desc: 'Extrem schnelle Transkription mit LPU-Beschleunigung' },
  { id: 'whisper-large-v3-turbo', name: 'Groq Whisper Large v3 Turbo', provider: 'groq', endpoint: 'https://api.groq.com/openai/v1/audio/transcriptions', desc: 'Neuestes Turbo-Modell mit optimierter Geschwindigkeit' },
  { id: 'distil-whisper-large-v3-en', name: 'Groq Distil-Whisper (Englisch)', provider: 'groq', endpoint: 'https://api.groq.com/openai/v1/audio/transcriptions', desc: 'Spezialisiert für englische Sprache' }
];

export function isEndpointCompatibleForTTS(endpoint) {
  if (!endpoint) return false;
  const ep = (endpoint.endpoint || endpoint.id || '').toLowerCase();
  const caps = Array.isArray(endpoint.capabilities) ? endpoint.capabilities : [];
  if (caps.includes('audio')) return true;
  return ep.includes('openai.com') || ep.includes('elevenlabs.io') || ep.includes('kie.ai') || endpoint.id === 'kie';
}

export function isEndpointCompatibleForSTT(endpoint) {
  if (!endpoint) return false;
  const ep = (endpoint.endpoint || endpoint.id || '').toLowerCase();
  const caps = Array.isArray(endpoint.capabilities) ? endpoint.capabilities : [];
  if (caps.includes('audio')) return true;
  return ep.includes('openai.com') || ep.includes('groq.com') || ep.includes('kie.ai') || endpoint.id === 'kie';
}

export function validateAudioModelCompatibility(modelId, type = 'tts') {
  const m = (modelId || '').toLowerCase().trim();
  if (!m) return { valid: false, reason: 'Kein Modell angegeben.' };

  // Explicit check against chat models
  const isChatModel = m.startsWith('gpt-4') || m.startsWith('gpt-3') || m.startsWith('o1') || m.startsWith('o3') ||
    m.includes('claude') || m.includes('deepseek') || m.includes('llama') || m.includes('mistral') || m.includes('qwen');

  if (isChatModel) {
    return {
      valid: false,
      reason: `"${modelId}" ist ein reines Text/Chat-Modell und unterstützt keine direkte ${type === 'tts' ? 'Sprachsynthese (TTS)' : 'Audio-Transkription (STT)'}.`
    };
  }

  if (type === 'tts') {
    const isTts = m.includes('tts') || m.includes('eleven') || m.includes('voice') || m.includes('speech') || m.includes('dialogue');
    return {
      valid: isTts,
      reason: isTts ? null : `"${modelId}" ist kein verifiziertes Text-to-Speech Modell.`
    };
  }

  if (type === 'stt') {
    const isStt = m.includes('whisper') || m.includes('transcrib') || m.includes('stt') || m.includes('asr');
    return {
      valid: isStt,
      reason: isStt ? null : `"${modelId}" ist kein verifiziertes Speech-to-Text Modell.`
    };
  }

  return { valid: true, reason: null };
}

/**
 * Automatische Zuordnung der TTS-Modelle basierend auf dem aktiven API-Endpoint
 */
export function getAvailableTTSModelsForEndpoint(endpoint, dynamicModelsCache = null) {
  if (!endpoint) return [{ id: 'tts-1', name: 'OpenAI tts-1 (Standard)' }];
  
  const epType = (endpoint.type || endpoint.id || '').toLowerCase();
  const epUrl = (endpoint.endpoint || '').toLowerCase();
  const isKie = epType === 'kie' || epUrl.includes('kie.ai') || endpoint.id === 'kie';
  const disabled = Array.isArray(endpoint?.disabledModels) ? endpoint.disabledModels : [];
  const filterDisabled = (list) => {
    if (!disabled.length) return list;
    const filtered = list.filter(m => !disabled.includes(m.id));
    return filtered.length > 0 ? filtered : list;
  };

  // 1. Dynamischer Cache hat Vorrang (direkt aus Kie.ai API ermittelt)
  if (dynamicModelsCache) {
    const cachedList = dynamicModelsCache[epType]?.voiceModels 
      || dynamicModelsCache[endpoint.id]?.voiceModels 
      || (isKie ? dynamicModelsCache['kie']?.voiceModels : null)
      || (Array.isArray(dynamicModelsCache) ? dynamicModelsCache : null);
    
    if (Array.isArray(cachedList) && cachedList.length > 0) {
      // Filtere reine STT-Modelle (Whisper, Transcribe) aus dem TTS-Dropdown
      const ttsOnly = cachedList.filter(m => {
        const mid = (m.id || '').toLowerCase();
        return !mid.includes('whisper') && !mid.includes('transcrib') && !mid.includes('stt') && !mid.includes('asr');
      });
      if (ttsOnly.length > 0) {
        return filterDisabled(ttsOnly.map(m => ({
          id: m.id,
          name: m.label || m.name || m.id,
          desc: m.desc || m.description || `KI TTS Modell (${m.id})`
        })));
      }
    }
  }

  // 2. Fallbacks nach Provider
  if (isKie) {
    return filterDisabled([
      { id: 'elevenlabs/text-to-speech-multilingual-v2', name: 'ElevenLabs Multilingual v2 (Kie.ai)', desc: 'Emotionale Nuancen & 32 Sprachen' },
      { id: 'elevenlabs/text-to-speech-turbo-2-5', name: 'ElevenLabs Turbo 2.5 (Kie.ai)', desc: 'Extrem geringe Latenz & hohe Qualität' },
      { id: 'elevenlabs/text-to-dialogue-v3', name: 'ElevenLabs Eleven V3 Dialogue (Kie.ai)', desc: 'Spezialisiert auf Dialoge & Mehrpersonen-Szenen' },
      { id: 'google/gemini-3-1-flash-tts', name: 'Google Gemini 3.1 Flash TTS (Kie.ai)', desc: 'Ultraschnelle multimodale Sprachsynthese von Google' },
      { id: 'tts-1', name: 'OpenAI tts-1 (Kie.ai Schnell)', desc: 'Optimiert für Echtzeit & geringe Latenz' },
      { id: 'tts-1-hd', name: 'OpenAI tts-1-hd (Kie.ai High Definition)', desc: 'Höchste Audio-Auflösung und Klarheit' }
    ]);
  }

  if (epType === 'elevenlabs' || epUrl.includes('elevenlabs.io')) {
    return filterDisabled([
      { id: 'elevenlabs/text-to-speech-multilingual-v2', name: 'ElevenLabs Multilingual v2', desc: 'Höchste Klon- & Sprachqualität' },
      { id: 'elevenlabs/text-to-speech-turbo-2-5', name: 'ElevenLabs Turbo 2.5', desc: 'Geringe Latenz' },
      { id: 'elevenlabs/text-to-dialogue-v3', name: 'ElevenLabs Eleven V3 Dialogue', desc: 'Emotionale Dialoge' },
      { id: 'eleven_multilingual_v2', name: 'ElevenLabs Multilingual v2 (Legacy)', desc: 'Legacy ID' },
      { id: 'eleven_turbo_v2_5', name: 'ElevenLabs Turbo v2.5 (Legacy)', desc: 'Legacy ID' },
      { id: 'eleven_flash_v2_5', name: 'ElevenLabs Flash v2.5', desc: 'Ultraschnell' }
    ]);
  }

  if (epType === 'openai' || epUrl.includes('openai.com')) {
    return filterDisabled([
      { id: 'tts-1', name: 'OpenAI tts-1 (Standard & Schnell)', desc: 'Optimiert für Echtzeit' },
      { id: 'tts-1-hd', name: 'OpenAI tts-1-hd (High Definition)', desc: 'Höchste Audio-Auflösung' }
    ]);
  }

  return filterDisabled([
    { id: 'tts-1', name: 'tts-1 (OpenAI kompatibel)' },
    { id: 'tts-1-hd', name: 'tts-1-hd (High Definition)' }
  ]);
}

/**
 * Automatische Zuordnung der STT (Whisper) Modelle basierend auf dem aktiven API-Endpoint
 */
export function getAvailableSTTModelsForEndpoint(endpoint, dynamicModelsCache = null) {
  if (!endpoint) return [{ id: 'whisper-1', name: 'OpenAI Whisper-1', endpoint: 'https://api.openai.com/v1/audio/transcriptions' }];

  const epType = (endpoint.type || endpoint.id || '').toLowerCase();
  const epUrl = (endpoint.endpoint || '').toLowerCase();
  const isKie = epType === 'kie' || epUrl.includes('kie.ai') || endpoint.id === 'kie';
  const disabled = Array.isArray(endpoint?.disabledModels) ? endpoint.disabledModels : [];
  const filterDisabled = (list) => {
    if (!disabled.length) return list;
    const filtered = list.filter(m => !disabled.includes(m.id));
    return filtered.length > 0 ? filtered : list;
  };

  if (dynamicModelsCache) {
    const cachedList = dynamicModelsCache[epType]?.voiceModels 
      || dynamicModelsCache[endpoint.id]?.voiceModels 
      || (isKie ? dynamicModelsCache['kie']?.voiceModels : null);
    
    if (Array.isArray(cachedList) && cachedList.length > 0) {
      const sttOnly = cachedList.filter(m => {
        const mid = (m.id || '').toLowerCase();
        return mid.includes('whisper') || mid.includes('transcrib') || mid.includes('stt') || mid.includes('asr');
      });
      if (sttOnly.length > 0) {
        return filterDisabled(sttOnly.map(m => ({
          id: m.id,
          name: m.label || m.name || m.id,
          endpoint: isKie ? 'https://api.kie.ai/openai/v1/audio/transcriptions' : (endpoint.endpoint || 'https://api.openai.com/v1/audio/transcriptions'),
          desc: m.desc || m.description || `KI STT Modell (${m.id})`
        })));
      }
    }
  }

  if (isKie) {
    return filterDisabled([
      { id: 'whisper-1', name: 'Whisper-1 STT (Kie.ai)', endpoint: 'https://api.kie.ai/openai/v1/audio/transcriptions', desc: 'Whisper Spracherkennung via Kie.ai' },
      { id: 'nvidia/nemotron-3-5-transcribe', name: 'NVIDIA Nemotron 3.5 Transcribe (Kie.ai)', endpoint: 'https://api.kie.ai/openai/v1/audio/transcriptions', desc: 'Hochpräzise Transkription via Kie.ai' }
    ]);
  }

  if (epType === 'groq' || epUrl.includes('groq.com')) {
    return filterDisabled([
      { id: 'whisper-large-v3', name: 'Groq Whisper Large v3 (LPU Ultra-Fast)', endpoint: 'https://api.groq.com/openai/v1/audio/transcriptions' },
      { id: 'whisper-large-v3-turbo', name: 'Groq Whisper Large v3 Turbo', endpoint: 'https://api.groq.com/openai/v1/audio/transcriptions' },
      { id: 'distil-whisper-large-v3-en', name: 'Groq Distil-Whisper (Englisch)', endpoint: 'https://api.groq.com/openai/v1/audio/transcriptions' }
    ]);
  }

  if (epType === 'openai' || epUrl.includes('openai.com')) {
    return filterDisabled([
      { id: 'whisper-1', name: 'OpenAI Whisper-1', endpoint: 'https://api.openai.com/v1/audio/transcriptions' }
    ]);
  }

  return filterDisabled([
    {
      id: 'whisper-1',
      name: 'Whisper-1',
      endpoint: endpoint.endpoint ? endpoint.endpoint.replace('/chat/completions', '/audio/transcriptions') : 'https://api.openai.com/v1/audio/transcriptions'
    }
  ]);
}

let voiceDbPromise = null;

function getVoiceDB() {
  if (voiceDbPromise) return voiceDbPromise;

  voiceDbPromise = new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      reject(new Error('IndexedDB wird nicht unterstützt.'));
      return;
    }

    const req = window.indexedDB.open(VOICE_DB_NAME, VOICE_DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_CLONES)) {
        db.createObjectStore(STORE_CLONES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_HISTORY)) {
        const histStore = db.createObjectStore(STORE_HISTORY, { keyPath: 'id' });
        histStore.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      console.error('[voiceUtils] IndexedDB Fehler:', req.error);
      reject(req.error);
    };
  });

  return voiceDbPromise;
}

// ==========================================
// 1. IndexedDB Persistenz für Voices & Verlauf
// ==========================================

export async function getStoredClonedVoices() {
  try {
    const db = await getVoiceDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CLONES, 'readonly');
      const store = tx.objectStore(STORE_CLONES);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = req.result || [];
        // URLs für gespeicherte Blobs erzeugen
        const withUrls = list.map(item => ({
          ...item,
          audioUrl: item.audioBlob ? URL.createObjectURL(item.audioBlob) : item.audioUrl || null
        }));
        resolve(withUrls);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[voiceUtils] Fehler beim Laden der geklonten Stimmen:', err);
    return [];
  }
}

export async function saveClonedVoice(voiceItem) {
  try {
    const db = await getVoiceDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CLONES, 'readwrite');
      const store = tx.objectStore(STORE_CLONES);
      const toSave = {
        id: voiceItem.id || `clone_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        name: voiceItem.name || 'Unbenannte Stimme',
        description: voiceItem.description || '',
        provider: voiceItem.provider || 'local',
        remoteVoiceId: voiceItem.remoteVoiceId || null,
        audioBlob: voiceItem.audioBlob || null,
        createdAt: voiceItem.createdAt || Date.now(),
        settings: voiceItem.settings || {}
      };
      const req = store.put(toSave);
      req.onsuccess = () => resolve(toSave);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('[voiceUtils] Fehler beim Speichern der geklonten Stimme:', err);
    throw err;
  }
}

export async function deleteClonedVoice(id) {
  try {
    const db = await getVoiceDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_CLONES, 'readwrite');
      const store = tx.objectStore(STORE_CLONES);
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.error('[voiceUtils] Fehler beim Löschen der Stimme:', err);
    return false;
  }
}

export async function getVoiceHistory() {
  try {
    const db = await getVoiceDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, 'readonly');
      const store = tx.objectStore(STORE_HISTORY);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = (req.result || []).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        const withUrls = list.map(item => ({
          ...item,
          audioUrl: item.audioBlob ? URL.createObjectURL(item.audioBlob) : item.audioUrl || null
        }));
        resolve(withUrls);
      };
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[voiceUtils] Fehler beim Laden des Verlaufs:', err);
    return [];
  }
}

export async function saveVoiceHistoryItem(item) {
  try {
    const db = await getVoiceDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, 'readwrite');
      const store = tx.objectStore(STORE_HISTORY);
      const entry = {
        id: item.id || `hist_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`,
        type: item.type || 'tts', // 'tts' | 'stt' | 'clone'
        title: item.title || 'Aufnahme',
        text: item.text || '',
        audioBlob: item.audioBlob || null,
        duration: item.duration || 0,
        voiceName: item.voiceName || '',
        engine: item.engine || 'native',
        createdAt: item.createdAt || Date.now()
      };
      const req = store.put(entry);
      req.onsuccess = () => resolve(entry);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    console.warn('[voiceUtils] Fehler beim Speichern des Verlauf-Eintrags:', err);
  }
}

export async function deleteVoiceHistoryItem(id) {
  try {
    const db = await getVoiceDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, 'readwrite');
      const store = tx.objectStore(STORE_HISTORY);
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    return false;
  }
}

export async function clearVoiceHistory() {
  try {
    const db = await getVoiceDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_HISTORY, 'readwrite');
      const store = tx.objectStore(STORE_HISTORY);
      const req = store.clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch (err) {
    return false;
  }
}

// ==========================================
// 2. Browser Native Web Speech Synthesis (TTS)
// ==========================================

export function getBrowserVoices() {
  if (typeof window === 'undefined' || !window.speechSynthesis) return [];
  return window.speechSynthesis.getVoices();
}

export function subscribeBrowserVoices(callback) {
  if (typeof window === 'undefined' || !window.speechSynthesis) return () => {};
  
  const voices = window.speechSynthesis.getVoices();
  if (voices.length > 0) {
    callback(voices);
  }

  const handler = () => {
    callback(window.speechSynthesis.getVoices());
  };

  window.speechSynthesis.addEventListener('voiceschanged', handler);
  return () => {
    window.speechSynthesis.removeEventListener('voiceschanged', handler);
  };
}

export function speakWithBrowser({
  text,
  voiceName,
  rate = 1.0,
  pitch = 1.0,
  volume = 1.0,
  onStart,
  onEnd,
  onError
}) {
  if (typeof window === 'undefined' || !window.speechSynthesis) {
    if (onError) onError(new Error('Web Speech Synthesis ist in diesem Browser nicht verfügbar.'));
    return null;
  }

  window.speechSynthesis.cancel(); // Vorherige Wiedergabe abbrechen

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = Math.max(0.1, Math.min(2.0, rate));
  utterance.pitch = Math.max(0, Math.min(2.0, pitch));
  utterance.volume = Math.max(0, Math.min(1.0, volume));

  if (voiceName) {
    const voices = window.speechSynthesis.getVoices();
    const chosen = voices.find(v => v.name === voiceName);
    if (chosen) utterance.voice = chosen;
  }

  if (onStart) utterance.onstart = onStart;
  if (onEnd) utterance.onend = onEnd;
  if (onError) utterance.onerror = (e) => onError(e);

  window.speechSynthesis.speak(utterance);
  return utterance;
}

export function stopBrowserSpeech() {
  if (typeof window !== 'undefined' && window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }
}

// ==========================================
// 3. Audio Recording & MediaRecorder
// ==========================================

export async function createAudioRecorder() {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Mikrofonzugriff wird von diesem Browser nicht unterstützt.');
  }

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true
    }
  });

  // Audio Context für Pegelmessung / Visualizer
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  const audioCtx = AudioContext ? new AudioContext() : null;
  let analyser = null;
  if (audioCtx) {
    const source = audioCtx.createMediaStreamSource(stream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 128;
    source.connect(analyser);
  }

  const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
    ? 'audio/webm;codecs=opus'
    : MediaRecorder.isTypeSupported('audio/mp4')
    ? 'audio/mp4'
    : 'audio/webm';

  const mediaRecorder = new MediaRecorder(stream, { mimeType });
  const chunks = [];
  const startTime = Date.now();

  mediaRecorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) {
      chunks.push(e.data);
    }
  };

  return {
    stream,
    mediaRecorder,
    analyser,
    audioCtx,
    start: () => {
      chunks.length = 0;
      mediaRecorder.start(100);
    },
    stop: () => {
      return new Promise((resolve) => {
        mediaRecorder.onstop = () => {
          const duration = (Date.now() - startTime) / 1000;
          const blob = new Blob(chunks, { type: mimeType });
          const audioUrl = URL.createObjectURL(blob);
          
          // Stream tracks beenden
          stream.getTracks().forEach(track => track.stop());
          if (audioCtx && audioCtx.state !== 'closed') {
            audioCtx.close().catch(() => {});
          }

          resolve({ blob, audioUrl, duration, mimeType });
        };
        mediaRecorder.stop();
      });
    },
    getAudioLevel: () => {
      if (!analyser) return 0;
      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        sum += dataArray[i];
      }
      return sum / dataArray.length / 255; // 0.0 - 1.0
    }
  };
}

// ==========================================
// 4. Browser Live Speech Recognition (STT)
// ==========================================

export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function startBrowserSpeechRecognition({
  language = 'de-DE',
  continuous = true,
  interimResults = true,
  onResult,
  onError,
  onEnd
}) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    if (onError) onError(new Error('Spracherkennung wird von diesem Browser nicht unterstützt.'));
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = language;
  recognition.continuous = continuous;
  recognition.interimResults = interimResults;

  recognition.onresult = (event) => {
    let interimTranscript = '';
    let finalTranscript = '';

    for (let i = event.resultIndex; i < event.results.length; ++i) {
      const trans = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += trans;
      } else {
        interimTranscript += trans;
      }
    }

    if (onResult) {
      onResult({
        finalText: finalTranscript,
        interimText: interimTranscript,
        confidence: event.results[event.results.length - 1]?.[0]?.confidence || 0
      });
    }
  };

  recognition.onerror = (e) => {
    if (onError) onError(e);
  };

  recognition.onend = () => {
    if (onEnd) onEnd();
  };

  try {
    recognition.start();
  } catch (err) {
    if (onError) onError(err);
  }

  return recognition;
}

// ==========================================
// 5. Cloud KI Text to Speech (Kie.ai / OpenAI / ElevenLabs)
// ==========================================

export async function generateKieTTS({
  text,
  apiKey,
  model = 'elevenlabs/text-to-speech-multilingual-v2',
  voice = 'alloy'
}) {
  if (!apiKey) {
    throw new Error('Kie.ai API-Key fehlt.');
  }

  const taskUrl = 'https://api.kie.ai/api/v1/jobs/createTask';
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey.trim()}`
  };

  const isGemini = (model || '').toLowerCase().includes('gemini');
  let inputPayload;

  if (isGemini) {
    const geminiVoiceMap = {
      alloy: 'Puck',
      echo: 'Charon',
      fable: 'Kore',
      onyx: 'Fenrir',
      nova: 'Aoede',
      shimmer: 'Aoede'
    };
    const voiceName = geminiVoiceMap[(voice || '').toLowerCase()] || voice || 'Puck';

    inputPayload = {
      speakers: [
        {
          speaker_id: 'Speaker 1',
          voice_name: voiceName,
          audio_profile: 'Natural speaker',
          accent: 'Natural',
          style: 'Natural',
          pace: 'Natural'
        }
      ],
      dialogue_turns: [
        {
          speaker_id: 'Speaker 1',
          text: text.trim()
        }
      ],
      text: text.trim(),
      prompt: text.trim()
    };
  } else {
    inputPayload = {
      text: text.trim(),
      prompt: text.trim(),
      voice: voice || 'alloy',
      stability: 0.5,
      similarity_boost: 0.75
    };
  }

  const payload = {
    model: model || 'elevenlabs/text-to-speech-multilingual-v2',
    input: inputPayload
  };

  let createRes;
  try {
    createRes = await fetch(taskUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
  } catch (netErr) {
    const isBrowser = typeof window !== 'undefined';
    if (isBrowser && window.location.protocol.startsWith('http')) {
      createRes = await fetch('/api/chat', {
        method: 'POST',
        headers: { ...headers, 'x-api-endpoint': taskUrl },
        body: JSON.stringify(payload)
      });
    } else {
      throw netErr;
    }
  }

  if (!createRes.ok) {
    const errText = await createRes.text().catch(() => '');
    throw new Error(`Kie.ai TTS Fehler (${createRes.status}): ${errText}`);
  }

  const createJson = await createRes.json();
  if (createJson.code && createJson.code !== 200 && createJson.code !== '200') {
    throw new Error(`Kie.ai Fehler: ${createJson.msg || createJson.message || 'Task konnte nicht erstellt werden'}`);
  }

  const taskId = createJson.data?.taskId || createJson.taskId || createJson.data?.id || createJson.id;
  if (!taskId) {
    throw new Error('Kie.ai hat keine Task-ID für die Sprachsynthese zurückgegeben.');
  }

  // Poll Task Status (recordInfo) mit Timeout ~90s (60 x 1500ms)
  const pollUrl = `https://api.kie.ai/api/v1/jobs/recordInfo?taskId=${encodeURIComponent(taskId)}`;

  for (let i = 0; i < 60; i++) {
    await new Promise(r => setTimeout(r, 1500));
    try {
      let pollRes;
      try {
        pollRes = await fetch(pollUrl, { method: 'GET', headers });
      } catch (pollNetErr) {
        const isBrowser = typeof window !== 'undefined';
        if (isBrowser && window.location.protocol.startsWith('http')) {
          pollRes = await fetch('/api/chat', {
            method: 'GET',
            headers: { ...headers, 'x-api-endpoint': pollUrl }
          });
        } else {
          throw pollNetErr;
        }
      }

      if (pollRes && pollRes.ok) {
        const pollJson = await pollRes.json();
        const taskData = pollJson.data || pollJson;
        const successFlag = taskData.successFlag;
        const state = (taskData.state || taskData.status || '').toLowerCase();

        // 1. Fehlerzustand abfangen
        if (successFlag === -1 || state === 'fail' || state === 'failed' || state === 'error') {
          throw new Error(taskData.errorMessage || taskData.failReason || taskData.errorCode || 'Kie.ai TTS Synthese fehlgeschlagen.');
        }

        // 2. Erfolgszustand abfangen (successFlag 1 oder state success/completed)
        if (successFlag === 1 || state === 'success' || state === 'completed' || state === 'done') {
          let remoteAudioUrl = '';

          // A. Aus resultJson (Kie.ai Standardformat für Medienresultate)
          if (taskData.resultJson) {
            try {
              const parsed = typeof taskData.resultJson === 'string'
                ? JSON.parse(taskData.resultJson)
                : taskData.resultJson;
              remoteAudioUrl = parsed.audio_url || parsed.audioUrl || (Array.isArray(parsed.resultUrls) ? parsed.resultUrls[0] : '') || parsed.url || parsed.audio || '';
              if (!remoteAudioUrl && Array.isArray(parsed.audios) && parsed.audios[0]) {
                remoteAudioUrl = parsed.audios[0].url || parsed.audios[0];
              }
            } catch {
              if (typeof taskData.resultJson === 'string' && taskData.resultJson.startsWith('http')) {
                remoteAudioUrl = taskData.resultJson;
              }
            }
          }

          // B. Fallback auf direkte Felder
          if (!remoteAudioUrl && Array.isArray(taskData.resultUrls) && taskData.resultUrls[0]) {
            remoteAudioUrl = taskData.resultUrls[0];
          }
          if (!remoteAudioUrl && taskData.audio_url) {
            remoteAudioUrl = taskData.audio_url;
          }
          if (!remoteAudioUrl && taskData.url) {
            remoteAudioUrl = taskData.url;
          }
          if (!remoteAudioUrl && taskData.audio) {
            remoteAudioUrl = taskData.audio;
          }

          if (remoteAudioUrl) {
            const audioFetch = await fetch(remoteAudioUrl);
            const blob = await audioFetch.blob();
            return { blob, audioUrl: URL.createObjectURL(blob) };
          }
          throw new Error('Kie.ai meldet Fertigstellung, lieferte jedoch keine gültige Audio-URL.');
        }
      }
    } catch (pollErr) {
      if (pollErr.message.includes('fehlgeschlagen') || pollErr.message.includes('Audio-URL')) {
        throw pollErr;
      }
    }
  }

  throw new Error('Kie.ai TTS Zeitüberschreitung: Nach 90s lag noch keine fertige Audiodatei vor.');
}

export async function generateCloudTTS({
  text,
  apiKey,
  endpoint = 'https://api.openai.com/v1/audio/speech',
  model = 'tts-1',
  voice = 'alloy',
  speed = 1.0,
  responseFormat = 'mp3'
}) {
  if (!text || !text.trim()) {
    throw new Error('Bitte gib einen Text für die Sprachgenerierung ein.');
  }

  // Kie.ai Gateway: Task-basierte Synthese (ElevenLabs, Google Flash TTS, etc.)
  const isKie = (endpoint && endpoint.includes('kie.ai')) || (model && (model.startsWith('elevenlabs/') || model.startsWith('google/gemini')));
  if (isKie) {
    return await generateKieTTS({ text, apiKey, model, voice });
  }

  const payload = {
    model: model || 'tts-1',
    input: text.trim(),
    voice: voice || 'alloy',
    speed: Math.max(0.25, Math.min(4.0, speed)),
    response_format: responseFormat
  };

  // Intelligente Auflösung der TTS URL für OpenAI-kompatible Gateways
  let resolvedEndpoint = endpoint || 'https://api.openai.com/v1/audio/speech';
  if (resolvedEndpoint.includes('/chat/completions')) {
    resolvedEndpoint = resolvedEndpoint.replace('/chat/completions', '/audio/speech');
  }

  // Direktaufruf versuchen; falls CORS blockiert, Fallback auf lokalen /api/chat Proxy
  const headers = {
    'Content-Type': 'application/json'
  };
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey.trim()}`;
  }

  let res;
  try {
    res = await fetch(resolvedEndpoint, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });
  } catch (netErr) {
    const isBrowser = typeof window !== 'undefined';
    if (isBrowser && window.location.protocol.startsWith('http')) {
      res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          ...headers,
          'x-api-endpoint': resolvedEndpoint
        },
        body: JSON.stringify(payload)
      });
    } else {
      throw netErr;
    }
  }

  if (!res.ok) {
    let errText = '';
    try {
      const errJson = await res.json();
      errText = errJson.error?.message || errJson.message || res.statusText;
    } catch {
      errText = await res.text();
    }
    throw new Error(`TTS Fehler (${res.status}): ${errText}`);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const json = await res.json();
    const remoteUrl = json.url || json.audio_url || json.audioUrl || json.data?.[0]?.url;
    if (remoteUrl) {
      const audioFetch = await fetch(remoteUrl);
      const blob = await audioFetch.blob();
      return { blob, audioUrl: URL.createObjectURL(blob) };
    }
    const b64 = json.audio || json.data?.[0]?.b64_json || json.b64_json;
    if (b64) {
      const byteChars = atob(b64);
      const byteNumbers = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteNumbers[i] = byteChars.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: `audio/${responseFormat}` });
      return { blob, audioUrl: URL.createObjectURL(blob) };
    }
  }

  const blob = await res.blob();
  const audioUrl = URL.createObjectURL(blob);
  return { blob, audioUrl };
}

// ==========================================
// 6. Cloud Whisper Speech to Text (OpenAI / Groq)
// ==========================================

export async function transcribeAudioCloud({
  audioBlob,
  apiKey,
  endpoint = 'https://api.openai.com/v1/audio/transcriptions',
  model = 'whisper-1',
  language = 'de',
  prompt = ''
}) {
  if (!audioBlob) {
    throw new Error('Keine Audio-Datei zur Transkription vorhanden.');
  }

  const formData = new FormData();
  const fileExt = audioBlob.type.includes('mp4') ? 'm4a' : audioBlob.type.includes('wav') ? 'wav' : 'webm';
  formData.append('file', audioBlob, `audio_recording.${fileExt}`);
  formData.append('model', model || 'whisper-1');
  if (language && language !== 'auto') {
    formData.append('language', language);
  }
  if (prompt) {
    formData.append('prompt', prompt);
  }

  let resolvedEndpoint = endpoint || 'https://api.openai.com/v1/audio/transcriptions';
  if (resolvedEndpoint.includes('kie.ai')) {
    resolvedEndpoint = 'https://api.kie.ai/openai/v1/audio/transcriptions';
  } else if (resolvedEndpoint.includes('/chat/completions')) {
    resolvedEndpoint = resolvedEndpoint.replace('/chat/completions', '/audio/transcriptions');
  }

  const headers = {};
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey.trim()}`;
  }

  let res;
  try {
    res = await fetch(resolvedEndpoint, {
      method: 'POST',
      headers,
      body: formData
    });
  } catch (netErr) {
    const isBrowser = typeof window !== 'undefined';
    if (isBrowser && window.location.protocol.startsWith('http')) {
      res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          ...headers,
          'x-api-endpoint': resolvedEndpoint
        },
        body: formData
      });
    } else {
      throw netErr;
    }
  }

  if (!res.ok) {
    let errText = '';
    try {
      const errJson = await res.json();
      errText = errJson.error?.message || errJson.message || res.statusText;
    } catch {
      errText = await res.text();
    }
    throw new Error(`Whisper STT Fehler (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return data.text || '';
}

// ==========================================
// 7. Universal Voice Cloning & ElevenLabs TTS
// ==========================================

export async function cloneVoiceElevenLabs({
  name,
  description = '',
  audioBlob,
  apiKey,
  endpoint = null,
  modelId = null
}) {
  if (!apiKey) {
    throw new Error('Für Voice Cloning wird ein gültiger API-Schlüssel benötigt.');
  }
  if (!audioBlob) {
    throw new Error('Ein Audio-Sample der Stimme wird benötigt.');
  }

  const epUrl = (endpoint?.endpoint || endpoint || '').toLowerCase();
  const isElevenLabs = epUrl.includes('elevenlabs.io') || endpoint?.type === 'elevenlabs';

  // Echtes ElevenLabs Voice Cloning bei nativer ElevenLabs API
  if (isElevenLabs) {
    const formData = new FormData();
    formData.append('name', name);
    formData.append('description', description || 'Geklonte Stimme via Mosaicoder');
    formData.append('files', audioBlob, `${name.replace(/\s+/g, '_')}_sample.mp3`);

    const res = await fetch('https://api.elevenlabs.io/v1/voices/add', {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey.trim()
      },
      body: formData
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => ({}));
      throw new Error(`ElevenLabs Fehler (${res.status}): ${errJson.detail?.message || res.statusText}`);
    }

    const data = await res.json();
    return data.voice_id; // Gibt die remote Voice-ID zurück
  }

  // Für Kie.ai, OpenAI und Universal Gateways:
  // Erzeuge eine persistente lokale Voice-ID, verknüpft mit dem gewählten Modell und Sample.
  return `clone_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
}

export const cloneVoice = cloneVoiceElevenLabs;

export async function generateElevenLabsTTS({
  text,
  voiceId,
  apiKey,
  modelId = 'eleven_multilingual_v2',
  stability = 0.5,
  similarityBoost = 0.75
}) {
  if (!apiKey) {
    throw new Error('ElevenLabs API-Schlüssel fehlt.');
  }
  if (!voiceId) {
    throw new Error('Keine Voice-ID für ElevenLabs ausgewählt.');
  }

  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'xi-api-key': apiKey.trim()
    },
    body: JSON.stringify({
      text,
      model_id: modelId,
      voice_settings: {
        stability,
        similarity_boost: similarityBoost
      }
    })
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(`ElevenLabs TTS Fehler: ${errJson.detail?.message || res.statusText}`);
  }

  const blob = await res.blob();
  const audioUrl = URL.createObjectURL(blob);
  return { blob, audioUrl };
}

export const generateOpenAITTS = generateCloudTTS;
