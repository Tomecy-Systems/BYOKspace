import React, { useRef, useEffect, useState, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import { optimizeImageForImg2Img, dataURLtoBlob, checkHasMaskPixels, CanvasHistoryManager, stepImageHistory } from '../../utils/maskUtils';
import {
  Upload,
  Repeat,
  ZoomIn,
  Maximize,
  Copy,
  Download,
  Save,
  Paintbrush,
  Eraser,
  Wand2,
  Shield,
  Trash2,
  RotateCcw,
  Sparkles,
  Loader2,
  Shirt,
  User,
  X,
  Maximize2,
  Minimize2,
  Sliders,
  Check,
  Undo2,
  Redo2,
  FlipHorizontal
} from 'lucide-react';

export default function CanvasViewport() {
  const { t } = useTranslation();
  const {
    studioMode,
    setStudioMode,
    activeImageItem,
    setActiveImageItem,
    batchResults,
    setBatchResults,
    referenceImage,
    setReferenceImage,
    isGeneratingImage,
    imageLoadingMsg,
    brushSize,
    setBrushSize,
    brushMode,
    setBrushMode,
    maskTarget,
    setMaskTarget,
    hasDrawnMask,
    setHasDrawnMask,
    settings,
    updateSettings,
    saveActiveFile,
    rootHandle,
    requestyApprovedImageModels,
    syncRequestyModels,
    activeImageProvider,
    clothesImage,
    setClothesImage,
    imageHistory,
    setImageHistory,
    openImageModal,
    img2imgStrength,
    setImg2imgStrength
  } = useApp();

  const isImg2ImgMode = studioMode === 'img2img' || studioMode === 'clothes';

  const currentDisplayItem = activeImageItem || (referenceImage ? {
    id: 'ref-display',
    dataUrl: referenceImage.dataUrl,
    blob: referenceImage.blob,
    name: referenceImage.name,
    model: t('studios.image.canvas.uploadedRefModel'),
    size: '1:1',
    ratio: '1:1',
    prompt: referenceImage.name
  } : null);

  const [isZoom100, setIsZoom100] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [modelDragOver, setModelDragOver] = useState(false);
  const [clothesDragOver, setClothesDragOver] = useState(false);
  const [isClothesModalOpen, setIsClothesModalOpen] = useState(false);
  const [showClothesSetup, setShowClothesSetup] = useState(false);

  // In Clothes Swap mode, keep the 2 upload fields visible in the main viewport
  const isClothesSetup = studioMode === 'clothes';

  // Canvas Mask Undo / Redo Manager
  const historyMgrRef = useRef(new CanvasHistoryManager(30));
  const [canUndoMask, setCanUndoMask] = useState(false);
  const [canRedoMask, setCanRedoMask] = useState(false);

  // Image History Undo & Redo calculations
  const activeImageId = activeImageItem?.id;
  const currentHistoryIdx = activeImageId != null
    ? (imageHistory || []).findIndex((item) => item.id === activeImageId)
    : -1;

  const canUndoImage = (currentHistoryIdx !== -1 && currentHistoryIdx < (imageHistory?.length || 0) - 1)
    || (referenceImage && activeImageItem && activeImageItem.dataUrl !== referenceImage.dataUrl);

  const canRedoImage = currentHistoryIdx > 0
    || (currentHistoryIdx === -1 && (imageHistory?.length || 0) > 0 && !activeImageItem);

  const handleUndoImage = useCallback(() => {
    const prevItem = stepImageHistory(imageHistory, activeImageId, 'back');
    if (prevItem) {
      setActiveImageItem(prevItem);
    } else if (referenceImage && activeImageItem) {
      // Revert to original uploaded reference
      setActiveImageItem(null);
    }
  }, [imageHistory, activeImageId, referenceImage, activeImageItem, setActiveImageItem]);

  const handleRedoImage = useCallback(() => {
    const nextItem = stepImageHistory(imageHistory, activeImageId, 'forward');
    if (nextItem) {
      setActiveImageItem(nextItem);
    }
  }, [imageHistory, activeImageId, setActiveImageItem]);

  const handleRevertToOriginalRef = useCallback(() => {
    if (!referenceImage) return;
    setActiveImageItem(null);
    handleClearMask();
  }, [referenceImage]);

  // Handle ESC key to close clothes modal
  useEffect(() => {
    if (!isClothesModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsClothesModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isClothesModalOpen]);

  const fileInputRef = useRef(null);
  const modelFileInputRef = useRef(null);
  const clothesFileInputRef = useRef(null);
  const canvasRef = useRef(null);
  const imgRef = useRef(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef({ x: 0, y: 0 });

  // Sync canvas dimensions with image natural/client bounds
  const syncCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const img = imgRef.current;

    const w = img?.naturalWidth || img?.clientWidth || 1024;
    const h = img?.naturalHeight || img?.clientHeight || 1024;

    if (w > 0 && h > 0 && (canvas.width !== w || canvas.height !== h)) {
      canvas.width = w;
      canvas.height = h;
    }
  }, []);

  useEffect(() => {
    syncCanvas();
  }, [currentDisplayItem, studioMode, syncCanvas, isClothesModalOpen]);

  // Save snapshot before any mask modification (stroke, clear, invert)
  const saveSnapshotBeforeAction = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || canvas.width === 0 || canvas.height === 0) return;
    try {
      const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
      historyMgrRef.current.push(snapshot);
      setCanUndoMask(historyMgrRef.current.canUndo);
      setCanRedoMask(historyMgrRef.current.canRedo);
    } catch (e) {
      console.error('Failed to save canvas snapshot:', e);
    }
  }, []);

  // Clear mask undo/redo when image changes
  useEffect(() => {
    historyMgrRef.current.clear();
    setCanUndoMask(false);
    setCanRedoMask(false);
  }, [currentDisplayItem?.id, currentDisplayItem?.dataUrl]);

  // Undo mask change
  const handleUndoMask = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !historyMgrRef.current.canUndo) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    try {
      const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const prev = historyMgrRef.current.undo(current);
      if (prev) {
        ctx.putImageData(prev, 0, 0);
        setCanUndoMask(historyMgrRef.current.canUndo);
        setCanRedoMask(historyMgrRef.current.canRedo);
        setHasDrawnMask(checkHasMaskPixels(prev));
      }
    } catch (e) {
      console.error('Failed to undo canvas mask:', e);
    }
  }, [setHasDrawnMask]);

  // Redo mask change
  const handleRedoMask = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !historyMgrRef.current.canRedo) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    try {
      const current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const next = historyMgrRef.current.redo(current);
      if (next) {
        ctx.putImageData(next, 0, 0);
        setCanUndoMask(historyMgrRef.current.canUndo);
        setCanRedoMask(historyMgrRef.current.canRedo);
        setHasDrawnMask(checkHasMaskPixels(next));
      }
    } catch (e) {
      console.error('Failed to redo canvas mask:', e);
    }
  }, [setHasDrawnMask]);

  // Inpaint drawing logic
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    const getCanvasPos = (e) => {
      const rect = canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: (clientX - rect.left) * (canvas.width / (rect.width || 1)),
        y: (clientY - rect.top) * (canvas.height / (rect.height || 1))
      };
    };

    const startDraw = (e) => {
      if (studioMode !== 'clothes') return;
      if (e.button && e.button !== 0) return;
      isDrawingRef.current = true;
      saveSnapshotBeforeAction();
      const { x, y } = getCanvasPos(e);
      lastPointRef.current = { x, y };

      ctx.save();
      if (brushMode === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.fillStyle = 'rgba(236, 72, 153, 0.65)';
      }
      ctx.beginPath();
      ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      setHasDrawnMask(true);
      if (e.cancelable) e.preventDefault();
    };

    const moveDraw = (e) => {
      if (!isDrawingRef.current) return;
      const { x, y } = getCanvasPos(e);

      ctx.save();
      if (brushMode === 'eraser') {
        ctx.globalCompositeOperation = 'destination-out';
        ctx.strokeStyle = 'rgba(0,0,0,1)';
      } else {
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = 'rgba(236, 72, 153, 0.65)';
      }
      ctx.lineWidth = brushSize;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.stroke();
      ctx.restore();

      lastPointRef.current = { x, y };
      setHasDrawnMask(true);
      if (e.cancelable) e.preventDefault();
    };

    const stopDraw = () => {
      isDrawingRef.current = false;
    };

    canvas.addEventListener('mousedown', startDraw);
    canvas.addEventListener('mousemove', moveDraw);
    window.addEventListener('mouseup', stopDraw);

    canvas.addEventListener('touchstart', startDraw, { passive: false });
    canvas.addEventListener('touchmove', moveDraw, { passive: false });
    window.addEventListener('touchend', stopDraw);

    return () => {
      canvas.removeEventListener('mousedown', startDraw);
      canvas.removeEventListener('mousemove', moveDraw);
      window.removeEventListener('mouseup', stopDraw);

      canvas.removeEventListener('touchstart', startDraw);
      canvas.removeEventListener('touchmove', moveDraw);
      window.removeEventListener('touchend', stopDraw);
    };
  }, [studioMode, brushMode, brushSize, setHasDrawnMask, isClothesModalOpen, saveSnapshotBeforeAction]);

  const handleClearMask = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    saveSnapshotBeforeAction();
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawnMask(false);
  };

  const handleInvertMask = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const w = canvas.width;
    const h = canvas.height;
    if (!w || !h) return;

    saveSnapshotBeforeAction();
    const imgData = ctx.getImageData(0, 0, w, h);
    const data = imgData.data;
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3];
      if (alpha > 20) {
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
        data[i + 3] = 0;
      } else {
        data[i] = 236;
        data[i + 1] = 72;
        data[i + 2] = 153;
        data[i + 3] = 165;
      }
    }
    ctx.putImageData(imgData, 0, 0);
    setHasDrawnMask(checkHasMaskPixels(imgData));
  };

  // Global Keyboard Shortcuts (Ctrl+Z / Ctrl+Y for mask or image undo/redo)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;

      const isMac = navigator.platform?.toUpperCase().indexOf('MAC') >= 0;
      const isCmdOrCtrl = isMac ? e.metaKey : e.ctrlKey;

      if (isCmdOrCtrl && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          if (canRedoMask) {
            handleRedoMask();
          } else if (canRedoImage) {
            handleRedoImage();
          }
        } else {
          if (canUndoMask) {
            handleUndoMask();
          } else if (canUndoImage) {
            handleUndoImage();
          }
        }
      } else if (isCmdOrCtrl && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        if (canRedoMask) {
          handleRedoMask();
        } else if (canRedoImage) {
          handleRedoImage();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canUndoMask, canRedoMask, canUndoImage, canRedoImage, handleUndoMask, handleRedoMask, handleUndoImage, handleRedoImage]);

  const processModelFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      optimizeImageForImg2Img(ev.target.result, (optDataUrl, optBlob) => {
        const refItem = {
          dataUrl: optDataUrl,
          blob: optBlob,
          name: file.name
        };
        setReferenceImage(refItem);
        const activeItem = {
          id: Date.now(),
          dataUrl: optDataUrl,
          blob: optBlob,
          name: `Model: ${file.name}`,
          model: 'Model Reference',
          size: '1:1',
          ratio: '1:1',
          prompt: file.name
        };
        setActiveImageItem(activeItem);
        setImageHistory(prev => [activeItem, ...(prev || [])]);
        handleClearMask();
        if (clothesImage) {
          setIsClothesModalOpen(true);
        }
      });
    };
    reader.readAsDataURL(file);
  };

  const processClothesFile = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      optimizeImageForImg2Img(ev.target.result, (optDataUrl, optBlob) => {
        setClothesImage({
          dataUrl: optDataUrl,
          blob: optBlob,
          name: file.name
        });
        if (referenceImage || activeImageItem) {
          setIsClothesModalOpen(true);
        }
      });
    };
    reader.readAsDataURL(file);
  };

  const handleUploadRef = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      processModelFile(file);
      if (e.target) e.target.value = '';
    }
  };

  const handleUseActiveAsRef = () => {
    const item = activeImageItem || currentDisplayItem;
    if (!item) return;
    setReferenceImage({
      dataUrl: item.dataUrl,
      blob: item.blob || dataURLtoBlob(item.dataUrl),
      name: item.name || `remix-${Date.now().toString().slice(-4)}.png`
    });
  };

  const handleRemoveActiveOrRef = () => {
    const activeId = activeImageItem?.id;
    if (activeId && imageHistory && imageHistory.some(item => item.id === activeId)) {
      setImageHistory(prev => (prev || []).filter(item => item.id !== activeId));
    }
    setReferenceImage(null);
    setActiveImageItem(null);
    setClothesImage(null);
    handleClearMask();
  };

  const handleDownload = () => {
    const item = activeImageItem || currentDisplayItem;
    if (!item) return;
    const a = document.createElement('a');
    a.href = item.dataUrl;
    a.download = `byokspace-${Date.now()}.png`;
    a.click();
  };

  const handleCopy = () => {
    const item = activeImageItem || currentDisplayItem;
    if (!item) return;
    navigator.clipboard.writeText(item.dataUrl);
    alert(t('studios.image.canvas.copiedAlert'));
  };

  const handleSaveToProject = async () => {
    const item = activeImageItem || currentDisplayItem;
    if (!item) return;
    if (!rootHandle) {
      alert(t('studios.image.canvas.openFolderAlert'));
      return;
    }
    try {
      const filename = `generated-${Date.now().toString().slice(-4)}.png`;
      const blob = item.blob || dataURLtoBlob(item.dataUrl);
      const fileHandle = await rootHandle.getFileHandle(filename, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(blob);
      await writable.close();
      alert(t('studios.image.canvas.savedAlert', { filename }));
    } catch (err) {
      alert(t('studios.image.canvas.saveFailedAlert', { error: err.message }));
    }
  };

  // Drag and Drop & Paste
  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      if (studioMode === 'clothes' && (referenceImage || activeImageItem) && !clothesImage) {
        processClothesFile(file);
      } else {
        processModelFile(file);
      }
    }
  };

  const showBatch = batchResults.length > 1;

  return (
    <div className="flex-1 flex flex-col h-full bg-[#14151d] overflow-hidden relative">
      {/* Top Canvas Action Bar */}
      <div className="h-9 bg-ide-panel border-b border-ide-border px-3 flex items-center justify-between flex-shrink-0 select-none text-xs">
        <div className="flex items-center gap-2">
          {/* Undo / Redo buttons for image history & mask */}
          <div className="flex items-center bg-ide-subpanel rounded-md border border-ide-border p-0.5">
            <button
              type="button"
              onClick={canUndoMask ? handleUndoMask : handleUndoImage}
              disabled={!canUndoMask && !canUndoImage}
              className="p-1 px-1.5 rounded text-gray-300 hover:text-white hover:bg-ide-card transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed flex items-center gap-1 text-[11px]"
              title={
                canUndoMask
                  ? t('studios.image.canvas.undoMaskTooltip')
                  : canUndoImage
                  ? t('studios.image.canvas.undoImageTooltip')
                  : t('studios.image.canvas.undoTooltip')
              }
            >
              <Undo2 className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden sm:inline">{t('studios.image.canvas.undoBtn')}</span>
            </button>
            <button
              type="button"
              onClick={canRedoMask ? handleRedoMask : handleRedoImage}
              disabled={!canRedoMask && !canRedoImage}
              className="p-1 px-1.5 rounded text-gray-300 hover:text-white hover:bg-ide-card transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed flex items-center gap-1 text-[11px]"
              title={
                canRedoMask
                  ? t('studios.image.canvas.redoMaskTooltip')
                  : canRedoImage
                  ? t('studios.image.canvas.redoImageTooltip')
                  : t('studios.image.canvas.redoTooltip')
              }
            >
              <Redo2 className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden sm:inline">{t('studios.image.canvas.redoBtn')}</span>
            </button>
          </div>

          {referenceImage && currentDisplayItem?.dataUrl !== referenceImage.dataUrl && (
            <button
              type="button"
              onClick={handleRevertToOriginalRef}
              className="px-2 py-1 rounded bg-ide-subpanel border border-ide-border text-gray-300 hover:text-white hover:bg-ide-card transition-colors flex items-center gap-1 text-[11px]"
              title={t('studios.image.canvas.revertOriginalTooltip')}
            >
              <RotateCcw className="w-3 h-3 text-pink-400" />
              <span className="hidden md:inline">{t('studios.image.canvas.revertOriginalBtn')}</span>
            </button>
          )}

          {currentHistoryIdx !== -1 && (imageHistory?.length || 0) > 1 && (
            <span className="text-[10px] font-mono text-gray-400 hidden xl:inline px-1.5 py-0.5 rounded bg-ide-subpanel border border-ide-border/60">
              {t('studios.image.canvas.imageIndexOfTotal', { current: currentHistoryIdx + 1, total: imageHistory.length })}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleUploadRef}
            accept="image/*"
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-2 py-1 rounded bg-ide-subpanel border border-ide-border text-gray-300 hover:text-white hover:bg-ide-card flex items-center gap-1 transition-colors"
            title={t('studios.image.canvas.uploadRefTooltip')}
          >
            <Upload className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">{t('studios.image.canvas.uploadRefBtn')}</span>
          </button>

          <button
            type="button"
            onClick={handleUseActiveAsRef}
            disabled={!activeImageItem}
            className={`px-2 py-1 rounded border transition-colors flex items-center gap-1 ${
              activeImageItem
                ? 'bg-ide-subpanel border-ide-border text-gray-300 hover:text-white hover:bg-ide-card'
                : 'opacity-40 border-ide-border text-gray-500 cursor-not-allowed'
            }`}
            title={t('studios.image.canvas.useAsRefTooltip')}
          >
            <Repeat className="w-3.5 h-3.5 text-pink-400" />
            <span className="hidden sm:inline">{t('studios.image.canvas.useAsRefBtn')}</span>
          </button>

          <button
            type="button"
            onClick={handleRemoveActiveOrRef}
            disabled={!activeImageItem && !referenceImage && !currentDisplayItem}
            className={`px-2 py-1 rounded border transition-colors flex items-center gap-1 ${
              activeImageItem || referenceImage || currentDisplayItem
                ? 'bg-ide-subpanel border-ide-border text-gray-300 hover:text-red-400 hover:bg-ide-card hover:border-red-500/40'
                : 'opacity-40 border-ide-border text-gray-500 cursor-not-allowed'
            }`}
            title={t('studios.image.canvas.removeTooltip')}
          >
            <Trash2 className="w-3.5 h-3.5 text-red-400" />
            <span className="hidden sm:inline">{t('studios.image.canvas.removeBtn')}</span>
          </button>

          <div className="h-4 w-[1px] bg-ide-border mx-1" />

          <button
            type="button"
            onClick={() => setIsZoom100(false)}
            className={`p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors ${!isZoom100 ? 'text-white bg-ide-card' : ''}`}
            title={t('studios.image.canvas.fitTooltip')}
          >
            <Maximize className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setIsZoom100(true)}
            className={`p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors ${isZoom100 ? 'text-white bg-ide-card' : ''}`}
            title={t('studios.image.canvas.actualSizeTooltip')}
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => currentDisplayItem && openImageModal(currentDisplayItem)}
            disabled={!currentDisplayItem}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors disabled:opacity-40"
            title={t('studios.image.canvas.enlargeTooltip')}
          >
            <Maximize2 className="w-3.5 h-3.5 text-purple-400" />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            disabled={!activeImageItem}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors disabled:opacity-40"
            title={t('studios.image.canvas.copyUrlTooltip')}
          >
            <Copy className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!activeImageItem}
            className="p-1 rounded text-gray-400 hover:text-white hover:bg-ide-card transition-colors disabled:opacity-40"
            title={t('studios.image.canvas.downloadPngTooltip')}
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleSaveToProject}
            disabled={!activeImageItem}
            className="px-2 py-1 rounded bg-ide-accent text-white font-medium hover:bg-ide-accentHover flex items-center gap-1 transition-colors disabled:opacity-40"
            title={t('studios.image.canvas.saveProjectTooltip')}
          >
            <Save className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t('studios.image.canvas.saveProjectBtn')}</span>
          </button>
        </div>
      </div>

      {/* Main Viewport Container */}
      <div
        onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`flex-1 flex items-center justify-center p-4 overflow-auto relative ${
          isDragOver ? 'ring-2 ring-purple-500 bg-purple-950/20' : ''
        }`}
      >
        {/* Loading Overlay */}
        {isGeneratingImage && (
          <div className="absolute inset-0 bg-[#0d0e14]/85 backdrop-blur-sm z-40 flex flex-col items-center justify-center p-4 text-center">
            <Loader2 className="w-10 h-10 text-pink-500 animate-spin mb-3" />
            <h3 className="text-sm font-semibold text-white mb-1">{imageLoadingMsg}</h3>
            <p className="text-xs text-gray-400">{t('studios.image.canvas.synthesizingHint')}</p>
          </div>
        )}

        {/* Empty State / Mode-specific Center View */}
        {((!currentDisplayItem && studioMode !== 'clothes') || isClothesSetup) && !showBatch && (
          isImg2ImgMode ? (
            studioMode === 'clothes' ? (
              /* Clothes Swap: 2 Upload Fields ("Model" & "Clothes") */
              <div className="w-full max-w-3xl mx-auto p-4 select-none">
                <div className="text-center mb-6">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-pink-500/10 text-pink-300 border border-pink-500/20 mb-2">
                    <Shirt className="w-4 h-4 text-pink-400" />
                    <span>{t('studios.image.canvas.clothesStudioBadge')}</span>
                  </div>
                  <h2 className="text-lg font-bold text-white mb-1">{t('studios.image.canvas.clothesStudioTitle')}</h2>
                  <p className="text-xs text-gray-400 max-w-md mx-auto">
                    {t('studios.image.canvas.clothesStudioSubtitlePre')}<strong>{t('studios.image.canvas.modelLabel')}</strong>{t('studios.image.canvas.clothesStudioSubtitleMid')}<strong>{t('studios.image.canvas.clothesLabel')}</strong>{t('studios.image.canvas.clothesStudioSubtitlePost')}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {/* Field 1: Model */}
                  <div
                    onClick={() => modelFileInputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setModelDragOver(true); }}
                    onDragLeave={() => setModelDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setModelDragOver(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f) processModelFile(f);
                    }}
                    className={`relative p-5 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center flex flex-col items-center justify-between min-h-[280px] group backdrop-blur-sm ${
                      modelDragOver
                        ? 'border-purple-400 bg-purple-950/40 ring-4 ring-purple-500/20 scale-[1.02]'
                        : referenceImage || activeImageItem
                        ? 'border-purple-500/60 bg-ide-panel/90 shadow-xl'
                        : 'border-ide-border hover:border-purple-500/70 bg-ide-panel/60 hover:bg-ide-panel/85 shadow-lg'
                    }`}
                  >
                    <input
                      type="file"
                      ref={modelFileInputRef}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) processModelFile(f);
                        if (e.target) e.target.value = '';
                      }}
                      accept="image/*"
                      className="hidden"
                    />

                    <div className="w-full">
                      <div className="flex items-center justify-between w-full mb-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-purple-400 flex items-center gap-1.5 bg-purple-500/10 px-2.5 py-0.5 rounded-full border border-purple-500/20">
                          <User className="w-3.5 h-3.5" />
                          <span>{t('studios.image.canvas.modelLabel')}</span>
                        </span>
                        <span className="text-[11px] text-gray-400">{t('studios.image.canvas.modelSublabel')}</span>
                      </div>

                      {referenceImage || activeImageItem ? (
                        <div className="relative w-full h-36 rounded-xl overflow-hidden border border-ide-border group/thumb my-2">
                          <img
                            src={(referenceImage || activeImageItem).dataUrl}
                            alt="Model"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReferenceImage(null);
                              setActiveImageItem(null);
                              handleClearMask();
                            }}
                            className="absolute top-2 right-2 p-1 rounded-full bg-black/75 text-white hover:bg-red-600 transition-colors z-20"
                            title={t('studios.image.canvas.removeModelTooltip')}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center gap-2 pointer-events-none">
                            <span className="text-xs text-white font-medium bg-black/70 px-2.5 py-1 rounded">{t('studios.image.canvas.replaceModelOverlay')}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="my-5">
                          <div className="w-14 h-14 rounded-2xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform shadow-md">
                            <User className="w-7 h-7 text-purple-300" />
                          </div>
                          <h3 className="text-sm font-semibold text-white mb-1">{t('studios.image.canvas.modelLabel')}</h3>
                          <p className="text-xs text-gray-400 max-w-[200px] mx-auto">
                            {t('studios.image.canvas.dragModelHint')}
                          </p>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        modelFileInputRef.current?.click();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-purple-600/80 hover:bg-purple-600 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors mt-2"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{referenceImage || activeImageItem ? t('studios.image.canvas.replaceModelOverlay') : t('studios.image.canvas.uploadModelBtn')}</span>
                    </button>
                  </div>

                  {/* Field 2: Clothes */}
                  <div
                    onClick={() => clothesFileInputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); setClothesDragOver(true); }}
                    onDragLeave={() => setClothesDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      setClothesDragOver(false);
                      const f = e.dataTransfer.files?.[0];
                      if (f) processClothesFile(f);
                    }}
                    className={`relative p-5 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center flex flex-col items-center justify-between min-h-[280px] group backdrop-blur-sm ${
                      clothesDragOver
                        ? 'border-pink-400 bg-pink-950/40 ring-4 ring-pink-500/20 scale-[1.02]'
                        : clothesImage
                        ? 'border-pink-500/60 bg-ide-panel/90 shadow-xl'
                        : 'border-ide-border hover:border-pink-500/70 bg-ide-panel/60 hover:bg-ide-panel/85 shadow-lg'
                    }`}
                  >
                    <input
                      type="file"
                      ref={clothesFileInputRef}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) processClothesFile(f);
                        if (e.target) e.target.value = '';
                      }}
                      accept="image/*"
                      className="hidden"
                    />

                    <div className="w-full">
                      <div className="flex items-center justify-between w-full mb-3">
                        <span className="text-xs font-bold uppercase tracking-wider text-pink-400 flex items-center gap-1.5 bg-pink-500/10 px-2.5 py-0.5 rounded-full border border-pink-500/20">
                          <Shirt className="w-3.5 h-3.5" />
                          <span>{t('studios.image.canvas.clothesLabel')}</span>
                        </span>
                        <span className="text-[11px] text-gray-400">{t('studios.image.canvas.clothesSublabel')}</span>
                      </div>

                      {clothesImage ? (
                        <div className="relative w-full h-36 rounded-xl overflow-hidden border border-ide-border group/thumb my-2">
                          <img
                            src={clothesImage.dataUrl}
                            alt="Clothes"
                            className="w-full h-full object-cover"
                          />
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setClothesImage(null);
                            }}
                            className="absolute top-2 right-2 p-1 rounded-full bg-black/75 text-white hover:bg-red-600 transition-colors z-20"
                            title={t('studios.image.canvas.removeClothesTooltip')}
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/thumb:opacity-100 transition-opacity flex items-center justify-center gap-2 pointer-events-none">
                            <span className="text-xs text-white font-medium bg-black/70 px-2.5 py-1 rounded">{t('studios.image.canvas.replaceClothesOverlay')}</span>
                          </div>
                        </div>
                      ) : (
                        <div className="my-5">
                          <div className="w-14 h-14 rounded-2xl bg-pink-600/20 border border-pink-500/30 flex items-center justify-center mx-auto mb-3 group-hover:scale-110 transition-transform shadow-md">
                            <Shirt className="w-7 h-7 text-pink-300" />
                          </div>
                          <h3 className="text-sm font-semibold text-white mb-1">{t('studios.image.canvas.clothesLabel')}</h3>
                          <p className="text-xs text-gray-400 max-w-[200px] mx-auto">
                            {t('studios.image.canvas.dragClothesHint')}
                          </p>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        clothesFileInputRef.current?.click();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-all mt-2"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{clothesImage ? t('studios.image.canvas.replaceClothesOverlay') : t('studios.image.canvas.uploadClothesBtn')}</span>
                    </button>
                  </div>
                </div>

                {/* Status Bar & Action */}
                {(referenceImage || activeImageItem) && (
                  <div className="mt-5 p-3.5 rounded-xl bg-ide-panel border border-ide-border flex items-center justify-between shadow-lg">
                    <span className="text-xs text-gray-300 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-pink-400 shrink-0" />
                      <span>
                        {clothesImage
                          ? t('studios.image.canvas.clothesBothReady')
                          : t('studios.image.canvas.clothesNeedClothes')}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsClothesModalOpen(true)}
                      className={`px-5 py-2 rounded-xl text-xs font-semibold shadow-md flex items-center gap-2 shrink-0 ml-2 transition-all transform hover:scale-[1.02] ${
                        clothesImage
                          ? 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-purple-900/40 ring-2 ring-pink-500/40 animate-pulse'
                          : 'bg-ide-accent hover:bg-ide-accentHover text-white'
                      }`}
                    >
                      <Maximize2 className="w-4 h-4" />
                      <span>{t('studios.image.canvas.openInCanvasBtn')}</span>
                    </button>
                  </div>
                )}

                {/* Latest Result Banner if Clothes Swap was generated */}
                {activeImageItem && activeImageItem.model?.includes('Clothes') && (
                  <div className="mt-3 p-3 rounded-xl bg-purple-950/30 border border-purple-500/30 flex items-center justify-between shadow-md">
                    <div className="flex items-center gap-3">
                      <img src={activeImageItem.dataUrl} alt="Result" className="w-11 h-11 rounded-lg object-cover border border-purple-500/40 shrink-0" />
                      <div>
                        <span className="text-xs font-semibold text-white block">{t('studios.image.canvas.latestClothesResult')}</span>
                        <span className="text-[11px] text-gray-400 font-mono">{activeImageItem.timestamp || t('studios.image.canvas.newlyGenerated')}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsClothesModalOpen(true)}
                        className="px-3 py-1.5 rounded-lg bg-ide-card hover:bg-ide-subpanel text-white text-xs border border-ide-border transition-colors flex items-center gap-1.5"
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-pink-400" />
                        <span>{t('studios.image.canvas.viewInCanvasBtn')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openImageModal(activeImageItem)}
                        className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium transition-colors flex items-center gap-1.5 shadow"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{t('studios.image.canvas.fullscreenDownloadBtn')}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Single Upload Field for img2img and inpaint */
              <div
                onClick={() => fileInputRef.current?.click()}
                className={`w-full max-w-lg mx-auto p-8 rounded-2xl border-2 border-dashed transition-all cursor-pointer text-center relative group backdrop-blur-sm select-none ${
                  isDragOver
                    ? 'border-purple-400 bg-purple-950/40 ring-4 ring-purple-500/20 scale-[1.02]'
                    : 'border-ide-border hover:border-purple-500/80 bg-ide-panel/80 hover:bg-ide-panel/95 shadow-2xl'
                }`}
              >
                {/* Mode-specific Badge */}
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium mb-4 bg-ide-card border border-ide-border text-gray-300">
                  <Repeat className="w-3.5 h-3.5 text-purple-400" />
                  <span>{t('studios.image.canvas.img2imgModeBadge')}</span>
                </div>

                {/* Glowing Upload Icon */}
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600/30 to-pink-600/30 border border-purple-500/30 flex items-center justify-center mx-auto mb-4 group-hover:scale-110 group-hover:from-purple-600/50 group-hover:to-pink-600/50 transition-all shadow-lg shadow-purple-950/50">
                  <Upload className="w-8 h-8 text-pink-300 group-hover:text-white transition-colors animate-pulse" />
                </div>

                {/* Title */}
                <h2 className="text-base font-semibold text-white mb-2">
                  {t('studios.image.canvas.img2imgTitle')}
                </h2>

                {/* Description */}
                <p className="text-xs text-gray-400 max-w-md mx-auto mb-6 leading-relaxed">
                  {t('studios.image.canvas.img2imgDesc')}
                </p>

                {/* Primary Upload Button */}
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-medium text-xs shadow-lg shadow-purple-900/40 flex items-center gap-2 transition-all transform group-hover:scale-105"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{t('studios.image.canvas.selectImageBtn')}</span>
                  </button>
                </div>

                {/* Hint */}
                <div className="mt-5 pt-4 border-t border-ide-border/60 flex items-center justify-center gap-3 text-[11px] text-gray-500">
                  <span>PNG, JPG, WEBP</span>
                  <span>•</span>
                  <span>{t('studios.image.canvas.dragDropActive')}</span>
                  <span>•</span>
                  <span>{t('studios.image.canvas.autoOptimized')}</span>
                </div>

                {/* Quick History Picker */}
                {imageHistory && imageHistory.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-ide-border/40" onClick={(e) => e.stopPropagation()}>
                    <span className="text-[11px] text-gray-400 block mb-2 font-medium">{t('studios.image.canvas.orPickHistory')}</span>
                    <div className="flex items-center justify-center gap-2 overflow-x-auto py-1">
                      {imageHistory.slice(0, 5).map((histItem) => (
                        <button
                          key={histItem.id}
                          type="button"
                          onClick={() => {
                            openImageModal(histItem);
                          }}
                          className="w-10 h-10 rounded-lg overflow-hidden border border-ide-border hover:border-purple-500 hover:scale-110 transition-all opacity-70 hover:opacity-100 flex-shrink-0"
                          title={histItem.prompt ? t('studios.image.canvas.openDownloadPromptTooltip', { prompt: histItem.prompt }) : t('studios.image.canvas.openDownloadTooltip')}
                        >
                          <img src={histItem.dataUrl} alt="History" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )
          ) : (
            /* Text to Image Empty State */
            <div className="max-w-md text-center p-6 bg-ide-panel/60 border border-ide-border rounded-2xl shadow-xl">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-purple-600 to-pink-600 flex items-center justify-center mx-auto mb-3 text-white shadow-lg shadow-purple-900/40">
                <Sparkles className="w-6 h-6" />
              </div>
              <h2 className="text-base font-semibold text-white mb-1">{t('studios.image.canvas.emptyStudioTitle')}</h2>
              <p className="text-xs text-gray-400 mb-4">
                {t('studios.image.canvas.emptyStudioDesc')}
              </p>
              <div className="grid grid-cols-2 gap-2 text-left">
                <div className="p-2.5 rounded-lg bg-ide-card border border-ide-border hover:border-purple-500 transition-colors cursor-pointer">
                  <span className="text-[10px] text-purple-400 font-semibold block mb-0.5">CYBERPUNK</span>
                  <p className="text-[11px] text-gray-300 line-clamp-2">Futuristic glowing neon holographic UI in dark lab...</p>
                </div>
                <div className="p-2.5 rounded-lg bg-ide-card border border-ide-border hover:border-purple-500 transition-colors cursor-pointer">
                  <span className="text-[10px] text-pink-400 font-semibold block mb-0.5">3D RENDER</span>
                  <p className="text-[11px] text-gray-300 line-clamp-2">Isometric potion bottle icon with smooth glassmorphism...</p>
                </div>
                <div className="p-2.5 rounded-lg bg-ide-card border border-ide-border hover:border-purple-500 transition-colors cursor-pointer">
                  <span className="text-[10px] text-cyan-400 font-semibold block mb-0.5">PHOTOREAL</span>
                  <p className="text-[11px] text-gray-300 line-clamp-2">Modern developer desk setup with curved ultra-wide monitor...</p>
                </div>
                <div className="p-2.5 rounded-lg bg-ide-card border border-ide-border hover:border-purple-500 transition-colors cursor-pointer">
                  <span className="text-[10px] text-emerald-400 font-semibold block mb-0.5">VECTOR LOGO</span>
                  <p className="text-[11px] text-gray-300 line-clamp-2">Minimalist geometric origami fox logo with gradients...</p>
                </div>
              </div>
            </div>
          )
        )}

        {/* Batch Grid View */}
        {showBatch && (
          <div className="grid grid-cols-2 gap-3 max-w-4xl max-h-[85vh] overflow-y-auto p-2">
            {batchResults.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => {
                  setActiveImageItem(item);
                  openImageModal(item);
                }}
                className="group relative rounded-xl overflow-hidden border border-ide-border hover:border-purple-500 cursor-pointer shadow-lg transition-all"
              >
                <img src={item.dataUrl} alt={`Batch ${idx + 1}`} className="w-full h-auto object-cover" />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-black/70 backdrop-blur text-[10px] font-mono text-white font-semibold">
                  #{idx + 1}
                </span>
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 text-white text-xs font-medium shadow-md flex items-center gap-1.5">
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>{t('studios.image.canvas.openDownloadTooltip')}</span>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Single Image View with Inpaint Mask Canvas */}
        {currentDisplayItem && !showBatch && !isClothesSetup && (
          <div className={`relative inline-block rounded-xl overflow-hidden border border-ide-border group shadow-2xl ${
            isZoom100 ? 'max-w-none' : 'max-h-[75vh]'
          }`}>
            <img
              ref={imgRef}
              src={currentDisplayItem.dataUrl}
              alt="Studio Canvas"
              onLoad={syncCanvas}
              className={`block ${isZoom100 ? 'w-auto h-auto' : 'max-h-[75vh] w-auto object-contain'}`}
            />

            {/* Floating Clothes Preview Card in Clothes Swap mode */}
            {studioMode === 'clothes' && (
              <div className="absolute top-2 left-2 z-20 flex items-center gap-2 p-1.5 pr-2.5 rounded-xl bg-black/80 backdrop-blur border border-pink-500/40 text-xs shadow-xl">
                {clothesImage ? (
                  <>
                    <img src={clothesImage.dataUrl} alt="Clothes" className="w-8 h-8 rounded-lg object-cover border border-pink-500/50" />
                    <div className="text-left">
                      <span className="text-[10px] text-pink-400 font-bold block uppercase leading-tight">{t('studios.image.canvas.clothesLabel')}</span>
                      <span className="text-[11px] text-gray-200 font-mono truncate max-w-[120px] block leading-tight">{clothesImage.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsClothesModalOpen(true)}
                      className="ml-1 p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white"
                      title={t('studios.image.canvas.manageModelClothesTooltip')}
                    >
                      <RotateCcw className="w-3 h-3" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setIsClothesModalOpen(true)}
                    className="flex items-center gap-1.5 text-pink-300 hover:text-white font-medium text-[11px] px-1"
                  >
                    <Shirt className="w-3.5 h-3.5 text-pink-400 animate-pulse" />
                    <span>{t('studios.image.canvas.addClothesPhotoBtn')}</span>
                  </button>
                )}
              </div>
            )}

            {/* Mask Canvas (Clothes Swap mode only) */}
            <canvas
              ref={canvasRef}
              className={`absolute inset-0 w-full h-full cursor-crosshair z-10 ${
                studioMode === 'clothes' ? 'block' : 'hidden'
              }`}
            />

            {/* Quick Actions Hover Overlay */}
            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1.5 z-20">
              <button
                type="button"
                onClick={() => currentDisplayItem && openImageModal(currentDisplayItem)}
                className="px-2.5 py-1 rounded-md bg-black/80 backdrop-blur text-white text-xs font-medium hover:bg-gradient-to-r hover:from-purple-600 hover:to-pink-600 transition-all shadow flex items-center gap-1"
                title={t('studios.image.canvas.openDownloadTooltip')}
              >
                <Maximize2 className="w-3 h-3 text-pink-400" />
                <span>{t('studios.image.canvas.previewDownloadBtn')}</span>
              </button>
              {studioMode === 'clothes' ? (
                <button
                  type="button"
                  onClick={() => setIsClothesModalOpen(true)}
                  className="px-2.5 py-1 rounded-md bg-black/80 backdrop-blur text-white text-xs font-medium hover:bg-pink-600 transition-colors shadow flex items-center gap-1"
                  title={t('studios.image.canvas.twoFieldViewTooltip')}
                >
                  <Shirt className="w-3 h-3 text-pink-400" />
                  <span>{t('studios.image.canvas.clothesStudioTitle')}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1 rounded-md bg-black/80 backdrop-blur text-white text-xs font-medium hover:bg-purple-600 transition-colors shadow flex items-center gap-1"
                  title={t('studios.image.canvas.replaceImageTooltip')}
                >
                  <Upload className="w-3 h-3 text-purple-300" />
                  <span>{t('studios.image.canvas.replaceImageBtn')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setReferenceImage(null);
                  setActiveImageItem(null);
                  setClothesImage(null);
                  handleClearMask();
                }}
                className="p-1.5 rounded-md bg-black/80 backdrop-blur text-white text-xs hover:bg-red-600 transition-colors shadow"
                title={t('studios.image.canvas.removeImagesTooltip')}
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleUseActiveAsRef}
                className="px-2 py-1 rounded-md bg-black/80 backdrop-blur text-white text-xs font-medium hover:bg-purple-600 transition-colors shadow flex items-center gap-1"
                title={t('studios.image.canvas.useAsRefTooltip')}
              >
                <Repeat className="w-3 h-3" />
                <span>{t('studios.image.canvas.remixBtn')}</span>
              </button>
              <button
                type="button"
                onClick={() => setStudioMode('clothes')}
                className="px-2 py-1 rounded-md bg-black/80 backdrop-blur text-white text-xs font-medium hover:bg-indigo-600 transition-colors shadow flex items-center gap-1"
                title={t('studios.image.canvas.changeClothesTooltip')}
              >
                <Shirt className="w-3 h-3" />
                <span>{t('studios.image.canvas.clothesLabel')}</span>
              </button>
            </div>

            {/* Info badge */}
            <div className="absolute bottom-2 left-2 px-2 py-1 rounded-md bg-black/70 backdrop-blur text-[10px] font-mono text-gray-300 flex items-center gap-2 z-20">
              <span>{currentDisplayItem.ratio || currentDisplayItem.size || '1:1'}</span>
              <span>•</span>
              <span className="text-purple-300">{currentDisplayItem.model || t('studios.image.canvas.refImageFallback')}</span>
            </div>
          </div>
        )}
      </div>

      {/* Clothes Swap Canvas Modal */}
      {studioMode === 'clothes' && isClothesModalOpen && currentDisplayItem && (
        <div
          onClick={() => setIsClothesModalOpen(false)}
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 select-none animate-in fade-in duration-200"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#12131a] border border-ide-border rounded-2xl max-w-5xl w-full max-h-[92vh] shadow-2xl flex flex-col overflow-hidden text-gray-200 relative"
          >
            {/* Modal Header */}
            <div className="h-14 px-5 border-b border-ide-border flex items-center justify-between bg-ide-panel/90 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-pink-500/15 border border-pink-500/30 text-pink-300 font-semibold text-xs">
                  <Shirt className="w-4 h-4 text-pink-400" />
                  <span>{t('studios.image.canvas.clothesCanvasTitle')}</span>
                </div>

                <div className="hidden sm:flex items-center gap-2 text-xs">
                  {/* Model Pill */}
                  <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-300 text-[11px]">
                    <User className="w-3 h-3" />
                    <span className="truncate max-w-[120px]">{referenceImage?.name || activeImageItem?.name || t('studios.image.canvas.modelLabel')}</span>
                  </span>

                  {/* Clothes Pill */}
                  {clothesImage && (
                    <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-300 text-[11px]">
                      <Shirt className="w-3 h-3" />
                      <span className="truncate max-w-[120px]">{clothesImage.name}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Header Right Actions */}
              <div className="flex items-center gap-2">
                {/* Zoom Toggle */}
                <button
                  type="button"
                  onClick={() => setIsZoom100(!isZoom100)}
                  className="p-1.5 rounded-lg bg-ide-card hover:bg-ide-subpanel text-gray-400 hover:text-white border border-ide-border transition-colors text-xs flex items-center gap-1"
                  title={isZoom100 ? t('studios.image.canvas.adjustZoomTooltip') : t('studios.image.canvas.zoom100Tooltip')}
                >
                  {isZoom100 ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                  <span className="text-[11px] hidden sm:inline">{isZoom100 ? t('studios.image.canvas.fitLabel') : '100%'}</span>
                </button>

                {/* Close Modal */}
                <button
                  type="button"
                  onClick={() => setIsClothesModalOpen(false)}
                  className="p-1.5 rounded-lg bg-ide-card hover:bg-red-500/20 text-gray-400 hover:text-red-400 border border-ide-border transition-colors"
                  title={t('studios.image.canvas.closeBtn')}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Optional Brush Controls Toolbar inside Modal */}
            <div className="px-4 py-2 border-b border-ide-border/60 bg-ide-panel/50 flex items-center justify-between flex-wrap gap-2 text-xs">
              <div className="flex items-center gap-2">
                <div className="flex items-center bg-ide-card rounded-md p-0.5 border border-ide-border">
                  <button
                    type="button"
                    onClick={() => setBrushMode('brush')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs transition-colors ${
                      brushMode === 'brush' ? 'bg-ide-pink text-white font-medium' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <Paintbrush className="w-3.5 h-3.5" />
                    <span>{t('studios.image.canvas.brushBtn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrushMode('eraser')}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded text-xs transition-colors ${
                      brushMode === 'eraser' ? 'bg-ide-accent text-white font-medium' : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>{t('studios.image.canvas.eraserBtn')}</span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5 text-xs text-gray-400">
                  <span className="text-[11px]">{brushSize}px</span>
                  <input
                    type="range"
                    min="10"
                    max="100"
                    value={brushSize}
                    onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
                    className="w-16 cursor-pointer"
                  />
                </div>

                {/* Undo & Redo in Modal */}
                <div className="flex items-center bg-ide-card rounded-md p-0.5 border border-ide-border">
                  <button
                    type="button"
                    onClick={handleUndoMask}
                    disabled={!canUndoMask}
                    className="flex items-center gap-1 px-2 py-1 rounded text-xs text-gray-300 hover:text-white disabled:opacity-30 disabled:hover:text-gray-300 disabled:cursor-not-allowed transition-colors"
                    title={t('studios.image.canvas.undoMaskTooltip')}
                  >
                    <Undo2 className="w-3.5 h-3.5 text-pink-400" />
                    <span>{t('studios.image.canvas.undoBtn')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRedoMask}
                    disabled={!canRedoMask}
                    className="flex items-center gap-1 px-2 py-1 rounded text-xs text-gray-300 hover:text-white disabled:opacity-30 disabled:hover:text-gray-300 disabled:cursor-not-allowed transition-colors"
                    title={t('studios.image.canvas.redoMaskTooltip')}
                  >
                    <Redo2 className="w-3.5 h-3.5 text-pink-400" />
                    <span>{t('studios.image.canvas.redoBtn')}</span>
                  </button>
                </div>

                {hasDrawnMask && (
                  <button
                    type="button"
                    onClick={handleClearMask}
                    className="px-2 py-1 rounded bg-ide-card hover:bg-red-500/20 text-gray-300 hover:text-red-300 border border-ide-border text-[11px] flex items-center gap-1 transition-colors"
                    title={t('studios.image.canvas.clearMaskTooltip')}
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{t('studios.image.canvas.clearMaskBtn')}</span>
                  </button>
                )}
              </div>

              <span className="text-[11px] text-gray-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-pink-400" />
                <span>{t('studios.image.canvas.autoDetectionHint')}</span>
              </span>
            </div>

            {/* Modal Canvas Viewport */}
            <div className="flex-1 overflow-auto flex items-center justify-center p-4 bg-[#0a0b0e] relative min-h-[350px]">
              {/* Loading Overlay */}
              {isGeneratingImage && (
                <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-30 flex flex-col items-center justify-center p-4 text-center">
                  <Loader2 className="w-10 h-10 text-pink-500 animate-spin mb-3" />
                  <h3 className="text-sm font-semibold text-white mb-1">{imageLoadingMsg}</h3>
                  <p className="text-xs text-gray-400">{t('studios.image.canvas.swappingClothesSubtitle')}</p>
                </div>
              )}

              <div className={`relative inline-block rounded-xl overflow-hidden border border-ide-border shadow-2xl ${
                isZoom100 ? 'max-w-none' : 'max-h-[62vh]'
              }`}>
                <img
                  ref={imgRef}
                  src={currentDisplayItem.dataUrl}
                  alt="Model Canvas"
                  onLoad={syncCanvas}
                  className={`block ${isZoom100 ? 'w-auto h-auto' : 'max-h-[62vh] w-auto object-contain'}`}
                />

                <canvas
                  ref={canvasRef}
                  className="absolute inset-0 w-full h-full cursor-crosshair z-10 block"
                />

                {/* Floating Clothes Preview Card */}
                {clothesImage && (
                  <div className="absolute top-3 left-3 z-20 flex items-center gap-2.5 p-2 rounded-xl bg-black/85 backdrop-blur border border-pink-500/40 shadow-xl">
                    <img
                      src={clothesImage.dataUrl}
                      alt="Clothes"
                      className="w-10 h-10 rounded-lg object-cover border border-pink-500/50"
                    />
                    <div className="text-left">
                      <span className="text-[10px] text-pink-400 font-bold uppercase tracking-wider block">{t('studios.image.canvas.outfitBadge')}</span>
                      <span className="text-xs text-gray-200 font-medium truncate max-w-[130px] block leading-tight">{clothesImage.name}</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer / Action Bar */}
            <div className="h-16 px-5 border-t border-ide-border flex items-center justify-between bg-ide-panel/90 flex-shrink-0">
              <div className="flex items-center gap-4">
                {/* Strength Slider */}
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-400 flex items-center gap-1">
                    <Sliders className="w-3.5 h-3.5 text-pink-400" />
                    <span>{t('studios.image.promptDock.strengthLabel')}</span>
                  </span>
                  <span className="text-xs font-mono text-purple-300 font-semibold w-8 text-center">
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

              <div className="flex items-center gap-3">
                {/* Download Button if active image is generated result */}
                {activeImageItem && activeImageItem.model?.includes('Clothes') && (
                  <button
                    type="button"
                    onClick={() => {
                      const a = document.createElement('a');
                      a.href = activeImageItem.dataUrl;
                      a.download = `clothes-swap-${Date.now()}.png`;
                      document.body.appendChild(a);
                      a.click();
                      document.body.removeChild(a);
                    }}
                    className="px-3.5 py-2 rounded-xl bg-ide-card hover:bg-ide-subpanel text-white text-xs border border-ide-border transition-colors flex items-center gap-1.5"
                    title={t('studios.image.canvas.downloadResultTooltip')}
                  >
                    <Download className="w-3.5 h-3.5 text-pink-400" />
                    <span>{t('studios.image.canvas.downloadBtn')}</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setIsClothesModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-ide-card hover:bg-ide-subpanel text-gray-300 hover:text-white border border-ide-border text-xs font-medium transition-colors"
                >
                  {t('studios.image.canvas.closeBtn')}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('vibe:generate-image'));
                  }}
                  disabled={isGeneratingImage}
                  className={`px-6 py-2 rounded-xl font-semibold text-xs shadow-lg flex items-center gap-2 transition-all ${
                    isGeneratingImage
                      ? 'opacity-50 cursor-not-allowed bg-ide-panel text-gray-500 border border-ide-border'
                      : 'bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white shadow-purple-900/40 transform hover:scale-[1.02]'
                  }`}
                >
                  {isGeneratingImage ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Wand2 className="w-4 h-4" />
                  )}
                  <span>{isGeneratingImage ? t('studios.image.canvas.swappingClothesBtn') : t('studios.image.canvas.runClothesSwapBtn')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
