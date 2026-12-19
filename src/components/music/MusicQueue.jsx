import { ArrowDown, ArrowUp, Music2, Trash2 } from 'lucide-react';
import { formatDuration } from '../../services/pixelRushMusicService.js';

export function MusicQueue({
  queue = [],
  currentIndex = -1,
  isPlaying = false,
  onSelectTrack,
  onRemove,
  onMove,
  onClear,
}) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
        <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">
          Up Next ({queue.length})
        </h3>
        {queue.length > 1 && onClear && (
          <button
            type="button"
            onClick={onClear}
            className="text-[11px] font-semibold text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {queue.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-8 text-center text-xs text-[var(--text-muted)]">
          <Music2 className="h-8 w-8 mb-2 opacity-50" />
          <p>Your queue is empty.</p>
          <p className="mt-0.5 text-[11px]">Play any PixelRush track or Live Radio station to start.</p>
        </div>
      ) : (
        <div className="mt-2 flex-1 space-y-1.5 overflow-y-auto pr-1">
          {queue.map((item, idx) => {
            const active = idx === currentIndex;
            return (
              <div
                key={`${item.id}-${idx}`}
                className={`group flex items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                  active
                    ? 'border-[var(--accent-holly)]/60 bg-[var(--accent-holly)]/10'
                    : 'border-transparent hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectTrack?.(item, queue)}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
                >
                  {item.artworkUrl ? (
                    <img
                      src={item.artworkUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="h-9 w-9 rounded object-cover shrink-0 bg-black"
                    />
                  ) : (
                    <div className="flex h-9 w-9 items-center justify-center rounded bg-[var(--bg-canvas)] text-[var(--text-muted)] shrink-0">
                      <Music2 className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div
                      className={`truncate text-xs font-bold ${
                        active ? 'text-[var(--accent-holly)]' : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {item.title || item.name}
                    </div>
                    <div className="truncate text-[11px] text-[var(--text-muted)]">
                      {item.isLive
                        ? 'LIVE'
                        : [item.artist, item.durationSec ? formatDuration(item.durationSec) : '']
                            .filter(Boolean)
                            .join(' · ')}
                    </div>
                  </div>
                </button>

                {active && isPlaying && (
                  <span className="h-2 w-2 rounded-full bg-[var(--accent-holly)] animate-pulse shrink-0" aria-label="Playing" />
                )}

                <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                  {onMove && idx > 0 && (
                    <button
                      type="button"
                      onClick={() => onMove(idx, idx - 1)}
                      aria-label="Move up"
                      className="p-1 text-[var(--text-muted)] hover:text-white cursor-pointer"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                  )}
                  {onMove && idx < queue.length - 1 && (
                    <button
                      type="button"
                      onClick={() => onMove(idx, idx + 1)}
                      aria-label="Move down"
                      className="p-1 text-[var(--text-muted)] hover:text-white cursor-pointer"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  )}
                  {onRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove(idx)}
                      aria-label="Remove from queue"
                      className="p-1 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
