import React, { useState, useMemo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  useNodes,
  useEdges
} from '@xyflow/react';
import { X, Palette, RotateCcw } from 'lucide-react';
import {
  calculateSmartEdgeRouting,
  getNodeCardColor
} from '../../engine/edgeRoutingEngine';
import { useTranslation } from '../../../../context/I18nContext';

const COLOR_PRESET_DEFS = [
  { key: 'emerald', value: '#10b981' },
  { key: 'cyan', value: '#06b6d4' },
  { key: 'indigo', value: '#6366f1' },
  { key: 'purple', value: '#a855f7' },
  { key: 'amber', value: '#f59e0b' },
  { key: 'rose', value: '#f43f5e' },
  { key: 'blue', value: '#3b82f6' },
  { key: 'slate', value: '#94a3b8' }
];

export default function DeletableEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style = {},
  markerEnd,
  selected,
  data
}) {
  const { t } = useTranslation();
  const nodes = useNodes();
  const edges = useEdges();

  const [isHovered, setIsHovered] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  // Quell- und Ziel-Knoten ermitteln für Farbschema
  const sourceNode = useMemo(() => nodes?.find(n => n.id === source), [nodes, source]);
  const targetNode = useMemo(() => nodes?.find(n => n.id === target), [nodes, target]);

  const sourceColor = useMemo(() => getNodeCardColor(sourceNode), [sourceNode]);
  const targetColor = useMemo(() => getNodeCardColor(targetNode), [targetNode]);

  // Benutzerdefinierte Farbe (falls manuell festgelegt)
  const customColor = data?.customColor || null;
  const edgeRoutingMode = data?.edgeRoutingMode || 'n8n';

  // Routing berechnen: Standard n8n-Kurve oder Option Smart-Umgehung
  const routing = useMemo(() => {
    return calculateSmartEdgeRouting({
      edgeId: id,
      sourceX,
      sourceY,
      targetX,
      targetY,
      sourcePosition,
      targetPosition,
      sourceNodeId: source,
      targetNodeId: target,
      nodes,
      edges,
      mode: edgeRoutingMode
    });
  }, [id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, source, target, nodes, edges, edgeRoutingMode]);

  const gradientId = `edge-grad-${id}`;
  const markerId = `edge-arrow-${id}`;

  const handleDelete = (e) => {
    e.stopPropagation();
    data?.onDeleteEdge?.(id);
  };

  const handleSelectColor = (color) => {
    data?.onUpdateEdgeColor?.(id, color);
    setShowColorPicker(false);
  };

  const handleResetColor = () => {
    data?.onUpdateEdgeColor?.(id, null);
    setShowColorPicker(false);
  };

  // Effektive Strichfarbe: Benutzerdefiniert oder 50/50 SVG Gradient
  const effectiveStroke = customColor
    ? customColor
    : `url(#${gradientId})`;

  const isVisiblePill = isHovered || selected || showColorPicker;

  return (
    <>
      <svg className="overflow-visible absolute pointer-events-none">
        <defs>
          {/* 50/50 Farbverlauf: Halb Start-Card (0-48%), 4% weiche Verschmelzung (48-52%), Halb End-Card (52-100%) */}
          <linearGradient
            id={gradientId}
            gradientUnits="userSpaceOnUse"
            x1={sourceX}
            y1={sourceY}
            x2={targetX}
            y2={targetY}
          >
            <stop offset="0%" stopColor={sourceColor} />
            <stop offset="48%" stopColor={sourceColor} />
            <stop offset="52%" stopColor={targetColor} />
            <stop offset="100%" stopColor={targetColor} />
          </linearGradient>

          {/* Dynamische Pfeilspitze in der Zielfarbe oder benutzerdefinierten Farbe */}
          <marker
            id={markerId}
            viewBox="0 0 10 10"
            refX="6"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto-start-reverse"
          >
            <path
              d="M 0 1.5 L 8 5 L 0 8.5 z"
              fill={customColor || targetColor}
            />
          </marker>
        </defs>
      </svg>

      {/* Unsichtbare Hit-Area für flüssiges Hovern */}
      <path
        d={routing.path}
        fill="none"
        stroke="transparent"
        strokeWidth={22}
        className="cursor-pointer"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => !showColorPicker && setIsHovered(false)}
      />

      <BaseEdge
        id={id}
        path={routing.path}
        markerEnd={`url(#${markerId})`}
        style={{
          ...style,
          stroke: selected ? '#f43f5e' : effectiveStroke,
          strokeWidth: selected ? 3.5 : (isHovered ? 2.8 : 2),
          transition: 'stroke-width 0.15s ease, stroke 0.2s ease',
          filter: selected
            ? 'drop-shadow(0 0 6px rgba(244, 63, 94, 0.6))'
            : (isHovered ? 'drop-shadow(0 0 4px rgba(255,255,255,0.4))' : 'none')
        }}
        interactionWidth={24}
      />

      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${routing.labelX}px,${routing.labelY}px)`,
            pointerEvents: isVisiblePill ? 'all' : 'none'
          }}
          className="nodrag nopan z-30 transition-all duration-200"
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => {
            if (!showColorPicker) setIsHovered(false);
          }}
        >
          {/* Quick-Action Badge: Nur sichtbar bei Hover oder Selektion */}
          <div
            className={`flex items-center gap-1 bg-[#12131d]/95 backdrop-blur-md border border-[#2a2d3d] p-0.5 rounded-full shadow-xl transition-all duration-200 ${
              isVisiblePill
                ? 'opacity-100 scale-100 pointer-events-auto'
                : 'opacity-0 scale-75 pointer-events-none'
            }`}
          >
            {/* Farbwähler Button mit Farb-Vorschau */}
            <div className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowColorPicker(!showColorPicker);
                }}
                title={t('workflows.edges.adjustColorTooltip')}
                className="w-5 h-5 rounded-full flex items-center justify-center transition-all hover:scale-110 p-0.5"
                style={{
                  background: customColor
                    ? customColor
                    : `linear-gradient(135deg, ${sourceColor} 0%, ${targetColor} 100%)`
                }}
              >
                <Palette className="w-2.5 h-2.5 text-white drop-shadow stroke-[2.5]" />
              </button>

              {/* Farbwahl Popover */}
              {showColorPicker && (
                <div
                  className="absolute bottom-7 left-1/2 -translate-x-1/2 bg-[#161724] border border-[#2d3042] rounded-xl p-2.5 shadow-2xl z-50 min-w-[190px] space-y-2 select-none"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between pb-1 border-b border-[#282b3d]">
                    <span className="text-[10px] font-semibold text-gray-200">
                      {t('workflows.edges.colorHeading')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowColorPicker(false)}
                      className="text-gray-400 hover:text-white"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Presets */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {COLOR_PRESET_DEFS.map((p) => (
                      <button
                        key={p.value}
                        type="button"
                        onClick={() => handleSelectColor(p.value)}
                        title={t(`workflows.edges.presets.${p.key}`)}
                        className={`w-6 h-6 rounded-md transition-transform hover:scale-115 border ${
                          customColor === p.value ? 'ring-2 ring-white scale-110 border-white' : 'border-transparent'
                        }`}
                        style={{ backgroundColor: p.value }}
                      />
                    ))}
                  </div>

                  {/* Freie Farbe & 50/50 Reset */}
                  <div className="flex items-center justify-between pt-1 border-t border-[#282b3d] gap-2">
                    <label className="flex items-center gap-1.5 cursor-pointer text-[10px] text-gray-300 hover:text-white">
                      <input
                        type="color"
                        value={customColor || targetColor}
                        onChange={(e) => handleSelectColor(e.target.value)}
                        className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                      />
                      <span>{t('workflows.edges.customColor')}</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleResetColor}
                      title={t('workflows.edges.resetColorTooltip')}
                      className="flex items-center gap-1 text-[10px] text-purple-300 hover:text-white hover:bg-purple-900/40 px-1.5 py-0.5 rounded transition-colors"
                    >
                      <RotateCcw className="w-2.5 h-2.5" />
                      <span>{t('workflows.edges.autoResetBtn')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Löschen Button */}
            <button
              type="button"
              onClick={handleDelete}
              title={t('workflows.edges.deleteEdgeTooltip')}
              className="w-5 h-5 rounded-full flex items-center justify-center transition-all bg-transparent text-gray-400 hover:text-white hover:bg-rose-600"
            >
              <X className="w-3 h-3 stroke-[2.5]" />
            </button>
          </div>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
