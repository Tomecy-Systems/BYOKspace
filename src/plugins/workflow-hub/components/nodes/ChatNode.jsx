import React from 'react';
import BaseWorkflowNode from './BaseWorkflowNode';
import { Send, ArrowDownLeft } from 'lucide-react';
import { useTranslation } from '../../../../context/I18nContext';

export default function ChatNode({ data, selected }) {
  const { t } = useTranslation();
  const mode = data?.mode || 'send'; // 'send' | 'input'
  const isSend = mode === 'send';
  const Icon = isSend ? Send : ArrowDownLeft;

  return (
    <BaseWorkflowNode
      selected={selected}
      title={data?.label || t(isSend ? 'workflows.nodes.chat.sendTitle' : 'workflows.nodes.chat.inputTitle')}
      subtitle={t(isSend ? 'workflows.nodes.chat.sendSubtitle' : 'workflows.nodes.chat.inputSubtitle')}
      icon={Icon}
      colorGradient={isSend ? 'from-purple-600 to-indigo-600' : 'from-blue-600 to-indigo-600'}
      borderColor={isSend ? 'border-purple-500/40' : 'border-blue-500/40'}
      status={data?.status}
      hasInput={true}
      hasOutput={true}
    >
      <div className="bg-[#0b0c10] p-1.5 rounded border border-gray-800 text-[11px] text-gray-300 truncate font-sans">
        <span className="text-purple-400 font-semibold mr-1">{data?.sender || t('workflows.nodes.chat.defaultSender')}:</span>
        <span>{data?.template || data?.prompt || '{{input}}'}</span>
      </div>
    </BaseWorkflowNode>
  );
}
