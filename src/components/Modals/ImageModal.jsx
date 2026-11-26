import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import { dataURLtoBlob } from '../../utils/maskUtils';
import {
  X,
  Download,
  Repeat,
  Copy,
  Check,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Save,
  Cpu,
  Layers,
  Calendar,
  Crop,
  CheckCircle2,
  Trash2
} from 'lucide-react';

export default function ImageModal() {
  const { t } = useTranslation();
  const {
    previewImageModal,
    setPreviewImageModal,
    imageHistory,
    setImageHistory,
    setReferenceImage,
    setActiveImageItem,
    rootHandle
  } = useApp();

  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [refSetSuccess, setRefSetSuccess] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Find index in image history to allow prev/next navigation
  const currentIndex = previewImageModal ? imageHistory.findIndex((item) => item.id === previewImageModal.id) : -1;
  const hasHistory = imageHistory.length > 1;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex !== -1 && currentIndex < imageHistory.length - 1;

  const handlePrev = useCallback(() => {
    if (hasPrev) {
      setPreviewImageModal(imageHistory[currentIndex - 1]);
      setCopiedPrompt(false);
      setCopiedUrl(false);
      setRefSetSuccess(false);
      setSaveSuccess(false);
    }
  }, [hasPrev, imageHistory, currentIndex, setPreviewImageModal]);

  const handleNext = useCallback(() => {
    if (hasNext) {
      setPreviewImageModal(imageHistory[currentIndex + 1]);
      setCopiedPrompt(false);
      setCopiedUrl(false);
      setRefSetSuccess(false);
      setSaveSuccess(false);
    }
  }, [hasNext, imageHistory, currentIndex, setPreviewImageModal]);

  const handleClose = useCallback(() => {
    setPreviewImageModal(null);
  }, [setPreviewImageModal]);

  // Keyboard navigation (Esc to close, ArrowLeft / ArrowRight to navigate)
  useEffect(() => {
    if (!previewImageModal) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewImageModal, handleClose, handlePrev, handleNext]);

  if (!previewImageModal) return null;

  // Download Handler
  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = previewImageModal.dataUrl;
    const safePrompt = (previewImageModal.prompt || 'image')
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 30);
    a.download = `vibe-${safePrompt}-${previewImageModal.id || Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // Set as Img2Img Reference
  const handleUseAsRef = () => {
    setReferenceImage({
      dataUrl: previewImageModal.dataUrl,
      blob: previewImageModal.blob || dataURLtoBlob(previewImageModal.dataUrl),
      name: `ref-${previewImageModal.id || Date.now()}.png`
    });
    setRefSetSuccess(true);
    setTimeout(() => setRefSetSuccess(false), 2500);
  };

  // Open in Canvas Studio
  const handleOpenInCanvas = () => {
    setActiveImageItem(previewImageModal);
    handleClose();
  };

  // Copy Prompt
  const handleCopyPrompt = () => {
    if (previewImageModal.prompt) {
      navigator.clipboard.writeText(previewImageModal.prompt);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    }
  };

  // Copy Image Data URL
  const handleCopyDataUrl = () => {
    navigator.clipboard.writeText(previewImageModal.dataUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  // Save directly to project folder if available
  const handleSaveToProject = async () => {
    if (!rootHandle) {
      alert(t('studios.imageModal.openFolderAlert'));
      return;
    }
    try {
      const filename = `generated-${previewImageModal.id || Date.now()}.png`;
      const blob = previewImageModal.blob || dataURLtoBlob(previewImageModal.dataUrl);
      const fileHandle = await rootHandle.getFileHandle(filename, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err) {
      alert(t('studios.imageModal.saveFailed', { error: err.message }));
    }
  };

  // Delete from local history database
  const handleDeleteFromHistory = () => {
    if (confirm(t('studios.imageModal.deleteConfirm'))) {
      const idToDelete = previewImageModal.id;
      setImageHistory(prev => (prev || []).filter(item => item.id !== idToDelete));
      if (hasNext) {
        handleNext();
      } else if (hasPrev) {
        handlePrev();
      } else {
        handleClose();
      }
    }
  };

  return (
    <div
      onClick={handleClose}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 select-none animate-in fade-in duration-200"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-[#12131a] border border-ide-border rounded-2xl max-w-5xl w-full max-h-[95vh] shadow-2xl flex flex-col overflow-hidden text-gray-200 relative"
      >
        {/* Modal Header */}
        <div className="h-14 px-5 border-b border-ide-border flex items-center justify-between bg-ide-panel/80 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white flex items-center gap-2">
                <span>{t('studios.imageModal.title')}</span>
                {currentIndex !== -1 && hasHistory && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-ide-card border border-ide-border text-gray-400">
                    {t('studios.imageModal.indexOfTotal', { current: currentIndex + 1, total: imageHistory.length })}
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-gray-400 font-mono truncate max-w-sm sm:max-w-md">
                {previewImageModal.model || t('studios.imageModal.defaultModelLabel')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
              title={t('studios.imageModal.closeTooltip')}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Center: Image Viewport with Previous/Next Arrows */}
        <div className="flex-1 min-h-0 bg-[#0a0b0f] flex items-center justify-center p-4 relative overflow-hidden group">
          {/* Previous Arrow */}
          {hasPrev && (
            <button
              type="button"
              onClick={handlePrev}
              className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/70 hover:bg-purple-600 text-white backdrop-blur border border-white/10 flex items-center justify-center shadow-xl transition-all transform hover:scale-110"
              title={t('studios.imageModal.prevTooltip')}
            >
              <ChevronLeft className="w-6 h-6" />
            </button>
          )}

          {/* Image Container */}
          <div className="relative max-h-[62vh] max-w-full flex items-center justify-center">
            <img
              src={previewImageModal.dataUrl}
              alt={previewImageModal.prompt || t('studios.imageModal.altGeneratedImage')}
              className="max-h-[62vh] w-auto max-w-full object-contain rounded-xl shadow-2xl border border-ide-border/50"
            />
          </div>

          {/* Next Arrow */}
          {hasNext && (
            <button
              type="button"
              onClick={handleNext}
              className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/70 hover:bg-purple-600 text-white backdrop-blur border border-white/10 flex items-center justify-center shadow-xl transition-all transform hover:scale-110"
              title={t('studios.imageModal.nextTooltip')}
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          )}
        </div>

        {/* Modal Action Bar (Download & Actions) */}
        <div className="p-3 sm:px-5 bg-ide-panel/90 border-t border-ide-border flex flex-wrap items-center justify-between gap-3 flex-shrink-0">
          {/* Primary Download Button */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-xs font-semibold flex items-center gap-2 shadow-lg shadow-purple-900/40 transition-all transform active:scale-95"
              title={t('studios.imageModal.downloadTooltip')}
            >
              <Download className="w-4 h-4" />
              <span>{t('studios.imageModal.downloadBtn')}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenInCanvas}
              className="px-3 py-2 rounded-xl bg-ide-card hover:bg-ide-subpanel border border-ide-border text-gray-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
              title={t('studios.imageModal.editInStudioTooltip')}
            >
              <Layers className="w-3.5 h-3.5 text-purple-400" />
              <span>{t('studios.imageModal.editInStudioBtn')}</span>
            </button>
          </div>

          {/* Secondary Actions */}
          <div className="flex items-center gap-2">
            {/* Explicit Set as Img2Img Reference */}
            <button
              type="button"
              onClick={handleUseAsRef}
              className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-all ${
                refSetSuccess
                  ? 'bg-emerald-950/60 border-emerald-500/80 text-emerald-300'
                  : 'bg-ide-card hover:bg-ide-subpanel border-ide-border text-gray-300 hover:text-white'
              }`}
              title={t('studios.imageModal.useAsRefTooltip')}
            >
              {refSetSuccess ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{t('studios.imageModal.refSetDone')}</span>
                </>
              ) : (
                <>
                  <Repeat className="w-3.5 h-3.5 text-pink-400" />
                  <span>{t('studios.imageModal.useAsRefBtn')}</span>
                </>
              )}
            </button>

            {/* Save to Project Folder if available */}
            {rootHandle && (
              <button
                type="button"
                onClick={handleSaveToProject}
                className={`px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-all ${
                  saveSuccess
                    ? 'bg-emerald-950/60 border-emerald-500/80 text-emerald-300'
                    : 'bg-ide-card hover:bg-ide-subpanel border-ide-border text-gray-300 hover:text-white'
                }`}
                title={t('studios.imageModal.saveToProjectTooltip')}
              >
                {saveSuccess ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{t('studios.imageModal.savedBtn')}</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5 text-purple-400" />
                    <span>{t('studios.imageModal.saveToProjectBtn')}</span>
                  </>
                )}
              </button>
            )}

            {/* Copy Data URL */}
            <button
              type="button"
              onClick={handleCopyDataUrl}
              className="p-2 rounded-xl bg-ide-card hover:bg-ide-subpanel border border-ide-border text-gray-400 hover:text-white transition-colors"
              title={t('studios.imageModal.copyDataUrlTooltip')}
            >
              {copiedUrl ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            </button>

            {/* Delete from local history */}
            <button
              type="button"
              onClick={handleDeleteFromHistory}
              className="p-2 rounded-xl bg-ide-card hover:bg-red-500/20 border border-ide-border text-gray-400 hover:text-red-400 transition-colors"
              title={t('studios.imageModal.deleteFromHistoryTooltip')}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Footer: Metadata & Prompt Info */}
        <div className="px-5 py-3 bg-[#0d0e14] border-t border-ide-border/60 flex flex-col gap-2 flex-shrink-0 text-xs">
          {previewImageModal.prompt && (
            <div className="flex items-start justify-between gap-3 bg-ide-card/50 p-2.5 rounded-xl border border-ide-border/40">
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-semibold text-purple-400 uppercase tracking-wider block mb-0.5">
                  {t('studios.imageModal.promptLabel')}
                </span>
                <p className="text-gray-300 font-sans text-xs leading-relaxed max-h-16 overflow-y-auto select-text break-words">
                  {previewImageModal.prompt}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="px-2.5 py-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-gray-300 hover:text-white text-[11px] font-medium flex items-center gap-1 shrink-0 transition-colors"
                title={t('studios.imageModal.copyPromptTooltip')}
              >
                {copiedPrompt ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-400" />
                    <span className="text-emerald-400">{t('studios.imageModal.copiedBtn')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>{t('studios.imageModal.copyBtn')}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Metadata Badges */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-400">
            {previewImageModal.model && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-ide-card border border-ide-border font-mono text-purple-300">
                <Cpu className="w-3 h-3 text-purple-400" />
                <span>{previewImageModal.model}</span>
              </span>
            )}
            {(previewImageModal.ratio || previewImageModal.size) && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-ide-card border border-ide-border font-mono text-pink-300">
                <Crop className="w-3 h-3 text-pink-400" />
                <span>{t('studios.imageModal.formatLabel', { value: previewImageModal.ratio || previewImageModal.size })}</span>
              </span>
            )}
            {previewImageModal.timestamp && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-ide-card border border-ide-border font-mono text-gray-400 ml-auto">
                <Calendar className="w-3 h-3" />
                <span>{previewImageModal.timestamp}</span>
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
