import React, { useState, useMemo } from 'react';
import {
  Sparkles,
  Film,
  Loader2,
  AlertCircle,
  Play,
  Sliders,
  CheckCircle2,
  Clock,
  Layers,
  Wand2
} from 'lucide-react';
import VideoPlayer from './VideoPlayer';
import {
  generateVideoRequest,
  saveVideoToDB,
  VIDEO_STYLES,
  VIDEO_ASPECT_RATIOS,
  getAvailableVideoModelsForEndpoint
} from '../../utils/videoService';

export default function TextToVideoTab({
  effectiveEndpoint = null,
  providerModelsCache = null,
  onVideoGenerated = null
}) {
  const [prompt, setPrompt] = useState('A sleek futuristic hovercraft gliding through a cyberpunk city with neon reflections in rain puddles');
  const [negativePrompt, setNegativePrompt] = useState('blurry, low quality, distorted, jitter, bad anatomy');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [duration, setDuration] = useState(5);
  const [motion, setMotion] = useState(5);
  const [selectedStyleId, setSelectedStyleId] = useState('cinematic');

  // Dynamic Models for active endpoint
  const availableModels = useMemo(() => {
    return getAvailableVideoModelsForEndpoint(effectiveEndpoint, providerModelsCache);
  }, [effectiveEndpoint, providerModelsCache]);

  const [selectedModel, setSelectedModel] = useState(() => {
    return availableModels[0]?.id || 'kling-1.5';
  });

  // State
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressState, setProgressState] = useState({ percent: 0, message: '', state: '' });
  const [errorMsg, setErrorMsg] = useState(null);
  const [generatedVideo, setGeneratedVideo] = useState(null);

  const applyStyle = (style) => {
    setSelectedStyleId(style.id);
    if (!prompt.includes(style.promptSuffix)) {
      setPrompt(prev => {
        // Strip other style suffixes if present
        let cleaned = prev;
        VIDEO_STYLES.forEach(s => {
          cleaned = cleaned.replace(s.promptSuffix, '');
        });
        return `${cleaned.trim()}${style.promptSuffix}`;
      });
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setErrorMsg('Bitte gib einen Prompt ein.');
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    setProgressState({ percent: 10, message: 'Starte Video-Render-Task...', state: 'queued' });

    try {
      const apiKey = effectiveEndpoint?.apiKey || '';
      const endpointUrl = effectiveEndpoint?.endpoint || '';

      const res = await generateVideoRequest({
        prompt,
        negativePrompt,
        model: selectedModel,
        aspectRatio,
        duration,
        motion,
        endpoint: endpointUrl,
        apiKey,
        onProgress: (p) => setProgressState(p)
      });

      setGeneratedVideo(res);

      // Save to IndexedDB
      await saveVideoToDB({
        prompt,
        negativePrompt,
        model: selectedModel,
        aspectRatio,
        duration,
        videoUrl: res.videoUrl,
        videoBlob: res.videoBlob
      });

      if (onVideoGenerated) onVideoGenerated(res);
    } catch (err) {
      console.error('Video generation error:', err);
      setErrorMsg(err.message || 'Fehler beim Erzeugen des Videos.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 select-text">
      {/* Left Column: Prompting & Controls */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        {/* Prompt Card */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Film className="w-3.5 h-3.5 text-violet-400" />
              <span>Video Prompt (Szene & Bewegung)</span>
            </label>
            <span className="text-[10px] text-gray-500 font-mono">{prompt.length} Zeichen</span>
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            placeholder="Beschreibe deine Szene, Lichtstimmung, Kamerafahrt und Bewegungen..."
            className="w-full p-3 rounded-lg bg-ide-panel border border-ide-border text-xs text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 resize-none font-sans"
          />

          {/* Quick Style Chips */}
          <div>
            <span className="text-[10px] text-gray-400 font-medium block mb-1.5">Stil-Vorgabe (Preset):</span>
            <div className="flex flex-wrap gap-1.5">
              {VIDEO_STYLES.map(style => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => applyStyle(style)}
                  className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1.5 transition-all ${
                    selectedStyleId === style.id
                      ? 'bg-violet-600 text-white shadow-sm font-medium'
                      : 'bg-ide-panel hover:bg-ide-subpanel text-gray-300 border border-ide-border'
                  }`}
                >
                  <span>{style.icon}</span>
                  <span>{style.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Negative Prompt (Collapsible / Compact) */}
          <div className="pt-2 border-t border-ide-border/60">
            <label className="text-[10px] text-gray-400 font-medium block mb-1">
              Negativer Prompt (Ausschließen):
            </label>
            <input
              type="text"
              value={negativePrompt}
              onChange={(e) => setNegativePrompt(e.target.value)}
              placeholder="z.B. unscharf, verwaschen, schlechte Proportionen"
              className="w-full px-2.5 py-1.5 rounded-lg bg-ide-panel border border-ide-border text-xs text-gray-300 focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        {/* Video Parameters Card */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-1.5 pb-2 border-b border-ide-border text-xs font-semibold text-white">
            <Sliders className="w-3.5 h-3.5 text-violet-400" />
            <span>Format & Video-Parameter</span>
          </div>

          {/* Model Selection */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-gray-300 font-medium">Video-KI Modell:</label>
              <span className="text-[10px] text-violet-400 font-mono">
                {availableModels.length} KI-Modelle verfügbar
              </span>
            </div>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full p-2 rounded-lg bg-ide-panel border border-ide-border text-xs text-white focus:outline-none focus:border-violet-500 font-mono"
            >
              {availableModels.map(m => (
                <option key={m.id} value={m.id}>
                  {m.label || m.name || m.id} {m.desc ? `– ${m.desc}` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Aspect Ratio & Duration Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Aspect Ratio */}
            <div>
              <label className="text-xs text-gray-300 font-medium block mb-1.5">Seitenverhältnis:</label>
              <div className="grid grid-cols-3 gap-1.5">
                {VIDEO_ASPECT_RATIOS.map(ratio => (
                  <button
                    key={ratio.id}
                    type="button"
                    onClick={() => setAspectRatio(ratio.id)}
                    className={`py-1.5 rounded-lg text-xs font-medium border text-center transition-all ${
                      aspectRatio === ratio.id
                        ? 'bg-violet-600/20 border-violet-500 text-violet-300'
                        : 'bg-ide-panel border-ide-border text-gray-400 hover:text-white'
                    }`}
                  >
                    {ratio.id}
                  </button>
                ))}
              </div>
            </div>

            {/* Duration */}
            <div>
              <label className="text-xs text-gray-300 font-medium block mb-1.5">Dauer:</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[5, 10].map(secs => (
                  <button
                    key={secs}
                    type="button"
                    onClick={() => setDuration(secs)}
                    className={`py-1.5 rounded-lg text-xs font-medium border text-center transition-all ${
                      duration === secs
                        ? 'bg-violet-600/20 border-violet-500 text-violet-300'
                        : 'bg-ide-panel border-ide-border text-gray-400 hover:text-white'
                    }`}
                  >
                    {secs} Sekunden
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Motion Intensity Slider */}
          <div>
            <div className="flex items-center justify-between text-xs text-gray-300 mb-1">
              <span>Bewegungs-Intensität (Motion Scale):</span>
              <span className="font-mono text-violet-400 font-semibold">{motion} / 10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={motion}
              onChange={(e) => setMotion(parseInt(e.target.value))}
              className="w-full h-1.5 bg-ide-panel rounded-lg appearance-none cursor-pointer accent-violet-500"
            />
            <div className="flex justify-between text-[10px] text-gray-500 mt-1">
              <span>Subtile Bewegung</span>
              <span>Dynamisch & Schnell</span>
            </div>
          </div>

          {/* Generate Button */}
          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating || !prompt.trim()}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 disabled:opacity-50 text-white text-xs font-semibold shadow-lg shadow-violet-900/40 flex items-center justify-center gap-2 transition-all mt-2 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Video wird generiert...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-violet-200" />
                <span>Video jetzt generieren ({duration}s, {aspectRatio})</span>
              </>
            )}
          </button>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>
      </div>

      {/* Right Column: Player & Live Preview */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        {/* Progress Display during Generation */}
        {isGenerating && (
          <div className="p-5 rounded-xl bg-ide-card border border-violet-500/40 shadow-lg flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
                <span>{progressState.message || 'Verarbeite Video...'}</span>
              </span>
              <span className="font-mono text-violet-400 font-bold">{progressState.percent}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-ide-panel overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-pink-500 transition-all duration-300 rounded-full"
                style={{ width: `${progressState.percent}%` }}
              />
            </div>
            <p className="text-[11px] text-gray-400">
              Video-KI berechnet 24 Bilder pro Sekunde mit konsistenter Beleuchtung und Bewegung. Dies dauert typischerweise ca. 30–60 Sekunden.
            </p>
          </div>
        )}

        {/* Video Player Display */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-violet-400" />
              <span>Vorschau & Playback</span>
            </h3>
            {generatedVideo && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Fertig gerendert</span>
              </span>
            )}
          </div>

          <VideoPlayer
            src={generatedVideo?.videoUrl || null}
            aspectRatio={aspectRatio}
            title={prompt}
          />
        </div>
      </div>
    </div>
  );
}
