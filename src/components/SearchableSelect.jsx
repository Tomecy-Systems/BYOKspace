import React, { useState, useRef, useEffect, useMemo } from 'react';
import { Search, ChevronDown, Check, X } from 'lucide-react';
import { useTranslation } from '../context/I18nContext';
import { useApp } from '../context/AppContext';
import { isFreeModel } from '../utils/api';

/**
 * SearchableSelect
 * 
 * Reusable dropdown component with integrated search filter.
 * Automatically activates search when options count > threshold (default 10)
 * or when explicitly enabled with searchable={true}.
 * 
 * Options format:
 * - Array of strings: ['Option A', 'Option B']
 * - Array of objects: [{ value: 'a', label: 'Option A', sublabel: 'Detail', badge: '★' }]
 *   (Also automatically supports { id, name, desc } shapes)
 */
export default function SearchableSelect({
  value,
  onChange,
  options = [],
  placeholder,
  searchPlaceholder,
  searchThreshold = 10,
  searchable, // boolean override: if undefined, auto-detects options.length > searchThreshold
  className = 'w-full',
  buttonClassName = '',
  dropdownClassName = '',
  colorTheme = 'indigo', // 'indigo' | 'emerald' | 'cyan' | 'violet' | 'amber' | 'blue'
  disabled = false,
  direction = 'auto', // 'auto' | 'up' | 'down'
  align = 'left', // 'left' | 'right'
  showPrice = false
}) {
  const { t } = useTranslation();
  let freeModelsOnly = false;
  let toggleFreeModelsOnly = () => {};
  try {
    const appCtx = useApp();
    freeModelsOnly = Boolean(appCtx?.freeModelsOnly);
    toggleFreeModelsOnly = appCtx?.toggleFreeModelsOnly || (() => {});
  } catch {}
  const effectivePlaceholder = placeholder ?? t('common.select.placeholder');
  const effectiveSearchPlaceholder = searchPlaceholder ?? t('common.select.searchPlaceholder');
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [openUpward, setOpenUpward] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);

  const containerRef = useRef(null);
  const searchInputRef = useRef(null);
  const listRef = useRef(null);

  // Normalize options into a uniform array of objects: { value, label, sublabel, badge, icon, disabled }
  const normalizedOptions = useMemo(() => {
    if (!Array.isArray(options)) return [];
    return options.map(item => {
      if (typeof item === 'string' || typeof item === 'number') {
        return {
          value: String(item),
          label: String(item),
          sublabel: '',
          raw: item
        };
      }
      if (item && typeof item === 'object') {
        const val = item.value !== undefined ? item.value : (item.id !== undefined ? item.id : '');
        const lbl = item.label !== undefined ? item.label : (item.name !== undefined ? item.name : String(val));
        const sub = item.sublabel !== undefined ? item.sublabel : (item.desc || item.description || (item.lang ? `(${item.lang})` : ''));
        const badge = item.badge !== undefined ? item.badge : (item.default ? '★' : '');
        const pricing = item.pricing || item.raw?.pricing || null;
        return {
          value: String(val),
          label: String(lbl),
          sublabel: String(sub),
          badge: badge ? String(badge) : '',
          icon: item.icon || null,
          disabled: Boolean(item.disabled),
          pricing,
          raw: item
        };
      }
      return { value: '', label: '', sublabel: '', raw: item };
    });
  }, [options]);

  // Determine if pricing should be shown
  const hasAnyPricing = useMemo(() => {
    return normalizedOptions.some(opt => {
      const p = opt.pricing || opt.raw?.pricing;
      return Boolean(p && (p.input || p.output || p.credits));
    });
  }, [normalizedOptions]);

  const hasPricingData = useMemo(() => {
    return normalizedOptions.some(opt => {
      const p = opt.pricing || opt.raw?.pricing;
      return Boolean(p && (p.input || p.output || p.credits || p.summary));
    });
  }, [normalizedOptions]);

  const shouldShowPricing = Boolean(showPrice || hasAnyPricing);

  // Determine if search should be shown
  const isSearchEnabled = useMemo(() => {
    if (typeof searchable === 'boolean') return searchable;
    return normalizedOptions.length > searchThreshold;
  }, [searchable, normalizedOptions.length, searchThreshold]);

  // Free-only filter (only applies when the provider exposes pricing data)
  const visibleOptions = useMemo(() => {
    if (!freeModelsOnly || !hasPricingData) return normalizedOptions;
    return normalizedOptions.filter(opt => isFreeModel(opt));
  }, [normalizedOptions, freeModelsOnly, hasPricingData]);

  // Filter options based on search query
  const filteredOptions = useMemo(() => {
    if (!search.trim()) return visibleOptions;
    const query = search.trim().toLowerCase();
    return visibleOptions.filter(opt => {
      const labelMatch = (opt.label || '').toLowerCase().includes(query);
      const valueMatch = (opt.value || '').toLowerCase().includes(query);
      const sublabelMatch = (opt.sublabel || '').toLowerCase().includes(query);
      return labelMatch || valueMatch || sublabelMatch;
    });
  }, [visibleOptions, search]);

  // Selected item object
  const selectedItem = useMemo(() => {
    const currentValStr = value !== undefined && value !== null ? String(value) : '';
    return normalizedOptions.find(o => o.value === currentValStr) || null;
  }, [normalizedOptions, value]);

  // Formatted pricing string for trigger button
  const selectedPricingText = useMemo(() => {
    if (!shouldShowPricing) return null;
    if (!selectedItem || !selectedItem.value) return null;
    const p = selectedItem.pricing || selectedItem.raw?.pricing;
    const inPrice = p?.input || null;
    const outPrice = p?.output || null;
    const credits = p?.credits || null;

    const inPart = inPrice ? `In: ${inPrice}` : 'In: -';
    const outPart = outPrice ? `Out: ${outPrice}` : 'Out: -';
    const credPart = credits ? ` • ${credits}` : '';

    return `${inPart} / ${outPart}${credPart}`;
  }, [shouldShowPricing, selectedItem]);

  // Positioning logic for auto opening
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
        setOpenUpward(spaceBelow < 280 && spaceAbove > spaceBelow);
      }
    }
  }, [isOpen, direction]);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(event) {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearch('');
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      if (isSearchEnabled) {
        setTimeout(() => {
          searchInputRef.current?.focus();
        }, 40);
      }
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, isSearchEnabled]);

  // Reset highlight index when filtered list changes or closes
  useEffect(() => {
    setHighlightedIndex(-1);
  }, [search, isOpen]);

  // Keyboard navigation
  const handleKeyDown = (e) => {
    if (disabled) return;

    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setSearch('');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex(prev => {
        const next = prev + 1;
        return next >= filteredOptions.length ? 0 : next;
      });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex(prev => {
        const next = prev - 1;
        return next < 0 ? Math.max(0, filteredOptions.length - 1) : next;
      });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (highlightedIndex >= 0 && highlightedIndex < filteredOptions.length) {
        const target = filteredOptions[highlightedIndex];
        if (!target.disabled) {
          onChange(target.raw?.value !== undefined ? target.raw.value : (target.raw?.id !== undefined ? target.raw.id : target.value));
          setIsOpen(false);
          setSearch('');
        }
      }
    }
  };

  // Scroll highlighted item into view
  useEffect(() => {
    if (highlightedIndex >= 0 && listRef.current) {
      const items = listRef.current.querySelectorAll('[data-select-item]');
      if (items[highlightedIndex]) {
        items[highlightedIndex].scrollIntoView({ block: 'nearest' });
      }
    }
  }, [highlightedIndex]);

  // Color theme classes
  const themeStyles = {
    indigo: {
      borderFocus: 'focus:border-indigo-500',
      activeItem: 'bg-indigo-600/20 text-indigo-300 border-indigo-500',
      highlightItem: 'bg-indigo-500/15',
      checkIcon: 'text-indigo-400',
      searchFocus: 'focus:border-indigo-500',
      badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
    },
    emerald: {
      borderFocus: 'focus:border-emerald-500',
      activeItem: 'bg-emerald-600/20 text-emerald-300 border-emerald-500',
      highlightItem: 'bg-emerald-500/15',
      checkIcon: 'text-emerald-400',
      searchFocus: 'focus:border-emerald-500',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
    },
    cyan: {
      borderFocus: 'focus:border-cyan-500',
      activeItem: 'bg-cyan-600/20 text-cyan-300 border-cyan-500',
      highlightItem: 'bg-cyan-500/15',
      checkIcon: 'text-cyan-400',
      searchFocus: 'focus:border-cyan-500',
      badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
    },
    violet: {
      borderFocus: 'focus:border-violet-500',
      activeItem: 'bg-violet-600/20 text-violet-300 border-violet-500',
      highlightItem: 'bg-violet-500/15',
      checkIcon: 'text-violet-400',
      searchFocus: 'focus:border-violet-500',
      badge: 'bg-violet-500/20 text-violet-300 border-violet-500/40'
    },
    amber: {
      borderFocus: 'focus:border-amber-500',
      activeItem: 'bg-amber-600/20 text-amber-300 border-amber-500',
      highlightItem: 'bg-amber-500/15',
      checkIcon: 'text-amber-400',
      searchFocus: 'focus:border-amber-500',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40'
    },
    blue: {
      borderFocus: 'focus:border-blue-500',
      activeItem: 'bg-blue-600/20 text-blue-300 border-blue-500',
      highlightItem: 'bg-blue-500/15',
      checkIcon: 'text-blue-400',
      searchFocus: 'focus:border-blue-500',
      badge: 'bg-blue-500/20 text-blue-300 border-blue-500/40'
    }
  }[colorTheme] || {
    borderFocus: 'focus:border-indigo-500',
    activeItem: 'bg-indigo-600/20 text-indigo-300 border-indigo-500',
    highlightItem: 'bg-indigo-500/15',
    checkIcon: 'text-indigo-400',
    searchFocus: 'focus:border-indigo-500',
    badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
  };

  const handleSelect = (item) => {
    if (item.disabled) return;
    const returnVal = item.raw?.value !== undefined ? item.raw.value : (item.raw?.id !== undefined ? item.raw.id : item.value);
    onChange(returnVal);
    setIsOpen(false);
    setSearch('');
  };

  return (
    <div className={`relative ${className}`} ref={containerRef} onKeyDown={handleKeyDown}>
      {/* Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full px-2.5 py-1.5 rounded-lg bg-ide-subpanel border border-ide-border text-xs text-left flex items-center justify-between gap-2 transition-colors ${
          disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:border-gray-500'
        } ${isOpen ? themeStyles.borderFocus : ''} ${buttonClassName}`}
      >
        <span className="truncate flex-1 text-gray-200">
          {selectedItem ? (
            <span className="flex items-center gap-1.5 truncate">
              {selectedItem.icon && <span className="shrink-0">{selectedItem.icon}</span>}
              <span className="truncate">{selectedItem.label}</span>
              {selectedItem.badge && (
                <span className={`text-[10px] px-1 py-0.2 rounded border font-semibold shrink-0 ${themeStyles.badge}`}>
                  {selectedItem.badge}
                </span>
              )}
              {selectedPricingText && (
                <span className="shrink-0 text-[10px] font-mono text-gray-400 font-normal ml-0.5 px-1 py-0.2 rounded bg-ide-card/60 border border-ide-border/40">
                  {selectedPricingText}
                </span>
              )}
            </span>
          ) : (
            <span className="text-gray-500">{effectivePlaceholder}</span>
          )}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-gray-400 shrink-0 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div
          className={`absolute z-[120] ${
            openUpward ? 'bottom-full mb-1' : 'top-full mt-1'
          } ${
            align === 'right' ? 'right-0' : 'left-0'
          } min-w-full w-max max-w-[92vw] sm:max-w-md rounded-xl bg-ide-panel/95 backdrop-blur-md border border-ide-border shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-100 ${dropdownClassName}`}
        >
          {/* Integrated Search Input (only when > threshold or searchable enabled) */}
          {isSearchEnabled && (
            <div className="p-2 border-b border-ide-border/60 bg-ide-subpanel/90 sticky top-0 z-10">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={`${effectiveSearchPlaceholder} ${t('common.select.optionsCountSuffix', { count: normalizedOptions.length })}`}
                  className={`w-full bg-ide-card border border-ide-border/80 rounded-lg pl-8 pr-7 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none transition-colors ${themeStyles.searchFocus}`}
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      searchInputRef.current?.focus();
                    }}
                    className="absolute right-2 text-gray-400 hover:text-white p-0.5 rounded transition-colors"
                    title={t('common.select.clearSearchTooltip')}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
              {search.trim() ? (
                <div className="flex justify-between items-center px-1 pt-1.5 text-[10px] text-gray-400 font-mono">
                  <span>{t('common.select.matchesCount', { count: filteredOptions.length })}</span>
                  {shouldShowPricing ? (
                    <div className="flex items-center gap-2.5 text-right shrink-0">
                      <span className="w-14 text-right text-blue-300/80">In / 1M</span>
                      <span className="w-14 text-right text-emerald-300/80">Out / 1M</span>
                    </div>
                  ) : (
                    <span className="opacity-70">{t('common.select.ofTotal', { total: normalizedOptions.length })}</span>
                  )}
                </div>
              ) : shouldShowPricing ? (
                <div className="flex justify-end items-center px-1 pt-1 text-[10px] text-gray-400 font-mono">
                  <div className="flex items-center gap-2.5 text-right shrink-0">
                    <span className="w-14 text-right text-blue-300/80">In / 1M</span>
                    <span className="w-14 text-right text-emerald-300/80">Out / 1M</span>
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* Free-only filter (only when pricing metadata is available) */}
          {hasPricingData && (
            <label
              className="flex items-center gap-1.5 px-3 py-1.5 border-b border-ide-border/60 bg-ide-subpanel/90 text-[10px] text-gray-400 hover:text-white cursor-pointer select-none transition-colors"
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
            </label>
          )}

          {/* Options list */}
          <div
            ref={listRef}
            className="overflow-y-auto max-h-56 divide-y divide-ide-border/20 py-1"
          >
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-gray-400">
                {search.trim()
                  ? t('common.select.noMatchesFor', { query: search })
                  : (freeModelsOnly && visibleOptions.length === 0
                    ? t('common.modelSelect.noFreeModels')
                    : t('common.select.noOptions'))}
              </div>
            ) : (
              filteredOptions.map((opt, idx) => {
                const isSelected = selectedItem && selectedItem.value === opt.value;
                const isHighlighted = highlightedIndex === idx;

                return (
                  <button
                    key={`${opt.value}-${idx}`}
                    data-select-item
                    type="button"
                    disabled={opt.disabled}
                    onClick={() => handleSelect(opt)}
                    className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors group ${
                      opt.disabled ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                    } ${
                      isSelected
                        ? `${themeStyles.activeItem} font-medium border-l-2`
                        : isHighlighted
                        ? `${themeStyles.highlightItem} text-white`
                        : 'text-gray-300 hover:bg-ide-card/80 hover:text-white'
                    }`}
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                        <span className="text-xs text-white truncate font-medium">
                          {opt.label}
                        </span>
                        {opt.badge && (
                          <span className={`text-[10px] px-1 py-0.2 rounded border font-semibold shrink-0 ${themeStyles.badge}`}>
                            {opt.badge}
                          </span>
                        )}
                        {isSelected && (
                          <Check className={`w-3.5 h-3.5 shrink-0 ${themeStyles.checkIcon}`} />
                        )}
                      </div>
                      {opt.sublabel && (
                        <p className="text-[10px] text-gray-400 truncate mt-0.5">
                          {opt.sublabel}
                        </p>
                      )}
                    </div>

                    {shouldShowPricing && (
                      <div className="flex items-center gap-2.5 shrink-0 text-[10px] font-mono">
                        <span className="w-14 text-right text-blue-300/90 truncate" title="Input Preis">
                          {(opt.pricing?.input || opt.raw?.pricing?.input) ? (opt.pricing?.input || opt.raw?.pricing?.input) : '-'}
                        </span>
                        <span className="w-14 text-right text-emerald-300 font-semibold truncate" title="Output Preis">
                          {(opt.pricing?.output || opt.raw?.pricing?.output) ? (opt.pricing?.output || opt.raw?.pricing?.output) : '-'}
                        </span>
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
