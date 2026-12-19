import { Bookmark, Heart, Play, Star } from 'lucide-react';
import { CinemaImage } from './CinemaImage.jsx';
import {
  canPlayMovie,
  getCardAvailability,
  getMediaMetaLine,
  getUniqueProviderLogos,
} from '../../utils/cinemaHelpers.js';

export function MovieCard({
  movie,
  isWatchlisted = false,
  isFavorited = false,
  progressPercent = 0,
  onOpenDetails,
  onWatch,
  onToggleWatchlist,
  onToggleFavorite,
  variant = 'poster',
}) {
  const playable = canPlayMovie(movie);
  const metaLine = getMediaMetaLine(movie);
  const availability = getCardAvailability(movie);
  const providerLogos = getUniqueProviderLogos(movie, 4);
  const genreText = Array.isArray(movie.genres) && movie.genres.length > 0 ? movie.genres.slice(0, 2).join(' · ') : '';
  const isWide = variant === 'wide';

  return (
    <article
      className={`group relative flex shrink-0 flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-transform duration-200 hover:-translate-y-1 hover:border-[var(--accent-secondary)]/70 ${
        isWide ? 'w-64 sm:w-72' : 'w-44 sm:w-48 md:w-52'
      }`}
    >
      <div
        role="button"
        tabIndex={0}
        onClick={() => (isWide && playable ? onWatch?.(movie) : onOpenDetails?.(movie))}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (isWide && playable) onWatch?.(movie);
            else onOpenDetails?.(movie);
          }
        }}
        className={`relative cursor-pointer overflow-hidden bg-black focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-secondary)] ${
          isWide ? 'aspect-video' : 'aspect-[2/3]'
        }`}
        aria-label={`Open ${movie.title}`}
      >
        <CinemaImage
          src={isWide ? movie.banner || movie.thumbnail : movie.thumbnail || movie.banner}
          alt={movie.title}
          title={movie.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100" />

        {/* Hover Actions + Short Description */}
        <div className="absolute inset-0 flex flex-col items-center justify-end gap-2 p-3 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          {movie.description && !isWide && (
            <p className="mb-1 line-clamp-3 text-center text-[11px] leading-snug text-white/90">
              {movie.description}
            </p>
          )}
          <div className="flex w-full flex-col gap-1.5">
            {playable && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onWatch?.(movie);
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[var(--accent-secondary)] px-3 py-2 text-xs font-extrabold text-black transition-transform hover:scale-[1.02] cursor-pointer whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 fill-black" />
                Watch Free
              </button>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetails?.(movie);
              }}
              className="w-full rounded-xl border border-white/20 bg-black/75 px-3 py-2 text-xs font-bold text-white backdrop-blur-sm transition-colors hover:bg-black cursor-pointer whitespace-nowrap"
            >
              {playable ? 'View Details' : 'Watch Free · Details'}
            </button>
          </div>
        </div>

        {/* Quick Watchlist & Favorite toggles */}
        <div className="absolute right-2 top-2 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition-opacity">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatchlist?.(movie);
            }}
            aria-label={isWatchlisted ? `Remove ${movie.title} from watchlist` : `Add ${movie.title} to watchlist`}
            title={isWatchlisted ? 'In Watchlist' : 'Add to Watchlist'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-md transition-colors cursor-pointer ${
              isWatchlisted
                ? 'border-amber-400/70 bg-amber-500/30 text-amber-300'
                : 'border-white/15 bg-black/60 text-white hover:border-amber-400/60 hover:text-amber-300'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isWatchlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite?.(movie);
            }}
            aria-label={isFavorited ? `Unfavorite ${movie.title}` : `Favorite ${movie.title}`}
            title={isFavorited ? 'Favorited' : 'Add to Favorites'}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-md transition-colors cursor-pointer ${
              isFavorited
                ? 'border-rose-400/70 bg-rose-500/30 text-rose-300'
                : 'border-white/15 bg-black/60 text-white hover:border-rose-400/60 hover:text-rose-300'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isFavorited ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Real streaming provider logos overlaid top-left on card */}
        {providerLogos.length > 0 && (
          <div className="absolute left-2 top-2 flex items-center gap-1 rounded-lg bg-black/75 p-1 backdrop-blur-sm border border-white/10">
            {providerLogos.map((p) =>
              p.logoUrl ? (
                <img
                  key={p.providerId}
                  src={p.logoUrl}
                  alt={p.providerName}
                  title={`${p.providerName} (${p.availabilityLabel})`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="h-5 w-5 rounded object-cover"
                />
              ) : null,
            )}
          </div>
        )}

        {/* Continue Watching progress bar */}
        {progressPercent > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-black/75">
            <div
              className="h-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-secondary)]"
              style={{ width: `${Math.min(100, Math.max(2, progressPercent))}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between gap-1.5 p-3">
        <div>
          <button
            type="button"
            onClick={() => onOpenDetails?.(movie)}
            className="block w-full truncate text-left font-display text-sm font-bold text-[var(--text-primary)] hover:text-[var(--accent-secondary)] transition-colors cursor-pointer"
            title={movie.title}
          >
            {movie.title}
          </button>
          {(metaLine || genreText) && (
            <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)] tabular-nums">
              {[metaLine, genreText].filter(Boolean).join(' · ')}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[var(--border-subtle)]/70 text-[11px]">
          <span className={`truncate font-semibold ${availability.tone}`} title={availability.fullLabel}>
            {availability.label}
          </span>
          {Number(movie.rating) > 0 && (
            <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-amber-300 tabular-nums">
              <Star className="h-3 w-3 fill-amber-300" />
              {Number(movie.rating).toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
