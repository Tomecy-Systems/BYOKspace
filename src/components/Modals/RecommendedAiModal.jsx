import React, { useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { useTranslation } from '../../context/I18nContext';
import { X, Sparkles, ExternalLink } from 'lucide-react';

export const RECOMMENDED_AI_APIS = [
  {
    id: 'kie-ai',
    name: 'All.in-one-AI API',
    url: 'https://kie.ai?ref=486c472e401be5d23e1bcc817a9cbc33'
  }
];

export default function RecommendedAiModal() {
  const { t } = useTranslation();
  const { isRecommendedAiOpen, setIsRecommendedAiOpen } = useApp();

  useEffect(() => {
    if (!isRecommendedAiOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setIsRecommendedAiOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isRecommendedAiOpen, setIsRecommendedAiOpen]);

  if (!isRecommendedAiOpen) return null;

  return (
    <div
      onClick={() => setIsRecommendedAiOpen(false)}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-ide-panel border border-ide-border rounded-2xl w-full max-w-lg max-h-[85vh] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-4 border-b border-ide-border flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-purple-600/20 border border-purple-500/30 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-purple-400" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">{t('settings.recommendedAiModal.title')}</h2>
              <p className="text-[11px] text-gray-400">
                {t('settings.recommendedAiModal.subtitle')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsRecommendedAiOpen(false)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-ide-card transition-colors"
            title={t('settings.recommendedAiModal.closeTooltip')}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto space-y-2.5">
          {RECOMMENDED_AI_APIS.map((item) => (
            <div
              key={item.id}
              className="p-3.5 rounded-xl bg-ide-card border border-ide-border hover:border-purple-500/50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white">{item.name}</div>
              </div>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-sm transition-colors flex-shrink-0"
              >
                <span>{t('settings.recommendedAiModal.openWebsite')}</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-3 bg-ide-subpanel border-t border-ide-border flex items-center justify-end flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsRecommendedAiOpen(false)}
            className="px-4 py-1.5 rounded-lg bg-ide-accent hover:bg-ide-accentHover text-white text-xs font-semibold shadow-md transition-colors"
          >
            {t('common.actions.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
