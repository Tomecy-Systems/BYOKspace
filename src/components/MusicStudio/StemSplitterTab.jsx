import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Layers,
  Mic,
  Disc,
  Volume2,
  VolumeX,
  Sliders,
  Sparkles,
  Info,
  Upload,
  Play,
  Pause,
  RotateCcw,
  Download,
  Trash2,
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  FileAudio,
  Music,
  Radio,
  Loader2,
  X,
  FolderOpen,
  Cpu,
  Check,
  Settings,
  Plus,
  ExternalLink
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  getStemCapableEndpoints,
  getAvailableStemModelsForEndpoint,
  executeStemSeparationViaApi,
  STEM_DEFINITIONS
} from '../../utils/stemSeparatorService';
import { getStoredMusic } from '../../utils/musicService';
import { useTranslation } from '../../context/I18nContext';

export default function StemSplitterTab({
  providerModelsCache = null
}) {
  const { t, localeBcp47 } = useTranslation();
  const { endpoints = [], setIsSettingsOpen, openApiProfileModal } = useApp();

  // 1. Automatisch verifiziert fähige Stem-Endpunkte ermitteln
  const capableEndpoints = useMemo(() => {
    return getStemCapableEndpoints(endpoints, providerModelsCache);
  }, [endpoints, providerModelsCache]);

  const hasCapableApi = capableEndpoints.length > 0;

  // Ausgewählter Endpunkt
  const [selectedEndpointId, setSelectedEndpointId] = useState(() => {
    return capableEndpoints[0]?.id || '';
  });

  useEffect(() => {
    if (capableEndpoints.length > 0 && !capableEndpoints.some(e => e.id === selectedEndpointId)) {
      setSelectedEndpointId(capableEndpoints[0].id);
    }
  }, [capableEndpoints, selectedEndpointId]);

  const activeEndpoint = useMemo(() => {
    return capableEndpoints.find(e => e.id === selectedEndpointId) || capableEndpoints[0] || null;
  }, [capableEndpoints, selectedEndpointId]);

  // Verfügbare Modelle für den ausgewählten Endpunkt
  const availableModels = useMemo(() => {
    return getAvailableStemModelsForEndpoint(activeEndpoint, providerModelsCache);
  }, [activeEndpoint, providerModelsCache]);

  // 2. Audio Source State (Upload or Archive)
  const [audioSource, setAudioSource] = useState(null); // File, Blob or URL
  const [audioSourceUrl, setAudioSourceUrl] = useState(null);
  const [trackTitle, setTrackTitle] = useState('');
  const [fileDetails, setFileDetails] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // 3. Archive Selection Modal State
  const [isArchiveModalOpen, setIsArchiveModalOpen] = useState(false);
  const [archiveTracks, setArchiveTracks] = useState([]);
  const [isLoadingArchive, setIsLoadingArchive] = useState(false);

  // 4. Model Selection State
  const [selectedModelId, setSelectedModelId] = useState(() => {
    return availableModels[0]?.id || 'htdemucs';
  });
  const [isCustomModel, setIsCustomModel] = useState(false);
  const [customModelInput, setCustomModelInput] = useState('');

  useEffect(() => {
    if (availableModels.length > 0 && !availableModels.some(m => m.id === selectedModelId)) {
      setSelectedModelId(availableModels[0].id);
    }
  }, [availableModels]);

  const currentModel = useMemo(() => {
    return availableModels.find(m => m.id === selectedModelId) || availableModels[0] || {
      id: selectedModelId,
      name: selectedModelId,
      architecture: 'Demucs / UVR',
      stemsCount: 4,
      stems: ['vocals', 'drums', 'bass', 'melody']
    };
  }, [availableModels, selectedModelId]);

  // 5. Splitting Execution State
  const [isSplitting, setIsSplitting] = useState(false);
  const [splitProgress, setSplitProgress] = useState({ percent: 0, message: '', currentStem: '', step: 0 });
  const [errorMsg, setErrorMsg] = useState(null);
  const [splitResult, setSplitResult] = useState(null);

  // 6. Stems Mixer & Playback State
  const [stemsState, setStemsState] = useState({});
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [masterVolume, setMasterVolume] = useState(100);

  const audioCtxRef = useRef(null);
  const sourceNodesRef = useRef({});
  const gainNodesRef = useRef({});
  const playbackStartTimeRef = useRef(0);
  const playbackOffsetRef = useRef(0);
  const animFrameRef = useRef(null);

  const previewAudioRef = useRef(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(false);

  // Load Archive Tracks on mount
  useEffect(() => {
    loadArchiveList();
  }, []);

  const loadArchiveList = async () => {
    setIsLoadingArchive(true);
    try {
      const tracks = await getStoredMusic();
      setArchiveTracks(tracks || []);
    } catch (err) {
      console.warn('Archiv konnte nicht geladen werden:', err);
    } finally {
      setIsLoadingArchive(false);
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopMultitrackPlayback();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      if (audioSourceUrl && audioSourceUrl.startsWith('blob:')) {
        URL.revokeObjectURL(audioSourceUrl);
      }
    };
  }, []);

  // Sync split result into mixer state
  useEffect(() => {
    if (splitResult?.stems) {
      const initialMix = {};
      Object.keys(splitResult.stems).forEach(stemKey => {
        const item = splitResult.stems[stemKey];
        initialMix[stemKey] = {
          ...item,
          volume: item.volume ?? 80,
          isMuted: false,
          isSolo: false
        };
      });
      setStemsState(initialMix);
      setDuration(splitResult.duration || 0);
      setCurrentTime(0);
      playbackOffsetRef.current = 0;
    }
  }, [splitResult]);

  // File Handling
  const handleFileChange = (file) => {
    if (!file) return;

    if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|ogg|m4a|flac|aac)$/i)) {
      setErrorMsg(t('studios.music.stems.errorInvalidFile'));
      return;
    }

    if (file.size > 120 * 1024 * 1024) {
      setErrorMsg(t('studios.music.stems.errorFileTooLarge'));
      return;
    }

    setErrorMsg(null);
    stopMultitrackPlayback();
    setSplitResult(null);

    if (audioSourceUrl && audioSourceUrl.startsWith('blob:')) {
      URL.revokeObjectURL(audioSourceUrl);
    }

    const newUrl = URL.createObjectURL(file);
    const cleanName = file.name.replace(/\.[^/.]+$/, '');

    setAudioSource(file);
    setAudioSourceUrl(newUrl);
    setTrackTitle(cleanName);
    setFileDetails({
      name: file.name,
      size: (file.size / (1024 * 1024)).toFixed(2) + ' MB',
      type: file.type || 'audio/wav'
    });
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleSelectFromArchive = (track) => {
    if (!track || !track.audioUrl) {
      setErrorMsg(t('studios.music.stems.errorNoArchiveUrl'));
      return;
    }

    stopMultitrackPlayback();
    setSplitResult(null);
    setErrorMsg(null);

    setAudioSource(track.audioUrl);
    setAudioSourceUrl(track.audioUrl);
    setTrackTitle(track.title || t('studios.music.stems.archiveFallbackTitle'));
    setFileDetails({
      name: `${track.title || t('studios.music.stems.trackFallback')}.wav`,
      size: t('studios.music.stems.archiveSizeLabel'),
      type: track.genre || t('studios.music.stems.archiveTypeFallback')
    });
    setIsArchiveModalOpen(false);
  };

  const handleClearTrack = () => {
    stopMultitrackPlayback();
    setAudioSource(null);
    setAudioSourceUrl(null);
    setTrackTitle('');
    setFileDetails(null);
    setSplitResult(null);
    setErrorMsg(null);
  };

  // Open settings to add Demucs / Stem profile
  const handleOpenAddStemApi = () => {
    if (typeof openApiProfileModal === 'function') {
      openApiProfileModal({
        type: 'demucs',
        name: 'Demucs Server',
        endpoint: 'http://localhost:8000/api/v1/separate',
        capabilities: ['stems'],
        defaultModel: 'htdemucs'
      });
    } else if (typeof setIsSettingsOpen === 'function') {
      setIsSettingsOpen(true);
    }
  };

  // ==========================================
  // Multitrack Web Audio Engine
  // ==========================================

  const getAudioContext = () => {
    if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
      audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
    return audioCtxRef.current;
  };

  const updateGains = (currentState = stemsState, masterVol = masterVolume) => {
    const isAnySolo = Object.values(currentState).some(s => s.isSolo);
    const masterGainFactor = masterVol / 100;

    Object.keys(currentState).forEach(stemKey => {
      const stem = currentState[stemKey];
      const gainNode = gainNodesRef.current[stemKey];
      if (gainNode) {
        let targetGain = 0;
        if (stem.isMuted) {
          targetGain = 0;
        } else if (isAnySolo) {
          targetGain = stem.isSolo ? (stem.volume / 100) * masterGainFactor : 0;
        } else {
          targetGain = (stem.volume / 100) * masterGainFactor;
        }

        const ctx = audioCtxRef.current;
        if (ctx) {
          gainNode.gain.cancelScheduledValues(ctx.currentTime);
          gainNode.gain.linearRampToValueAtTime(targetGain, ctx.currentTime + 0.05);
        }
      }
    });
  };

  const startMultitrackPlayback = (startOffset = currentTime) => {
    if (!splitResult?.stems) return;
    const ctx = getAudioContext();

    Object.values(sourceNodesRef.current).forEach(source => {
      try { source.stop(); } catch {}
    });
    sourceNodesRef.current = {};
    gainNodesRef.current = {};

    const offsetClamped = Math.max(0, Math.min(startOffset, duration));
    playbackOffsetRef.current = offsetClamped;
    playbackStartTimeRef.current = ctx.currentTime - offsetClamped;

    const isAnySolo = Object.values(stemsState).some(s => s.isSolo);
    const masterGainFactor = masterVolume / 100;

    Object.keys(splitResult.stems).forEach(stemKey => {
      const stem = splitResult.stems[stemKey];
      if (!stem.audioBuffer) return;

      const sourceNode = ctx.createBufferSource();
      sourceNode.buffer = stem.audioBuffer;

      const gainNode = ctx.createGain();
      const currentStemState = stemsState[stemKey] || stem;

      let gain = 0;
      if (currentStemState.isMuted) {
        gain = 0;
      } else if (isAnySolo) {
        gain = currentStemState.isSolo ? (currentStemState.volume / 100) * masterGainFactor : 0;
      } else {
        gain = (currentStemState.volume / 100) * masterGainFactor;
      }

      gainNode.gain.setValueAtTime(gain, ctx.currentTime);
      sourceNode.connect(gainNode);
      gainNode.connect(ctx.destination);

      sourceNode.start(0, offsetClamped);

      sourceNodesRef.current[stemKey] = sourceNode;
      gainNodesRef.current[stemKey] = gainNode;
    });

    setIsPlaying(true);

    const tick = () => {
      if (!ctx || ctx.state === 'closed') return;
      const elapsed = ctx.currentTime - playbackStartTimeRef.current;
      if (elapsed >= duration) {
        setCurrentTime(duration);
        stopMultitrackPlayback();
        return;
      }
      setCurrentTime(elapsed);
      animFrameRef.current = requestAnimationFrame(tick);
    };

    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    animFrameRef.current = requestAnimationFrame(tick);
  };

  const stopMultitrackPlayback = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    Object.values(sourceNodesRef.current).forEach(source => {
      try { source.stop(); } catch {}
    });
    sourceNodesRef.current = {};
    gainNodesRef.current = {};
    setIsPlaying(false);
  };

  const toggleMultitrackPlay = () => {
    if (isPlaying) {
      stopMultitrackPlayback();
      playbackOffsetRef.current = currentTime;
    } else {
      if (currentTime >= duration) {
        setCurrentTime(0);
        startMultitrackPlayback(0);
      } else {
        startMultitrackPlayback(currentTime);
      }
    }
  };

  const handleSeek = (newTime) => {
    const clamped = Math.max(0, Math.min(newTime, duration));
    setCurrentTime(clamped);
    playbackOffsetRef.current = clamped;
    if (isPlaying) {
      startMultitrackPlayback(clamped);
    }
  };

  const handleStemVolumeChange = (stemKey, volume) => {
    setStemsState(prev => {
      const updated = {
        ...prev,
        [stemKey]: { ...prev[stemKey], volume }
      };
      updateGains(updated, masterVolume);
      return updated;
    });
  };

  const handleToggleMute = (stemKey) => {
    setStemsState(prev => {
      const updated = {
        ...prev,
        [stemKey]: { ...prev[stemKey], isMuted: !prev[stemKey].isMuted }
      };
      updateGains(updated, masterVolume);
      return updated;
    });
  };

  const handleToggleSolo = (stemKey) => {
    setStemsState(prev => {
      const isCurrentlySolo = prev[stemKey]?.isSolo;
      const updated = {};
      Object.keys(prev).forEach(k => {
        updated[k] = {
          ...prev[k],
          isSolo: k === stemKey ? !isCurrentlySolo : false
        };
      });
      updateGains(updated, masterVolume);
      return updated;
    });
  };

  const handleMasterVolumeChange = (val) => {
    setMasterVolume(val);
    updateGains(stemsState, val);
  };

  const handleDownloadStem = (stemKey) => {
    const stem = stemsState[stemKey] || splitResult?.stems?.[stemKey];
    if (!stem || !stem.audioUrl) return;

    const link = document.createElement('a');
    link.href = stem.audioUrl;
    link.download = `${trackTitle || 'Track'}_${stem.name.toLowerCase()}_stem.wav`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadAllStems = () => {
    if (!splitResult?.stems) return;
    Object.keys(splitResult.stems).forEach((stemKey, index) => {
      setTimeout(() => {
        handleDownloadStem(stemKey);
      }, index * 250);
    });
  };

  // Execution: Split Track via API
  const handleExecuteSplit = async () => {
    if (!hasCapableApi || !activeEndpoint) {
      setErrorMsg(t('studios.music.stems.errorNoStemApi'));
      return;
    }

    if (!audioSource) {
      setErrorMsg(t('studios.music.stems.errorNoAudioSource'));
      return;
    }

    setIsSplitting(true);
    setErrorMsg(null);
    setSplitProgress({ percent: 5, message: t('studios.music.stems.progressInit', { name: activeEndpoint.name }), currentStem: '', step: 1 });

    try {
      const activeModelId = isCustomModel && customModelInput.trim() ? customModelInput.trim() : selectedModelId;

      const result = await executeStemSeparationViaApi({
        endpoint: activeEndpoint,
        modelId: activeModelId,
        audioSource,
        trackTitle: trackTitle || 'Audio Track',
        onProgress: (p) => setSplitProgress(p)
      });

      setSplitResult(result);
    } catch (err) {
      console.error('Stem separation failed:', err);
      setErrorMsg(err.message || t('studios.music.stems.errorSplitFallback'));
    } finally {
      setIsSplitting(false);
    }
  };

  const formatTime = (secs) => {
    if (!secs || isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-6 select-text pb-12">
      {/* Top Header Card with Active API Pill */}
      <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-white">{t('studios.music.stems.headingTitle')}</h2>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono border border-amber-500/30">
                Demucs v4 • UVR • MDX-Net
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              {t('studios.music.stems.headingSubtitle')}
            </p>
          </div>
        </div>

        {/* Right: API Status Pill */}
        <div className="shrink-0">
          {hasCapableApi ? (
            <div className="flex items-center gap-2">
              {capableEndpoints.length > 1 ? (
                <select
                  value={selectedEndpointId}
                  onChange={(e) => setSelectedEndpointId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-ide-panel border border-ide-border text-xs text-white focus:outline-none focus:border-amber-500 font-medium"
                >
                  {capableEndpoints.map(ep => (
                    <option key={ep.id} value={ep.id}>
                      {ep.name || ep.id}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="font-semibold text-white">{activeEndpoint?.name || t('studios.music.stems.stemApiFallbackName')}</span>
                  <span className="text-[10px] text-emerald-400 font-mono">{t('studios.music.stems.activeBadge')}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="p-1.5 rounded-lg bg-ide-panel hover:bg-ide-subpanel border border-ide-border text-gray-400 hover:text-white transition-colors"
                title={t('studios.music.stems.openSettingsTooltip')}
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleOpenAddStemApi}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs text-amber-300 transition-colors"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('studios.music.stems.noStemApiBtn')}</span>
              <Plus className="w-3 h-3 ml-0.5" />
            </button>
          )}
        </div>
      </div>

      {/* WARNING / EMPTY STATE */}
      {!hasCapableApi && (
        <div className="p-5 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-600/5 to-transparent border border-amber-500/30 flex flex-col gap-3 shadow-md">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0 mt-0.5">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-bold text-white">
                {t('studios.music.stems.missingApiTitle')}
              </h3>
              <p className="text-xs text-gray-300 mt-1 leading-relaxed">
                {t('studios.music.stems.missingApiDesc')}
              </p>
            </div>
          </div>

          <div className="pl-12 flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={handleOpenAddStemApi}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-bold text-xs transition-colors shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t('studios.music.stems.addDemucsBtn')}</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-ide-panel hover:bg-ide-subpanel border border-ide-border text-xs text-gray-300 hover:text-white transition-colors"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>{t('studios.music.stems.openSettingsBtn')}</span>
            </button>
          </div>

          <div className="pl-12 pt-2 border-t border-amber-500/20 flex flex-wrap items-center gap-4 text-[11px] text-gray-400">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>{t('studios.music.stems.supportLocalDemucs')} (<code>http://localhost:8000</code>)</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>{t('studios.music.stems.supportReplicateDemucs')} (<code>cjwbw/demucs</code>)</span>
            </span>
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
              <span>{t('studios.music.stems.supportCustomCap')} <em>{t('studios.music.stems.supportCustomCapName')}</em></span>
            </span>
          </div>
        </div>
      )}

      {/* Error Banner */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            className="text-red-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* STEP 1: Audio Source Selection */}
      <div className="p-5 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between pb-2 border-b border-ide-border">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 text-xs flex items-center justify-center font-bold">1</div>
            <h3 className="text-xs font-semibold text-white">{t('studios.music.stems.step1Title')}</h3>
          </div>

          <button
            type="button"
            onClick={() => {
              loadArchiveList();
              setIsArchiveModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ide-panel hover:bg-ide-subpanel border border-ide-border text-xs text-amber-300 transition-colors"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            <span>{t('studios.music.stems.chooseFromArchiveBtn')}</span>
            {archiveTracks.length > 0 && (
              <span className="ml-1 px-1.5 py-0.2 rounded-full bg-amber-500/20 text-[10px] text-amber-300">
                {archiveTracks.length}
              </span>
            )}
          </button>
        </div>

        {/* If no audio file loaded: Drag & Drop Zone */}
        {!audioSourceUrl ? (
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center justify-center text-center transition-all cursor-pointer ${
              isDragging
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-ide-border bg-ide-panel/50 hover:bg-ide-panel hover:border-gray-500'
            }`}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => handleFileChange(e.target.files?.[0])}
              accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
              className="hidden"
            />
            <div className="w-12 h-12 rounded-full bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 mb-3">
              <Upload className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-semibold text-white">{t('studios.music.stems.dropTitle')}</h4>
            <p className="text-xs text-gray-400 mt-1 max-w-sm">
              {t('studios.music.stems.dropHint')}
            </p>
            <div className="mt-4 flex items-center gap-2 text-[11px] text-gray-500 font-mono">
              <span className="px-2 py-0.5 rounded bg-ide-subpanel text-gray-300">MP3</span>
              <span className="px-2 py-0.5 rounded bg-ide-subpanel text-gray-300">WAV</span>
              <span className="px-2 py-0.5 rounded bg-ide-subpanel text-gray-300">FLAC</span>
              <span className="px-2 py-0.5 rounded bg-ide-subpanel text-gray-300">OGG</span>
            </div>
          </div>
        ) : (
          /* Track Loaded Card with Preview Player */
          <div className="p-4 rounded-xl bg-ide-panel border border-amber-500/30 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400 shrink-0">
                  <FileAudio className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{trackTitle || t('studios.music.stems.selectedFileFallback')}</p>
                  <div className="flex items-center gap-2 text-[11px] text-gray-400 font-mono mt-0.5">
                    {fileDetails?.size && <span>{fileDetails.size}</span>}
                    {fileDetails?.type && (
                      <>
                        <span>•</span>
                        <span className="uppercase text-amber-300">{fileDetails.type}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-xs text-gray-300 hover:text-white transition-colors"
                >
                  {t('studios.music.stems.chooseAnotherBtn')}
                </button>
                <button
                  type="button"
                  onClick={handleClearTrack}
                  className="p-1.5 rounded-lg hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"
                  title={t('studios.music.stems.removeTrackTooltip')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={(e) => handleFileChange(e.target.files?.[0])}
                  accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac,.aac"
                  className="hidden"
                />
              </div>
            </div>

            {/* Original Audio Preview Bar */}
            <div className="pt-2 border-t border-ide-border/60 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-gray-400">
                <audio
                  ref={previewAudioRef}
                  src={audioSourceUrl}
                  onPlay={() => setIsPreviewPlaying(true)}
                  onPause={() => setIsPreviewPlaying(false)}
                  onEnded={() => setIsPreviewPlaying(false)}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!previewAudioRef.current) return;
                    if (isPreviewPlaying) {
                      previewAudioRef.current.pause();
                    } else {
                      previewAudioRef.current.play();
                    }
                  }}
                  className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs transition-colors"
                >
                  {isPreviewPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                  <span>{isPreviewPlaying ? t('studios.music.stems.pausePreviewBtn') : t('studios.music.stems.playOriginalBtn')}</span>
                </button>
                <span className="text-[11px] text-gray-400">{t('studios.music.stems.originalReadyHint')}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* STEP 2: Splitting Model Selection */}
      <div className="p-5 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between pb-2 border-b border-ide-border">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 text-xs flex items-center justify-center font-bold">2</div>
            <h3 className="text-xs font-semibold text-white">{t('studios.music.stems.step2Title')}</h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCustomModel(prev => !prev)}
              className="text-[11px] text-amber-400 hover:underline"
            >
              {isCustomModel ? t('studios.music.stems.showCuratedModels') : t('studios.music.stems.customModelToggle')}
            </button>
          </div>
        </div>

        {isCustomModel ? (
          <div className="flex flex-col gap-2">
            <label className="text-xs text-gray-300 font-medium">{t('studios.music.stems.customModelLabel')}</label>
            <input
              type="text"
              value={customModelInput}
              onChange={(e) => setCustomModelInput(e.target.value)}
              placeholder={t('studios.music.stems.customModelPlaceholder')}
              className="w-full px-3 py-2 bg-ide-panel border border-ide-border rounded-lg text-xs text-white focus:outline-none focus:border-amber-500 font-mono"
            />
            <p className="text-[11px] text-gray-500">
              {t('studios.music.stems.customModelHint')}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {availableModels.map((m) => {
              const isSelected = selectedModelId === m.id;
              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedModelId(m.id)}
                  className={`p-3 rounded-xl border cursor-pointer transition-all flex flex-col justify-between gap-2 ${
                    isSelected
                      ? 'bg-ide-panel border-amber-500 shadow-sm ring-1 ring-amber-500/20'
                      : 'bg-ide-panel/50 border-ide-border hover:bg-ide-panel hover:border-gray-500'
                  }`}
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white truncate">{m.name}</span>
                      {isSelected ? (
                        <Check className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      ) : (
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-ide-subpanel text-gray-400 font-mono">
                          {t('studios.music.stems.stemsCountBadge', { count: m.stemsCount })}
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-amber-400 font-mono">{m.architecture}</span>
                    <p className="text-[11px] text-gray-400 leading-snug line-clamp-2 mt-1">{m.desc}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-ide-border/50 text-[10px]">
                    <span className="px-1.5 py-0.5 rounded bg-ide-subpanel text-gray-300 font-medium">
                      {m.badge || t('studios.music.stems.modelFallbackBadge')}
                    </span>
                    <span className="text-gray-500 font-mono">{m.stems.join(' • ')}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* STEP 3: Split Action Button & Progress */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            disabled={!hasCapableApi || !audioSourceUrl || isSplitting}
            onClick={hasCapableApi ? handleExecuteSplit : handleOpenAddStemApi}
            className={`flex-1 flex items-center justify-center gap-2 py-3 px-6 rounded-xl font-bold text-xs transition-all shadow-md ${
              !hasCapableApi
                ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 cursor-pointer'
                : !audioSourceUrl || isSplitting
                  ? 'bg-ide-subpanel text-gray-500 border border-ide-border cursor-not-allowed'
                  : 'bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-400 hover:to-orange-500 text-black shadow-amber-900/30 cursor-pointer active:scale-[0.99]'
            }`}
          >
            {!hasCapableApi ? (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                <span>{t('studios.music.stems.noApiActionBtn')}</span>
              </>
            ) : isSplitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-black" />
                <span>{t('studios.music.stems.splittingBtn', { model: currentModel.name, endpoint: activeEndpoint.name })}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>{t('studios.music.stems.splitBtn', { count: currentModel.stemsCount, model: currentModel.name })}</span>
              </>
            )}
          </button>
        </div>

        {/* Splitting Live Progress */}
        {isSplitting && (
          <div className="p-4 rounded-xl bg-ide-card border border-amber-500/30 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-amber-300 font-medium flex items-center gap-1.5">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{splitProgress.message || t('studios.music.stems.progressFallback')}</span>
              </span>
              <span className="font-mono text-amber-400 font-bold">{splitProgress.percent}%</span>
            </div>
            <div className="w-full h-2 bg-ide-subpanel rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300"
                style={{ width: `${splitProgress.percent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] text-gray-400 font-mono mt-1">
              <span>{t('studios.music.stems.endpointLabel')} {activeEndpoint?.name}</span>
              <span>{t('studios.music.stems.modelLabel')} {currentModel.name}</span>
            </div>
          </div>
        )}
      </div>

      {/* STEP 4: Interactive Stem Mixer & Synchronized Multitrack Player */}
      {splitResult?.stems && (
        <div className="p-5 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-5">
          {/* Mixer Header & Master Transport */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-ide-border">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-amber-400" />
              <h3 className="text-xs font-bold text-white">{t('studios.music.stems.mixerTitle')}</h3>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono border border-emerald-500/30">
                {t('studios.music.stems.channelsSynced', { count: Object.keys(stemsState).length })}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadAllStems}
                className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs text-amber-300 font-medium transition-colors"
                title={t('studios.music.stems.downloadAllTooltip')}
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t('studios.music.stems.downloadAllBtn')}</span>
              </button>
            </div>
          </div>

          {/* Master Transport & Seek Bar */}
          <div className="p-4 rounded-xl bg-ide-panel border border-ide-border flex flex-col gap-3">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-3 w-full sm:w-auto">
                <button
                  type="button"
                  onClick={toggleMultitrackPlay}
                  className="w-10 h-10 rounded-full bg-amber-500 hover:bg-amber-400 text-black flex items-center justify-center font-bold shadow-md shadow-amber-900/30 transition-transform active:scale-95 shrink-0"
                >
                  {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => handleSeek(0)}
                  className="p-2 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-gray-400 hover:text-white transition-colors"
                  title={t('studios.music.stems.jumpToStartTooltip')}
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <div className="font-mono text-xs text-white">
                  <span>{formatTime(currentTime)}</span>
                  <span className="text-gray-500 mx-1">/</span>
                  <span className="text-gray-400">{formatTime(duration)}</span>
                </div>
              </div>

              {/* Master Volume Slider */}
              <div className="flex items-center gap-2 w-full sm:w-56">
                <Volume2 className="w-4 h-4 text-gray-400 shrink-0" />
                <span className="text-[11px] text-gray-400 shrink-0 font-medium">{t('studios.music.stems.masterLabel')}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={masterVolume}
                  onChange={(e) => handleMasterVolumeChange(parseInt(e.target.value))}
                  className="w-full h-1.5 bg-ide-subpanel rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
                <span className="font-mono text-[11px] text-gray-300 w-8 text-right">{masterVolume}%</span>
              </div>
            </div>

            {/* Scrubber Timeline */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.1}
                value={currentTime}
                onChange={(e) => handleSeek(parseFloat(e.target.value))}
                className="w-full h-2 bg-ide-subpanel rounded-lg appearance-none cursor-pointer accent-amber-500"
              />
            </div>
          </div>

          {/* Stems Channels Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {Object.keys(stemsState).map(stemKey => {
              const stem = stemsState[stemKey];
              const def = STEM_DEFINITIONS[stemKey] || {
                name: stemKey.toUpperCase(),
                label: stemKey,
                colorHex: '#f59e0b',
                accentClass: 'text-amber-400 border-amber-500/40 bg-amber-500/10',
                sliderClass: 'accent-amber-500'
              };
              const stemDisplayLabel = t(`studios.music.stems.stemDefinitions.${stemKey}`) || def.label;

              const isMuted = stem.isMuted;
              const isSolo = stem.isSolo;

              return (
                <div
                  key={stemKey}
                  className={`p-4 rounded-xl border flex flex-col gap-3 transition-all ${
                    isSolo
                      ? 'bg-ide-panel border-amber-500 shadow-md ring-1 ring-amber-500/30'
                      : isMuted
                        ? 'bg-ide-panel/40 border-ide-border opacity-60'
                        : 'bg-ide-panel border-ide-border shadow-sm'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs"
                        style={{ backgroundColor: `${def.colorHex}20`, color: def.colorHex }}
                      >
                        {stemKey === 'vocals' && <Mic className="w-4 h-4" />}
                        {stemKey === 'drums' && <Disc className="w-4 h-4" />}
                        {stemKey === 'bass' && <Volume2 className="w-4 h-4" />}
                        {stemKey === 'melody' && <Sparkles className="w-4 h-4" />}
                        {stemKey === 'guitar' && <Radio className="w-4 h-4" />}
                        {stemKey === 'piano' && <Layers className="w-4 h-4" />}
                      </div>
                      <div>
                        <span className="text-xs font-bold text-white block">{stemDisplayLabel}</span>
                        <span className="text-[10px] text-gray-400 font-mono">{def.name}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleToggleSolo(stemKey)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                          isSolo
                            ? 'bg-amber-500 text-black shadow-sm'
                            : 'bg-ide-subpanel text-gray-400 hover:text-white border border-ide-border'
                        }`}
                        title={t('studios.music.stems.soloTooltip')}
                      >
                        S
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleMute(stemKey)}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all ${
                          isMuted
                            ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                            : 'bg-ide-subpanel text-gray-400 hover:text-white border border-ide-border'
                        }`}
                        title={t('studios.music.stems.muteTooltip')}
                      >
                        M
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDownloadStem(stemKey)}
                        className="p-1 rounded bg-ide-subpanel hover:bg-ide-card border border-ide-border text-gray-400 hover:text-amber-400 transition-colors ml-1"
                        title={t('studios.music.stems.downloadStemTooltip')}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-gray-400 font-medium">{t('studios.music.stems.volumeLabel')}</span>
                      <span className="font-mono text-gray-300">{stem.volume}%</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={stem.volume}
                        onChange={(e) => handleStemVolumeChange(stemKey, parseInt(e.target.value))}
                        disabled={isMuted}
                        className={`w-full h-1.5 bg-ide-subpanel rounded-lg appearance-none cursor-pointer ${def.sliderClass || 'accent-amber-500'}`}
                      />
                    </div>

                    <div className="flex items-center gap-1 h-1.5 mt-1">
                      {[...Array(16)].map((_, idx) => {
                        const isActive = isPlaying && !isMuted && stem.volume > 0;
                        const barOpacity = isActive
                          ? Math.sin(Date.now() * 0.005 + idx * 0.4) > 0.1 ? 'opacity-100' : 'opacity-30'
                          : 'opacity-15';

                        return (
                          <div
                            key={idx}
                            className={`flex-1 h-full rounded-sm transition-opacity duration-75 ${barOpacity}`}
                            style={{ backgroundColor: def.colorHex }}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3.5 rounded-lg bg-ide-panel border border-ide-border text-xs text-gray-400 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              {t('studios.music.stems.mixerTipPrefix')} <strong>{t('studios.music.stems.mixerTipStrong')}</strong> {t('studios.music.stems.mixerTipSuffix')}
            </span>
          </div>
        </div>
      )}

      {/* Archive Selection Modal Overlay */}
      {isArchiveModalOpen && (
        <div
          onClick={() => setIsArchiveModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-ide-card border border-ide-border rounded-xl w-full max-w-xl max-h-[80vh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-ide-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Music className="w-4 h-4 text-amber-400" />
                <h3 className="text-xs font-bold text-white">{t('studios.music.stems.archiveModalTitle')}</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsArchiveModalOpen(false)}
                className="text-gray-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 overflow-y-auto flex-1 flex flex-col gap-2">
              {isLoadingArchive ? (
                <div className="py-8 flex flex-col items-center justify-center text-gray-400 gap-2">
                  <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                  <span className="text-xs">{t('studios.music.stems.loadingArchive')}</span>
                </div>
              ) : archiveTracks.length === 0 ? (
                <div className="py-8 text-center text-gray-500 text-xs">
                  {t('studios.music.stems.emptyArchive')}
                </div>
              ) : (
                archiveTracks.map((trk) => {
                  const dateStr = trk.createdAt
                    ? new Date(trk.createdAt).toLocaleDateString(localeBcp47, { day: '2-digit', month: '2-digit', year: 'numeric' })
                    : '';

                  return (
                    <div
                      key={trk.id}
                      onClick={() => handleSelectFromArchive(trk)}
                      className="p-3 rounded-lg bg-ide-panel hover:bg-ide-subpanel border border-ide-border hover:border-amber-500/50 cursor-pointer transition-all flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-white truncate">{trk.title || t('studios.music.stems.trackFallback')}</p>
                          <div className="flex items-center gap-2 text-[10px] text-gray-400 font-mono mt-0.5">
                            <span className="text-amber-300">{(trk.genre || 'Music').toUpperCase()}</span>
                            <span>•</span>
                            <span>{trk.model || 'AI'}</span>
                            {dateStr && (
                              <>
                                <span>•</span>
                                <span>{dateStr}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-black font-semibold text-[11px] shrink-0 transition-colors"
                      >
                        {t('studios.music.stems.loadBtn')}
                      </button>
                    </div>
                  );
                })
              )}
            </div>

            <div className="p-3 border-t border-ide-border bg-ide-panel flex justify-end">
              <button
                type="button"
                onClick={() => setIsArchiveModalOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-xs text-gray-300 transition-colors"
              >
                {t('studios.music.stems.closeBtn')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
