import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAreaTab } from '../../context/NavigationContext';
import {
  Film,
  Sparkles,
  Image as ImageIcon,
  History,
  Settings,
  AlertCircle,
  ExternalLink,
  Wand2
} from 'lucide-react';
import TextToVideoTab from './TextToVideoTab';
import ImageToVideoTab from './ImageToVideoTab';
import VideoHistoryTab from './VideoHistoryTab';
import { useTranslation } from '../../context/I18nContext';

export default function VideoStudio() {
  const { t } = useTranslation();
  const {
    endpoints,
    videoEndpointId,
    getEffectiveVideoEndpoint,
    providerModelsCache,
    setIsSettingsOpen,
    imageHistory
  } = useApp();

  const [activeTab, setActiveTab] = useAreaTab('video', 'text-to-video'); // 'text-to-video' | 'image-to-video' | 'history'

  const effectiveEndpoint = getEffectiveVideoEndpoint();
  const hasKey = Boolean(effectiveEndpoint?.apiKey && effectiveEndpoint.apiKey.trim());

  return (
    <div className="flex-1 flex flex-col h-full bg-ide-bg overflow-y-auto select-none">
      {/* Top Studio Bar */}
      <div className="min-h-14 border-b border-ide-border bg-ide-panel/80 backdrop-blur px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-violet-600 to-indigo-500 flex items-center justify-center shadow-md shadow-violet-900/40 flex-shrink-0">
            <Film className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white flex items-center gap-2">
              <span>{t('studios.video.studio.title')}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-300 font-mono border border-violet-500/30 hidden sm:inline-block">
                Kling • Runway • Luma • Wan
              </span>
            </h1>
            <p className="text-[11px] text-gray-400">
              {t('studios.video.studio.subtitle')}
            </p>
          </div>
        </div>

        {/* Right: Active Endpoint & Settings Pill */}
        <div className="flex items-center gap-2">
          {effectiveEndpoint ? (
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-ide-subpanel hover:bg-ide-card border border-ide-border text-xs text-gray-300 transition-colors"
              title={t('studios.video.studio.configureEndpointTooltip')}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-medium text-white">{effectiveEndpoint.name || t('studios.video.studio.apiFallbackName')}</span>
              <Settings className="w-3 h-3 text-gray-400 ml-1" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs text-amber-300 transition-colors"
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('studios.video.studio.noEndpointActive')}</span>
              <Settings className="w-3 h-3 ml-1" />
            </button>
          )}
        </div>
      </div>

      {/* Subtab Navigation Bar */}
      <div className="px-3 sm:px-6 border-b border-ide-border bg-ide-panel/40 flex items-center gap-1 shrink-0 pt-2 overflow-x-auto no-scrollbar flex-nowrap">
        <button
          type="button"
          onClick={() => setActiveTab('text-to-video')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'text-to-video'
              ? 'border-violet-500 text-white'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-violet-400" />
          <span>{t('studios.video.studio.tabTextToVideo')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('image-to-video')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'image-to-video'
              ? 'border-violet-500 text-white'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <ImageIcon className="w-3.5 h-3.5 text-pink-400" />
          <span>{t('studios.video.studio.tabImageToVideo')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'history'
              ? 'border-violet-500 text-white'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <History className="w-3.5 h-3.5 text-gray-400" />
          <span>{t('studios.video.studio.tabHistory')}</span>
        </button>
      </div>

      {/* Studio Content Area */}
      <div className="flex-1 p-6">
        {activeTab === 'text-to-video' && (
          <TextToVideoTab
            effectiveEndpoint={effectiveEndpoint}
            providerModelsCache={providerModelsCache}
          />
        )}

        {activeTab === 'image-to-video' && (
          <ImageToVideoTab
            effectiveEndpoint={effectiveEndpoint}
            providerModelsCache={providerModelsCache}
            imageHistory={imageHistory}
          />
        )}

        {activeTab === 'history' && (
          <VideoHistoryTab />
        )}
      </div>
    </div>
  );
}
