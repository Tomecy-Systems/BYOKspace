import React from 'react';
import BaseWorkflowNode from './BaseWorkflowNode';
import { Play, Webhook, Clock, MessageSquare } from 'lucide-react';
import { useTranslation } from '../../../../context/I18nContext';

export default function TriggerNode({ data, selected }) {
  const { t } = useTranslation();
  const triggerType = data?.triggerType || 'manual';

  const icons = {
    manual: Play,
    webhook: Webhook,
    schedule: Clock,
    chat: MessageSquare
  };
  const Icon = icons[triggerType] || Play;

  const subtitles = {
    manual: t('workflows.nodes.trigger.subtitles.manual'),
    webhook: `${data?.httpMethod || 'POST'} ${data?.path || '/webhook'}`,
    schedule: data?.cron || '0 * * * *',
    chat: t('workflows.nodes.trigger.subtitles.chat')
  };

  return (
    <BaseWorkflowNode
      selected={selected}
      title={data?.label || t('workflows.nodes.trigger.defaultTitle')}
      subtitle={subtitles[triggerType]}
      icon={Icon}
      colorGradient="from-amber-600 to-orange-600"
      borderColor="border-amber-500/40"
      status={data?.status}
      hasInput={false}
      hasOutput={true}
    >
      <div className="flex items-center gap-1.5 text-[11px] text-amber-200/80 bg-amber-950/30 px-2 py-1 rounded border border-amber-800/30">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
        <span className="capitalize">{t('workflows.nodes.trigger.eventSuffix', { type: triggerType })}</span>
      </div>
    </BaseWorkflowNode>
  );
}
