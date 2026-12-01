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
    setVideoEndpointId,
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
                Kling • Runway • Luma • Wan • Sora
              </span>
            </h1>
            <p className="text-[11px] text-gray-400">
              {t('studios.video.studio.subtitle')}
            </p>
          </div>
        </div>

        {/* Right: Active Endpoint Selector Dropdown & Settings */}
        <div className="flex items-center gap-2 text-[11px] text-gray-400 font-mono">
          <div className="flex items-center gap-1.5 bg-ide-subpanel border border-ide-border rounded-lg px-2.5 py-1 text-xs font-sans">
            <span className={`w-2 h-2 rounded-full shrink-0 ${hasKey ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
            <label className="text-gray-400 text-[11px] font-medium shrink-0">{t('studios.video.studio.apiLabel')}</label>
            <select
              value={effectiveEndpoint?.id || videoEndpointId || ''}
              onChange={(e) => {
                if (e.target.value === '__open_settings__') {
                  setIsSettingsOpen(true);
                } else {
                  setVideoEndpointId(e.target.value);
                }
              }}
              className="bg-transparent text-violet-300 font-semibold text-xs focus:outline-none cursor-pointer pr-1"
              title={t('studios.video.studio.selectProviderTooltip')}
            >
              {(endpoints || []).map((ep) => (
                <option key={ep.id} value={ep.id} className="bg-ide-panel text-white">
                  {ep.name || ep.id} {ep.apiKey ? '✓' : ''}
                </option>
              ))}
              <option value="__open_settings__" className="bg-ide-panel text-violet-300">
                {t('studios.video.studio.manageProvidersOption')}
              </option>
            </select>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="text-[10px] text-gray-400 hover:text-white ml-1 border-l border-ide-border pl-1.5 transition-colors cursor-pointer"
              title={t('studios.video.studio.configureEndpointTooltip')}
            >
              <Settings className="w-3.5 h-3.5 text-gray-400 hover:text-white" />
            </button>
          </div>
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
