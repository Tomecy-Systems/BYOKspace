import React, { useRef, useState, useEffect, useMemo } from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import { processSafetensorsFile } from '../../utils/safetensorUtils';
import {
  X,
  HardDrive,
  Plus,
  Trash2,
  Sparkles,
  Sliders,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Upload,
  Info,
  Check,
  Tag,
  Zap,
  SlidersHorizontal
} from 'lucide-react';

const PRESET_LORAS = [
  {
    name: 'Add Detail',
    baseModel: 'SDXL 1.0',
    type: 'LORA',
    strength: 0.8,
    triggerWords: ['more detail', 'intricate details', 'highly detailed', 'sharp focus'],
    descriptionKey: 'studios.loraModal.presets.addDetailDesc'
  },
  {
    name: 'Cinematic Lighting',
    baseModel: 'SDXL 1.0',
    type: 'LORA',
    strength: 0.75,
    triggerWords: ['cinematic lighting', 'dramatic atmosphere', 'volumetric rim light', '35mm photograph'],
    descriptionKey: 'studios.loraModal.presets.cinematicDesc'
  },
  {
    name: 'Anime Aesthetic',
    baseModel: 'SDXL 1.0',
    type: 'LORA',
    strength: 0.85,
    triggerWords: ['anime visual novel', 'makoto shinkai aesthetic', 'crisp lineart', 'vibrant color palette'],
    descriptionKey: 'studios.loraModal.presets.animeDesc'
  },
  {
    name: 'Photoreal Skin',
    baseModel: 'SDXL 1.0',
    type: 'LORA',
    strength: 0.7,
    triggerWords: ['raw photograph', 'natural skin pores', 'soft daylight', 'unfiltered portrait'],
    descriptionKey: 'studios.loraModal.presets.photorealDesc'
  }
];

export default function LoraModal() {
  const { t } = useTranslation();
  const {
    isLoraModalOpen,
    setIsLoraModalOpen,
    customSafetensors,
    addCustomSafetensor,
    removeCustomSafetensor,
    toggleCustomSafetensor,
    updateCustomSafetensorStrength,
    insertTriggerWords
  } = useApp();

  const fileInputRef = useRef(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [showManualForm, setShowManualForm] = useState(false);
  const [copiedTriggerId, setCopiedTriggerId] = useState(null);

  // Manual Form State
  const [manualName, setManualName] = useState('');
  const [manualBaseModel, setManualBaseModel] = useState('SDXL 1.0');
  const [manualStrength, setManualStrength] = useState(0.8);
  const [manualTriggers, setManualTriggers] = useState('');

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isLoraModalOpen) {
        setIsLoraModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLoraModalOpen, setIsLoraModalOpen]);

  if (!isLoraModalOpen) return null;

  const loras = (customSafetensors || []).filter(item => item.type === 'LORA');
  const activeLoras = loras.filter(item => item.enabled);

  const handleFiles = async (files) => {
    if (!files || files.length === 0) return;
    setErrorMsg('');
    setIsProcessing(true);

    try {
      for (const file of Array.from(files)) {
        if (!file.name.endsWith('.safetensors') && !file.name.endsWith('.pt') && !file.name.endsWith('.ckpt') && !file.name.endsWith('.bin')) {
          continue;
        }

        const item = await processSafetensorsFile(file, (p) => {
          setProgressMsg(`${file.name}: ${p.message}`);
        });

        if (item) {
          // Default LoRAs to enabled when imported
          addCustomSafetensor({ ...item, type: 'LORA', enabled: true, strength: item.strength ?? 0.8 });
        }
      }
    } catch (err) {
      console.error('Safetensor processing error:', err);
      setErrorMsg(t('studios.loraModal.readError', { error: err.message || t('studios.loraModal.invalidFormat') }));
    } finally {
      setIsProcessing(false);
      setProgressMsg('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleAddManualLora = (e) => {
    e.preventDefault();
    const trimmed = manualName.trim();
    if (!trimmed) {
      setErrorMsg(t('studios.loraModal.nameRequired'));
      return;
    }

    const triggers = manualTriggers
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    const newLora = {
      id: `manual-lora-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: trimmed,
      fileName: `${trimmed}.safetensors`,
      fileSizeFormatted: 'Custom',
      type: 'LORA',
      baseModel: manualBaseModel,
      strength: parseFloat(manualStrength) || 0.8,
      enabled: true,
      triggerWords: triggers,
      addedAt: Date.now()
    };

    addCustomSafetensor(newLora);
    setManualName('');
    setManualTriggers('');
    setManualStrength(0.8);
    setShowManualForm(false);
    setErrorMsg('');
  };

  const handleAddPreset = (preset) => {
    const exists = loras.some(l => l.name.toLowerCase() === preset.name.toLowerCase());
    if (exists) {
      // If already added, enable it
      const match = loras.find(l => l.name.toLowerCase() === preset.name.toLowerCase());
      if (match && !match.enabled) {
        toggleCustomSafetensor(match.id);
      }
      return;
    }

    const newLora = {
      id: `preset-lora-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      name: preset.name,
      fileName: `${preset.name.toLowerCase().replace(/\s+/g, '_')}.safetensors`,
      fileSizeFormatted: 'Preset',
      type: 'LORA',
      baseModel: preset.baseModel,
      strength: preset.strength,
      enabled: true,
      triggerWords: preset.triggerWords,
      addedAt: Date.now()
    };

    addCustomSafetensor(newLora);
  };

  const handleInsertTriggersToPrompt = (lora) => {
    if (lora.triggerWords && lora.triggerWords.length > 0) {
      insertTriggerWords(lora.triggerWords);
      setCopiedTriggerId(lora.id);
      setTimeout(() => setCopiedTriggerId(null), 2000);
    }
  };

  const handleToggleAll = (enable) => {
    loras.forEach(l => {
      if (l.enabled !== enable) {
        toggleCustomSafetensor(l.id);
      }
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150 select-none"
      onClick={() => setIsLoraModalOpen(false)}
    >
      <div
        className="bg-[#111218] border border-ide-border rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept=".safetensors,.pt,.ckpt,.bin"
          multiple
          onChange={(e) => handleFiles(e.target.files)}
          className="hidden"
        />

        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-ide-border flex items-center justify-between bg-ide-panel/80">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
              <SlidersHorizontal className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white tracking-wide">
                  {t('studios.loraModal.title')}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                  {t('studios.loraModal.activeCountBadge', { count: activeLoras.length })}
                </span>
              </div>
              <p className="text-[11px] text-gray-400">
                {t('studios.loraModal.subtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsLoraModalOpen(false)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-ide-subpanel transition-colors"
            title={t('studios.loraModal.closeTooltip')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-900/30 border border-red-500/40 text-red-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Action Row: Safetensor Import & Manual Add */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={isProcessing}
                className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-indigo-950/50 transition-all disabled:opacity-50"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t('studios.loraModal.readingSafetensors')}</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>{t('studios.loraModal.importSafetensorBtn')}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowManualForm(!showManualForm)}
                className="px-3 py-2 rounded-xl bg-ide-subpanel hover:bg-ide-card border border-ide-border text-gray-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-purple-400" />
                <span>{showManualForm ? t('studios.loraModal.cancelBtn') : t('studios.loraModal.manualLoraBtn')}</span>
              </button>
            </div>

            {loras.length > 0 && (
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => handleToggleAll(true)}
                  className="px-2.5 py-1 rounded-lg text-[11px] text-gray-300 hover:text-white bg-ide-card hover:bg-ide-subpanel border border-ide-border transition-colors"
                >
                  {t('studios.loraModal.enableAllBtn')}
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleAll(false)}
                  className="px-2.5 py-1 rounded-lg text-[11px] text-gray-400 hover:text-red-300 bg-ide-card hover:bg-red-950/20 border border-ide-border transition-colors"
                >
                  {t('studios.loraModal.disableAllBtn')}
                </button>
              </div>
            )}
          </div>

          {/* Drag & Drop Zone */}
          <div
            onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
            onDragLeave={() => setIsDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragOver(false);
              if (e.dataTransfer.files) handleFiles(e.dataTransfer.files);
            }}
            className={`p-3.5 rounded-xl border border-dashed transition-all flex items-center justify-center gap-2 text-xs ${
              isDragOver
                ? 'bg-indigo-950/30 border-indigo-500 text-indigo-300 scale-[1.01]'
                : 'border-ide-border/60 bg-ide-card/30 text-gray-400 hover:border-indigo-500/40 hover:bg-ide-card/50'
            }`}
          >
            <HardDrive className="w-4 h-4 text-indigo-400" />
            <span>
              {t('studios.loraModal.dropzonePre')}<strong className="text-gray-300">.safetensors</strong>{t('studios.loraModal.dropzonePost')}
            </span>
          </div>

          {/* Expandable Manual LoRA Form */}
          {showManualForm && (
            <form onSubmit={handleAddManualLora} className="p-4 rounded-xl bg-ide-card/80 border border-indigo-500/30 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                  <span>{t('studios.loraModal.manualFormTitle')}</span>
                </h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] text-gray-400 font-medium">{t('studios.loraModal.loraNameLabel')}</label>
                  <input
                    type="text"
                    value={manualName}
                    onChange={(e) => setManualName(e.target.value)}
                    placeholder={t('studios.loraModal.loraNamePlaceholder')}
                    className="w-full bg-[#14151d] border border-ide-border text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] text-gray-400 font-medium">{t('studios.loraModal.baseModelLabel')}</label>
                  <select
                    value={manualBaseModel}
                    onChange={(e) => setManualBaseModel(e.target.value)}
                    className="w-full bg-[#14151d] border border-ide-border text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="SDXL 1.0">SDXL 1.0</option>
                    <option value="Flux.1">Flux.1</option>
                    <option value="SD 1.5">SD 1.5</option>
                    <option value="Pony">Pony</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-gray-400 font-medium">{t('studios.loraModal.defaultStrengthLabel')}</span>
                    <span className="text-indigo-400 font-mono font-semibold">{manualStrength}</span>
                  </div>
                  <input
                    type="range"
                    min="0.1"
                    max="2.0"
                    step="0.05"
                    value={manualStrength}
                    onChange={(e) => setManualStrength(parseFloat(e.target.value))}
                    className="w-full h-2 accent-indigo-500 cursor-pointer mt-1"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-gray-400 font-medium">
                  {t('studios.loraModal.triggerWordsLabel')}
                </label>
                <input
                  type="text"
                  value={manualTriggers}
                  onChange={(e) => setManualTriggers(e.target.value)}
                  placeholder={t('studios.loraModal.triggerWordsPlaceholder')}
                  className="w-full bg-[#14151d] border border-ide-border text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowManualForm(false)}
                  className="px-3 py-1.5 rounded-lg text-xs text-gray-400 hover:text-white bg-ide-subpanel transition-colors"
                >
                  {t('studios.loraModal.cancelBtn')}
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition-colors flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('studios.loraModal.addLoraBtn')}</span>
                </button>
              </div>
            </form>
          )}

          {/* Presets Bar */}
          <div className="p-3.5 rounded-xl bg-ide-card/50 border border-ide-border/60">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-gray-300 flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span>{t('studios.loraModal.presetsHeading')}</span>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
              {PRESET_LORAS.map(preset => {
                const isAlreadyAdded = loras.some(l => l.name.toLowerCase() === preset.name.toLowerCase());
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => handleAddPreset(preset)}
                    className={`p-2.5 rounded-xl border text-left transition-all flex flex-col justify-between gap-1.5 ${
                      isAlreadyAdded
                        ? 'bg-indigo-950/20 border-indigo-500/40 text-white'
                        : 'bg-ide-subpanel/60 border-ide-border hover:border-purple-500/40 text-gray-300 hover:text-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold truncate">{preset.name}</span>
                        {isAlreadyAdded && (
                          <Check className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-[10px] text-gray-400 mt-0.5 line-clamp-2 leading-tight">
                        {t(preset.descriptionKey)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[10px] font-mono text-gray-400 pt-1 border-t border-ide-border/40">
                      <span>{preset.baseModel}</span>
                      <span className="text-indigo-400">×{preset.strength}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Current LoRAs Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-white tracking-wide uppercase flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                <span>{t('studios.loraModal.includedLorasHeading', { count: loras.length })}</span>
              </h3>
              {activeLoras.length > 0 && (
                <span className="text-[11px] text-indigo-400 font-mono">
                  {t('studios.loraModal.appliedInPrompt', { count: activeLoras.length })}
                </span>
              )}
            </div>

            {loras.length === 0 ? (
              <div className="p-8 rounded-xl border border-dashed border-ide-border text-center flex flex-col items-center justify-center text-gray-400">
                <SlidersHorizontal className="w-10 h-10 text-gray-600 mb-2" />
                <p className="text-xs font-medium text-gray-300 mb-1">{t('studios.loraModal.emptyTitle')}</p>
                <p className="text-[11px] text-gray-500 max-w-sm mb-3">
                  {t('studios.loraModal.emptyDesc')}
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-1.5 rounded-lg bg-indigo-600/30 hover:bg-indigo-600/40 border border-indigo-500/40 text-indigo-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('studios.loraModal.addSafetensorNowBtn')}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {loras.map((item) => {
                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                        item.enabled
                          ? 'bg-ide-card border-indigo-500/50 shadow-lg shadow-indigo-950/30 ring-1 ring-indigo-500/20'
                          : 'bg-ide-card/40 border-ide-border opacity-70 hover:opacity-95'
                      }`}
                    >
                      {/* Top Row: Checkbox Toggle + Title + Trash */}
                      <div className="flex items-start justify-between gap-2">
                        <label className="flex items-start gap-2.5 cursor-pointer flex-1 min-w-0">
                          <input
                            type="checkbox"
                            checked={item.enabled}
                            onChange={() => toggleCustomSafetensor(item.id)}
                            className="mt-0.5 rounded bg-ide-subpanel border-ide-border text-indigo-600 focus:ring-0 cursor-pointer w-4 h-4 flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-bold text-white truncate" title={item.name}>
                                {item.name}
                              </span>
                              <span className={`text-[9px] px-1.5 py-0.2 rounded font-semibold ${
                                item.enabled
                                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                  : 'bg-gray-800 text-gray-400'
                              }`}>
                                {item.enabled ? t('studios.loraModal.statusActive') : t('studios.loraModal.statusInactive')}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 mt-0.5 text-[10px] text-gray-400 font-mono">
                              <span className="px-1 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                                {item.baseModel || 'SDXL'}
                              </span>
                              <span>•</span>
                              <span>{item.fileSizeFormatted || 'LoRA'}</span>
                              {item.matchedCivitai && (
                                <>
                                  <span>•</span>
                                  <span className="text-emerald-400 flex items-center gap-0.5">
                                    <CheckCircle2 className="w-2.5 h-2.5" />
                                    <span>Civitai</span>
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </label>

                        {/* Remove / Delete Button */}
                        <button
                          type="button"
                          onClick={() => removeCustomSafetensor(item.id)}
                          className="p-1 rounded text-gray-500 hover:text-red-400 hover:bg-red-950/20 transition-colors"
                          title={t('studios.loraModal.removeLoraTooltip')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {/* Middle: Strength Slider */}
                      <div className="space-y-1 bg-ide-subpanel/50 p-2 rounded-lg border border-ide-border/40">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-gray-400 flex items-center gap-1">
                            <Sliders className="w-3 h-3 text-indigo-400" />
                            <span>{t('studios.loraModal.strengthWeightLabel')}</span>
                          </span>
                          <span className="text-indigo-300 font-mono font-bold">
                            {(item.strength ?? 0.8).toFixed(2)}
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0.1"
                          max="2.0"
                          step="0.05"
                          value={item.strength ?? 0.8}
                          onChange={(e) => updateCustomSafetensorStrength(item.id, parseFloat(e.target.value))}
                          className="w-full h-1.5 cursor-pointer accent-indigo-500 bg-ide-border rounded-lg"
                        />
                      </div>

                      {/* Bottom: Trigger Words & Quick Actions */}
                      {item.triggerWords && item.triggerWords.length > 0 && (
                        <div className="pt-1 flex flex-col gap-1.5">
                          <div className="flex flex-wrap gap-1 max-h-14 overflow-y-auto">
                            {item.triggerWords.slice(0, 6).map((tag, idx) => (
                              <span
                                key={idx}
                                className="px-1.5 py-0.5 rounded bg-purple-950/40 border border-purple-500/20 text-purple-300 text-[10px]"
                              >
                                {tag}
                              </span>
                            ))}
                            {item.triggerWords.length > 6 && (
                              <span className="text-[10px] text-gray-500 self-center">
                                {t('studios.loraModal.moreTriggers', { count: item.triggerWords.length - 6 })}
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => handleInsertTriggersToPrompt(item)}
                            className="w-full py-1 px-2 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/30 text-purple-200 text-[11px] font-medium flex items-center justify-center gap-1.5 transition-colors"
                            title={t('studios.loraModal.insertTriggersTooltip')}
                          >
                            {copiedTriggerId === item.id ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-400" />
                                <span className="text-emerald-300">{t('studios.loraModal.insertedToPrompt')}</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3 h-3 text-purple-400" />
                                <span>{t('studios.loraModal.insertTriggersBtn')}</span>
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-ide-border bg-ide-panel/80 flex items-center justify-between">
          <div className="text-[11px] text-gray-400">
            {activeLoras.length > 0 ? (
              <span className="text-indigo-300 font-medium">
                {t('studios.loraModal.footerApplied', { count: activeLoras.length })}
              </span>
            ) : (
              <span>{t('studios.loraModal.footerNone')}</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setIsLoraModalOpen(false)}
            className="px-4 py-1.5 rounded-xl bg-ide-accent hover:bg-ide-accentHover text-white text-xs font-semibold transition-colors"
          >
            {t('studios.loraModal.doneBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
