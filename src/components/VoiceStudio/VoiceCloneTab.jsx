import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Mic,
  Square,
  Upload,
  Trash2,
  Sparkles,
  Check,
  AlertCircle,
  Volume2,
  Layers,
  ArrowRight,
  Info,
  Settings,
  Cpu,
  ChevronDown
} from 'lucide-react';
import {
  createAudioRecorder,
  getStoredClonedVoices,
  saveClonedVoice,
  deleteClonedVoice,
  cloneVoiceElevenLabs,
  saveVoiceHistoryItem,
  getAvailableTTSModelsForEndpoint
} from '../../utils/voiceUtils';
import AudioPlayer from './AudioPlayer';

export default function VoiceCloneTab({
  onSelectVoiceForTTS,
  activeVoiceEndpoint = null,
  currentEndpoints = [],
  providerModelsCache = null,
  onOpenSettings
}) {
  const [voices, setVoices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // New Voice Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  // Selected Endpoint & Model
  const [selectedEndpointId, setSelectedEndpointId] = useState('');
  const [selectedModelId, setSelectedModelId] = useState('');

  // Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const recorderRef = useRef(null);
  const timerRef = useRef(null);
  const levelIntervalRef = useRef(null);

  // Staged Sample
  const [sampleBlob, setSampleBlob] = useState(null);
  const [sampleUrl, setSampleUrl] = useState(null);
  const fileInputRef = useRef(null);

  // Available endpoints with API keys
  const validEndpoints = useMemo(() => {
    const list = Array.isArray(currentEndpoints) ? currentEndpoints : [];
    return list.filter(e => Boolean(e && e.apiKey));
  }, [currentEndpoints]);

  // Default endpoint resolution
  const defaultEndpoint = useMemo(() => {
    if (activeVoiceEndpoint && activeVoiceEndpoint.apiKey) return activeVoiceEndpoint;
    const kieEp = validEndpoints.find(e => e.id === 'kie' || e.type === 'kie' || (e.endpoint || '').includes('kie.ai'));
    if (kieEp) return kieEp;
    const elevenEp = validEndpoints.find(e => e.id === 'elevenlabs' || (e.endpoint || '').includes('elevenlabs.io'));
    if (elevenEp) return elevenEp;
    return validEndpoints[0] || null;
  }, [activeVoiceEndpoint, validEndpoints]);

  // Effective AI Endpoint
  const effectiveEndpoint = useMemo(() => {
    if (selectedEndpointId) {
      const found = validEndpoints.find(e => e.id === selectedEndpointId);
      if (found) return found;
    }
    return defaultEndpoint;
  }, [selectedEndpointId, validEndpoints, defaultEndpoint]);

  // Sync selectedEndpointId
  useEffect(() => {
    if (defaultEndpoint?.id && !selectedEndpointId) {
      setSelectedEndpointId(defaultEndpoint.id);
    }
  }, [defaultEndpoint, selectedEndpointId]);

  // Available Models dynamically resolved for the active endpoint (respecting disabledModels)
  const availableCloneModels = useMemo(() => {
    if (!effectiveEndpoint) return [];
    return getAvailableTTSModelsForEndpoint(effectiveEndpoint, providerModelsCache);
  }, [effectiveEndpoint, providerModelsCache]);

  // Sync selectedModelId with available models
  useEffect(() => {
    if (availableCloneModels.length > 0) {
      if (!availableCloneModels.some(m => m.id === selectedModelId)) {
        setSelectedModelId(availableCloneModels[0].id);
      }
    }
  }, [availableCloneModels, selectedModelId]);

  // Load existing voices
  const loadVoices = async () => {
    try {
      const list = await getStoredClonedVoices();
      setVoices(list);
    } catch (err) {
      console.error('Konnte geklonte Stimmen nicht laden:', err);
    }
  };

  useEffect(() => {
    loadVoices();
  }, []);

  useEffect(() => {
    return () => {
      if (recorderRef.current) {
        recorderRef.current.stop().catch(() => {});
      }
      if (timerRef.current) clearInterval(timerRef.current);
      if (levelIntervalRef.current) clearInterval(levelIntervalRef.current);
    };
  }, []);

  // Start Live Recording
  const startRecording = async () => {
    setError(null);
    setSuccessMsg(null);
    try {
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

  // Stop Recording
  const stopRecording = async () => {
    if (!recorderRef.current) return;
    try {
      if (timerRef.current) clearInterval(timerRef.current);
      if (levelIntervalRef.current) clearInterval(levelIntervalRef.current);
      setIsRecording(false);
      setAudioLevel(0);

      const res = await recorderRef.current.stop();
      setSampleBlob(res.blob);
      setSampleUrl(res.audioUrl);
      recorderRef.current = null;
    } catch (err) {
      setError(`Aufnahme fehlgeschlagen: ${err.message}`);
    }
  };

  // File Upload
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('audio/')) {
      setError('Bitte wähle eine gültige Audio-Datei aus (.mp3, .wav, .m4a, .webm).');
      return;
    }

    const url = URL.createObjectURL(file);
    setSampleBlob(file);
    setSampleUrl(url);
    if (!name) {
      setName(file.name.replace(/\.[^/.]+$/, ''));
    }
    setError(null);
  };

  // Save / Clone Voice with AI
  const handleSaveVoice = async () => {
    if (!name.trim()) {
      setError('Bitte gib einen Namen für die geklonte Stimme ein.');
      return;
    }
    if (!sampleBlob) {
      setError('Bitte nimm zuerst ein Sprach-Sample auf oder lade eine Audiodatei hoch.');
      return;
    }

    if (!effectiveEndpoint || !effectiveEndpoint.apiKey) {
      setError('Kein KI-Voice-Endpoint konfiguriert. Bitte hinterlege einen API-Key in Settings -> API Config.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const remoteVoiceId = await cloneVoiceElevenLabs({
        name: name.trim(),
        description: description.trim(),
        audioBlob: sampleBlob,
        apiKey: effectiveEndpoint.apiKey,
        endpoint: effectiveEndpoint,
        modelId: selectedModelId
      });

      const selectedModelObj = availableCloneModels.find(m => m.id === selectedModelId);

      const newVoice = {
        name: name.trim(),
        description: description.trim(),
        provider: 'ai_clone',
        remoteVoiceId,
        audioBlob: sampleBlob,
        cloneModel: selectedModelId || availableCloneModels[0]?.id || 'voice-model',
        endpointId: effectiveEndpoint.id,
        createdAt: Date.now()
      };

      await saveClonedVoice(newVoice);
      await saveVoiceHistoryItem({
        type: 'clone',
        title: `KI-Stimme geklont: ${name.trim()}`,
        text: `Voice Clone "${name.trim()}" via ${effectiveEndpoint.name} (${selectedModelObj?.name || selectedModelId || 'KI'}) erfolgreich erstellt.`,
        audioBlob: sampleBlob,
        duration: recordingDuration,
        voiceName: name.trim(),
        engine: selectedModelId || 'ai_voice_clone'
      });

      setSuccessMsg(`Stimme "${name.trim()}" wurde erfolgreich mit Modell "${selectedModelObj?.name || selectedModelId}" geklont und gesichert!`);
      setName('');
      setDescription('');
      setSampleBlob(null);
      setSampleUrl(null);
      setRecordingDuration(0);
      await loadVoices();
    } catch (err) {
      setError(err.message || 'Fehler beim Klonen der Stimme über die KI-API.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id, voiceName) => {
    if (!window.confirm(`Möchtest du die Stimme "${voiceName}" wirklich löschen?`)) return;
    await deleteClonedVoice(id);
    await loadVoices();
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row gap-6 p-6 overflow-y-auto bg-ide-bg text-gray-200">
      {/* Left Column: Create New Voice Clone */}
      <div className="flex-1 flex flex-col gap-5 max-w-xl">
        <div className="p-5 rounded-2xl bg-ide-card border border-ide-border shadow-xl">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-950/40">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">KI Voice Cloning</h2>
                <p className="text-xs text-gray-400">
                  Erstelle deinen eigenen KI-Stimmklon aus 10–30 Sek. Sprachprobe mit deinem Wunsch-Modell.
                </p>
              </div>
            </div>

            {onOpenSettings && (
              <button
                type="button"
                onClick={onOpenSettings}
                className="p-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-panel border border-ide-border text-gray-400 hover:text-white transition-colors"
                title="API-Konfiguration in den Settings öffnen"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* AI Provider & Endpoint Selector */}
          {effectiveEndpoint && effectiveEndpoint.apiKey ? (
            <div className="mb-4 p-3 rounded-xl bg-cyan-950/25 border border-cyan-800/50 flex flex-col gap-2">
              <div className="flex items-center justify-between text-xs">
                <div className="font-semibold text-cyan-200 flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                  <span>KI-Endpoint: {effectiveEndpoint.name}</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-300 font-mono">
                    API aktiv ✓
                  </span>
                </div>

                {validEndpoints.length > 1 && (
                  <select
                    value={effectiveEndpoint.id}
                    onChange={(e) => setSelectedEndpointId(e.target.value)}
                    className="px-2 py-0.5 rounded-lg bg-ide-subpanel border border-ide-border text-[11px] text-gray-200 focus:outline-none focus:border-cyan-500"
                  >
                    {validEndpoints.map(ep => (
                      <option key={ep.id} value={ep.id}>
                        {ep.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          ) : (
            <div className="mb-4 p-3.5 rounded-xl bg-amber-950/30 border border-amber-800/60 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                <div className="text-xs">
                  <span className="font-semibold text-amber-300">Kein KI-Voice-Endpoint konfiguriert</span>
                  <p className="text-gray-400 text-[11px] mt-0.5">
                    Voice Cloning erfordert einen konfigurierten KI-Provider (z. B. Kie.ai oder ElevenLabs) in <strong>Settings → API Config</strong>.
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

          {/* Form Fields */}
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                Name der Stimme <span className="text-emerald-400">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="z. B. Meine Stimme, Erzähler, Doc Voice..."
                className="w-full px-3 py-2 rounded-lg bg-ide-subpanel border border-ide-border text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                Beschreibung & Sprachfärbung (optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="z. B. Ruhig, professionell, deutsche Aussprache"
                className="w-full px-3 py-2 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-cyan-500 transition-colors"
              />
            </div>

            {/* Model Selection */}
            {effectiveEndpoint && effectiveEndpoint.apiKey && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-gray-300 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                    <span>KI-Modell für Voice Cloning auswählen</span>
                    <span className="text-emerald-400">*</span>
                  </label>
                  <span className="text-[10px] text-gray-400 font-mono">
                    {availableCloneModels.length} {availableCloneModels.length === 1 ? 'Modell' : 'Modelle'}
                  </span>
                </div>

                {availableCloneModels.length > 0 ? (
                  <div className="space-y-2">
                    <select
                      value={selectedModelId}
                      onChange={(e) => setSelectedModelId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-ide-subpanel border border-ide-border text-xs text-white focus:outline-none focus:border-cyan-500 font-medium transition-colors"
                    >
                      {availableCloneModels.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name || m.label || m.id} ({m.id})
                        </option>
                      ))}
                    </select>

                    {/* Selected model details card */}
                    {(() => {
                      const sel = availableCloneModels.find(m => m.id === selectedModelId);
                      if (!sel) return null;
                      return (
                        <div className="p-2.5 rounded-lg bg-cyan-950/20 border border-cyan-800/40 text-[11px] text-gray-300 flex items-start justify-between gap-2">
                          <div>
                            <div className="font-semibold text-cyan-200">{sel.name || sel.label || sel.id}</div>
                            {sel.desc && <div className="text-gray-400 mt-0.5">{sel.desc}</div>}
                          </div>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 font-mono shrink-0">
                            {sel.id}
                          </span>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-400">
                    Keine Voice-Modelle für diesen Endpunkt hinterlegt.
                  </div>
                )}
              </div>
            )}

            {/* Audio Recording / Upload Section */}
            <div className="pt-2">
              <label className="block text-xs font-medium text-gray-300 mb-2">
                Stimmprobe für die KI aufnehmen oder hochladen
              </label>

              <div className="grid grid-cols-2 gap-3">
                {/* Live Mic Button */}
                <button
                  type="button"
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all ${
                    isRecording
                      ? 'border-rose-500 bg-rose-950/40 text-rose-300 animate-pulse'
                      : 'border-ide-border bg-ide-subpanel hover:border-cyan-500/50 hover:bg-ide-card text-gray-300'
                  }`}
                >
                  {isRecording ? (
                    <>
                      <Square className="w-6 h-6 text-rose-400 fill-current" />
                      <span className="text-xs font-semibold">Aufnahme stoppen</span>
                      <span className="text-[11px] font-mono text-rose-400">{recordingDuration}s</span>
                    </>
                  ) : (
                    <>
                      <Mic className="w-6 h-6 text-cyan-400" />
                      <span className="text-xs font-semibold">Mikrofon starten</span>
                      <span className="text-[11px] text-gray-400">10–30s sprechen</span>
                    </>
                  )}
                </button>

                {/* File Upload Button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 rounded-xl border border-ide-border bg-ide-subpanel hover:border-emerald-500/50 hover:bg-ide-card flex flex-col items-center justify-center gap-2 text-gray-300 transition-all"
                >
                  <Upload className="w-6 h-6 text-emerald-400" />
                  <span className="text-xs font-semibold">Audiodatei wählen</span>
                  <span className="text-[11px] text-gray-400">.mp3, .wav, .m4a</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {/* Live Audio Level indicator */}
              {isRecording && (
                <div className="mt-3 flex items-center gap-2">
                  <span className="text-[11px] text-gray-400">Pegel:</span>
                  <div className="flex-1 h-2 bg-ide-subpanel rounded-full overflow-hidden border border-ide-border">
                    <div
                      className="h-full bg-gradient-to-r from-cyan-500 via-teal-400 to-rose-500 transition-all duration-75"
                      style={{ width: `${Math.min(100, Math.max(5, audioLevel * 250))}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Sample Preview Player */}
              {sampleUrl && (
                <div className="mt-4">
                  <span className="text-xs text-gray-400 block mb-1">Stimmprobe Vorhören:</span>
                  <AudioPlayer src={sampleUrl} title={name || 'Stimmprobe'} fileName="sample.webm" />
                </div>
              )}
            </div>

            {/* Error & Success Messages */}
            {error && (
              <div className="p-3 rounded-lg bg-rose-950/30 border border-rose-800/60 text-xs text-rose-300 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5 text-rose-400" />
                <span>{error}</span>
              </div>
            )}
            {successMsg && (
              <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-800/60 text-xs text-emerald-300 flex items-start gap-2">
                <Check className="w-4 h-4 flex-shrink-0 mt-0.5 text-emerald-400" />
                <span>{successMsg}</span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="button"
              disabled={loading || !sampleBlob || !name.trim() || !effectiveEndpoint?.apiKey}
              onClick={handleSaveVoice}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg transition-all ${
                loading || !sampleBlob || !name.trim() || !effectiveEndpoint?.apiKey
                  ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700/50'
                  : 'bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white shadow-emerald-950/40 active:scale-[0.99]'
              }`}
            >
              {loading ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Klonung mit KI läuft...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Stimme mit KI klonen & speichern</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Library of Cloned Voices */}
      <div className="flex-1 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-400" />
            <h3 className="text-sm font-semibold text-white">
              Geklonte KI-Stimmen ({voices.length})
            </h3>
          </div>
          <span className="text-[11px] text-gray-500 font-mono">Dauerhaft in IndexedDB</span>
        </div>

        {voices.length === 0 ? (
          <div className="p-8 rounded-2xl bg-ide-card/50 border border-dashed border-ide-border flex flex-col items-center justify-center text-center text-gray-400">
            <Mic className="w-10 h-10 text-gray-600 mb-2" />
            <div className="text-sm font-medium text-gray-300">Noch keine geklonten Stimmen vorhanden</div>
            <p className="text-xs text-gray-500 max-w-sm mt-1">
              Nimm links eine kurze Stimmprobe auf oder lade eine Audiodatei hoch und wähle dein bevorzugtes KI-Modell, um deine erste eigene Stimme zu klonen.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {voices.map((voice) => (
              <div
                key={voice.id}
                className="p-4 rounded-xl bg-ide-card border border-ide-border hover:border-cyan-500/40 transition-all flex flex-col gap-3 shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                      <Volume2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white flex items-center gap-2">
                        <span>{voice.name}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-cyan-950/40 text-cyan-300 border border-cyan-800/40 font-mono">
                          KI-Klon
                        </span>
                        {voice.cloneModel && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-purple-950/40 text-purple-300 border border-purple-800/40 font-mono" title="Zugewiesenes Klon-Modell">
                            🤖 {voice.cloneModel}
                          </span>
                        )}
                      </div>
                      {voice.description && (
                        <div className="text-[11px] text-gray-400 mt-0.5">{voice.description}</div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDelete(voice.id, voice.name)}
                    className="p-1 text-gray-500 hover:text-rose-400 transition-colors"
                    title="Stimme löschen"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Sample Player */}
                {voice.audioUrl && (
                  <AudioPlayer src={voice.audioUrl} title={`Probe: ${voice.name}`} />
                )}

                {/* Action: Use in TTS */}
                <div className="flex items-center justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (onSelectVoiceForTTS) {
                        onSelectVoiceForTTS(voice);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-cyan-950/40 text-cyan-300 border border-cyan-800/60 hover:bg-cyan-900/60 text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <span>Für Text-to-Speech nutzen</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
