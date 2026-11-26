import React, { useState, useRef, useEffect } from 'react';
import { Globe, Check, ChevronDown } from 'lucide-react';
import { useTranslation } from '../context/I18nContext';

export default function LanguageSelector({ variant = 'compact' }) {
  const { language, languages, setLanguage, t } = useTranslation();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const activeLang = languages.find(l => l.code === language) || languages[0];

  if (variant === 'settings') {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {languages.map(lang => {
          const isSelected = lang.code === language;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => setLanguage(lang.code)}
              title={t('settings.language.selectOption', { language: lang.nativeName })}
              className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-left transition-all ${
                isSelected
                  ? 'bg-purple-600/20 border-purple-500/60 text-white shadow-sm'
                  : 'bg-ide-subpanel border-ide-border text-gray-300 hover:bg-ide-card hover:text-white'
              }`}
            >
              <div>
                <div className="text-xs font-semibold flex items-center gap-1.5">
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-black/30 text-purple-300 border border-purple-500/20">
                    {lang.shortLabel}
                  </span>
                  <span>{lang.nativeName}</span>
                </div>
                <div className="text-[10px] text-gray-400 mt-0.5">
                  {t(`common.languages.${lang.code}`)}
                </div>
              </div>
              {isSelected && <Check className="w-3.5 h-3.5 text-purple-400 shrink-0" />}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(prev => !prev)}
        className="flex items-center gap-1.5 px-2 py-1 rounded-md text-xs font-medium bg-ide-subpanel text-gray-300 border border-ide-border hover:bg-ide-card hover:text-white transition-colors"
        title={t('header.languageTooltip')}
        aria-label={t('header.languageTooltip')}
        aria-expanded={open}
      >
        <Globe className="w-3.5 h-3.5 text-purple-400" />
        <span className="font-mono text-[11px]">{activeLang.shortLabel}</span>
        <ChevronDown className={`w-3 h-3 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div
          className="absolute right-0 mt-1.5 w-44 rounded-xl bg-ide-panel border border-ide-border shadow-2xl py-1 z-50"
          role="menu"
          aria-label={t('header.languageMenuLabel')}
        >
          <div className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-gray-500 border-b border-ide-border/60">
            {t('header.languageMenuLabel')}
          </div>
          {languages.map(lang => {
            const isSelected = lang.code === language;
            return (
              <button
                key={lang.code}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  setLanguage(lang.code);
                  setOpen(false);
                }}
                title={t('settings.language.selectOption', { language: lang.nativeName })}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-xs transition-colors ${
                  isSelected
                    ? 'bg-purple-600/20 text-white font-medium'
                    : 'text-gray-300 hover:bg-ide-card hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-purple-300 w-5">{lang.shortLabel}</span>
                  <span>{lang.nativeName}</span>
                </span>
                {isSelected && <Check className="w-3.5 h-3.5 text-purple-400" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
