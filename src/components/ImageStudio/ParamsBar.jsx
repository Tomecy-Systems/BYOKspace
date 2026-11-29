import React from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import { Square, Hash, Dices, Images } from 'lucide-react';

export default function ParamsBar() {
  const { t } = useTranslation();
  const {
    currentRatio,
    setCurrentRatio,
    setCurrentSize,
    seed,
    setSeed,
    batchCount,
    setBatchCount
  } = useApp();

  const ratios = [
    { ratio: '1:1', size: '1024x1024', label: '1:1', desc: t('studios.image.paramsBar.ratios.1:1') },
    { ratio: '16:9', size: '1344x768', label: '16:9', desc: t('studios.image.paramsBar.ratios.16:9') },
    { ratio: '9:16', size: '768x1344', label: '9:16', desc: t('studios.image.paramsBar.ratios.9:16') },
    { ratio: '4:3', size: '1152x864', label: '4:3', desc: t('studios.image.paramsBar.ratios.4:3') },
    { ratio: '3:4', size: '864x1152', label: '3:4', desc: t('studios.image.paramsBar.ratios.3:4') },
    { ratio: '3:2', size: '1200x800', label: '3:2', desc: t('studios.image.paramsBar.ratios.3:2') },
    { ratio: '2:3', size: '800x1200', label: '2:3', desc: t('studios.image.paramsBar.ratios.2:3') },
    { ratio: '21:9', size: '1536x656', label: '21:9', desc: t('studios.image.paramsBar.ratios.21:9') },
  ];

  const handleRatioClick = (r) => {
    setCurrentRatio(r.ratio);
    if (setCurrentSize) {
      setCurrentSize(r.size);
    }
  };

  const handleRandomSeed = () => {
    const rand = Math.floor(Math.random() * 2147483647);
    setSeed(rand);
  };

  return (
    <div className="bg-ide-subpanel border-b border-ide-border px-3 py-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs select-none">
      {/* 1. Format / Aspect Ratio */}
      <div className="flex items-center gap-1.5">
        <span className="text-gray-400 font-medium flex items-center gap-1">
          <Square className="w-3.5 h-3.5 text-purple-400" />
          <span>{t('studios.image.paramsBar.formatLabel')}</span>
        </span>
        <div className="flex items-center bg-ide-card rounded-md p-0.5 border border-ide-border overflow-x-auto no-scrollbar max-w-full">
          {ratios.map(r => (
            <button
              key={r.ratio}
              type="button"
              onClick={() => handleRatioClick(r)}
              className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors whitespace-nowrap flex-shrink-0 ${
                currentRatio === r.ratio
                  ? 'bg-ide-accent text-white font-semibold'
                  : 'text-gray-400 hover:text-white'
              }`}
              title={`${r.label} (${r.desc})`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Seed Number */}
      <div className="flex items-center gap-1.5">
        <span className="text-gray-400 font-medium flex items-center gap-1">
          <Hash className="w-3.5 h-3.5 text-indigo-400" />
          <span>{t('studios.image.paramsBar.seedLabel')}</span>
        </span>
        <div className="flex items-center bg-ide-card rounded-md border border-ide-border overflow-hidden">
          <input
            type="number"
            value={seed === -1 ? '' : seed}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              setSeed(isNaN(val) ? -1 : val);
            }}
            placeholder={t('studios.image.paramsBar.randomSeedPlaceholder')}
            className="w-24 bg-transparent px-2 py-1 text-xs text-white placeholder-gray-500 focus:outline-none"
            title={t('studios.image.paramsBar.seedTooltip')}
          />
          <button
            type="button"
            onClick={handleRandomSeed}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-ide-subpanel transition-colors border-l border-ide-border"
            title={t('studios.image.paramsBar.randomSeedTooltip')}
          >
            <Dices className="w-3.5 h-3.5 text-purple-400" />
          </button>
        </div>
      </div>

      {/* 3. Batch Count */}
      <div className="flex items-center gap-1.5">
        <span className="text-gray-400 font-medium flex items-center gap-1">
          <Images className="w-3.5 h-3.5 text-emerald-400" />
          <span>{t('studios.image.paramsBar.countLabel')}</span>
        </span>
        <div className="flex items-center bg-ide-card rounded-md p-0.5 border border-ide-border">
          {[1, 2, 3, 4].map(count => (
            <button
              key={count}
              type="button"
              onClick={() => setBatchCount(count)}
              className={`w-6 h-6 rounded text-xs font-mono font-medium transition-colors ${
                batchCount === count
                  ? 'bg-ide-accent text-white shadow-sm'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {count}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
