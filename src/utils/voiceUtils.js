/**
 * voiceUtils.js - Modulares Audio- & Voice-Toolkit für Byokspace
 * Bietet Web Speech API, MediaRecorder, Voice Cloning, Whisper STT und Cloud TTS
 */

import { t as i18nT } from '../i18n/index.js';

const VOICE_DB_NAME = 'Byokspace_VoiceDB_v1';
const LEGACY_VOICE_DB_NAME = 'Mosaicoder_VoiceDB_v1';
const VOICE_DB_VERSION = 1;
const STORE_CLONES = 'cloned_voices';
const STORE_HISTORY = 'voice_history';

// ==========================================
// Modell-Referenzen & Kompatibilität
// ==========================================

export const COMPATIBLE_TTS_MODELS = [
  { id: 'elevenlabs/text-to-speech-multilingual-v2', name: 'ElevenLabs Multilingual v2', provider: 'elevenlabs', get desc() { return i18nT('services.voice.ttsModels.elevenMultilingualDesc'); } },
  { id: 'elevenlabs/text-to-speech-turbo-2-5', name: 'ElevenLabs Turbo 2.5', provider: 'elevenlabs', get desc() { return i18nT('services.voice.ttsModels.elevenTurboDesc'); } },
  { id: 'elevenlabs/text-to-dialogue-v3', name: 'ElevenLabs Eleven V3 Dialogue', provider: 'elevenlabs', get desc() { return i18nT('services.voice.ttsModels.elevenDialogueDesc'); } },
  { id: 'google/gemini-3-1-flash-tts', name: 'Google Gemini 3.1 Flash TTS', provider: 'google', get desc() { return i18nT('services.voice.ttsModels.geminiTtsDesc'); } },
  { id: 'tts-1', name: 'OpenAI tts-1 (Standard & Schnell)', provider: 'openai', get desc() { return i18nT('services.voice.ttsModels.openaiTts1Desc'); } },
  { id: 'tts-1-hd', name: 'OpenAI tts-1-hd (High Definition)', provider: 'openai', get desc() { return i18nT('services.voice.ttsModels.openaiTts1HdDesc'); } },
  { id: 'eleven_multilingual_v2', name: 'ElevenLabs Multilingual v2 (Legacy ID)', provider: 'elevenlabs', get desc() { return i18nT('services.voice.ttsModels.elevenMultilingualDesc'); } },
  { id: 'eleven_turbo_v2_5', name: 'ElevenLabs Turbo v2.5 (Legacy ID)', provider: 'elevenlabs', get desc() { return i18nT('services.voice.ttsModels.elevenTurboDesc'); } },
  { id: 'eleven_flash_v2_5', name: 'ElevenLabs Flash v2.5 (Legacy ID)', provider: 'elevenlabs', get desc() { return i18nT('services.voice.ttsModels.elevenFlashDesc'); } }
];

export const COMPATIBLE_STT_MODELS = [
  { id: 'whisper-1', name: 'OpenAI Whisper-1', provider: 'openai', endpoint: 'https://api.openai.com/v1/audio/transcriptions', get desc() { return i18nT('services.voice.sttModels.whisper1Desc'); } },
  { id: 'nvidia/nemotron-3-5-transcribe', name: 'NVIDIA Nemotron 3.5 Transcribe', provider: 'nvidia', endpoint: 'https://api.kie.ai/openai/v1/audio/transcriptions', get desc() { return i18nT('services.voice.sttModels.nemotronDesc'); } },
  { id: 'whisper-large-v3', name: 'Groq Whisper Large v3', provider: 'groq', endpoint: 'https://api.groq.com/openai/v1/audio/transcriptions', get desc() { return i18nT('services.voice.sttModels.groqWhisperDesc'); } },
  { id: 'whisper-large-v3-turbo', name: 'Groq Whisper Large v3 Turbo', provider: 'groq', endpoint: 'https://api.groq.com/openai/v1/audio/transcriptions', get desc() { return i18nT('services.voice.sttModels.groqWhisperTurboDesc'); } },
  { id: 'distil-whisper-large-v3-en', name: 'Groq Distil-Whisper (Englisch)', provider: 'groq', endpoint: 'https://api.groq.com/openai/v1/audio/transcriptions', get desc() { return i18nT('services.voice.sttModels.distilWhisperEnDesc'); } }
];

export const SUPPORTED_STT_LANGUAGES = [
  // Deutschsprachig & Mitteleuropa
  { value: 'de-DE', get label() { return i18nT('services.voice.sttLanguages.de-DE'); }, sublabel: 'de-DE' },
  { value: 'de-AT', get label() { return i18nT('services.voice.sttLanguages.de-AT'); }, sublabel: 'de-AT' },
  { value: 'de-CH', get label() { return i18nT('services.voice.sttLanguages.de-CH'); }, sublabel: 'de-CH' },
  { value: 'de-LU', get label() { return i18nT('services.voice.sttLanguages.de-LU'); }, sublabel: 'de-LU' },
  { value: 'de-BE', get label() { return i18nT('services.voice.sttLanguages.de-BE'); }, sublabel: 'de-BE' },
  { value: 'de-LI', get label() { return i18nT('services.voice.sttLanguages.de-LI'); }, sublabel: 'de-LI' },

  // Englischsprachig
  { value: 'en-US', get label() { return i18nT('services.voice.sttLanguages.en-US'); }, sublabel: 'en-US' },
  { value: 'en-GB', get label() { return i18nT('services.voice.sttLanguages.en-GB'); }, sublabel: 'en-GB' },
  { value: 'en-AU', get label() { return i18nT('services.voice.sttLanguages.en-AU'); }, sublabel: 'en-AU' },
  { value: 'en-CA', get label() { return i18nT('services.voice.sttLanguages.en-CA'); }, sublabel: 'en-CA' },
  { value: 'en-IE', get label() { return i18nT('services.voice.sttLanguages.en-IE'); }, sublabel: 'en-IE' },
  { value: 'en-NZ', get label() { return i18nT('services.voice.sttLanguages.en-NZ'); }, sublabel: 'en-NZ' },
  { value: 'en-ZA', get label() { return i18nT('services.voice.sttLanguages.en-ZA'); }, sublabel: 'en-ZA' },
  { value: 'en-IN', get label() { return i18nT('services.voice.sttLanguages.en-IN'); }, sublabel: 'en-IN' },
  { value: 'en-SG', get label() { return i18nT('services.voice.sttLanguages.en-SG'); }, sublabel: 'en-SG' },
  { value: 'en-PH', get label() { return i18nT('services.voice.sttLanguages.en-PH'); }, sublabel: 'en-PH' },

  // Spanischsprachig
  { value: 'es-ES', get label() { return i18nT('services.voice.sttLanguages.es-ES'); }, sublabel: 'es-ES' },
  { value: 'es-MX', get label() { return i18nT('services.voice.sttLanguages.es-MX'); }, sublabel: 'es-MX' },
  { value: 'es-US', get label() { return i18nT('services.voice.sttLanguages.es-US'); }, sublabel: 'es-US' },
  { value: 'es-AR', get label() { return i18nT('services.voice.sttLanguages.es-AR'); }, sublabel: 'es-AR' },
  { value: 'es-CO', get label() { return i18nT('services.voice.sttLanguages.es-CO'); }, sublabel: 'es-CO' },
  { value: 'es-CL', get label() { return i18nT('services.voice.sttLanguages.es-CL'); }, sublabel: 'es-CL' },
  { value: 'es-PE', get label() { return i18nT('services.voice.sttLanguages.es-PE'); }, sublabel: 'es-PE' },

  // Französischsprachig
  { value: 'fr-FR', get label() { return i18nT('services.voice.sttLanguages.fr-FR'); }, sublabel: 'fr-FR' },
  { value: 'fr-CA', get label() { return i18nT('services.voice.sttLanguages.fr-CA'); }, sublabel: 'fr-CA' },
  { value: 'fr-CH', get label() { return i18nT('services.voice.sttLanguages.fr-CH'); }, sublabel: 'fr-CH' },
  { value: 'fr-BE', get label() { return i18nT('services.voice.sttLanguages.fr-BE'); }, sublabel: 'fr-BE' },

  // Italienisch & Iberisch
  { value: 'it-IT', get label() { return i18nT('services.voice.sttLanguages.it-IT'); }, sublabel: 'it-IT' },
  { value: 'it-CH', get label() { return i18nT('services.voice.sttLanguages.it-CH'); }, sublabel: 'it-CH' },
  { value: 'pt-PT', get label() { return i18nT('services.voice.sttLanguages.pt-PT'); }, sublabel: 'pt-PT' },
  { value: 'pt-BR', get label() { return i18nT('services.voice.sttLanguages.pt-BR'); }, sublabel: 'pt-BR' },
  { value: 'ca-ES', get label() { return i18nT('services.voice.sttLanguages.ca-ES'); }, sublabel: 'ca-ES' },
  { value: 'gl-ES', get label() { return i18nT('services.voice.sttLanguages.gl-ES'); }, sublabel: 'gl-ES' },
  { value: 'eu-ES', get label() { return i18nT('services.voice.sttLanguages.eu-ES'); }, sublabel: 'eu-ES' },

  // Benelux & Skandinavien
  { value: 'nl-NL', get label() { return i18nT('services.voice.sttLanguages.nl-NL'); }, sublabel: 'nl-NL' },
  { value: 'nl-BE', get label() { return i18nT('services.voice.sttLanguages.nl-BE'); }, sublabel: 'nl-BE' },
  { value: 'sv-SE', get label() { return i18nT('services.voice.sttLanguages.sv-SE'); }, sublabel: 'sv-SE' },
  { value: 'da-DK', get label() { return i18nT('services.voice.sttLanguages.da-DK'); }, sublabel: 'da-DK' },
  { value: 'no-NO', get label() { return i18nT('services.voice.sttLanguages.no-NO'); }, sublabel: 'no-NO' },
  { value: 'fi-FI', get label() { return i18nT('services.voice.sttLanguages.fi-FI'); }, sublabel: 'fi-FI' },
  { value: 'is-IS', get label() { return i18nT('services.voice.sttLanguages.is-IS'); }, sublabel: 'is-IS' },

  // Ost- & Südosteuropa
  { value: 'pl-PL', get label() { return i18nT('services.voice.sttLanguages.pl-PL'); }, sublabel: 'pl-PL' },
  { value: 'uk-UA', get label() { return i18nT('services.voice.sttLanguages.uk-UA'); }, sublabel: 'uk-UA' },
  { value: 'ru-RU', get label() { return i18nT('services.voice.sttLanguages.ru-RU'); }, sublabel: 'ru-RU' },
  { value: 'tr-TR', get label() { return i18nT('services.voice.sttLanguages.tr-TR'); }, sublabel: 'tr-TR' },
  { value: 'cs-CZ', get label() { return i18nT('services.voice.sttLanguages.cs-CZ'); }, sublabel: 'cs-CZ' },
  { value: 'sk-SK', get label() { return i18nT('services.voice.sttLanguages.sk-SK'); }, sublabel: 'sk-SK' },
  { value: 'hu-HU', get label() { return i18nT('services.voice.sttLanguages.hu-HU'); }, sublabel: 'hu-HU' },
  { value: 'ro-RO', get label() { return i18nT('services.voice.sttLanguages.ro-RO'); }, sublabel: 'ro-RO' },
  { value: 'bg-BG', get label() { return i18nT('services.voice.sttLanguages.bg-BG'); }, sublabel: 'bg-BG' },
  { value: 'el-GR', get label() { return i18nT('services.voice.sttLanguages.el-GR'); }, sublabel: 'el-GR' },
  { value: 'hr-HR', get label() { return i18nT('services.voice.sttLanguages.hr-HR'); }, sublabel: 'hr-HR' },
  { value: 'sr-RS', get label() { return i18nT('services.voice.sttLanguages.sr-RS'); }, sublabel: 'sr-RS' },
  { value: 'sl-SI', get label() { return i18nT('services.voice.sttLanguages.sl-SI'); }, sublabel: 'sl-SI' },
  { value: 'bs-BA', get label() { return i18nT('services.voice.sttLanguages.bs-BA'); }, sublabel: 'bs-BA' },
  { value: 'mk-MK', get label() { return i18nT('services.voice.sttLanguages.mk-MK'); }, sublabel: 'mk-MK' },
  { value: 'sq-AL', get label() { return i18nT('services.voice.sttLanguages.sq-AL'); }, sublabel: 'sq-AL' },

  // Baltikum
  { value: 'et-EE', get label() { return i18nT('services.voice.sttLanguages.et-EE'); }, sublabel: 'et-EE' },
  { value: 'lv-LV', get label() { return i18nT('services.voice.sttLanguages.lv-LV'); }, sublabel: 'lv-LV' },
  { value: 'lt-LT', get label() { return i18nT('services.voice.sttLanguages.lt-LT'); }, sublabel: 'lt-LT' },

  // Kaukasus & Zentralasien
  { value: 'ka-GE', get label() { return i18nT('services.voice.sttLanguages.ka-GE'); }, sublabel: 'ka-GE' },
  { value: 'hy-AM', get label() { return i18nT('services.voice.sttLanguages.hy-AM'); }, sublabel: 'hy-AM' },
  { value: 'az-AZ', get label() { return i18nT('services.voice.sttLanguages.az-AZ'); }, sublabel: 'az-AZ' },
  { value: 'kk-KZ', get label() { return i18nT('services.voice.sttLanguages.kk-KZ'); }, sublabel: 'kk-KZ' },
  { value: 'uz-UZ', get label() { return i18nT('services.voice.sttLanguages.uz-UZ'); }, sublabel: 'uz-UZ' },
  { value: 'mn-MN', get label() { return i18nT('services.voice.sttLanguages.mn-MN'); }, sublabel: 'mn-MN' },

  // Naher Osten & Nordafrika
  { value: 'ar-SA', get label() { return i18nT('services.voice.sttLanguages.ar-SA'); }, sublabel: 'ar-SA' },
  { value: 'ar-AE', get label() { return i18nT('services.voice.sttLanguages.ar-AE'); }, sublabel: 'ar-AE' },
  { value: 'ar-EG', get label() { return i18nT('services.voice.sttLanguages.ar-EG'); }, sublabel: 'ar-EG' },
  { value: 'he-IL', get label() { return i18nT('services.voice.sttLanguages.he-IL'); }, sublabel: 'he-IL' },
  { value: 'fa-IR', get label() { return i18nT('services.voice.sttLanguages.fa-IR'); }, sublabel: 'fa-IR' },

  // Südasien
  { value: 'hi-IN', get label() { return i18nT('services.voice.sttLanguages.hi-IN'); }, sublabel: 'hi-IN' },
  { value: 'bn-BD', get label() { return i18nT('services.voice.sttLanguages.bn-BD'); }, sublabel: 'bn-BD' },
  { value: 'bn-IN', get label() { return i18nT('services.voice.sttLanguages.bn-IN'); }, sublabel: 'bn-IN' },
  { value: 'ur-PK', get label() { return i18nT('services.voice.sttLanguages.ur-PK'); }, sublabel: 'ur-PK' },
  { value: 'ta-IN', get label() { return i18nT('services.voice.sttLanguages.ta-IN'); }, sublabel: 'ta-IN' },
  { value: 'te-IN', get label() { return i18nT('services.voice.sttLanguages.te-IN'); }, sublabel: 'te-IN' },
  { value: 'mr-IN', get label() { return i18nT('services.voice.sttLanguages.mr-IN'); }, sublabel: 'mr-IN' },
  { value: 'gu-IN', get label() { return i18nT('services.voice.sttLanguages.gu-IN'); }, sublabel: 'gu-IN' },
  { value: 'kn-IN', get label() { return i18nT('services.voice.sttLanguages.kn-IN'); }, sublabel: 'kn-IN' },
  { value: 'ml-IN', get label() { return i18nT('services.voice.sttLanguages.ml-IN'); }, sublabel: 'ml-IN' },
  { value: 'pa-IN', get label() { return i18nT('services.voice.sttLanguages.pa-IN'); }, sublabel: 'pa-IN' },
  { value: 'ne-NP', get label() { return i18nT('services.voice.sttLanguages.ne-NP'); }, sublabel: 'ne-NP' },
  { value: 'si-LK', get label() { return i18nT('services.voice.sttLanguages.si-LK'); }, sublabel: 'si-LK' },

  // Ostasien & Südostasien
  { value: 'ja-JP', get label() { return i18nT('services.voice.sttLanguages.ja-JP'); }, sublabel: 'ja-JP' },
  { value: 'zh-CN', get label() { return i18nT('services.voice.sttLanguages.zh-CN'); }, sublabel: 'zh-CN' },
  { value: 'zh-TW', get label() { return i18nT('services.voice.sttLanguages.zh-TW'); }, sublabel: 'zh-TW' },
  { value: 'zh-HK', get label() { return i18nT('services.voice.sttLanguages.zh-HK'); }, sublabel: 'zh-HK' },
  { value: 'ko-KR', get label() { return i18nT('services.voice.sttLanguages.ko-KR'); }, sublabel: 'ko-KR' },
  { value: 'vi-VN', get label() { return i18nT('services.voice.sttLanguages.vi-VN'); }, sublabel: 'vi-VN' },
  { value: 'th-TH', get label() { return i18nT('services.voice.sttLanguages.th-TH'); }, sublabel: 'th-TH' },
  { value: 'id-ID', get label() { return i18nT('services.voice.sttLanguages.id-ID'); }, sublabel: 'id-ID' },
  { value: 'ms-MY', get label() { return i18nT('services.voice.sttLanguages.ms-MY'); }, sublabel: 'ms-MY' },
  { value: 'fil-PH', get label() { return i18nT('services.voice.sttLanguages.fil-PH'); }, sublabel: 'fil-PH' },

  // Afrika
  { value: 'sw-KE', get label() { return i18nT('services.voice.sttLanguages.sw-KE'); }, sublabel: 'sw-KE' },
  { value: 'sw-TZ', get label() { return i18nT('services.voice.sttLanguages.sw-TZ'); }, sublabel: 'sw-TZ' },
  { value: 'af-ZA', get label() { return i18nT('services.voice.sttLanguages.af-ZA'); }, sublabel: 'af-ZA' },
  { value: 'am-ET', get label() { return i18nT('services.voice.sttLanguages.am-ET'); }, sublabel: 'am-ET' },

  // Benutzerdefiniert
  { value: 'custom', get label() { return i18nT('services.voice.sttLanguages.custom'); }, get sublabel() { return i18nT('services.voice.sttLanguages.customSublabel'); } }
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
  if (!m) return { valid: false, reason: i18nT('services.voice.noModelSpecified') };

  // Explicit check against chat models
  const isChatModel = m.startsWith('gpt-4') || m.startsWith('gpt-3') || m.startsWith('o1') || m.startsWith('o3') ||
    m.includes('claude') || m.includes('deepseek') || m.includes('llama') || m.includes('mistral') || m.includes('qwen');

  if (isChatModel) {
    return {
      valid: false,
      reason: i18nT('services.voice.textOnlyReason', { model: modelId, typeLabel: type === 'tts' ? i18nT('services.voice.typeTts') : i18nT('services.voice.typeStt') })
    };
  }

  if (type === 'tts') {
    const isTts = m.includes('tts') || m.includes('eleven') || m.includes('voice') || m.includes('speech') || m.includes('dialogue');
    return {
      valid: isTts,
      reason: isTts ? null : i18nT('services.voice.notVerifiedTts', { modelId })
    };
  }

  if (type === 'stt') {
    const isStt = m.includes('whisper') || m.includes('transcrib') || m.includes('stt') || m.includes('asr');
    return {
      valid: isStt,
      reason: isStt ? null : i18nT('services.voice.notVerifiedStt', { modelId })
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
      { id: 'elevenlabs/text-to-speech-multilingual-v2', name: 'ElevenLabs Multilingual v2 (Kie.ai)', desc: i18nT('services.voice.ttsModels.kieElevenMultilingualDesc') },
      { id: 'elevenlabs/text-to-speech-turbo-2-5', name: 'ElevenLabs Turbo 2.5 (Kie.ai)', desc: i18nT('services.voice.ttsModels.kieElevenTurboDesc') },
      { id: 'elevenlabs/text-to-dialogue-v3', name: 'ElevenLabs Eleven V3 Dialogue (Kie.ai)', desc: i18nT('services.voice.ttsModels.kieElevenDialogueDesc') },
      { id: 'google/gemini-3-1-flash-tts', name: 'Google Gemini 3.1 Flash TTS (Kie.ai)', desc: i18nT('services.voice.ttsModels.kieGeminiTtsDesc') },
      { id: 'tts-1', name: 'OpenAI tts-1 (Kie.ai Schnell)', desc: i18nT('services.voice.ttsModels.openaiTts1Desc') },
      { id: 'tts-1-hd', name: 'OpenAI tts-1-hd (Kie.ai High Definition)', desc: i18nT('services.voice.ttsModels.openaiTts1HdDesc') }
    ]);
  }

  if (epType === 'elevenlabs' || epUrl.includes('elevenlabs.io')) {
    return filterDisabled([
      { id: 'elevenlabs/text-to-speech-multilingual-v2', name: 'ElevenLabs Multilingual v2', desc: i18nT('services.voice.ttsModels.elevenMultilingualDesc') },
      { id: 'elevenlabs/text-to-speech-turbo-2-5', name: 'ElevenLabs Turbo 2.5', desc: i18nT('services.voice.ttsModels.elevenTurboDesc') },
      { id: 'elevenlabs/text-to-dialogue-v3', name: 'ElevenLabs Eleven V3 Dialogue', desc: i18nT('services.voice.ttsModels.elevenDialogueDesc') },
      { id: 'eleven_multilingual_v2', name: 'ElevenLabs Multilingual v2 (Legacy)', desc: i18nT('services.voice.ttsModels.profileElevenFlashDesc') },
      { id: 'eleven_turbo_v2_5', name: 'ElevenLabs Turbo v2.5 (Legacy)', desc: i18nT('services.voice.ttsModels.profileElevenFlashDesc') },
      { id: 'eleven_flash_v2_5', name: 'ElevenLabs Flash v2.5', desc: i18nT('services.voice.ttsModels.elevenFlashDesc') }
    ]);
  }

  if (epType === 'openai' || epUrl.includes('openai.com')) {
    return filterDisabled([
      { id: 'tts-1', name: 'OpenAI tts-1 (Standard & Schnell)', desc: i18nT('services.voice.ttsModels.openaiTts1Desc') },
      { id: 'tts-1-hd', name: 'OpenAI tts-1-hd (High Definition)', desc: i18nT('services.voice.ttsModels.openaiTts1HdDesc') }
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
      { id: 'whisper-1', name: 'Whisper-1 STT (Kie.ai)', endpoint: 'https://api.kie.ai/openai/v1/audio/transcriptions', desc: i18nT('services.voice.sttModels.kieWhisper1Desc') },
      { id: 'nvidia/nemotron-3-5-transcribe', name: 'NVIDIA Nemotron 3.5 Transcribe (Kie.ai)', endpoint: 'https://api.kie.ai/openai/v1/audio/transcriptions', desc: i18nT('services.voice.sttModels.kieNemotronDesc') }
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
// 1. IndexedDB Persistenz für Audio-Verlauf
// ==========================================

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
    if (onError) onError(new Error(i18nT('services.voice.webSpeechUnavailable')));
    return null;
  }

  // Vorherige Wiedergabe abbrechen und unfreeze
  window.speechSynthesis.cancel();
  if (window.speechSynthesis.paused) {
    window.speechSynthesis.resume();
  }

  const utterance = new SpeechSynthesisUtterance(text);

  // WICHTIG: Stimme ZUERST zuweisen, da mancher Chromium-Synthesizer beim Wechsel
  // der Voice alle Parameter (pitch, rate) auf den Voice-Default zurücksetzt!
  if (voiceName) {
    const voices = window.speechSynthesis.getVoices();
    const chosen = voices.find(v => v.name === voiceName);
    if (chosen) {
      utterance.voice = chosen;
      if (chosen.lang) utterance.lang = chosen.lang;
    }
  }

  // Tonhöhe, Rate und Lautstärke NACH der Stimme festlegen
  const parsedRate = parseFloat(rate);
  const parsedPitch = parseFloat(pitch);
  const parsedVolume = parseFloat(volume);

  utterance.rate = Math.max(0.1, Math.min(2.0, !isNaN(parsedRate) ? parsedRate : 1.0));
  utterance.pitch = Math.max(0, Math.min(2.0, !isNaN(parsedPitch) ? parsedPitch : 1.0));
  utterance.volume = Math.max(0, Math.min(1.0, !isNaN(parsedVolume) ? parsedVolume : 1.0));

  if (onStart) utterance.onstart = onStart;
  if (onEnd) utterance.onend = onEnd;
  if (onError) utterance.onerror = (e) => onError(e);

  // Chromium-Bugfix: Ein minimaler Timeout stellt sicher, dass cancel() abgearbeitet ist
  setTimeout(() => {
    try {
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      if (onError) onError(e);
    }
  }, 15);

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
    throw new Error(i18nT('services.voice.micUnsupported'));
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

/**
 * Unmasks common profanity words that Chromium/Google Speech Recognition
 * automatically censors with asterisks (e.g. "f***", "s***", "sch****", etc.)
 */
export function decensorProfanity(text) {
  if (!text || typeof text !== 'string') return text;
  return text
    // German words
    .replace(/\bsch\*{2,5}e\b/gi, 'scheiße')
    .replace(/\bsch\*{2,5}\b/gi, 'scheiß')
    .replace(/\bk\*{2,4}e\b/gi, 'kacke')
    .replace(/\ba\*{2,4}ch\b/gi, 'arsch')
    .replace(/\ba\*{2,4}\b/gi, 'arsch')
    .replace(/\bv\*{2,5}mt\b/gi, 'verdammt')
    .replace(/\bh\*{2,4}ensohn\b/gi, 'hurensohn')
    .replace(/\bh\*{2,4}e\b/gi, 'hure')
    .replace(/\bf\*{2,4}en\b/gi, 'ficken')
    .replace(/\bw\*{2,4}er\b/gi, 'wichser')
    // English words
    .replace(/\bf\*{3,4}ing\b/gi, 'fucking')
    .replace(/\bf\*{2,3}\b/gi, 'fuck')
    .replace(/\bs\*{2,3}\b/gi, 'shit')
    .replace(/\bb\*{3,4}\b/gi, 'bitch')
    .replace(/\ba\*{3,4}le\b/gi, 'asshole')
    .replace(/\ba\*{1,2}\b/gi, 'ass')
    .replace(/\bd\*{2,3}n\b/gi, 'damn')
    .replace(/\bc\*{2,3}t\b/gi, 'cunt')
    .replace(/\bd\*{2,3}k\b/gi, 'dick')
    .replace(/\bp\*{3,4}y\b/gi, 'pussy')
    .replace(/\bb\*{3,4}t\b/gi, 'bullshit');
}

export function normalizeSpeechRecognitionLanguage(lang) {
  if (!lang || lang === 'auto') {
    if (typeof navigator !== 'undefined') {
      // First try to find a full BCP-47 tag with region (e.g. "de-DE", "en-US")
      if (Array.isArray(navigator.languages) && navigator.languages.length > 0) {
        const full = navigator.languages.find(l => typeof l === 'string' && l.includes('-') && l.length >= 4);
        if (full) return full;
      }
      if (typeof navigator.language === 'string') {
        const l = navigator.language.trim();
        if (l.includes('-') && l.length >= 4) return l;
        const code = l.toLowerCase();
        const map = {
          de: 'de-DE',
          en: 'en-US',
          es: 'es-ES',
          fr: 'fr-FR',
          it: 'it-IT',
          pt: 'pt-PT',
          nl: 'nl-NL',
          pl: 'pl-PL',
          ru: 'ru-RU',
          tr: 'tr-TR',
          uk: 'uk-UA',
          ja: 'ja-JP',
          zh: 'zh-CN',
          ko: 'ko-KR',
          ar: 'ar-SA'
        };
        if (map[code]) return map[code];
        if (code.length === 2) return `${code}-${code.toUpperCase()}`;
      }
    }
    return 'de-DE';
  }

  const trimmed = String(lang).trim();
  if (trimmed.includes('-') && trimmed.length >= 4) {
    return trimmed;
  }
  const code = trimmed.toLowerCase();
  const map = {
    de: 'de-DE',
    en: 'en-US',
    es: 'es-ES',
    fr: 'fr-FR',
    it: 'it-IT',
    pt: 'pt-PT',
    nl: 'nl-NL',
    pl: 'pl-PL',
    ru: 'ru-RU',
    tr: 'tr-TR',
    uk: 'uk-UA',
    ja: 'ja-JP',
    zh: 'zh-CN',
    ko: 'ko-KR',
    ar: 'ar-SA'
  };
  if (map[code]) return map[code];
  if (code.length === 2) return `${code}-${code.toUpperCase()}`;
  return trimmed || 'de-DE';
}

export function isSpeechRecognitionSupported() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
}

export function startBrowserSpeechRecognition({
  language = 'de-DE',
  continuous = true,
  interimResults = true,
  censorshipEnabled = false,
  onResult,
  onError,
  onEnd
}) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    if (onError) onError(new Error(i18nT('services.voice.sttUnsupported')));
    return null;
  }

  const recognition = new SpeechRecognition();
  // Web Speech API strictly requires a valid full regional BCP-47 tag (e.g. 'de-DE' instead of 'de')
  // Passing 'auto' or bare 'de' causes Google Speech servers to abort with 'network' error.
  const effectiveLang = normalizeSpeechRecognitionLanguage(language);
  recognition.lang = effectiveLang;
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

    if (!censorshipEnabled) {
      finalTranscript = decensorProfanity(finalTranscript);
      interimTranscript = decensorProfanity(interimTranscript);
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
  voice = 'alloy',
  style = null
}) {
  if (!apiKey) {
    throw new Error(i18nT('services.voice.kieKeyMissing'));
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

    const speakerObj = {
      speaker_id: 'Speaker 1',
      voice_name: voiceName
    };

    // Kie.ai validiert 'style' streng gegen ein Enum emotionaler Stile:
    // 'Deadpan', 'Empathetic', 'Vocal Smile', 'Newscaster', 'Whisper', 'Promo/Hype'
    // 'Natural' ist KEIN valider Enum-Wert und löst "The style parameter is invalid" aus.
    // Wenn kein oder ein ungültiger Style übergeben wird, Feld einfach weglassen (Default: natürlich).
    const VALID_GEMINI_STYLES = ['Deadpan', 'Empathetic', 'Vocal Smile', 'Newscaster', 'Whisper', 'Promo/Hype'];
    if (style && VALID_GEMINI_STYLES.includes(style)) {
      speakerObj.style = style;
    }

    inputPayload = {
      speakers: [speakerObj],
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
    throw new Error(i18nT('services.voice.kieNoTaskId'));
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
          throw new Error(taskData.errorMessage || taskData.failReason || taskData.errorCode || i18nT('services.voice.kieSynthFailed'));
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
          throw new Error(i18nT('services.voice.kieCompletedNoUrl'));
        }
      }
    } catch (pollErr) {
      if (pollErr.message.includes('fehlgeschlagen') || pollErr.message.includes('Audio-URL')) {
        throw pollErr;
      }
    }
  }

  throw new Error(i18nT('services.voice.kieTimeout'));
}

export async function generateCloudTTS({
  text,
  apiKey,
  endpoint = 'https://api.openai.com/v1/audio/speech',
  model = 'tts-1',
  voice = 'alloy',
  speed = 1.0,
  responseFormat = 'mp3',
  style = null
}) {
  if (!text || !text.trim()) {
    throw new Error(i18nT('services.voice.missingTtsText'));
  }

  // Kie.ai Gateway: Task-basierte Synthese (ElevenLabs, Google Flash TTS, etc.)
  const isKie = (endpoint && endpoint.includes('kie.ai')) || (model && (model.startsWith('elevenlabs/') || model.startsWith('google/gemini')));
  if (isKie) {
    return await generateKieTTS({ text, apiKey, model, voice, style });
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
    throw new Error(i18nT('services.voice.missingAudioFile'));
  }

  const formData = new FormData();
  const fileExt = audioBlob.type.includes('mp4') ? 'm4a' : audioBlob.type.includes('wav') ? 'wav' : 'webm';
  formData.append('file', audioBlob, `audio_recording.${fileExt}`);
  formData.append('model', model || 'whisper-1');
  if (language && language !== 'auto') {
    // OpenAI & Groq Whisper API accepts ISO 639-1 code (e.g. 'de', 'en') or full tag
    const langCode = language.includes('-') ? language.split('-')[0].toLowerCase() : language.toLowerCase();
    if (langCode !== 'auto') {
      formData.append('language', langCode);
    }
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
// 7. ElevenLabs Cloud TTS
// ==========================================

export async function generateElevenLabsTTS({
  text,
  voiceId,
  apiKey,
  modelId = 'eleven_multilingual_v2',
  stability = 0.5,
  similarityBoost = 0.75
}) {
  if (!apiKey) {
    throw new Error(i18nT('services.voice.missingElevenLabsKey'));
  }
  if (!voiceId) {
    throw new Error(i18nT('services.voice.missingElevenLabsVoice'));
  }

  // Modell normalisieren für native ElevenLabs API
  let cleanModelId = modelId || 'eleven_multilingual_v2';
  if (cleanModelId.includes('text-to-speech-multilingual-v2')) {
    cleanModelId = 'eleven_multilingual_v2';
  } else if (cleanModelId.includes('text-to-speech-turbo-2-5')) {
    cleanModelId = 'eleven_turbo_v2_5';
  } else if (cleanModelId.includes('text-to-dialogue-v3')) {
    cleanModelId = 'eleven_turbo_v2_5';
  }

  const ttsUrl = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`;
  const headers = {
    'Content-Type': 'application/json',
    'xi-api-key': apiKey.trim()
  };
  const bodyPayload = JSON.stringify({
    text,
    model_id: cleanModelId,
    voice_settings: {
      stability,
      similarity_boost: similarityBoost
    }
  });

  let res;
  try {
    res = await fetch(ttsUrl, {
      method: 'POST',
      headers,
      body: bodyPayload
    });
  } catch (netErr) {
    const isBrowser = typeof window !== 'undefined';
    if (isBrowser && window.location.protocol.startsWith('http')) {
      res = await fetch('/api/chat', {
        method: 'POST',
        headers: { ...headers, 'x-api-endpoint': ttsUrl },
        body: bodyPayload
      });
    } else {
      throw netErr;
    }
  }

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(`ElevenLabs TTS Fehler: ${errJson.detail?.message || res.statusText}`);
  }

  const blob = await res.blob();
  const audioUrl = URL.createObjectURL(blob);
  return { blob, audioUrl };
}

export const generateOpenAITTS = generateCloudTTS;




