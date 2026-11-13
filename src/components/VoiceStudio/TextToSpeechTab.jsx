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
  getStoredClonedVoices,
  saveVoiceHistoryItem,
  getAvailableTTSModelsForEndpoint
} from '../../utils/voiceUtils';
import AudioPlayer from './AudioPlayer';

const SAMPLE_TEXTS = [
  {
    title: 'Code-Erklärung',
    text: 'Hier ist eine kurze Zusammenfassung unseres Code-Architekturplans: Das Frontend nutzt React mit modularen Komponenten, Tailwind CSS und lokale Speicherung über IndexedDB.'
  },
  {
    title: 'Begrüßung',
    text: 'Hallo und herzlich willkommen! Ich bin dein persönlicher KI-Assistent. Wie kann ich dir heute beim Programmieren und Konzipieren helfen?'
  },
  {
    title: 'Podcast-Intro',
    text: 'Willkommen zur neuesten Ausgabe von Mosaicoder Insights! Heute sprechen wir über KI-gestützte Entwicklung, Fullstack-Architektur und smarte Sprachinterfaces.'
  }
];

const OPENAI_VOICES = [
  { id: 'alloy', name: 'Alloy (Ausgewogen & Klar)' },
  { id: 'echo', name: 'Echo (Warm & Tief)' },
  { id: 'fable', name: 'Fable (Dynamisch & Erzählerisch)' },
  { id: 'onyx', name: 'Onyx (Autoritativ & Kräftig)' },
  { id: 'nova', name: 'Nova (Freundlich & Lebendig)' },
  { id: 'shimmer', name: 'Shimmer (Hell & Ausdrücklich)' }
];

const GEMINI_VOICES = [
  { id: 'Puck', name: 'Puck (Ausgewogen & Natürlich)' },
  { id: 'Charon', name: 'Charon (Tief & Ruhig)' },
  { id: 'Kore', name: 'Kore (Klar & Freundlich)' },
  { id: 'Fenrir', name: 'Fenrir (Markant & Kräftig)' },
  { id: 'Aoede', name: 'Aoede (Sanft & Melodisch)' }
];

export default function TextToSpeechTab({
  preselectedVoice = null,
  activeVoiceEndpoint = null,
  currentEndpoints = [],
  providerModelsCache = null,
  activeFileContent = '',
  onOpenSettings
}) {
  const [text, setText] = useState('Hallo! Dies ist ein Test der Sprachausgabe in Mosaicoder.');
  const [voiceCategory, setVoiceCategory] = useState(preselectedVoice ? 'cloned' : 'browser'); // 'cloned' | 'cloud' | 'browser'
  
  // Cloned Voices
  const [clonedVoices, setClonedVoices] = useState([]);
  const [selectedCloneId, setSelectedCloneId] = useState(preselectedVoice?.id || '');

  // Browser Voices
  const [browserVoices, setBrowserVoices] = useState([]);
  const [selectedBrowserVoice, setSelectedBrowserVoice] = useState('');
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [isBrowserSpeaking, setIsBrowserSpeaking] = useState(false);

  // Effective AI Endpoint resolved from Settings
  const effectiveEndpoint = useMemo(() => {
    if (activeVoiceEndpoint && activeVoiceEndpoint.apiKey) return activeVoiceEndpoint;
    const list = Array.isArray(currentEndpoints) ? currentEndpoints : [];
    const foundKie = list.find(e => e.apiKey && (e.id === 'kie' || e.type === 'kie' || (e.endpoint || '').includes('kie.ai')));
    if (foundKie) return foundKie;
    const foundAudio = list.find(e => e.apiKey && (e.id === 'elevenlabs' || (Array.isArray(e.capabilities) && e.capabilities.includes('audio'))));
    if (foundAudio) return foundAudio;
    const foundOpenAI = list.find(e => e.apiKey && (e.id === 'openai' || (e.endpoint || '').includes('openai.com')));
    if (foundOpenAI) return foundOpenAI;
    const foundGroq = list.find(e => e.apiKey && (e.id === 'groq' || (e.endpoint || '').includes('groq.com')));
    if (foundGroq) return foundGroq;
    return activeVoiceEndpoint;
  }, [activeVoiceEndpoint, currentEndpoints]);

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

  // Load browser & cloned voices
  useEffect(() => {
    const unsubscribe = subscribeBrowserVoices((voices) => {
      setBrowserVoices(voices);
      if (voices.length > 0 && !selectedBrowserVoice) {
        const deVoice = voices.find(v => v.lang.startsWith('de'));
        setSelectedBrowserVoice(deVoice ? deVoice.name : voices[0].name);
      }
    });

    const loadClones = async () => {
      const list = await getStoredClonedVoices();
      setClonedVoices(list);
      if (list.length > 0 && !selectedCloneId) {
        setSelectedCloneId(list[0].id);
      }
    };
    loadClones();

    return () => {
      unsubscribe();
      stopBrowserSpeech();
    };
  }, []);

  // Update when preselected voice changes
  useEffect(() => {
    if (preselectedVoice) {
      setVoiceCategory('cloned');
      setSelectedCloneId(preselectedVoice.id);
    }
  }, [preselectedVoice]);

  // Action: Paste from Clipboard
  const handlePasteClipboard = async () => {
    try {
      const clip = await navigator.clipboard.readText();
      if (clip) setText(clip);
    } catch (err) {
      console.warn('Zwischenablage konnte nicht gelesen werden:', err);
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
      setError('Bitte gib einen Text ein.');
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
          setError(err.message || 'Browser-Sprachausgabe fehlgeschlagen.');
        }
      });

      saveVoiceHistoryItem({
        type: 'tts',
        title: `TTS (Browser): ${text.slice(0, 30)}...`,
        text: text.trim(),
        voiceName: selectedBrowserVoice,
        engine: 'browser'
      });
      return;
    }

    // 2. Cloned Voice with AI
    if (voiceCategory === 'cloned') {
      const clone = clonedVoices.find(c => c.id === selectedCloneId);
      if (!clone) {
        setError('Bitte wähle eine geklonte Stimme aus.');
        return;
      }

      if (!effectiveEndpoint?.apiKey) {
        setError('Kein API-Key für KI-Stimmensynthese konfiguriert. Bitte hinterlege einen Key in Settings → API Config.');
        return;
      }

      setLoading(true);
      try {
        const isElevenLabs = effectiveEndpoint?.endpoint?.includes('elevenlabs.io') || effectiveEndpoint?.type === 'elevenlabs';
        if (clone.remoteVoiceId && isElevenLabs) {
          const res = await generateElevenLabsTTS({
            text: text.trim(),
            voiceId: clone.remoteVoiceId,
            apiKey: effectiveEndpoint.apiKey
          });
          setGeneratedAudioUrl(res.audioUrl);
          setGeneratedBlob(res.blob);
          await saveVoiceHistoryItem({
            type: 'tts',
            title: `TTS KI-Klon (${clone.name}): ${text.slice(0, 30)}...`,
            text: text.trim(),
            audioBlob: res.blob,
            voiceName: clone.name,
            engine: 'elevenlabs_clone'
          });
        } else {
          // Für Kie.ai, OpenAI oder custom Gateway: Synthese mit dem konfigurierten Klon-Modell
          const targetModel = clone.cloneModel || cloudModel || 'elevenlabs/text-to-speech-multilingual-v2';
          const res = await generateOpenAITTS({
            text: text.trim(),
            model: targetModel,
            voice: 'alloy',
            apiKey: effectiveEndpoint.apiKey,
            endpoint: effectiveEndpoint.endpoint
          });
          setGeneratedAudioUrl(res.audioUrl);
          setGeneratedBlob(res.blob);
          await saveVoiceHistoryItem({
            type: 'tts',
            title: `TTS KI-Klon (${clone.name}): ${text.slice(0, 30)}...`,
            text: text.trim(),
            audioBlob: res.blob,
            voiceName: clone.name,
            engine: targetModel
          });
        }
      } catch (err) {
        setError(err.message || 'Fehler bei der Synthese mit der geklonten KI-Stimme.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // 3. Cloud KI (OpenAI / ElevenLabs)
    if (voiceCategory === 'cloud') {
      if (!effectiveEndpoint?.apiKey) {
        setError('Kein API-Key konfiguriert. Bitte hinterlege deinen Key in Settings → API Config.');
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
            title: `TTS ElevenLabs (${cloudModel}): ${text.slice(0, 30)}...`,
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
            speed: cloudSpeed
          });

          setGeneratedAudioUrl(res.audioUrl);
          setGeneratedBlob(res.blob);

          await saveVoiceHistoryItem({
            type: 'tts',
            title: `TTS (${selectedCloudVoice}): ${text.slice(0, 30)}...`,
            text: text.trim(),
            audioBlob: res.blob,
            voiceName: selectedCloudVoice,
            engine: cloudModel
          });
        }
      } catch (err) {
        setError(err.message || 'Cloud TTS fehlgeschlagen.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleStop = () => {
    stopBrowserSpeech();
    setIsBrowserSpeaking(false);
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row gap-6 p-6 overflow-y-auto bg-ide-bg text-gray-200">
      {/* Left Column: Text Input & Presets */}
      <div className="flex-1 flex flex-col gap-4 max-w-xl">
        <div className="p-5 rounded-2xl bg-ide-card border border-ide-border shadow-xl flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-emerald-950/40">
                <Volume2 className="w-4 h-4" />
              </div>
              <h2 className="text-base font-semibold text-white">Text to Speech</h2>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={handlePasteClipboard}
                className="px-2 py-1 rounded-md bg-ide-subpanel hover:bg-ide-border text-gray-300 hover:text-white flex items-center gap-1 transition-colors"
                title="Aus Zwischenablage einfügen"
              >
                <Clipboard className="w-3.5 h-3.5 text-gray-400" />
                <span>Einfügen</span>
              </button>
              {activeFileContent && (
                <button
                  type="button"
                  onClick={handleInsertEditorCode}
                  className="px-2 py-1 rounded-md bg-ide-subpanel hover:bg-ide-border text-gray-300 hover:text-white flex items-center gap-1 transition-colors"
                  title="Code aus aktiver Datei übernehmen"
                >
                  <FileCode className="w-3.5 h-3.5 text-blue-400" />
                  <span>Editor-Code</span>
                </button>
              )}
            </div>
          </div>

          {/* Quick Presets */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] text-gray-500">Vorlagen:</span>
            {SAMPLE_TEXTS.map((s, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setText(s.text)}
                className="px-2 py-0.5 rounded-full text-[11px] bg-ide-subpanel hover:bg-emerald-950/40 hover:text-emerald-300 border border-ide-border hover:border-emerald-700/50 text-gray-400 transition-colors"
              >
                {s.title}
              </button>
            ))}
          </div>

          {/* Text Area */}
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            placeholder="Schreibe oder füge hier den Text ein, der gesprochen werden soll..."
            className="w-full p-3.5 rounded-xl bg-ide-subpanel border border-ide-border text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-emerald-500 leading-relaxed resize-y font-sans"
          />

          <div className="flex justify-between text-[11px] text-gray-500 px-1 font-mono">
            <span>{text.length} Zeichen · ~{text.trim().split(/\s+/).filter(Boolean).length} Wörter</span>
            <span>Geschätzte Dauer: ~{Math.ceil(text.length / 15)}s</span>
          </div>
        </div>

        {/* Output & Player Card */}
        {generatedAudioUrl && (
          <div className="p-5 rounded-2xl bg-ide-card border border-emerald-500/40 shadow-xl">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-emerald-300 flex items-center gap-1.5">
                <Check className="w-4 h-4 text-emerald-400" />
                Audio erfolgreich generiert
              </span>
              <span className="text-[10px] text-gray-400 font-mono">Im Verlauf gesichert</span>
            </div>
            <AudioPlayer src={generatedAudioUrl} title="TTS Sprachausgabe" fileName="speech.mp3" />
          </div>
        )}
      </div>

      {/* Right Column: Engine & Voice Settings */}
      <div className="flex-1 flex flex-col gap-5 max-w-lg">
        <div className="p-5 rounded-2xl bg-ide-card border border-ide-border shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sliders className="w-4 h-4 text-emerald-400" />
              <span>Stimme & Engine auswählen</span>
            </h3>

            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-ide-subpanel transition-colors"
                title="API-Konfiguration in den Settings öffnen"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Voice Category Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 bg-ide-subpanel rounded-xl border border-ide-border text-xs">
            <button
              type="button"
              onClick={() => setVoiceCategory('browser')}
              className={`py-1.5 px-2 rounded-lg font-medium transition-all ${
                voiceCategory === 'browser'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              🌐 Browser
            </button>
            <button
              type="button"
              onClick={() => setVoiceCategory('cloned')}
              className={`py-1.5 px-2 rounded-lg font-medium transition-all ${
                voiceCategory === 'cloned'
                  ? 'bg-cyan-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              🎭 Geklont ({clonedVoices.length})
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
              🤖 Cloud KI
            </button>
          </div>

          {/* 1. Browser Voices Settings */}
          {voiceCategory === 'browser' && (
            <div className="space-y-3.5 pt-1">
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Browser-Stimme auswählen ({browserVoices.length} verfügbar)
                </label>
                <select
                  value={selectedBrowserVoice}
                  onChange={(e) => setSelectedBrowserVoice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 focus:outline-none focus:border-emerald-500"
                >
                  {browserVoices.map((v, i) => (
                    <option key={i} value={v.name}>
                      {v.name} ({v.lang}) {v.default ? '★' : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-500 mt-1">
                  100% kostenlos, offline und direkt von deinem Betriebssystem bereitgestellt.
                </p>
              </div>

              {/* Rate & Pitch */}
              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Tempo:</span>
                    <span className="font-mono text-emerald-400">{rate}x</span>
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
                </div>

                <div>
                  <div className="flex justify-between text-xs text-gray-400 mb-1">
                    <span>Tonhöhe:</span>
                    <span className="font-mono text-emerald-400">{pitch}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="1.5"
                    step="0.1"
                    value={pitch}
                    onChange={(e) => setPitch(parseFloat(e.target.value))}
                    className="w-full h-1 bg-gray-700 rounded appearance-none cursor-pointer accent-emerald-500"
                  />
                </div>
              </div>
            </div>
          )}

          {/* 2. Cloned Voices Settings */}
          {voiceCategory === 'cloned' && (
            <div className="space-y-3 pt-1">
              {clonedVoices.length === 0 ? (
                <div className="p-4 rounded-xl bg-ide-subpanel border border-dashed border-ide-border text-center text-xs text-gray-400">
                  <p className="font-medium text-gray-300 mb-1">Keine geklonten Stimmen vorhanden</p>
                  <p className="text-[11px] text-gray-500">
                    Wechsle zum Tab <strong className="text-cyan-400">Voice Cloning</strong>, um deine erste eigene Stimme mit KI zu klonen.
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Geklonte KI-Stimme auswählen
                  </label>
                  <select
                    value={selectedCloneId}
                    onChange={(e) => setSelectedCloneId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 focus:outline-none focus:border-cyan-500"
                  >
                    {clonedVoices.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (KI-Klon)
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* 3. Cloud KI Voices Settings */}
          {voiceCategory === 'cloud' && (
            <div className="space-y-3.5 pt-1">
              {/* Endpoint Status banner (API Key comes from Settings) */}
              {effectiveEndpoint && effectiveEndpoint.apiKey ? (
                <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-800/50 flex items-start gap-2.5">
                  <Cpu className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <div className="font-semibold text-indigo-200 flex items-center gap-1.5">
                      <span>Provider: {effectiveEndpoint.name}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 font-mono">
                        Settings ✓
                      </span>
                    </div>
                    <div className="text-gray-400 text-[11px] mt-0.5">
                      API-Key aus <strong>Settings → API Config</strong> aktiv.
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/60 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                    <div className="text-xs">
                      <span className="font-semibold text-amber-300">Kein API-Key hinterlegt</span>
                      <p className="text-gray-400 text-[11px] mt-0.5">
                        Trage deinen API-Key in <strong>Settings → API Config</strong> ein, um Cloud-KI-Stimmen zu nutzen.
                      </p>
                    </div>
                  </div>
                  {onOpenSettings && (
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[11px] font-semibold whitespace-nowrap transition-colors"
                    >
                      Zu Settings
                    </button>
                  )}
                </div>
              )}

              {/* Models automatically mapped from API */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1 flex items-center justify-between">
                    <span>TTS-Modell</span>
                    <span className="text-[10px] text-emerald-400 font-mono">Aus API</span>
                  </label>
                  <select
                    value={cloudModel}
                    onChange={(e) => setCloudModel(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 focus:outline-none focus:border-indigo-500"
                  >
                    {availableTTSModels.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name || m.id}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1">
                    Stimme
                  </label>
                  <select
                    value={selectedCloudVoice}
                    onChange={(e) => setSelectedCloudVoice(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 focus:outline-none focus:border-indigo-500"
                  >
                    {((cloudModel || '').toLowerCase().includes('gemini') ? GEMINI_VOICES : OPENAI_VOICES).map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Informative Model Compatibility Hint */}
              <div className="p-2.5 rounded-lg bg-indigo-950/20 border border-indigo-900/40 text-[11px] text-indigo-300/90 leading-tight">
                💡 <span className="font-semibold text-indigo-200">Modell-Zuordnung:</span> Modelle werden automatisch passend zum in Settings aktiven Endpunkt ({effectiveEndpoint?.name || 'OpenAI'}) bereitgestellt.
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
                  <span>Sprache wird generiert...</span>
                </>
              ) : isBrowserSpeaking ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span>Wird gesprochen...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                  <span>
                    {voiceCategory === 'browser' ? 'Text vorlesen' : 'Audio generieren'}
                  </span>
                </>
              )}
            </button>

            {isBrowserSpeaking && (
              <button
                type="button"
                onClick={handleStop}
                className="py-2.5 px-3 rounded-xl bg-rose-950/40 text-rose-300 border border-rose-800/60 hover:bg-rose-900/50 text-xs font-medium flex items-center gap-1 transition-colors"
                title="Wiedergabe stoppen"
              >
                <Square className="w-4 h-4 fill-current" />
                <span>Stopp</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
