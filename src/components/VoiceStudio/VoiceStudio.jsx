import React, { useState, useEffect } from 'react';
import { useApp } from '../../context/AppContext';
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
import VoiceCloneTab from './VoiceCloneTab';
import SpeechToTextTab from './SpeechToTextTab';
import VoiceHistoryTab from './VoiceHistoryTab';
import { isSpeechRecognitionSupported, getBrowserVoices } from '../../utils/voiceUtils';

export default function VoiceStudio() {
  const {
    endpoints,
    activeFile,
    updateFileContent,
    saveFileToProject,
    setAppMode,
    activeFilePath,
    getEffectiveVoiceEndpoint,
    voiceEndpointId,
    providerModelsCache
  } = useApp();

  const [activeTab, setActiveTab] = useState('tts'); // 'tts' | 'clone' | 'stt' | 'history'
  const [selectedVoiceForTTS, setSelectedVoiceForTTS] = useState(null);
  const [browserVoicesCount, setBrowserVoicesCount] = useState(0);

  const activeVoiceEndpoint = getEffectiveVoiceEndpoint ? getEffectiveVoiceEndpoint() : null;

  useEffect(() => {
    const list = getBrowserVoices();
    setBrowserVoicesCount(list.length);
  }, []);

  // Callback from VoiceCloneTab -> "Für TTS nutzen"
  const handleSelectVoiceForTTS = (voice) => {
    setSelectedVoiceForTTS(voice);
    setActiveTab('tts');
  };

  // Insert transcription into code editor
  const handleInsertIntoEditor = async (text) => {
    if (!text) return;

    if (activeFile && activeFilePath) {
      const updated = activeFile.content ? `${activeFile.content}\n\n${text}` : text;
      updateFileContent(activeFilePath, updated);
      setAppMode('code');
    } else {
      try {
        const fileName = `transkript_${new Date().toISOString().slice(0, 10)}.txt`;
        await saveFileToProject(fileName, text, true);
        setAppMode('code');
      } catch (err) {
        console.warn('Konnte Datei nicht im Projekt anlegen:', err);
        alert('Text konnte nicht direkt in den Editor eingefügt werden. Bitte öffne zuerst eine Projektdatei im Editor.');
      }
    }
  };

  // Send transcription to AI Chat
  const handleSendToChat = (text) => {
    if (!text) return;
    try {
      sessionStorage.setItem('vibe_pending_chat_prompt', text);
      window.dispatchEvent(new CustomEvent('mosaicoder:chat-input', { detail: text }));
    } catch {}
    setAppMode('chat');
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-ide-bg overflow-hidden select-none">
      {/* 1. Sub-Header: Voice Studio Navigation Tabs */}
      <div className="h-12 bg-ide-panel border-b border-ide-border flex items-center justify-between px-4 flex-shrink-0 z-10">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 pr-2 border-r border-ide-border">
            <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-cyan-600 to-emerald-500 flex items-center justify-center text-white shadow-md shadow-emerald-950/40">
              <AudioLines className="w-3.5 h-3.5" />
            </div>
            <span className="font-semibold text-xs tracking-wide text-white">
              Voice Studio
            </span>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center bg-ide-subpanel rounded-lg p-0.5 border border-ide-border">
            <button
              type="button"
              onClick={() => setActiveTab('tts')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
                activeTab === 'tts'
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Volume2 className="w-3.5 h-3.5 text-emerald-300" />
              <span>Text to Speech</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('clone')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
                activeTab === 'clone'
                  ? 'bg-gradient-to-r from-cyan-600 to-emerald-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>Voice Cloning</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('stt')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
                activeTab === 'stt'
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Mic className="w-3.5 h-3.5 text-blue-300" />
              <span>Speech to Text</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${
                activeTab === 'history'
                  ? 'bg-purple-600 text-white shadow-sm'
                  : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              <Clock className="w-3.5 h-3.5 text-purple-300" />
              <span>Verlauf</span>
            </button>
          </div>
        </div>

        {/* Right Info: Active Provider from Settings & Capabilities Status */}
        <div className="flex items-center gap-2 text-[11px] text-gray-400 font-mono">
          <button
            type="button"
            onClick={() => setAppMode('settings')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-sans transition-all ${
              activeVoiceEndpoint?.apiKey
                ? 'bg-cyan-950/40 text-cyan-300 border-cyan-800/60 hover:bg-cyan-900/50'
                : 'bg-amber-950/40 text-amber-300 border-amber-800/60 hover:bg-amber-900/50'
            }`}
            title="Klicken, um Audio & KI-Endpunkte in Settings -> API Config anzupassen"
          >
            <span className="w-2 h-2 rounded-full bg-cyan-400" />
            <span className="font-medium">
              API: {activeVoiceEndpoint?.name || 'Kein Provider zugewiesen'}
            </span>
            <span className="text-[10px] text-gray-400">⚙️ Settings</span>
          </button>

          <span className="hidden xl:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-ide-subpanel border border-ide-border">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Browser-TTS: {browserVoicesCount > 0 ? `${browserVoicesCount} Stimmen` : 'Aktiv'}
          </span>
        </div>
      </div>

      {/* 2. Main Studio Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {activeTab === 'tts' && (
          <TextToSpeechTab
            preselectedVoice={selectedVoiceForTTS}
            activeVoiceEndpoint={activeVoiceEndpoint}
            currentEndpoints={endpoints}
            providerModelsCache={providerModelsCache}
            activeFileContent={activeFile?.content || ''}
            onOpenSettings={() => setAppMode('settings')}
          />
        )}

        {activeTab === 'clone' && (
          <VoiceCloneTab
            onSelectVoiceForTTS={handleSelectVoiceForTTS}
            activeVoiceEndpoint={activeVoiceEndpoint}
            currentEndpoints={endpoints}
            providerModelsCache={providerModelsCache}
            onOpenSettings={() => setAppMode('settings')}
          />
        )}

        {activeTab === 'stt' && (
          <SpeechToTextTab
            activeVoiceEndpoint={activeVoiceEndpoint}
            currentEndpoints={endpoints}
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
