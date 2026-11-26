import React, { useState, useEffect, useMemo } from 'react';
import {
  Volume2,
  Play,
  Square,
  Sparkles,
  Clipboard,
  FileCode,
  RotateCcw,
  Download,
  AlertCircle,
  Check,
  Sliders,
  Settings,
  Layers,
  Globe,
  Cpu
} from 'lucide-react';
import {
  getBrowserVoices,
  subscribeBrowserVoices,
  speakWithBrowser,
  stopBrowserSpeech,
  generateCloudTTS,
  generateOpenAITTS,
  generateElevenLabsTTS,
  saveVoiceHistoryItem,
  getAvailableTTSModelsForEndpoint
} from '../../utils/voiceUtils';
import AudioPlayer from './AudioPlayer';
import SearchableSelect from '../SearchableSelect';
import { useTranslation } from '../../context/I18nContext';

const SAMPLE_IDS = ['codeExplanation', 'greeting', 'podcastIntro'];
const OPENAI_VOICE_IDS = ['alloy', 'echo', 'fable', 'onyx', 'nova', 'shimmer'];
const GEMINI_VOICE_IDS = ['Puck', 'Charon', 'Kore', 'Fenrir', 'Aoede'];
const GEMINI_STYLE_IDS = ['', 'Deadpan', 'Empathetic', 'Vocal Smile', 'Newscaster', 'Whisper', 'Promo/Hype'];

export default function TextToSpeechTab({
  activeVoiceEndpoint = null,
  currentEndpoints = [],
  voiceEndpointId = '',
  onSelectVoiceEndpoint = null,
  providerModelsCache = null,
  activeFileContent = '',
  onOpenSettings
}) {
  const { t, tData, language: uiLanguage } = useTranslation();
  const [text, setText] = useState(() => t('studios.voice.tts.defaultText'));
  const [voiceCategory, setVoiceCategory] = useState('browser'); // 'browser' | 'cloud'
  const [geminiStyle, setGeminiStyle] = useState('');

  const sampleTexts = useMemo(() => {
    const map = tData('studios.voice.tts.samples') || {};
    return SAMPLE_IDS.map((id) => map[id]).filter(Boolean);
  }, [tData]);

  const openaiVoices = useMemo(() => {
    const map = tData('studios.voice.tts.openaiVoices') || {};
    return OPENAI_VOICE_IDS.map((id) => ({ id, name: map[id] || id }));
  }, [tData]);

  const geminiVoices = useMemo(() => {
    const map = tData('studios.voice.tts.geminiVoices') || {};
    return GEMINI_VOICE_IDS.map((id) => ({ id, name: map[id] || id }));
  }, [tData]);

  const geminiStyles = useMemo(() => {
    const map = tData('studios.voice.tts.geminiStyles') || {};
    return GEMINI_STYLE_IDS.map((id) => ({ id, name: map[id || 'default'] || id }));
  }, [tData]);

  // Browser Voices
  const [browserVoices, setBrowserVoices] = useState([]);
  const [selectedBrowserVoice, setSelectedBrowserVoice] = useState('');
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [isBrowserSpeaking, setIsBrowserSpeaking] = useState(false);

  // Connected endpoints with API Keys
  const connectedEndpoints = useMemo(() => {
    const list = Array.isArray(currentEndpoints) ? currentEndpoints : [];
    return list.filter(ep => ep.apiKey && ep.apiKey.trim().length > 0);
  }, [currentEndpoints]);

  // Active / Selected Provider for Voice
  const [selectedEndpointId, setSelectedEndpointId] = useState(() => {
    return voiceEndpointId || activeVoiceEndpoint?.id || connectedEndpoints[0]?.id || '';
  });

  useEffect(() => {
    if (voiceEndpointId) {
      setSelectedEndpointId(voiceEndpointId);
    } else if (activeVoiceEndpoint?.id) {
      setSelectedEndpointId(activeVoiceEndpoint.id);
    }
  }, [voiceEndpointId, activeVoiceEndpoint]);

  // Effective AI Endpoint resolved from Selection or Settings
  const effectiveEndpoint = useMemo(() => {
    const list = Array.isArray(currentEndpoints) ? currentEndpoints : [];
    if (selectedEndpointId) {
      const match = list.find(e => e.id === selectedEndpointId);
      if (match) return match;
    }
    if (activeVoiceEndpoint && activeVoiceEndpoint.apiKey) return activeVoiceEndpoint;
    const foundKie = list.find(e => e.apiKey && (e.id === 'kie' || e.type === 'kie' || (e.endpoint || '').includes('kie.ai')));
    if (foundKie) return foundKie;
    const foundAudio = list.find(e => e.apiKey && (e.id === 'elevenlabs' || (Array.isArray(e.capabilities) && e.capabilities.includes('audio'))));
    if (foundAudio) return foundAudio;
    const foundOpenAI = list.find(e => e.apiKey && (e.id === 'openai' || (e.endpoint || '').includes('openai.com')));
    if (foundOpenAI) return foundOpenAI;
    const foundGroq = list.find(e => e.apiKey && (e.id === 'groq' || (e.endpoint || '').includes('groq.com')));
    if (foundGroq) return foundGroq;
    return activeVoiceEndpoint || list[0] || null;
  }, [selectedEndpointId, activeVoiceEndpoint, currentEndpoints]);

  // Dynamically resolve models from the active API endpoint (just like ImageStudio)
  const availableTTSModels = useMemo(() => {
    return getAvailableTTSModelsForEndpoint(effectiveEndpoint, providerModelsCache);
  }, [effectiveEndpoint, providerModelsCache]);

  const [cloudModel, setCloudModel] = useState('tts-1');
  const [selectedCloudVoice, setSelectedCloudVoice] = useState('alloy');
  const [cloudSpeed, setCloudSpeed] = useState(1.0);

  // Sync cloudModel when availableTTSModels changes
  useEffect(() => {
    if (availableTTSModels.length > 0) {
      if (!availableTTSModels.some(m => m.id === cloudModel)) {
        setCloudModel(availableTTSModels[0].id);
      }
    }
  }, [availableTTSModels]);

  // Output State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState(null);
  const [generatedBlob, setGeneratedBlob] = useState(null);

  // Load browser voices
  useEffect(() => {
    const langPrefix = uiLanguage || 'en';
    const unsubscribe = subscribeBrowserVoices((voices) => {
      // Sort voices: Local UI-language voices first (support pitch & rate natively),
      // then other UI-language voices, then other local voices, then remaining
      const sorted = [...voices].sort((a, b) => {
        const aIsPreferred = a.lang?.startsWith(langPrefix) ? 1 : 0;
        const bIsPreferred = b.lang?.startsWith(langPrefix) ? 1 : 0;
        if (aIsPreferred !== bIsPreferred) return bIsPreferred - aIsPreferred;

        const aLocal = a.localService ? 1 : 0;
        const bLocal = b.localService ? 1 : 0;
        if (aLocal !== bLocal) return bLocal - aLocal;

        return (a.name || '').localeCompare(b.name || '');
      });

      setBrowserVoices(sorted);
      if (sorted.length > 0 && !selectedBrowserVoice) {
        // Prefer local preferred-language voice first so pitch and rate work natively
        const prefLocalVoice = sorted.find(v => v.lang?.startsWith(langPrefix) && v.localService);
        const prefVoice = sorted.find(v => v.lang?.startsWith(langPrefix));
        const localVoice = sorted.find(v => v.localService);
        const selected = prefLocalVoice || prefVoice || localVoice || sorted[0];
        setSelectedBrowserVoice(selected ? selected.name : sorted[0].name);
      }
    });

    return () => {
      unsubscribe();
      stopBrowserSpeech();
    };
  }, [uiLanguage]);

  const selectedVoiceObj = useMemo(() => {
    return browserVoices.find(v => v.name === selectedBrowserVoice) || null;
  }, [browserVoices, selectedBrowserVoice]);

  const localPreferredVoice = useMemo(() => {
    const langPrefix = uiLanguage || 'en';
    return browserVoices.find(v => v.lang?.startsWith(langPrefix) && v.localService) ||
           browserVoices.find(v => v.localService) || null;
  }, [browserVoices, uiLanguage]);

  const isOnlineVoiceWithoutPitch = useMemo(() => {
    if (!selectedVoiceObj) return false;
    return !selectedVoiceObj.localService || (selectedVoiceObj.name || '').toLowerCase().includes('google');
  }, [selectedVoiceObj]);

  // Action: Paste from Clipboard
  const handlePasteClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText(clip);
    } catch (err) {
      console.warn('Could not read clipboard:', err);
    }
  };

  // Action: Insert from active code editor
  const handleInsertEditorCode = () => {
    if (activeFileContent) {
      setText(activeFileContent.slice(0, 4000));
    }
  };

  // Execute TTS Generation
  const handleSpeakOrGenerate = async () => {
    if (!text.trim()) {
      setError(t('studios.voice.tts.errorEmptyText'));
      return;
    }

    setError(null);
    setGeneratedAudioUrl(null);
    setGeneratedBlob(null);

    // 1. Browser Native
    if (voiceCategory === 'browser') {
      setIsBrowserSpeaking(true);
      speakWithBrowser({
        text: text.trim(),
        voiceName: selectedBrowserVoice,
        rate,
        pitch,
        onEnd: () => setIsBrowserSpeaking(false),
        onError: (err) => {
          setIsBrowserSpeaking(false);
          setError(err.message || t('studios.voice.tts.errorBrowserFailed'));
        }
      });

      saveVoiceHistoryItem({
        type: 'tts',
        title: t('studios.voice.tts.historyTitleBrowser', { preview: text.slice(0, 30) }),
        text: text.trim(),
        voiceName: selectedBrowserVoice,
        engine: 'browser'
      });
      return;
    }

    // 2. Cloud KI (OpenAI / ElevenLabs / Gemini)
    if (voiceCategory === 'cloud') {
      if (!effectiveEndpoint?.apiKey) {
        setError(t('studios.voice.tts.errorNoApiKey'));
        return;
      }

      setLoading(true);
      try {
        const isEleven = effectiveEndpoint.type === 'elevenlabs' || (effectiveEndpoint.endpoint || '').includes('elevenlabs.io');
        
        if (isEleven) {
          const res = await generateElevenLabsTTS({
            text: text.trim(),
            voiceId: selectedCloudVoice || '21m00Tcm4TlvDq8ikWAM', // Rachel default
            apiKey: effectiveEndpoint.apiKey,
            modelId: cloudModel
          });
          setGeneratedAudioUrl(res.audioUrl);
          setGeneratedBlob(res.blob);
          await saveVoiceHistoryItem({
            type: 'tts',
            title: t('studios.voice.tts.historyTitleElevenLabs', { model: cloudModel, preview: text.slice(0, 30) }),
            text: text.trim(),
            audioBlob: res.blob,
            voiceName: selectedCloudVoice,
            engine: cloudModel
          });
        } else {
          const res = await generateCloudTTS({
            text: text.trim(),
            apiKey: effectiveEndpoint.apiKey,
            endpoint: effectiveEndpoint.endpoint ? effectiveEndpoint.endpoint.replace('/chat/completions', '/audio/speech') : 'https://api.openai.com/v1/audio/speech',
            model: cloudModel,
            voice: selectedCloudVoice,
            speed: cloudSpeed,
            style: geminiStyle || null
          });

          setGeneratedAudioUrl(res.audioUrl);
          setGeneratedBlob(res.blob);

          await saveVoiceHistoryItem({
            type: 'tts',
            title: t('studios.voice.tts.historyTitleCloud', { voice: selectedCloudVoice, preview: text.slice(0, 30) }),
            text: text.trim(),
            audioBlob: res.blob,
            voiceName: selectedCloudVoice,
            engine: cloudModel
          });
        }
      } catch (err) {
        setError(err.message || t('studios.voice.tts.errorCloudFailed'));
      } finally {
        setLoading(false);
      }
    }
  };

  const handleStop = () => {
    stopBrowserSpeech();
    setIsBrowserSpeaking(false);
  };

  const wordCount = text.trim().split(/\s+/).filter(Boolean).length;
  const estSeconds = Math.ceil(text.length / 15);
  const primaryActionLabel = voiceCategory === 'browser' ? t('studios.voice.tts.speakTextBtn') : t('studios.voice.tts.generateAudioBtn');

  return (
    <div className="flex-1 flex flex-col gap-6 p-6 overflow-y-auto bg-ide-bg text-gray-200 w-full">
      {/* Top Section: Card Text to Speech - Full Width */}
      <div className="w-full p-5 rounded-2xl bg-ide-card border border-ide-border shadow-xl flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-950/40">
              <Volume2 className="w-4 h-4" />
            </div>
            <h2 className="text-base font-semibold text-white">{t('studios.voice.tts.heading')}</h2>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            <button
              type="button"
              onClick={handlePasteClipboard}
              className="px-2.5 py-1 rounded-md bg-ide-subpanel hover:bg-ide-border text-gray-300 hover:text-white flex items-center gap-1 transition-colors"
              title={t('studios.voice.tts.pasteTooltip')}
            >
              <Clipboard className="w-3.5 h-3.5 text-gray-400" />
              <span>{t('studios.voice.tts.pasteBtn')}</span>
            </button>
            {activeFileContent && (
              <button
                type="button"
                onClick={handleInsertEditorCode}
                className="px-2.5 py-1 rounded-md bg-ide-subpanel hover:bg-ide-border text-gray-300 hover:text-white flex items-center gap-1 transition-colors"
                title={t('studios.voice.tts.insertCodeTooltip')}
              >
                <FileCode className="w-3.5 h-3.5 text-blue-400" />
                <span>{t('studios.voice.tts.insertCodeBtn')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Quick Presets */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[11px] text-gray-500">{t('studios.voice.tts.presetsLabel')}</span>
          {sampleTexts.map((s, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setText(s.text)}
              className="px-2.5 py-0.5 rounded-full text-[11px] bg-ide-subpanel hover:bg-emerald-950/40 hover:text-emerald-300 border border-ide-border hover:border-emerald-700/50 text-gray-400 transition-colors"
            >
              {s.title}
            </button>
          ))}
        </div>

        {/* Text Area */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder={t('studios.voice.tts.textareaPlaceholder')}
          className="w-full p-3.5 rounded-xl bg-ide-subpanel border border-ide-border text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-emerald-500 leading-relaxed resize-y font-sans"
        />

        <div className="flex justify-between text-[11px] text-gray-500 px-1 font-mono">
          <span>{t('studios.voice.tts.statsSummary', { chars: text.length, words: wordCount })}</span>
          <span>{t('studios.voice.tts.estimatedDuration', { seconds: estSeconds })}</span>
        </div>
      </div>

      {/* Bottom Section: Voice Engine Settings & Output Player */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Left Column: Engine & Voice Settings */}
        <div className="p-5 rounded-2xl bg-ide-card border border-ide-border shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <span>{t('studios.voice.tts.engineSectionTitle')}</span>
            </h3>

            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-ide-subpanel transition-colors"
                title={t('studios.voice.tts.openSettingsTooltip')}
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Voice Category Tabs */}
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-ide-subpanel rounded-xl border border-ide-border text-xs">
            <button
              type="button"
              onClick={() => setVoiceCategory('browser')}
              className={`py-1.5 px-2 rounded-lg font-medium transition-all ${
                voiceCategory === 'browser'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {t('studios.voice.tts.categoryBrowser')}
            </button>
            <button
              type="button"
              onClick={() => setVoiceCategory('cloud')}
              className={`py-1.5 px-2 rounded-lg font-medium transition-all ${
                voiceCategory === 'cloud'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              {t('studios.voice.tts.categoryCloud')}
            </button>
          </div>

          {/* 1. Browser Voices Settings */}
          {voiceCategory === 'browser' && (
            <div className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  {t('studios.voice.tts.browserVoiceLabel', { count: browserVoices.length })}
                </label>
                <SearchableSelect
                  value={selectedBrowserVoice}
                  onChange={setSelectedBrowserVoice}
                  options={browserVoices.map((v) => {
                    const isLocal = Boolean(v.localService);
                    const isGoogle = (v.name || '').toLowerCase().includes('google');
                    const badge = isLocal
                      ? t('studios.voice.tts.badgeLocal')
                      : (isGoogle ? t('studios.voice.tts.badgeGoogleOnline') : t('studios.voice.tts.badgeOnline'));
                    return {
                      value: v.name,
                      label: `${v.name} (${v.lang})`,
                      badge,
                      sublabel: isLocal
                        ? t('studios.voice.tts.sublabelLocal', { lang: v.lang })
                        : t('studios.voice.tts.sublabelOnline', { lang: v.lang })
                    };
                  })}
                  colorTheme="emerald"
                  searchPlaceholder={t('studios.voice.tts.searchBrowserVoicePlaceholder')}
                  placeholder={t('studios.voice.tts.selectBrowserVoicePlaceholder')}
                />

                {/* Warning and Quick-Fix if an online voice without pitch support is selected */}
                {isOnlineVoiceWithoutPitch && (
                  <div className="mt-2.5 p-3 rounded-xl bg-amber-950/40 border border-amber-800/60 flex items-start gap-2.5 text-xs text-amber-200">
                    <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                    <div className="flex-1 space-y-1.5">
                      <div className="font-semibold text-amber-300">
                        {t('studios.voice.tts.pitchWarningTitle')}
                      </div>
                      <p className="text-gray-300 text-[11px] leading-relaxed">
                        {t('studios.voice.tts.pitchWarningDescPrefix')} <span className="font-mono text-amber-200 font-semibold">{selectedVoiceObj?.name}</span> {t('studios.voice.tts.pitchWarningDescSuffix')}
                      </p>
                      {localPreferredVoice && localPreferredVoice.name !== selectedBrowserVoice && (
                        <button
                          type="button"
                          onClick={() => setSelectedBrowserVoice(localPreferredVoice.name)}
                          className="px-2.5 py-1 rounded-lg bg-amber-600/30 hover:bg-amber-600/50 border border-amber-500/50 text-amber-100 text-[11px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <span>{t('studios.voice.tts.switchToLocalVoiceBtn')}</span>
                          <span className="font-bold underline">{localPreferredVoice.name}</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-gray-500 mt-1">
                  {t('studios.voice.tts.browserOfflineHint')}
                </p>
              </div>

              {/* Rate & Pitch */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>{t('studios.voice.tts.rateLabel')}</span>
                    <span className="font-mono text-emerald-400">{rate.toFixed(1)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    value={rate}
                    onChange={(e) => setRate(parseFloat(e.target.value))}
                    className="w-full h-1 bg-gray-700 rounded appearance-none cursor-pointer accent-emerald-500"
                  />
                  <div className="flex justify-between text-[10px] text-gray-500 mt-1.5 font-mono">
                    <button
                      type="button"
                      onClick={() => setRate(0.8)}
                      className="hover:text-emerald-400 cursor-pointer"
                    >
                      0.8x
                    </button>
                    <button
                      type="button"
                      onClick={() => setRate(1.0)}
                      className="hover:text-emerald-400 font-semibold cursor-pointer underline decoration-dotted"
                    >
                      {t('studios.voice.tts.resetRate')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setRate(1.4)}
                      className="hover:text-emerald-400 cursor-pointer"
                    >
                      1.4x
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span className="flex items-center gap-1">
                      <span>{t('studios.voice.tts.pitchLabel')}</span>
                      {isOnlineVoiceWithoutPitch && (
                        <span className="text-[10px] text-amber-400 font-normal" title={t('studios.voice.tts.localOnlyTooltip')}>
                          {t('studios.voice.tts.localOnlyBadge')}
                        </span>
                      )}
                    </span>
                    <span className="font-mono text-emerald-400">{pitch.toFixed(2)}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="2.0"
                    step="0.05"
                    value={pitch}
                    onChange={(e) => setPitch(parseFloat(e.target.value))}
                    className="w-full h-1 bg-gray-700 rounded appearance-none cursor-pointer accent-emerald-500"
                  />
                  <div className="flex justify-between text-[10px] text-gray-500 mt-1.5 font-mono">
                    <button
                      type="button"
                      onClick={() => setPitch(0.5)}
                      className="hover:text-emerald-400 cursor-pointer"
                      title={t('studios.voice.tts.pitchLowTooltip')}
                    >
                      {t('studios.voice.tts.pitchLowLabel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPitch(1.0)}
                      className="hover:text-emerald-400 font-semibold cursor-pointer underline decoration-dotted"
                      title={t('studios.voice.tts.pitchNormalTooltip')}
                    >
                      {t('studios.voice.tts.pitchNormalLabel')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPitch(1.6)}
                      className="hover:text-emerald-400 cursor-pointer"
                      title={t('studios.voice.tts.pitchHighTooltip')}
                    >
                      {t('studios.voice.tts.pitchHighLabel')}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. Cloud KI Voices Settings */}
          {voiceCategory === 'cloud' && (
            <div className="space-y-3.5 pt-1">
              {/* API Provider Selector Card */}
              <div className="p-3.5 rounded-xl bg-indigo-950/30 border border-indigo-800/50 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-indigo-200 flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-indigo-400 shrink-0" />
                    <span>{t('studios.voice.tts.selectApiProviderLabel', { count: connectedEndpoints.length })}</span>
                  </label>
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="text-[11px] text-indigo-300 hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
                      title={t('studios.voice.tts.manageKeysTooltip')}
                    >
                      <Settings className="w-3 h-3" />
                      <span>{t('studios.voice.tts.settingsLabel')}</span>
                    </button>
                  )}
                </div>

                {connectedEndpoints.length > 0 ? (
                  <div>
                    <SearchableSelect
                      value={effectiveEndpoint?.id || selectedEndpointId}
                      onChange={(newId) => {
                        setSelectedEndpointId(newId);
                        if (onSelectVoiceEndpoint) onSelectVoiceEndpoint(newId);
                      }}
                      options={connectedEndpoints.map((ep) => ({
                        value: ep.id,
                        label: ep.name,
                        sublabel: ep.type
                          ? t('studios.voice.tts.sublabelType', { type: ep.type })
                          : (ep.endpoint ? t('studios.voice.tts.sublabelEndpoint', { endpoint: ep.endpoint }) : ''),
                        badge: ep.id === (effectiveEndpoint?.id || selectedEndpointId) ? t('studios.voice.tts.badgeActive') : ''
                      }))}
                      colorTheme="indigo"
                      searchPlaceholder={t('studios.voice.tts.searchProviderPlaceholder')}
                      placeholder={t('studios.voice.tts.selectProviderPlaceholder')}
                    />
                    <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1.5 px-0.5">
                      <span>{t('studios.voice.tts.activeProviderPrefix')} <strong className="text-indigo-300 font-medium">{effectiveEndpoint?.name}</strong></span>
                      <span className="text-[10px] text-emerald-400 font-mono">{t('studios.voice.tts.apiKeyActiveBadge')}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-800/60 flex items-start justify-between gap-3 text-xs">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-amber-300">{t('studios.voice.tts.noApiKeyTitle')}</span>
                        <p className="text-gray-400 text-[11px] mt-0.5">
                          {t('studios.voice.tts.noApiKeyDesc')}
                        </p>
                      </div>
                    </div>
                    {onOpenSettings && (
                      <button
                        type="button"
                        onClick={onOpenSettings}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold whitespace-nowrap transition-colors"
                      >
                        {t('studios.voice.tts.goToSettingsBtn')}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Models automatically mapped from API */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1 flex items-center justify-between">
                    <span>{t('studios.voice.tts.ttsModelLabel')}</span>
                    <span className="text-[10px] text-emerald-400 font-mono truncate max-w-[120px]" title={t('studios.voice.tts.fromEndpointTooltip', { name: effectiveEndpoint?.name || 'API' })}>
                      {effectiveEndpoint?.name || t('studios.voice.tts.fromApiFallback')}
                    </span>
                  </label>
                  <SearchableSelect
                    value={cloudModel}
                    onChange={setCloudModel}
                    options={availableTTSModels.map((m) => ({
                      value: m.id,
                      label: m.name || m.id,
                      sublabel: m.description || (m.provider ? t('studios.voice.tts.sublabelProvider', { provider: m.provider }) : '')
                    }))}
                    colorTheme="indigo"
                    searchPlaceholder={t('studios.voice.tts.searchTtsModelPlaceholder')}
                    placeholder={t('studios.voice.tts.selectModelPlaceholder')}
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    {t('studios.voice.tts.voiceLabel')}
                  </label>
                  <SearchableSelect
                    value={selectedCloudVoice}
                    onChange={setSelectedCloudVoice}
                    options={((cloudModel || '').toLowerCase().includes('gemini') ? geminiVoices : openaiVoices).map((v) => ({
                      value: v.id,
                      label: v.name
                    }))}
                    colorTheme="indigo"
                    searchPlaceholder={t('studios.voice.tts.searchVoicePlaceholder')}
                    placeholder={t('studios.voice.tts.selectVoicePlaceholder')}
                  />
                </div>
              </div>

              {/* Optional Gemini Style / Emotion */}
              {(cloudModel || '').toLowerCase().includes('gemini') && (
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    {t('studios.voice.tts.geminiStyleLabel')}
                  </label>
                  <SearchableSelect
                    value={geminiStyle}
                    onChange={setGeminiStyle}
                    options={geminiStyles.map((s) => ({
                      value: s.id,
                      label: s.name
                    }))}
                    colorTheme="indigo"
                    searchPlaceholder={t('studios.voice.tts.searchStylePlaceholder')}
                    placeholder={geminiStyles[0]?.name || ''}
                  />
                </div>
              )}

              {/* Informative Model Compatibility Hint */}
              <div className="p-2.5 rounded-lg bg-indigo-950/20 border border-indigo-900/40 text-[11px] text-indigo-300/90 leading-tight">
                💡 <span className="font-semibold text-indigo-200">{t('studios.voice.tts.modelMappingHintTitle')}</span> {t('studios.voice.tts.modelMappingHintDesc', { name: effectiveEndpoint?.name || 'OpenAI' })}
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-800/60 text-xs text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Actions */}
          <div className="pt-2 flex items-center gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleSpeakOrGenerate}
              className={`flex-1 py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg transition-all ${
                loading
                  ? 'bg-ide-subpanel text-gray-500 border border-ide-border cursor-not-allowed'
                  : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-950/40 hover:scale-[1.01]'
              }`}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>{t('studios.voice.tts.generatingSpeech')}</span>
                </>
              ) : isBrowserSpeaking ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>{t('studios.voice.tts.speakingNow')}</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                  <span>
                    {primaryActionLabel}
                  </span>
                </>
              )}
            </button>

            {isBrowserSpeaking && (
              <button
                type="button"
                onClick={handleStop}
                className="py-2.5 px-3 rounded-xl bg-rose-950/40 text-rose-300 border border-rose-800/60 hover:bg-rose-900/50 text-xs font-medium flex items-center gap-1 transition-colors"
                title={t('studios.voice.tts.stopTooltip')}
              >
                <Square className="w-4 h-4 fill-current" />
                <span>{t('studios.voice.tts.stopBtn')}</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Column: Output & Audio Player Card */}
        {generatedAudioUrl ? (
          <div className="p-5 rounded-2xl bg-ide-card border border-emerald-500/40 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" />
                {t('studios.voice.tts.audioSuccessTitle')}
              </span>
              <span className="text-[10px] text-gray-400 font-mono">{t('studios.voice.tts.savedToHistory')}</span>
            </div>
            <AudioPlayer src={generatedAudioUrl} title={t('studios.voice.tts.playerTitle')} fileName="speech.mp3" />
          </div>
        ) : (
          <div className="p-5 rounded-2xl bg-ide-card/60 border border-ide-border/80 shadow-xl flex flex-col items-center justify-center text-center p-8 min-h-[260px]">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-3">
              <Volume2 className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-semibold text-white mb-1">{t('studios.voice.tts.readyTitle')}</h4>
            <p className="text-xs text-gray-400 max-w-sm">
              {t('studios.voice.tts.readyDesc', { action: primaryActionLabel })}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
