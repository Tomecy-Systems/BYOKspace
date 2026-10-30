import React from 'react';
import { useApp } from '../../context/AppContext';
import { checkImageModelImg2ImgSupport } from '../../utils/api';
import { Wand2, Repeat, Paintbrush, Shirt, AlertCircle } from 'lucide-react';

export default function ModeBar() {
  const { studioMode, setStudioMode, settings } = useApp();

  const img2imgCheck = checkImageModelImg2ImgSupport(settings.defaultImgModel, settings.imgEndpoint);

  const modes = [
    { id: 'txt2img', label: 'Text to Image', icon: Wand2, isImg2Img: false },
    { id: 'img2img', label: 'Image to Image', icon: Repeat, isImg2Img: true },
    { id: 'inpaint', label: 'Inpaint & Mask (Zeichnen)', icon: Paintbrush, isImg2Img: true },
    { id: 'clothes', label: 'Clothes Swap (Kleider wechseln)', icon: Shirt, isImg2Img: true },
  ];

  return (
    <div className="bg-ide-panel border-b border-ide-border px-3 py-1.5 flex items-center justify-between select-none">
      <div className="flex items-center gap-1.5 overflow-x-auto">
        {modes.map(({ id, label, icon: Icon, isImg2Img }) => {
          const isActive = studioMode === id;
          const hasIncompatibility = isImg2Img && !img2imgCheck.supported;

          return (
            <button
              key={id}
              type="button"
              onClick={() => setStudioMode(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-purple-900/30'
                  : 'bg-ide-subpanel text-gray-400 hover:text-gray-200 hover:bg-ide-card border border-ide-border'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
              {hasIncompatibility && (
                <AlertCircle className="w-3 h-3 text-amber-400 shrink-0 ml-0.5" title="Aktuelles Bild-Modell unterstützt keinen Img2Img-Modus" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
