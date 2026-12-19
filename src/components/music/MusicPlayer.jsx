import {
  ExternalLink,
  Heart,
  Loader2,
  Minimize2,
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

export function MusicPlayer({
  likedTrackIds = [],
  onToggleLike,
}) {
  const player = useMusicPlayer();
  const track = player.currentTrack;

  if (!player.expanded || !track) return null;

  const isLiked = likedTrackIds.includes(track.id);
  const progressMax = Math.max(1, player.duration || track.durationSec || 1);

  return (
    <div
      role="dialog"
      aria-label="Expanded music player"
      className="fixed inset-0 z-50 flex flex-col bg-[var(--bg-canvas)]/98 backdrop-blur-xl"
    >
      <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4">
        <div className="flex items-center gap-2.5">
          {track.isLive ? (
            <span className="inline-flex items-center gap-1.5 rounded bg-rose-500 px-2 py-0.5 text-[11px] font-extrabold text-white">
              <Radio className="h-3 w-3" /> LIVE
            </span>
          ) : (
            <span className="rounded bg-[var(--accent-secondary)] px-2 py-0.5 text-[11px] font-extrabold text-black">
              {track.source === 'jamendo' ? 'Jamendo' : 'PixelRush Audio'}
            </span>
          )}
          <span className="text-xs font-semibold text-[var(--text-secondary)]">Now Playing</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => player.setExpanded(false)}
            aria-label="Minimize player"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-secondary)] cursor-pointer"
          >
            <Minimize2 className="h-3.5 w-3.5" /> Minimize
          </button>
          <button
            type="button"
            onClick={() => {
              player.setExpanded(false);
              player.stopPlayback();
            }}
            aria-label="Close player"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-8 overflow-y-auto px-6 py-8 lg:grid-cols-12">
        <div className="flex flex-col items-center justify-center gap-6 lg:col-span-7">
          <div className="relative h-64 w-64 sm:h-80 sm:w-80 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black shadow-2xl">
            {track.artworkUrl ? (
              <img
                src={track.artworkUrl}
                alt={track.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[var(--bg-surface)] text-[var(--accent-secondary)]">
                <Music2 className="h-20 w-20" />
              </div>
            )}
          </div>

          <div className="w-full max-w-lg text-center space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] truncate">
              {track.title}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] truncate">
              {track.artist}{track.album ? ` · ${track.album}` : ''}
            </p>
            {track.license && (
              <div className="pt-1 flex items-center justify-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span>License: {track.license}</span>
                {track.licenseUrl && track.licenseUrl.startsWith('https://') && (
                  <a
                    href={track.licenseUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[var(--accent-secondary)] hover:underline"
                  >
                    Terms <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}
          </div>

          {player.error && (
            <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs text-rose-300">
              {player.error}
            </p>
          )}

          {/* Seek Bar */}
          <div className="w-full max-w-lg space-y-1.5">
            {track.isLive ? (
              <div className="flex items-center justify-between text-xs text-rose-400 font-bold">
                <span>● LIVE STREAM</span>
                <span>{track.album || 'Radio Browser'}</span>
              </div>
            ) : (
              <>
                <input
                  type="range"
                  min="0"
                  max={progressMax}
                  step="0.5"
                  value={Math.min(progressMax, player.currentTime)}
                  onChange={(e) => player.seek(Number(e.target.value))}
                  aria-label="Seek playback position"
                  className="w-full accent-[var(--accent-secondary)] cursor-pointer"
                />
                <div className="flex justify-between font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                  <span>{formatDuration(player.currentTime)}</span>
                  <span>{formatDuration(player.duration || track.durationSec)}</span>
                </div>
              </>
            )}
          </div>

          {/* Transport Controls */}
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={player.toggleShuffle}
              aria-label="Toggle shuffle"
              className={`cursor-pointer ${player.shuffle ? 'text-[var(--accent-holly)]' : 'text-[var(--text-muted)] hover:text-white'}`}
            >
              <Shuffle className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={player.playPrev}
              aria-label="Previous track"
              className="text-[var(--text-primary)] hover:text-[var(--accent-secondary)] cursor-pointer"
            >
              <SkipBack className="h-6 w-6 fill-current" />
            </button>
            <button
              type="button"
              onClick={player.togglePlayPause}
              aria-label={player.isPlaying ? 'Pause' : 'Play'}
              className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--accent-secondary)] text-black shadow-lg hover:scale-105 transition-transform cursor-pointer"
            >
              {player.loading ? (
                <Loader2 className="h-6 w-6 animate-spin" />
              ) : player.isPlaying ? (
                <Pause className="h-6 w-6 fill-black" />
              ) : (
                <Play className="h-6 w-6 fill-black ml-0.5" />
              )}
            </button>
            <button
              type="button"
              onClick={player.playNext}
              aria-label="Next track"
              className="text-[var(--text-primary)] hover:text-[var(--accent-secondary)] cursor-pointer"
            >
              <SkipForward className="h-6 w-6 fill-current" />
            </button>
            <button
              type="button"
              onClick={player.cycleRepeat}
              aria-label={`Repeat mode ${player.repeat}`}
              className={`cursor-pointer ${player.repeat !== 'off' ? 'text-[var(--accent-holly)]' : 'text-[var(--text-muted)] hover:text-white'}`}
            >
              {player.repeat === 'one' ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
            </button>
          </div>

          <div className="flex w-full max-w-lg items-center justify-between gap-4 pt-2">
            {!track.isLive && onToggleLike && (
              <button
                type="button"
                onClick={() => onToggleLike(track.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  isLiked
                    ? 'border-rose-400/60 bg-rose-500/20 text-rose-300'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-rose-300'
                }`}
              >
                <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
                {isLiked ? 'Liked' : 'Like'}
              </button>
            )}

            <div className="ml-auto flex items-center gap-2 min-w-[160px]">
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
                aria-label="Volume"
                className="flex-1 accent-[var(--accent-secondary)] cursor-pointer"
              />
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-5 max-h-[60vh] lg:max-h-full">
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
    </div>
  );
}
