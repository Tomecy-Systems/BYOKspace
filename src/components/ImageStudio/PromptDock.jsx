import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { usePlugins } from '../../context/PluginContext';
import { useTranslation } from '../../context/I18nContext';
import { generateImageRequest, enhancePromptWithAI, checkImageModelImg2ImgSupport, checkImageModelSupport } from '../../utils/api';
import { exportMasks, createClothesSwapAutoMask } from '../../utils/maskUtils';
import { pluginBus } from '../../plugins/pluginBus';
import ModelSelect from '../ModelSelect';
import {
  Wand2,
  Sparkles,
  Sliders,
  X,
  Repeat,
  Ban,
  Loader2,
  Image as ImageIcon,
  AlertTriangle,
  Settings,
  Shirt,
  RefreshCw,
  Shield,
  ShieldOff,
  Workflow,
  Zap
} from 'lucide-react';

export default function PromptDock() {
  const { t } = useTranslation();
  const {
    studioMode,
    currentStyle,
    setCurrentStyle,
    currentSize,
    currentRatio,
    cfgScale,
    setCfgScale,
    seed,
    batchCount,
    referenceImage,
    setReferenceImage,
    clothesImage,
    setClothesImage,
    img2imgStrength,
    setImg2imgStrength,
    maskTarget,
    hasDrawnMask,
    activeImageItem,
    setActiveImageItem,
    setBatchResults,
    setImageHistory,
    isGeneratingImage,
    setIsGeneratingImage,
    setImageLoadingMsg,
    settings,
    setIsSettingsOpen,
    getEffectiveApiKey,
    getEffectiveImageEndpoint,
    customSafetensors,
    availableImageModelsForCurrentMode,
    activeImageProvider,
    updateImageModel,
    syncProviderModels,
    isLoadingModels,
    imagePrompt,
    setImagePrompt,
    setIsLoraModalOpen,
    censorshipEnabled,
    updateCensorshipEnabled
  } = useApp();

  const { imagePresetPacks, stageTabs, setActiveStageTabId } = usePlugins();

  const handleOpenInWorkflow = () => {
    const currentPrompt = prompt.trim() || 'Cinematic Cyberpunk Neon Scene';
    const wfTab = stageTabs?.find(tab => tab.rawId === 'workflows' || tab.id === 'com.byokspace.workflow-hub:workflows' || tab.id === 'com.mosaicoder.workflow-hub:workflows' || tab.id?.includes('workflow'));
    if (wfTab) {
      setActiveStageTabId(wfTab.id);
    } else {
      setActiveStageTabId('com.byokspace.workflow-hub:workflows');
    }
    setTimeout(() => {
      pluginBus.emit('workflow:openCreator', {
        prompt: t('studios.image.promptDock.workflowPrompt', { prompt: currentPrompt })
      });
    }, 150);
  };

  const activeLoras = (customSafetensors || []).filter(s => s.enabled && s.type === 'LORA');

  const prompt = imagePrompt;
  const setPrompt = setImagePrompt;
  const [negPrompt, setNegPrompt] = useState('');
  const [showNegPrompt, setShowNegPrompt] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);

  const handleInsertTriggers = (words) => {
    if (!words || words.length === 0) return;
    const addition = words.join(', ');
    setPrompt(prev => {
      const trimmed = prev.trim();
      if (!trimmed) return addition;
      if (trimmed.toLowerCase().includes(words[0].toLowerCase())) return prev;
      return `${trimmed}, ${addition}`;
    });
  };

  const styleChips = [
    { label: t('studios.image.promptDock.styleLabels.none'), style: '' },
    { label: t('studios.image.promptDock.styleLabels.photoreal'), style: 'Photorealistic, ultra-detailed 8k, cinematic lighting' },
    { label: t('studios.image.promptDock.styleLabels.cinematic'), style: 'Cinematic movie still, dramatic lighting, 35mm photograph' },
    { label: t('studios.image.promptDock.styleLabels.render3d'), style: '3D isometric render, smooth blender clay, studio lighting' },
    { label: t('studios.image.promptDock.styleLabels.cyberpunk'), style: 'Cyberpunk aesthetic, neon glow, intricate high-tech details' },
    { label: t('studios.image.promptDock.styleLabels.anime'), style: 'Anime visual novel style, vibrant colors, clean linework by Makoto Shinkai' },
    { label: t('studios.image.promptDock.styleLabels.oil'), style: 'Oil painting masterpiece, visible brushstrokes, textured canvas, classical art' },
    { label: t('studios.image.promptDock.styleLabels.watercolor'), style: 'Watercolor dreamscape, soft color bleeding, textured paper' },
    { label: t('studios.image.promptDock.styleLabels.vector'), style: 'Minimalist vector illustration, clean lines, flat design, icon badge' },
    { label: t('studios.image.promptDock.styleLabels.fantasy'), style: 'Fantasy concept art, digital painting, dramatic atmosphere, ArtStation trending' },
    { label: t('studios.image.promptDock.styleLabels.pixel'), style: 'Retro 16-bit pixel art, nostalgic arcade aesthetic, sharp pixels' },
    { label: t('studios.image.promptDock.styleLabels.gothic'), style: 'Dark gothic baroque art, dramatic shadows, moody chiaroscuro' }
  ];

  const allStyleChips = useMemo(() => {
    const pluginChips = (imagePresetPacks || []).flatMap(pack =>
      (pack.presets || []).map(p => ({
        label: p.label,
        style: p.style,
        packName: pack.name
      }))
    );
    return [...styleChips, ...pluginChips];
  }, [imagePresetPacks]);

  // Auto-sync prompt when in clothes mode (no manual prompt needed)
  useEffect(() => {
    if (studioMode === 'clothes') {
      if (clothesImage) {
        const cleanName = (clothesImage.name || 'reference clothes').replace(/\.[^/.]+$/, '');
        setPrompt(`clothing swap, wearing ${cleanName}, exact clothes from reference, perfect fit, highly detailed realistic texture, seamless transition, preserved model face and body pose`);
      } else {
        setPrompt('clothing swap, wear new stylish outfit, highly detailed realistic texture, sharp focus, natural lighting, preserved model face and body pose');
      }
    }
  }, [studioMode, clothesImage]);

  const handleEnhance = async () => {
    if (!prompt.trim() || isEnhancing) return;
    const apiKey = getEffectiveApiKey('chat');
    if (!apiKey) {
      alert(t('studios.image.promptDock.setApiKeyFirst'));
      return;
    }
    setIsEnhancing(true);
    try {
      const enhanced = await enhancePromptWithAI({
        prompt,
        endpoint: settings.endpoint,
        apiKey,
        model: settings.model,
        corsMode: settings.corsMode
      });
      setPrompt(enhanced);
    } catch (err) {
      alert(t('studios.image.promptDock.enhanceFailed', { error: err.message }));
    } finally {
      setIsEnhancing(false);
    }
  };

  const isImg2ImgMode = studioMode === 'img2img' || studioMode === 'clothes';
  const modelsList = availableImageModelsForCurrentMode || [];
  const hasCompatibleModel = modelsList.length > 0;
  const img2imgCheck = checkImageModelSupport(settings.defaultImgModel, settings.imgEndpoint, studioMode);
  const showImg2ImgWarning = isImg2ImgMode && (!hasCompatibleModel || !img2imgCheck.supported);

  const handleGenerate = async () => {
    if (!prompt.trim() && studioMode !== 'clothes') {
      alert(t('studios.image.promptDock.enterPromptError'));
      return;
    }

    if (isImg2ImgMode && !referenceImage && !activeImageItem) {
      alert(studioMode === 'clothes' ? t('studios.image.promptDock.uploadModelFirst') : t('studios.image.promptDock.uploadRefFirst'));
      return;
    }

    if (isImg2ImgMode && !hasCompatibleModel) {
      const modeLabel = studioMode === 'clothes'
        ? t('studios.image.promptDock.modeClothesLabel')
        : t('studios.image.promptDock.modeImg2ImgLabel');
      alert(t('studios.image.promptDock.noModelInApiError', { provider: activeImageProvider, mode: modeLabel }));
      setIsSettingsOpen(true);
      return;
    }

    if (isImg2ImgMode && !img2imgCheck.supported) {
      alert(img2imgCheck.reason);
      setIsSettingsOpen(true);
      return;
    }

    const apiKey = getEffectiveApiKey('image');
    if (!apiKey) {
      alert(t('studios.image.promptDock.setApiKeyFirst'));
      return;
    }

    let fullPrompt = prompt.trim();

    // Incorporate active LoRAs from custom Safetensors
    if (activeLoras.length > 0) {
      const loraTags = activeLoras.map(l => {
        const cleanName = (l.name || 'lora').replace(/[^a-zA-Z0-9_-]/g, '_');
        return `<lora:${cleanName}:${(l.strength ?? 0.8).toFixed(2)}>`;
      }).filter(tag => !fullPrompt.includes(tag));

      if (loraTags.length > 0) {
        fullPrompt = `${fullPrompt} ${loraTags.join(' ')}`.trim();
      }
    }

    if (currentStyle && !fullPrompt.toLowerCase().includes(currentStyle.toLowerCase())) {
      fullPrompt = `${fullPrompt}, ${currentStyle}`;
    }

    let reqSize = currentSize || '1024x1024';
    const isDallE2 = (settings.defaultImgModel || '').toLowerCase().includes('dall-e-2');
    const isStrictOpenAiRatio = (settings.defaultImgModel || '').includes('dall-e-3') ||
      (settings.defaultImgModel || '').includes('gpt-image') ||
      (settings.defaultImgModel || '').includes('openai');

    if (isDallE2) {
      reqSize = '1024x1024';
    } else if (isStrictOpenAiRatio) {
      if (currentRatio === '16:9') reqSize = '1792x1024';
      else if (currentRatio === '9:16') reqSize = '1024x1792';
      else reqSize = '1024x1024';
    }

    setIsGeneratingImage(true);
    setImageLoadingMsg(
      batchCount > 1
        ? t('studios.image.promptDock.generatingBatch', { count: batchCount, model: settings.defaultImgModel })
        : t('studios.image.promptDock.generatingSingle', { model: settings.defaultImgModel })
    );

    const endpoint = getEffectiveImageEndpoint();
    const canvas = document.querySelector('canvas.cursor-crosshair');

    const activeRef = referenceImage || (isImg2ImgMode && activeImageItem ? {
      dataUrl: activeImageItem.dataUrl,
      blob: activeImageItem.blob || null,
      name: activeImageItem.name || 'reference.png'
    } : null);

    const executeGeneration = async (finalMaskBlob, finalMaskDataUrl, maskedFlag) => {
      try {
        const promises = [];
        for (let i = 0; i < batchCount; i++) {
          const itemSeed = seed !== -1 ? seed + i : -1;
          promises.push(generateImageRequest({
            prompt: fullPrompt,
            model: settings.defaultImgModel,
            size: reqSize,
            negPrompt,
            seed: itemSeed,
            cfgScale,
            activeLoras,
            referenceImageDataUrl: activeRef?.dataUrl || null,
            referenceImageBlob: activeRef?.blob || null,
            clothesImageDataUrl: studioMode === 'clothes' ? clothesImage?.dataUrl || null : null,
            isMasked: maskedFlag,
            maskBlob: finalMaskBlob,
            maskDataUrl: finalMaskDataUrl,
            strength: img2imgStrength,
            endpoint,
            apiKey,
            corsMode: settings.corsMode,
            censorshipEnabled
          }));
        }

        const results = await Promise.all(promises);
        const generatedItems = [];

        for (let i = 0; i < results.length; i++) {
          const data = results[i];
          const rawItems = data.data || [];
          for (const imgItem of rawItems) {
            let imageUrl = '';
            let blob = null;

            if (imgItem.b64_json) {
              imageUrl = `data:image/png;base64,${imgItem.b64_json}`;
              const byteChars = atob(imgItem.b64_json);
              const byteNums = new Array(byteChars.length);
              for (let k = 0; k < byteChars.length; k++) {
                byteNums[k] = byteChars.charCodeAt(k);
              }
              blob = new Blob([new Uint8Array(byteNums)], { type: 'image/png' });
            } else if (imgItem.url) {
              imageUrl = imgItem.url;
              const res = await fetch(imageUrl).catch(() => null);
              if (res && res.ok) blob = await res.blob();
            }

            if (imageUrl) {
              let modeLabel = '';
              if (maskedFlag || studioMode === 'clothes') modeLabel = ' (Clothes Swap)';
              else if (referenceImage) modeLabel = ' (Img2Img)';

              const newItem = {
                id: Date.now() + i * 10 + Math.floor(Math.random() * 9),
                dataUrl: imageUrl,
                blob,
                prompt,
                fullPrompt,
                model: settings.defaultImgModel + modeLabel,
                ratio: currentRatio || '1:1',
                size: currentRatio || '1:1',
                timestamp: new Date().toLocaleTimeString()
              };
              generatedItems.push(newItem);
              setImageHistory(prev => [newItem, ...prev]);
            }
          }
        }

        if (generatedItems.length === 0) {
          throw new Error(t('studios.image.promptDock.noImageDataError'));
        }

        if (generatedItems.length > 1) {
          setBatchResults(generatedItems);
          setActiveImageItem(generatedItems[0]);
        } else {
          setBatchResults([]);
          setActiveImageItem(generatedItems[0]);
        }

        pluginBus.emit('image:generated', {
          mode: studioMode,
          items: generatedItems.map(({ id, prompt: p, fullPrompt: fp, model, ratio, timestamp }) => ({
            id,
            prompt: p,
            fullPrompt: fp,
            model,
            ratio,
            timestamp
          }))
        });
      } catch (err) {
        alert(t('studios.image.promptDock.generationFailed', { error: err.message }));
      } finally {
        setIsGeneratingImage(false);
      }
    };

    if (studioMode === 'clothes' && !hasDrawnMask) {
      // In Clothes Swap without manual mask: auto-mask clothing/torso area, protecting head/face/hair
      const { maskBlob, maskDataUrl } = await createClothesSwapAutoMask(1024, 1024);
      executeGeneration(maskBlob, maskDataUrl, true);
    } else if (studioMode === 'clothes' && hasDrawnMask) {
      exportMasks(canvas, maskTarget, (maskBlob, maskDataUrl) => {
        executeGeneration(maskBlob, maskDataUrl, true);
      });
    } else {
      executeGeneration(null, null, false);
    }
  };

  const handleGenerateRef = useRef();
  handleGenerateRef.current = handleGenerate;

  useEffect(() => {
    const handleTrigger = () => {
      if (handleGenerateRef.current) {
        handleGenerateRef.current();
      }
    };
    window.addEventListener('vibe:generate-image', handleTrigger);
    return () => window.removeEventListener('vibe:generate-image', handleTrigger);
  }, []);

  const getButtonLabel = () => {
    if (isGeneratingImage) return t('studios.image.promptDock.generatingBtn');
    if (isImg2ImgMode && !hasCompatibleModel) {
      return t('studios.image.promptDock.noModeModelBtn', {
        mode: studioMode === 'clothes' ? 'Clothes Swap' : 'Img2Img'
      });
    }
    if (studioMode === 'clothes') return t('studios.image.promptDock.swapOutfitBtn');
    if (referenceImage) return t('studios.image.promptDock.transformBtn');
    return t('studios.image.promptDock.generateBtn');
  };

  const modeDisplayLabel = studioMode === 'clothes'
    ? t('studios.image.promptDock.modeClothesLabel')
    : t('studios.image.promptDock.modeImg2ImgLabel');

  return (
    <div className="bg-ide-panel border-t border-ide-border p-3 space-y-2 select-none flex-shrink-0">
      {/* Img2Img Incompatibility Warning */}
      {showImg2ImgWarning && (
        <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs animate-fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <div>
              <span className="font-semibold">
                {!hasCompatibleModel
                  ? t('studios.image.promptDock.noModelForModePrefix', { mode: modeDisplayLabel })
                  : t('studios.image.promptDock.incompatibleModelPrefix')}
              </span>{' '}
              <span className="text-gray-300">
                {!hasCompatibleModel
                  ? t('studios.image.promptDock.noModelForModeDesc', { provider: activeImageProvider, mode: modeDisplayLabel })
                  : img2imgCheck.reason}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40 text-[11px] font-medium transition-colors shrink-0 ml-2"
          >
            <Settings className="w-3 h-3" />
            <span>{t('studios.image.promptDock.adjustApiConfigBtn')}</span>
          </button>
        </div>
      )}

      {/* Img2Img & Clothes Reference Preview Card */}
      {(referenceImage || clothesImage || (isImg2ImgMode && activeImageItem)) && (
        <div className="flex items-center justify-between p-2 rounded-xl bg-ide-card border border-ide-border flex-wrap gap-2">
          <div className="flex items-center gap-3">
            {/* Model / Reference Thumbnail */}
            {(referenceImage || (isImg2ImgMode && activeImageItem)) && (
              <div className="flex items-center gap-2">
                <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-ide-border flex-shrink-0">
                  <img src={referenceImage?.dataUrl || activeImageItem?.dataUrl} alt="Ref" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setReferenceImage(null);
                      setActiveImageItem(null);
                    }}
                    className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/70 text-white hover:bg-red-600 transition-colors"
                    title={t('studios.image.promptDock.removeReferenceTooltip')}
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-purple-400">
                    <Repeat className="w-3 h-3" />
                    <span>{studioMode === 'clothes' ? t('studios.image.promptDock.modelActive') : t('studios.image.promptDock.referenceActive')}</span>
                  </div>
                  <p className="text-[10px] text-gray-400 truncate max-w-[130px] font-mono">
                    {referenceImage?.name || activeImageItem?.name || 'reference.png'}
                  </p>
                </div>
              </div>
            )}

            {/* Clothes Thumbnail if in Clothes Swap Mode */}
            {studioMode === 'clothes' && clothesImage && (
              <div className="flex items-center gap-2 border-l border-ide-border/60 pl-3">
                <div className="relative w-11 h-11 rounded-lg overflow-hidden border border-ide-border flex-shrink-0">
                  <img src={clothesImage.dataUrl} alt="Clothes Ref" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => setClothesImage(null)}
                    className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/70 text-white hover:bg-red-600 transition-colors"
                    title={t('studios.image.promptDock.removeClothesTooltip')}
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
                <div>
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-pink-400">
                    <Shirt className="w-3 h-3" />
                    <span>{t('studios.image.promptDock.clothesActive')}</span>
                  </div>
                  <p className="text-[10px] text-gray-400 truncate max-w-[130px] font-mono">
                    {clothesImage.name || 'clothes.png'}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Denoising Strength Slider */}
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-[11px] text-gray-400 flex items-center gap-1">
              <Sliders className="w-3 h-3 text-pink-400" />
              <span className="hidden sm:inline">{t('studios.image.promptDock.strengthLabel')}</span>
            </span>
            <span className="text-[11px] font-mono text-purple-300 font-semibold w-8 text-center">
              {img2imgStrength.toFixed(2)}
            </span>
            <input
              type="range"
              min="0.10"
              max="0.95"
              step="0.05"
              value={img2imgStrength}
              onChange={(e) => setImg2imgStrength(parseFloat(e.target.value))}
              className="w-24 cursor-pointer"
            />
          </div>
        </div>
      )}

      {/* Model & Style Bar (hidden in clothes mode for simple 1-click swap) */}
      <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 py-0.5 text-xs">
        {/* Model Selector Dropdown */}
        <div className="flex items-center gap-1 bg-ide-card/80 border border-purple-500/30 rounded-lg px-1.5 py-0.5 text-[11px] flex-shrink-0">
          {modelsList.length > 0 ? (
            <ModelSelect
              value={settings.defaultImgModel}
              onChange={updateImageModel}
              models={modelsList}
              recommendedModelIds={['4o-image-api', 'flux-kontext', 'gpt-image/1.5-text-to-image', 'flux-1-schnell']}
              badge={activeLoras.length > 0
                ? t('studios.image.promptDock.loraBadge', { base: activeLoras[0]?.baseModel || t('studios.image.promptDock.loraCompatibleDefault') })
                : t('studios.image.promptDock.modelBadge')}
              badgeColor={activeLoras.length > 0 ? 'text-indigo-400 font-semibold' : 'text-purple-400'}
              title={activeLoras.length > 0
                ? t('studios.image.promptDock.loraFilteredTooltip', { base: activeLoras[0]?.baseModel || 'Base', count: modelsList.length })
                : t('studios.image.promptDock.modelsAvailableTooltip', { count: modelsList.length, mode: studioMode, model: settings.defaultImgModel })}
              buttonClassName="bg-transparent hover:bg-purple-500/10 text-white font-mono text-[11px] px-1 py-0.5 rounded max-w-[200px]"
              showPrice={true}
              align="left"
              direction="up"
            />
          ) : (
            <span className="text-amber-400 text-[11px] font-mono px-1">
              {activeLoras.length > 0 ? t('studios.image.promptDock.noMatchingLoraModel') : t('studios.image.promptDock.noModel')}
            </span>
          )}
          <button
            type="button"
            onClick={() => syncProviderModels('kie')}
            className="p-1 rounded text-purple-400 hover:text-purple-200 hover:bg-purple-500/20 transition-colors shrink-0"
            title={t('studios.image.promptDock.refreshModelsTooltip')}
          >
            <RefreshCw className={`w-3 h-3 ${isLoadingModels ? 'animate-spin text-purple-300' : ''}`} />
          </button>
        </div>

        {studioMode !== 'clothes' && (
          <>
            <div className="h-4 w-px bg-ide-border/60 flex-shrink-0" />

            <div className="flex items-center gap-2 overflow-x-auto py-0.5 flex-1 min-w-0">
              <span className="text-gray-400 font-medium text-[11px] flex-shrink-0">{t('studios.image.promptDock.styleLabel')}</span>
              {/* LoRA Manager Trigger Button */}
              <button
                type="button"
                onClick={() => setIsLoraModalOpen(true)}
                className={`px-2 py-0.5 rounded-md text-[11px] flex items-center gap-1 transition-colors flex-shrink-0 font-medium ${
                  activeLoras.length > 0
                    ? 'bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/30'
                    : 'bg-ide-card border border-ide-border text-gray-400 hover:text-white hover:bg-ide-subpanel'
                }`}
                title={t('studios.image.promptDock.manageLorasTooltip')}
              >
                <span>💾</span>
                <span>
                  {activeLoras.length > 0
                    ? t('studios.image.promptDock.lorasActiveCount', { count: activeLoras.length })
                    : t('studios.image.promptDock.includeLoraBtn')}
                </span>
              </button>
              <div className="flex items-center gap-1">
                {allStyleChips.map((chip, chipIdx) => {
                  const isActive = currentStyle === chip.style;
                  return (
                    <button
                      key={`${chip.label}-${chipIdx}`}
                      type="button"
                      onClick={() => setCurrentStyle(chip.style)}
                      title={chip.packName ? t('studios.image.promptDock.pluginPresetTooltip', { pack: chip.packName }) : chip.label}
                      className={`px-2.5 py-1 rounded-md text-[11px] whitespace-nowrap transition-colors ${
                        isActive
                          ? 'bg-ide-accent text-white font-semibold shadow-sm'
                          : chip.packName
                          ? 'bg-purple-950/40 border border-purple-700/60 text-purple-200 hover:text-white hover:bg-purple-900/50'
                          : 'bg-ide-card border border-ide-border text-gray-400 hover:text-white hover:bg-ide-subpanel'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Prompt Textarea & Action Dock (In Clothes Swap, prompt is fully automated) */}
      {studioMode === 'clothes' ? (
        <div className="flex items-center justify-between p-3 rounded-xl bg-ide-card border border-ide-border gap-3">
          <div className="flex items-center gap-2 text-xs text-gray-300">
            <Shirt className="w-4 h-4 text-pink-400 shrink-0" />
            <span>
              {clothesImage
                ? t('studios.image.promptDock.clothesReadyHint', { name: clothesImage.name || 'Clothes' })
                : t('studios.image.promptDock.clothesUploadHint')}
            </span>
          </div>

          <button
            type="button"
            onClick={handleGenerate}
            disabled={isGeneratingImage || !hasCompatibleModel || (!referenceImage && !activeImageItem)}
            className={`px-6 py-2.5 rounded-xl font-semibold text-xs shadow-lg flex items-center justify-center gap-2 transition-all shrink-0 ${
              isGeneratingImage || !hasCompatibleModel || (!referenceImage && !activeImageItem)
                ? 'opacity-50 cursor-not-allowed bg-ide-panel text-gray-500 border border-ide-border'
                : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-purple-900/40'
            }`}
          >
            {isGeneratingImage ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Wand2 className="w-4 h-4" />
            )}
            <span>{isGeneratingImage ? t('studios.image.promptDock.swappingClothesBtn') : t('studios.image.promptDock.swapClothesBtn')}</span>
          </button>
        </div>
      ) : (
        <div className="flex gap-2 items-stretch">
          <div className="flex-1 rounded-xl bg-ide-card border border-ide-border focus-within:border-ide-accent transition-colors p-2 flex flex-col justify-between">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleGenerate();
                }
              }}
              placeholder={t('studios.image.promptDock.promptPlaceholder')}
              rows={2}
              className="w-full bg-transparent text-xs text-white placeholder-gray-500 resize-none focus:outline-none"
            />

            <div className="flex items-center justify-between pt-1 border-t border-ide-border/50 text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleEnhance}
                  disabled={isEnhancing || !prompt.trim()}
                  className="px-2 py-0.5 rounded text-[11px] text-purple-400 hover:text-white hover:bg-ide-subpanel flex items-center gap-1 transition-colors disabled:opacity-40"
                >
                  {isEnhancing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                  <span>{t('studios.image.promptDock.enhancePromptBtn')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowNegPrompt(!showNegPrompt)}
                  className="px-2 py-0.5 rounded text-[11px] text-gray-400 hover:text-white hover:bg-ide-subpanel flex items-center gap-1 transition-colors"
                >
                  <Ban className="w-3 h-3" />
                  <span>{t('studios.image.promptDock.negativePromptBtn')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => updateCensorshipEnabled(!censorshipEnabled)}
                  className={`px-2 py-0.5 rounded text-[11px] flex items-center gap-1 transition-all ${
                    censorshipEnabled
                      ? 'text-amber-300 bg-amber-950/40 border border-amber-800/60 hover:bg-amber-900/50'
                      : 'text-emerald-300 bg-emerald-950/40 border border-emerald-800/60 hover:bg-emerald-900/50'
                  }`}
                  title={
                    censorshipEnabled
                      ? t('studios.image.promptDock.censorshipOnTooltip')
                      : t('studios.image.promptDock.censorshipOffTooltip')
                  }
                >
                  {censorshipEnabled ? <Shield className="w-3 h-3 text-amber-400" /> : <ShieldOff className="w-3 h-3 text-emerald-400" />}
                  <span>{t('studios.image.promptDock.censorshipLabel')} {censorshipEnabled ? t('studios.image.promptDock.censorshipOn') : t('studios.image.promptDock.censorshipOff')}</span>
                </button>

                <div className="h-3 w-px bg-ide-border mx-0.5 hidden sm:block" />

                {/* Style Adherence (CFG Scale) */}
                <div
                  className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-ide-subpanel/60 border border-ide-border/60"
                  title={t('studios.image.promptDock.styleAdherenceTooltip')}
                >
                  <Sliders className="w-3 h-3 text-cyan-400 flex-shrink-0" />
                  <span className="text-[11px] text-gray-400 font-medium whitespace-nowrap">{t('studios.image.promptDock.styleAdherenceLabel')}</span>
                  <span className="text-[11px] font-mono text-cyan-300 font-semibold min-w-[24px] text-center">
                    {cfgScale.toFixed(1)}
                  </span>
                  <input
                    type="range"
                    min="1.0"
                    max="20.0"
                    step="0.5"
                    value={cfgScale}
                    onChange={(e) => setCfgScale(parseFloat(e.target.value))}
                    className="w-16 h-1 cursor-pointer accent-cyan-400"
                  />
                </div>
              </div>

              <span className="text-[10px] text-gray-500 font-mono hidden sm:inline">
                Ctrl + Enter
              </span>
            </div>

            {showNegPrompt && (
              <div className="mt-2 pt-2 border-t border-ide-border">
                <input
                  type="text"
                  value={negPrompt}
                  onChange={(e) => setNegPrompt(e.target.value)}
                  placeholder={t('studios.image.promptDock.negPromptPlaceholder')}
                  className="w-full bg-ide-subpanel border border-ide-border rounded px-2 py-1 text-xs text-white placeholder-gray-500 focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Action Buttons: Generate & Workflow Pipeline */}
          <div className="flex flex-col gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleGenerate}
              disabled={isGeneratingImage || (isImg2ImgMode && !hasCompatibleModel)}
              className={`px-5 py-2.5 rounded-xl font-semibold text-xs shadow-lg flex flex-col items-center justify-center gap-1 min-w-[130px] transition-all ${
                isGeneratingImage || (isImg2ImgMode && !hasCompatibleModel)
                  ? 'opacity-50 cursor-not-allowed bg-ide-panel text-gray-500 border border-ide-border'
                  : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-purple-900/40 cursor-pointer'
              }`}
            >
              {isGeneratingImage ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Wand2 className="w-5 h-5" />
              )}
              <span className="text-center leading-tight">
                {getButtonLabel()}
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenInWorkflow}
              className="px-2 py-1 rounded-lg bg-[#141522] hover:bg-[#1d1f30] text-purple-300 hover:text-white border border-purple-500/30 text-[10.5px] font-medium flex items-center justify-center gap-1.5 transition-all shadow-sm cursor-pointer"
              title={t('studios.image.promptDock.workflowTooltip')}
            >
              <Zap className="w-3 h-3 text-amber-400" />
              <span>{t('studios.image.promptDock.workflowBtn')}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
