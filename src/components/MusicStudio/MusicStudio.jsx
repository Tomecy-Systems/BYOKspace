import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAreaTab } from '../../context/NavigationContext';
import {
  Music,
  Sparkles,
  Zap,
  Layers,
  History,
  Settings,
  AlertCircle,
  Wand2,
  FileText,
  Tag
} from 'lucide-react';
import TextToMusicTab from './TextToMusicTab';
import LyricsGeneratorTab from './LyricsGeneratorTab';
import AudioToPromptTab from './AudioToPromptTab';
import SoundFXTab from './SoundFXTab';
import StemSplitterTab from './StemSplitterTab';
import MusicHistoryTab from './MusicHistoryTab';
import MusicMetadataEditorTab from './MusicMetadataEditorTab';
import { useTranslation } from '../../context/I18nContext';

export default function MusicStudio() {
  const { t } = useTranslation();
  const {
    endpoints,
    musicEndpointId,
    getEffectiveMusicEndpoint,
    providerModelsCache,
    setIsSettingsOpen
  } = useApp();

  const [activeTab, setActiveTab] = useAreaTab('music', 'text-to-music'); // 'text-to-music' | 'lyrics' | 'audio-to-prompt' | 'sfx' | 'stems' | 'history'
  const [transferredPromptData, setTransferredPromptData] = useState(null);

  const effectiveEndpoint = getEffectiveMusicEndpoint();

  const handleApplyPromptToGenerator = (promptData) => {
    setTransferredPromptData(promptData);
    setActiveTab('text-to-music');
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-ide-bg overflow-y-auto select-none">
      {/* Top Studio Bar */}
      <div className="min-h-14 border-b border-ide-border bg-ide-panel/80 backdrop-blur px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center shadow-md shadow-amber-900/40 text-black flex-shrink-0">
            <Music className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white flex items-center gap-2">
              <span>{t('studios.music.studio.title')}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono border border-amber-500/30 hidden sm:inline-block">
                Suno • MusicGen • Audio Analyse • Sound FX
              </span>
            </h1>
            <p className="text-[11px] text-gray-400">
              {t('studios.music.studio.subtitle')}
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
              title={t('studios.music.studio.configureEndpointTooltip')}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-medium text-white">{effectiveEndpoint.name || t('studios.music.studio.apiFallbackName')}</span>
              <Settings className="w-3 h-3 text-gray-400 ml-1" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs text-amber-300 transition-colors"
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>{t('studios.music.studio.noEndpointActive')}</span>
              <Settings className="w-3 h-3 ml-1" />
            </button>
          )}
        </div>
      </div>

      {/* Subtab Navigation Bar */}
      <div className="px-3 sm:px-6 border-b border-ide-border bg-ide-panel/40 flex items-center gap-1 shrink-0 pt-2 overflow-x-auto no-scrollbar flex-nowrap">
        <button
          type="button"
          onClick={() => setActiveTab('text-to-music')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'text-to-music'
              ? 'border-amber-500 text-white'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>{t('studios.music.studio.tabTextToMusic')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('lyrics')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'lyrics'
              ? 'border-amber-500 text-white'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5 text-amber-400" />
          <span>{t('studios.music.studio.tabLyrics')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('audio-to-prompt')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'audio-to-prompt'
              ? 'border-amber-500 text-white'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Wand2 className="w-3.5 h-3.5 text-pink-400" />
          <span>{t('studios.music.studio.tabAudioToPrompt')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('sfx')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'sfx'
              ? 'border-amber-500 text-white'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Zap className="w-3.5 h-3.5 text-yellow-400" />
          <span>{t('studios.music.studio.tabSfx')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('stems')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'stems'
              ? 'border-amber-500 text-white'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-blue-400" />
          <span>{t('studios.music.studio.tabStems')}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('metadata')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
            activeTab === 'metadata'
              ? 'border-amber-500 text-white'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <Tag className="w-3.5 h-3.5 text-amber-400" />
          <span>Metadata Editor</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold border-b-2 transition-all ${
            activeTab === 'history'
              ? 'border-amber-500 text-white'
              : 'border-transparent text-gray-400 hover:text-gray-200'
          }`}
        >
          <History className="w-3.5 h-3.5 text-gray-400" />
          <span>{t('studios.music.studio.tabHistory')}</span>
        </button>
      </div>

      {/* Studio Content Area */}
      <div className="flex-1 p-6">
        {activeTab === 'text-to-music' && (
          <TextToMusicTab
            effectiveEndpoint={effectiveEndpoint}
            providerModelsCache={providerModelsCache}
            initialPromptData={transferredPromptData}
          />
        )}

        {activeTab === 'lyrics' && (
          <LyricsGeneratorTab
            onApplyPromptToGenerator={handleApplyPromptToGenerator}
            providerModelsCache={providerModelsCache}
          />
        )}

        {activeTab === 'audio-to-prompt' && (
          <AudioToPromptTab
            providerModelsCache={providerModelsCache}
            onApplyPromptToGenerator={handleApplyPromptToGenerator}
          />
        )}

        {activeTab === 'sfx' && (
          <SoundFXTab
            effectiveEndpoint={effectiveEndpoint}
          />
        )}

        {activeTab === 'stems' && (
          <StemSplitterTab
            effectiveEndpoint={effectiveEndpoint}
            providerModelsCache={providerModelsCache}
          />
        )}

        {activeTab === 'metadata' && (
          <MusicMetadataEditorTab />
        )}

        {activeTab === 'history' && (
          <MusicHistoryTab />
        )}
      </div>
    </div>
  );
}
