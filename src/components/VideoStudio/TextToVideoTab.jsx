import React, { useState, useMemo, useEffect } from 'react';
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
import SearchableSelect from '../SearchableSelect';
import ModelSelect from '../ModelSelect';
import {
  generateVideoRequest,
  saveVideoToDB,
  VIDEO_STYLES,
  VIDEO_ASPECT_RATIOS,
  getAvailableVideoModelsForEndpoint,
  getModelDurationLimits,
  supportsTextToVideo,
  isImageToVideoModel
} from '../../utils/videoService';
import { useTranslation } from '../../context/I18nContext';

export default function TextToVideoTab({
  effectiveEndpoint = null,
  providerModelsCache = null,
  onVideoGenerated = null
}) {
  const { t } = useTranslation();
  const [prompt, setPrompt] = useState(() => t('studios.video.textToVideo.defaultPrompt'));
  const [negativePrompt, setNegativePrompt] = useState(() => t('studios.video.textToVideo.defaultNegativePrompt'));
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [duration, setDuration] = useState(5);
  const [cfgScale, setCfgScale] = useState(0.5);
  const [motion, setMotion] = useState(5);
  const [selectedStyleId, setSelectedStyleId] = useState('none');

  // Dynamic Models for active endpoint (filtered for Text-to-Video)
  const availableModels = useMemo(() => {
    return getAvailableVideoModelsForEndpoint(effectiveEndpoint, providerModelsCache, 'text-to-video');
  }, [effectiveEndpoint, providerModelsCache]);

  const [selectedModel, setSelectedModel] = useState(() => {
    return availableModels[0]?.id || 'kling-3.0/video';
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

  // State
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressState, setProgressState] = useState({ percent: 0, message: '', state: '' });
  const [errorMsg, setErrorMsg] = useState(null);
  const [generatedVideo, setGeneratedVideo] = useState(null);

  const handleStyleChange = (styleId) => {
    setSelectedStyleId(styleId);
    setPrompt(prev => {
      // Strip other style suffixes if present
      let cleaned = prev;
      VIDEO_STYLES.forEach(s => {
        if (s.promptSuffix) {
          cleaned = cleaned.replace(s.promptSuffix, '');
        }
      });
      const chosen = VIDEO_STYLES.find(s => s.id === styleId);
      if (chosen && chosen.promptSuffix) {
        return `${cleaned.trim()}${chosen.promptSuffix}`;
      }
      return cleaned.trim();
    });
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      setErrorMsg(t('studios.video.textToVideo.errorEmptyPrompt'));
      return;
    }

    const apiKey = effectiveEndpoint?.apiKey || '';
    const endpointUrl = effectiveEndpoint?.endpoint || '';

    if (!apiKey.trim()) {
      setErrorMsg(t('studios.video.textToVideo.errorMissingApiKey'));
      return;
    }

    if (!supportsTextToVideo(selectedModel) || isImageToVideoModel(selectedModel)) {
      setErrorMsg(t('studios.video.textToVideo.errorI2vModelInT2v', { model: selectedModel }));
      return;
    }

    setIsGenerating(true);
    setErrorMsg(null);
    setProgressState({ percent: 10, message: t('studios.video.textToVideo.progressStarting'), state: 'queued' });

    try {
      const res = await generateVideoRequest({
        prompt,
        negativePrompt,
        model: selectedModel,
        aspectRatio,
        duration,
        cfgScale,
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
        cfgScale,
        motion,
        videoUrl: res.videoUrl,
        videoBlob: res.videoBlob
      });

      if (onVideoGenerated) onVideoGenerated(res);
    } catch (err) {
      console.error('Video generation error:', err);
      setErrorMsg(err.message || t('studios.video.textToVideo.errorFallback'));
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
              <span>{t('studios.video.textToVideo.promptLabel')}</span>
            </label>
            <span className="text-[10px] text-gray-500 font-mono">{t('studios.video.textToVideo.charsCount', { count: prompt.length })}</span>
          </div>

          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={4}
            placeholder={t('studios.video.textToVideo.promptPlaceholder')}
            className="w-full p-3 rounded-lg bg-ide-panel border border-ide-border text-xs text-white placeholder-gray-500 focus:outline-none focus:border-violet-500 resize-none font-sans"
          />

          {/* Style Preset Dropdown */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-gray-300 font-medium flex items-center gap-1.5">
                <Wand2 className="w-3.5 h-3.5 text-violet-400" />
                <span>{t('studios.video.textToVideo.stylePresetLabel')}</span>
              </label>
              {selectedStyleId !== 'none' && (
                <button
                  type="button"
                  onClick={() => handleStyleChange('none')}
                  className="text-[10px] text-violet-400 hover:text-violet-300 transition-colors cursor-pointer"
                >
                  {t('studios.video.styles.none')}
                </button>
              )}
            </div>
            <SearchableSelect
              value={selectedStyleId}
              onChange={handleStyleChange}
              options={VIDEO_STYLES.map(style => ({
                value: style.id,
                label: t(`studios.video.styles.${style.id}`) || style.label,
                icon: style.icon,
                sublabel: style.promptSuffix
                  ? style.promptSuffix.replace(/^,\s*/, '')
                  : t('studios.video.textToVideo.styleNoneDesc')
              }))}
              colorTheme="violet"
              placeholder={t('studios.video.textToVideo.selectStylePlaceholder')}
            />
          </div>

          {/* Prompt Adherence (CFG Scale) Slider */}
          <div className="pt-2 border-t border-ide-border/60">
            <div className="flex items-center justify-between text-xs text-gray-300 mb-1.5">
              <label
                className="font-medium flex items-center gap-1.5 cursor-pointer"
                title={t('studios.video.textToVideo.promptAdherenceTooltip')}
              >
                <Sliders className="w-3 h-3 text-violet-400" />
                <span>{t('studios.video.textToVideo.promptAdherenceLabel')}</span>
              </label>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-gray-400">
                  {cfgScale < 0.4
                    ? t('studios.video.textToVideo.promptAdherenceLoose')
                    : cfgScale > 0.7
                    ? t('studios.video.textToVideo.promptAdherenceStrict')
                    : t('studios.video.textToVideo.promptAdherenceBalanced')}
                </span>
                <span className="font-mono text-violet-400 font-semibold min-w-[32px] text-right">
                  {cfgScale.toFixed(2)}
                </span>
              </div>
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
            <div className="flex justify-between text-[10px] text-gray-500 mt-1">
              <span>0.1 ({t('studios.video.textToVideo.promptAdherenceLoose')})</span>
              <span>0.5 ({t('studios.video.textToVideo.promptAdherenceBalanced')})</span>
              <span>1.0 ({t('studios.video.textToVideo.promptAdherenceStrict')})</span>
            </div>
          </div>

          {/* Negative Prompt (Collapsible / Compact) */}
          <div className="pt-2 border-t border-ide-border/60">
            <label className="text-[10px] text-gray-400 font-medium block mb-1">
              {t('studios.video.textToVideo.negativePromptLabel')}
            </label>
            <input
              type="text"
              value={negativePrompt}
              onChange={(e) => setNegativePrompt(e.target.value)}
              placeholder={t('studios.video.textToVideo.negativePromptPlaceholder')}
              className="w-full px-2.5 py-1.5 rounded-lg bg-ide-panel border border-ide-border text-xs text-gray-300 focus:outline-none focus:border-violet-500"
            />
          </div>
        </div>

        {/* Video Parameters Card */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-4">
          <div className="flex items-center gap-1.5 pb-2 border-b border-ide-border text-xs font-semibold text-white">
            <Sliders className="w-3.5 h-3.5 text-violet-400" />
            <span>{t('studios.video.textToVideo.paramsHeader')}</span>
          </div>

          {/* Model Selection */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs text-gray-300 font-medium">{t('studios.video.textToVideo.modelLabel')}</label>
              <span className="text-[10px] text-violet-400 font-mono">
                {t('studios.video.textToVideo.modelsAvailable', { count: availableModels.length })}
              </span>
            </div>
            <ModelSelect
              value={selectedModel}
              onChange={setSelectedModel}
              models={availableModels}
              placeholder={t('studios.video.textToVideo.selectModelPlaceholder')}
              className="w-full"
              buttonClassName="w-full justify-between bg-ide-subpanel hover:bg-ide-panel border border-ide-border text-white text-xs px-2.5 py-1.5 rounded-lg"
              showPrice={true}
              align="left"
            />
          </div>

          {/* Aspect Ratio */}
          <div>
            <label className="text-xs text-gray-300 font-medium block mb-1.5">{t('studios.video.textToVideo.aspectRatioLabel')}</label>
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
                  title={t(`studios.video.aspectRatios.${ratio.id}.desc`) || ratio.desc}
                >
                  {ratio.id}
                </button>
              ))}
            </div>
          </div>

          {/* Duration Slider (constrained by model/API) */}
          <div>
            <div className="flex items-center justify-between text-xs text-gray-300 mb-1.5">
              <label className="font-medium flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-violet-400" />
                <span>{t('studios.video.textToVideo.durationLabel')}</span>
              </label>
              <span className="font-mono text-violet-400 font-semibold text-xs">
                {t('studios.video.textToVideo.durationSeconds', { seconds: duration })}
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
                  ? t('studios.video.textToVideo.durationLimitFixed', { seconds: durationLimits.min })
                  : t('studios.video.textToVideo.durationLimitRange', { min: durationLimits.min, max: durationLimits.max })}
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

          {/* Motion Intensity Slider */}
          <div>
            <div className="flex items-center justify-between text-xs text-gray-300 mb-1">
              <span>{t('studios.video.textToVideo.motionLabel')}</span>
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
              <span>{t('studios.video.textToVideo.motionSubtle')}</span>
              <span>{t('studios.video.textToVideo.motionDynamic')}</span>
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
                <span>{t('studios.video.textToVideo.generatingBtn')}</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-violet-200" />
                <span>{t('studios.video.textToVideo.generateBtn', { duration, aspectRatio })}</span>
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
                <span>{progressState.message || t('studios.video.textToVideo.progressProcessing')}</span>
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
              {t('studios.video.textToVideo.renderInfoHint')}
            </p>
          </div>
        )}

        {/* Video Player Display */}
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-violet-400" />
              <span>{t('studios.video.textToVideo.previewHeader')}</span>
            </h3>
            {generatedVideo && (
              <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>{t('studios.video.textToVideo.renderedBadge')}</span>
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
