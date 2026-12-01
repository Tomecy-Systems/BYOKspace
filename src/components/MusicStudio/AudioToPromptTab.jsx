import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Wand2,
  Upload,
  Music,
  Sparkles,
  AlertTriangle,
  Settings,
  CheckCircle2,
  Copy,
  ArrowRight,
  Loader2,
  Trash2,
  Sliders,
  Volume2,
  Disc,
  Layers,
  FileAudio,
  Clock,
  X,
  Info,
  Edit3,
  List,
  ExternalLink
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import ModelSelect from '../ModelSelect';
import {
  getAudioAnalysisCapableEndpoints,
  getAudioModelsForEndpoint,
  analyzeAudioTrack,
  saveScannedSongToDB,
  getStoredScannedSongs,
  deleteScannedSongFromDB,
  clearAllScannedSongsFromDB
} from '../../utils/audioAnalysisService';

export default function AudioToPromptTab({
  onApplyPromptToGenerator = null,
  providerModelsCache = null
}) {
  const { t, localeBcp47 } = useTranslation();
  const { endpoints = [], setIsSettingsOpen, openApiProfileModal } = useApp();

  // 1. Automatisch verifiziert fähige Audio-Endpunkte herausfiltern
  const capableEndpoints = useMemo(() => {
    return getAudioAnalysisCapableEndpoints(endpoints, providerModelsCache);
  }, [endpoints, providerModelsCache]);

  const hasCapableApi = capableEndpoints.length > 0;

  // Ausgewählter Endpunkt & Modell
  const [selectedEndpointId, setSelectedEndpointId] = useState(() => {
    return capableEndpoints[0]?.id || '';
  });

  // Synchronisiere selectedEndpointId, falls zuvor ein Endpunkt ohne Audio-Fähigkeit gewählt war
  useEffect(() => {
    if (capableEndpoints.length > 0 && !capableEndpoints.some(e => e.id === selectedEndpointId)) {
      setSelectedEndpointId(capableEndpoints[0].id);
    }
  }, [capableEndpoints, selectedEndpointId]);

  const activeEndpoint = useMemo(() => {
    return capableEndpoints.find(e => e.id === selectedEndpointId) || capableEndpoints[0] || null;
  }, [capableEndpoints, selectedEndpointId]);

  const availableModels = useMemo(() => {
    return getAudioModelsForEndpoint(activeEndpoint, providerModelsCache);
  }, [activeEndpoint, providerModelsCache]);

  const isGeminiEndpoint = (ep) => {
    if (!ep || typeof ep !== 'object') return false;
    const epType = (ep.type || '').toLowerCase();
    const epId = (ep.id || '').toLowerCase();
    const epUrl = (ep.endpoint || ep.url || '').toLowerCase();
    return epType === 'gemini' || epId.includes('gemini') || (epUrl.includes('generativelanguage.googleapis.com') && !epUrl.includes('openai'));
  };

  const isGeminiActive = useMemo(() => isGeminiEndpoint(activeEndpoint), [activeEndpoint]);
  const geminiEndpoint = useMemo(() => capableEndpoints.find(isGeminiEndpoint), [capableEndpoints]);

  const [selectedModel, setSelectedModel] = useState(() => {
    return activeEndpoint?.defaultModel?.replace(/^models\//, '') || availableModels[0]?.id || 'gemini-3.6-flash';
  });
  const [isCustomModel, setIsCustomModel] = useState(false);

  // Analyse-Modus: 'full' (Kompletter Song bis 6 Min) oder 'snippet' (Schnelle 60s Hörprobe)
  const [analysisMode, setAnalysisMode] = useState('full');

  // Synchronisiere selectedModel, wenn der Endpunkt oder dessen Standard-Modell aus den Einstellungen wechselt
  useEffect(() => {
    if (activeEndpoint?.defaultModel) {
      const clean = activeEndpoint.defaultModel.replace(/^models\//, '');
      setSelectedModel(clean);
    } else if (availableModels.length > 0 && !availableModels.some(m => m.id === selectedModel)) {
      setSelectedModel(availableModels[0].id);
    }
  }, [activeEndpoint?.id, activeEndpoint?.defaultModel, availableModels]);

  // Audio Upload State
  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const abortControllerRef = useRef(null);
  const timerRef = useRef(null);

  // Analyse State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [analysisProgress, setAnalysisProgress] = useState({ percent: 0, message: '', step: 0 });
  const [analysisResult, setAnalysisResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [copied, setCopied] = useState(false);

  // Gescannte Lieder Historie
  const [savedScans, setSavedScans] = useState([]);
  const [isLoadingScans, setIsLoadingScans] = useState(false);
  const [copiedScanId, setCopiedScanId] = useState(null);
  const topRef = useRef(null);

  const loadSavedScans = async () => {
    setIsLoadingScans(true);
    try {
      const list = await getStoredScannedSongs();
      setSavedScans(list);
    } catch (err) {
      console.warn('[AudioToPromptTab] Fehler beim Laden der gescannten Lieder:', err);
    } finally {
      setIsLoadingScans(false);
    }
  };

  useEffect(() => {
    loadSavedScans();
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, []);

  // File Handling
  const handleFileSelect = (file) => {
    if (!file) return;
    if (!file.type.startsWith('audio/') && !file.name.match(/\.(mp3|wav|ogg|m4a|flac|aac)$/i)) {
      setErrorMsg(t('studios.music.audioToPrompt.errorInvalidFile'));
      return;
    }

    // Allow up to 100 MB (automatically optimized client-side for AI)
    if (file.size > 100 * 1024 * 1024) {
      setErrorMsg(t('studios.music.audioToPrompt.errorFileTooLarge'));
      return;
    }

    setErrorMsg(null);
    setAudioFile(file);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    const newUrl = URL.createObjectURL(file);
    setAudioUrl(newUrl);
    setAnalysisResult(null);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  const handleRemoveFile = () => {
    if (isAnalyzing) {
      handleCancelAnalysis();
    }
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioFile(null);
    setAudioUrl(null);
    setAnalysisResult(null);
    setErrorMsg(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Analyse abbrechen
  const handleCancelAnalysis = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsAnalyzing(false);
    setAnalysisProgress({ percent: 0, message: '', step: 0 });
    setElapsedSeconds(0);
  };

  // Analyse starten
  const handleStartAnalysis = async () => {
    if (!audioFile) {
      setErrorMsg(t('studios.music.audioToPrompt.errorNoFile'));
      return;
    }
    if (!activeEndpoint) {
      setErrorMsg(t('studios.music.audioToPrompt.errorNoEndpoint'));
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    setIsAnalyzing(true);
    setErrorMsg(null);
    setElapsedSeconds(0);
    setAnalysisProgress({ percent: 10, message: t('studios.music.audioToPrompt.progressInit'), step: 1 });

    if (timerRef.current) clearInterval(timerRef.current);
    const startTime = Date.now();
    timerRef.current = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startTime) / 1000);
      setElapsedSeconds(elapsed);
    }, 1000);

    try {
      const result = await analyzeAudioTrack({
        audioFile,
        endpointConfig: activeEndpoint,
        model: selectedModel,
        analysisMode,
        signal: controller.signal,
        onProgress: (p) => setAnalysisProgress(p)
      });

      setAnalysisResult(result);

      // Automatisch unten in der Historie der gescannten Lieder speichern
      try {
        const savedItem = await saveScannedSongToDB({
          ...result,
          audioBlob: audioFile,
          fileName: audioFile.name,
          fileSize: audioFile.size,
          fileType: audioFile.type,
          model: selectedModel,
          endpointId: activeEndpoint?.id,
          endpointName: activeEndpoint?.name,
          analysisMode
        });
        if (savedItem) {
          setSavedScans(prev => [savedItem, ...prev.filter(s => s.id !== savedItem.id)]);
        }
      } catch (saveErr) {
        console.warn('[AudioToPromptTab] Auto-Save Fehler:', saveErr);
      }
    } catch (err) {
      if (controller.signal.aborted || err.message?.includes('abgebrochen')) {
        console.log('[AudioToPromptTab] Analysis cancelled by user.');
      } else {
        console.error('[AudioToPromptTab] Analysis error:', err);
        setErrorMsg(err.message || t('studios.music.audioToPrompt.errorFallback'));
      }
    } finally {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setIsAnalyzing(false);
    }
  };

  const handleCopyPrompt = () => {
    if (analysisResult?.sunoPrompt) {
      navigator.clipboard.writeText(analysisResult.sunoPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleTransferToMusic = () => {
    if (!analysisResult) return;
    if (typeof onApplyPromptToGenerator === 'function') {
      onApplyPromptToGenerator({
        prompt: analysisResult.sunoPrompt || '',
        title: analysisResult.suggestedTitle || t('studios.music.audioToPrompt.defaultReverseTitle'),
        genre: (analysisResult.genre || '').toLowerCase(),
        lyrics: (analysisResult.lyricsStructureSuggestions || []).join('\n\n')
      });
    }
  };

  const handleDeleteScan = async (e, id) => {
    e.stopPropagation();
    if (confirm(t('studios.music.audioToPrompt.deleteScanConfirm'))) {
      await deleteScannedSongFromDB(id);
      setSavedScans(prev => prev.filter(s => s.id !== id));
    }
  };

  const handleClearAllScans = async () => {
    if (confirm(t('studios.music.audioToPrompt.clearAllScansConfirm'))) {
      await clearAllScannedSongsFromDB();
      setSavedScans([]);
    }
  };

  const handleCopyScanPrompt = (e, scan) => {
    e.stopPropagation();
    if (scan?.sunoPrompt) {
      navigator.clipboard.writeText(scan.sunoPrompt);
      setCopiedScanId(scan.id);
      setTimeout(() => setCopiedScanId(null), 2000);
    }
  };

  const handleTransferScanToMusic = (scan) => {
    if (typeof onApplyPromptToGenerator === 'function' && scan) {
      onApplyPromptToGenerator({
        prompt: scan.sunoPrompt || '',
        title: scan.suggestedTitle || scan.fileName || t('studios.music.audioToPrompt.defaultReverseTitle'),
        genre: (scan.genre || '').toLowerCase(),
        lyrics: (scan.lyricsStructureSuggestions || []).join('\n\n')
      });
    }
  };

  const handleLoadScanIntoView = (scan) => {
    if (!scan) return;
    setAnalysisResult(scan);
    if (scan.audioUrl) {
      setAudioUrl(scan.audioUrl);
    }
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const renderSavedScansSection = () => (
    <div className="pt-6 border-t border-[#232536] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Clock className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <span>{t('studios.music.audioToPrompt.savedScansTitle')}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono border border-amber-500/30">
                {t('studios.music.audioToPrompt.savedScansBadge', { count: savedScans.length })}
              </span>
            </h3>
            <p className="text-[11px] text-gray-400">
              {t('studios.music.audioToPrompt.savedScansSubtitle')}
            </p>
          </div>
        </div>

        {savedScans.length > 0 && (
          <button
            type="button"
            onClick={handleClearAllScans}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 hover:text-red-200 border border-red-500/30 text-xs transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t('studios.music.audioToPrompt.clearAllScansBtn')}</span>
          </button>
        )}
      </div>

      {savedScans.length === 0 ? (
        <div className="py-10 px-4 rounded-2xl bg-[#11121d]/60 border border-dashed border-ide-border flex flex-col items-center justify-center text-center">
          <Music className="w-9 h-9 text-gray-600 mb-2 stroke-1" />
          <h4 className="text-xs font-semibold text-gray-300">
            {t('studios.music.audioToPrompt.savedScansEmptyTitle')}
          </h4>
          <p className="text-[11px] text-gray-500 mt-1 max-w-md">
            {t('studios.music.audioToPrompt.savedScansEmptyDesc')}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {savedScans.map((scan) => {
            const isCopied = copiedScanId === scan.id;
            const dateStr = scan.createdAt ? new Date(scan.createdAt).toLocaleString(localeBcp47 || undefined) : '';

            return (
              <div
                key={scan.id}
                className="p-4 rounded-xl bg-[#141522] border border-[#282a3d] hover:border-amber-500/40 transition-all space-y-3 shadow-lg"
              >
                {/* Header Row */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#232536] pb-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                      <FileAudio className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-bold text-white truncate max-w-md">
                        {scan.suggestedTitle || scan.fileName || t('studios.music.audioToPrompt.analyzedFallbackTitle')}
                      </h4>
                      <p className="text-[10px] text-gray-400 font-mono truncate">
                        <span>{scan.fileName}</span>
                        {scan.fileSize ? <span> • {(scan.fileSize / (1024 * 1024)).toFixed(2)} MB</span> : null}
                        {dateStr ? <span> • {dateStr}</span> : null}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    {scan.genre && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold text-[10px] border border-amber-500/30">
                        {scan.genre}
                      </span>
                    )}
                    {scan.bpm && (
                      <span className="px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono text-[10px] border border-blue-500/30">
                        {scan.bpm} BPM
                      </span>
                    )}
                    {scan.keySignature && (
                      <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 font-mono text-[10px] border border-purple-500/30">
                        {scan.keySignature}
                      </span>
                    )}
                    {scan.model && (
                      <span className="px-2 py-0.5 rounded-full bg-gray-800 text-gray-300 font-mono text-[10px] border border-gray-700 hidden sm:inline-block">
                        {scan.model}
                      </span>
                    )}
                  </div>
                </div>

                {/* Audio Preview if available */}
                {scan.audioUrl && (
                  <div>
                    <audio controls src={scan.audioUrl} className="w-full h-8 rounded-lg" />
                  </div>
                )}

                {/* Suno Prompt Box */}
                {scan.sunoPrompt && (
                  <div className="p-3 rounded-lg bg-[#0b0c14] border border-[#232536] text-xs font-mono text-gray-200 select-text leading-relaxed whitespace-pre-wrap relative group">
                    <p className="text-[11px] text-white line-clamp-3 hover:line-clamp-none transition-all">
                      {scan.sunoPrompt}
                    </p>
                  </div>
                )}

                {/* Tags row */}
                {(scan.mood || (scan.instruments && scan.instruments.length > 0) || (scan.subgenres && scan.subgenres.length > 0)) && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                    {scan.mood && (
                      <span className="px-2 py-0.5 rounded bg-orange-950/30 text-orange-200 border border-orange-800/30 font-medium">
                        {scan.mood}
                      </span>
                    )}
                    {(scan.subgenres || []).slice(0, 3).map((sub, i) => (
                      <span key={i} className="px-1.5 py-0.5 rounded bg-amber-950/25 text-amber-200 border border-amber-800/30">
                        {sub}
                      </span>
                    ))}
                    {(scan.instruments || []).slice(0, 4).map((inst, i) => (
                      <span key={i} className="px-1.5 py-0.5 rounded bg-blue-950/25 text-blue-200 border border-blue-800/30">
                        {inst}
                      </span>
                    ))}
                  </div>
                )}

                {/* Actions Bottom Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[#1e202e]">
                  <button
                    type="button"
                    onClick={(e) => handleDeleteScan(e, scan.id)}
                    className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                    title={t('studios.music.audioToPrompt.deleteScanTooltip')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => handleCopyScanPrompt(e, scan)}
                      className="px-2.5 py-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-xs text-gray-300 hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          <span className="text-emerald-400">{t('studios.music.audioToPrompt.copiedBtn')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{t('studios.music.audioToPrompt.copyBtn')}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleLoadScanIntoView(scan)}
                      className="px-2.5 py-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-xs text-amber-300 hover:text-amber-200 flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <Wand2 className="w-3 h-3" />
                      <span>{t('studios.music.audioToPrompt.loadIntoViewBtn')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTransferScanToMusic(scan)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-semibold text-xs shadow-md transition-all cursor-pointer"
                    >
                      <span>{t('studios.music.audioToPrompt.transferToMusicBtn')}</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // ========================================================
  // Case A: No capable API configured
  // ========================================================
  if (!hasCapableApi) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in">
        {/* Warning Banner */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-amber-950/40 via-[#181926] to-[#12131c] border border-amber-500/30 shadow-2xl space-y-4">
          <div className="flex items-start gap-4">
            <div className="p-3 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5 flex-1">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>{t('studios.music.audioToPrompt.apiRequiredTitle')}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono border border-amber-500/30">
                  {t('studios.music.audioToPrompt.apiRequiredBadge')}
                </span>
              </h2>
              <p className="text-xs text-gray-300 leading-relaxed">
                {t('studios.music.audioToPrompt.apiRequiredDesc')}
              </p>
            </div>
          </div>

          {/* Supported Providers List */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-amber-500/20">
            <div className="p-3.5 rounded-xl bg-black/40 border border-amber-500/30 text-xs space-y-1.5">
              <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>{t('studios.music.audioToPrompt.geminiCardTitle')}</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                {t('studios.music.audioToPrompt.geminiCardDesc')}
              </p>
              <div className="pt-1">
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] text-amber-400 hover:text-amber-300 underline font-medium"
                >
                  {t('studios.music.audioToPrompt.getGoogleKeyLink')}
                </a>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-black/40 border border-purple-500/30 text-xs space-y-1.5">
              <div className="font-semibold text-purple-300 flex items-center gap-1.5">
                <Music className="w-4 h-4 text-purple-400" />
                <span>{t('studios.music.audioToPrompt.openaiCardTitle')}</span>
              </div>
              <p className="text-[11px] text-gray-400 leading-relaxed">
                {t('studios.music.audioToPrompt.openaiCardDesc')}
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setIsSettingsOpen(true)}
                  className="text-[10px] text-purple-400 hover:text-purple-300 underline"
                >
                  {t('studios.music.audioToPrompt.configureSettingsLink')}
                </button>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-3 border-t border-amber-500/20 flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] text-gray-400">
              {t('studios.music.audioToPrompt.saveProviderHint')}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (typeof openApiProfileModal === 'function') {
                    openApiProfileModal({
                      type: 'gemini',
                      name: 'Google Gemini (AI Studio)',
                      endpoint: 'https://generativelanguage.googleapis.com',
                      defaultModel: 'gemini-3.6-flash',
                      capabilities: ['chat', 'audio', 'image', 'video']
                    });
                  } else {
                    setIsSettingsOpen(true);
                  }
                }}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-semibold text-xs shadow-lg shadow-amber-900/40 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>{t('studios.music.audioToPrompt.addGeminiBtn')}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsSettingsOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-ide-subpanel hover:bg-ide-card border border-ide-border text-gray-300 text-xs transition-colors cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>{t('studios.music.audioToPrompt.settingsBtn')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Saved Scans History */}
        {renderSavedScansSection()}
      </div>
    );
  }

  // ========================================================
  // Case B: Capable API present -> Full Analysis Studio
  // ========================================================
  return (
    <div ref={topRef} className="max-w-4xl mx-auto space-y-6 animate-in fade-in">
      {/* Top Header & Endpoint / Model Bar */}
      <div className="p-4 rounded-xl bg-[#141522] border border-[#232536] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Wand2 className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-xs font-bold text-white flex items-center gap-2">
              <span>{t('studios.music.audioToPrompt.headerTitle')}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono border border-emerald-500/30 flex items-center gap-1">
                <CheckCircle2 className="w-2.5 h-2.5" />
                <span>{t('studios.music.audioToPrompt.apiReadyBadge')}</span>
              </span>
            </h2>
            <p className="text-[11px] text-gray-400">
              {t('studios.music.audioToPrompt.headerSubtitle')}
            </p>
          </div>
        </div>

        {/* Endpoint & Model Selectors */}
        <div className="flex items-center flex-wrap gap-2">
          {capableEndpoints.length > 0 && (
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-gray-400">{t('studios.music.audioToPrompt.endpointLabel')}</span>
              <select
                value={selectedEndpointId}
                onChange={(e) => {
                  setSelectedEndpointId(e.target.value);
                  const ep = capableEndpoints.find(item => item.id === e.target.value);
                  const mList = getAudioModelsForEndpoint(ep, providerModelsCache);
                  if (mList[0]) setSelectedModel(mList[0].id);
                }}
                disabled={capableEndpoints.length === 1}
                className="bg-[#0b0c10] border border-[#232536] text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-500 disabled:opacity-80"
              >
                {capableEndpoints.map((ep) => {
                  const isGem = isGeminiEndpoint(ep);
                  return (
                    <option key={ep.id} value={ep.id}>
                      {ep.name || ep.id}{isGem ? t('studios.music.audioToPrompt.recommendedTag') : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] text-gray-400">{t('studios.music.audioToPrompt.modelLabel')}</span>
            {isCustomModel ? (
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  value={selectedModel}
                  onChange={(e) => setSelectedModel(e.target.value)}
                  placeholder={t('studios.music.audioToPrompt.customModelPlaceholder')}
                  className="bg-[#0b0c10] border border-amber-500/60 text-amber-300 font-mono text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-amber-400 w-52"
                />
                <button
                  type="button"
                  title={t('studios.music.audioToPrompt.backToModelListTooltip')}
                  onClick={() => setIsCustomModel(false)}
                  className="p-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-gray-400 hover:text-white text-xs transition-colors cursor-pointer"
                >
                  <List className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-1">
                <ModelSelect
                  value={selectedModel}
                  onChange={(val) => {
                    if (val === '__custom__') {
                      setIsCustomModel(true);
                    } else {
                      setSelectedModel(val);
                    }
                  }}
                  models={availableModels}
                  placeholder={t('studios.music.audioToPrompt.customModelPlaceholder')}
                  className="w-64"
                  buttonClassName="bg-[#0b0c10] hover:bg-[#12131d] border border-[#232536] hover:border-amber-500/50 text-amber-300 font-mono text-xs px-2.5 py-1.5 rounded-lg"
                  showPrice={true}
                  align="left"
                />
                <button
                  type="button"
                  title={t('studios.music.audioToPrompt.editModelIdTooltip')}
                  onClick={() => setIsCustomModel(true)}
                  className="p-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-gray-400 hover:text-amber-400 text-xs transition-colors cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Recommendation Banner */}
      <div className="p-3.5 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-[#141522] border border-amber-500/30 shadow-lg flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-start sm:items-center gap-3 text-gray-200">
          <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-bold text-amber-400 text-xs uppercase tracking-wider">
                {t('studios.music.audioToPrompt.recommendationBadge')}
              </span>
              <span className="text-gray-300">
                {t('studios.music.audioToPrompt.recommendationTextBefore')}{' '}
                <strong className="text-white bg-amber-500/20 px-1.5 py-0.5 rounded border border-amber-500/30 font-semibold">
                  Google Gemini
                </strong>{' '}
                {t('studios.music.audioToPrompt.recommendationTextMiddle')}{' '}
                <a
                  href="https://aistudio.google.com/app/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber-400 hover:text-amber-300 underline font-semibold inline-flex items-center gap-0.5"
                >
                  <span>Google AI Studio</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                {' '}{t('studios.music.audioToPrompt.recommendationTextAfter')} <span className="font-mono text-amber-300 font-semibold">gemini-3.6-flash</span>
              </span>
            </div>
            <p className="text-[11px] text-gray-400">
              {t('studios.music.audioToPrompt.recommendationHint')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {geminiEndpoint && selectedEndpointId !== geminiEndpoint.id && (
            <button
              type="button"
              onClick={() => {
                setSelectedEndpointId(geminiEndpoint.id);
                const mList = getAudioModelsForEndpoint(geminiEndpoint, providerModelsCache);
                if (mList[0]) setSelectedModel(mList[0].id);
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs transition-all shadow-md shadow-amber-900/40 cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('studios.music.audioToPrompt.switchToGeminiBtn')}</span>
            </button>
          )}

          {!geminiEndpoint && (
            <button
              type="button"
              onClick={() => {
                if (typeof openApiProfileModal === 'function') {
                  openApiProfileModal({
                    type: 'gemini',
                    name: 'Google Gemini (AI Studio)',
                    endpoint: 'https://generativelanguage.googleapis.com',
                    defaultModel: 'gemini-3.6-flash',
                    capabilities: ['chat', 'audio', 'image', 'video']
                  });
                } else {
                  setIsSettingsOpen(true);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-semibold text-xs shadow-md shadow-amber-900/40 transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t('studios.music.audioToPrompt.addGeminiShortBtn')}</span>
            </button>
          )}

          {isGeminiActive && (
            <span className="text-[11px] px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium flex items-center gap-1 whitespace-nowrap">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('studios.music.audioToPrompt.recommendedActiveBadge')}</span>
            </span>
          )}
        </div>
      </div>

      {/* Upload Zone / Dropzone */}
      <div className="space-y-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,.mp3,.wav,.ogg,.m4a,.flac"
          onChange={(e) => handleFileSelect(e.target.files?.[0])}
          className="hidden"
        />

        {!audioFile ? (
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 flex flex-col items-center justify-center gap-3 ${
              isDragging
                ? 'border-amber-500 bg-amber-500/10'
                : 'border-ide-border bg-[#11121d]/80 hover:bg-[#161726] hover:border-amber-500/40'
            }`}
          >
            <div className="w-14 h-14 rounded-2xl bg-amber-500/10 text-amber-400 flex items-center justify-center border border-amber-500/20 shadow-lg shadow-amber-950/40">
              <Upload className="w-7 h-7" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                {t('studios.music.audioToPrompt.dropzoneTitle')}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                {t('studios.music.audioToPrompt.dropzoneHint')}
              </p>
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-[#141522] border border-amber-500/30 space-y-3 shadow-xl">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/20 text-amber-300 flex items-center justify-center shrink-0">
                  <FileAudio className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white truncate max-w-sm">
                    {audioFile.name}
                  </h4>
                  <p className="text-[11px] text-gray-400 font-mono flex flex-wrap items-center gap-2">
                    <span>{(audioFile.size / (1024 * 1024)).toFixed(2)} MB • {audioFile.type || t('studios.music.audioToPrompt.audioFileFallback')}</span>
                    {audioFile.name?.match(/\.(wav|flac)$/i) ? (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-sans font-medium border border-blue-500/30">
                        {t('studios.music.audioToPrompt.badgeWavDecode')}
                      </span>
                    ) : audioFile.size <= 20 * 1024 * 1024 ? (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-sans font-medium border border-emerald-500/30">
                        {t('studios.music.audioToPrompt.badgeFullMp3')}
                      </span>
                    ) : (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-sans font-medium border border-amber-500/30">
                        {t('studios.music.audioToPrompt.badgeLargeFile')}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRemoveFile}
                className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                title={t('studios.music.audioToPrompt.removeFileTooltip')}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            {/* Native Audio Preview Player */}
            {audioUrl && (
              <audio controls src={audioUrl} className="w-full h-9 rounded-lg" />
            )}

            {/* Analysis Scope Switcher & Action Button */}
            <div className="pt-2 border-t border-[#232536] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-gray-400 font-medium flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  <span>{t('studios.music.audioToPrompt.analysisScopeLabel')}</span>
                </span>
                <div className="inline-flex rounded-lg bg-[#0b0c10] p-0.5 border border-[#232536] text-[11px]">
                  <button
                    type="button"
                    onClick={() => setAnalysisMode('full')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                      analysisMode === 'full'
                        ? 'bg-amber-500/20 text-amber-300 font-semibold shadow'
                        : 'text-gray-400 hover:text-white'
                    }`}
                    title={t('studios.music.audioToPrompt.modeFullTooltip')}
                  >
                    {t('studios.music.audioToPrompt.modeFullBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnalysisMode('snippet')}
                    className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                      analysisMode === 'snippet'
                        ? 'bg-amber-500/20 text-amber-300 font-semibold shadow'
                        : 'text-gray-400 hover:text-white'
                    }`}
                    title={t('studios.music.audioToPrompt.modeSnippetTooltip')}
                  >
                    {t('studios.music.audioToPrompt.modeSnippetBtn')}
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={isAnalyzing}
                onClick={handleStartAnalysis}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-50 text-black font-semibold text-xs shadow-lg shadow-amber-900/40 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              >
                {isAnalyzing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t('studios.music.audioToPrompt.analyzingBtn', { percent: analysisProgress.percent })}</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-4 h-4" />
                    <span>{t('studios.music.audioToPrompt.analyzeBtn')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Error Display */}
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-lg animate-in fade-in">
          <div className="flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-400 mt-0.5 sm:mt-0" />
            <span className="leading-relaxed">{errorMsg}</span>
          </div>
          {capableEndpoints.some(e => e.id !== activeEndpoint?.id) && (
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              {capableEndpoints.filter(e => e.id !== activeEndpoint?.id).map(altEp => (
                <button
                  key={altEp.id}
                  type="button"
                  onClick={() => {
                    setSelectedEndpointId(altEp.id);
                    const mList = getAudioModelsForEndpoint(altEp, providerModelsCache);
                    if (mList[0]) setSelectedModel(mList[0].id);
                    setErrorMsg(null);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-[11px] font-semibold transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{t('studios.music.audioToPrompt.switchEndpointBtn', { name: altEp.name || altEp.id })}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Analyzing Progress Card */}
      {isAnalyzing && (
        <div className="p-5 rounded-2xl bg-[#141522] border border-amber-500/40 space-y-4 animate-in fade-in shadow-xl shadow-amber-950/20">
          <div className="flex items-center justify-between text-xs font-semibold text-white">
            <span className="flex items-center gap-2 text-amber-300">
              <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
              <span>
                {analysisProgress.step >= 3
                  ? elapsedSeconds < 12
                    ? t('studios.music.audioToPrompt.stepUploading', { seconds: elapsedSeconds })
                    : elapsedSeconds < 25
                    ? t('studios.music.audioToPrompt.stepBpm', { seconds: elapsedSeconds })
                    : elapsedSeconds < 50
                    ? t('studios.music.audioToPrompt.stepInstruments', { seconds: elapsedSeconds })
                    : t('studios.music.audioToPrompt.stepPrompt', { seconds: elapsedSeconds })
                  : analysisProgress.message || t('studios.music.audioToPrompt.stepFallback')}
              </span>
            </span>
            <div className="flex items-center gap-3">
              <span className="font-mono text-amber-400 text-[11px] px-2 py-0.5 rounded bg-black/40 border border-amber-500/20 flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{Math.floor(elapsedSeconds / 60)}:{(elapsedSeconds % 60).toString().padStart(2, '0')}</span>
              </span>
              <span className="font-mono text-gray-400">{analysisProgress.percent}%</span>
              <button
                type="button"
                onClick={handleCancelAnalysis}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 border border-red-500/30 text-[11px] font-semibold transition-all cursor-pointer"
                title={t('studios.music.audioToPrompt.cancelTooltip')}
              >
                <X className="w-3 h-3" />
                <span>{t('studios.music.audioToPrompt.cancelBtn')}</span>
              </button>
            </div>
          </div>

          <div className="w-full h-2 rounded-full bg-black/40 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400 transition-all duration-300 animate-pulse"
              style={{ width: `${analysisProgress.percent}%` }}
            />
          </div>

          <div className="flex justify-between text-[10px] text-gray-500 font-mono pt-1">
            <span className={analysisProgress.percent >= 15 ? 'text-amber-400 font-medium' : ''}>{t('studios.music.audioToPrompt.phase1')}</span>
            <span className={analysisProgress.percent >= 45 ? 'text-amber-400 font-medium' : ''}>{t('studios.music.audioToPrompt.phase2')}</span>
            <span className={analysisProgress.percent >= 70 ? 'text-amber-400 font-medium' : ''}>{t('studios.music.audioToPrompt.phase3')}</span>
            <span className={analysisProgress.percent >= 100 ? 'text-emerald-400 font-medium' : ''}>{t('studios.music.audioToPrompt.phase4')}</span>
          </div>

          {elapsedSeconds >= 25 && analysisMode === 'full' && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-200 text-xs flex items-start gap-2.5">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
              <div className="space-y-1">
                <p className="font-medium">
                  {t('studios.music.audioToPrompt.longAnalysisTitle', { time: `${Math.floor(elapsedSeconds / 60)}:${(elapsedSeconds % 60).toString().padStart(2, '0')}` })}
                </p>
                <p className="text-[11px] text-gray-400 leading-relaxed">
                  {t('studios.music.audioToPrompt.longAnalysisHint')}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Analysis Results Display */}
      {analysisResult && (
        <div className="p-6 rounded-2xl bg-[#141522] border border-[#282a3d] space-y-6 shadow-2xl animate-in fade-in slide-in-from-bottom-2">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#232536] pb-4">
            <div>
              <span className="text-[10px] text-amber-400 uppercase tracking-wider font-bold">
                {t('studios.music.audioToPrompt.resultSubtitle')}
              </span>
              <h3 className="text-lg font-bold text-white">
                {analysisResult.suggestedTitle || t('studios.music.audioToPrompt.analyzedFallbackTitle')}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 font-semibold text-xs border border-amber-500/30">
                {analysisResult.genre || t('studios.music.audioToPrompt.electronicFallback')}
              </span>
              {analysisResult.bpm && (
                <span className="px-2.5 py-1 rounded-full bg-blue-500/20 text-blue-300 font-mono text-xs border border-blue-500/30">
                  {analysisResult.bpm}
                </span>
              )}
              {analysisResult.keySignature && (
                <span className="px-2.5 py-1 rounded-full bg-purple-500/20 text-purple-300 font-mono text-xs border border-purple-500/30" title={t('studios.music.audioToPrompt.keyTooltip')}>
                  {t('studios.music.audioToPrompt.keyLabel', { key: analysisResult.keySignature })}
                </span>
              )}
              {analysisResult.timeSignature && (
                <span className="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-xs border border-emerald-500/30" title={t('studios.music.audioToPrompt.timeSigTooltip')}>
                  {analysisResult.timeSignature}
                </span>
              )}
            </div>
          </div>

          {/* Key Attributes Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Subgenres */}
            <div className="p-3.5 rounded-xl bg-[#0d0e17] border border-[#232536] space-y-1.5">
              <span className="text-[10px] text-gray-400 font-medium">{t('studios.music.audioToPrompt.subgenresLabel')}</span>
              <div className="flex flex-wrap gap-1">
                {(analysisResult.subgenres || []).map((sub, i) => (
                  <span key={i} className="text-[11px] px-2 py-0.5 rounded bg-amber-950/30 text-amber-200 border border-amber-800/30">
                    {sub}
                  </span>
                ))}
              </div>
            </div>

            {/* Mood & Energy */}
            <div className="p-3.5 rounded-xl bg-[#0d0e17] border border-[#232536] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-medium">{t('studios.music.audioToPrompt.moodLabel')}</span>
                {analysisResult.energyLevel && (
                  <span className="text-[9px] px-1.5 py-0.5 rounded bg-orange-950/40 text-orange-300 font-medium">
                    {analysisResult.energyLevel}
                  </span>
                )}
              </div>
              <p className="text-xs text-gray-200 font-medium leading-relaxed">
                {analysisResult.mood || t('studios.music.audioToPrompt.moodFallback')}
              </p>
            </div>

            {/* Instrumentation */}
            <div className="p-3.5 rounded-xl bg-[#0d0e17] border border-[#232536] space-y-1.5">
              <span className="text-[10px] text-gray-400 font-medium">{t('studios.music.audioToPrompt.instrumentsLabel')}</span>
              <div className="flex flex-wrap gap-1">
                {(analysisResult.instruments || []).map((inst, i) => (
                  <span key={i} className="text-[10px] px-1.5 py-0.5 rounded bg-blue-950/30 text-blue-200 border border-blue-800/30 truncate max-w-[150px]">
                    {inst}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Sound Characteristics */}
          {analysisResult.soundCharacteristics && (
            <div className="p-3.5 rounded-xl bg-[#0d0e17] border border-[#232536] text-xs text-gray-300 leading-relaxed space-y-1">
              <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wider block">{t('studios.music.audioToPrompt.soundCharLabel')}</span>
              <p className="text-gray-200 text-xs">{analysisResult.soundCharacteristics}</p>
            </div>
          )}

          {/* Generated Suno Prompt Box */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-amber-950/20 to-[#0e0f18] border border-amber-500/40 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t('studios.music.audioToPrompt.sunoPromptHeading')}</span>
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 font-mono border border-amber-500/20">
                  {t('studios.music.audioToPrompt.charsCount', { count: analysisResult.sunoPrompt?.length || 0 })}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="flex items-center gap-1 text-[11px] text-gray-400 hover:text-white transition-colors cursor-pointer"
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">{t('studios.music.audioToPrompt.copiedBtn')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>{t('studios.music.audioToPrompt.copyBtn')}</span>
                  </>
                )}
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-black/60 border border-[#282a3d] text-xs text-white font-mono leading-relaxed select-text whitespace-pre-wrap">
              {analysisResult.sunoPrompt}
            </div>

            {/* Optional: Detailed Multi-Line Style Breakdown */}
            {analysisResult.detailedStylePrompt && (
              <details className="pt-2 text-xs text-gray-400 group">
                <summary className="cursor-pointer text-[11px] text-amber-400 hover:text-amber-300 font-medium select-none flex items-center gap-1">
                  <span>{t('studios.music.audioToPrompt.showDetailedBreakdown')}</span>
                </summary>
                <div className="mt-2 p-3 rounded-lg bg-[#08090f] border border-[#232536] font-mono text-[11px] text-gray-300 whitespace-pre-wrap leading-relaxed">
                  {analysisResult.detailedStylePrompt}
                </div>
              </details>
            )}

            {/* Action Buttons */}
            <div className="flex items-center justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="px-3.5 py-2 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-xs text-gray-300 transition-colors cursor-pointer"
              >
                {t('studios.music.audioToPrompt.copyPromptBtn')}
              </button>

              <button
                type="button"
                onClick={handleTransferToMusic}
                className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-semibold text-xs shadow-md shadow-amber-950/40 transition-all hover:scale-[1.02] cursor-pointer"
              >
                <span>{t('studios.music.audioToPrompt.transferToMusicBtn')}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Recommended Lyrics Structure Tags */}
          {Array.isArray(analysisResult.lyricsStructureSuggestions) && analysisResult.lyricsStructureSuggestions.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-[#232536]">
              <span className="text-[11px] text-gray-400 font-medium">
                {t('studios.music.audioToPrompt.recommendedTagsLabel')}
              </span>
              <div className="flex flex-wrap gap-1.5 font-mono text-[10px]">
                {analysisResult.lyricsStructureSuggestions.map((tag, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-[#0b0c10] border border-gray-800 text-gray-300">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Saved Scans History */}
      {renderSavedScansSection()}
    </div>
  );
}
