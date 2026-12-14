import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Check, X, Sparkles, ArrowUpDown, ArrowUp, ArrowDown, ShieldCheck, Eye } from 'lucide-react';
import { useTranslation } from '../context/I18nContext';
import { useApp } from '../context/AppContext';
import { isVisionCapableModel, isFreeModel } from '../utils/api';

/**
 * ModelSelect:
 * - Alphabetically sorted models OR sorted by Input Price ($)
 * - Integrated live search filter
 * - Optional price display column (Input / Output / Credits)
 * - Top 3 recommended models section if recommendations are provided
 * - Keyboard navigation (Escape to close)
 * - Click outside detection
 */
export default function ModelSelect({
  value,
  onChange,
  models = [],
  recommendedModelIds = [], // Top 3 recommended model IDs or keywords for this role
  placeholder,
  title = '',
  badge = '',
  badgeColor = 'text-blue-400',
  className = '',
  buttonClassName = '',
  fontClassName = '',
  align = 'left', // 'left' | 'right'
  direction = 'auto', // 'auto' | 'up' | 'down'
  showPrice = true,
  disabled = false
}) {
  const { t, localeBcp47 } = useTranslation();
  let zeroRetentionOnly = false;
  let freeModelsOnly = false;
  let toggleFreeModelsOnly = () => {};
  try {
    const appCtx = useApp();
    zeroRetentionOnly = Boolean(appCtx?.zeroRetentionOnly);
    freeModelsOnly = Boolean(appCtx?.freeModelsOnly);
    toggleFreeModelsOnly = appCtx?.toggleFreeModelsOnly || (() => {});
  } catch {}
  const effectivePlaceholder = placeholder ?? (
    models.length === 0
      ? (zeroRetentionOnly ? t('common.modelSelect.noZeroRetentionModels') : t('common.modelSelect.noApiConnected'))
      : t('common.modelSelect.placeholder')
  );
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('model'); // 'model' | 'price'
  const [sortOrder, setSortOrder] = useState('asc'); // 'asc' | 'desc'
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  // Detect whether models set has any actual pricing information from API
  const hasAnyPricing = useMemo(() => {
    return showPrice && models.some(m => {
      const p = m?.pricing;
      return Boolean(p && (p.input || p.output || p.credits));
    });
  }, [models, showPrice]);

  const hasPricingData = useMemo(() => {
    return models.some(m => {
      const p = m?.pricing;
      return Boolean(p && (p.input || p.output || p.credits || p.summary));
    });
  }, [models]);

  // Detect whether any model has credits (common in image models)
  const hasAnyCredits = useMemo(() => {
    return showPrice && models.some(m => Boolean(m?.pricing?.credits));
  }, [models, showPrice]);

  const freeModelCount = useMemo(() => models.filter(isFreeModel).length, [models]);

  // Detect whether models set is primarily image models
  const isImageModelSet = useMemo(() => {
    return models.some(m => 
      m?.category === 'image' || 
      m?.pricing?.type === 'image' || 
      (m?.id && (m.id.includes('flux') || m.id.includes('image') || m.id.includes('dall-e') || m.id.includes('sdxl') || m.id.includes('banana') || m.id.includes('seedream')))
    );
  }, [models]);

  // Position detection for auto opening direction
  useEffect(() => {
    if (isOpen) {
      if (direction === 'up') {
        setOpenUpward(true);
      } else if (direction === 'down') {
        setOpenUpward(false);
      } else if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const spaceBelow = window.innerHeight - rect.bottom;
        const spaceAbove = rect.top;
        setOpenUpward(spaceBelow < 380 && spaceAbove > spaceBelow);
      }
    }
  }, [isOpen, direction]);

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      // Focus search input on open
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Close on Escape key
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Helper: Extract numeric price for sorting (works for both chat LLMs and image models)
  const getNumericPrice = (m) => {
    const p = m.pricing || {};
    let val = '';
    if (p.input && p.input !== '-') {
      val = p.input;
    } else if (p.output && p.output !== '-') {
      val = p.output;
    } else if (m.price) {
      val = m.price;
    }
    const match = String(val).match(/[\d.]+/);
    return match ? parseFloat(match[0]) : 999999;
  };

  // Toggle sort handler
  const handleToggleSort = (column) => {
    if (sortBy === column) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortOrder('asc');
    }
  };

  // Free-only filter (only applies when the provider exposes pricing data)
  const visibleModels = useMemo(() => {
    if (!freeModelsOnly || !hasPricingData) return models;
    return models.filter(m => isFreeModel(m));
  }, [models, freeModelsOnly, hasPricingData]);

  // 1. Sort models by Name or by Price
  const sortedModels = useMemo(() => {
    return [...visibleModels].sort((a, b) => {
      if (sortBy === 'price') {
        const priceA = getNumericPrice(a);
        const priceB = getNumericPrice(b);
        if (priceA !== priceB) {
          return sortOrder === 'asc' ? priceA - priceB : priceB - priceA;
        }
      }
      
      // Default / secondary sort: alphabetical
      const nameA = (a.label || a.name || a.id || '').toLowerCase();
      const nameB = (b.label || b.name || b.id || '').toLowerCase();
      const comp = nameA.localeCompare(nameB, localeBcp47, { numeric: true });
      return sortOrder === 'asc' ? comp : -comp;
    });
  }, [models, sortBy, sortOrder, localeBcp47]);

  // 2. Identify top 3 recommended models based on recommendedModelIds / keywords
  const topRecommendations = useMemo(() => {
    if (!recommendedModelIds || recommendedModelIds.length === 0) return [];
    
    const recs = [];
    const usedIds = new Set();

    for (const rec of recommendedModelIds) {
      if (recs.length >= 3) break;
      const recLow = rec.toLowerCase();

      // Look for exact match or model containing the keyword
      const matched = visibleModels.find(m => {
        const id = (m.id || '').toLowerCase();
        const label = (m.label || m.name || '').toLowerCase();
        return (id === recLow || id.includes(recLow) || label.includes(recLow)) && !usedIds.has(m.id);
      });

      if (matched) {
        usedIds.add(matched.id);
        recs.push(matched);
      }
    }

    return recs.slice(0, 3);
  }, [visibleModels, recommendedModelIds]);

  // 3. Filter by search query
  const filteredModels = useMemo(() => {
    if (!search.trim()) return sortedModels;
    const query = search.trim().toLowerCase();
    return sortedModels.filter(m => {
      const id = (m.id || '').toLowerCase();
      const label = (m.label || m.name || '').toLowerCase();
      const desc = (m.description || '').toLowerCase();
      const price = (m.price || '').toLowerCase();
      return id.includes(query) || label.includes(query) || desc.includes(query) || price.includes(query);
    });
  }, [sortedModels, search]);

  const selectedModel = useMemo(() => {
    if (!models || models.length === 0) {
      return { id: '', label: '' };
    }
    return models.find(m => m.id === value) || { id: value, label: value };
  }, [models, value]);

  // Formatted pricing string for the trigger button beside the model
  const selectedPricingText = useMemo(() => {
    if (!showPrice) return null;
    if (!selectedModel?.id && !selectedModel?.label) return null;
    const p = selectedModel?.pricing;

    const inPrice = p?.input || null;
    const outPrice = p?.output || null;
    const credits = p?.credits || null;

    const inPart = inPrice ? `In: ${inPrice}` : 'In: -';
    const outPart = outPrice ? `Out: ${outPrice}` : 'Out: -';
    const credPart = credits ? ` • ${credits}` : '';

    return `${inPart} / ${outPart}${credPart}`;
  }, [showPrice, selectedModel]);

  const renderModelItem = (m, isRecommended = false) => {
    const isSelected = m.id === value;
    const p = m.pricing || {};
    const inputPrice = p.input || null;
    const outputPrice = p.output || null;
    let creditsVal = p.credits || null;
    if (typeof creditsVal === 'string') {
      creditsVal = creditsVal.replace(/\s*cr\b/i, '').trim();
    }
    const hasItemPricing = Boolean(inputPrice || outputPrice || creditsVal);

    return (
      <button
        key={`${isRecommended ? 'rec_' : 'all_'}${m.id}`}
        type="button"
        onClick={() => {
          onChange(m.id);
          setIsOpen(false);
          setSearch('');
        }}
        className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors group ${
          isSelected
            ? 'bg-purple-600/20 text-white font-medium border-l-2 border-purple-500'
            : isRecommended
            ? 'bg-purple-500/5 hover:bg-purple-500/15 text-gray-200'
            : 'text-gray-300 hover:bg-ide-card/80 hover:text-white'
        }`}
      >
        <div className="min-w-0 flex-1 pr-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            {isRecommended && (
              <span className="text-[9px] px-1 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30 font-semibold shrink-0">
                {t('common.modelSelect.topPickBadge')}
              </span>
            )}
            {m.zeroRetention && (
              <span
                className="text-[9px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold shrink-0 inline-flex items-center gap-0.5"
                title={t('common.modelSelect.zdrBadgeTooltip')}
              >
                <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
                <span>ZDR</span>
              </span>
            )}
            {isVisionCapableModel(m) && (
              <span
                className="text-[9px] px-1 py-0.2 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30 font-semibold shrink-0 inline-flex items-center gap-0.5"
                title="Vision"
              >
                <Eye className="w-2.5 h-2.5 text-sky-400" />
              </span>
            )}
            <span className="font-mono text-[11px] truncate text-white">
              {m.label || m.id}
            </span>
            {isSelected && (
              <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            )}
          </div>
          {m.description && (
            <p className="text-[10px] text-gray-400 truncate mt-0.5">
              {m.description}
            </p>
          )}
        </div>

        {/* Multi-column Pricing: shown if showPrice is true */}
        {showPrice && (
          <div className="flex items-center gap-3 shrink-0 text-[10px] font-mono">
            <span
              className="w-16 text-right text-blue-300/90 truncate"
              title={isImageModelSet ? t('common.modelSelect.baseLabel') : t('common.modelSelect.inputPriceTooltip')}
            >
              {inputPrice ? inputPrice : '-'}
            </span>
            <span
              className="w-16 text-right text-emerald-300 font-semibold truncate"
              title={isImageModelSet ? t('common.modelSelect.imagePriceTooltip') : t('common.modelSelect.outputPriceTooltip')}
            >
              {outputPrice ? outputPrice : '-'}
            </span>
            {hasAnyCredits && (
              <span
                className="w-12 text-right text-purple-300 whitespace-nowrap font-medium"
                title={t('common.modelSelect.creditsLabel')}
              >
                {creditsVal ? creditsVal : '-'}
              </span>
            )}
          </div>
        )}
      </button>
    );
  };

  const isFullWidth = (className || '').includes('w-full');

  return (
    <div ref={containerRef} className={`relative ${isFullWidth ? 'w-full block' : 'inline-block max-w-full min-w-0'} text-left ${className}`}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(prev => !prev)}
        className={`flex items-center justify-between gap-1.5 focus:outline-none transition-all select-none ${
          isFullWidth ? 'w-full' : 'max-w-full'
        } ${
          buttonClassName || 'bg-ide-panel hover:bg-ide-card text-white text-xs px-2.5 py-1 rounded-lg border border-ide-border'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
        title={title || (selectedPricingText ? `${selectedModel.label || selectedModel.id} (${selectedPricingText})` : (selectedModel.label || selectedModel.id))}
      >
        <div className="flex items-center gap-1.5 min-w-0 truncate">
          {badge && (
            <span className={`text-[10px] font-bold ${badgeColor} shrink-0`}>
              {badge}
            </span>
          )}
          <span className={`truncate text-xs ${fontClassName || 'font-mono'} text-gray-100`}>
            {selectedModel.label || selectedModel.id || effectivePlaceholder}
          </span>
          {selectedModel?.zeroRetention && (
            <span
              className="text-[9px] px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold shrink-0 inline-flex items-center gap-0.5"
              title={t('common.modelSelect.zdrBadgeTooltip')}
            >
              <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
              <span>ZDR</span>
            </span>
          )}
          {selectedPricingText && (
            <span className="shrink-0 text-[10px] font-mono text-gray-400 font-normal ml-0.5 px-1 py-0.2 rounded bg-ide-card/60 border border-ide-border/40">
              {selectedPricingText}
            </span>
          )}
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {/* Dropdown Menu Modal */}
      {isOpen && (
        <div
          className={`absolute z-[100] ${
            openUpward ? 'bottom-full mb-1.5' : 'mt-1'
          } w-[460px] max-w-[92vw] rounded-xl bg-ide-panel/95 backdrop-blur-md border border-purple-500/30 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
          style={{ maxHeight: '440px' }}
        >
          {/* Header & Search Bar */}
          <div className="p-2 border-b border-ide-border/60 bg-ide-subpanel/80">
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('common.modelSelect.searchPlaceholder')}
                className="w-full bg-ide-card border border-ide-border/80 rounded-lg pl-8 pr-7 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-purple-500 font-mono transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 text-gray-400 hover:text-white p-0.5"
                  title={t('common.modelSelect.clearSearchTooltip')}
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {hasPricingData && (
              <label
                className="flex items-center gap-1.5 mt-1.5 px-1 text-[10px] text-gray-400 hover:text-white cursor-pointer select-none transition-colors"
                title={t('common.modelSelect.freeOnlyTooltip')}
              >
                <input
                  type="checkbox"
                  checked={freeModelsOnly}
                  onChange={(e) => toggleFreeModelsOnly(e.target.checked)}
                  className="w-3 h-3 rounded accent-emerald-500 cursor-pointer"
                />
                <span className="font-medium text-emerald-300">
                  {t('common.modelSelect.freeOnlyLabel')}
                </span>
                <span className="font-mono text-gray-500">({freeModelCount})</span>
              </label>
            )}

            {/* Table Header: Clickable Sort by Model or Input/Generation Price */}
            <div className="flex items-center justify-between mt-2 px-3 py-1 bg-ide-card/50 rounded-lg text-[10px] text-gray-400 font-mono border border-ide-border/30">
              <button
                type="button"
                onClick={() => handleToggleSort('model')}
                className="flex-1 text-left flex items-center gap-1 hover:text-white transition-colors cursor-pointer"
                title={t('common.modelSelect.sortByNameTooltip')}
              >
                <span>{t('common.modelSelect.modelCountLabel', { filtered: filteredModels.length, total: models.length })}</span>
                {sortBy === 'model' ? (
                  sortOrder === 'asc' ? <ArrowUp className="w-2.5 h-2.5 text-purple-400" /> : <ArrowDown className="w-2.5 h-2.5 text-purple-400" />
                ) : (
                  <ArrowUpDown className="w-2.5 h-2.5 text-gray-500 opacity-60" />
                )}
              </button>
              {showPrice && (
                <div className="flex items-center gap-3 shrink-0 text-right">
                  <button
                    type="button"
                    onClick={() => handleToggleSort('price')}
                    className="w-16 text-right flex items-center justify-end gap-0.5 hover:text-blue-200 transition-colors cursor-pointer"
                    title={isImageModelSet ? t('common.modelSelect.sortByImagePriceTooltip') : t('common.modelSelect.sortByInputPriceTooltip')}
                  >
                    <span className={sortBy === 'price' ? 'text-blue-300 font-bold' : 'text-blue-300/80'}>
                      {isImageModelSet ? t('common.modelSelect.baseLabel') : t('common.modelSelect.inputPer1M')}
                    </span>
                    {sortBy === 'price' ? (
                      sortOrder === 'asc' ? <ArrowUp className="w-2.5 h-2.5 text-blue-400" /> : <ArrowDown className="w-2.5 h-2.5 text-blue-400" />
                    ) : (
                      <ArrowUpDown className="w-2.5 h-2.5 text-gray-500 opacity-60" />
                    )}
                  </button>
                  <span className="w-16 text-right text-emerald-300" title={isImageModelSet ? t('common.modelSelect.imagePriceTooltip') : t('common.modelSelect.outputPriceTooltip')}>
                    {isImageModelSet ? t('common.modelSelect.pricePerImage') : t('common.modelSelect.outputPer1M')}
                  </span>
                  {hasAnyCredits && (
                    <span className="w-12 text-right text-purple-300" title={t('common.modelSelect.creditsLabel')}>
                      {t('common.modelSelect.creditsLabel')}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Model Options List */}
          <div className="overflow-y-auto max-h-[300px] divide-y divide-ide-border/20 py-1">
            {/* Top 3 Recommended Models Section (if available and no active search filter) */}
            {!search.trim() && topRecommendations.length > 0 && (
              <div className="pb-1.5 mb-1.5 border-b border-purple-500/30 bg-purple-950/20">
                <div className="px-3 py-1 flex items-center gap-1.5 text-[10px] font-semibold text-amber-300 uppercase tracking-wide">
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>{t('common.modelSelect.recommendedTop3')}</span>
                </div>
                {topRecommendations.map((m) => renderModelItem(m, true))}
              </div>
            )}

            {filteredModels.length === 0 ? (
              <div className="py-5 px-3 text-center space-y-2.5">
                <div className="text-xs text-gray-400">
                  {models.length === 0
                    ? (zeroRetentionOnly ? t('common.modelSelect.noZeroRetentionModels') : t('common.modelSelect.noApiConnected'))
                    : (freeModelsOnly && visibleModels.length === 0)
                      ? t('common.modelSelect.noFreeModels')
                      : t('common.modelSelect.noModelFoundFor', { query: search })}
                </div>
                {search.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      onChange(search.trim());
                      setIsOpen(false);
                      setSearch('');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs shadow-md transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>{t('common.modelSelect.useAsModel', { query: search.trim() })}</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                {filteredModels.map((m) => renderModelItem(m, false))}
                {search.trim() && !filteredModels.some(m => m.id.toLowerCase() === search.trim().toLowerCase()) && (
                  <div className="p-2 border-t border-ide-border/40 bg-purple-950/20 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        onChange(search.trim());
                        setIsOpen(false);
                        setSearch('');
                      }}
                      className="w-full py-1.5 px-2 rounded-lg bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 text-purple-200 font-mono text-xs transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>{t('common.modelSelect.useAsCustomModel', { query: search.trim() })}</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
