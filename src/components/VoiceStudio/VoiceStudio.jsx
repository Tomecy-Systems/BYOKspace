import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
import { useAreaTab, useNavigation } from '../../context/NavigationContext';
import {
  Volume2,
  Mic,
  Sparkles,
  Clock,
  AudioLines,
  Info,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';
import TextToSpeechTab from './TextToSpeechTab';
import SpeechToTextTab from './SpeechToTextTab';
import VoiceHistoryTab from './VoiceHistoryTab';
import { isSpeechRecognitionSupported, getBrowserVoices } from '../../utils/voiceUtils';
import { useTranslation } from '../../context/I18nContext';

export default function VoiceStudio() {
  const { t } = useTranslation();
  const {
    endpoints,
    activeFile,
    updateFileContent,
    saveFileToProject,
    setAppMode,
    activeFilePath,
    getEffectiveVoiceEndpoint,
    voiceEndpointId,
    setVoiceEndpointId,
    providerModelsCache
  } = useApp();

  const [activeTab, setActiveTab] = useAreaTab('voice', 'tts'); // 'tts' | 'stt' | 'history'
  const { navigateTo } = useNavigation();
  const [browserVoicesCount, setBrowserVoicesCount] = useState(0);

  const activeVoiceEndpoint = getEffectiveVoiceEndpoint ? getEffectiveVoiceEndpoint() : null;

  const connectedEndpoints = React.useMemo(() => {
    const list = Array.isArray(endpoints) ? endpoints : [];
    return list.filter(ep => ep.apiKey && ep.apiKey.trim().length > 0);
  }, [endpoints]);

  useEffect(() => {
    const list = getBrowserVoices();
    setBrowserVoicesCount(list.length);
  }, []);

  // Insert transcription into code editor
  const handleInsertIntoEditor = async (text) => {
    if (!text) return;

    if (activeFile && activeFilePath) {
      const updated = activeFile.content ? `${activeFile.content}\n\n${text}` : text;
      updateFileContent(activeFilePath, updated);
      navigateTo('code');
    } else {
      try {
        const prefix = t('studios.voice.studio.transcriptFilenamePrefix') || 'transcript';
        const fileName = `${prefix}_${new Date().toISOString().slice(0, 10)}.txt`;
        await saveFileToProject(fileName, text, true);
        navigateTo('code');
      } catch (err) {
        console.warn('Could not create file in project:', err);
        alert(t('studios.voice.studio.insertEditorError'));
      }
    }
  };

  // Send transcription to AI Chat
  const handleSendToChat = (text) => {
    if (!text) return;
    try {
      sessionStorage.setItem('vibe_pending_chat_prompt', text);
      window.dispatchEvent(new CustomEvent('byokspace:chat-input', { detail: text }));
      window.dispatchEvent(new CustomEvent('mosaicoder:chat-input', { detail: text }));
    } catch {}
    navigateTo('chat');
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-ide-bg overflow-hidden select-none">
      {/* 1. Sub-Header: Voice Studio Navigation Tabs */}
      <div className="min-h-12 bg-ide-panel border-b border-ide-border flex flex-wrap items-center justify-between px-3 sm:px-4 py-1.5 gap-2 flex-shrink-0 z-10">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <div className="flex items-center gap-2 pr-2 border-r border-ide-border flex-shrink-0">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-cyan-600 to-emerald-500 flex items-center justify-center text-white shadow-md shadow-emerald-950/40">
              <AudioLines className="w-3.5 h-3.5" />
            </div>
            <span className="font-semibold text-xs tracking-wide text-white">
              {t('studios.voice.studio.title')}
            </span>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center bg-ide-subpanel rounded-lg p-0.5 border border-ide-border overflow-x-auto no-scrollbar flex-nowrap">
            <button
              type="button"
              onClick={() => setActiveTab('tts')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap flex-shrink-0 ${
                activeTab === 'tts'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
              <span>{t('studios.voice.studio.tabTts')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('stt')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap flex-shrink-0 ${
                activeTab === 'stt'
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Mic className="w-3.5 h-3.5 text-blue-300" />
              <span>{t('studios.voice.studio.tabStt')}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all whitespace-nowrap flex-shrink-0 ${
                activeTab === 'history'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-purple-300" />
              <span>{t('studios.voice.studio.tabHistory')}</span>
            </button>
          </div>
        </div>

        {/* Right Info: Active Provider from Settings & Capabilities Status */}
        <div className="flex items-center gap-2 text-[11px] text-gray-400 font-mono">
          {connectedEndpoints.length > 0 ? (
            <div className="flex items-center gap-1.5 bg-ide-subpanel border border-ide-border rounded-lg px-2.5 py-1 text-xs font-sans">
              <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
              <label className="text-gray-400 text-[11px] font-medium shrink-0">{t('studios.voice.studio.apiLabel')}</label>
              <select
                value={activeVoiceEndpoint?.id || voiceEndpointId || ''}
                onChange={(e) => {
                  if (e.target.value === '__open_settings__') {
                    setAppMode('settings');
                  } else {
                    setVoiceEndpointId(e.target.value);
                  }
                }}
                className="bg-transparent text-cyan-300 font-semibold text-xs focus:outline-none cursor-pointer pr-1"
                title={t('studios.voice.studio.selectProviderTooltip')}
              >
                {connectedEndpoints.map((ep) => (
                  <option key={ep.id} value={ep.id} className="bg-ide-panel text-white">
                    {ep.name}
                  </option>
                ))}
                <option value="__open_settings__" className="bg-ide-panel text-purple-300">
                  {t('studios.voice.studio.manageProvidersOption')}
                </option>
              </select>
              <button
                type="button"
                onClick={() => setAppMode('settings')}
                className="text-[10px] text-gray-400 hover:text-white ml-1 border-l border-ide-border pl-1.5 transition-colors"
                title={t('studios.voice.studio.openApiConfigTooltip')}
              >
                ⚙️
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setAppMode('settings')}
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-sans transition-all bg-amber-950/40 text-amber-300 border-amber-800/60 hover:bg-amber-900/50"
              title={t('studios.voice.studio.noProviderTooltip')}
            >
              <span className="w-2 h-2 rounded-full bg-amber-400" />
              <span className="font-medium">{t('studios.voice.studio.noProviderConnected')}</span>
              <span className="text-[10px] text-gray-400">{t('studios.voice.studio.settingsBtn')}</span>
            </button>
          )}

          <span className="hidden xl:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-ide-subpanel border border-ide-border">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            {browserVoicesCount > 0 ? t('studios.voice.studio.browserTtsVoices', { count: browserVoicesCount }) : t('studios.voice.studio.browserTtsActive')}
          </span>
        </div>
      </div>

      {/* 2. Main Studio Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {activeTab === 'tts' && (
          <TextToSpeechTab
            activeVoiceEndpoint={activeVoiceEndpoint}
            currentEndpoints={endpoints}
            voiceEndpointId={voiceEndpointId}
            onSelectVoiceEndpoint={setVoiceEndpointId}
            providerModelsCache={providerModelsCache}
            activeFileContent={activeFile?.content || ''}
            onOpenSettings={() => setAppMode('settings')}
          />
        )}

        {activeTab === 'stt' && (
          <SpeechToTextTab
            activeVoiceEndpoint={activeVoiceEndpoint}
            currentEndpoints={endpoints}
            voiceEndpointId={voiceEndpointId}
            onSelectVoiceEndpoint={setVoiceEndpointId}
            providerModelsCache={providerModelsCache}
            onInsertIntoEditor={handleInsertIntoEditor}
            onSendToChat={handleSendToChat}
            onOpenSettings={() => setAppMode('settings')}
          />
        )}

        {activeTab === 'history' && (
          <VoiceHistoryTab
            onUseTextInEditor={handleInsertIntoEditor}
            onUseTextInChat={handleSendToChat}
          />
        )}
      </div>
    </div>
  );
}
