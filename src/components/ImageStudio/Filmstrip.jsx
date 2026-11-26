import React from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import { dataURLtoBlob } from '../../utils/maskUtils';
import { History, Maximize2, Repeat, Trash2 } from 'lucide-react';

export default function Filmstrip() {
  const { t } = useTranslation();
  const {
    imageHistory,
    setImageHistory,
    activeImageItem,
    setActiveImageItem,
    setReferenceImage,
    setBatchResults,
    openImageModal
  } = useApp();

  if (imageHistory.length === 0) return null;

  const handleDeleteItem = (e, item) => {
    e.stopPropagation();
    setImageHistory(prev => (prev || []).filter(i => i.id !== item.id));
    if (activeImageItem?.id === item.id) {
      const remaining = (imageHistory || []).filter(i => i.id !== item.id);
      setActiveImageItem(remaining.length > 0 ? remaining[0] : null);
    }
  };

  const handleClearAllHistory = (e) => {
    e.stopPropagation();
    if (window.confirm(t('studios.image.filmstrip.confirmClearAll'))) {
      setImageHistory([]);
      setActiveImageItem(null);
    }
  };

  return (
    <div className="h-16 bg-ide-panel border-t border-ide-border px-3 flex items-center gap-3 overflow-x-auto flex-shrink-0 select-none">
      <div className="flex items-center gap-1.5 text-xs text-gray-400 flex-shrink-0 pr-2 border-r border-ide-border">
        <History className="w-3.5 h-3.5 text-purple-400" />
        <span className="font-medium">{t('studios.image.filmstrip.historyTitle', { count: imageHistory.length })}</span>
        <button
          type="button"
          onClick={handleClearAllHistory}
          className="ml-0.5 p-1 rounded hover:bg-red-500/20 text-gray-400 hover:text-red-400 transition-colors"
          title={t('studios.image.filmstrip.clearAllTooltip')}
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto py-1">
        {imageHistory.map((item) => {
          const isActive = activeImageItem?.id === item.id;
          return (
            <div
              key={item.id}
              onClick={() => {
                setBatchResults([]);
                setActiveImageItem(item);
                openImageModal(item);
              }}
              className={`relative group w-12 h-12 rounded-lg overflow-hidden border cursor-pointer flex-shrink-0 transition-all ${
                isActive
                  ? 'border-purple-500 ring-2 ring-purple-500/50 scale-105'
                  : 'border-ide-border hover:border-purple-400 opacity-80 hover:opacity-100'
              }`}
              title={t('studios.image.filmstrip.thumbTooltip', {
                prompt: item.prompt || t('studios.image.filmstrip.defaultPrompt'),
                model: item.model || ''
              })}
            >
              <img src={item.dataUrl} alt="history thumb" className="w-full h-full object-cover" />

              {/* Hover overlay indicating click to open modal */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white pointer-events-none">
                <Maximize2 className="w-4 h-4 text-white drop-shadow" />
              </div>

              {/* Top-left: quick-remix icon */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setReferenceImage({
                    dataUrl: item.dataUrl,
                    blob: item.blob || dataURLtoBlob(item.dataUrl),
                    name: `history-${item.id}.png`
                  });
                }}
                className="absolute top-0 left-0 w-4 h-4 bg-black/80 hover:bg-pink-600 text-gray-300 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-br z-20"
                title={t('studios.image.filmstrip.useRefTooltip')}
              >
                <Repeat className="w-2.5 h-2.5" />
              </button>

              {/* Top-right: delete from history button */}
              <button
                type="button"
                onClick={(e) => handleDeleteItem(e, item)}
                className="absolute top-0 right-0 w-4 h-4 bg-black/80 hover:bg-red-600 text-gray-300 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-bl z-20"
                title={t('studios.image.filmstrip.deleteItemTooltip')}
              >
                <Trash2 className="w-2.5 h-2.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
