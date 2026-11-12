import React, { useState, useEffect } from 'react';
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
  Globe
} from 'lucide-react';
import {
  getBrowserVoices,
  subscribeBrowserVoices,
  speakWithBrowser,
  stopBrowserSpeech,
  generateCloudTTS,
  generateElevenLabsTTS,
  getStoredClonedVoices,
  saveVoiceHistoryItem,
  COMPATIBLE_TTS_MODELS,
  validateAudioModelCompatibility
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

export default function TextToSpeechTab({ preselectedVoice = null, currentEndpoints = [], activeFileContent = '' }) {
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

  // Cloud Voices (OpenAI / ElevenLabs)
  const [cloudProvider, setCloudProvider] = useState('openai'); // 'openai' | 'elevenlabs'
  const [cloudApiKey, setCloudApiKey] = useState('');
  const [cloudModel, setCloudModel] = useState('tts-1');
  const [selectedCloudVoice, setSelectedCloudVoice] = useState('alloy');
  const [cloudSpeed, setCloudSpeed] = useState(1.0);

  // Output
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState(null);
  const [generatedBlob, setGeneratedBlob] = useState(null);

  // Auto-detect API key from existing configured endpoints in settings
  useEffect(() => {
    if (Array.isArray(currentEndpoints) && currentEndpoints.length > 0) {
      const openaiEp = currentEndpoints.find(e => (e.endpoint || '').includes('openai.com') && e.apiKey);
      if (openaiEp && openaiEp.apiKey && !cloudApiKey) {
        setCloudApiKey(openaiEp.apiKey);
      }
    }
  }, [currentEndpoints]);

  // Load browser & cloned voices
  useEffect(() => {
    const unsubscribe = subscribeBrowserVoices((voices) => {
      setBrowserVoices(voices);
      if (voices.length > 0 && !selectedBrowserVoice) {
        // Prefer German or English voice default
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

    // 2. Cloned Voice
    if (voiceCategory === 'cloned') {
      const clone = clonedVoices.find(c => c.id === selectedCloneId);
      if (!clone) {
        setError('Bitte wähle eine geklonte Stimme aus.');
        return;
      }

      setLoading(true);
      try {
        if (clone.provider === 'elevenlabs' && clone.remoteVoiceId) {
          const res = await generateElevenLabsTTS({
            text: text.trim(),
            voiceId: clone.remoteVoiceId,
            apiKey: cloudApiKey
          });
          setGeneratedAudioUrl(res.audioUrl);
          setGeneratedBlob(res.blob);
          await saveVoiceHistoryItem({
            type: 'tts',
            title: `TTS (${clone.name}): ${text.slice(0, 30)}...`,
            text: text.trim(),
            audioBlob: res.blob,
            voiceName: clone.name,
            engine: 'elevenlabs_clone'
          });
        } else {
          // Local clone: speech with best matching browser voice + sample reference note
          setIsBrowserSpeaking(true);
          speakWithBrowser({
            text: text.trim(),
            rate,
            pitch,
            onEnd: () => setIsBrowserSpeaking(false),
            onError: (err) => {
              setIsBrowserSpeaking(false);
              setError(err.message);
            }
          });
          await saveVoiceHistoryItem({
            type: 'tts',
            title: `TTS Klon (${clone.name}): ${text.slice(0, 30)}...`,
            text: text.trim(),
            voiceName: clone.name,
            engine: 'local_clone'
          });
        }
      } catch (err) {
        setError(err.message || 'Fehler bei der Synthese mit geklonter Stimme.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // 3. Cloud KI (OpenAI)
    if (voiceCategory === 'cloud') {
      if (!cloudApiKey.trim()) {
        setError('Bitte trage einen API-Schlüssel für die Cloud-Generierung ein.');
        return;
      }

      setLoading(true);
      try {
        const res = await generateCloudTTS({
          text: text.trim(),
          apiKey: cloudApiKey.trim(),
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
          engine: 'openai'
        });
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
          <h3 className="text-sm font-semibold text-white flex items-center gap-2">
            <Sliders className="w-4 h-4 text-emerald-400" />
            <span>Stimme & Engine auswählen</span>
          </h3>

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
                    Wechsle zum Tab <strong className="text-cyan-400">Voice Cloning</strong>, um deine erste eigene Stimme zu klonen.
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-gray-300 mb-1">
                    Geklonte Stimme auswählen
                  </label>
                  <select
                    value={selectedCloneId}
                    onChange={(e) => setSelectedCloneId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 focus:outline-none focus:border-cyan-500"
                  >
                    {clonedVoices.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.provider === 'elevenlabs' ? 'ElevenLabs' : 'Lokal'})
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
              <div>
                <label className="block text-xs font-medium text-gray-300 mb-1">
                  Cloud API-Key (OpenAI)
                </label>
                <input
                  type="password"
                  value={cloudApiKey}
                  onChange={(e) => setCloudApiKey(e.target.value)}
                  placeholder="sk-..."
                  className="w-full px-3 py-2 rounded-lg bg-ide-subpanel border border-ide-border text-xs font-mono text-gray-200 placeholder-gray-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-gray-400 mb-1 flex items-center justify-between">
                    <span>TTS-Modell</span>
                    <span className="text-[10px] text-emerald-400 font-mono">Nur Audio</span>
                  </label>
                  <select
                    value={cloudModel}
                    onChange={(e) => setCloudModel(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 focus:outline-none focus:border-indigo-500"
                  >
                    {COMPATIBLE_TTS_MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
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
                    {OPENAI_VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Informative Model Compatibility Hint */}
              <div className="p-2.5 rounded-lg bg-indigo-950/20 border border-indigo-900/40 text-[11px] text-indigo-300/90 leading-tight">
                💡 <span className="font-semibold text-indigo-200">Modell-Hinweis:</span> Text-to-Speech erfordert dedizierte Audio-Synthese-Modelle (wie <span className="font-mono text-white">tts-1</span>). Reine Chat-Modelle (wie <span className="font-mono text-gray-400">gpt-4o</span> oder <span className="font-mono text-gray-400">Claude</span>) können nicht für Sprachausgabe verwendet werden.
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
