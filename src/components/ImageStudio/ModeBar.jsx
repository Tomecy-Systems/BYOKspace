import React from 'react';
import { useApp } from '../../context/AppContext';
import { useAreaTab } from '../../context/NavigationContext';
import { useTranslation } from '../../context/I18nContext';
import { getAvailableImageModelsForMode } from '../../utils/api';
import { Wand2, Repeat, Shirt, AlertCircle } from 'lucide-react';

export default function ModeBar() {
  const { t } = useTranslation();
  const {
    studioMode,
    setStudioMode,
    activeImageProvider,
    getEffectiveImageEndpoint,
    requestyApprovedImageModels,
    activeImageModels
  } = useApp();

  const [currentMode, setCurrentMode] = useAreaTab('images', 'txt2img');

  const modes = [
    { id: 'txt2img', label: t('studios.image.modeBar.txt2img'), icon: Wand2 },
    { id: 'img2img', label: t('studios.image.modeBar.img2img'), icon: Repeat },
    { id: 'clothes', label: t('studios.image.modeBar.clothes'), icon: Shirt },
  ];

  return (
    <div className="bg-ide-panel border-b border-ide-border px-3 py-1.5 flex items-center justify-between select-none">
      <div className="flex items-center gap-1.5 overflow-x-auto">
        {modes.map(({ id, label, icon: Icon }) => {
          const isActive = (studioMode || currentMode) === id;
          const modelsForMode = (activeImageModels.length === 0 && (!requestyApprovedImageModels || requestyApprovedImageModels.length === 0))
            ? []
            : getAvailableImageModelsForMode({
                providerId: activeImageProvider,
                endpoint: getEffectiveImageEndpoint(),
                dynamicModels: activeImageProvider === 'requesty' ? requestyApprovedImageModels : activeImageModels,
                mode: id
              });
          const hasZeroModels = modelsForMode.length === 0;

          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                setStudioMode(id);
                setCurrentMode(id);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-md shadow-purple-900/30'
                  : 'bg-ide-subpanel text-gray-400 hover:text-gray-200 hover:bg-ide-card border border-ide-border'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
              {hasZeroModels && (
                <AlertCircle
                  className="w-3 h-3 text-amber-400 shrink-0 ml-0.5"
                  title={t('studios.image.modeBar.noCompatibleModelTooltip')}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
