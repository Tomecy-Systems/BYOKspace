import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  Sparkles,
  Upload,
  Image as ImageIcon,
  Film,
  Loader2,
  AlertCircle,
  Play,
  Sliders,
  CheckCircle2,
  Trash2,
  ArrowRight,
  Clock
} from 'lucide-react';
import VideoPlayer from './VideoPlayer';
import SearchableSelect from '../SearchableSelect';
import ModelSelect from '../ModelSelect';
import {
  generateVideoRequest,
  saveVideoToDB,
  getAvailableVideoModelsForEndpoint,
  getModelDurationLimits,
  supportsImageToVideo
} from '../../utils/videoService';
import { useTranslation } from '../../context/I18nContext';

export default function ImageToVideoTab({
  effectiveEndpoint = null,
  providerModelsCache = null,
  imageHistory = [],
  onVideoGenerated = null
}) {
  const { t } = useTranslation();
  const [sourceImage, setSourceImage] = useState(null);
  const [lastFrameImage, setLastFrameImage] = useState(null);
  const [prompt, setPrompt] = useState(() => t('studios.video.imageToVideo.defaultPrompt'));
  const [motion, setMotion] = useState(5);
  const [duration, setDuration] = useState(5);
  const [cfgScale, setCfgScale] = useState(0.5);

  const fileInputRef = useRef(null);
  const lastFrameInputRef = useRef(null);

  // Dynamic Models for active endpoint (filtered & prioritized for Image-to-Video)
  const availableModels = useMemo(() => {
    return getAvailableVideoModelsForEndpoint(effectiveEndpoint, providerModelsCache, 'image-to-video');
  }, [effectiveEndpoint, providerModelsCache]);

  const [selectedModel, setSelectedModel] = useState(() => {
    return availableModels[0]?.id || 'kling-2.6/image-to-video';
  });

  // Ensure selectedModel is valid and updated if models change
  useEffect(() => {
    if (availableModels.length > 0 && !availableModels.some(m => m.id === selectedModel)) {
      setSelectedModel(availableModels[0].id);
    }
  }, [availableModels, selectedModel]);

  // Calculate duration constraints based on selected model
  const durationLimits = useMemo(() => {
    const modelObj = availableModels.find(m => m.id === selectedModel);
    return getModelDurationLimits(selectedModel, modelObj);
  }, [selectedModel, availableModels]);

  // Adjust duration if model constraints change
  useEffect(() => {
    if (durationLimits.allowed && !durationLimits.allowed.includes(duration)) {
      const closest = durationLimits.allowed.reduce((prev, curr) =>
        Math.abs(curr - duration) < Math.abs(prev - duration) ? curr : prev,
        durationLimits.default
      );
      setDuration(closest);
    } else if (duration < durationLimits.min) {
      setDuration(durationLimits.min);
    } else if (duration > durationLimits.max) {
      setDuration(durationLimits.max);
    }
  }, [durationLimits]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [progressState, setProgressState] = useState({ percent: 0, message: '', state: '' });
  const [errorMsg, setErrorMsg] = useState(null);
  const [generatedVideo, setGeneratedVideo] = useState(null);

  const handleFileUpload = (e, target = 'source') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (target === 'source') {
        setSourceImage(reader.result);
      } else {
        setLastFrameImage(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectFromHistory = (item) => {
    const url = item.dataUrl || item.url || (item.b64_json ? `data:image/png;base64,${item.b64_json}` : null);
    if (url) {
      setSourceImage(url);
    }
  };

  const handleGenerate = async () => {
    if (!sourceImage) {
      setErrorMsg(t('studios.video.imageToVideo.errorMissingImage'));
      return;
    }

    const apiKey = effectiveEndpoint?.apiKey || '';
    const endpointUrl = effectiveEndpoint?.endpoint || '';

    if (!apiKey.trim()) {
      setErrorMsg(t('studios.video.imageToVideo.errorMissingApiKey'));
      return;
    }

    if (!supportsImageToVideo(selectedModel)) {
      setErrorMsg(t('studios.video.imageToVideo.errorT2vModelInI2v', { model: selectedModel }));
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    setProgressState({ percent: 10, message: t('studios.video.imageToVideo.progressAnalyzing'), state: 'queued' });

    try {
      const res = await generateVideoRequest({
        prompt: prompt.trim() || 'Animate this image with smooth natural motion',
        model: selectedModel,
        aspectRatio: '16:9',
        duration,
        cfgScale,
        referenceImage: sourceImage,
        lastFrameImage,
        motion,
        endpoint: endpointUrl,
        apiKey,
        onProgress: (p) => setProgressState(p)
      });

      setGeneratedVideo(res);

      await saveVideoToDB({
        prompt,
        model: selectedModel,
        aspectRatio: '16:9',
        duration,
        cfgScale,
        motion,
        videoUrl: res.videoUrl,
        videoBlob: res.videoBlob,
        referenceImageUrl: sourceImage
      });

      if (onVideoGenerated) onVideoGenerated(res);
    } catch (err) {
      console.error('Image-to-Video error:', err);
      setErrorMsg(err.message || t('studios.video.imageToVideo.errorFallback'));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 select-text">
      {/* Left Column: Image Upload & Parameters */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        {/* Source Image Upload Card */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-white flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-violet-400" />
              <span>{t('studios.video.imageToVideo.sourceCardTitle')}</span>
            </label>
            {sourceImage && (
              <button
                type="button"
                onClick={() => setSourceImage(null)}
                className="text-[10px] text-red-400 hover:text-red-300 flex items-center gap-1"
              >
                <Trash2 className="w-3 h-3" />
                <span>{t('studios.video.imageToVideo.removeBtn')}</span>
              </button>
            )}
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={(e) => handleFileUpload(e, 'source')}
            accept="image/*"
            className="hidden"
          />

          {sourceImage ? (
            <div className="relative aspect-video rounded-lg overflow-hidden border border-ide-border bg-black/60 group">
              <img
                src={sourceImage}
                alt="Source Frame"
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 m-auto w-fit h-fit px-3 py-1.5 rounded-lg bg-black/70 hover:bg-black/90 text-white text-xs border border-white/20 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                {t('studios.video.imageToVideo.replaceImageBtn')}
              </button>
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="w-full aspect-video rounded-xl bg-ide-panel/60 border border-dashed border-ide-border hover:border-violet-500 cursor-pointer flex flex-col items-center justify-center p-6 text-center transition-colors group"
            >
              <Upload className="w-8 h-8 text-gray-500 group-hover:text-violet-400 mb-2 transition-colors" />
              <p className="text-xs font-medium text-gray-300">{t('studios.video.imageToVideo.uploadTitle')}</p>
              <p className="text-[11px] text-gray-500 mt-1">{t('studios.video.imageToVideo.uploadHint')}</p>
            </div>
          )}

          {/* Quick pick from recent Image Studio generations */}
          {Array.isArray(imageHistory) && imageHistory.length > 0 && (
            <div>
              <span className="text-[10px] text-gray-400 font-medium block mb-1.5">
                {t('studios.video.imageToVideo.historyPickLabel')}
              </span>
              <div className="flex gap-2 overflow-x-auto pb-1.5 scrollbar-thin">
                {imageHistory.slice(0, 8).map((item, idx) => {
                  const url = item.dataUrl || item.url || (item.b64_json ? `data:image/png;base64,${item.b64_json}` : null);
                  if (!url) return null;
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleSelectFromHistory(item)}
                      className="w-14 h-14 rounded-lg overflow-hidden border border-ide-border hover:border-violet-500 shrink-0 transition-all hover:scale-105"
                      title={item.prompt || t('studios.video.imageToVideo.historyPickTooltip')}
                    >
                      <img src={url} alt="History" className="w-full h-full object-cover" />
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Optional Last-Frame Morpher */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-white flex items-center gap-1.5">
              <ArrowRight className="w-3.5 h-3.5 text-violet-400" />
              <span>{t('studios.video.imageToVideo.lastFrameTitle')}</span>
            </label>
            {lastFrameImage && (
              <button
                type="button"
                onClick={() => setLastFrameImage(null)}
                className="text-[10px] text-red-400 hover:text-red-300"
              >
                {t('studios.video.imageToVideo.removeBtn')}
              </button>
            )}
          </div>
          <p className="text-[11px] text-gray-400">
            {t('studios.video.imageToVideo.lastFrameHint')}
          </p>
          <input
            type="file"
            ref={lastFrameInputRef}
            onChange={(e) => handleFileUpload(e, 'lastFrame')}
            accept="image/*"
            className="hidden"
          />
          {lastFrameImage ? (
            <div className="relative aspect-video rounded-lg overflow-hidden border border-ide-border max-w-[200px]">
              <img src={lastFrameImage} alt="Tail Frame" className="w-full h-full object-contain" />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => lastFrameInputRef.current?.click()}
              className="py-2 px-3 rounded-lg bg-ide-panel hover:bg-ide-subpanel border border-ide-border text-xs text-gray-300 flex items-center justify-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{t('studios.video.imageToVideo.uploadLastFrameBtn')}</span>
            </button>
          )}
        </div>

        {/* Motion Prompt & Controls */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <label className="text-xs font-semibold text-white flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5 text-violet-400" />
            <span>{t('studios.video.imageToVideo.motionPromptTitle')}</span>
          </label>

          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={t('studios.video.imageToVideo.motionPromptPlaceholder')}
            className="w-full p-2.5 rounded-lg bg-ide-panel border border-ide-border text-xs text-white focus:outline-none focus:border-violet-500"
          />

          {/* Prompt Adherence (CFG Scale) Slider */}
          <div className="pt-2 border-t border-ide-border/60">
            <div className="flex items-center justify-between text-xs text-gray-300 mb-1.5">
              <label
                className="font-medium flex items-center gap-1.5 cursor-pointer"
                title={t('studios.video.imageToVideo.promptAdherenceTooltip')}
              >
                <Sliders className="w-3 h-3 text-violet-400" />
                <span>{t('studios.video.imageToVideo.promptAdherenceLabel')}</span>
              </label>
              <span className="font-mono text-violet-400 font-semibold min-w-[32px] text-right">
                {cfgScale.toFixed(2)}
              </span>
            </div>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.05"
              value={cfgScale}
              onChange={(e) => setCfgScale(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-ide-panel rounded-lg appearance-none cursor-pointer accent-violet-500"
            />
          </div>

          <div className="pt-2 border-t border-ide-border/60 flex flex-col gap-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs text-gray-300 font-medium">{t('studios.video.imageToVideo.modelLabel')}</label>
                <span className="text-[10px] text-violet-400 font-mono">
                  {t('studios.video.imageToVideo.modelsAvailable', { count: availableModels.length })}
                </span>
              </div>
              <ModelSelect
                value={selectedModel}
                onChange={setSelectedModel}
                models={availableModels}
                placeholder={t('studios.video.imageToVideo.selectModelPlaceholder')}
                className="w-full"
                buttonClassName="w-full justify-between bg-ide-subpanel hover:bg-ide-panel border border-ide-border text-white text-xs px-2.5 py-1.5 rounded-lg"
                showPrice={true}
                align="left"
              />
            </div>

            {/* Duration Slider (constrained by model/API) */}
            <div>
              <div className="flex items-center justify-between text-xs text-gray-300 mb-1.5">
                <label className="font-medium flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-violet-400" />
                  <span>{t('studios.video.imageToVideo.durationLabel')}</span>
                </label>
                <span className="font-mono text-violet-400 font-semibold text-xs">
                  {t('studios.video.imageToVideo.durationSeconds', { seconds: duration })}
                </span>
              </div>

              <input
                type="range"
                min={durationLimits.min}
                max={durationLimits.max}
                step={durationLimits.step}
                value={duration}
                disabled={durationLimits.min === durationLimits.max}
                onChange={(e) => setDuration(Number(e.target.value))}
                className={`w-full h-1.5 bg-ide-panel rounded-lg appearance-none accent-violet-500 ${
                  durationLimits.min === durationLimits.max ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                }`}
              />

              <div className="flex justify-between items-center text-[10px] text-gray-400 mt-1">
                <span>
                  {durationLimits.min === durationLimits.max
                    ? t('studios.video.imageToVideo.durationLimitFixed', { seconds: durationLimits.min })
                    : t('studios.video.imageToVideo.durationLimitRange', { min: durationLimits.min, max: durationLimits.max })}
                </span>
                {Array.isArray(durationLimits.allowed) && durationLimits.allowed.length > 1 && (
                  <div className="flex gap-1">
                    {durationLimits.allowed.map(sec => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setDuration(sec)}
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono transition-colors cursor-pointer ${
                          duration === sec
                            ? 'bg-violet-600/30 text-violet-300 border border-violet-500/40 font-bold'
                            : 'bg-ide-panel hover:bg-ide-subpanel text-gray-400'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGenerating || !sourceImage}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-pink-600 hover:from-violet-500 hover:to-pink-500 disabled:opacity-50 text-white text-xs font-semibold shadow-lg shadow-violet-900/40 flex items-center justify-center gap-2 transition-all mt-2 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t('studios.video.imageToVideo.animatingBtn')}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-violet-200" />
                <span>{t('studios.video.imageToVideo.animateBtn', { duration })}</span>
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

      {/* Right Column: Player & Preview */}
      <div className="lg:col-span-6 flex flex-col gap-4">
        {isGenerating && (
          <div className="p-5 rounded-xl bg-ide-card border border-violet-500/40 shadow-lg flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-white flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
                <span>{progressState.message || t('studios.video.imageToVideo.progressAnimating')}</span>
              </span>
              <span className="font-mono text-violet-400 font-bold">{progressState.percent}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-ide-panel overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-pink-500 transition-all duration-300 rounded-full"
                style={{ width: `${progressState.percent}%` }}
              />
            </div>
          </div>
        )}

        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-violet-400" />
              <span>{t('studios.video.imageToVideo.resultHeader')}</span>
            </h3>
            {generatedVideo && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>{t('studios.video.imageToVideo.renderedBadge')}</span>
              </span>
            )}
          </div>

          <VideoPlayer
            src={generatedVideo?.videoUrl || null}
            poster={sourceImage}
            aspectRatio="16:9"
            title={prompt}
          />
        </div>
      </div>
    </div>
  );
}
