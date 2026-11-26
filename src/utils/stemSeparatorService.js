/**
 * stemSeparatorService.js - Stem Separation Service für Mosaicoder
 * 
 * Erkennt Endpunkte, die Stem-Separation (Demucs, MDX-Net, Spleeter, UVR) beherrschen,
 * prüft die hinterlegten API-Profile in den Einstellungen und führt die Stem-Trennung
 * über autorisierte KI-APIs durch.
 */

import { audioBufferToWavBlob } from './musicService.js';
import { t as i18nT } from '../i18n/index.js';

export const DEFAULT_STEM_MODELS = [
  {
    id: 'htdemucs',
    name: 'Demucs v4 (HTDemucs)',
    architecture: 'Hybrid Transformer (Facebook Research)',
    stemsCount: 4,
    stems: ['vocals', 'drums', 'bass', 'melody'],
    get desc() { return i18nT('services.stemSeparator.models.htdemucsDesc'); },
    badge: 'Empfohlen',
    badgeColor: 'amber'
  },
  {
    id: 'htdemucs_6s',
    name: 'Demucs v4 6-Stem',
    architecture: 'HTDemucs 6-Way Matrix',
    stemsCount: 6,
    stems: ['vocals', 'drums', 'bass', 'guitar', 'piano', 'melody'],
    get desc() { return i18nT('services.stemSeparator.models.htdemucs6sDesc'); },
    badge: '6-Kanal Pro',
    badgeColor: 'blue'
  },
  {
    id: 'htdemucs_ft',
    name: 'Demucs v4 Fine-Tuned',
    architecture: 'HTDemucs Fine-Tuned (Hi-Fi)',
    stemsCount: 4,
    stems: ['vocals', 'drums', 'bass', 'melody'],
    get desc() { return i18nT('services.stemSeparator.models.htdemucsFtDesc'); },
    badge: 'Hi-Fi',
    badgeColor: 'purple'
  },
  {
    id: 'mdx_extra',
    name: 'MDX-Net Extra (UVR v5)',
    architecture: 'MDX-Net / Mel-Band Roformer',
    stemsCount: 4,
    stems: ['vocals', 'drums', 'bass', 'melody'],
    get desc() { return i18nT('services.stemSeparator.models.mdxExtraDesc'); },
    badge: 'Vocal Focus',
    badgeColor: 'pink'
  },
  {
    id: 'spleeter-4stems',
    name: 'Deezer Spleeter 4-Stem',
    architecture: 'U-Net Spectrogram',
    stemsCount: 4,
    stems: ['vocals', 'drums', 'bass', 'melody'],
    get desc() { return i18nT('services.stemSeparator.models.mdxQDesc'); },
    badge: 'High Speed',
    badgeColor: 'emerald'
  }
];

// Alias for backwards compatibility with StemSplitterTab
export const STEM_SPLITTER_MODELS = DEFAULT_STEM_MODELS;

export const STEM_DEFINITIONS = {
  vocals: {
    id: 'vocals',
    name: 'Vocals',
    label: 'Vocals (Gesang & Acapella)',
    icon: 'Mic',
    color: 'pink',
    colorHex: '#ec4899',
    accentClass: 'text-pink-400 border-pink-500/40 bg-pink-500/10',
    sliderClass: 'accent-pink-500',
    defaultVolume: 85
  },
  drums: {
    id: 'drums',
    name: 'Drums',
    label: 'Drums & Percussion',
    icon: 'Disc',
    color: 'amber',
    colorHex: '#f59e0b',
    accentClass: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
    sliderClass: 'accent-amber-500',
    defaultVolume: 80
  },
  bass: {
    id: 'bass',
    name: 'Bass',
    label: 'Bass & Sub',
    icon: 'Volume2',
    color: 'blue',
    colorHex: '#3b82f6',
    accentClass: 'text-blue-400 border-blue-500/40 bg-blue-500/10',
    sliderClass: 'accent-blue-500',
    defaultVolume: 85
  },
  melody: {
    id: 'melody',
    name: 'Melody',
    label: 'Melody, Synths & Instrumental',
    icon: 'Sparkles',
    color: 'purple',
    colorHex: '#a855f7',
    accentClass: 'text-purple-400 border-purple-500/40 bg-purple-500/10',
    sliderClass: 'accent-purple-500',
    defaultVolume: 75
  },
  guitar: {
    id: 'guitar',
    name: 'Guitar',
    label: 'Gitarren (Akustik & E-Gitarre)',
    icon: 'Radio',
    color: 'emerald',
    colorHex: '#10b981',
    accentClass: 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10',
    sliderClass: 'accent-emerald-500',
    defaultVolume: 80
  },
  piano: {
    id: 'piano',
    name: 'Piano',
    label: 'Piano & Keyboards',
    icon: 'Layers',
    color: 'cyan',
    colorHex: '#06b6d4',
    accentClass: 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10',
    sliderClass: 'accent-cyan-500',
    defaultVolume: 75
  }
};

/**
 * Prüft, ob ein Endpunkt in den Einstellungen Stem-Separation durchführen kann
 */
export function isStemCapableEndpoint(endpoint, providerModelsCache = null) {
  if (!endpoint || typeof endpoint !== 'object') return false;

  const hasKey = Boolean((endpoint.apiKey && endpoint.apiKey.trim()) || (endpoint.key && endpoint.key.trim()));
  const epUrl = (endpoint.endpoint || endpoint.url || '').toLowerCase();
  const isLocal = epUrl.includes('localhost') || epUrl.includes('127.0.0.1') || epUrl.includes('0.0.0.0');

  // Ein Endpunkt muss entweder einen hinterlegten Key besitzen oder ein lokaler Demucs/UVR-Server sein
  if (!hasKey && !isLocal) return false;

  // 1. Hat der Endpunkt explizit die Fähigkeit "stems", "stem-separation" oder "demucs"?
  const caps = Array.isArray(endpoint.capabilities) ? endpoint.capabilities : [];
  if (caps.includes('stems') || caps.includes('stem-separation') || caps.includes('demucs') || caps.includes('audio-separation')) {
    return true;
  }

  // 2. Bekannte Stem-Spezialisten (Demucs Server, UVR, Replicate mit Demucs)
  const epType = (endpoint.type || endpoint.id || '').toLowerCase();
  if (epType === 'demucs' || epType === 'uvr' || epType === 'spleeter') {
    return true;
  }

  // 3. URLs, die auf Demucs, Spleeter oder Stem Separation verweisen
  if (
    epUrl.includes('demucs') ||
    epUrl.includes('spleeter') ||
    epUrl.includes('uvr') ||
    epUrl.includes('audio-separation') ||
    epUrl.includes('/separate')
  ) {
    return true;
  }

  // 4. Replicate mit demucs im defaultModel
  if (epType === 'replicate' || epUrl.includes('replicate.com')) {
    const def = (endpoint.defaultModel || '').toLowerCase();
    if (def.includes('demucs') || def.includes('spleeter') || caps.includes('stems')) {
      return true;
    }
  }

  // 5. ProviderModelsCache auf Stem-Modelle prüfen
  if (providerModelsCache) {
    const epEntry = providerModelsCache[endpoint.id] || providerModelsCache[epType];
    const cachedModels = [
      ...(Array.isArray(epEntry?.musicModels) ? epEntry.musicModels : []),
      ...(Array.isArray(epEntry?.models) ? epEntry.models : [])
    ];
    if (cachedModels.some(m => {
      const id = (typeof m === 'string' ? m : m?.id || '').toLowerCase();
      return id.includes('demucs') || id.includes('spleeter') || id.includes('stem') || id.includes('uvr');
    })) {
      return true;
    }
  }

  return false;
}

/**
 * Filtert alle Endpunkte heraus, die Stem-Separation beherrschen
 */
export function getStemCapableEndpoints(endpoints = [], providerModelsCache = null) {
  if (!Array.isArray(endpoints)) return [];
  return endpoints.filter(ep => isStemCapableEndpoint(ep, providerModelsCache));
}

/**
 * Ermittelt die verfügbaren Stem-Modelle für einen bestimmten fähigen Endpunkt
 */
export function getAvailableStemModelsForEndpoint(endpoint, providerModelsCache = null) {
  if (!endpoint) return [];

  const epType = (endpoint.type || endpoint.id || '').toLowerCase();
  const epUrl = (endpoint.endpoint || endpoint.url || '').toLowerCase();

  // Replicate Modelle
  if (epType === 'replicate' || epUrl.includes('replicate.com')) {
    return [
      {
        id: 'cjwbw/demucs',
        name: 'Demucs v4 (Replicate)',
        architecture: 'HTDemucs Hybrid Transformer',
        stemsCount: 4,
        stems: ['vocals', 'drums', 'bass', 'melody'],
        desc: 'Replicate Demucs v4 Cloud-Service für 4 getrennte Tonspuren.',
        badge: 'Cloud AI',
        badgeColor: 'amber'
      },
      {
        id: 'lucataco/demucs',
        name: 'Demucs Fast (Replicate)',
        architecture: 'Demucs v4 Fast Mode',
        stemsCount: 4,
        stems: ['vocals', 'drums', 'bass', 'melody'],
        desc: 'Schnelle Stem-Isolierung auf Replicate GPU-Infrastruktur.',
        badge: 'High Speed',
        badgeColor: 'emerald'
      }
    ];
  }

  // Demucs / UVR Server oder lokaler Endpunkt
  const models = [...DEFAULT_STEM_MODELS];

  if (endpoint.defaultModel && !models.some(m => m.id === endpoint.defaultModel)) {
    models.unshift({
      id: endpoint.defaultModel,
      name: endpoint.defaultModel,
      architecture: 'Benutzerdefiniertes Modell',
      stemsCount: 4,
      stems: ['vocals', 'drums', 'bass', 'melody'],
      desc: 'In den Profileinstellungen hinterlegtes Standard-Modell.',
      badge: 'Standard',
      badgeColor: 'blue'
    });
  }

  return models;
}

/**
 * Führt die echte Stem-Separation über die konfigurierte API aus
 */
export async function executeStemSeparationViaApi({
  endpoint,
  modelId = 'htdemucs',
  audioSource, // File, Blob oder URL-String
  trackTitle = 'Track',
  onProgress = null
}) {
  if (!endpoint) {
    throw new Error(i18nT('services.stemSeparator.noEndpoint'));
  }

  const apiKey = (endpoint.apiKey || endpoint.key || '').trim();
  const epUrl = (endpoint.endpoint || endpoint.url || '').trim();
  const epType = (endpoint.type || endpoint.id || '').toLowerCase();

  if (onProgress) {
    onProgress({
      percent: 10,
      message: i18nT('services.stemSeparator.connecting', { name: endpoint.name || i18nT('services.stemSeparator.stemApiFallback') }),
      step: 1,
      totalSteps: 4
    });
  }

  // 1. Replicate Prediction Workflow
  if (epType === 'replicate' || epUrl.includes('replicate.com')) {
    if (!apiKey) throw new Error(i18nT('services.stemSeparator.replicateTokenRequired'));

    if (onProgress) {
      onProgress({ percent: 25, message: i18nT('services.stemSeparator.uploadingReplicate'), step: 2, totalSteps: 4 });
    }

    // Wenn audioSource ein File/Blob ist, Base64 Data-URI erzeugen
    let audioUri = '';
    if (audioSource instanceof Blob || audioSource instanceof File) {
      audioUri = await blobToDataUrl(audioSource);
    } else if (typeof audioSource === 'string') {
      audioUri = audioSource;
    }

    const targetUrl = epUrl.includes('/predictions') ? epUrl : 'https://api.replicate.com/v1/predictions';
    const repModel = modelId.includes('/') ? modelId : 'cjwbw/demucs';

    const reqBody = {
      version: repModel.includes(':') ? repModel.split(':')[1] : undefined,
      input: {
        audio: audioUri,
        stem: 'none', // all stems
        split: true
      }
    };

    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Token ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(reqBody)
    });

    if (!res.ok) {
      const errTxt = await res.text().catch(() => '');
      throw new Error(i18nT('services.stemSeparator.replicateApiError', { status: res.status, error: errTxt }));
    }

    const pred = await res.json();
    const predId = pred.id;

    // Polling prediction status
    if (onProgress) {
      onProgress({ percent: 45, message: i18nT('services.stemSeparator.replicateSeparating'), step: 3, totalSteps: 4 });
    }

    const pollUrl = `https://api.replicate.com/v1/predictions/${predId}`;
    let outputUrls = null;

    for (let i = 0; i < 90; i++) {
      await new Promise(r => setTimeout(r, 2500));
      const pollRes = await fetch(pollUrl, {
        headers: { 'Authorization': `Token ${apiKey}` }
      });
      if (!pollRes.ok) continue;

      const pollData = await pollRes.json();
      if (pollData.status === 'succeeded') {
        outputUrls = pollData.output;
        break;
      }
      if (pollData.status === 'failed' || pollData.status === 'canceled') {
        throw new Error(pollData.error || i18nT('services.stemSeparator.replicateFailed'));
      }
    }

    if (!outputUrls) {
      throw new Error(i18nT('services.stemSeparator.timeout'));
    }

    return await createStemSetFromUrls({
      urls: outputUrls,
      trackTitle,
      modelId
    });
  }

  // 2. Lokaler Demucs / UVR Server oder benutzerdefinierte REST-API (multipart/form-data)
  if (onProgress) {
    onProgress({ percent: 25, message: i18nT('services.stemSeparator.sendingToServer', { name: endpoint.name || i18nT('services.stemSeparator.demucsServerFallback') }), step: 2, totalSteps: 4 });
  }

  const formData = new FormData();
  if (audioSource instanceof Blob || audioSource instanceof File) {
    formData.append('audio', audioSource, audioSource.name || 'track.wav');
  } else if (typeof audioSource === 'string') {
    formData.append('audio_url', audioSource);
  }
  formData.append('model', modelId);

  const headers = {};
  if (apiKey) {
    headers['Authorization'] = `Bearer ${apiKey}`;
  }

  const res = await fetch(epUrl, {
    method: 'POST',
    headers,
    body: formData
  });

  if (!res.ok) {
    const errTxt = await res.text().catch(() => '');
    throw new Error(i18nT('services.stemSeparator.serverApiError', { status: res.status, error: errTxt }));
  }

  const data = await res.json();
  const stemUrls = data.stems || data.output || data;

  if (onProgress) {
    onProgress({ percent: 90, message: i18nT('services.stemSeparator.loadingStems'), step: 4, totalSteps: 4 });
  }

  return await createStemSetFromUrls({
    urls: stemUrls,
    trackTitle,
    modelId
  });
}

/**
 * Hilfsfunktion: Konvertiert Blob zu Data-URL
 */
function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Erzeugt aus den von der API zurückgegebenen URLs oder Daten strukturierte Stem-Objekte
 */
export async function createStemSetFromUrls({ urls, trackTitle, modelId }) {
  const stemKeys = ['vocals', 'drums', 'bass', 'melody'];
  const resultStems = {};

  for (const key of stemKeys) {
    const url = urls[key] || urls[key === 'melody' ? 'other' : key];
    const def = STEM_DEFINITIONS[key] || {
      id: key,
      name: key.toUpperCase(),
      label: key,
      color: 'amber',
      colorHex: '#f59e0b',
      accentClass: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
      sliderClass: 'accent-amber-500',
      defaultVolume: 80
    };

    let audioBlob = null;
    let audioBuffer = null;
    let audioUrl = url || null;

    if (url && typeof window !== 'undefined') {
      try {
        const fetchRes = await fetch(url);
        if (fetchRes.ok) {
          audioBlob = await fetchRes.blob();
          audioUrl = URL.createObjectURL(audioBlob);

          if (window.AudioContext || window.webkitAudioContext) {
            const actx = new (window.AudioContext || window.webkitAudioContext)();
            const arr = await audioBlob.arrayBuffer();
            audioBuffer = await actx.decodeAudioData(arr.slice(0));
            actx.close().catch(() => {});
          }
        }
      } catch (err) {
        console.warn(`Fehler beim Laden von Stem ${key}:`, err);
      }
    }

    resultStems[key] = {
      id: key,
      name: def.name,
      label: def.label,
      color: def.color,
      colorHex: def.colorHex,
      accentClass: def.accentClass,
      sliderClass: def.sliderClass,
      volume: def.defaultVolume,
      isMuted: false,
      isSolo: false,
      audioBuffer,
      audioBlob,
      audioUrl: audioUrl || url
    };
  }

  return {
    id: `split_${Date.now()}`,
    title: trackTitle || 'Audio Track',
    modelId,
    duration: resultStems.vocals?.audioBuffer?.duration || 0,
    stems: resultStems,
    createdAt: Date.now()
  };
}
