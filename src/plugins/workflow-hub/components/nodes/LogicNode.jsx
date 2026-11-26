import React from 'react';
import { Handle, Position } from '@xyflow/react';
import BaseWorkflowNode from './BaseWorkflowNode';
import { GitBranch, Check, X } from 'lucide-react';
import { useTranslation } from '../../../../context/I18nContext';

export default function LogicNode({ data, selected }) {
  const { t } = useTranslation();
  const expression = data?.expression || 'Boolean(input)';

  const customHandles = (
    <div className="absolute -right-3 top-0 bottom-0 flex flex-col justify-around py-4">
      {/* True Handle */}
      <div className="relative flex items-center group">
        <Handle
          type="source"
          position={Position.Right}
          id="true"
          className="w-3.5 h-3.5 bg-emerald-500 border-2 border-[#13141f] rounded-full transition-transform hover:scale-125"
        />
        <span className="absolute right-4 text-[10px] font-bold text-emerald-400 select-none pointer-events-none opacity-80 group-hover:opacity-100">
          {t('workflows.nodes.logic.trueLabel')}
        </span>
      </div>

      {/* False Handle */}
      <div className="relative flex items-center group">
        <Handle
          type="source"
          position={Position.Right}
          id="false"
          className="w-3.5 h-3.5 bg-rose-500 border-2 border-[#13141f] rounded-full transition-transform hover:scale-125"
        />
        <span className="absolute right-4 text-[10px] font-bold text-rose-400 select-none pointer-events-none opacity-80 group-hover:opacity-100">
          {t('workflows.nodes.logic.falseLabel')}
        </span>
      </div>
    </div>
  );

  return (
    <BaseWorkflowNode
      selected={selected}
      title={data?.label || t('workflows.nodes.logic.defaultTitle')}
      subtitle={t('workflows.nodes.logic.subtitle')}
      icon={GitBranch}
      colorGradient="from-indigo-600 to-violet-700"
      borderColor="border-indigo-500/40"
      status={data?.status}
      hasInput={true}
      hasOutput={false}
      customOutputHandles={customHandles}
    >
      <div className="bg-[#0b0c10] p-1.5 rounded border border-gray-800 text-[11px] font-mono text-gray-300 truncate" title={expression}>
        {expression}
      </div>
      <div className="flex justify-between text-[10px] text-gray-400 px-1 pt-0.5">
        <span className="text-emerald-400 font-medium flex items-center gap-0.5">
          <Check className="w-2.5 h-2.5" /> {t('workflows.nodes.logic.trueLabel')}
        </span>
        <span className="text-rose-400 font-medium flex items-center gap-0.5">
          <X className="w-2.5 h-2.5" /> {t('workflows.nodes.logic.falseLabel')}
        </span>
      </div>
    </BaseWorkflowNode>
  );
}
