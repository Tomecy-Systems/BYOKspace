import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  Square,
  Upload,
  Play,
  Pause,
  Trash2,
  Sparkles,
  Check,
  AlertCircle,
  Volume2,
  Layers,
  ArrowRight,
  Info
} from 'lucide-react';
import {
  createAudioRecorder,
  getStoredClonedVoices,
  saveClonedVoice,
  deleteClonedVoice,
  cloneVoiceElevenLabs,
  saveVoiceHistoryItem
} from '../../utils/voiceUtils';
import AudioPlayer from './AudioPlayer';

export default function VoiceCloneTab({ onSelectVoiceForTTS, currentEndpoints = [] }) {
  const [voices, setVoices] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // New Voice Form State
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [engineType, setEngineType] = useState('local'); // 'local' | 'elevenlabs'
  const [elevenApiKey, setElevenApiKey] = useState('');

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

  // Cleanup object URLs on unmount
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

  // Save / Clone Voice
  const handleSaveVoice = async () => {
    if (!name.trim()) {
      setError('Bitte gib einen Namen für die geklonte Stimme ein.');
      return;
    }
    if (!sampleBlob) {
      setError('Bitte nimm zuerst ein Sprach-Sample auf oder lade eine Audiodatei hoch.');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      let remoteVoiceId = null;

      if (engineType === 'elevenlabs') {
        if (!elevenApiKey.trim()) {
          throw new Error('Bitte gib deinen ElevenLabs API-Schlüssel ein.');
        }
        remoteVoiceId = await cloneVoiceElevenLabs({
          name: name.trim(),
          description: description.trim(),
          audioBlob: sampleBlob,
          apiKey: elevenApiKey.trim()
        });
      }

      const newVoice = {
        name: name.trim(),
        description: description.trim(),
        provider: engineType,
        remoteVoiceId,
        audioBlob: sampleBlob,
        settings: {
          pitch: 1.0,
          rate: 1.0
        }
      };

      const saved = await saveClonedVoice(newVoice);
      await saveVoiceHistoryItem({
        type: 'clone',
        title: `Stimme geklont: ${name.trim()}`,
        text: `Voice Clone Profil "${name.trim()}" erfolgreich erstellt.`,
        audioBlob: sampleBlob,
        duration: recordingDuration,
        voiceName: name.trim(),
        engine: engineType
      });

      setSuccessMsg(`Stimme "${name.trim()}" wurde erfolgreich geklont und gesichert!`);
      setName('');
      setDescription('');
      setSampleBlob(null);
      setSampleUrl(null);
      setRecordingDuration(0);
      await loadVoices();
    } catch (err) {
      setError(err.message || 'Fehler beim Klonen der Stimme.');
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
          <div className="flex items-center gap-2.5 mb-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-950/40">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Neue Stimme klonen</h2>
              <p className="text-xs text-gray-400">
                Nimm eine Stimmprobe auf (10–30 Sek.) oder lade eine saubere Audiodatei hoch.
              </p>
            </div>
          </div>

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
                className="w-full px-3 py-2 rounded-lg bg-ide-subpanel border border-ide-border text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1">
                Beschreibung & Notizen (optional)
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="z. B. Ruhig, professionell, deutsche Sprachfärbung"
                className="w-full px-3 py-2 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-emerald-500 transition-colors"
              />
            </div>

            {/* Engine Selector */}
            <div>
              <label className="block text-xs font-medium text-gray-300 mb-1.5">
                Klon-Technologie / Engine
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEngineType('local')}
                  className={`p-2.5 rounded-lg border text-left text-xs transition-all ${
                    engineType === 'local'
                      ? 'border-emerald-500 bg-emerald-950/30 text-white'
                      : 'border-ide-border bg-ide-subpanel text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <div className="font-semibold text-emerald-400">Lokales Stimmprofil</div>
                  <div className="text-[11px] text-gray-400 mt-0.5">
                    Kostenlos, offline & in IndexedDB gesichert.
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setEngineType('elevenlabs')}
                  className={`p-2.5 rounded-lg border text-left text-xs transition-all ${
                    engineType === 'elevenlabs'
                      ? 'border-emerald-500 bg-emerald-950/30 text-white'
                      : 'border-ide-border bg-ide-subpanel text-gray-400 hover:text-gray-200'
                  }`}
                >
                  <div className="font-semibold text-cyan-400">ElevenLabs Instant Clone</div>
                  <div className="text-[11px] text-gray-400 mt-0.5">
                    Echte KI-Klonung mit Stimm-Synthese per API.
                  </div>
                </button>
              </div>
            </div>

            {engineType === 'elevenlabs' && (
              <div>
                <label className="block text-xs font-medium text-cyan-300 mb-1">
                  ElevenLabs API-Schlüssel
                </label>
                <input
                  type="password"
                  value={elevenApiKey}
                  onChange={(e) => setElevenApiKey(e.target.value)}
                  placeholder="xi-..."
                  className="w-full px-3 py-2 rounded-lg bg-ide-subpanel border border-cyan-800/60 text-xs font-mono text-cyan-200 placeholder-gray-500 focus:outline-none focus:border-cyan-500"
                />
              </div>
            )}

            {/* Audio Recording / Upload Section */}
            <div className="pt-2">
              <label className="block text-xs font-medium text-gray-300 mb-2">
                Stimmprobe aufnehmen oder hochladen
              </label>

              <div className="grid grid-cols-2 gap-3">
                {/* Live Mic Button */}
                <button
                  type="button"
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`p-4 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all ${
                    isRecording
                      ? 'border-rose-500 bg-rose-950/40 text-rose-300 animate-pulse'
                      : 'border-ide-border bg-ide-subpanel hover:border-emerald-500/50 hover:bg-ide-card text-gray-300'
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
                      <Mic className="w-6 h-6 text-emerald-400" />
                      <span className="text-xs font-semibold">Mikrofon starten</span>
                      <span className="text-[11px] text-gray-400">10–30s sprechen</span>
                    </>
                  )}
                </button>

                {/* File Upload Button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="p-4 rounded-xl border border-ide-border bg-ide-subpanel hover:border-cyan-500/50 hover:bg-ide-card flex flex-col items-center justify-center gap-2 text-gray-300 transition-all"
                >
                  <Upload className="w-6 h-6 text-cyan-400" />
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
                      className="h-full bg-gradient-to-r from-emerald-500 via-teal-400 to-rose-500 transition-all duration-75"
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
              disabled={loading || !sampleBlob || !name.trim()}
              onClick={handleSaveVoice}
              className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 shadow-lg transition-all ${
                loading || !sampleBlob || !name.trim()
                  ? 'bg-ide-subpanel text-gray-500 border border-ide-border cursor-not-allowed'
                  : 'bg-gradient-to-r from-cyan-600 to-emerald-600 hover:from-cyan-500 hover:to-emerald-500 text-white shadow-emerald-950/40 hover:scale-[1.01]'
              }`}
            >
              {loading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  <span>Stimme wird geklont...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  <span>Stimme speichern & klonen</span>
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
              Geklonte Stimmen ({voices.length})
            </h3>
          </div>
          <span className="text-[11px] text-gray-500 font-mono">Dauerhaft in IndexedDB</span>
        </div>

        {voices.length === 0 ? (
          <div className="p-8 rounded-2xl bg-ide-card/50 border border-dashed border-ide-border flex flex-col items-center justify-center text-center text-gray-400">
            <Mic className="w-10 h-10 text-gray-600 mb-2" />
            <div className="text-sm font-medium text-gray-300">Noch keine geklonten Stimmen vorhanden</div>
            <p className="text-xs text-gray-500 max-w-sm mt-1">
              Nimm links eine kurze Stimmprobe auf oder lade eine Audiodatei hoch, um deine erste eigene Stimme zu klonen.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3">
            {voices.map((voice) => (
              <div
                key={voice.id}
                className="p-4 rounded-xl bg-ide-card border border-ide-border hover:border-emerald-500/40 transition-all flex flex-col gap-3 shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                      <Volume2 className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white flex items-center gap-2">
                        <span>{voice.name}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] bg-ide-subpanel text-gray-400 border border-ide-border font-mono">
                          {voice.provider === 'elevenlabs' ? 'ElevenLabs' : 'Lokal'}
                        </span>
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
                    className="px-3 py-1.5 rounded-lg bg-emerald-950/40 text-emerald-300 border border-emerald-800/60 hover:bg-emerald-900/60 text-xs font-medium flex items-center gap-1.5 transition-colors"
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
