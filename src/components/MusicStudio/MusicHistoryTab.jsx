import React, { useState, useEffect } from 'react';
import {
  Music,
  Download,
  Trash2,
  Play,
  Volume2,
  Calendar,
  Mic,
  FileText
} from 'lucide-react';
import { getStoredMusic, deleteMusicFromDB } from '../../utils/musicService';
import MusicPlayer from './MusicPlayer';
import { useTranslation } from '../../context/I18nContext';

export default function MusicHistoryTab() {
  const { t, localeBcp47 } = useTranslation();
  const [tracks, setTracks] = useState([]);
  const [selectedTrack, setSelectedTrack] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const list = await getStoredMusic();
      setTracks(list);
      if (list.length > 0 && !selectedTrack) {
        setSelectedTrack(list[0]);
      }
    } catch (err) {
      console.error('Failed to load music history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (confirm(t('studios.music.history.confirmDelete'))) {
      await deleteMusicFromDB(id);
      if (selectedTrack?.id === id) {
        setSelectedTrack(null);
      }
      loadHistory();
    }
  };

  if (isLoading) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-gray-500">
        <Music className="w-8 h-8 animate-pulse text-amber-400 mb-2" />
        <span className="text-xs">{t('studios.music.history.loadingText')}</span>
      </div>
    );
  }

  if (tracks.length === 0) {
    return (
      <div className="py-16 rounded-xl bg-ide-card/50 border border-dashed border-ide-border flex flex-col items-center justify-center text-center p-6">
        <Music className="w-12 h-12 text-gray-600 mb-2 stroke-1" />
        <h4 className="text-sm font-semibold text-gray-300">{t('studios.music.history.emptyTitle')}</h4>
        <p className="text-xs text-gray-500 mt-1 max-w-sm">
          {t('studios.music.history.emptyHint')}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 select-text">
      {/* Left: Player & Details */}
      <div className="lg:col-span-7 flex flex-col gap-3">
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm flex flex-col gap-3">
          <MusicPlayer
            src={selectedTrack?.audioUrl || null}
            title={selectedTrack?.title || t('studios.music.history.previewFallbackTitle')}
            subtitle={`${(selectedTrack?.genre || 'MUSIC').toUpperCase()} • ${selectedTrack?.model || 'AI'}`}
          />

          {selectedTrack?.lyrics && (
            <div className="p-3 rounded-lg bg-ide-panel border border-ide-border text-xs">
              <span className="font-semibold text-white block mb-1 flex items-center gap-1.5">
                <Mic className="w-3.5 h-3.5 text-pink-400" />
                <span>{t('studios.music.history.lyricsLabel')}</span>
              </span>
              <pre className="font-mono text-[11px] text-gray-300 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                {selectedTrack.lyrics}
              </pre>
            </div>
          )}

          {selectedTrack?.prompt && (
            <div className="p-3 rounded-lg bg-ide-panel border border-ide-border text-xs text-gray-400">
              <span className="font-semibold text-white block mb-0.5">{t('studios.music.history.promptLabel')}</span>
              <p className="font-mono text-[11px]">{selectedTrack.prompt}</p>
            </div>
          )}
        </div>
      </div>

      {/* Right: Tracks List */}
      <div className="lg:col-span-5 flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-gray-400 px-1">
          <span>{t('studios.music.history.savedCountLabel')} <strong>{tracks.length}</strong></span>
        </div>

        <div className="flex flex-col gap-2 max-h-[600px] overflow-y-auto pr-1 scrollbar-thin">
          {tracks.map(trk => {
            const isSelected = selectedTrack?.id === trk.id;
            const dateStr = trk.createdAt ? new Date(trk.createdAt).toLocaleDateString(localeBcp47, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

            return (
              <div
                key={trk.id}
                onClick={() => setSelectedTrack(trk)}
                className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3 ${
                  isSelected
                    ? 'bg-ide-card border-amber-500 shadow-md ring-1 ring-amber-500/20'
                    : 'bg-ide-card/50 border-ide-border hover:bg-ide-card hover:border-gray-500'
                }`}
              >
                <div className="w-10 h-10 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-xs text-white font-semibold truncate">{trk.title || t('studios.music.history.untitledTrack')}</p>
                  <div className="flex items-center gap-2 text-[10px] text-gray-400 mt-1 font-mono">
                    <span className="px-1.5 py-0.2 rounded bg-ide-subpanel text-amber-300">
                      {(trk.genre || 'Music').toUpperCase()}
                    </span>
                    <span>•</span>
                    <span>{trk.model}</span>
                    <span>•</span>
                    <span>{dateStr}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => handleDelete(e, trk.id)}
                  className="p-1.5 rounded-lg hover:bg-red-500/20 text-gray-500 hover:text-red-400 shrink-0 transition-colors"
                  title={t('studios.music.history.deleteTooltip')}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
