import {
  Heart,
  ListMusic,
  Loader2,
  Maximize2,
  Music2,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMusicPlayer } from '../../hooks/useMusicPlayer.js';
import { formatDuration } from '../../services/pixelRushMusicService.js';
import { MusicQueue } from './MusicQueue.jsx';

export function MiniPlayer({
  likedTrackIds = [],
  onToggleLike,
  onOpenMusicSection,
}) {
  const player = useMusicPlayer();
  const track = player.currentTrack;

  if (!track) return null;

  const isLiked = likedTrackIds.includes(track.id);
  const progressMax = Math.max(1, player.duration || track.durationSec || 1);

  return (
    <>
      {player.showQueueDrawer && (
        <div className="fixed bottom-20 right-4 z-40 h-96 w-80 max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-2xl">
          <div className="flex items-center justify-end mb-1">
            <button
              type="button"
              onClick={() => player.setShowQueueDrawer(false)}
              aria-label="Close queue drawer"
              className="rounded p-1 text-[var(--text-muted)] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="h-[calc(100%-28px)]">
            <MusicQueue
              queue={player.queue}
              currentIndex={player.currentIndex}
              isPlaying={player.isPlaying}
              onSelectTrack={(item, q) => player.playTrack(item, q)}
              onRemove={player.removeFromQueue}
              onMove={player.moveQueueItem}
              onClear={player.clearQueue}
            />
          </div>
        </div>
      )}

      <div
        aria-label="Persistent music player bar"
        className="fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-3 py-2.5 sm:px-5 backdrop-blur-xl"
      >
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3">
          {/* Left: Track info */}
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:max-w-[30%]">
            <button
              type="button"
              onClick={() => (onOpenMusicSection ? onOpenMusicSection() : player.setExpanded(true))}
              className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-black border border-[var(--border-subtle)] cursor-pointer"
              aria-label="Open PixelRush Music"
            >
              {track.artworkUrl ? (
                <img
                  src={track.artworkUrl}
                  alt={track.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-[var(--accent-secondary)]">
                  <Music2 className="h-5 w-5" />
                </div>
              )}
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 min-w-0">
                {track.isLive && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-rose-500 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                    <Radio className="h-2.5 w-2.5" /> LIVE
                  </span>
                )}
                <span className="truncate text-xs font-bold text-[var(--text-primary)]">
                  {track.title}
                </span>
              </div>
              <div className="truncate text-[11px] text-[var(--text-muted)]">
                {player.error ? (
                  <span className="text-rose-400">{player.error}</span>
                ) : (
                  track.artist
                )}
              </div>
            </div>
            {!track.isLive && onToggleLike && (
              <button
                type="button"
                onClick={() => onToggleLike(track.id)}
                aria-label={isLiked ? 'Unlike song' : 'Like song'}
                className={`hidden sm:block p-1 cursor-pointer ${
                  isLiked ? 'text-rose-400' : 'text-[var(--text-muted)] hover:text-rose-400'
                }`}
              >
                <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>

          {/* Center: Controls & progress */}
          <div className="flex flex-col items-center gap-1 sm:flex-1 sm:max-w-[42%]">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={player.toggleShuffle}
                aria-label="Shuffle"
                className={`hidden sm:block cursor-pointer ${player.shuffle ? 'text-[var(--accent-holly)]' : 'text-[var(--text-muted)] hover:text-white'}`}
              >
                <Shuffle className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={player.playPrev}
                aria-label="Previous"
                className="text-[var(--text-secondary)] hover:text-white cursor-pointer"
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={player.togglePlayPause}
                aria-label={player.isPlaying ? 'Pause' : 'Play'}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-secondary)] text-black hover:scale-105 transition-transform cursor-pointer"
              >
                {player.loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : player.isPlaying ? (
                  <Pause className="h-4 w-4 fill-black" />
                ) : (
                  <Play className="h-4 w-4 fill-black ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={player.playNext}
                aria-label="Next"
                className="text-[var(--text-secondary)] hover:text-white cursor-pointer"
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={player.cycleRepeat}
                aria-label={`Repeat: ${player.repeat}`}
                className={`hidden sm:block cursor-pointer ${player.repeat !== 'off' ? 'text-[var(--accent-holly)]' : 'text-[var(--text-muted)] hover:text-white'}`}
              >
                {player.repeat === 'one' ? <Repeat1 className="h-3.5 w-3.5" /> : <Repeat className="h-3.5 w-3.5" />}
              </button>
            </div>

            {!track.isLive && (
              <div className="hidden sm:flex w-full items-center gap-2 text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
                <span className="w-8 text-right">{formatDuration(player.currentTime)}</span>
                <input
                  type="range"
                  min="0"
                  max={progressMax}
                  step="0.5"
                  value={Math.min(progressMax, player.currentTime)}
                  onChange={(e) => player.seek(Number(e.target.value))}
                  aria-label="Seek track"
                  className="flex-1 h-1 accent-[var(--accent-secondary)] cursor-pointer"
                />
                <span className="w-8">{formatDuration(player.duration || track.durationSec)}</span>
              </div>
            )}
          </div>

          {/* Right: Queue, Volume, Expand */}
          <div className="hidden sm:flex items-center justify-end gap-2.5 sm:max-w-[28%]">
            <button
              type="button"
              onClick={() => player.setShowQueueDrawer((v) => !v)}
              aria-label="Toggle queue"
              className={`p-1.5 rounded-lg cursor-pointer ${
                player.showQueueDrawer ? 'bg-[var(--bg-elevated)] text-[var(--accent-secondary)]' : 'text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              <ListMusic className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={player.toggleMute}
              aria-label={player.muted ? 'Unmute' : 'Mute'}
              className="text-[var(--text-secondary)] hover:text-white cursor-pointer"
            >
              {player.muted || player.volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={player.muted ? 0 : player.volume}
              onChange={(e) => player.setVolume(Number(e.target.value))}
              aria-label="Player volume"
              className="w-20 lg:w-24 accent-[var(--accent-secondary)] cursor-pointer"
            />
            <button
              type="button"
              onClick={() => player.setExpanded(true)}
              aria-label="Expand player"
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-white cursor-pointer"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={player.stopPlayback}
              aria-label="Close mini player"
              className="p-1 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
