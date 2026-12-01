import { t as i18nT } from '../i18n/index.js';
/**
 * audioAnalysisService.js - Musik-Analyse & Prompt Reverse-Engineering
 * 
 * Erkennt Audio-fähige Endpunkte (Google Gemini, OpenAI GPT-4o Audio, Kie etc.),
 * liest Musikstücke ein, klassifiziert Genre/BPM/Mood/Instrumente
 * und generiert optimierte Prompts für Suno v3.5/v4 & MusicGen.
 */

import { audioBufferToWavBlob } from './musicService.js';

export const AUDIO_CAPABLE_PROVIDERS = [
  {
    type: 'gemini',
    name: 'Google Gemini (Native Multimodal)',
    defaultModel: 'gemini-3.8-flash',
    models: [
      { id: 'gemini-3.8-flash', get label() { return i18nT('services.audioAnalysis.geminiFlashFlagshipLabel'); } },
      { id: 'gemini-3.6-flash', get label() { return i18nT('services.audioAnalysis.geminiFlashDetailLabel'); } }
    ]
  },
  {
    type: 'openai',
    name: 'OpenAI Direct (GPT-4o Audio)',
    defaultModel: 'gpt-4o-audio-preview',
    models: [
      { id: 'gpt-4o-audio-preview', label: 'GPT-4o Audio Preview' },
      { id: 'gpt-4o', label: 'GPT-4o Multimodal' }
    ]
  }
];

/**
 * Prüft, ob ein Modellname Audio-Verständnis besitzt
 */
export function isAudioCapableModelId(modelId) {
  if (!modelId || typeof modelId !== 'string') return false;
  const m = modelId.toLowerCase();
  if (m.includes('-mini') && !m.includes('audio')) return false;

  // Text-only Router-Wrapper ohne echtes Audio ausschließen
  if (m.includes('gemini-3-6-flash-openai')) return false;

  return (
    m.includes('gemini') ||
    m.includes('audio') ||
    m.includes('salmonn') ||
    (m.includes('qwen') && m.includes('audio')) ||
    m.includes('whisper') ||
    m.includes('music-caps') ||
    m.includes('audioldm') ||
    m.includes('omni') ||
    m.includes('gpt-4o-audio') ||
    m === 'gpt-4o'
  );
}

/**
 * Ermittelt ausschließlich verifizierte Audio-Modelle für einen Endpunkt.
 * Analysiert den providerModelsCache und die tatsächliche Provider-Art.
 * Erfindet keine Dummy-Modelle für Provider (wie z. B. Kie.ai), die keine Audio-Modelle anbieten!
 */
export function getAudioModelsForEndpoint(endpoint, providerModelsCache = null) {
  if (!endpoint || typeof endpoint !== 'object') return [];

  const epType = (endpoint.type || '').toLowerCase();
  const epId = (endpoint.id || '').toLowerCase();
  const epUrl = (endpoint.endpoint || endpoint.url || '').toLowerCase();

  const isGeminiDirect = epType === 'gemini' || epId.includes('gemini') || (epUrl.includes('generativelanguage.googleapis.com') && !epUrl.includes('openai'));
  const isOpenAIDirect = epType === 'openai' || epId.includes('openai') || epUrl.includes('api.openai.com');
  const isKie = epType === 'kie' || epId.includes('kie') || epUrl.includes('kie.ai');
  const isRequesty = epType === 'requesty' || epId.includes('requesty') || epUrl.includes('requesty.ai');

  let resultModels = [];

  // 1. Google Gemini Direct (Google AI Studio / Vertex) - Echte native Audio-Analyse
  if (isGeminiDirect) {
    const geminiModels = [
      { id: 'gemini-3.6-flash', label: 'Gemini 3.6 Flash (Empfohlen • Stabil, schnell & native Audio-Erkennung)' },
      { id: 'gemini-3.8-flash', label: 'Gemini 3.8 Flash (Flaggschiff Speed & Audio)' }
    ];

    if (endpoint.defaultModel && isAudioCapableModelId(endpoint.defaultModel)) {
      const defId = endpoint.defaultModel.replace(/^models\//, '');
      resultModels.push({
        id: defId,
        label: `${defId} (Standard in Einstellungen)`
      });
    }

    geminiModels.forEach(m => {
      if (!resultModels.some(r => r.id === m.id)) {
        resultModels.push(m);
      }
    });

    return resultModels;
  }

  // 2. OpenAI Direct (api.openai.com) - Echte native Audio-Modelle
  if (isOpenAIDirect) {
    const openAiModels = [
      { id: 'gpt-4o-audio-preview', label: 'GPT-4o Audio Preview (Spezialisiert auf Audio)' },
      { id: 'gpt-4o', label: 'GPT-4o (Omni Multimodal)' }
    ];

    if (endpoint.defaultModel && isAudioCapableModelId(endpoint.defaultModel)) {
      const defId = endpoint.defaultModel.replace(/^models\//, '');
      resultModels.push({
        id: defId,
        label: `${defId} (Standard in Einstellungen)`
      });
    }

    openAiModels.forEach(m => {
      if (!resultModels.some(r => r.id === m.id)) {
        resultModels.push(m);
      }
    });

    return resultModels;
  }

  // 3. Kie.ai & Requesty Router: Unterstützen keine multimodale Audioübertragung (leiten nur Text weiter)
  if (isKie || isRequesty) {
    return [];
  }

  // 4. Andere Router & Anbieter (OpenRouter, Requesty, Groq, Custom):
  // Untersuche dynamisch den providerModelsCache auf tatsächlich existierende Audio-Modelle!
  if (providerModelsCache) {
    const cachedEntry = providerModelsCache[endpoint.id] || providerModelsCache[epType] || null;
    const allCached = [
      ...(Array.isArray(cachedEntry?.chatModels) ? cachedEntry.chatModels : []),
      ...(Array.isArray(cachedEntry?.voiceModels) ? cachedEntry.voiceModels : []),
      ...(Array.isArray(cachedEntry?.models) ? cachedEntry.models : [])
    ];

    allCached.forEach(m => {
      const id = typeof m === 'string' ? m : (m?.id || m?.value || '');
      if (isAudioCapableModelId(id) && !resultModels.some(r => r.id === id)) {
        const label = (typeof m === 'object' && (m?.name || m?.label)) ? (m.name || m.label) : id;
        resultModels.push({ id, label });
      }
    });
  }

  // Falls das vom Nutzer in Settings hinterlegte defaultModel Audio-fähig ist:
  if (endpoint.defaultModel && isAudioCapableModelId(endpoint.defaultModel)) {
    const defId = endpoint.defaultModel.replace(/^models\//, '');
    if (!resultModels.some(r => r.id === defId)) {
      resultModels.unshift({
        id: defId,
        label: `${defId} (Standard in Einstellungen)`
      });
    }
  }

  // Falls der Endpunkt explizit audio-analysis Capabilities deklariert hat:
  const caps = Array.isArray(endpoint.capabilities) ? endpoint.capabilities : [];
  if (caps.includes('audio-analysis') || caps.includes('audio-understanding')) {
    if (resultModels.length === 0 && endpoint.defaultModel) {
      resultModels.push({
        id: endpoint.defaultModel,
        label: endpoint.defaultModel
      });
    }
  }

  return resultModels;
}

/**
 * Filtert aus allen konfigurierten Endpunkten genau diejenigen heraus,
 * die über einen gültigen API-Schlüssel (oder lokale URL) verfügen
 * UND tatsächlich verifizierte Audio-Modelle besitzen!
 */
export function getAudioAnalysisCapableEndpoints(endpoints = [], providerModelsCache = null) {
  if (!Array.isArray(endpoints)) return [];

  return endpoints.filter((ep) => {
    if (!ep || typeof ep !== 'object') return false;
    const hasKey = Boolean((ep.apiKey && ep.apiKey.trim()) || (ep.key && ep.key.trim()));
    const epUrl = (ep.endpoint || ep.url || '').toLowerCase();
    const isLocal = epUrl.includes('localhost') || epUrl.includes('127.0.0.1');

    if (!hasKey && !isLocal) return false;

    // Nur Endpunkte einbeziehen, die tatsächlich Audio-Modelle anbieten
    const audioModels = getAudioModelsForEndpoint(ep, providerModelsCache);
    return audioModels.length > 0;
  });
}

/**
 * Optimiert Audiodateien für die KI-Analyse:
 * - Komprimierte Formate (MP3, M4A, OGG, AAC) unter 20 MB bleiben zu 100% in voller Länge erhalten.
 * - Große unkomprimierte Studio-Dateien (WAV, FLAC) werden auf 16 kHz Mono heruntergerechnet,
 *   wodurch ein vollständiger 4-5 Minuten Song von 50-80 MB auf schlanke ~6-8 MB schrumpft,
 *   sodass der GANZE Song ohne Abschneiden analysiert werden kann!
 * - Optional kann der Nutzer auf "Schnelle 60s Hörprobe" umschalten.
 */
export async function optimizeAudioForAnalysis(file, { mode = 'full', maxDurationSeconds = 360 } = {}) {
  if (typeof window === 'undefined' || !file) {
    return { file, originalSize: file?.size || 0, optimizedSize: file?.size || 0, isOptimized: false, durationMode: mode };
  }

  const isWavOrFlac = Boolean(file.name?.match(/\.(wav|flac)$/i));
  const isCompressedFormat = Boolean(file.name?.match(/\.(mp3|m4a|ogg|aac|webm)$/i));

  // Wenn bereits komprimiert (MP3 etc.) und unter 20 MB, und Modus 'full':
  // Behalte 100% des Originals in voller Länge!
  if (isCompressedFormat && file.size <= 20 * 1024 * 1024 && mode === 'full') {
    return {
      file,
      originalSize: file.size,
      optimizedSize: file.size,
      isOptimized: false,
      durationMode: 'full'
    };
  }

  try {
    const AudioCtxClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtxClass) {
      return { file, originalSize: file.size, optimizedSize: file.size, isOptimized: false, durationMode: mode };
    }

    const audioCtx = new AudioCtxClass();
    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
    audioCtx.close().catch(() => {});

    // Ziel-Länge:
    // 'snippet': 60 Sekunden
    // 'full': Kompletter Track (bis max 360 Sekunden / 6 Minuten)
    const targetMaxSec = mode === 'snippet' ? 60 : maxDurationSeconds;
    const durationToKeep = Math.min(audioBuffer.duration, targetMaxSec);

    // 16 kHz mono (Standard für Audio-KI): Voller Frequenzgang für Melodien, Drums, Vocals & Beats
    // 16.000 Samples * 2 Bytes * 60s = 1.9 MB pro Minute!
    const targetSampleRate = 16000;
    const numChannels = 1;
    const numFrames = Math.floor(targetSampleRate * durationToKeep);

    const OfflineCtxClass = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!OfflineCtxClass) {
      return { file, originalSize: file.size, optimizedSize: file.size, isOptimized: false, durationMode: mode };
    }

    const offlineCtx = new OfflineCtxClass(numChannels, numFrames, targetSampleRate);
    const source = offlineCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(offlineCtx.destination);
    source.start(0);

    const renderedBuffer = await offlineCtx.startRendering();
    const wavBlob = audioBufferToWavBlob(renderedBuffer);

    const optimizedFile = new File([wavBlob], file.name.replace(/\.[^/.]+$/, '_optimized.wav'), {
      type: 'audio/wav',
      lastModified: Date.now()
    });

    return {
      file: optimizedFile,
      originalSize: file.size,
      optimizedSize: optimizedFile.size,
      duration: durationToKeep,
      totalDuration: audioBuffer.duration,
      isOptimized: true,
      durationMode: mode
    };
  } catch (err) {
    console.warn('[audioAnalysisService] Client-Side Audio-Optimierung Fallback:', err);
    return { file, originalSize: file.size, optimizedSize: file.size, isOptimized: false, durationMode: mode };
  }
}

/**
 * Konvertiert eine Datei (Blob/File) in einen Base64-String (ohne Prefix)
 */
export function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      const base64 = typeof result === 'string' ? result.split(',')[1] : '';
      resolve(base64);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
}

/**
 * Erstellt die System-Instruction für die ausführliche Musik- & Prompt-Analyse
 */
export function buildAudioAnalysisPrompt() {
  return `Du bist ein weltklasse Musikproduzent, Sounddesigner, Audio-Analyst und Prompt-Engineering-Experte für moderne Musik-KIs (wie Suno v3.5/v4, Udio und MusicGen).
Höre dir die beigefügte Audiodatei genau an und analysiere alle musikalischen, harmonischen, klanglichen und rhythmischen Schichten bis ins Detail.

SICHERHEITS-PRÜFUNG:
Falls der Anfrage KEINE Audiodatei beigefügt ist oder du als KI kein Audio empfangen oder dekodieren konntest (z. B. weil ein Proxy-Router den Audioinhalt entfernt hat), ERFINDE AUF KEINEN FALL EINEN SONG!
Antworte in diesem Fall ausschließlich mit:
{"error": "NO_AUDIO_RECEIVED", "message": "Keine Audiodaten empfangen. Das Modell oder der Router unterstützt keine Audioübertragung."}

WICHTIG für den Prompt ("sunoPrompt"):
Der Prompt soll AUSFÜHRLICH, DETAILREICH und PRODUKTIONSREIF sein (ca. 350-500 Zeichen). Vermeide knappe 3-Wort-Prompts!
Er soll folgende Dimensionen nahtlos und kompakt verbinden:
1. Genre-Blend & Subgenres (z. B. "80s Darksynth Synthwave meets Cyberpunk Electro & Retrowave")
2. Tempo, Taktart & Beat-Groove (z. B. "124 BPM, 4/4 driving four-on-the-floor beat, syncopated 16th-note analog bassline with heavy sidechain compression")
3. Präzise Instrumentierung (z. B. "warm Roland Juno saw pads, detuned lead synths, gated-reverb LinnDrum snare, shimmering retro arpeggios, gritty analog saturation")
4. Vocals / Gesangscharakter (z. B. "ethereal breathy female vocals with lush stereo delay" ODER "pure energetic instrumental with vocoder chop hooks")
5. Mix & Raumgefühl (z. B. "wide cinematic stereo field, crisp crystalline highs, punchy mid-range, deep sub-bass 40Hz, polished studio master")

Gib ausschließlich ein valides JSON-Objekt ohne Markdown-Codeblöcke mit genau folgendem Schema zurück:
{
  "genre": "Hauptgenre mit präziser Stilbezeichnung (z. B. Melodic Techno / Deep Progressive House)",
  "subgenres": ["Subgenre 1", "Subgenre 2", "Subgenre 3"],
  "bpm": "Exakte geschätzte BPM (z. B. 126 BPM)",
  "timeSignature": "Taktart (z. B. 4/4)",
  "keySignature": "Tonart (z. B. F# Minor, D Minor, A Major)",
  "energyLevel": "Energie-Level (z. B. Hoch / Treibend, Moderat / Hypnotisch, Chill / Entspannt)",
  "mood": "Atmosphäre & Emotion (z. B. Euphorisch, melancholisch, nächtlich-treibend)",
  "instruments": ["Detail Instrument 1", "Detail Instrument 2", "Detail Instrument 3", "Detail Instrument 4", "Detail Instrument 5"],
  "soundCharacteristics": "Detaillierte Klang- & Mixbeschreibung (z. B. Analoge Filtersweeps, warmer Röhrensound, dynamischer Stereomix, druckvoller Bass)",
  "suggestedTitle": "Ein kreativer, treffender Songtitel",
  "sunoPrompt": "Ausführlicher, professioneller Prompt für Suno v3.5/v4 oder MusicGen (ca. 350-500 Zeichen mit Genre-Blend, BPM, Rhythmus-Groove, Instrumenten, Vocal-Vibe und Sounddesign-Attributen)",
  "detailedStylePrompt": "Strukturierter Multi-Line Prompt:\\n[Genre & Style]: ...\\n[BPM & Rhythm]: ...\\n[Instruments]: ...\\n[Vocals]: ...\\n[Production]: ...",
  "lyricsStructureSuggestions": [
    "[Intro: Atmospheric synth pad swell, low filtered kick heartbeat]",
    "[Verse 1: Driving bassline, crisp punchy drums, intimate vocal presence]",
    "[Pre-Chorus: Rising snare rolls, opening low-pass filter, building tension]",
    "[Chorus: Full explosive drop, soaring lead synth melody, layered vocal harmonies]",
    "[Bridge: Half-time groove, lush reverb wash, melodic guitar/synth solo]",
    "[Chorus: Maximum energy, full driving arrangement]",
    "[Outro: Fading synth arpeggios, echoing kick pulse, atmospheric reverb tail]"
  ]
}`;
}

/**
 * Robuste JSON-Extraktion aus KI-Antworten
 * Unterstützt:
 * 1. Direktes valides JSON
 * 2. Markdown-Fences (```json ... ```)
 * 3. Reparatur von unescaped Newlines und Trailing Commas in {...}
 * 4. Fallback-Extraktion aus strukturiertem Text / Bullet Points, falls die KI Notizen statt JSON ausgibt
 */
export function extractJsonFromText(text) {
  if (!text || typeof text !== 'string') return null;

  // 1. Direktes Parsing versuchen
  try {
    return JSON.parse(text.trim());
  } catch {}

  // 2. Innerhalb von ```json ... ``` suchen
  const fencedMatch = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fencedMatch && fencedMatch[1]) {
    try {
      return JSON.parse(fencedMatch[1].trim());
    } catch {
      const repairedFenced = repairJsonString(fencedMatch[1].trim());
      try {
        return JSON.parse(repairedFenced);
      } catch {}
    }
  }

  // 3. Erstes '{' bis letztes '}' suchen und ggf. reparieren
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const jsonSubstring = text.slice(firstBrace, lastBrace + 1);
    try {
      return JSON.parse(jsonSubstring);
    } catch {
      const repaired = repairJsonString(jsonSubstring);
      try {
        return JSON.parse(repaired);
      } catch {}
    }
  }

  // 4. Intelligente Fallback-Extraktion aus Notizen / Bullet Points
  return extractFromStructuredText(text);
}

function repairJsonString(raw) {
  if (!raw) return '';
  // Trailing Commas vor } oder ] entfernen
  let cleaned = raw.replace(/,\s*([}\]])/g, '$1');
  // Unescaped literal newlines innerhalb von Double-Quotes escapen
  cleaned = cleaned.replace(/"([^"\\]*(?:\\.[^"\\]*)*)"/g, (match) => {
    return match.replace(/\r?\n/g, '\\n');
  });
  return cleaned;
}

function extractFromStructuredText(text) {
  if (!text || typeof text !== 'string') return null;

  const extractField = (patterns) => {
    for (const pat of patterns) {
      const m = text.match(pat);
      if (m && m[1] && m[1].trim()) {
        return m[1].trim().replace(/^["']|["']$/g, '');
      }
    }
    return '';
  };

  const genre = extractField([
    /(?:^|\n)[ \t*-]*(?:Genre|Style|Musikrichtung|Hauptgenre)[:\s]+([^\n\r]+)/i,
    /Genre:\s*([^\n\r]+)/i
  ]);

  const bpm = extractField([
    /(?:^|\n)[ \t*-]*(?:BPM|Tempo|Geschwindigkeit)[:\s]+([^\n\r]+)/i,
    /\b(\d{2,3}\s*BPM)\b/i
  ]);

  const timeSignature = extractField([
    /(?:^|\n)[ \t*-]*(?:Time\s*Signature|Taktart)[:\s]+([^\n\r]+)/i
  ]) || '4/4';

  const keySignature = extractField([
    /(?:^|\n)[ \t*-]*(?:Key(?:\s*Signature)?|Tonart)[:\s]+([^\n\r]+)/i
  ]);

  const energyLevel = extractField([
    /(?:^|\n)[ \t*-]*(?:Energy(?:\s*Level)?|Energie(?:-Level)?)[:\s]+([^\n\r]+)/i
  ]);

  const mood = extractField([
    /(?:^|\n)[ \t*-]*(?:Mood|Atmosphäre|Stimmung|Emotion)[:\s]+([^\n\r]+)/i
  ]);

  const rawInstruments = extractField([
    /(?:^|\n)[ \t*-]*(?:Instruments?|Instrumente|Instrumentierung)[:\s]+([^\n\r]+)/i
  ]);

  const soundCharacteristics = extractField([
    /(?:^|\n)[ \t*-]*(?:Sound(?:\s*Characteristics)?|Klang(?:- & Mixbeschreibung)?|Sounddesign)[:\s]+([^\n\r]+)/i
  ]);

  const suggestedTitle = extractField([
    /(?:^|\n)[ \t*-]*(?:Suggested\s*Title|Title|Songtitel|Titel)[:\s]+([^\n\r]+)/i
  ]) || 'Analysierter Track';

  const sunoPrompt = extractField([
    /(?:^|\n)[ \t*-]*(?:Suno\s*Prompt|Prompt|MusicGen|Style\s*Prompt)[:\s]+([^\n\r]+(?:\n[^\n\r]+)*?)(?=\n\s*(?:\[|Detailed|Lyrics|-|\d+\.)|$)/i
  ]);

  // Wenn weder Genre noch BPM noch Prompt noch Instrumente vorhanden sind, kein musikalischer Text
  if (!genre && !bpm && !sunoPrompt && !rawInstruments) {
    return null;
  }

  let instruments = [];
  if (rawInstruments) {
    instruments = rawInstruments
      .split(/[,;/]| - /)
      .map(i => i.trim().replace(/^[-•*]\s*/, ''))
      .filter(Boolean);
  }
  if (instruments.length === 0) {
    instruments = ['Analog Synthesizers', 'Punchy Drums', 'Bassline', 'Atmospheric Pads'];
  }

  const finalGenre = genre || 'Melodic Electronic Track';
  const finalBpm = bpm ? (bpm.includes('BPM') ? bpm : `${bpm} BPM`) : '124 BPM';

  const generatedPrompt = sunoPrompt || [
    finalGenre,
    finalBpm,
    timeSignature,
    instruments.slice(0, 4).join(', '),
    mood ? `${mood} vibe` : 'energetic polished groove',
    'modern studio production'
  ].filter(Boolean).join(', ');

  const detailedStyle = `[Genre & Style]: ${finalGenre}\n[BPM & Rhythm]: ${finalBpm}, ${timeSignature}\n[Instruments]: ${instruments.join(', ')}\n[Production]: ${soundCharacteristics || 'Warm analog master, wide dynamic stereo field'}`;

  return {
    genre: finalGenre,
    subgenres: [finalGenre],
    bpm: finalBpm,
    timeSignature,
    keySignature: keySignature || 'D Minor',
    energyLevel: energyLevel || 'Moderat / Treibend',
    mood: mood || 'Atmosphärisch & treibend',
    instruments,
    soundCharacteristics: soundCharacteristics || 'Dynamischer Stereomix mit analogem Charakter',
    suggestedTitle,
    sunoPrompt: generatedPrompt,
    detailedStylePrompt: detailedStyle,
    lyricsStructureSuggestions: [
      '[Intro: Atmospheric synth pad swell, low filtered kick heartbeat]',
      '[Verse 1: Driving bassline, crisp punchy drums, intimate vocal presence]',
      '[Chorus: Full explosive drop, soaring lead synth melody, layered harmonies]',
      '[Outro: Fading synth arpeggios, echoing kick pulse, atmospheric reverb tail]'
    ]
  };
}

/**
 * Führt die Musik-Analyse mit dem Audio-fähigen Modell durch.
 */
export async function analyzeAudioTrack({
  audioFile,
  endpointConfig,
  model,
  analysisMode = 'full',
  onProgress = null,
  signal = null
}) {
  if (!audioFile) {
    throw new Error(i18nT('services.audioAnalysis.noFileProvided'));
  }
  if (!endpointConfig) {
    throw new Error(i18nT('services.audioAnalysis.noValidEndpoint'));
  }

  const apiKey = (endpointConfig.apiKey || endpointConfig.key || '').trim();
  if (!apiKey) {
    throw new Error(i18nT('services.audioAnalysis.noValidApiKey'));
  }

  onProgress?.({ step: 1, percent: 15, message: 'Audiodatei wird vorbereitet und optimiert...' });

  const {
    file: processedFile,
    isOptimized,
    originalSize,
    optimizedSize,
    duration
  } = await optimizeAudioForAnalysis(audioFile, { mode: analysisMode, maxDurationSeconds: 360 });

  if (signal?.aborted) {
    throw new Error(i18nT('services.audioAnalysis.aborted'));
  }

  const mimeType = processedFile.type || (processedFile.name?.endsWith('.mp3') ? 'audio/mp3' : 'audio/wav');
  const base64Data = await fileToBase64(processedFile);

  if (signal?.aborted) {
    throw new Error(i18nT('services.audioAnalysis.aborted'));
  }

  onProgress?.({
    step: 2,
    percent: 45,
    message: isOptimized
      ? `Optimiert (${(originalSize / (1024*1024)).toFixed(1)} MB ➔ ${(optimizedSize / (1024*1024)).toFixed(1)} MB, ${Math.round(duration || 60)}s). Harmonien & Rhythmus werden analysiert...`
      : 'Harmonien, Rhythmus & Klangspektrum werden analysiert...'
  });

  const rawModel = (model || endpointConfig.defaultModel || 'gemini-3.8-flash').trim();
  const cleanModel = rawModel.replace(/^models\//, '');
  const targetUrl = (endpointConfig.endpoint || endpointConfig.url || '').trim();
  const epType = (endpointConfig.type || '').toLowerCase();
  const epId = (endpointConfig.id || '').toLowerCase();

  const isGemini = epType === 'gemini' || epId.includes('gemini') || targetUrl.includes('generativelanguage.googleapis.com') || (targetUrl.includes('google') && !targetUrl.includes('openai'));

  const systemInstruction = buildAudioAnalysisPrompt();
  let rawResponseText = '';

  onProgress?.({ step: 3, percent: 70, message: 'Musikrichtung, Instrumente & detaillierter Prompt werden berechnet...' });

  // =========================================================================
  // FALL A: Google Gemini Direct (Interactions API / generateContent)
  // =========================================================================
  if (isGemini) {
    let activeModel = cleanModel;
    // Automatische Migration veralteter Modelle (2.0 und 2.5 wurden von Google für neue Requests abgeschaltet)
    if (activeModel.includes('2.0') || activeModel.includes('2.5') || activeModel.includes('1.5')) {
      activeModel = 'gemini-3.8-flash';
    }

    const baseGeminiUrl = (targetUrl && !targetUrl.includes('openai')) 
      ? targetUrl.replace(/\/+$/, '') 
      : 'https://generativelanguage.googleapis.com';
    const finalBase = baseGeminiUrl.includes('/v1beta') ? baseGeminiUrl : `${baseGeminiUrl}/v1beta`;

    let res;
    let usedInteractions = false;

    // 1. ZUERST: Google empfohlene modern Interactions API probieren
    const interactionsUrl = `${finalBase}/interactions?key=${apiKey}`;
    const interactionsPayload = {
      model: activeModel,
      input: [
        {
          type: 'audio',
          data: base64Data,
          mime_type: mimeType
        },
        {
          type: 'text',
          text: `${systemInstruction}\n\nAnalysiere diese Musikaufnahme und antworte ausschließlich mit dem geforderten JSON-Objekt. Beginne deine Antwort direkt mit { ohne einleitende Worte, Notizen oder Markdown-Codeblöcke.`
        }
      ],
      generation_config: {
        temperature: 0.35,
        thinking_level: 'low'
      }
    };

    try {
      res = await fetch(interactionsUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify(interactionsPayload),
        signal
      });

      if (res.ok) {
        usedInteractions = true;
      }
    } catch (e) {
      if (signal?.aborted) throw new Error(i18nT('services.audioAnalysis.aborted'));
      // Bei Netzwerk- oder CORS-Fehler weiter zum generateContent Fallback
    }

    // 2. FALLBACK: Klassische generateContent API mit Retry-Schleife bei 503
    if (!res || !res.ok) {
      const geminiUrl = `${finalBase}/models/${activeModel}:generateContent?key=${apiKey}`;
      const payload = {
        system_instruction: {
          parts: [{ text: systemInstruction }]
        },
        contents: [
          {
            role: 'user',
            parts: [
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Data
                }
              },
              {
                text: 'Analysiere diese Musikaufnahme und antworte ausschließlich mit dem geforderten JSON-Objekt. Beginne deine Antwort direkt mit { ohne einleitende Worte, Notizen oder Markdown-Codeblöcke.'
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.35,
          response_mime_type: 'application/json'
        }
      };

      let attempts = 0;
      const maxAttempts = 3;

      while (attempts < maxAttempts) {
        attempts++;
        try {
          res = await fetch(geminiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            signal
          });
        } catch (netErr) {
          if (signal?.aborted) throw new Error(i18nT('services.audioAnalysis.aborted'));
          // CORS Fallback in Browser über Vite dev proxy /api/chat
          if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
            res = await fetch('/api/chat', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-api-endpoint': geminiUrl
              },
              body: JSON.stringify(payload),
              signal
            });
          } else {
            throw netErr;
          }
        }

        // Falls 503 (Temporary Demand Spike): Warten und Neuversuch
        if (res.status === 503 && attempts < maxAttempts) {
          onProgress?.({
            step: 3,
            percent: 70 + attempts * 6,
            message: `Google meldet temporäre Auslastung (503) – Neuversuch in Kürze (${attempts}/${maxAttempts})...`
          });
          await new Promise(r => setTimeout(r, 2000 * attempts));
          continue;
        }

        // Falls nach Neuversuchen immer noch 503: Wechsel auf Gemini 3.6 Flash
        if (res.status === 503 && attempts >= maxAttempts) {
          onProgress?.({
            step: 3,
            percent: 88,
            message: i18nT('services.audioAnalysis.connectingGemini36')
          });
          const stableUrl = `${finalBase}/models/gemini-3.6-flash:generateContent?key=${apiKey}`;
          await new Promise(r => setTimeout(r, 1200));
          try {
            res = await fetch(stableUrl, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload),
              signal
            });
          } catch (stableErr) {
            if (signal?.aborted) throw new Error(i18nT('services.audioAnalysis.aborted'));
          }
        }

        break;
      }
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      let parsedErr = errText;
      try {
        const errJson = JSON.parse(errText);
        parsedErr = errJson.error?.message || errJson.message || errText;
      } catch {}
      throw new Error(i18nT('services.audioAnalysis.geminiError', { status: res.status, error: parsedErr }));
    }

    const data = await res.json();
    if (data.error) {
      throw new Error(i18nT('services.audioAnalysis.geminiApiError', { error: data.error.message || JSON.stringify(data.error) }));
    }

    // Antworttext extrahieren (Interactions API oder classic generateContent)
    if (usedInteractions) {
      rawResponseText = data.output_text || '';
      if (!rawResponseText && Array.isArray(data.steps)) {
        for (const step of data.steps) {
          if (step.type === 'model_output' && Array.isArray(step.content)) {
            const textPart = step.content.find(c => c.type === 'text');
            if (textPart?.text) {
              rawResponseText = textPart.text;
              break;
            }
          }
        }
      }
    } else {
      rawResponseText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    if (!rawResponseText) {
      const finishReason = data.candidates?.[0]?.finishReason || data.status;
      throw new Error(i18nT('services.audioAnalysis.geminiNoText', { reason: finishReason || i18nT('services.audioAnalysis.unknownReason') }));
    }
  }
  // =========================================================================
  // FALL B: Universeller OpenAI-kompatibler Audio-Router & Direct Provider
  // (Unterstützt Kie.ai, OpenRouter, Requesty, OpenAI Direct, Custom Endpoints etc.)
  // =========================================================================
  else {
    let requestEndpoint = targetUrl;
    let activeModel = cleanModel || 'qwen2-audio-instruct';

    // Intelligente Route- & Modell-Auflösung für Kie.ai
    const isKie = epType === 'kie' || epId.includes('kie') || targetUrl.includes('kie.ai');
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    };

    if (isKie) {
      const mLower = cleanModel.toLowerCase();
      if (mLower.includes('gemini')) {
        requestEndpoint = 'https://api.kie.ai/gemini-3-6-flash-openai/v1/chat/completions';
        activeModel = 'gemini-3-6-flash-openai';
      } else if (mLower.includes('gpt-5') || mLower === 'gpt-5-2') {
        requestEndpoint = 'https://api.kie.ai/gpt-5-2/v1/chat/completions';
        activeModel = 'gpt-5-2';
      } else if (mLower.includes('terra') || mLower.includes('sol') || mLower.startsWith('gpt-6')) {
        requestEndpoint = 'https://api.kie.ai/codex/v1/responses';
      } else if (mLower.includes('claude')) {
        requestEndpoint = 'https://api.kie.ai/claude/v1/messages';
        headers['anthropic-version'] = '2023-06-01';
        headers['x-api-key'] = apiKey;
      }
    } else if (!requestEndpoint) {
      requestEndpoint = 'https://api.openai.com/v1/chat/completions';
    } else {
      requestEndpoint = requestEndpoint.replace(/\/+$/, '');
      if (!requestEndpoint.endsWith('/chat/completions') && !requestEndpoint.includes('/models') && !requestEndpoint.includes('/audio') && !requestEndpoint.includes('/responses') && !requestEndpoint.includes('/messages')) {
        requestEndpoint = `${requestEndpoint}/chat/completions`;
      }
    }

    const audioFormat = mimeType.includes('wav') ? 'wav' : 'mp3';

    const buildPayload = (useAudioUrl = false) => {
      const audioContent = useAudioUrl
        ? {
            type: 'audio_url',
            audio_url: {
              url: `data:${mimeType};base64,${base64Data}`
            }
          }
        : {
            type: 'input_audio',
            input_audio: {
              data: base64Data,
              format: audioFormat
            }
          };

      const messagesList = [
        {
          role: 'system',
          content: systemInstruction
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: 'Analysiere diese Musikaufnahme und erstelle die detaillierte Musikanalyse und den Prompt im geforderten JSON-Format. Beginne deine Antwort direkt mit { ohne Markdown-Codeblöcke.'
            },
            audioContent
          ]
        }
      ];

      return {
        model: activeModel,
        messages: messagesList,
        input: messagesList,
        temperature: 0.35
      };
    };

    if (targetUrl.includes('openrouter.ai')) {
      headers['HTTP-Referer'] = 'https://vibecoding.local';
      headers['X-Title'] = 'MusicStudio Audio Analysis';
    }

    let payload = buildPayload(false);
    let res;

    try {
      res = await fetch(requestEndpoint, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal
      });
    } catch (netErr) {
      if (signal?.aborted) throw new Error(i18nT('services.audioAnalysis.aborted'));
      // Browser Proxy Fallback bei CORS-Problemen
      if (typeof window !== 'undefined' && window.location.protocol.startsWith('http')) {
        res = await fetch('/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-api-endpoint': requestEndpoint,
            'Authorization': `Bearer ${apiKey}`
          },
          body: JSON.stringify(payload),
          signal
        });
      } else {
        throw netErr;
      }
    }

    // Falls 400 Bad Request mit Fehlermeldung bezüglich input_audio / Audio-Format:
    // Einmaliger automatischer Fallback auf type: 'audio_url' mit Data-URI
    if (!res.ok && res.status === 400) {
      const errPeek = await res.clone().text().catch(() => '');
      if (
        errPeek.includes('input_audio') ||
        errPeek.includes('audio_url') ||
        errPeek.includes('format') ||
        errPeek.includes('unsupported content')
      ) {
        onProgress?.({
          step: 3,
          percent: 85,
          message: 'Protokoll-Anpassung: Sende Audio im Data-URL Format...'
        });
        const altPayload = buildPayload(true);
        try {
          res = await fetch(requestEndpoint, {
            method: 'POST',
            headers,
            body: JSON.stringify(altPayload),
            signal
          });
        } catch (retryErr) {
          if (signal?.aborted) throw new Error(i18nT('services.audioAnalysis.aborted'));
        }
      }
    }

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      let parsedErr = errText;
      try {
        const errJson = JSON.parse(errText);
        parsedErr = errJson.error?.message || errJson.message || errJson.msg || errText;
      } catch {}
      throw new Error(i18nT('services.audioAnalysis.providerError', { provider: endpointConfig.name || i18nT('services.audioAnalysis.providerFallbackName'), status: res.status, error: parsedErr || res.statusText }));
    }

    // Antwort robust parsen (JSON oder SSE stream)
    const rawText = await res.text().catch(() => '');
    let data = null;
    try {
      data = JSON.parse(rawText);
    } catch {
      // Falls Server im SSE-Stream-Format (data: {...}) antwortet:
      if (rawText.includes('data:')) {
        const lines = rawText.split('\n');
        for (const line of lines) {
          const trimmedLine = line.trim();
          if (trimmedLine.startsWith('data:')) {
            try {
              const parsedChunk = JSON.parse(trimmedLine.slice(5).trim());
              if (parsedChunk.error || parsedChunk.type === 'error') {
                data = parsedChunk;
                break;
              }
              if (parsedChunk.choices || parsedChunk.message || parsedChunk.output) {
                data = parsedChunk;
              }
            } catch {}
          }
        }
      }
    }

    // 1. Kie.ai / Router Fehlercode im JSON-Body (bei HTTP 200)
    if (data && typeof data.code === 'number' && data.code !== 200 && data.code !== 0) {
      const errMsg = data.msg || data.message || JSON.stringify(data);
      throw new Error(i18nT('services.audioAnalysis.providerCodeError', { provider: endpointConfig.name || i18nT('services.audioAnalysis.providerFallbackName'), code: data.code, error: errMsg }));
    }

    // 2. OpenAI / Standard-Fehler
    if (data?.error || data?.type === 'error') {
      const errMsg = data.error?.message || data.error?.msg || data.message || data.msg || JSON.stringify(data);
      throw new Error(i18nT('services.audioAnalysis.providerMsgError', { provider: endpointConfig.name || i18nT('services.audioAnalysis.providerFallbackName'), error: errMsg }));
    }

    // 3. Antworttext aus allen gängigen Formaten extrahieren
    const choices = data?.choices || data?.data?.choices || data?.result?.choices;
    if (Array.isArray(choices) && choices.length > 0) {
      const first = choices[0];
      const msg = first?.message;
      if (typeof msg?.content === 'string' && msg.content.trim()) {
        rawResponseText = msg.content;
      } else if (Array.isArray(msg?.content)) {
        rawResponseText = msg.content.map(p => (typeof p === 'string' ? p : p?.text || '')).join('');
      } else if (typeof msg?.reasoning_content === 'string' && msg.reasoning_content.trim()) {
        rawResponseText = msg.reasoning_content;
      } else if (typeof first?.text === 'string' && first.text.trim()) {
        rawResponseText = first.text;
      } else if (msg?.refusal) {
        throw new Error(i18nT('services.audioAnalysis.providerRefused', { provider: endpointConfig.name || i18nT('services.audioAnalysis.providerFallbackName'), reason: msg.refusal }));
      }
    }

    if (!rawResponseText) {
      rawResponseText =
        (typeof data?.data?.content === 'string' ? data.data.content : '') ||
        (typeof data?.output === 'string' ? data.output : '') ||
        (typeof data?.response === 'string' ? data.response : '') ||
        (typeof data?.data === 'string' ? data.data : '') ||
        '';
    }

    if (!rawResponseText) {
      const serverHint = data?.msg || data?.message || (data ? JSON.stringify(data).slice(0, 180) : rawText.slice(0, 180));
      throw new Error(
        `Der Anbieter ${endpointConfig.name || ''} (${activeModel}) lieferte keinen Textinhalt. Server-Meldung: ${serverHint}`
      );
    }
  }

  onProgress?.({ step: 4, percent: 100, message: i18nT('services.audioAnalysis.analysisCompleted') });

  const parsed = extractJsonFromText(rawResponseText);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error(
      `Die KI hat geantwortet, aber kein gültiges Musik-JSON zurückgegeben. Antwortauszug: "${rawResponseText.slice(0, 180)}..."`
    );
  }

  if (parsed.error === 'NO_AUDIO_RECEIVED' || parsed.error) {
    const errorMsg = parsed.message || parsed.error;
    throw new Error(
      `Keine Audiodaten empfangen: ${errorMsg}. Der gewählte Proxy-Router (${endpointConfig.name || 'Endpunkt'}) hat die Audiodatei nicht an das Modell weitergeleitet. Bitte wähle Google Gemini Direkt (gemini-3.6-flash) für native Audio-Analyse.`
    );
  }

  return {
    ...parsed,
    fileName: audioFile.name,
    fileSize: audioFile.size,
    analyzedAt: new Date().toISOString()
  };
}

// ========================================================
// 4. Persistente Speicherung für Gescannte Lieder (IndexedDB)
// ========================================================

const SCANS_DB_NAME = 'Byokspace_AudioScansDB_v1';
const SCANS_DB_VERSION = 1;
const STORE_SCANS = 'scanned_songs';
const FALLBACK_STORAGE_KEY = 'byokspace_scanned_songs_fallback';

let scansDbPromise = null;

function getLocalStorage() {
  if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  if (typeof localStorage !== 'undefined') return localStorage;
  return null;
}

function getScansDB() {
  if (typeof window === 'undefined' || !window.indexedDB) {
    throw new Error('IndexedDB wird nicht unterstützt');
  }

  if (scansDbPromise) return scansDbPromise;

  scansDbPromise = new Promise((resolve, reject) => {
    const req = window.indexedDB.open(SCANS_DB_NAME, SCANS_DB_VERSION);

    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_SCANS)) {
        const store = db.createObjectStore(STORE_SCANS, { keyPath: 'id' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      scansDbPromise = null;
      console.error('[audioAnalysisService] IndexedDB Fehler:', req.error);
      reject(req.error);
    };
  });

  return scansDbPromise;
}

/**
 * Speichert ein gescanntes Lied inklusive Prompt und Metadaten in IndexedDB
 */
export async function saveScannedSongToDB(scanData) {
  try {
    const db = await getScansDB();
    const itemToSave = {
      id: scanData.id || `scan_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      fileName: scanData.fileName || 'track.mp3',
      fileSize: scanData.fileSize || 0,
      fileType: scanData.fileType || 'audio/mpeg',
      audioBlob: scanData.audioBlob || null,
      createdAt: scanData.createdAt || Date.now(),
      model: scanData.model || '',
      endpointId: scanData.endpointId || '',
      endpointName: scanData.endpointName || '',
      analysisMode: scanData.analysisMode || 'full',
      suggestedTitle: scanData.suggestedTitle || scanData.fileName || 'Analyzed Track',
      genre: scanData.genre || 'Electronic',
      subgenres: Array.isArray(scanData.subgenres) ? scanData.subgenres : [],
      bpm: scanData.bpm || '',
      keySignature: scanData.keySignature || '',
      timeSignature: scanData.timeSignature || '',
      mood: scanData.mood || '',
      energyLevel: scanData.energyLevel || '',
      instruments: Array.isArray(scanData.instruments) ? scanData.instruments : [],
      soundCharacteristics: scanData.soundCharacteristics || '',
      sunoPrompt: scanData.sunoPrompt || '',
      detailedStylePrompt: scanData.detailedStylePrompt || '',
      lyricsStructureSuggestions: Array.isArray(scanData.lyricsStructureSuggestions) ? scanData.lyricsStructureSuggestions : []
    };

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SCANS, 'readwrite');
      const store = tx.objectStore(STORE_SCANS);
      const req = store.put(itemToSave);
      req.onsuccess = () => {
        resolve({
          ...itemToSave,
          audioUrl: (itemToSave.audioBlob && typeof URL !== 'undefined' && URL.createObjectURL)
            ? URL.createObjectURL(itemToSave.audioBlob)
            : null
        });
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback auf localStorage für Metadaten falls IndexedDB nicht verfügbar
    try {
      const storage = getLocalStorage();
      if (!storage) return null;
      const existing = JSON.parse(storage.getItem(FALLBACK_STORAGE_KEY) || '[]');
      const fallbackItem = {
        ...scanData,
        audioBlob: null,
        id: scanData.id || `scan_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        createdAt: scanData.createdAt || Date.now()
      };
      storage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify([fallbackItem, ...existing].slice(0, 50)));
      return fallbackItem;
    } catch {
      return null;
    }
  }
}

/**
 * Ruft alle gespeicherten gescannten Lieder sortiert nach Datum (neueste zuerst) ab
 */
export async function getStoredScannedSongs() {
  try {
    const db = await getScansDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SCANS, 'readonly');
      const store = tx.objectStore(STORE_SCANS);
      const req = store.getAll();
      req.onsuccess = () => {
        const list = req.result || [];
        const formatted = list.map(item => ({
          ...item,
          audioUrl: (item.audioBlob && typeof URL !== 'undefined' && URL.createObjectURL)
            ? URL.createObjectURL(item.audioBlob)
            : (item.audioUrl || null)
        })).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        resolve(formatted);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const storage = getLocalStorage();
      if (!storage) return [];
      const list = JSON.parse(storage.getItem(FALLBACK_STORAGE_KEY) || '[]');
      return list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    } catch {
      return [];
    }
  }
}

/**
 * Löscht ein einzelnes gescanntes Lied anhand seiner ID
 */
export async function deleteScannedSongFromDB(id) {
  try {
    const db = await getScansDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SCANS, 'readwrite');
      const store = tx.objectStore(STORE_SCANS);
      const req = store.delete(id);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const storage = getLocalStorage();
      if (!storage) return false;
      const existing = JSON.parse(storage.getItem(FALLBACK_STORAGE_KEY) || '[]');
      storage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(existing.filter(item => item.id !== id)));
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Löscht alle gespeicherten gescannten Lieder
 */
export async function clearAllScannedSongsFromDB() {
  try {
    const db = await getScansDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_SCANS, 'readwrite');
      const store = tx.objectStore(STORE_SCANS);
      const req = store.clear();
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch {
    try {
      const storage = getLocalStorage();
      if (!storage) return false;
      storage.removeItem(FALLBACK_STORAGE_KEY);
      return true;
    } catch {
      return false;
    }
  }
}
