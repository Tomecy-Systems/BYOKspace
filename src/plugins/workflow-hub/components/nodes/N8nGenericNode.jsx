import React from 'react';
import BaseWorkflowNode from './BaseWorkflowNode';
import { Layers, Puzzle } from 'lucide-react';
import { useTranslation } from '../../../../context/I18nContext';

export default function N8nGenericNode({ data, selected }) {
  const { t } = useTranslation();
  const n8nType = data?.n8nType || 'n8n.node';
  const cleanType = n8nType.replace('n8n-nodes-base.', '');

  return (
    <BaseWorkflowNode
      selected={selected}
      title={data?.label || cleanType}
      subtitle={`n8n: ${cleanType}`}
      icon={Layers}
      colorGradient="from-slate-700 to-gray-800"
      borderColor="border-gray-600/40"
      status={data?.status}
      hasInput={true}
      hasOutput={true}
    >
      <div className="flex items-center gap-1.5 bg-[#0b0c10] p-1.5 rounded border border-gray-800 text-[10px] text-gray-400 font-mono">
        <Puzzle className="w-3 h-3 text-emerald-400 shrink-0" />
        <span className="truncate">{t('workflows.nodes.n8nGeneric.paramsSaved')}</span>
      </div>
    </BaseWorkflowNode>
  );
}
