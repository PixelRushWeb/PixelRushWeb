import { createContext, createElement, useCallback, useContext, useEffect, useRef, useState } from 'react';

const MusicPlayerContext = createContext(null);

export function MusicPlayerProvider({ children, onRecordPlayed }) {
  const audioRef = useRef(null);
  const onRecordRef = useRef(onRecordPlayed);
  onRecordRef.current = onRecordPlayed;

  const [queue, setQueue] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(-1);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [activeSpotifyItem, setActiveSpotifyItem] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.75);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState('off'); // 'off' | 'all' | 'one'
  const [expanded, setExpanded] = useState(false);
  const [showQueueDrawer, setShowQueueDrawer] = useState(false);

  const queueRef = useRef(queue);
  const indexRef = useRef(currentIndex);
  const shuffleRef = useRef(shuffle);
  const repeatRef = useRef(repeat);
  queueRef.current = queue;
  indexRef.current = currentIndex;
  shuffleRef.current = shuffle;
  repeatRef.current = repeat;

  const startAudioForItem = useCallback((item) => {
    const audio = audioRef.current;
    if (!audio || !item) return;
    const streamUrl = item.audioUrl || item.streamUrl || '';
    if (!streamUrl) {
      setError('This item does not have a playable PixelRush audio URL.');
      setIsPlaying(false);
      return;
    }
    setActiveSpotifyItem(null);
    setError('');
    setLoading(true);
    setCurrentTime(0);
    setDuration(item.isLive ? 0 : Number(item.durationSec || 0));
    setCurrentTrack(item);
    onRecordRef.current?.(item);

    audio.src = streamUrl;
    audio.load();
    audio.play().catch((err) => {
      setLoading(false);
      setIsPlaying(false);
      if (err?.name !== 'AbortError') {
        setError('Playback was blocked or the audio stream failed to load.');
      }
    });

    if ('mediaSession' in navigator && typeof window.MediaMetadata === 'function') {
      try {
        navigator.mediaSession.metadata = new window.MediaMetadata({
          title: item.title || item.name || 'PixelRush Music',
          artist: item.artist || (item.isLive ? 'LIVE Radio' : 'PixelRush'),
          album: item.album || 'PixelRush Music',
          artwork: item.artworkUrl ? [{ src: item.artworkUrl, sizes: '256x256' }] : [],
        });
      } catch {
        // ignore
      }
    }
  }, []);

  const playNext = useCallback(() => {
    const q = queueRef.current;
    const idx = indexRef.current;
    if (q.length === 0) return;
    if (repeatRef.current === 'one') {
      const audio = audioRef.current;
      if (audio) {
        audio.currentTime = 0;
        audio.play().catch(() => {});
      }
      return;
    }
    if (shuffleRef.current && q.length > 1) {
      let nextIdx = idx;
      for (let i = 0; i < 6 && nextIdx === idx; i++) {
        nextIdx = Math.floor(Math.random() * q.length);
      }
      setCurrentIndex(nextIdx);
      startAudioForItem(q[nextIdx]);
      return;
    }
    const nextIdx = idx + 1;
    if (nextIdx < q.length) {
      setCurrentIndex(nextIdx);
      startAudioForItem(q[nextIdx]);
    } else if (repeatRef.current === 'all') {
      setCurrentIndex(0);
      startAudioForItem(q[0]);
    } else {
      setIsPlaying(false);
    }
  }, [startAudioForItem]);

  const playPrev = useCallback(() => {
    const audio = audioRef.current;
    if (audio && currentTrack && !currentTrack.isLive && audio.currentTime > 3) {
      audio.currentTime = 0;
      setCurrentTime(0);
      return;
    }
    const q = queueRef.current;
    const idx = indexRef.current;
    if (q.length === 0) return;
    const prevIdx = idx - 1 >= 0 ? idx - 1 : q.length - 1;
    setCurrentIndex(prevIdx);
    startAudioForItem(q[prevIdx]);
  }, [currentTrack, startAudioForItem]);

  const playTrack = useCallback(
    (item, nextQueue = null) => {
      if (!item) return;
      if (item.source === 'spotify') {
        // Never pretend Spotify metadata is a native audio file — pause native audio and open official Spotify embed/player
        if (audioRef.current) audioRef.current.pause();
        setIsPlaying(false);
        setLoading(false);
        setError('');
        setActiveSpotifyItem(item);
        onRecordRef.current?.(item);
        return;
      }
      if (Array.isArray(nextQueue) && nextQueue.length > 0) {
        const cleanQueue = nextQueue.filter((x) => x && x.source !== 'spotify' && (x.audioUrl || x.streamUrl));
        const foundIdx = cleanQueue.findIndex((x) => x.id === item.id);
        setQueue(cleanQueue);
        setCurrentIndex(foundIdx >= 0 ? foundIdx : 0);
        startAudioForItem(foundIdx >= 0 ? cleanQueue[foundIdx] : item);
      } else {
        setQueue((prev) => {
          const existing = prev.findIndex((x) => x.id === item.id);
          if (existing >= 0) {
            setCurrentIndex(existing);
            return prev;
          }
          const updated = [...prev, item];
          setCurrentIndex(updated.length - 1);
          return updated;
        });
        startAudioForItem(item);
      }
    },
    [startAudioForItem],
  );

  const playRadioStation = useCallback(
    (station) => {
      if (!station?.streamUrl) return;
      const radioItem = {
        ...station,
        title: station.name,
        artist: station.country ? `LIVE Radio · ${station.country}` : 'LIVE Radio',
        album: station.codec ? `${station.codec}${station.bitrate ? ` · ${station.bitrate} kbps` : ''}` : 'Radio Browser',
        source: 'radio',
        isLive: true,
        audioUrl: station.streamUrl,
      };
      setQueue([radioItem]);
      setCurrentIndex(0);
      startAudioForItem(radioItem);
    },
    [startAudioForItem],
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (audio.paused) {
      audio.play().catch(() => setError('Could not resume playback.'));
    } else {
      audio.pause();
    }
  }, [currentTrack]);

  const stopPlayback = useCallback(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setCurrentTrack(null);
    setActiveSpotifyItem(null);
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(0);
    setError('');
  }, []);

  const seek = useCallback((seconds) => {
    const audio = audioRef.current;
    if (!audio || !Number.isFinite(seconds) || currentTrack?.isLive) return;
    const clamped = Math.max(0, Math.min(audio.duration || duration || seconds, seconds));
    audio.currentTime = clamped;
    setCurrentTime(clamped);
  }, [currentTrack, duration]);

  const setVolume = useCallback((v) => {
    const clamped = Math.max(0, Math.min(1, Number(v) || 0));
    setVolumeState(clamped);
    if (clamped > 0 && muted) setMuted(false);
  }, [muted]);

  const toggleMute = useCallback(() => setMuted((m) => !m), []);
  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const cycleRepeat = useCallback(
    () => setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')),
    [],
  );

  const addToQueue = useCallback((item) => {
    if (!item || item.source === 'spotify' || !(item.audioUrl || item.streamUrl)) return;
    setQueue((prev) => (prev.some((x) => x.id === item.id) ? prev : [...prev, item]));
  }, []);

  const removeFromQueue = useCallback((index) => {
    setQueue((prev) => prev.filter((_, i) => i !== index));
    setCurrentIndex((prev) => (index < prev ? prev - 1 : index === prev ? Math.max(0, prev - 1) : prev));
  }, []);

  const moveQueueItem = useCallback((fromIdx, toIdx) => {
    setQueue((prev) => {
      if (toIdx < 0 || toIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return copy;
    });
  }, []);

  const clearQueue = useCallback(() => {
    if (currentTrack) {
      setQueue([currentTrack]);
      setCurrentIndex(0);
    } else {
      setQueue([]);
      setCurrentIndex(-1);
    }
  }, [currentTrack]);

  // Attach volume to persistent audio element
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = muted ? 0 : volume;
  }, [volume, muted]);

  // Persistent <audio> event bindings (single instance mounted at app root)
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return undefined;
    const onPlay = () => { setIsPlaying(true); setLoading(false); };
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setLoading(true);
    const onCanPlay = () => setLoading(false);
    const onLoadedMeta = () => {
      setLoading(false);
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
    };
    const onTimeUpdate = () => setCurrentTime(audio.currentTime || 0);
    const onEnded = () => playNext();
    const onError = () => {
      setLoading(false);
      setIsPlaying(false);
      setError('Audio stream failed to play or is temporarily unavailable.');
    };

    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('waiting', onWaiting);
    audio.addEventListener('canplay', onCanPlay);
    audio.addEventListener('loadedmetadata', onLoadedMeta);
    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);
    return () => {
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('waiting', onWaiting);
      audio.removeEventListener('canplay', onCanPlay);
      audio.removeEventListener('loadedmetadata', onLoadedMeta);
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [playNext]);

  const value = {
    queue,
    currentIndex,
    currentTrack,
    activeSpotifyItem,
    isPlaying,
    loading,
    error,
    currentTime,
    duration,
    volume,
    muted,
    shuffle,
    repeat,
    expanded,
    showQueueDrawer,
    setExpanded,
    setShowQueueDrawer,
    setActiveSpotifyItem,
    playTrack,
    playRadioStation,
    togglePlayPause,
    stopPlayback,
    playNext,
    playPrev,
    seek,
    setVolume,
    toggleMute,
    toggleShuffle,
    cycleRepeat,
    addToQueue,
    removeFromQueue,
    moveQueueItem,
    clearQueue,
  };

  return createElement(
    MusicPlayerContext.Provider,
    { value },
    children,
    createElement('audio', { ref: audioRef, preload: 'metadata', style: { display: 'none' } }),
  );
}

export function useMusicPlayer() {
  const ctx = useContext(MusicPlayerContext);
  if (!ctx) throw new Error('useMusicPlayer must be used inside MusicPlayerProvider');
  return ctx;
}
