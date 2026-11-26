import React, { useMemo } from 'react';
import BaseWorkflowNode from './BaseWorkflowNode';
import { Mic, Music, Film, Image as ImageIcon, MessageSquare, Sparkles } from 'lucide-react';
import { useApp } from '../../../../context/AppContext';
import { useTranslation } from '../../../../context/I18nContext';

export default function StudioNode({ id, data, selected }) {
  const { t } = useTranslation();
  const studioType = data?.studioType || 'image';
  const {
    endpoints = [],
    imageEndpointId,
    getEndpointImageModels,
    activeImageModels
  } = useApp();

  const isImage = studioType === 'image';
  const effectiveEpId = data?.endpointId || imageEndpointId || '';

  const availableImageModels = useMemo(() => {
    if (isImage) {
      if (typeof getEndpointImageModels === 'function') {
        const list = getEndpointImageModels(effectiveEpId);
        if (Array.isArray(list) && list.length > 0) return list;
      }
      return activeImageModels || [];
    }
    return [];
  }, [isImage, effectiveEpId, getEndpointImageModels, activeImageModels]);

  const customEndpoint = data?.endpointId
    ? endpoints.find((e) => e.id === data.endpointId)
    : null;

  const currentModel = data?.model || (availableImageModels[0]?.id || '4o-image-api');

  const handleModelChange = (e) => {
    const newModel = e.target.value;
    if (typeof data?.onUpdateNodeData === 'function') {
      data.onUpdateNodeData(id, {
        ...data,
        model: newModel
      });
    }
  };

  const studioConfigs = {
    image: {
      title: t('workflows.nodes.studio.configs.image.title'),
      subtitle: t('workflows.nodes.studio.configs.image.subtitle'),
      icon: ImageIcon,
      gradient: 'from-pink-600 to-rose-600',
      border: 'border-pink-500/40'
    },
    chat: {
      title: t('workflows.nodes.studio.configs.chat.title'),
      subtitle: t('workflows.nodes.studio.configs.chat.subtitle'),
      icon: MessageSquare,
      gradient: 'from-purple-600 to-indigo-600',
      border: 'border-purple-500/40'
    },
    voice: {
      title: t('workflows.nodes.studio.configs.voice.title'),
      subtitle: t('workflows.nodes.studio.configs.voice.subtitle'),
      icon: Mic,
      gradient: 'from-blue-600 to-indigo-600',
      border: 'border-blue-500/40'
    },
    music: {
      title: t('workflows.nodes.studio.configs.music.title'),
      subtitle: t('workflows.nodes.studio.configs.music.subtitle'),
      icon: Music,
      gradient: 'from-purple-600 to-violet-600',
      border: 'border-purple-500/40'
    },
    video: {
      title: t('workflows.nodes.studio.configs.video.title'),
      subtitle: t('workflows.nodes.studio.configs.video.subtitle'),
      icon: Film,
      gradient: 'from-red-600 to-orange-600',
      border: 'border-red-500/40'
    }
  };

  const config = studioConfigs[studioType] || studioConfigs.image;
  const Icon = config.icon;

  return (
    <BaseWorkflowNode
      selected={selected}
      title={data?.label || config.title}
      subtitle={config.subtitle}
      icon={Icon}
      colorGradient={config.gradient}
      borderColor={config.border}
      status={data?.status}
      hasInput={true}
      hasOutput={true}
    >
      {/* Model Selection on Card for Image Studio */}
      {isImage && (
        <div className="nodrag nopan space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-gray-400 font-medium flex items-center gap-1">
              <Sparkles className="w-2.5 h-2.5 text-pink-400" />
              <span>{t('workflows.nodes.studio.imageModelLabel')}</span>
            </span>
            {customEndpoint ? (
              <span
                className="text-[9px] text-pink-400 font-mono bg-pink-950/40 px-1 py-0.5 rounded border border-pink-800/40 truncate max-w-[85px]"
                title={t('workflows.nodes.studio.customEndpointTooltip', { name: customEndpoint.name || customEndpoint.id })}
              >
                {customEndpoint.name || t('workflows.nodes.studio.customApiFallback')}
              </span>
            ) : (
              <span className="text-[9px] text-gray-500 font-mono">{t('workflows.nodes.studio.imageApiLabel')}</span>
            )}
          </div>
          <div className="relative">
            <select
              value={currentModel}
              onChange={handleModelChange}
              className="w-full bg-[#0b0c10] border border-gray-800 hover:border-pink-500/50 focus:border-pink-500 rounded px-2 py-1 text-[11px] font-mono text-pink-300 focus:outline-none transition-colors cursor-pointer truncate"
              title={t('workflows.nodes.studio.selectModelTooltip')}
            >
              {availableImageModels.length > 0 ? (
                availableImageModels.map((m) => (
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
      )}

      <div className="bg-[#0b0c10] p-1.5 rounded border border-gray-800 text-[11px] text-gray-300 italic truncate">
        {data?.prompt ? t('workflows.nodes.studio.promptPrefix', { prompt: data.prompt }) : t('workflows.nodes.studio.defaultPrompt')}
      </div>
    </BaseWorkflowNode>
  );
}
