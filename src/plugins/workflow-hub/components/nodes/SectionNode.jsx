import React, { useState } from 'react';
import { NodeResizer, Handle, Position } from '@xyflow/react';
import {
  ChevronDown,
  ChevronRight,
  FolderMinus,
  FolderPlus,
  Palette,
  Trash2,
  Layers,
  Sparkles,
  Lock,
  Unlock
} from 'lucide-react';
import { useTranslation } from '../../../../context/I18nContext';

const SECTION_THEMES = {
  slate: {
    border: 'border-slate-700/60',
    bg: 'bg-slate-900/40',
    headerBg: 'bg-slate-800/60',
    text: 'text-slate-200',
    accent: '#64748b'
  },
  blue: {
    border: 'border-blue-600/50',
    bg: 'bg-blue-950/30',
    headerBg: 'bg-blue-900/50',
    text: 'text-blue-200',
    accent: '#3b82f6'
  },
  emerald: {
    border: 'border-emerald-600/50',
    bg: 'bg-emerald-950/30',
    headerBg: 'bg-emerald-900/50',
    text: 'text-emerald-200',
    accent: '#10b981'
  },
  purple: {
    border: 'border-purple-600/50',
    bg: 'bg-purple-950/30',
    headerBg: 'bg-purple-900/50',
    text: 'text-purple-200',
    accent: '#a855f7'
  },
  amber: {
    border: 'border-amber-600/50',
    bg: 'bg-amber-950/30',
    headerBg: 'bg-amber-900/50',
    text: 'text-amber-200',
    accent: '#f59e0b'
  },
  rose: {
    border: 'border-rose-600/50',
    bg: 'bg-rose-950/30',
    headerBg: 'bg-rose-900/50',
    text: 'text-rose-200',
    accent: '#f43f5e'
  }
};

function parseMarkdownInline(text) {
  if (!text) return null;
  const tokenRegex = /(!?\[[^\]]*\]\([^)]+\)|`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, i) => {
    if (!part) return null;

    // Image: ![alt](url)
    if (part.startsWith('![') && part.includes('](') && part.endsWith(')')) {
      const altMatch = part.match(/!\[([^\]]*)\]/);
      const urlMatch = part.match(/\]\(([^)]+)\)/);
      const alt = altMatch ? altMatch[1] : '';
      const url = urlMatch ? urlMatch[1] : '';
      return (
        <img
          key={i}
          src={url}
          alt={alt}
          className="max-w-full rounded-lg my-1 border border-white/10 shadow-sm"
          loading="lazy"
        />
      );
    }

    // Link: [text](url)
    if (part.startsWith('[') && part.includes('](') && part.endsWith(')')) {
      const textMatch = part.match(/\[([^\]]*)\]/);
      const urlMatch = part.match(/\]\(([^)]+)\)/);
      const linkText = textMatch ? textMatch[1] : part;
      const url = urlMatch ? urlMatch[1] : '#';
      return (
        <a
          key={i}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-purple-400 hover:text-purple-300 underline font-medium cursor-pointer nodrag"
          onClick={(e) => e.stopPropagation()}
        >
          {linkText}
        </a>
      );
    }

    // Inline Code: `code`
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={i}
          className="bg-black/50 text-purple-300 px-1 py-0.5 rounded text-[10px] font-mono border border-purple-500/20"
        >
          {part.slice(1, -1)}
        </code>
      );
    }

    // Bold: **bold**
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={i} className="font-bold text-white">{part.slice(2, -2)}</strong>;
    }

    // Italic: *italic*
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={i} className="italic text-gray-300">{part.slice(1, -1)}</em>;
    }

    return part;
  });
}

function MarkdownViewer({ content }) {
  if (!content) return null;
  const lines = content.split('\n');

  return (
    <div className="text-[11px] leading-relaxed text-gray-300 space-y-1.5 nodrag select-text overflow-y-auto max-h-full pr-1.5">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }

        // Headings
        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={idx} className="text-xs font-bold text-white mt-2 mb-1 flex items-center gap-1.5">
              {parseMarkdownInline(trimmed.slice(4))}
            </h3>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h2 key={idx} className="text-xs font-extrabold text-white mt-2.5 mb-1 pb-0.5 border-b border-white/10 flex items-center gap-1.5">
              {parseMarkdownInline(trimmed.slice(3))}
            </h2>
          );
        }
        if (trimmed.startsWith('# ')) {
          return (
            <h1 key={idx} className="text-sm font-black text-white mt-3 mb-1.5 pb-1 border-b border-white/15">
              {parseMarkdownInline(trimmed.slice(2))}
            </h1>
          );
        }

        // Horizontal Rule
        if (trimmed === '---' || trimmed === '***') {
          return <hr key={idx} className="border-white/10 my-2" />;
        }

        // Bullet list
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1.5">
              <span className="text-purple-400 mt-1 text-[8px] shrink-0">•</span>
              <span className="flex-1">{parseMarkdownInline(trimmed.slice(2))}</span>
            </div>
          );
        }

        // Numbered list
        const numMatch = trimmed.match(/^(\d+)\.\s+(.+)$/);
        if (numMatch) {
          return (
            <div key={idx} className="flex items-start gap-1.5 pl-1">
              <span className="font-mono font-bold text-[10px] text-purple-400 shrink-0">{numMatch[1]}.</span>
              <span className="flex-1">{parseMarkdownInline(numMatch[2])}</span>
            </div>
          );
        }

        // Standard Paragraph
        return (
          <p key={idx} className="m-0 break-words">
            {parseMarkdownInline(line)}
          </p>
        );
      })}
    </div>
  );
}

export default function SectionNode({ id, data, selected }) {
  const { t } = useTranslation();
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);

  const themeKey = data?.color && SECTION_THEMES[data.color] ? data.color : 'slate';
  const theme = SECTION_THEMES[themeKey];
  const isCollapsed = Boolean(data?.isCollapsed);
  const isLocked = Boolean(data?.isLocked);
  const title = data?.label || t('workflows.palette.items.section.nodeLabel');
  const collapsedCount = data?.collapsedChildIds?.length || 0;

  const handleToggle = (e) => {
    e.stopPropagation();
    data?.onToggleCollapse?.(id);
  };

  const handleChangeTheme = (colorKey) => {
    data?.onChangeTheme?.(id, colorKey);
    setShowColorPicker(false);
  };

  const handleTitleChange = (e) => {
    data?.onChangeTitle?.(id, e.target.value);
  };

  return (
    <div
      style={{
        width: isCollapsed ? 320 : (data?.width || 640),
        height: isCollapsed ? 48 : (data?.height || 360)
      }}
      className={`rounded-2xl border-2 transition-all duration-200 relative select-none flex flex-col ${
        theme.border
      } ${theme.bg} ${
        selected ? 'ring-2 ring-purple-500/50 shadow-2xl' : 'shadow-lg'
      }`}
    >
      {/* Target Handle (Left) - Verbindungen bleiben beim Einklappen sichtbar */}
      <Handle
        type="target"
        position={Position.Left}
        id="input"
        style={{ top: 24 }}
        className={`w-3.5 h-3.5 border-2 border-[#12131d] rounded-full transition-all ${
          isCollapsed ? 'bg-purple-400 opacity-100 hover:scale-125' : 'bg-transparent border-transparent opacity-0 pointer-events-none'
        }`}
      />

      {/* Source Handle (Right) - Ausgehende Verbindungen beim Einklappen */}
      <Handle
        type="source"
        position={Position.Right}
        id="output"
        style={{ top: 24 }}
        className={`w-3.5 h-3.5 border-2 border-[#12131d] rounded-full transition-all ${
          isCollapsed ? 'bg-purple-400 opacity-100 hover:scale-125' : 'bg-transparent border-transparent opacity-0 pointer-events-none'
        }`}
      />

      {/* NodeResizer: Nur im ausgeklappten & ungesperrten Zustand skalierbar */}
      {!isCollapsed && !isLocked && (
        <NodeResizer
          minWidth={280}
          minHeight={140}
          isVisible={selected}
          lineClassName="!border-purple-400/80"
          handleClassName="!w-3 !h-3 !bg-purple-500 !border-2 !border-white !rounded-full shadow-md"
          onResize={(evt, params) => {
            data?.onResizeSection?.(id, params.width, params.height);
          }}
        />
      )}

      {/* Header Bar */}
      <div
        className={`px-3 py-2 rounded-t-2xl flex items-center justify-between border-b ${
          theme.border
        } ${theme.headerBg} backdrop-blur-md`}
      >
        {/* Linke Seite: Icon, Titel & Einklapp-Badge */}
        <div className="flex items-center gap-2 flex-1 min-w-0 mr-2">
          {/* Einklappen / Ausklappen Button */}
          <button
            type="button"
            onClick={handleToggle}
            title={isCollapsed ? t('workflows.nodes.section.expandTooltip') : t('workflows.nodes.section.collapseTooltip')}
            className="p-1 rounded-lg bg-black/30 hover:bg-black/50 text-white transition-all hover:scale-105"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4 text-emerald-400 stroke-[2.5]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-300 stroke-[2.5]" />
            )}
          </button>

          {/* Titel editieren */}
          {isEditingTitle ? (
            <input
              type="text"
              autoFocus
              value={title}
              onChange={handleTitleChange}
              onBlur={() => setIsEditingTitle(false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setIsEditingTitle(false);
              }}
              className="bg-black/40 text-white text-xs font-semibold px-2 py-0.5 rounded border border-purple-500/50 focus:outline-none flex-1 max-w-[240px]"
            />
          ) : (
            <span
              onClick={() => setIsEditingTitle(true)}
              title={t('workflows.nodes.section.editTitleTooltip')}
              className={`text-xs font-bold tracking-wide truncate cursor-pointer hover:underline ${theme.text}`}
            >
              {title}
            </span>
          )}

          {/* Badge wenn eingeklappt */}
          {isCollapsed && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-medium border border-emerald-500/30 shrink-0">
              {t('workflows.nodes.section.nodesHidden', { count: collapsedCount })}
            </span>
          )}

          {/* Badge wenn gesperrt */}
          {isLocked && (
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-medium border border-amber-500/30 shrink-0 flex items-center gap-1" title={t('workflows.nodes.section.lockedTooltip')}>
              <Lock className="w-2.5 h-2.5" />
              {t('workflows.nodes.section.lockedBadge')}
            </span>
          )}
        </div>

        {/* Rechte Seite: Farbwahl, Sperren & Löschen */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Sperren / Entsperren Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              data?.onToggleLock?.(id);
            }}
            title={isLocked ? t('workflows.nodes.section.unlockTooltip') : t('workflows.nodes.section.lockTooltip')}
            className={`p-1 rounded-lg transition-colors ${
              isLocked
                ? 'bg-amber-500/25 text-amber-300 hover:bg-amber-500/40 ring-1 ring-amber-500/40'
                : 'text-gray-400 hover:text-white hover:bg-black/20'
            }`}
          >
            {isLocked ? <Lock className="w-3.5 h-3.5 text-amber-300" /> : <Unlock className="w-3.5 h-3.5" />}
          </button>

          {/* Theme Farbwähler */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowColorPicker(!showColorPicker);
              }}
              title={t('workflows.nodes.section.adjustColorTooltip')}
              className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-black/20 transition-colors"
            >
              <Palette className="w-3.5 h-3.5" style={{ color: theme.accent }} />
            </button>

            {showColorPicker && (
              <div
                className="absolute right-0 top-7 bg-[#161724] border border-[#2d3042] rounded-xl p-2 shadow-2xl z-50 flex items-center gap-1.5 select-none"
                onClick={(e) => e.stopPropagation()}
              >
                {Object.entries(SECTION_THEMES).map(([k, themeObj]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleChangeTheme(k)}
                    title={t(`workflows.nodes.section.themes.${k}`)}
                    className={`w-5 h-5 rounded-full transition-transform hover:scale-120 border ${
                      themeKey === k ? 'ring-2 ring-white scale-110 border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: themeObj.accent }}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Sektion löschen */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              data?.onDeleteSection?.(id);
            }}
            title={t('workflows.nodes.section.deleteTooltip')}
            className="p-1 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-black/20 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Ausgeklappter Inhaltsbereich (Hintergrund-Zone) */}
      {!isCollapsed && (
        <div className="flex-1 p-3 flex overflow-hidden min-h-0 relative">
          {data?.content ? (
            <div
              className={`flex flex-col h-full ${
                (data?.width || 640) >= 500
                  ? 'w-[360px] max-w-[420px] shrink-0 bg-black/30 rounded-xl p-3 border border-white/10 shadow-inner backdrop-blur-sm'
                  : 'w-full'
              }`}
            >
              <MarkdownViewer content={data.content} />
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-end pointer-events-none">
              <div className="text-[10px] text-gray-500/60 font-mono tracking-wider uppercase select-none">
                {t('workflows.nodes.section.emptyDropHint')}
              </div>
            </div>
          )}

          {/* Freier Bereich für Nodes bei breiten Containern */}
          {data?.content && (data?.width || 640) >= 500 && (
            <div className="flex-1 flex flex-col justify-end items-end p-2 pointer-events-none">
              <div className="text-[9px] text-gray-500/40 font-mono tracking-wider uppercase select-none">
                {t('workflows.nodes.section.sectionPrefix', { title })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
