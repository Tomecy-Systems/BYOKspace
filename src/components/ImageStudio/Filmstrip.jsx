import React from 'react';
import { useApp } from '../../context/AppContext';
import { dataURLtoBlob } from '../../utils/maskUtils';
import { History, Maximize2, Repeat } from 'lucide-react';

export default function Filmstrip() {
  const {
    imageHistory,
    activeImageItem,
    setActiveImageItem,
    setReferenceImage,
    setBatchResults,
    openImageModal
  } = useApp();

  if (imageHistory.length === 0) return null;

  return (
    <div className="h-16 bg-ide-panel border-t border-ide-border px-3 flex items-center gap-3 overflow-x-auto flex-shrink-0 select-none">
      <div className="flex items-center gap-1.5 text-xs text-gray-400 flex-shrink-0 pr-2 border-r border-ide-border">
        <History className="w-3.5 h-3.5 text-purple-400" />
        <span className="font-medium">History ({imageHistory.length})</span>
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
              title={`${item.prompt || 'Bild'} (${item.model || ''}) - Klicken zum Vergrößern & Herunterladen`}
            >
              <img src={item.dataUrl} alt="history thumb" className="w-full h-full object-cover" />

              {/* Hover overlay indicating click to open modal */}
              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white pointer-events-none">
                <Maximize2 className="w-4 h-4 text-white drop-shadow" />
              </div>

              {/* Optional tiny top-right quick-remix icon if user intentionally wants to set as reference */}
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
                className="absolute top-0 right-0 w-4 h-4 bg-black/80 hover:bg-pink-600 text-gray-300 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center rounded-bl z-10"
                title="Als Img2Img-Referenz verwenden"
              >
                <Repeat className="w-2.5 h-2.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
