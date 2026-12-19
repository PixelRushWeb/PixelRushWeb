import { ExternalLink, Mic2, Play } from 'lucide-react';
import { safeSpotifyHref } from '../../services/spotifyService.js';

export function ArtistCard({ artist, onSelect }) {
  if (!artist) return null;
  const isSpotify = artist.source === 'spotify';
  const name = artist.name || 'Artist';
  const meta = artist.trackCount
    ? `${artist.trackCount} ${artist.trackCount === 1 ? 'track' : 'tracks'}`
    : artist.genres?.[0] || (isSpotify ? 'Spotify Artist' : 'Artist');
  const href = isSpotify ? safeSpotifyHref(artist.openUrl) : '';

  return (
    <article
      onClick={() => onSelect?.(artist)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect?.(artist);
        }
      }}
      className="group flex flex-col items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-center transition-all hover:border-[var(--accent-secondary)]/60 hover:bg-[var(--bg-elevated)] cursor-pointer"
    >
      <div className="relative h-24 w-24 overflow-hidden rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
        {artist.artworkUrl ? (
          <img
            src={artist.artworkUrl}
            alt={name}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[var(--text-muted)]">
            <Mic2 className="h-9 w-9" />
          </div>
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
          <Play className="h-6 w-6 fill-white text-white ml-0.5" />
        </span>
      </div>

      <div className="mt-3 w-full min-w-0">
        <div className="truncate font-display text-sm font-bold text-[var(--text-primary)]" title={name}>
          {name}
        </div>
        <div className="mt-0.5 flex items-center justify-center gap-1.5 text-[11px] text-[var(--text-muted)]">
          <span className="truncate">{meta}</span>
          {href && (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              aria-label={`Open ${name} on Spotify`}
              className="hover:text-[#1DB954]"
            >
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
