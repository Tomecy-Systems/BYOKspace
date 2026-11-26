import React from 'react';
import BaseWorkflowNode from './BaseWorkflowNode';
import { Globe } from 'lucide-react';
import { useTranslation } from '../../../../context/I18nContext';

export default function HttpNode({ data, selected }) {
  const { t } = useTranslation();
  const method = (data?.method || 'GET').toUpperCase();
  const url = data?.url || 'https://api.example.com';

  const methodColors = {
    GET: 'bg-blue-900/60 text-blue-300 border-blue-700',
    POST: 'bg-emerald-900/60 text-emerald-300 border-emerald-700',
    PUT: 'bg-amber-900/60 text-amber-300 border-amber-700',
    DELETE: 'bg-red-900/60 text-red-300 border-red-700'
  };

  return (
    <BaseWorkflowNode
      selected={selected}
      title={data?.label || t('workflows.nodes.http.defaultTitle')}
      subtitle={t('workflows.nodes.http.subtitle')}
      icon={Globe}
      colorGradient="from-cyan-600 to-blue-700"
      borderColor="border-cyan-500/40"
      status={data?.status}
      hasInput={true}
      hasOutput={true}
    >
      <div className="flex items-center gap-2 bg-[#0b0c10] p-1.5 rounded border border-gray-800 text-[11px]">
        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${methodColors[method] || methodColors.GET}`}>
          {method}
        </span>
        <span className="font-mono text-gray-300 truncate max-w-[140px]" title={url}>
          {url}
        </span>
      </div>
    </BaseWorkflowNode>
  );
}
