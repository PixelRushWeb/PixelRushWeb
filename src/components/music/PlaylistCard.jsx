import { ExternalLink, ListMusic, Play } from 'lucide-react';
import { safeSpotifyHref } from '../../services/spotifyService.js';

export function PlaylistCard({ playlist, onOpen, onPlay }) {
  if (!playlist) return null;
  const isSpotify = playlist.source === 'spotify';
  const count = playlist.trackCount ?? (Array.isArray(playlist.trackIds) ? playlist.trackIds.length : 0);
  const href = isSpotify ? safeSpotifyHref(playlist.openUrl) : '';

  return (
    <article
      className="group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 transition-all hover:border-[var(--accent-secondary)]/60 hover:bg-[var(--bg-elevated)]"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => onOpen?.(playlist)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen?.(playlist);
          }
        }}
        className="relative aspect-square w-full overflow-hidden rounded-lg bg-black cursor-pointer"
        aria-label={`Open playlist ${playlist.name}`}
      >
        {playlist.artworkUrl ? (
          <img
            src={playlist.artworkUrl}
            alt={playlist.name}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--bg-elevated)] to-[var(--bg-canvas)] text-[var(--accent-secondary)]">
            <ListMusic className="h-10 w-10" />
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onPlay) onPlay(playlist);
            else onOpen?.(playlist);
          }}
          aria-label={`Play ${playlist.name}`}
          className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-holly)] text-black shadow-lg opacity-0 translate-y-1 transition-all group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100 cursor-pointer"
        >
          <Play className="h-4 w-4 fill-black ml-0.5" />
        </button>

        <span
          className={`absolute left-2 top-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${
            isSpotify ? 'bg-[#1DB954] text-black' : 'bg-[var(--accent-secondary)] text-black'
          }`}
        >
          {isSpotify ? 'Spotify' : 'PixelRush'}
        </span>
      </div>

      <div className="mt-3 min-w-0">
        <div className="truncate font-display text-sm font-bold text-[var(--text-primary)]" title={playlist.name}>
          {playlist.name}
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span className="truncate">
            {playlist.owner ? `${playlist.owner} · ` : ''}{count} {count === 1 ? 'track' : 'tracks'}
          </span>
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              aria-label={`Open ${playlist.name} on Spotify`}
              className="shrink-0 hover:text-[#1DB954]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
