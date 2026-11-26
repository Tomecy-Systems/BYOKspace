import React, { useRef, useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Download,
  Share2,
  Check,
  Music,
  Repeat
} from 'lucide-react';
import { useTranslation } from '../../context/I18nContext';

export default function MusicPlayer({
  src,
  title,
  subtitle = '',
  onDownload = null
}) {
  const { t } = useTranslation();
  const displayTitle = title ?? t('studios.music.player.defaultTitle');
  const audioRef = useRef(null);
  const canvasRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoop, setIsLoop] = useState(false);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => setCurrentTime(audio.currentTime);
    const handleLoadedMetadata = () => setDuration(audio.duration || 0);
    const handleEnded = () => {
      if (!isLoop) setIsPlaying(false);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
    };
  }, [isLoop]);

  // Animated Waveform Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animId;

    const bars = 48;
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const progress = duration > 0 ? currentTime / duration : 0;
      const activeBar = Math.floor(progress * bars);

      const barWidth = (canvas.width - (bars * 2)) / bars;

      for (let i = 0; i < bars; i++) {
        // Pseudo-waveform height based on bar index & play state
        const seed = Math.sin(i * 0.4) * 0.4 + Math.cos(i * 0.8) * 0.3 + 0.5;
        const dynamicFactor = isPlaying ? Math.sin(Date.now() * 0.008 + i * 0.3) * 0.15 + 0.85 : 1;
        const barHeight = Math.max(4, seed * canvas.height * 0.85 * dynamicFactor);

        const x = i * (barWidth + 2);
        const y = (canvas.height - barHeight) / 2;

        if (i <= activeBar) {
          ctx.fillStyle = '#f59e0b'; // Amber 500 active
        } else {
          ctx.fillStyle = '#4b5563'; // Gray 600 inactive
        }

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      if (isPlaying) {
        animId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      if (animId) cancelAnimationFrame(animId);
    };
  }, [isPlaying, currentTime, duration]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const handleSeek = (e) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (audioRef.current) {
      audioRef.current.currentTime = time;
    }
  };

  const handleCanvasClick = (e) => {
    const canvas = canvasRef.current;
    if (!canvas || duration <= 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const pct = Math.max(0, Math.min(1, x / rect.width));
    const newTime = pct * duration;
    setCurrentTime(newTime);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  };

  const toggleMute = () => {
    if (!audioRef.current) return;
    audioRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleCopy = () => {
    if (src) {
      navigator.clipboard.writeText(src).then(() => {
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
      });
    }
  };

  const formatTime = (secs) => {
    if (isNaN(secs) || secs < 0) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  if (!src) {
    return (
      <div className="w-full p-6 rounded-xl bg-ide-panel/60 border border-dashed border-ide-border flex flex-col items-center justify-center text-gray-500 text-center">
        <Music className="w-10 h-10 text-gray-600 mb-2 stroke-1" />
        <p className="text-xs font-medium text-gray-400">{t('studios.music.player.emptyTitle')}</p>
        <p className="text-[11px] text-gray-500 mt-1">{t('studios.music.player.emptyHint')}</p>
      </div>
    );
  }

  return (
    <div className="w-full rounded-xl bg-ide-panel border border-ide-border p-4 shadow-lg flex flex-col gap-3 select-none">
      <audio ref={audioRef} src={src} loop={isLoop} muted={isMuted} />

      {/* Header Info */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 border border-amber-500/30">
            <Music className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-semibold text-white truncate">{displayTitle}</h4>
            {subtitle && <p className="text-[10px] text-gray-400 truncate">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            className="p-1.5 rounded-lg hover:bg-ide-subpanel text-gray-400 hover:text-white transition-colors"
            title={t('studios.music.player.copyLinkTooltip')}
          >
            {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
          </button>

          <a
            href={src}
            download="byokspace_track.mp3"
            onClick={onDownload}
            className="p-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-medium flex items-center gap-1 transition-colors"
            title={t('studios.music.player.downloadTooltip')}
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden sm:inline text-[11px]">{t('studios.music.player.downloadLabel')}</span>
          </a>
        </div>
      </div>

      {/* Interactive Waveform Canvas */}
      <div className="bg-ide-subpanel/80 rounded-lg p-2 border border-ide-border/60 cursor-pointer" onClick={handleCanvasClick}>
        <canvas ref={canvasRef} width={400} height={48} className="w-full h-12 block" />
      </div>

      {/* Control Bar */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="w-8 h-8 rounded-full bg-amber-500 hover:bg-amber-400 text-black flex items-center justify-center font-bold shadow-md shadow-amber-900/30 transition-transform active:scale-95"
            title={isPlaying ? t('studios.music.player.pauseTooltip') : t('studios.music.player.playTooltip')}
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </button>

          <button
            type="button"
            onClick={() => {
              if (audioRef.current) audioRef.current.currentTime = 0;
            }}
            className="p-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card text-gray-400 hover:text-white transition-colors"
            title={t('studios.music.player.restartTooltip')}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIsLoop(!isLoop)}
            className={`p-1.5 rounded-lg border transition-colors ${
              isLoop
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-ide-subpanel text-gray-400 border-ide-border'
            }`}
            title={t('studios.music.player.loopTooltip')}
          >
            <Repeat className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={toggleMute}
            className="p-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card text-gray-400 hover:text-white transition-colors"
            title={isMuted ? t('studios.music.player.unmuteTooltip') : t('studios.music.player.muteTooltip')}
          >
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Time display */}
        <div className="text-[11px] font-mono text-gray-400">
          <span>{formatTime(currentTime)}</span>
          <span className="mx-1 text-gray-600">/</span>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
    </div>
  );
}
