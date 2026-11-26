import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Spline,
  Shield,
  ChevronDown,
  Check
} from 'lucide-react';
import { useTranslation } from '../../../context/I18nContext';

const EDGE_MODE_DEFS = [
  {
    id: 'n8n',
    icon: Spline,
    color: 'text-emerald-400',
    hasBadge: true
  },
  {
    id: 'smart',
    icon: Shield,
    color: 'text-purple-400',
    hasBadge: false
  }
];

export default function EdgeStyleDropdown({ currentMode = 'n8n', onSelectMode }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const edgeModes = useMemo(
    () =>
      EDGE_MODE_DEFS.map((def) => ({
        ...def,
        title: t(`workflows.edgeStyle.modes.${def.id}.title`),
        desc: t(`workflows.edgeStyle.modes.${def.id}.desc`),
        badge: def.hasBadge ? t(`workflows.edgeStyle.modes.${def.id}.badge`) : null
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

  const activeMode = edgeModes.find(m => m.id === currentMode) || edgeModes[0];

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#181926] hover:bg-[#202233] text-gray-300 hover:text-white border border-[#232530] text-xs font-medium transition-all"
        title={t('workflows.edgeStyle.adjustTooltip')}
      >
        <activeMode.icon className={`w-3.5 h-3.5 ${activeMode.color}`} />
        <span>{activeMode.title}</span>
        <ChevronDown className="w-3 h-3 text-gray-400" />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1.5 w-64 bg-[#141522] border border-[#2a2d3d] rounded-xl shadow-2xl py-1.5 z-40 animate-in fade-in slide-in-from-top-1 select-none">
          <div className="px-3 py-1.5 border-b border-[#232530] text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
            {t('workflows.edgeStyle.behaviorHeading')}
          </div>

          <div className="p-1 space-y-1">
            {edgeModes.map((mode) => {
              const Icon = mode.icon;
              const isSelected = mode.id === currentMode;

              return (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => {
                    onSelectMode(mode.id);
                    setIsOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-2 rounded-lg flex items-start gap-2.5 transition-all ${
                    isSelected
                      ? 'bg-purple-900/30 text-white border border-purple-500/30'
                      : 'hover:bg-[#1e202f] text-gray-300 hover:text-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${mode.color}`} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-medium">{mode.title}</span>
                      {mode.badge && (
                        <span className="text-[9px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 font-semibold border border-emerald-500/30">
                          {mode.badge}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-gray-400 leading-tight mt-0.5">
                      {mode.desc}
                    </div>
                  </div>
                  {isSelected && (
                    <Check className="w-3.5 h-3.5 text-purple-400 shrink-0 mt-0.5" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
