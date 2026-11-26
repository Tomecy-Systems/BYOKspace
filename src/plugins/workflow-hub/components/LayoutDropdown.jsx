import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  LayoutGrid,
  ChevronDown,
  ArrowRight,
  ArrowDown,
  Columns3,
  Grid
} from 'lucide-react';
import { useTranslation } from '../../../context/I18nContext';

const LAYOUT_MODE_DEFS = [
  { id: 'LR', icon: ArrowRight, color: 'text-emerald-400' },
  { id: 'TB', icon: ArrowDown, color: 'text-blue-400' },
  { id: 'TIERED', icon: Columns3, color: 'text-purple-400' },
  { id: 'GRID', icon: Grid, color: 'text-amber-400' }
];

export default function LayoutDropdown({ onSelectMode, disabled = false }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const layoutModes = useMemo(
    () =>
      LAYOUT_MODE_DEFS.map((def) => ({
        ...def,
        title: t(`workflows.layout.modes.${def.id}.title`),
        desc: t(`workflows.layout.modes.${def.id}.desc`)
      })),
    [t]
  );

  // Click Outside Detection
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const handleSelect = (modeId) => {
    setIsOpen(false);
    onSelectMode(modeId);
  };

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#181926] hover:bg-[#202233] text-gray-300 hover:text-white border border-[#232530] text-xs font-medium transition-all disabled:opacity-40"
        title={t('workflows.layout.arrangeTooltip')}
      >
        <LayoutGrid className="w-3.5 h-3.5 text-teal-400" />
        <span>{t('workflows.layout.arrangeBtn')}</span>
        <ChevronDown className="w-3 h-3 text-gray-400" />
      </button>

      {isOpen && (
        <div className="absolute left-0 mt-1.5 w-64 bg-[#141522] border border-[#2a2d3d] rounded-xl shadow-2xl py-1.5 z-40 animate-in fade-in slide-in-from-top-1 select-none">
          <div className="px-3 py-1.5 border-b border-[#232530] text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
            {t('workflows.layout.modeHeading')}
          </div>

          <div className="p-1 space-y-0.5">
            {layoutModes.map((mode) => {
              const Icon = mode.icon;
              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => handleSelect(mode.id)}
                  className="w-full px-2.5 py-2 rounded-lg flex items-start gap-2.5 hover:bg-[#1f2133] transition-colors text-left group"
                >
                  <div className="w-6 h-6 rounded-md bg-[#1a1b2a] border border-[#2e3146] flex items-center justify-center shrink-0 mt-0.5 group-hover:border-purple-500/40">
                    <Icon className={`w-3.5 h-3.5 ${mode.color}`} />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-gray-200 group-hover:text-white">
                      {mode.title}
                    </div>
                    <div className="text-[10px] text-gray-400">
                      {mode.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
