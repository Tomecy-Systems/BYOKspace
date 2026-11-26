import React, { useState, useRef, useMemo } from 'react';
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
  ArrowRight
} from 'lucide-react';
import VideoPlayer from './VideoPlayer';
import SearchableSelect from '../SearchableSelect';
import {
  generateVideoRequest,
  saveVideoToDB,
  getAvailableVideoModelsForEndpoint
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

  const fileInputRef = useRef(null);
  const lastFrameInputRef = useRef(null);

  const availableModels = useMemo(() => {
    return getAvailableVideoModelsForEndpoint(effectiveEndpoint, providerModelsCache);
  }, [effectiveEndpoint, providerModelsCache]);

  const [selectedModel, setSelectedModel] = useState(() => {
    return availableModels[0]?.id || 'kling-1.5';
  });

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

    setIsGenerating(true);
    setErrorMsg(null);
    setProgressState({ percent: 10, message: t('studios.video.imageToVideo.progressAnalyzing'), state: 'queued' });

    try {
      const apiKey = effectiveEndpoint?.apiKey || '';
      const endpointUrl = effectiveEndpoint?.endpoint || '';

      const res = await generateVideoRequest({
        prompt: prompt.trim() || 'Animate this image with smooth natural motion',
        model: selectedModel,
        aspectRatio: '16:9',
        duration,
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

          <div className="grid grid-cols-2 gap-3 pt-2">
            <div>
              <label className="text-xs text-gray-300 font-medium block mb-1">{t('studios.video.imageToVideo.modelLabel')}</label>
              <SearchableSelect
                value={selectedModel}
                onChange={setSelectedModel}
                options={availableModels.map(m => ({
                  value: m.id,
                  label: m.label || m.name || m.id,
                  sublabel: m.desc || ''
                }))}
                colorTheme="violet"
                searchPlaceholder={t('studios.video.imageToVideo.searchModelPlaceholder')}
                placeholder={t('studios.video.imageToVideo.selectModelPlaceholder')}
              />
            </div>

            <div>
              <label className="text-xs text-gray-300 font-medium block mb-1">{t('studios.video.imageToVideo.durationLabel')}</label>
              <div className="grid grid-cols-2 gap-1.5">
                {[5, 10].map(s => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setDuration(s)}
                    className={`py-1.5 rounded-lg text-xs font-medium border text-center transition-all ${
                      duration === s
                        ? 'bg-violet-600/20 border-violet-500 text-violet-300'
                        : 'bg-ide-panel border-ide-border text-gray-400 hover:text-white'
                    }`}
                  >
                    {s}s
                  </button>
                ))}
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
