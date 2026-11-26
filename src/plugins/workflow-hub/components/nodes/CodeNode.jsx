import React from 'react';
import BaseWorkflowNode from './BaseWorkflowNode';
import { Code2 } from 'lucide-react';
import { useTranslation } from '../../../../context/I18nContext';

export default function CodeNode({ data, selected }) {
  const { t } = useTranslation();
  const codePreview = data?.code 
    ? (data.code.length > 50 ? data.code.slice(0, 47) + '...' : data.code)
    : 'return input;';

  return (
    <BaseWorkflowNode
      selected={selected}
      title={data?.label || t('workflows.nodes.code.defaultTitle')}
      subtitle={t('workflows.nodes.code.subtitle')}
      icon={Code2}
      colorGradient="from-yellow-600 to-amber-700"
      borderColor="border-yellow-500/40"
      status={data?.status}
      hasInput={true}
      hasOutput={true}
    >
      <div className="bg-[#0b0c10] p-1.5 rounded border border-gray-800 text-[11px] font-mono text-yellow-300/80 truncate">
        {codePreview}
      </div>
    </BaseWorkflowNode>
  );
}
