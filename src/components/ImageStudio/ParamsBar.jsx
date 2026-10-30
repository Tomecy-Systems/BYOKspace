import React from 'react';
import { useApp } from '../../context/AppContext';
import { Square, Ruler, Hash, Dices, Sliders, Images } from 'lucide-react';

export default function ParamsBar() {
  const {
    currentRatio,
    setCurrentRatio,
    currentSize,
    setCurrentSize,
    customDims,
    setCustomDims,
    seed,
    setSeed,
    cfgScale,
    setCfgScale,
    batchCount,
    setBatchCount
  } = useApp();

  const ratios = [
    { ratio: '1:1', size: '1024x1024', label: '1:1' },
    { ratio: '16:9', size: '1344x768', label: '16:9' },
    { ratio: '9:16', size: '768x1344', label: '9:16' },
    { ratio: '4:3', size: '1152x864', label: '4:3' },
    { ratio: '3:2', size: '1200x800', label: '3:2' },
    { ratio: '21:9', size: '1536x656', label: '21:9' },
  ];

  const standardSizes = [
    '1024x1024',
    '1344x768',
    '768x1344',
    '1152x864',
    '1200x800',
    '1536x656',
    '512x512',
    '768x768',
  ];

  const handleRatioClick = (r) => {
    setCurrentRatio(r.ratio);
    setCurrentSize(r.size);
  };

  const handleDimChange = (e) => {
    const val = e.target.value;
    if (val === 'custom') {
      setCurrentSize(`${customDims.w}x${customDims.h}`);
    } else {
      setCurrentSize(val);
      const match = ratios.find(r => r.size === val);
      if (match) {
        setCurrentRatio(match.ratio);
      } else if (val === '512x512' || val === '768x768') {
        setCurrentRatio('1:1');
      }
    }
  };

  const handleRandomSeed = () => {
    const rand = Math.floor(Math.random() * 2147483647);
    setSeed(rand);
  };

  const isCustomDim = !standardSizes.includes(currentSize);

  return (
    <div className="bg-ide-subpanel border-b border-ide-border px-3 py-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs select-none">
      {/* 1. Format / Aspect Ratio */}
      <div className="flex items-center gap-1.5">
        <span className="text-gray-400 font-medium flex items-center gap-1">
          <Square className="w-3.5 h-3.5 text-purple-400" />
          <span>Format:</span>
        </span>
        <div className="flex items-center bg-ide-card rounded-md p-0.5 border border-ide-border">
          {ratios.map(r => (
            <button
              key={r.ratio}
              type="button"
              onClick={() => handleRatioClick(r)}
              className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors ${
                currentRatio === r.ratio && !isCustomDim
                  ? 'bg-ide-accent text-white font-semibold'
                  : 'text-gray-400 hover:text-white'
              }`}
              title={`${r.ratio} (${r.size})`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Dimensions */}
      <div className="flex items-center gap-1.5">
        <span className="text-gray-400 font-medium flex items-center gap-1">
          <Ruler className="w-3.5 h-3.5 text-pink-400" />
          <span>Dimensionen:</span>
        </span>
        <select
          value={isCustomDim ? 'custom' : currentSize}
          onChange={handleDimChange}
          className="bg-ide-card border border-ide-border text-gray-200 text-xs rounded px-2 py-1 focus:outline-none focus:border-ide-accent"
        >
          <option value="1024x1024">1024 × 1024 (HD)</option>
          <option value="1344x768">1344 × 768 (16:9)</option>
          <option value="768x1344">768 × 1344 (9:16)</option>
          <option value="1152x864">1152 × 864 (4:3)</option>
          <option value="1200x800">1200 × 800 (3:2)</option>
          <option value="1536x656">1536 × 656 (21:9)</option>
          <option value="512x512">512 × 512 (SD)</option>
          <option value="768x768">768 × 768 (Mid)</option>
          <option value="custom">Benutzerdefiniert...</option>
        </select>

        {isCustomDim && (
          <div className="flex items-center gap-1">
            <input
              type="number"
              value={customDims.w}
              onChange={(e) => {
                const w = parseInt(e.target.value, 10) || 1024;
                setCustomDims(prev => ({ ...prev, w }));
                setCurrentSize(`${w}x${customDims.h}`);
              }}
              min="256"
              max="2048"
              step="64"
              className="w-14 bg-ide-card border border-ide-border text-xs rounded px-1 py-0.5 text-center text-white"
              title="Breite"
            />
            <span className="text-gray-500">×</span>
            <input
              type="number"
              value={customDims.h}
              onChange={(e) => {
                const h = parseInt(e.target.value, 10) || 1024;
                setCustomDims(prev => ({ ...prev, h }));
                setCurrentSize(`${customDims.w}x${h}`);
              }}
              min="256"
              max="2048"
              step="64"
              className="w-14 bg-ide-card border border-ide-border text-xs rounded px-1 py-0.5 text-center text-white"
              title="Höhe"
            />
          </div>
        )}
      </div>

      {/* 3. Seed Number */}
      <div className="flex items-center gap-1.5">
        <span className="text-gray-400 font-medium flex items-center gap-1">
          <Hash className="w-3.5 h-3.5 text-indigo-400" />
          <span>Seed:</span>
        </span>
        <div className="flex items-center bg-ide-card rounded-md border border-ide-border overflow-hidden">
          <input
            type="number"
            value={seed === -1 ? '' : seed}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              setSeed(isNaN(val) ? -1 : val);
            }}
            placeholder="Zufall (-1)"
            className="w-24 bg-transparent px-2 py-1 text-xs text-white placeholder-gray-500 focus:outline-none"
            title="Seed für reproduzierbare Ergebnisse"
          />
          <button
            type="button"
            onClick={handleRandomSeed}
            className="p-1.5 text-gray-400 hover:text-white hover:bg-ide-subpanel transition-colors border-l border-ide-border"
            title="Zufälligen Seed erzeugen"
          >
            <Dices className="w-3.5 h-3.5 text-purple-400" />
          </button>
        </div>
      </div>

      {/* 4. Style Adherence / CFG Scale */}
      <div className="flex items-center gap-2" title="Bestimmt, wie strikt sich die KI an den Style und Prompt hält">
        <span className="text-gray-400 font-medium flex items-center gap-1">
          <Sliders className="w-3.5 h-3.5 text-cyan-400" />
          <span>Style Adherence:</span>
        </span>
        <span className="px-1.5 py-0.5 bg-ide-card border border-ide-border rounded text-[11px] font-mono text-cyan-300 font-semibold min-w-[28px] text-center">
          {cfgScale.toFixed(1)}
        </span>
        <input
          type="range"
          min="1.0"
          max="20.0"
          step="0.5"
          value={cfgScale}
          onChange={(e) => setCfgScale(parseFloat(e.target.value))}
          className="w-20 cursor-pointer"
        />
      </div>

      {/* 5. Batch Count */}
      <div className="flex items-center gap-1.5">
        <span className="text-gray-400 font-medium flex items-center gap-1">
          <Images className="w-3.5 h-3.5 text-emerald-400" />
          <span>Anzahl:</span>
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
