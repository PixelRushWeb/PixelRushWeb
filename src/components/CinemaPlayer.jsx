import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  RotateCcw,
  RotateCw,
  Settings,
  AlertCircle,
  Loader2,
  X,
  FastForward,
  Bookmark,
  Heart,
  Share2,
  Check,
} from 'lucide-react';

export function CinemaPlayer({ movie, onClose, onProgressUpdate, onToggleWatchlist, onToggleFavorite, isWatchlisted, isFavorited }) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState(null);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const controlsTimeoutRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      if (video.duration && onProgressUpdate) {
        onProgressUpdate(movie.id, video.currentTime, video.duration);
      }
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
      setIsLoading(false);
      // Restore saved progress if available
      if (movie.savedProgress && movie.savedProgress > 0 && movie.savedProgress < video.duration - 5) {
        video.currentTime = movie.savedProgress;
      }
    };

    const handleError = () => {
      setIsLoading(false);
      setErrorMsg('Failed to load video stream. The source format may not be supported or the network link is blocked.');
    };

    const handleWaiting = () => setIsLoading(true);
    const handlePlaying = () => {
      setIsLoading(false);
      setErrorMsg(null);
    };

    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('error', handleError);
    video.addEventListener('waiting', handleWaiting);
    video.addEventListener('playing', handlePlaying);

    return () => {
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('error', handleError);
      video.removeEventListener('waiting', handleWaiting);
      video.removeEventListener('playing', handlePlaying);
    };
  }, [movie]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      const video = videoRef.current;
      if (!video) return;

      if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight') {
        video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
      } else if (e.code === 'ArrowLeft') {
        video.currentTime = Math.max(0, video.currentTime - 10);
      } else if (e.code === 'KeyF') {
        toggleFullscreen();
      } else if (e.code === 'KeyM') {
        toggleMute();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      video.play().then(() => setIsPlaying(true)).catch(() => {
        setErrorMsg('Autoplay blocked or video format unsupported.');
      });
    }
  };

  const handleSeek = (e) => {
    const val = Number(e.target.value);
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = val;
    setCurrentTime(val);
  };

  const handleVolumeChange = (e) => {
    const val = Number(e.target.value);
    setVolume(val);
    const video = videoRef.current;
    if (video) {
      video.volume = val;
      setIsMuted(val === 0);
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isMuted) {
      video.volume = volume || 1;
      setIsMuted(false);
    } else {
      video.volume = 0;
      setIsMuted(true);
    }
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const changeSpeed = (speed) => {
    setPlaybackSpeed(speed);
    const video = videoRef.current;
    if (video) video.playbackRate = speed;
    setShowSpeedMenu(false);
  };

  const formatTime = (secs) => {
    if (isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    const h = Math.floor(m / 60);
    const remM = m % 60;
    if (h > 0) {
      return `${h}:${String(remM).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    controlsTimeoutRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3500);
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-md"
    >
      <div className="relative w-full max-w-6xl aspect-video bg-black rounded-2xl overflow-hidden shadow-2xl border border-[var(--border-subtle)] flex flex-col group">
        {/* Top Header Bar */}
        <div
          className={`absolute top-0 left-0 right-0 z-20 flex items-center justify-between p-4 bg-gradient-to-b from-black/80 to-transparent transition-opacity duration-300 ${
            showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex items-center space-x-3">
            <span className="px-2.5 py-1 bg-[var(--primary)] text-black font-display font-bold text-xs rounded-md uppercase tracking-wider">
              PixelRush Cinema
            </span>
            <h2 className="font-display font-bold text-white text-lg truncate max-w-md">
              {movie.title} <span className="text-xs text-[var(--text-muted)] font-normal">({movie.releaseYear})</span>
            </h2>
          </div>
          <div className="flex items-center space-x-2">
            <button
              type="button"
              onClick={onToggleWatchlist}
              className={`p-2 rounded-xl border transition-colors ${
                isWatchlisted
                  ? 'bg-amber-500/20 border-amber-500/50 text-amber-400'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'
              }`}
              title="Watchlist"
            >
              <Bookmark className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onToggleFavorite}
              className={`p-2 rounded-xl border transition-colors ${
                isFavorited
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-500'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'
              }`}
              title="Favorite"
            >
              <Heart className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-rose-600 hover:border-rose-600 transition-colors"
              title="Close Player"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Video Element */}
        <div className="relative w-full h-full flex items-center justify-center bg-black cursor-pointer" onClick={togglePlay}>
          <video
            ref={videoRef}
            src={movie.videoUrl}
            poster={movie.banner || movie.thumbnail}
            crossOrigin="anonymous"
            className="w-full h-full object-contain"
            playsInline
          >
            {showSubtitles && movie.subtitlesUrl && (
              <track kind="subtitles" src={movie.subtitlesUrl} srcLang="en" label="English" default />
            )}
          </video>

          {/* Loading Spinner */}
          {isLoading && !errorMsg && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 pointer-events-none">
              <Loader2 className="h-12 w-12 text-[var(--primary)] animate-spin mb-2" />
              <p className="text-xs text-[var(--text-secondary)] font-mono">Loading streaming source...</p>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 p-6 text-center">
              <AlertCircle className="h-12 w-12 text-rose-500 mb-3" />
              <h3 className="font-display font-bold text-white text-lg mb-1">Playback Error</h3>
              <p className="text-sm text-[var(--text-secondary)] max-w-md mb-4">{errorMsg}</p>
              <div className="flex items-center space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setIsLoading(true);
                    if (videoRef.current) {
                      videoRef.current.load();
                      videoRef.current.play().catch(() => {});
                    }
                  }}
                  className="px-4 py-2 bg-[var(--primary)] text-black font-display font-bold text-xs rounded-xl hover:brightness-110 transition-all"
                >
                  Retry Stream
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] text-xs rounded-xl hover:bg-[var(--bg-surface-hover)] transition-all"
                >
                  Back to Catalog
                </button>
              </div>
            </div>
          )}

          {/* Center Play Overlay on Pause */}
          {!isPlaying && !isLoading && !errorMsg && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/30 pointer-events-none">
              <div className="w-16 h-16 rounded-full bg-[var(--primary)] text-black flex items-center justify-center shadow-lg shadow-black/50">
                <Play className="h-8 w-8 ml-1 fill-black" />
              </div>
            </div>
          )}
        </div>

        {/* Bottom Controls Bar */}
        <div
          className={`absolute bottom-0 left-0 right-0 z-20 p-4 bg-gradient-to-t from-black via-black/80 to-transparent transition-opacity duration-300 flex flex-col space-y-2 ${
            showControls ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          {/* Timeline slider */}
          <div className="relative flex items-center group/slider">
            <input
              type="range"
              min={0}
              max={duration || 100}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[var(--primary)] hover:h-2 transition-all"
            />
          </div>

          <div className="flex items-center justify-between text-xs text-white">
            <div className="flex items-center space-x-3">
              <button type="button" onClick={togglePlay} className="p-1 hover:text-[var(--primary)] transition-colors">
                {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (videoRef.current) videoRef.current.currentTime -= 10;
                }}
                className="p-1 hover:text-[var(--primary)] transition-colors"
                title="Rewind 10s"
              >
                <RotateCcw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (videoRef.current) videoRef.current.currentTime += 10;
                }}
                className="p-1 hover:text-[var(--primary)] transition-colors"
                title="Fast Forward 10s"
              >
                <RotateCw className="h-4 w-4" />
              </button>

              <div className="flex items-center space-x-2 group/vol">
                <button type="button" onClick={toggleMute} className="p-1 hover:text-[var(--primary)] transition-colors">
                  {isMuted || volume === 0 ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="w-20 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[var(--primary)]"
                />
              </div>

              <span className="font-mono text-xs text-[var(--text-secondary)]">
                {formatTime(currentTime)} / {formatTime(duration)}
              </span>
            </div>

            <div className="flex items-center space-x-3">
              {/* Playback speed menu */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowSpeedMenu(!showSpeedMenu)}
                  className="px-2 py-1 rounded bg-white/10 font-mono text-xs hover:bg-white/20 transition-colors"
                >
                  {playbackSpeed}x
                </button>
                {showSpeedMenu && (
                  <div className="absolute bottom-full right-0 mb-2 w-28 bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-xl shadow-xl overflow-hidden py-1 z-30">
                    {[0.5, 0.75, 1, 1.25, 1.5, 2].map((spd) => (
                      <button
                        key={spd}
                        type="button"
                        onClick={() => changeSpeed(spd)}
                        className={`w-full px-3 py-1.5 text-left text-xs font-mono flex items-center justify-between hover:bg-[var(--bg-surface-hover)] ${
                          playbackSpeed === spd ? 'text-[var(--primary)] font-bold' : 'text-white'
                        }`}
                      >
                        <span>{spd}x</span>
                        {playbackSpeed === spd && <Check className="h-3 w-3" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {movie.subtitlesUrl && (
                <button
                  type="button"
                  onClick={() => setShowSubtitles(!showSubtitles)}
                  className={`px-2 py-1 rounded text-xs font-mono transition-colors ${
                    showSubtitles ? 'bg-[var(--primary)] text-black font-bold' : 'bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  CC
                </button>
              )}

              <button type="button" onClick={toggleFullscreen} className="p-1 hover:text-[var(--primary)] transition-colors">
                {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
