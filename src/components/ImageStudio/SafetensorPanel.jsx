import React, { useRef, useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import { processSafetensorsFile } from '../../utils/safetensorUtils';
import {
  HardDrive,
  Plus,
  Loader2,
  Trash2,
  Sparkles,
  CheckCircle2,
  Sliders,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Tag,
  Info
} from 'lucide-react';

export default function SafetensorPanel({ onInsertTriggers, className = '' }) {
  const { t } = useTranslation();
  const {
    customSafetensors,
    addCustomSafetensor,
    removeCustomSafetensor,
    toggleCustomSafetensor,
    updateCustomSafetensorStrength,
    settings,
    setSettings
  } = useApp();

  const fileInputRef = useRef(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressMsg, setProgressMsg] = useState('');
  const [isExpanded, setIsExpanded] = useState(true);
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleFiles = async (files) => {
    if (!files || files.length === 0) return;
    setErrorMsg('');
    setIsProcessing(true);

    try {
      for (const file of Array.from(files)) {
        if (!file.name.endsWith('.safetensors') && !file.name.endsWith('.pt') && !file.name.endsWith('.ckpt')) {
          continue;
        }

        const item = await processSafetensorsFile(file, (p) => {
          setProgressMsg(`${file.name}: ${p.message}`);
        });

        if (item) {
          addCustomSafetensor(item);
        }
      }
    } catch (err) {
      console.error('Safetensor processing error:', err);
      setErrorMsg(t('studios.image.safetensor.readError', { error: err.message || t('studios.image.safetensor.invalidFormat') }));
    } finally {
      setIsProcessing(false);
      setProgressMsg('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleFileChange = (e) => {
    handleFiles(e.target.files);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const activeCount = (customSafetensors || []).filter(s => s.enabled).length;

  return (
    <div className={`bg-ide-subpanel/80 rounded-xl border border-ide-border text-xs select-none transition-all ${className}`}>
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".safetensors,.pt,.ckpt,.bin"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Header Bar */}
      <div className="px-3 py-1.5 flex items-center justify-between gap-2">
        <div
          onClick={() => setIsExpanded(!isExpanded)}
          className="flex items-center gap-2 cursor-pointer hover:text-white text-gray-300 font-medium"
        >
          <HardDrive className="w-3.5 h-3.5 text-indigo-400" />
          <span>{t('studios.image.safetensor.title')}</span>
          {activeCount > 0 && (
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-semibold">
              {t('studios.image.safetensor.activeCount', { count: activeCount })}
            </span>
          )}
          {isExpanded ? (
            <ChevronUp className="w-3.5 h-3.5 text-gray-500" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-gray-500" />
          )}
        </div>

        <div className="flex items-center gap-2">
          {isProcessing ? (
            <div className="flex items-center gap-1.5 text-indigo-400 text-[11px] animate-pulse">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span className="truncate max-w-[200px]">{progressMsg || t('studios.image.safetensor.analyzing')}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1 rounded-md bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-200 text-[11px] font-medium flex items-center gap-1 transition-colors"
              title={t('studios.image.safetensor.loadFromDriveTooltip')}
            >
              <Plus className="w-3 h-3" />
              <span>{t('studios.image.safetensor.loadFromDriveBtn')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Expandable Body */}
      {isExpanded && (
        <div
          onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={handleDrop}
          className={`px-3 pb-2.5 pt-1 transition-colors ${
            isDragOver ? 'bg-indigo-950/30 border-dashed border border-indigo-500/50 rounded-lg mx-2 mb-2' : ''
          }`}
        >
          {errorMsg && (
            <div className="mb-2 p-2 rounded-lg bg-red-900/30 border border-red-500/40 text-red-300 text-[11px]">
              {errorMsg}
            </div>
          )}

          {(!customSafetensors || customSafetensors.length === 0) ? (
            <div className="p-3 rounded-lg border border-ide-border/60 bg-ide-card/40 flex items-center justify-between gap-3 text-gray-400">
              <div className="flex items-start gap-2.5">
                <Info className="w-4 h-4 text-indigo-400 flex-shrink-0 mt-0.5" />
                <p className="text-[11px] leading-relaxed">
                  {t('studios.image.safetensor.emptyIntroPre')}<strong className="text-gray-300">.safetensors</strong>{t('studios.image.safetensor.emptyIntroMid')}<em>{t('studios.image.safetensor.emptyIntroHighlight')}</em>{t('studios.image.safetensor.emptyIntroPost')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3 py-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-panel border border-ide-border text-white text-[11px] font-medium whitespace-nowrap flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-indigo-400" />
                <span>{t('studios.image.safetensor.chooseFileBtn')}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
              {customSafetensors.map((item) => {
                const isLora = item.type === 'LORA';
                const isCurrentModel = settings.defaultImgModel === item.air || settings.defaultImgModel === item.name;

                return (
                  <div
                    key={item.id}
                    className={`p-2 rounded-xl border transition-all flex flex-col justify-between gap-1.5 ${
                      item.enabled
                        ? 'bg-ide-card border-indigo-500/50 shadow-sm shadow-indigo-950/50'
                        : 'bg-ide-card/50 border-ide-border opacity-70 hover:opacity-100'
                    }`}
                  >
                    {/* Top Row: Thumbnail + Info + Remove */}
                    <div className="flex items-start gap-2">
                      {item.thumbnail ? (
                        <img
                          src={item.thumbnail}
                          alt={item.name}
                          className="w-10 h-10 rounded-lg object-cover border border-ide-border flex-shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-indigo-950/60 border border-indigo-500/30 flex items-center justify-center flex-shrink-0 text-indigo-400">
                          <HardDrive className="w-5 h-5" />
                        </div>
                      )}

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <div className="text-[11px] font-semibold text-white truncate" title={item.name}>
                            {item.name}
                          </div>
                          <button
                            type="button"
                            onClick={() => removeCustomSafetensor(item.id)}
                            className="text-gray-500 hover:text-red-400 transition-colors p-0.5"
                            title={t('studios.image.safetensor.removeTooltip')}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>

                        <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                          <span className={`text-[9px] px-1 py-0.2 rounded font-semibold ${
                            isLora
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          }`}>
                            {item.type}
                          </span>
                          <span className="text-[9px] px-1 py-0.2 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/20">
                            {item.baseModel}
                          </span>
                          {item.matchedCivitai && (
                            <span className="text-[9px] text-emerald-400 flex items-center gap-0.5" title={t('studios.image.safetensor.civitaiMatchTooltip')}>
                              <CheckCircle2 className="w-2.5 h-2.5" />
                              <span>Civitai</span>
                            </span>
                          )}
                          <span className="text-[9px] text-gray-500 ml-auto font-mono">
                            {item.fileSizeFormatted}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Middle: Controls depending on LoRA vs Checkpoint */}
                    {isLora ? (
                      <div className="pt-1 border-t border-ide-border/50 flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-2">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={item.enabled}
                              onChange={() => toggleCustomSafetensor(item.id)}
                              className="rounded bg-ide-subpanel border-ide-border text-indigo-600 focus:ring-0 cursor-pointer w-3.5 h-3.5"
                            />
                            <span className={`text-[10px] ${item.enabled ? 'text-indigo-300 font-semibold' : 'text-gray-400'}`}>
                              {item.enabled ? t('studios.image.safetensor.active') : t('studios.image.safetensor.inactive')}
                            </span>
                          </label>

                          <div className="flex items-center gap-1 text-[10px] text-gray-300 font-mono">
                            <span className="text-gray-500">{t('studios.image.safetensor.strengthLabel')}</span>
                            <span className="text-indigo-300 font-semibold min-w-[20px] text-right">
                              {(item.strength ?? 0.8).toFixed(1)}
                            </span>
                          </div>
                        </div>

                        {item.enabled && (
                          <input
                            type="range"
                            min="0.1"
                            max="2.0"
                            step="0.05"
                            value={item.strength ?? 0.8}
                            onChange={(e) => updateCustomSafetensorStrength(item.id, parseFloat(e.target.value))}
                            className="w-full h-1 cursor-pointer accent-indigo-500"
                          />
                        )}
                      </div>
                    ) : (
                      <div className="pt-1 border-t border-ide-border/50 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const newModel = item.air || item.name;
                            setSettings(prev => ({ ...prev, defaultImgModel: newModel }));
                            try { localStorage.setItem('vibe_default_img_model', newModel); } catch {}
                          }}
                          className={`w-full py-1 rounded text-[10px] font-semibold transition-colors flex items-center justify-center gap-1 ${
                            isCurrentModel
                              ? 'bg-emerald-600/30 text-emerald-300 border border-emerald-500/40'
                              : 'bg-ide-subpanel hover:bg-indigo-600/20 text-gray-300 hover:text-white border border-ide-border'
                          }`}
                        >
                          {isCurrentModel ? (
                            <>
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              <span>{t('studios.image.safetensor.activeModelBtn')}</span>
                            </>
                          ) : (
                            <span>{t('studios.image.safetensor.activateModelBtn')}</span>
                          )}
                        </button>
                      </div>
                    )}

                    {/* Bottom: Trigger Words button if available */}
                    {item.triggerWords && item.triggerWords.length > 0 && (
                      <div className="pt-0.5 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (onInsertTriggers) {
                              onInsertTriggers(item.triggerWords);
                            }
                          }}
                          className="w-full py-0.5 px-1.5 rounded bg-purple-950/40 hover:bg-purple-900/50 border border-purple-500/30 text-purple-300 text-[9px] flex items-center justify-center gap-1 transition-colors"
                          title={t('studios.image.safetensor.insertTriggersTooltip', { words: item.triggerWords.slice(0, 5).join(', ') })}
                        >
                          <Sparkles className="w-2.5 h-2.5 text-purple-400" />
                          <span>{t('studios.image.safetensor.insertTriggersBtn', { count: item.triggerWords.length })}</span>
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
