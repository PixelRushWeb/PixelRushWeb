import { ExternalLink, Play, ShieldCheck, X } from 'lucide-react';
import { buildSpotifyEmbedUrl, safeSpotifyHref } from '../../services/spotifyService.js';

export function SpotifyEmbed({
  item,
  onClose,
  sdkReady = false,
  onPlayViaSdk,
}) {
  if (!item) return null;
  const type = item.spotifyType || 'track';
  const id = item.spotifyId || '';
  const embedUrl = buildSpotifyEmbedUrl(type, id) || (item.embedUrl?.startsWith('https://open.spotify.com/embed/') ? item.embedUrl : '');
  const openUrl = safeSpotifyHref(item.openUrl);
  const title = item.title || item.name || 'Spotify Player';
  const height = type === 'track' ? 152 : 352;

  return (
    <div className="rounded-2xl border border-[#1DB954]/40 bg-[var(--bg-surface)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="rounded bg-[#1DB954] px-1.5 py-0.5 text-[10px] font-extrabold text-black">
              Spotify
            </span>
            <h3 className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
              {title}
            </h3>
          </div>
          {item.artist && (
            <p className="mt-0.5 truncate text-xs text-[var(--text-muted)]">
              {item.artist}{item.album ? ` · ${item.album}` : ''}
            </p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {sdkReady && item.uri && onPlayViaSdk && (
            <button
              type="button"
              onClick={() => onPlayViaSdk(item.uri)}
              className="inline-flex items-center gap-1 rounded-lg bg-[#1DB954] px-3 py-1.5 text-xs font-extrabold text-black hover:brightness-110 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-black" />
              Play Full (Premium)
            </button>
          )}
          {openUrl && (
            <a
              href={openUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[#1DB954]"
            >
              Open in Spotify <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Spotify player"
              className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {embedUrl ? (
        <iframe
          key={embedUrl}
          src={embedUrl}
          title={`Spotify player for ${title}`}
          height={height}
          allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
          loading="lazy"
          className="w-full rounded-xl border-0 bg-black"
        />
      ) : (
        <p className="text-xs text-[var(--text-muted)]">
          Official Spotify embed could not be loaded for this item.
        </p>
      )}

      <p className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
        <ShieldCheck className="h-3.5 w-3.5 text-[#1DB954] shrink-0" />
        Streaming through Spotify&apos;s official player. PixelRush never downloads or extracts Spotify audio.
      </p>
    </div>
  );
}
