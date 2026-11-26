import React, { useRef, useState, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Download,
  Share2,
  Check,
  Film
} from 'lucide-react';
import { useTranslation } from '../../context/I18nContext';

export default function VideoPlayer({
  src,
  poster = null,
  title,
  aspectRatio = '16:9',
  onDownload = null
}) {
  const { t } = useTranslation();
  const displayTitle = title ?? t('studios.video.player.defaultTitle');
  const videoRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoop, setIsLoop] = useState(true);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => setCurrentTime(video.currentTime);
    const handleLoadedMetadata = () => setDuration(video.duration || 0);
    const handleEnded = () => {
      if (!isLoop) setIsPlaying(false);
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('ended', handleEnded);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('ended', handleEnded);
    };
  }, [isLoop]);

  const togglePlay = () => {
    if (!videoRef.current) return;
    if (isPlaying) {
      videoRef.current.pause();
      setIsPlaying(false);
    } else {
      videoRef.current.play().then(() => setIsPlaying(true)).catch(() => {});
    }
  };

  const handleSeek = (e) => {
    const time = parseFloat(e.target.value);
    setCurrentTime(time);
    if (videoRef.current) {
      videoRef.current.currentTime = time;
    }
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const handleSpeedChange = (speed) => {
    setPlaybackRate(speed);
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  };

  const handleFullscreen = () => {
    if (videoRef.current) {
      if (videoRef.current.requestFullscreen) {
        videoRef.current.requestFullscreen();
      }
    }
  };

  const handleCopyLink = () => {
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
      <div className="w-full aspect-video rounded-xl bg-ide-panel/60 border border-dashed border-ide-border flex flex-col items-center justify-center text-gray-500 p-6 text-center">
        <Film className="w-12 h-12 text-gray-600 mb-2 stroke-1" />
        <p className="text-xs font-medium text-gray-400">{t('studios.video.player.emptyTitle')}</p>
        <p className="text-[11px] text-gray-500 mt-1">{t('studios.video.player.emptyHint')}</p>
      </div>
    );
  }

  const aspectClass = aspectRatio === '9:16'
    ? 'aspect-[9/16] max-w-[320px] mx-auto'
    : aspectRatio === '1:1'
    ? 'aspect-square max-w-[450px] mx-auto'
    : 'aspect-video w-full';

  return (
    <div className="w-full rounded-xl overflow-hidden bg-black/90 border border-ide-border shadow-xl flex flex-col">
      {/* Video Container */}
      <div className={`relative ${aspectClass} bg-black flex items-center justify-center group`} title={displayTitle}>
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          loop={isLoop}
          muted={isMuted}
          playsInline
          className="w-full h-full object-contain cursor-pointer"
          onClick={togglePlay}
        />

        {/* Big Overlay Play Button on Pause */}
        {!isPlaying && (
          <button
            type="button"
            onClick={togglePlay}
            className="absolute inset-0 m-auto w-16 h-16 rounded-full bg-purple-600/90 text-white flex items-center justify-center shadow-2xl hover:bg-purple-500 hover:scale-110 transition-all pointer-events-auto"
            title={t('studios.video.player.playTooltip')}
          >
            <Play className="w-8 h-8 fill-current ml-1" />
          </button>
        )}
      </div>

      {/* Control Bar */}
      <div className="p-3 bg-ide-panel border-t border-ide-border select-none">
        {/* Timeline Slider */}
        <div className="flex items-center gap-2 mb-2">
          <span className="text-[10px] font-mono text-gray-400 w-8">{formatTime(currentTime)}</span>
          <input
            type="range"
            min={0}
            max={duration || 100}
            step={0.05}
            value={currentTime}
            onChange={handleSeek}
            className="flex-1 h-1 bg-ide-subpanel rounded-lg appearance-none cursor-pointer accent-purple-500"
          />
          <span className="text-[10px] font-mono text-gray-400 w-8 text-right">{formatTime(duration)}</span>
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlay}
              className="p-1.5 rounded-lg bg-ide-subpanel hover:bg-purple-600 text-white transition-colors"
              title={isPlaying ? t('studios.video.player.pauseTooltip') : t('studios.video.player.playTooltip')}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                if (videoRef.current) videoRef.current.currentTime = 0;
              }}
              className="p-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card text-gray-400 hover:text-white transition-colors"
              title={t('studios.video.player.restartTooltip')}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setIsLoop(!isLoop)}
              className={`px-2 py-1 rounded text-[10px] font-medium border transition-colors ${
                isLoop
                  ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                  : 'bg-ide-subpanel text-gray-400 border-ide-border'
              }`}
              title={t('studios.video.player.loopTooltip')}
            >
              {t('studios.video.player.loopLabel')}
            </button>

            {/* Playback speed selector */}
            <div className="hidden sm:flex items-center gap-0.5 ml-1 border-l border-ide-border pl-2">
              {[0.5, 1.0, 1.5, 2.0].map(speed => (
                <button
                  key={speed}
                  type="button"
                  onClick={() => handleSpeedChange(speed)}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                    playbackRate === speed
                      ? 'bg-purple-600 text-white'
                      : 'text-gray-400 hover:text-white'
                  }`}
                >
                  {speed}x
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              className="p-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card text-gray-400 hover:text-white transition-colors"
              title={isMuted ? t('studios.video.player.unmuteTooltip') : t('studios.video.player.muteTooltip')}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleCopyLink}
              className="p-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card text-gray-400 hover:text-white transition-colors"
              title={t('studios.video.player.copyLinkTooltip')}
            >
              {isCopied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
            </button>

            <a
              href={src}
              download="byokspace_generated_video.mp4"
              onClick={onDownload}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium transition-colors"
              title={t('studios.video.player.downloadTooltip')}
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t('studios.video.player.downloadLabel')}</span>
            </a>

            <button
              type="button"
              onClick={handleFullscreen}
              className="p-1.5 rounded-lg bg-ide-subpanel hover:bg-ide-card text-gray-400 hover:text-white transition-colors"
              title={t('studios.video.player.fullscreenTooltip')}
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
