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
  Cpu
} from 'lucide-react';
import {
  createAudioRecorder,
  isSpeechRecognitionSupported,
  startBrowserSpeechRecognition,
  transcribeAudioCloud,
  saveVoiceHistoryItem,
  getAvailableSTTModelsForEndpoint
} from '../../utils/voiceUtils';
import AudioPlayer from './AudioPlayer';

export default function SpeechToTextTab({
  activeVoiceEndpoint = null,
  currentEndpoints = [],
  providerModelsCache = null,
  onInsertIntoEditor,
  onSendToChat,
  onOpenSettings
}) {
  const [inputMode, setInputMode] = useState('mic'); // 'mic' | 'upload'
  const [engine, setEngine] = useState('browser'); // 'browser' | 'whisper'
  const [language, setLanguage] = useState('de-DE');
  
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

  // Resolve effective STT endpoint from Settings (OpenAI / Groq)
  const effectiveEndpoint = useMemo(() => {
    if (activeVoiceEndpoint && activeVoiceEndpoint.apiKey) return activeVoiceEndpoint;
    const list = Array.isArray(currentEndpoints) ? currentEndpoints : [];
    const kieEp = list.find(e => e.apiKey && (e.id === 'kie' || e.type === 'kie' || (e.endpoint || '').includes('kie.ai')));
    if (kieEp) return kieEp;
    const groqEp = list.find(e => e.apiKey && (e.id === 'groq' || (e.endpoint || '').includes('groq.com')));
    if (groqEp) return groqEp;
    const openaiEp = list.find(e => e.apiKey && (e.id === 'openai' || (e.endpoint || '').includes('openai.com')));
    if (openaiEp) return openaiEp;
    const audioEp = list.find(e => e.apiKey && Array.isArray(e.capabilities) && e.capabilities.includes('audio'));
    if (audioEp) return audioEp;
    return activeVoiceEndpoint;
  }, [activeVoiceEndpoint, currentEndpoints]);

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
          throw new Error('Dein Browser unterstützt Web Speech Recognition nicht. Bitte wähle die Whisper API.');
        }

        const recog = startBrowserSpeechRecognition({
          language,
          onResult: ({ finalText, interimText: interim }) => {
            if (finalText) {
              setTranscript(prev => (prev ? `${prev} ${finalText}` : finalText).trim());
            }
            setInterimText(interim);
          },
          onError: (err) => {
            console.warn('SpeechRecognition Fehler:', err);
            if (err.error !== 'no-speech') {
              setError(`Erkennungsfehler: ${err.error || err.message}`);
            }
          }
        });
        recognitionRef.current = recog;
      }

      // Start MediaRecorder for audio level & blob capture
      const rec = await createAudioRecorder();
      recorderRef.current = rec;
      rec.start();
      setIsRecording(true);
      setRecordingDuration(0);

      const startTime = Date.now();
      timerRef.current = setInterval(() => {
        setRecordingDuration(Math.floor((Date.now() - startTime) / 1000));
      }, 500);

      levelIntervalRef.current = setInterval(() => {
        if (rec.getAudioLevel) {
          setAudioLevel(rec.getAudioLevel());
        }
      }, 80);
    } catch (err) {
      setError(`Mikrofon-Fehler: ${err.message}`);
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
              title: `Transkript (Live Browser): ${transcript.slice(0, 30)}...`,
              text: transcript,
              audioBlob: res.blob,
              duration: recordingDuration,
              engine: 'browser'
            });
          }
        }
      } catch (err) {
        setError(`Fehler beim Beenden der Aufnahme: ${err.message}`);
      }
    }
  };

  // 3. File Upload Handler
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|m4a|webm|ogg)$/i)) {
      setError('Bitte wähle eine gültige Audio-Datei aus (.mp3, .wav, .m4a, .webm, .ogg).');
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
      setError('Keine Audio-Datei zur Transkription vorhanden.');
      return;
    }
    if (!effectiveEndpoint?.apiKey) {
      setError('Kein API-Key für Whisper hinterlegt. Bitte trage einen Key in Settings → API Config ein.');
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
        language: language.slice(0, 2),
        model: selectedWhisperModel || 'whisper-1'
      });

      setTranscript(text);
      await saveVoiceHistoryItem({
        type: 'stt',
        title: `Transkript (${selectedWhisperModel}): ${text.slice(0, 30)}...`,
        text,
        audioBlob: targetBlob,
        engine: selectedWhisperModel
      });
    } catch (err) {
      setError(err.message || 'Transkription fehlgeschlagen.');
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
      console.warn('Kopieren fehlgeschlagen:', err);
    }
  };

  // Action: Download text file
  const handleDownloadText = () => {
    if (!transcript) return;
    const blob = new Blob([transcript], { type: 'text/plain;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `transkript_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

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
              <h2 className="text-base font-semibold text-white">Speech to Text (STT)</h2>
            </div>

            {/* Mode Switcher */}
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
                Mikrofon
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
                Datei-Upload
              </button>
            </div>
          </div>

          {/* Settings: Engine & Language */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                Erkennungs-Engine
              </label>
              <select
                value={engine}
                onChange={(e) => setEngine(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="browser">🌐 Web Speech (Live & Kostenlos)</option>
                <option value="whisper">🤖 Whisper API (KI-Transkription)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-gray-400 mb-1">
                Sprache
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 focus:outline-none focus:border-cyan-500"
              >
                <option value="de-DE">Deutsch (de-DE)</option>
                <option value="en-US">Englisch (en-US)</option>
                <option value="es-ES">Spanisch (es-ES)</option>
                <option value="fr-FR">Französisch (fr-FR)</option>
                <option value="auto">Automatisch erkennen</option>
              </select>
            </div>
          </div>

          {/* Whisper API Settings (Key & Model from Settings) */}
          {engine === 'whisper' && (
            <div className="space-y-3 pt-1">
              {effectiveEndpoint && effectiveEndpoint.apiKey ? (
                <div className="p-3 rounded-xl bg-cyan-950/25 border border-cyan-800/50 flex items-start gap-2.5">
                  <Cpu className="w-4 h-4 text-cyan-400 flex-shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <div className="font-semibold text-cyan-200 flex items-center gap-1.5">
                      <span>KI-Transkription: {effectiveEndpoint.name}</span>
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-mono">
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
                        Trage einen API-Key für OpenAI oder Groq in <strong>Settings → API Config</strong> ein.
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

              {/* Model automatically mapped from API */}
              <div>
                <label className="block text-[11px] font-medium text-gray-400 mb-1 flex items-center justify-between">
                  <span>Whisper-Modell</span>
                  <span className="text-[10px] text-cyan-400 font-mono">Aus API zugeordnet ✓</span>
                </label>
                <select
                  value={selectedWhisperModel}
                  onChange={(e) => setSelectedWhisperModel(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 focus:outline-none focus:border-cyan-500"
                >
                  {availableSTTModels.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name || m.id}
                    </option>
                  ))}
                </select>
              </div>

              {/* Informative Model Compatibility Hint */}
              <div className="p-2.5 rounded-lg bg-cyan-950/20 border border-cyan-900/40 text-[11px] text-cyan-300/90 leading-tight">
                💡 <span className="font-semibold text-cyan-200">Modell-Zuordnung:</span> Whisper-Modelle werden automatisch aus dem in Settings konfigurierten Anbieter ({effectiveEndpoint?.name || 'OpenAI'}) geladen.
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
                    <span className="text-sm font-bold">Aufnahme beenden</span>
                    <span className="text-xs font-mono text-rose-400">{recordingDuration}s</span>
                  </>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-full bg-cyan-600/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 mb-1">
                      <Mic className="w-6 h-6" />
                    </div>
                    <span className="text-sm font-bold">Aufnahme starten & sprechen</span>
                    <span className="text-[11px] text-gray-400">
                      {engine === 'browser' ? 'Erkennt Text live beim Sprechen' : `Transkribiert per ${selectedWhisperModel}`}
                    </span>
                  </>
                )}
              </button>

              {/* Audio Level Visualizer */}
              {isRecording && (
                <div className="mt-4 flex items-center gap-2">
                  <span className="text-[11px] text-gray-400">Pegel:</span>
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
                  {uploadedFileName || 'Audiodatei hier ablegen oder auswählen'}
                </span>
                <span className="text-[11px] text-gray-500">
                  Unterstützt .mp3, .wav, .m4a, .webm, .ogg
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
                  <AudioPlayer src={audioUrl} title={uploadedFileName || 'Audiodatei'} />
                  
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
                        <span>Wird transkribiert...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Datei mit {selectedWhisperModel} transkribieren</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-800/60 text-xs text-rose-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
              <span>{error}</span>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Transcription Output & Actions */}
      <div className="flex-1 flex flex-col gap-4">
        <div className="p-5 rounded-2xl bg-ide-card border border-ide-border shadow-xl flex flex-col flex-1 gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" />
              <span>Transkriptions-Ergebnis</span>
            </h3>

            {/* Action Bar */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={!transcript}
                onClick={handleCopy}
                className="px-2.5 py-1 rounded-lg bg-ide-subpanel hover:bg-ide-border text-gray-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                title="Transkript in Zwischenablage kopieren"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Kopiert!' : 'Kopieren'}</span>
              </button>

              <button
                type="button"
                disabled={!transcript}
                onClick={handleDownloadText}
                className="p-1 rounded-lg bg-ide-subpanel hover:bg-ide-border text-gray-400 hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                title="Als Textdatei (.txt) herunterladen"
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
              placeholder="Hier erscheint dein gesprochener oder transkribierter Text..."
              className="flex-1 w-full p-4 rounded-xl bg-ide-subpanel border border-ide-border text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-cyan-500 leading-relaxed font-sans resize-y"
            />
            {interimText && (
              <div className="mt-1 px-3 py-1.5 text-xs text-cyan-400 italic bg-cyan-950/20 border border-cyan-800/40 rounded-lg">
                Spracherkennung: {interimText}...
              </div>
            )}
          </div>

          <div className="flex items-center justify-between text-[11px] text-gray-500 px-1 font-mono">
            <span>{transcript.length} Zeichen · ~{transcript.trim().split(/\s+/).filter(Boolean).length} Wörter</span>
            {isRecording && <span className="text-cyan-400 animate-pulse">● Live-Aufnahme läuft...</span>}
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
              title="Text in die aktive Datei im Code-Editor einfügen"
            >
              <FileCode className="w-3.5 h-3.5 text-emerald-400" />
              <span>In Code-Editor einfügen</span>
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
              title="Text als Prompt an den KI-Chat senden"
            >
              <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
              <span>An KI-Chat senden</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
