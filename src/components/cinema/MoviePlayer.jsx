import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  Bookmark,
  Check,
  Heart,
  Loader2,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture2,
  Play,
  RectangleHorizontal,
  RefreshCcw,
  RotateCcw,
  RotateCw,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import Hls from 'hls.js';
import { CinemaImage } from './CinemaImage.jsx';
import { verifyStream } from '../../services/cinemaApi.js';
import {
  canPlayMovie,
  formatTime,
  getSafeTrailerEmbedUrl,
  isHlsUrl,
  isImageMediaUrl,
  sanitizeEmbedUrl,
  sanitizeMediaUrl,
  sanitizeVideoUrl,
} from '../../utils/cinemaHelpers.js';

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function srtToVtt(srtText) {
  const clean = String(srtText || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/^\uFEFF/, '')
    .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2');
  return `WEBVTT\n\n${clean}`;
}

export function MoviePlayer({
  movie,
  mode = 'auto', // 'auto' | 'stream' | 'embed' | 'trailer'
  initialProgress = 0,
  onClose,
  onProgressUpdate,
  onToggleWatchlist,
  onToggleFavorite,
  isWatchlisted = false,
  isFavorited = false,
}) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const controlsTimerRef = useRef(null);
  const restoredRef = useRef(false);

  const rawVideoUrl = String(movie?.videoUrl || '').trim();
  const isPosterUsedAsVideo = isImageMediaUrl(rawVideoUrl);
  const safeVideoUrl = sanitizeVideoUrl(rawVideoUrl);
  const safeEmbedUrl = sanitizeEmbedUrl(movie?.embedUrl);
  const safeTrailerUrl = getSafeTrailerEmbedUrl(movie?.trailerKey);
  const safeSubtitleUrl = sanitizeMediaUrl(movie?.subtitlesUrl);

  const hasDirectStream = canPlayMovie(movie) && Boolean(safeVideoUrl);
  const activeMode =
    mode === 'trailer' && safeTrailerUrl
      ? 'trailer'
      : mode === 'embed' && safeEmbedUrl
        ? 'embed'
        : hasDirectStream
          ? 'stream'
          : safeEmbedUrl
            ? 'embed'
            : safeTrailerUrl
              ? 'trailer'
              : 'unavailable';

  const isIframeMode = activeMode === 'embed' || activeMode === 'trailer';
  const iframeSrc = activeMode === 'embed' ? safeEmbedUrl : activeMode === 'trailer' ? safeTrailerUrl : '';
  const isAuthorized = activeMode === 'stream';
  const hlsStream = isAuthorized && isHlsUrl(safeVideoUrl);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(Number(movie?.durationSec || 0));
  const [bufferedEnd, setBufferedEnd] = useState(0);
  const [metadataLoaded, setMetadataLoaded] = useState(false);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [theaterMode, setTheaterMode] = useState(false);
  const [isLoading, setIsLoading] = useState(!isIframeMode);
  const [errorMsg, setErrorMsg] = useState(null);
  const [diagnostics, setDiagnostics] = useState(null);
  const [checkingHealth, setCheckingHealth] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(Boolean(safeSubtitleUrl));
  const [resolvedSubtitleUrl, setResolvedSubtitleUrl] = useState('');
  const [showControls, setShowControls] = useState(true);
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverPos, setHoverPos] = useState(0);
  const [resumeBanner, setResumeBanner] = useState(null);
  const [pipSupported, setPipSupported] = useState(false);

  useEffect(() => {
    setPipSupported(typeof document !== 'undefined' && Boolean(document.pictureInPictureEnabled));
  }, []);

  // Load .vtt or convert .srt subtitles into WebVTT Blob URL safely
  useEffect(() => {
    let cancelled = false;
    let objectUrl = '';
    setResolvedSubtitleUrl('');
    if (!safeSubtitleUrl) return undefined;

    if (/\.srt(\?|#|$)/i.test(safeSubtitleUrl)) {
      fetch(safeSubtitleUrl)
        .then((res) => (res.ok ? res.text() : ''))
        .then((txt) => {
          if (cancelled || !txt) return;
          const vttBlob = new Blob([srtToVtt(txt)], { type: 'text/vtt' });
          objectUrl = URL.createObjectURL(vttBlob);
          setResolvedSubtitleUrl(objectUrl);
        })
        .catch(() => {
          if (!cancelled) setResolvedSubtitleUrl('');
        });
    } else {
      setResolvedSubtitleUrl(safeSubtitleUrl);
    }

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [safeSubtitleUrl]);

  const runDiagnostics = useCallback(async (urlToCheck) => {
    if (!urlToCheck) return;
    setCheckingHealth(true);
    try {
      const result = await verifyStream(urlToCheck);
      setDiagnostics(result);
    } catch (err) {
      setDiagnostics({ ok: false, error: err.message });
    } finally {
      setCheckingHealth(false);
    }
  }, []);

  useEffect(() => {
    restoredRef.current = false;
    setMetadataLoaded(false);
    setCurrentTime(0);
    setDuration(Number(movie?.durationSec || 0));
    setBufferedEnd(0);
    setErrorMsg(null);
    setDiagnostics(null);
    setResumeBanner(null);

    if (isIframeMode) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    if (isPosterUsedAsVideo) {
      setIsLoading(false);
      setErrorMsg('Invalid source rejected: an image poster URL was provided instead of a video stream.');
      return;
    }
    if (!isAuthorized) {
      setIsLoading(false);
      setErrorMsg('No verified free stream, authorized embed, or trailer is available for this title inside PixelRush.');
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    // Pre-flight browser codec compatibility verification for direct containers
    if (!hlsStream) {
      if (/\.webm(\?|#|$)/i.test(safeVideoUrl) && video.canPlayType('video/webm') === '') {
        setIsLoading(false);
        setErrorMsg('Your browser does not support WebM video decoding for this file.');
        return;
      }
      if (/\.mkv(\?|#|$)/i.test(safeVideoUrl)) {
        setIsLoading(false);
        setErrorMsg('Incompatible format (.mkv): this browser requires MP4, WebM, or HLS (.m3u8).');
        return;
      }
    }

    let hlsInstance = null;

    if (hlsStream) {
      const canNativeHls =
        video.canPlayType('application/vnd.apple.mpegurl') !== '' ||
        video.canPlayType('application/x-mpegURL') !== '';
      if (canNativeHls) {
        video.src = safeVideoUrl;
      } else if (Hls.isSupported()) {
        hlsInstance = new Hls({
          enableWorker: true,
          lowLatencyMode: false,
        });
        hlsInstance.loadSource(safeVideoUrl);
        hlsInstance.attachMedia(video);
        hlsInstance.on(Hls.Events.MANIFEST_PARSED, () => {
          setIsLoading(false);
          video.play().catch(() => {
            setIsPlaying(false);
          });
        });
        hlsInstance.on(Hls.Events.ERROR, (_event, data) => {
          if (data?.fatal) {
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
              hlsInstance?.startLoad();
            } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
              hlsInstance?.recoverMediaError();
            } else {
              hlsInstance?.destroy();
              setIsLoading(false);
              setErrorMsg('Unable to decode this HLS (.m3u8) stream or CORS blocked manifest access.');
              runDiagnostics(safeVideoUrl);
            }
          }
        });
      } else {
        setIsLoading(false);
        setErrorMsg('This browser does not support HLS (.m3u8) video playback.');
        return;
      }
    } else if (video.src !== safeVideoUrl) {
      video.src = safeVideoUrl;
    }

    const onLoadedMetadata = () => {
      setMetadataLoaded(true);
      if (Number.isFinite(video.duration) && video.duration > 0) {
        setDuration(video.duration);
      }
      setIsLoading(false);
      setErrorMsg(null);
      if (!restoredRef.current && initialProgress > 5) {
        const cap = Number.isFinite(video.duration) && video.duration > 20 ? video.duration - 10 : initialProgress;
        if (initialProgress < cap) {
          video.currentTime = initialProgress;
          setCurrentTime(initialProgress);
          setResumeBanner(`Resumed at ${formatTime(initialProgress)}`);
          setTimeout(() => setResumeBanner(null), 3500);
        }
        restoredRef.current = true;
      }
    };

    const onDurationChange = () => {
      if (Number.isFinite(video.duration) && video.duration > 0) {
        setDuration(video.duration);
      }
    };

    const onTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      const validDur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration;
      if (video.currentTime > 1 && validDur > 0 && onProgressUpdate) {
        onProgressUpdate(movie, video.currentTime, validDur);
      }
    };

    const onProgress = () => {
      if (video.buffered && video.buffered.length > 0) {
        setBufferedEnd(video.buffered.end(video.buffered.length - 1));
      }
    };

    const onWaiting = () => setIsLoading(true);
    const onCanPlay = () => setIsLoading(false);
    const onPlaying = () => {
      setIsLoading(false);
      setIsPlaying(true);
      setErrorMsg(null);
    };
    const onPause = () => setIsPlaying(false);
    const onError = () => {
      setIsLoading(false);
      const code = video.error?.code;
      let msg = 'Unable to play this video stream.';
      if (code === 1) msg = 'Video loading was aborted.';
      else if (code === 2) msg = 'Network error interrupted the video stream.';
      else if (code === 3) msg = 'Browser could not decode this video format or codec.';
      else if (code === 4) msg = 'This video source is unavailable, blocked by CORS, or uses an unsupported format.';
      setErrorMsg(msg);
      runDiagnostics(safeVideoUrl);
    };

    video.addEventListener('loadedmetadata', onLoadedMetadata);
    video.addEventListener('durationchange', onDurationChange);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('progress', onProgress);
    video.addEventListener('waiting', onWaiting);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('pause', onPause);
    video.addEventListener('error', onError);

    if (!hlsInstance) {
      video.play().catch(() => {
        setIsPlaying(false);
        setIsLoading(false);
      });
    }

    return () => {
      if (hlsInstance) {
        hlsInstance.destroy();
      }
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
      video.removeEventListener('durationchange', onDurationChange);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('progress', onProgress);
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('error', onError);
    };
  }, [movie?.id, safeVideoUrl, isPosterUsedAsVideo, isAuthorized, isIframeMode, hlsStream, runDiagnostics]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || errorMsg) return;
    if (video.paused) {
      video.play().catch(() => setErrorMsg('Click Play again or run stream diagnostics below.'));
    } else {
      video.pause();
    }
  }, [errorMsg]);

  const applyVolume = useCallback((nextVal) => {
    const clamped = Math.max(0, Math.min(1, Number(nextVal)));
    setVolume(clamped);
    setIsMuted(clamped === 0);
    if (videoRef.current) {
      videoRef.current.volume = clamped;
      videoRef.current.muted = clamped === 0;
    }
  }, []);

  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    video.muted = nextMuted;
    if (!nextMuted && volume === 0) {
      setVolume(0.75);
      video.volume = 0.75;
    }
  }, [isMuted, volume]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const togglePiP = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else if (document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
      }
    } catch {
      // ignore unsupported PiP error
    }
  }, []);

  const seekBy = useCallback(
    (delta) => {
      const video = videoRef.current;
      if (!video) return;
      const maxDur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : duration;
      const next = Math.max(0, maxDur > 0 ? Math.min(maxDur, video.currentTime + delta) : video.currentTime + delta);
      video.currentTime = next;
      setCurrentTime(next);
    },
    [duration],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if (e.code === 'Space' || e.code === 'KeyK') {
        e.preventDefault();
        togglePlay();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyL') {
        e.preventDefault();
        seekBy(10);
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyJ') {
        e.preventDefault();
        seekBy(-10);
      } else if (e.code === 'ArrowUp') {
        e.preventDefault();
        applyVolume(volume + 0.1);
      } else if (e.code === 'ArrowDown') {
        e.preventDefault();
        applyVolume(volume - 0.1);
      } else if (e.code === 'KeyM') {
        e.preventDefault();
        toggleMute();
      } else if (e.code === 'KeyF') {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.code === 'KeyT') {
        e.preventDefault();
        setTheaterMode((prev) => !prev);
      } else if (e.code === 'KeyC' && safeSubtitleUrl) {
        e.preventDefault();
        setShowSubtitles((prev) => !prev);
      } else if (e.code === 'Escape' && !document.fullscreenElement) {
        onClose?.();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, seekBy, applyVolume, volume, toggleMute, toggleFullscreen, safeSubtitleUrl, onClose]);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    controlsTimerRef.current = setTimeout(() => {
      if (isPlaying) setShowControls(false);
    }, 3000);
  };

  useEffect(() => {
    return () => {
      if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
    };
  }, []);

  const handleCheckStream = () => {
    runDiagnostics(safeVideoUrl);
  };

  const handleRetry = () => {
    setErrorMsg(null);
    setDiagnostics(null);
    setIsLoading(true);
    const video = videoRef.current;
    if (video) {
      video.load();
      video.play().catch(() => setIsLoading(false));
    }
  };

  const changeSpeed = (spd) => {
    setPlaybackSpeed(spd);
    if (videoRef.current) videoRef.current.playbackRate = spd;
    setShowSpeedMenu(false);
  };

  const effectiveDuration = duration > 0 ? duration : Number(movie?.durationSec || 0);
  const progressPct = effectiveDuration > 0 ? Math.min(100, (currentTime / effectiveDuration) * 100) : 0;
  const bufferedPct = effectiveDuration > 0 ? Math.min(100, (bufferedEnd / effectiveDuration) * 100) : 0;
  const posterArtwork = sanitizeMediaUrl(movie?.thumbnail || movie?.banner);

  return createPortal(
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      role="dialog"
      aria-label={`Playing ${movie?.title || 'Movie'}`}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-md"
    >
      <div
        className={`relative flex flex-col justify-center bg-black overflow-hidden transition-all duration-200 ${
          theaterMode || isFullscreen
            ? 'h-full w-full max-w-none max-h-screen rounded-none border-0'
            : 'h-full w-full max-w-[1440px] max-h-screen sm:aspect-video sm:h-auto sm:max-h-[94vh] sm:rounded-2xl sm:border sm:border-[var(--border-subtle)]'
        }`}
      >
        {/* Top Overlay Bar with Movie Artwork */}
        <div
          className={`absolute left-0 right-0 top-0 z-30 flex items-center justify-between gap-4 bg-gradient-to-b from-black/92 via-black/55 to-transparent p-4 sm:p-6 transition-opacity duration-200 ${
            showControls || errorMsg || isIframeMode ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex min-w-0 items-center gap-3">
            {posterArtwork && (
              <div className="hidden sm:block h-12 w-8 shrink-0 overflow-hidden rounded-md border border-white/15 bg-black">
                <CinemaImage
                  src={posterArtwork}
                  alt={`${movie?.title || 'Movie'} artwork`}
                  title={movie?.title || 'Movie'}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="truncate font-display text-base sm:text-xl font-bold text-white">
                {movie?.title}
                {activeMode === 'trailer' && ' — Official Trailer'}
              </h2>
              <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                <span>{movie?.releaseYear || 'Classic'}</span>
                {activeMode === 'trailer' ? (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="text-[var(--accent-secondary)]">Official Trailer</span>
                  </>
                ) : activeMode === 'embed' ? (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="text-emerald-400">Authorized Free Embed</span>
                  </>
                ) : movie?.sourceType ? (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span>{movie.sourceType}</span>
                  </>
                ) : null}
                {movie?.licenseInfo && activeMode === 'stream' && (
                  <>
                    <span aria-hidden="true"> · </span>
                    <span className="text-emerald-400">{movie.licenseInfo}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleWatchlist && (
              <button
                type="button"
                onClick={() => onToggleWatchlist(movie)}
                aria-label={isWatchlisted ? 'Remove from watchlist' : 'Add to watchlist'}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  isWatchlisted
                    ? 'border-amber-400/70 bg-amber-500/25 text-amber-300'
                    : 'border-white/15 bg-black/55 text-white hover:bg-white/15'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${isWatchlisted ? 'fill-current' : ''}`} />
              </button>
            )}
            {onToggleFavorite && (
              <button
                type="button"
                onClick={() => onToggleFavorite(movie)}
                aria-label={isFavorited ? 'Remove from favorites' : 'Add to favorites'}
                className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                  isFavorited
                    ? 'border-rose-400/70 bg-rose-500/25 text-rose-300'
                    : 'border-white/15 bg-black/55 text-white hover:bg-white/15'
                }`}
              >
                <Heart className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close video player"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/15 bg-black/55 text-white transition-colors hover:border-rose-500 hover:bg-rose-600 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Resume toast */}
        {resumeBanner && !isIframeMode && (
          <div className="absolute left-1/2 top-20 z-30 -translate-x-1/2 rounded-lg border border-amber-500/40 bg-black/85 px-4 py-1.5 text-xs font-semibold text-amber-300 backdrop-blur-sm">
            {resumeBanner}
          </div>
        )}

        {/* Video / Embed Viewport */}
        <div
          className="relative flex h-full w-full items-center justify-center bg-black cursor-pointer"
          onClick={!isIframeMode ? togglePlay : undefined}
        >
          {isIframeMode && iframeSrc ? (
            <iframe
              title={`${movie?.title || 'Title'} ${activeMode === 'trailer' ? 'official trailer' : 'player'}`}
              src={iframeSrc}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              className="h-full w-full pt-14"
            />
          ) : (
            isAuthorized && (
              <video
                ref={videoRef}
                src={!hlsStream ? safeVideoUrl : undefined}
                poster={sanitizeMediaUrl(movie?.banner || movie?.thumbnail)}
                preload="metadata"
                playsInline
                crossOrigin={resolvedSubtitleUrl ? 'anonymous' : undefined}
                className="h-full w-full object-contain"
              >
                {resolvedSubtitleUrl && showSubtitles && (
                  <track
                    kind="subtitles"
                    src={resolvedSubtitleUrl}
                    srcLang="en"
                    label="English"
                    default
                  />
                )}
              </video>
            )
          )}

          {!isIframeMode && isLoading && !errorMsg && (
            <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-black/55">
              <Loader2 className="h-12 w-12 animate-spin text-[var(--accent-secondary)] mb-3" />
              <p className="text-sm font-semibold text-white">Loading video stream...</p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">{movie?.sourceType}</p>
            </div>
          )}

          {!isIframeMode && !isPlaying && !isLoading && !errorMsg && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-black/30">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[var(--accent-secondary)] text-black shadow-2xl">
                <Play className="ml-1 h-9 w-9 fill-black" />
              </div>
            </div>
          )}

          {errorMsg && !isIframeMode && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute inset-0 z-40 flex flex-col items-center justify-center bg-black/92 p-6 text-center"
            >
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-rose-500/40 bg-rose-500/15 text-rose-400">
                <AlertCircle className="h-7 w-7" />
              </div>
              <h3 className="font-display text-xl font-bold text-white">Playback Unavailable</h3>
              <p className="mt-2 max-w-md text-sm text-[var(--text-secondary)] leading-relaxed">
                {errorMsg}
              </p>

              {diagnostics && (
                <div className="mt-4 w-full max-w-md space-y-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-left text-xs text-[var(--text-secondary)] tabular-nums">
                  <div>
                    HTTP Status:{' '}
                    <span className={diagnostics.ok ? 'text-emerald-300 font-semibold' : 'text-rose-300 font-semibold'}>
                      {diagnostics.ok ? `Reachable (HTTP ${diagnostics.status})` : diagnostics.status ? `HTTP ${diagnostics.status}` : 'Unreachable'}
                    </span>
                  </div>
                  {diagnostics.contentType && <div>MIME Type: {diagnostics.contentType}</div>}
                  {typeof diagnostics.corsAllowed === 'boolean' && (
                    <div>CORS Header: {diagnostics.corsAllowed ? 'Allowed' : 'Not explicitly exposed (cross-origin)'}</div>
                  )}
                  {diagnostics.sizeMB > 0 && <div>File Size: {diagnostics.sizeMB} MB</div>}
                  {diagnostics.error && <div className="text-rose-300 pt-1">{diagnostics.error}</div>}
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                {isAuthorized && (
                  <>
                    <button
                      type="button"
                      onClick={handleRetry}
                      className="rounded-xl bg-[var(--accent-secondary)] px-5 py-2.5 text-xs font-extrabold text-black hover:brightness-110 cursor-pointer"
                    >
                      Retry Playback
                    </button>
                    <button
                      type="button"
                      onClick={handleCheckStream}
                      disabled={checkingHealth}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-secondary)] cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCcw className={`h-3.5 w-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
                      Run Stream Diagnostics
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-white/20 bg-transparent px-4 py-2.5 text-xs font-bold text-white hover:bg-white/10 cursor-pointer"
                >
                  Back to Cinema
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Controls */}
        {!isIframeMode && (
          <div
            className={`absolute bottom-0 left-0 right-0 z-30 flex flex-col gap-2.5 bg-gradient-to-t from-black via-black/85 to-transparent p-4 sm:p-6 transition-opacity duration-200 ${
              showControls && !errorMsg ? 'opacity-100' : 'opacity-0 pointer-events-none'
            }`}
          >
            {/* Scrubber Timeline */}
            <div
              className="relative flex items-center py-2 cursor-pointer"
              onMouseMove={(e) => {
                if (!effectiveDuration) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                setHoverTime(ratio * effectiveDuration);
                setHoverPos(ratio * 100);
              }}
              onMouseLeave={() => setHoverTime(null)}
            >
              {hoverTime !== null && (
                <div
                  className="pointer-events-none absolute -top-7 -translate-x-1/2 rounded bg-black/90 px-2 py-0.5 font-mono text-[10px] text-white border border-white/15 tabular-nums"
                  style={{ left: `${hoverPos}%` }}
                >
                  {formatTime(hoverTime)}
                </div>
              )}

              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                <div
                  className="absolute inset-y-0 left-0 bg-white/30"
                  style={{ width: `${bufferedPct}%` }}
                />
                <div
                  className="absolute inset-y-0 left-0 bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <input
                type="range"
                aria-label="Playback timeline"
                min={0}
                max={effectiveDuration > 0 ? effectiveDuration : 1}
                step={0.5}
                value={effectiveDuration > 0 ? Math.min(currentTime, effectiveDuration) : 0}
                disabled={!metadataLoaded && effectiveDuration <= 0}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  if (videoRef.current) videoRef.current.currentTime = next;
                  setCurrentTime(next);
                }}
                className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-white">
              {/* Left controls */}
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  className="p-1.5 hover:text-[var(--accent-secondary)] cursor-pointer"
                >
                  {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="h-5 w-5 fill-current" />}
                </button>
                <button
                  type="button"
                  onClick={() => seekBy(-10)}
                  aria-label="Rewind 10 seconds"
                  className="p-1.5 hover:text-[var(--accent-secondary)] cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => seekBy(10)}
                  aria-label="Forward 10 seconds"
                  className="p-1.5 hover:text-[var(--accent-secondary)] cursor-pointer"
                >
                  <RotateCw className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    className="p-1.5 hover:text-[var(--accent-secondary)] cursor-pointer"
                  >
                    {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  </button>
                  <input
                    type="range"
                    aria-label="Volume"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => applyVolume(e.target.value)}
                    className="w-16 sm:w-24 accent-[var(--accent-secondary)] cursor-pointer"
                  />
                </div>

                <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                  {metadataLoaded || currentTime > 0 ? (
                    <>
                      <span className="text-white">{formatTime(currentTime)}</span>
                      {' / '}
                      <span>{effectiveDuration > 0 ? formatTime(effectiveDuration) : (movie?.runtime || 'Loading...')}</span>
                    </>
                  ) : (
                    <span>{movie?.runtime && movie.runtime !== 'Unknown' ? `Loading · ${movie.runtime}` : 'Loading...'}</span>
                  )}
                </span>
              </div>

              {/* Right controls */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowSpeedMenu((s) => !s)}
                    className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-xs font-semibold hover:bg-white/20 cursor-pointer"
                  >
                    {playbackSpeed}x
                  </button>
                  {showSpeedMenu && (
                    <div className="absolute bottom-full right-0 mb-2 w-24 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-1 shadow-2xl">
                      {SPEED_OPTIONS.map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => changeSpeed(spd)}
                          className={`flex w-full items-center justify-between px-3 py-1.5 text-xs font-mono hover:bg-[var(--bg-elevated)] cursor-pointer ${
                            playbackSpeed === spd ? 'text-[var(--accent-secondary)] font-bold' : 'text-white'
                          }`}
                        >
                          <span>{spd}x</span>
                          {playbackSpeed === spd && <Check className="h-3 w-3" />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {safeSubtitleUrl && (
                  <button
                    type="button"
                    onClick={() => setShowSubtitles((s) => !s)}
                    aria-label="Toggle subtitles"
                    title="Subtitles (C)"
                    className={`rounded-lg p-1.5 transition-colors cursor-pointer ${
                      showSubtitles ? 'bg-[var(--accent-secondary)] text-black' : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    <Subtitles className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setTheaterMode((prev) => !prev)}
                  aria-label={theaterMode ? 'Exit theater mode' : 'Enter theater mode'}
                  title="Theater Mode (T)"
                  className={`hidden sm:flex rounded-lg p-1.5 transition-colors cursor-pointer ${
                    theaterMode ? 'bg-[var(--accent-secondary)] text-black' : 'text-white hover:text-[var(--accent-secondary)]'
                  }`}
                >
                  <RectangleHorizontal className="h-4 w-4" />
                </button>

                {pipSupported && (
                  <button
                    type="button"
                    onClick={togglePiP}
                    aria-label="Picture-in-Picture"
                    className="hidden sm:flex p-1.5 hover:text-[var(--accent-secondary)] cursor-pointer"
                  >
                    <PictureInPicture2 className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={toggleFullscreen}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  title="Fullscreen (F)"
                  className="p-1.5 hover:text-[var(--accent-secondary)] cursor-pointer"
                >
                  {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
