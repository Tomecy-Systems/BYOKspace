import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Mic,
  Square,
  Upload,
  Copy,
  Check,
  FileCode,
  MessageSquare,
  Download,
  AlertCircle,
  Sparkles,
  RotateCcw,
  Sliders,
  Volume2,
  FileAudio,
  Settings,
  Cpu,
  Shield,
  ShieldOff,
  X
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  createAudioRecorder,
  isSpeechRecognitionSupported,
  startBrowserSpeechRecognition,
  transcribeAudioCloud,
  saveVoiceHistoryItem,
  getAvailableSTTModelsForEndpoint,
  SUPPORTED_STT_LANGUAGES,
  normalizeSpeechRecognitionLanguage
} from '../../utils/voiceUtils';
import AudioPlayer from './AudioPlayer';
import SearchableSelect from '../SearchableSelect';
import ModelSelect from '../ModelSelect';
import { useTranslation } from '../../context/I18nContext';

export default function SpeechToTextTab({
  activeVoiceEndpoint = null,
  currentEndpoints = [],
  voiceEndpointId = '',
  onSelectVoiceEndpoint = null,
  providerModelsCache = null,
  onInsertIntoEditor,
  onSendToChat,
  onOpenSettings
}) {
  const { t, localeBcp47 } = useTranslation();
  const { censorshipEnabled = false, updateCensorshipEnabled } = useApp() || {};
  const [inputMode, setInputMode] = useState('mic'); // 'mic' | 'upload'
  const [engine, setEngine] = useState('browser'); // 'browser' | 'whisper'
  const [language, setLanguage] = useState(() => localeBcp47 || 'en-US');
  const [customLanguage, setCustomLanguage] = useState('');

  const effectiveLanguage = useMemo(() => {
    const fallback = localeBcp47 || 'en-US';
    if (language === 'custom') {
      return customLanguage.trim() || fallback;
    }
    return language && language !== 'auto' ? language : fallback;
  }, [language, customLanguage, localeBcp47]);
  
  // Microphone State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const recorderRef = useRef(null);
  const timerRef = useRef(null);
  const levelIntervalRef = useRef(null);
  const recognitionRef = useRef(null);

  // Upload & Audio Preview State
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const fileInputRef = useRef(null);

  // Transcription Result State
  const [transcript, setTranscript] = useState('');
  const [interimText, setInterimText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  // Connected endpoints with API Keys
  const connectedEndpoints = useMemo(() => {
    const list = Array.isArray(currentEndpoints) ? currentEndpoints : [];
    return list.filter(ep => ep.apiKey && ep.apiKey.trim().length > 0);
  }, [currentEndpoints]);

  // Active / Selected Provider for STT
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

  // Resolve effective STT endpoint from Selection or Settings
  const effectiveEndpoint = useMemo(() => {
    const list = Array.isArray(currentEndpoints) ? currentEndpoints : [];
    if (selectedEndpointId) {
      const match = list.find(e => e.id === selectedEndpointId);
      if (match) return match;
    }
    if (activeVoiceEndpoint && activeVoiceEndpoint.apiKey) return activeVoiceEndpoint;
    const kieEp = list.find(e => e.apiKey && (e.id === 'kie' || e.type === 'kie' || (e.endpoint || '').includes('kie.ai')));
    if (kieEp) return kieEp;
    const groqEp = list.find(e => e.apiKey && (e.id === 'groq' || (e.endpoint || '').includes('groq.com')));
    if (groqEp) return groqEp;
    const openaiEp = list.find(e => e.apiKey && (e.id === 'openai' || (e.endpoint || '').includes('openai.com')));
    if (openaiEp) return openaiEp;
    const audioEp = list.find(e => e.apiKey && Array.isArray(e.capabilities) && e.capabilities.includes('audio'));
    if (audioEp) return audioEp;
    return activeVoiceEndpoint || list[0] || null;
  }, [selectedEndpointId, activeVoiceEndpoint, currentEndpoints]);

  // Dynamically resolve STT models from the active API (like ImageStudio)
  const availableSTTModels = useMemo(() => {
    return getAvailableSTTModelsForEndpoint(effectiveEndpoint, providerModelsCache);
  }, [effectiveEndpoint, providerModelsCache]);

  const [selectedWhisperModel, setSelectedWhisperModel] = useState('whisper-1');

  useEffect(() => {
    if (availableSTTModels.length > 0) {
      if (!availableSTTModels.some(m => m.id === selectedWhisperModel)) {
        setSelectedWhisperModel(availableSTTModels[0].id);
      }
    }
  }, [availableSTTModels]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (recorderRef.current) recorderRef.current.stop().catch(() => {});
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch {}
      }
      if (timerRef.current) clearInterval(timerRef.current);
      if (levelIntervalRef.current) clearInterval(levelIntervalRef.current);
    };
  }, []);

  // 1. Start Live Recording
  const startRecording = async () => {
    setError(null);
    setAudioBlob(null);
    setAudioUrl(null);
    setInterimText('');

    try {
      // If Browser live recognition is chosen
      if (engine === 'browser') {
        if (!isSpeechRecognitionSupported()) {
          throw new Error(t('studios.voice.stt.errorUnsupportedBrowser'));
        }

        const recog = startBrowserSpeechRecognition({
          language: effectiveLanguage,
          censorshipEnabled,
          onResult: ({ finalText, interimText: interim }) => {
            if (finalText) {
              setTranscript(prev => (prev ? `${prev} ${finalText}` : finalText).trim());
            }
            setInterimText(interim);
          },
          onError: (err) => {
            console.warn('SpeechRecognition error:', err);
            const errType = String(err.error || err.message || '').toLowerCase();
            if (errType === 'no-speech') return;

            if (errType === 'network') {
              setError('network_google_blocked');
              setIsRecording(false);
              if (timerRef.current) clearInterval(timerRef.current);
              if (levelIntervalRef.current) clearInterval(levelIntervalRef.current);
              return;
            }

            if (errType === 'not-allowed' || errType.includes('permission')) {
              setError(t('studios.voice.stt.errorMicPermission'));
              setIsRecording(false);
              if (timerRef.current) clearInterval(timerRef.current);
              if (levelIntervalRef.current) clearInterval(levelIntervalRef.current);
              return;
            }

            setError(t('studios.voice.stt.errorRecognition', { detail: err.error || err.message }));
            setIsRecording(false);
            if (timerRef.current) clearInterval(timerRef.current);
            if (levelIntervalRef.current) clearInterval(levelIntervalRef.current);
          }
        });
        recognitionRef.current = recog;

        // In browser Web Speech mode: simulate dynamic audio wave based on speech activity
        levelIntervalRef.current = setInterval(() => {
          setAudioLevel(prev => {
            const target = 0.2 + Math.random() * 0.35;
            return prev + (target - prev) * 0.3;
          });
        }, 100);
      } else {
        // Whisper Mode: Start MediaRecorder for audio capture & blob creation
        const rec = await createAudioRecorder();
        recorderRef.current = rec;
        rec.start();
        levelIntervalRef.current = setInterval(() => {
          if (rec.getAudioLevel) {
            setAudioLevel(rec.getAudioLevel());
          }
        }, 80);
      }

      setIsRecording(true);
      setRecordingDuration(0);

      const startTime = Date.now();
      timerRef.current = setInterval(() => {
        setRecordingDuration(Math.floor((Date.now() - startTime) / 1000));
      }, 500);
    } catch (err) {
      setError(t('studios.voice.stt.errorMicGeneric', { detail: err.message }));
      setIsRecording(false);
    }
  };

  // 2. Stop Live Recording
  const stopRecording = async () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (levelIntervalRef.current) clearInterval(levelIntervalRef.current);
    setIsRecording(false);
    setAudioLevel(0);

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      recognitionRef.current = null;
    }

    if (recorderRef.current) {
      try {
        const res = await recorderRef.current.stop();
        setAudioBlob(res.blob);
        setAudioUrl(res.audioUrl);
        recorderRef.current = null;

        // If Whisper mode was selected, transcribe the recorded blob now
        if (engine === 'whisper') {
          handleTranscribeWithWhisper(res.blob);
        } else {
          // Save browser transcription into history
          if (transcript) {
            saveVoiceHistoryItem({
              type: 'stt',
              title: t('studios.voice.stt.historyTitleLiveBrowser', { preview: transcript.slice(0, 30) }),
              text: transcript,
              audioBlob: res.blob,
              duration: recordingDuration,
              engine: 'browser'
            });
          }
        }
      } catch (err) {
        setError(t('studios.voice.stt.errorStopRecording', { detail: err.message }));
      }
    } else if (engine === 'browser') {
      // Save browser transcription into history
      if (transcript) {
        saveVoiceHistoryItem({
          type: 'stt',
          title: t('studios.voice.stt.historyTitleLiveBrowser', { preview: transcript.slice(0, 30) }),
          text: transcript,
          duration: recordingDuration,
          engine: 'browser'
        });
      }
    }
  };

  // 3. File Upload Handler
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|m4a|webm|ogg)$/i)) {
      setError(t('studios.voice.stt.errorInvalidAudioFile'));
      return;
    }

    const url = URL.createObjectURL(file);
    setAudioBlob(file);
    setAudioUrl(url);
    setUploadedFileName(file.name);
    setError(null);
  };

  // 4. Whisper Cloud Transcription (using API key from Settings)
  const handleTranscribeWithWhisper = async (blobToTranscribe = null) => {
    const targetBlob = blobToTranscribe || audioBlob;
    if (!targetBlob) {
      setError(t('studios.voice.stt.errorNoAudioBlob'));
      return;
    }
    if (!effectiveEndpoint?.apiKey) {
      setError(t('studios.voice.stt.errorNoWhisperKey'));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const selectedModelMeta = availableSTTModels.find(m => m.id === selectedWhisperModel);
      const targetEndpointUrl = selectedModelMeta?.endpoint || (effectiveEndpoint.endpoint ? effectiveEndpoint.endpoint.replace('/chat/completions', '/audio/transcriptions') : 'https://api.openai.com/v1/audio/transcriptions');

      const text = await transcribeAudioCloud({
        audioBlob: targetBlob,
        apiKey: effectiveEndpoint.apiKey,
        endpoint: targetEndpointUrl,
        language: effectiveLanguage.includes('-') ? effectiveLanguage.split('-')[0] : effectiveLanguage,
        model: selectedWhisperModel || 'whisper-1'
      });

      setTranscript(text);
      await saveVoiceHistoryItem({
        type: 'stt',
        title: t('studios.voice.stt.historyTitleWhisper', { model: selectedWhisperModel, preview: text.slice(0, 30) }),
        text,
        audioBlob: targetBlob,
        engine: selectedWhisperModel
      });
    } catch (err) {
      setError(err.message || t('studios.voice.stt.errorTranscriptionFailed'));
    } finally {
      setLoading(false);
    }
  };

  // Action: Copy to clipboard
  const handleCopy = async () => {
    if (!transcript) return;
    try {
      await navigator.clipboard.writeText(transcript);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.warn('Copy failed:', err);
    }
  };

  // Action: Download text file
  const handleDownloadText = () => {
    if (!transcript) return;
    const blob = new Blob([transcript], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const prefix = t('studios.voice.studio.transcriptFilenamePrefix') || 'transcript';
    a.download = `${prefix}_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const wordCount = transcript.trim().split(/\s+/).filter(Boolean).length;

  return (
    <div className="flex-1 flex flex-col md:flex-row gap-6 p-6 overflow-y-auto bg-ide-bg text-gray-200">
      {/* Left Column: Input Source & Controls */}
      <div className="flex-1 flex flex-col gap-4 max-w-xl">
        <div className="p-5 rounded-2xl bg-ide-card border border-ide-border shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-blue-500 flex items-center justify-center text-white shadow-md shadow-cyan-950/40">
                <Mic className="w-4 h-4" />
              </div>
              <h2 className="text-base font-semibold text-white">{t('studios.voice.stt.heading')}</h2>
            </div>

            {/* Mode Switcher & Censorship Toggle */}
            <div className="flex items-center gap-2">
              {updateCensorshipEnabled && (
                <button
                  type="button"
                  onClick={() => updateCensorshipEnabled(!censorshipEnabled)}
                  className={`px-2.5 py-1 rounded-md text-xs flex items-center gap-1.5 transition-all border ${
                    censorshipEnabled
                      ? 'text-amber-300 bg-amber-950/40 border-amber-800/60 hover:bg-amber-900/50'
                      : 'text-emerald-300 bg-emerald-950/40 border-emerald-800/60 hover:bg-emerald-900/50'
                  }`}
                  title={
                    censorshipEnabled
                      ? t('studios.voice.stt.censorshipActiveTooltip')
                      : t('studios.voice.stt.censorshipOffTooltip')
                  }
                >
                  {censorshipEnabled ? <Shield className="w-3.5 h-3.5 text-amber-400" /> : <ShieldOff className="w-3.5 h-3.5 text-emerald-400" />}
                  <span>{t('studios.voice.stt.censorshipStatus', { state: censorshipEnabled ? t('studios.voice.stt.censorshipOn') : t('studios.voice.stt.censorshipOff') })}</span>
                </button>
              )}

              <div className="flex items-center bg-ide-subpanel rounded-lg p-0.5 border border-ide-border text-xs">
                <button
                  type="button"
                  onClick={() => setInputMode('mic')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                    inputMode === 'mic'
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {t('studios.voice.stt.modeMic')}
                </button>
                <button
                  type="button"
                  onClick={() => setInputMode('upload')}
                  className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                    inputMode === 'upload'
                      ? 'bg-cyan-600 text-white shadow-sm'
                      : 'text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {t('studios.voice.stt.modeUpload')}
                </button>
              </div>
            </div>
          </div>

          {/* Settings: Engine & Language */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                {t('studios.voice.stt.engineLabel')}
              </label>
              <select
                value={engine}
                onChange={(e) => setEngine(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="browser">{t('studios.voice.stt.engineBrowserOption')}</option>
                <option value="whisper">{t('studios.voice.stt.engineWhisperOption')}</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                {t('studios.voice.stt.languageLabel', { count: SUPPORTED_STT_LANGUAGES.length - 1 })}
              </label>
              <SearchableSelect
                value={language}
                onChange={(newVal) => setLanguage(newVal)}
                options={SUPPORTED_STT_LANGUAGES}
                colorTheme="cyan"
                searchPlaceholder={t('studios.voice.stt.searchLanguagePlaceholder')}
                placeholder={t('studios.voice.stt.selectLanguagePlaceholder')}
              />
              {language === 'custom' && (
                <div className="mt-1.5 flex items-center gap-1.5">
                  <input
                    type="text"
                    value={customLanguage}
                    onChange={(e) => setCustomLanguage(e.target.value.trim())}
                    placeholder={t('studios.voice.stt.bcpPlaceholder')}
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-ide-subpanel border border-cyan-500/50 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-400 font-mono"
                  />
                  <span className="text-[10px] text-cyan-400 font-mono px-1.5 py-0.5 rounded bg-cyan-950/60 border border-cyan-800/40 shrink-0">
                    {t('studios.voice.stt.bcpBadge')}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Whisper API Settings (Key & Model from Settings) */}
          {engine === 'whisper' && (
            <div className="space-y-3 pt-1">
              {/* API Provider Selector Card */}
              <div className="p-3.5 rounded-xl bg-cyan-950/25 border border-cyan-800/50 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-cyan-200 flex items-center gap-1.5">
                    <Cpu className="w-4 h-4 text-cyan-400 shrink-0" />
                    <span>{t('studios.voice.stt.providerLabel', { count: connectedEndpoints.length })}</span>
                  </label>
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="text-[11px] text-cyan-300 hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
                      title={t('studios.voice.stt.manageKeysTooltip')}
                    >
                      <Settings className="w-3 h-3" />
                      <span>{t('studios.voice.stt.settingsLabel')}</span>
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
                          ? t('studios.voice.stt.sublabelType', { type: ep.type })
                          : (ep.endpoint ? t('studios.voice.stt.sublabelEndpoint', { endpoint: ep.endpoint }) : ''),
                        badge: ep.id === (effectiveEndpoint?.id || selectedEndpointId) ? t('studios.voice.stt.badgeActive') : ''
                      }))}
                      colorTheme="cyan"
                      searchPlaceholder={t('studios.voice.stt.searchProviderPlaceholder')}
                      placeholder={t('studios.voice.stt.selectProviderPlaceholder')}
                    />
                    <div className="flex items-center justify-between text-[11px] text-gray-400 mt-1.5 px-0.5">
                      <span>{t('studios.voice.stt.activeProviderPrefix')} <strong className="text-cyan-300 font-medium">{effectiveEndpoint?.name}</strong></span>
                      <span className="text-[10px] text-cyan-400 font-mono">{t('studios.voice.stt.apiKeyActiveBadge')}</span>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg bg-amber-950/40 border border-amber-800/60 flex items-start justify-between gap-3 text-xs">
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-semibold text-amber-300">{t('studios.voice.stt.noApiKeyTitle')}</span>
                        <p className="text-gray-400 text-[11px] mt-0.5">
                          {t('studios.voice.stt.noApiKeyDesc')}
                        </p>
                      </div>
                    </div>
                    {onOpenSettings && (
                      <button
                        type="button"
                        onClick={onOpenSettings}
                        className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold whitespace-nowrap transition-colors"
                      >
                        {t('studios.voice.stt.goToSettingsBtn')}
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Model automatically mapped from API */}
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1 flex items-center justify-between">
                  <span>{t('studios.voice.stt.whisperModelLabel')}</span>
                  <span className="text-[10px] text-cyan-400 font-mono truncate max-w-[140px]" title={t('studios.voice.stt.fromEndpointTooltip', { name: effectiveEndpoint?.name || 'API' })}>
                    {effectiveEndpoint?.name || t('studios.voice.stt.fromApiFallback')} ✓
                  </span>
                </label>
                <ModelSelect
                  value={selectedWhisperModel}
                  onChange={setSelectedWhisperModel}
                  models={availableSTTModels}
                  placeholder={t('studios.voice.stt.selectModelPlaceholder')}
                  className="w-full"
                  buttonClassName="w-full justify-between bg-ide-subpanel hover:bg-ide-panel border border-ide-border text-white text-xs px-2.5 py-1.5 rounded-lg"
                  showPrice={true}
                  align="left"
                />
              </div>

              {/* Informative Model Compatibility Hint */}
              <div className="p-2.5 rounded-lg bg-cyan-950/20 border border-cyan-900/40 text-[11px] text-cyan-300/90 leading-tight">
                💡 <span className="font-semibold text-cyan-200">{t('studios.voice.stt.modelMappingHintTitle')}</span> {t('studios.voice.stt.modelMappingHintDesc', { name: effectiveEndpoint?.name || 'OpenAI' })}
              </div>
            </div>
          )}

          {/* 1. Mode Microphone */}
          {inputMode === 'mic' && (
            <div className="pt-2">
              <button
                type="button"
                onClick={isRecording ? stopRecording : startRecording}
                className={`w-full py-6 rounded-2xl border flex flex-col items-center justify-center gap-2 transition-all ${
                  isRecording
                    ? 'border-rose-500 bg-rose-950/40 text-rose-300 shadow-lg shadow-rose-950/50 animate-pulse'
                    : 'border-ide-border bg-ide-subpanel hover:border-cyan-500/60 hover:bg-ide-card text-gray-200 hover:scale-[1.01]'
                }`}
              >
                {isRecording ? (
                  <>
                    <Square className="w-8 h-8 text-rose-400 fill-current" />
                    <span className="text-sm font-bold">{t('studios.voice.stt.stopRecordingBtn')}</span>
                    <span className="text-xs font-mono text-rose-400">{recordingDuration}s</span>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 mb-1">
                      <Mic className="w-6 h-6" />
                    </div>
                    <span className="text-sm font-bold">{t('studios.voice.stt.startRecordingBtn')}</span>
                    <span className="text-[11px] text-gray-400">
                      {engine === 'browser' ? t('studios.voice.stt.liveBrowserHint') : t('studios.voice.stt.whisperModelHint', { model: selectedWhisperModel })}
                    </span>
                  </>
                )}
              </button>

              {/* Audio Level Visualizer */}
              {isRecording && (
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-[11px] text-gray-400">{t('studios.voice.stt.levelLabel')}</span>
                  <div className="flex-1 h-2 bg-ide-subpanel rounded-full overflow-hidden border border-ide-border">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-rose-500 transition-all duration-75"
                      style={{ width: `${Math.min(100, Math.max(5, audioLevel * 250))}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2. Mode File Upload */}
          {inputMode === 'upload' && (
            <div className="pt-2">
              <div
                onClick={() => fileInputRef.current?.click()}
                className="p-8 rounded-2xl border-2 border-dashed border-ide-border hover:border-cyan-500/60 bg-ide-subpanel hover:bg-ide-card cursor-pointer flex flex-col items-center justify-center text-center gap-2 transition-all"
              >
                <FileAudio className="w-10 h-10 text-cyan-400 mb-1" />
                <span className="text-xs font-semibold text-white">
                  {uploadedFileName || t('studios.voice.stt.dropAudioHint')}
                </span>
                <span className="text-[11px] text-gray-500">
                  {t('studios.voice.stt.supportedFormatsHint')}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {audioUrl && (
                <div className="mt-4 space-y-3">
                  <AudioPlayer src={audioUrl} title={uploadedFileName || t('studios.voice.stt.audioFileFallbackTitle')} />
                  
                  <button
                    type="button"
                    disabled={loading || !effectiveEndpoint?.apiKey}
                    onClick={() => handleTranscribeWithWhisper()}
                    className={`w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                      loading || !effectiveEndpoint?.apiKey
                        ? 'bg-ide-subpanel text-gray-500 border border-ide-border cursor-not-allowed'
                        : 'bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white shadow-lg shadow-cyan-950/40'
                    }`}
                  >
                    {loading ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>{t('studios.voice.stt.transcribingBtn')}</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>{t('studios.voice.stt.transcribeFileBtn', { model: selectedWhisperModel })}</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Error Message */}
          {error && (
            error === 'network_google_blocked' ? (
              <div className="p-3.5 rounded-xl bg-amber-950/40 border border-amber-800/60 text-xs text-amber-200 space-y-2 animate-fadeIn">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-semibold text-amber-100">
                      {t('studios.voice.stt.googleBlockedTitle')}
                    </p>
                    <p className="text-gray-300 leading-relaxed text-[11px]">
                      {t('studios.voice.stt.googleBlockedDesc')}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 pt-1 pl-6">
                  <button
                    type="button"
                    onClick={() => {
                      setEngine('whisper');
                      setError(null);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{t('studios.voice.stt.switchToWhisperBtn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setError(null)}
                    className="px-2.5 py-1.5 rounded-lg text-gray-400 hover:text-white text-xs transition-colors"
                  >
                    {t('studios.voice.stt.closeBtn')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-800/60 text-xs text-rose-300 flex items-start justify-between gap-2">
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                  <span>{error}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="text-gray-400 hover:text-white p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )
          )}
        </div>
      </div>

      {/* Right Column: Transcription Output & Actions */}
      <div className="flex-1 flex flex-col gap-4">
        <div className="p-5 rounded-2xl bg-ide-card border border-ide-border shadow-xl flex flex-col flex-1 gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>{t('studios.voice.stt.resultHeading')}</span>
            </h3>

            {/* Action Bar */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!transcript}
                onClick={handleCopy}
                className="px-2.5 py-1 rounded-lg bg-ide-subpanel hover:bg-ide-border text-gray-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                title={t('studios.voice.stt.copyTooltip')}
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? t('studios.voice.stt.copiedBtn') : t('studios.voice.stt.copyBtn')}</span>
              </button>

              <button
                type="button"
                disabled={!transcript}
                onClick={handleDownloadText}
                className="p-1 rounded-lg bg-ide-subpanel hover:bg-ide-border text-gray-400 hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                title={t('studios.voice.stt.downloadTxtTooltip')}
              >
                <Download className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Editable Text Area */}
          <div className="flex-1 flex flex-col relative min-h-[220px]">
            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder={t('studios.voice.stt.resultPlaceholder')}
              className="flex-1 w-full p-4 rounded-xl bg-ide-subpanel border border-ide-border text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-cyan-500 leading-relaxed font-sans resize-y"
            />
            {interimText && (
              <div className="mt-1 px-3 py-1.5 text-xs text-cyan-400 italic bg-cyan-950/20 border border-cyan-800/40 rounded-lg">
                {t('studios.voice.stt.interimPrefix', { text: interimText })}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-gray-500 px-1 font-mono">
            <span>{t('studios.voice.stt.statsSummary', { chars: transcript.length, words: wordCount })}</span>
            {isRecording && <span className="text-cyan-400 animate-pulse">{t('studios.voice.stt.liveRecordingIndicator')}</span>}
          </div>

          {/* Workflow Integration Buttons */}
          <div className="pt-2 border-t border-ide-border/60 flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={!transcript}
              onClick={() => {
                if (onInsertIntoEditor && transcript) {
                  onInsertIntoEditor(transcript);
                }
              }}
              className="flex-1 py-2 px-3 rounded-xl bg-ide-subpanel hover:bg-emerald-950/40 text-gray-300 hover:text-emerald-300 border border-ide-border hover:border-emerald-700/60 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              title={t('studios.voice.stt.insertIntoEditorTooltip')}
            >
              <FileCode className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('studios.voice.stt.insertIntoEditorBtn')}</span>
            </button>

            <button
              type="button"
              disabled={!transcript}
              onClick={() => {
                if (onSendToChat && transcript) {
                  onSendToChat(transcript);
                }
              }}
              className="flex-1 py-2 px-3 rounded-xl bg-ide-subpanel hover:bg-blue-950/40 text-gray-300 hover:text-blue-300 border border-ide-border hover:border-blue-700/60 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              title={t('studios.voice.stt.sendToChatTooltip')}
            >
              <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
              <span>{t('studios.voice.stt.sendToChatBtn')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
