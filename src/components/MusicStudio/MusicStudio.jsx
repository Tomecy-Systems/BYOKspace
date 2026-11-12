import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import {
  Music,
  Sparkles,
  Zap,
  Layers,
  History,
  Settings,
  AlertCircle
} from 'lucide-react';
import TextToMusicTab from './TextToMusicTab';
import SoundFXTab from './SoundFXTab';
import StemSplitterTab from './StemSplitterTab';
import MusicHistoryTab from './MusicHistoryTab';

export default function MusicStudio() {
  const {
    endpoints,
    musicEndpointId,
    getEffectiveMusicEndpoint,
    providerModelsCache,
    setIsSettingsOpen
  } = useApp();

  const [activeTab, setActiveTab] = useState('text-to-music'); // 'text-to-music' | 'sfx' | 'stems' | 'history'

  const effectiveEndpoint = getEffectiveMusicEndpoint();

  return (
    <div className="flex-1 flex flex-col h-full bg-ide-bg overflow-y-auto select-none">
      {/* Top Studio Bar */}
      <div className="h-14 border-b border-ide-border bg-ide-panel/80 backdrop-blur px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center shadow-md shadow-amber-900/40 text-black">
            <Music className="w-4 h-4" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white flex items-center gap-2">
              <span>Music Studio</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-mono border border-amber-500/30">
                Suno • MusicGen • Sound FX
              </span>
            </h1>
            <p className="text-[11px] text-gray-400">
              Vollwertige Songs mit Texten, orchestrale Soundtracks & Soundeffekte komponieren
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
              title="Aktiven Musik-Endpoint in den Settings konfigurieren"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-medium text-white">{effectiveEndpoint.name || 'Music API'}</span>
              <Settings className="w-3 h-3 text-gray-400 ml-1" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-xs text-amber-300 transition-colors"
            >
              <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              <span>Kein Musik-Endpoint aktiv</span>
              <Settings className="w-3 h-3 ml-1" />
            </button>
          )}
        </div>
      </div>

      {/* Subtab Navigation Bar */}
      <div className="px-6 border-b border-ide-border bg-ide-panel/40 flex items-center gap-1 shrink-0 pt-2">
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
          <span>Text to Music (Songs & Beats)</span>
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
          <span>Sound FX & Jingles</span>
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
          <span>Stems & Remix</span>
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
          <span>Musik Archiv</span>
        </button>
      </div>

      {/* Studio Content Area */}
      <div className="flex-1 p-6">
        {activeTab === 'text-to-music' && (
          <TextToMusicTab
            effectiveEndpoint={effectiveEndpoint}
            providerModelsCache={providerModelsCache}
          />
        )}

        {activeTab === 'sfx' && (
          <SoundFXTab
            effectiveEndpoint={effectiveEndpoint}
          />
        )}

        {activeTab === 'stems' && (
          <StemSplitterTab />
        )}

        {activeTab === 'history' && (
          <MusicHistoryTab />
        )}
      </div>
    </div>
  );
}
