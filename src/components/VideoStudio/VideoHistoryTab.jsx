import React, { useState, useEffect } from 'react';
import {
  Film,
  Download,
  Trash2,
  Play,
  Clock,
  Calendar,
  Layers,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { getStoredVideos, deleteVideoFromDB } from '../../utils/videoService';
import VideoPlayer from './VideoPlayer';
import { useTranslation } from '../../context/I18nContext';

export default function VideoHistoryTab() {
  const { t, localeBcp47 } = useTranslation();
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadHistory = async () => {
    setIsLoading(true);
    try {
      const list = await getStoredVideos();
      setVideos(list);
      if (list.length > 0 && !selectedVideo) {
        setSelectedVideo(list[0]);
      }
    } catch (err) {
      console.error('Failed to load video history:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    if (confirm(t('studios.video.history.confirmDelete'))) {
      await deleteVideoFromDB(id);
      if (selectedVideo?.id === id) {
        setSelectedVideo(null);
      }
      loadHistory();
    }
  };

  if (isLoading) {
    return (
      <div className="py-12 flex flex-col items-center justify-center text-gray-500">
        <Film className="w-8 h-8 animate-pulse text-violet-400 mb-2" />
        <span className="text-xs">{t('studios.video.history.loadingText')}</span>
      </div>
    );
  }

  if (videos.length === 0) {
    return (
      <div className="py-16 rounded-xl bg-ide-card/50 border border-dashed border-ide-border flex flex-col items-center justify-center text-center p-6">
        <Film className="w-12 h-12 text-gray-600 mb-2 stroke-1" />
        <h4 className="text-sm font-semibold text-gray-300">{t('studios.video.history.emptyTitle')}</h4>
        <p className="text-xs text-gray-500 mt-1 max-w-sm">
          {t('studios.video.history.emptyHint')}
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 select-text">
      {/* Left: Video Player */}
      <div className="lg:col-span-7 flex flex-col gap-3">
        <div className="p-4 rounded-xl bg-ide-card border border-ide-border shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-white flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-violet-400" />
              <span>{selectedVideo?.prompt ? `"${selectedVideo.prompt.slice(0, 50)}..."` : t('studios.video.history.playerFallbackTitle')}</span>
            </h3>
            {selectedVideo && (
              <span className="text-[10px] font-mono text-gray-400">
                {selectedVideo.model} • {selectedVideo.duration}s
              </span>
            )}
          </div>

          <VideoPlayer
            src={selectedVideo?.videoUrl || null}
            poster={selectedVideo?.referenceImageUrl || null}
            aspectRatio={selectedVideo?.aspectRatio || '16:9'}
            title={selectedVideo?.prompt}
          />

          {selectedVideo?.prompt && (
            <div className="mt-3 p-3 rounded-lg bg-ide-panel border border-ide-border text-xs text-gray-300">
              <span className="font-semibold text-white block mb-0.5">{t('studios.video.history.promptLabel')}</span>
              <p className="font-mono text-[11px] text-gray-400">{selectedVideo.prompt}</p>
            </div>
          )}
        </div>
      </div>

      {/* Right: Video Gallery Grid */}
      <div className="lg:col-span-5 flex flex-col gap-3">
        <div className="flex items-center justify-between text-xs text-gray-400 px-1">
          <span>{t('studios.video.history.savedCountLabel')} <strong>{videos.length}</strong></span>
        </div>

        <div className="flex flex-col gap-2 max-h-[600px] overflow-y-auto pr-1 scrollbar-thin">
          {videos.map((vid) => {
            const isSelected = selectedVideo?.id === vid.id;
            const dateStr = vid.createdAt ? new Date(vid.createdAt).toLocaleDateString(localeBcp47, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';

            return (
              <div
                key={vid.id}
                onClick={() => setSelectedVideo(vid)}
                className={`p-2.5 rounded-xl border cursor-pointer transition-all flex items-center gap-3 ${
                  isSelected
                    ? 'bg-ide-card border-violet-500 shadow-md ring-1 ring-violet-500/20'
                    : 'bg-ide-card/50 border-ide-border hover:bg-ide-card hover:border-gray-500'
                }`}
              >
                {/* Thumbnail */}
                <div className="w-20 aspect-video rounded-lg overflow-hidden bg-black/80 shrink-0 border border-ide-border relative group flex items-center justify-center">
                  {vid.referenceImageUrl ? (
                    <img src={vid.referenceImageUrl} alt="Thumb" className="w-full h-full object-cover" />
                  ) : (
                    <Film className="w-6 h-6 text-gray-600" />
                  )}
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Play className="w-4 h-4 text-white fill-current" />
                  </div>
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-white font-medium truncate" title={vid.prompt}>
                    {vid.prompt || t('studios.video.history.untitledVideo')}
                  </p>
                  <div className="flex items-center gap-2 text-[10px] text-gray-400 mt-1 font-mono">
                    <span>{vid.model}</span>
                    <span>•</span>
                    <span>{vid.duration}s</span>
                    <span>•</span>
                    <span>{dateStr}</span>
                  </div>
                </div>

                {/* Delete button */}
                <button
                  type="button"
                  onClick={(e) => handleDelete(e, vid.id)}
                  className="p-1.5 rounded-lg hover:bg-red-500/20 text-gray-500 hover:text-red-400 shrink-0 transition-colors"
                  title={t('studios.video.history.deleteTooltip')}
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
