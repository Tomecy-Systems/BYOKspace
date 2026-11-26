import React, { useMemo } from 'react';
import BaseWorkflowNode from './BaseWorkflowNode';
import {
  Sparkles,
  Compass,
  Code2,
  SearchCheck,
  Shield,
  FlaskConical,
  Zap
} from 'lucide-react';
import { useApp } from '../../../../context/AppContext';
import { useTranslation } from '../../../../context/I18nContext';

const ROLE_INFO = {
  planner: { icon: Compass, color: 'text-blue-300 bg-blue-500/10 border-blue-500/30' },
  coder: { icon: Code2, color: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30' },
  reviewer: { icon: SearchCheck, color: 'text-amber-300 bg-amber-500/10 border-amber-500/30' },
  security: { icon: Shield, color: 'text-rose-300 bg-rose-500/10 border-rose-500/30' },
  tester: { icon: FlaskConical, color: 'text-purple-300 bg-purple-500/10 border-purple-500/30' },
  fast: { icon: Zap, color: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30' }
};

export default function LlmNode({ id, data, selected }) {
  const { t } = useTranslation();
  const {
    endpoints = [],
    primaryEndpointId,
    getEndpointChatModels,
    primaryChatModels = []
  } = useApp();

  const effectiveEpId = data?.endpointId || primaryEndpointId || endpoints?.[0]?.id || '';

  const availableChatModels = useMemo(() => {
    if (typeof getEndpointChatModels === 'function') {
      const list = getEndpointChatModels(effectiveEpId);
      if (Array.isArray(list) && list.length > 0) return list;
    }
    return primaryChatModels || [];
  }, [effectiveEpId, getEndpointChatModels, primaryChatModels]);

  const customEndpoint = data?.endpointId
    ? endpoints.find((e) => e.id === data.endpointId)
    : null;

  const currentModel = data?.model || (availableChatModels[0]?.id || 'gpt-4o-mini');
  const role = data?.role;
  const roleDef = role ? ROLE_INFO[role] : null;
  const roleMeta = roleDef ? { ...roleDef, name: t(`workflows.nodes.llm.roles.${role}`) } : null;

  const promptPreview = data?.prompt 
    ? (data.prompt.length > 55 ? data.prompt.slice(0, 52) + '...' : data.prompt)
    : t('workflows.nodes.llm.defaultPromptPreview');

  const handleModelChange = (e) => {
    const newModel = e.target.value;
    if (typeof data?.onUpdateNodeData === 'function') {
      data.onUpdateNodeData(id, {
        ...data,
        model: newModel
      });
    }
  };

  return (
    <BaseWorkflowNode
      selected={selected}
      title={data?.label || (roleMeta ? t('workflows.nodes.llm.roleTitlePrefix', { name: roleMeta.name }) : t('workflows.nodes.llm.defaultTitle'))}
      subtitle={currentModel}
      icon={roleMeta ? roleMeta.icon : Sparkles}
      colorGradient="from-purple-600 to-indigo-600"
      borderColor="border-purple-500/40"
      status={data?.status}
      hasInput={true}
      hasOutput={true}
    >
      {/* Role Badge if assigned */}
      {roleMeta && (
        <div className="flex items-center justify-between pb-0.5">
          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium border flex items-center gap-1 ${roleMeta.color}`}>
            <roleMeta.icon className="w-2.5 h-2.5" />
            <span>{t('workflows.nodes.llm.roleBadgePrefix', { name: roleMeta.name })}</span>
          </span>
          {customEndpoint && (
            <span className="text-[9px] font-mono text-purple-300 truncate max-w-[80px]">
              {customEndpoint.name || 'Custom'}
            </span>
          )}
        </div>
      )}

      {/* Model Selection on Card for Text / Chat */}
      <div className="nodrag nopan space-y-1">
        <div className="flex items-center justify-between text-[10px]">
          <span className="text-gray-400 font-medium flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5 text-purple-400" />
            <span>{t('workflows.nodes.llm.chatModelLabel')}</span>
          </span>
          {customEndpoint ? (
            <span
              className="text-[9px] text-purple-300 font-mono bg-purple-950/40 px-1 py-0.5 rounded border border-purple-800/40 truncate max-w-[85px]"
              title={t('workflows.nodes.llm.customEndpointTooltip', { name: customEndpoint.name || customEndpoint.id })}
            >
              {customEndpoint.name || t('workflows.nodes.llm.customApiFallback')}
            </span>
          ) : (
            <span className="text-[9px] text-gray-500 font-mono">{t('workflows.nodes.llm.chatApiLabel')}</span>
          )}
        </div>
        <div className="relative">
          <select
            value={currentModel}
            onChange={handleModelChange}
            className="w-full bg-[#0b0c10] border border-gray-800 hover:border-purple-500/50 focus:border-purple-500 rounded px-2 py-1 text-[11px] font-mono text-purple-300 focus:outline-none transition-colors cursor-pointer truncate"
            title={t('workflows.nodes.llm.selectModelTooltip')}
          >
            {availableChatModels.length > 0 ? (
              availableChatModels.map((m) => (
                <option key={m.id} value={m.id} className="bg-[#111218] text-gray-200">
                  {m.label || m.id} {m.price ? `(${m.price})` : ''}
                </option>
              ))
            ) : (
              <option value={currentModel} className="bg-[#111218] text-gray-200">
                {currentModel}
              </option>
            )}
          </select>
        </div>
      </div>

      <div className="bg-[#0b0c10] p-1.5 rounded border border-gray-800 text-[11px] text-gray-400 font-mono italic truncate">
        "{promptPreview}"
      </div>
    </BaseWorkflowNode>
  );
}
