import React, { useState, useEffect } from 'react';
import {
  Clock,
  Trash2,
  Copy,
  Check,
  Volume2,
  Mic,
  Sparkles,
  Filter,
  FileText
} from 'lucide-react';
import {
  getVoiceHistory,
  deleteVoiceHistoryItem,
  clearVoiceHistory
} from '../../utils/voiceUtils';
import AudioPlayer from './AudioPlayer';

export default function VoiceHistoryTab({ onUseTextInEditor, onUseTextInChat }) {
  const [history, setHistory] = useState([]);
  const [filterType, setFilterType] = useState('all'); // 'all' | 'tts' | 'stt' | 'clone'
  const [copiedId, setCopiedId] = useState(null);

  const loadHistory = async () => {
    const list = await getVoiceHistory();
    setHistory(list);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDelete = async (id) => {
    await deleteVoiceHistoryItem(id);
    await loadHistory();
  };

  const handleClearAll = async () => {
    if (!window.confirm('Möchtest du den gesamten Sprach-Verlauf unwiderruflich löschen?')) return;
    await clearVoiceHistory();
    await loadHistory();
  };

  const handleCopyText = async (id, text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  };

  const filtered = history.filter(item => {
    if (filterType === 'all') return true;
    return item.type === filterType;
  });

  const formatDate = (timestamp) => {
    if (!timestamp) return '';
    const d = new Date(timestamp);
    return `${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
  };

  return (
    <div className="flex-1 flex flex-col p-6 overflow-y-auto bg-ide-bg text-gray-200 gap-4">
      {/* Header & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-ide-border">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-emerald-400" />
          <h2 className="text-base font-semibold text-white">
            Sprach-Verlauf ({history.length})
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Filter Pills */}
          <div className="flex items-center bg-ide-subpanel rounded-lg p-0.5 border border-ide-border text-xs">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                filterType === 'all' ? 'bg-ide-card text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Alle ({history.length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('tts')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                filterType === 'tts' ? 'bg-emerald-600 text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              TTS ({history.filter(h => h.type === 'tts').length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('stt')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                filterType === 'stt' ? 'bg-cyan-600 text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              STT ({history.filter(h => h.type === 'stt').length})
            </button>
            <button
              type="button"
              onClick={() => setFilterType('clone')}
              className={`px-2.5 py-1 rounded-md font-medium transition-all ${
                filterType === 'clone' ? 'bg-purple-600 text-white' : 'text-gray-400 hover:text-gray-200'
              }`}
            >
              Clones ({history.filter(h => h.type === 'clone').length})
            </button>
          </div>

          {history.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="px-2.5 py-1 rounded-lg bg-rose-950/30 text-rose-300 border border-rose-800/50 hover:bg-rose-900/40 text-xs font-medium flex items-center gap-1 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Verlauf leeren</span>
            </button>
          )}
        </div>
      </div>

      {/* History Items Grid */}
      {filtered.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center text-gray-400">
          <Clock className="w-12 h-12 text-gray-600 mb-2" />
          <div className="text-sm font-semibold text-gray-300">Keine Einträge vorhanden</div>
          <p className="text-xs text-gray-500 max-w-sm mt-1">
            Generiere Sprache im Text-to-Speech Tab oder erstelle Transkripte im Speech-to-Text Tab – alle Ergebnisse werden hier automatisch gesichert.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="p-4 rounded-xl bg-ide-card border border-ide-border hover:border-ide-border/80 transition-all flex flex-col gap-3 shadow-md"
            >
              {/* Item Header */}
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs ${
                      item.type === 'tts'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : item.type === 'stt'
                        ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                    }`}
                  >
                    {item.type === 'tts' ? <Volume2 className="w-3.5 h-3.5" /> : item.type === 'stt' ? <Mic className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-white truncate max-w-[220px]" title={item.title}>
                      {item.title}
                    </h3>
                    <div className="text-[10px] text-gray-400 font-mono">
                      {formatDate(item.createdAt)} {item.engine && `· ${item.engine}`}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1">
                  {item.text && (
                    <button
                      type="button"
                      onClick={() => handleCopyText(item.id, item.text)}
                      className="p-1 text-gray-400 hover:text-white transition-colors"
                      title="Text kopieren"
                    >
                      {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="p-1 text-gray-500 hover:text-rose-400 transition-colors"
                    title="Eintrag löschen"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Text Snippet */}
              {item.text && (
                <div className="text-xs text-gray-300 bg-ide-subpanel/80 p-2.5 rounded-lg border border-ide-border max-h-24 overflow-y-auto leading-relaxed select-text font-sans">
                  {item.text}
                </div>
              )}

              {/* Audio Player if item has audio */}
              {item.audioUrl && (
                <AudioPlayer src={item.audioUrl} title={item.title} />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
