import { Disc3, ExternalLink, Play } from 'lucide-react';
import { safeSpotifyHref } from '../../services/spotifyService.js';

export function AlbumCard({ album, onOpen, onPlay }) {
  if (!album) return null;
  const isSpotify = album.source === 'spotify';
  const title = album.name || album.title || 'Album';
  const subtitle = album.artist || '';
  const year = album.releaseDate ? String(album.releaseDate).slice(0, 4) : '';
  const href = isSpotify ? safeSpotifyHref(album.openUrl) : '';

  return (
    <article
      className="group relative flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 transition-all hover:border-[var(--accent-secondary)]/60 hover:bg-[var(--bg-elevated)]"
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => (onOpen ? onOpen(album) : onPlay?.(album))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (onOpen) onOpen(album);
            else onPlay?.(album);
          }
        }}
        className="relative aspect-square w-full overflow-hidden rounded-lg bg-black cursor-pointer"
        aria-label={`Open album ${title}`}
      >
        {album.artworkUrl ? (
          <img
            src={album.artworkUrl}
            alt={title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-muted)]">
            <Disc3 className="h-10 w-10" />
          </div>
        )}

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onPlay) onPlay(album);
            else onOpen?.(album);
          }}
          aria-label={`Play ${title}`}
          className="absolute bottom-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-holly)] text-black shadow-lg opacity-0 translate-y-1 transition-all group-hover:opacity-100 group-hover:translate-y-0 focus:opacity-100 cursor-pointer"
        >
          <Play className="h-4 w-4 fill-black ml-0.5" />
        </button>

        <span
          className={`absolute left-2 top-2 rounded px-1.5 py-0.5 text-[10px] font-bold ${
            isSpotify
              ? 'bg-[#1DB954] text-black'
              : 'bg-[var(--accent-secondary)] text-black'
          }`}
        >
          {isSpotify ? 'Spotify' : album.source === 'jamendo' ? 'Jamendo' : 'PixelRush'}
        </span>
      </div>

      <div className="mt-3 min-w-0">
        <div className="truncate font-display text-sm font-bold text-[var(--text-primary)]" title={title}>
          {title}
        </div>
        <div className="mt-0.5 flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span className="truncate">
            {[subtitle, year].filter(Boolean).join(' · ')}
          </span>
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              aria-label={`Open ${title} on Spotify`}
              className="shrink-0 text-[var(--text-muted)] hover:text-[#1DB954]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
