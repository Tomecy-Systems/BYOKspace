import React from 'react';
import { Brain, ChevronRight } from 'lucide-react';
import { useTranslation } from '../context/I18nContext';

export default function ReasoningBlock({ text, isStreaming = false }) {
  const { t } = useTranslation();
  const reasoning = typeof text === 'string' ? text.trim() : '';

  if (!reasoning) return null;

  return (
    <details className="group/reasoning mb-2 rounded-lg border border-ide-border/70 bg-ide-card/50 overflow-hidden select-none">
      <summary className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] font-medium text-gray-400 hover:text-gray-200 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
        <Brain className={`w-3 h-3 text-purple-400/80 ${isStreaming ? 'animate-pulse' : ''}`} />
        <span>{isStreaming ? t('chat.reasoning.active') : t('chat.reasoning.title')}</span>
        <span className="text-gray-500 font-mono">({reasoning.length.toLocaleString()})</span>
        <ChevronRight className="w-3 h-3 ml-auto transition-transform group-open/reasoning:rotate-90" />
      </summary>
      <div className="px-2.5 pb-2 pt-1 border-t border-ide-border/50">
        <pre className="whitespace-pre-wrap break-words text-[10.5px] leading-relaxed text-gray-500 font-sans max-h-64 overflow-y-auto select-text">
          {reasoning}
        </pre>
      </div>
    </details>
  );
}
