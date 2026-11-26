import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, RotateCcw, Download, Volume2, VolumeX } from 'lucide-react';
import { useTranslation } from '../../context/I18nContext';

export default function AudioPlayer({ src, title, onDownload, fileName = 'audio.mp3', className = '' }) {
  const { t } = useTranslation();
  const displayTitle = title ?? t('studios.voice.audioPlayer.defaultTitle');
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onTimeUpdate = () => setCurrentTime(audio.currentTime);
    const onLoadedMetadata = () => setDuration(audio.duration || 0);
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('ended', onEnded);
    };
  }, [src]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().then(() => setIsPlaying(true)).catch((err) => {
        console.warn('Audio playback failed:', err);
      });
    }
  };

  const handleSeek = (e) => {
    const audio = audioRef.current;
    if (!audio) return;
    const time = parseFloat(e.target.value);
    audio.currentTime = time;
    setCurrentTime(time);
  };

  const handleRestart = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    setCurrentTime(0);
    audio.play().then(() => setIsPlaying(true)).catch(() => {});
  };

  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isMuted) {
      audio.muted = false;
      setIsMuted(false);
    } else {
      audio.muted = true;
      setIsMuted(true);
    }
  };

  const handleVolumeChange = (e) => {
    const val = parseFloat(e.target.value);
    setVolume(val);
    const audio = audioRef.current;
    if (audio) {
      audio.volume = val;
      audio.muted = val === 0;
      setIsMuted(val === 0);
    }
  };

  const handleDownload = () => {
    if (onDownload) {
      onDownload();
      return;
    }
    if (!src) return;
    const a = document.createElement('a');
    a.href = src;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const formatTime = (secs) => {
    if (isNaN(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (!src) return null;

  return (
    <div className={`p-3.5 rounded-xl bg-ide-card/90 border border-ide-border flex flex-col gap-2.5 shadow-lg select-none ${className}`}>
      <audio ref={audioRef} src={src} preload="metadata" />

      {/* Header Info & Actions */}
      <div className="flex items-center justify-between text-xs text-gray-300">
        <div className="flex items-center gap-2 truncate pr-2">
          <span className="font-medium text-white truncate max-w-[240px]" title={displayTitle}>
            {displayTitle}
          </span>
          {isPlaying && (
            <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-mono">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
              {t('studios.voice.audioPlayer.playingBadge')}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleDownload}
          className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-ide-subpanel transition-colors"
          title={t('studios.voice.audioPlayer.downloadTooltip')}
        >
          <Download className="w-4 h-4" />
        </button>
      </div>

      {/* Scrubber & Waveform visualizer */}
      <div className="flex flex-col gap-1">
        <div className="relative flex items-center">
          <input
            type="range"
            min={0}
            max={duration || 100}
            step="0.01"
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1.5 bg-gray-700/60 rounded-lg appearance-none cursor-pointer accent-emerald-500 hover:h-2 transition-all"
          />
        </div>
        <div className="flex justify-between text-[11px] font-mono text-gray-400 px-0.5">
          <span>{formatTime(currentTime)}</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>

      {/* Controls Row */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="w-9 h-9 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white flex items-center justify-center shadow-md shadow-emerald-950/40 transition-all hover:scale-105 active:scale-95"
            title={isPlaying ? t('studios.voice.audioPlayer.pauseTooltip') : t('studios.voice.audioPlayer.playTooltip')}
          >
            {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={handleRestart}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-ide-subpanel transition-colors"
            title={t('studios.voice.audioPlayer.restartTooltip')}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Volume */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleMute}
            className="p-1 text-gray-400 hover:text-gray-200 transition-colors"
            title={isMuted ? t('studios.voice.audioPlayer.unmuteTooltip') : t('studios.voice.audioPlayer.muteTooltip')}
          >
            {isMuted || volume === 0 ? (
              <VolumeX className="w-3.5 h-3.5 text-rose-400" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-gray-400" />
            )}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step="0.05"
            value={isMuted ? 0 : volume}
            onChange={handleVolumeChange}
            className="w-16 h-1 bg-gray-700/60 rounded appearance-none cursor-pointer accent-emerald-500"
          />
        </div>
      </div>
    </div>
  );
}
