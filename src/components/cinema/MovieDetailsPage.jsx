import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Film,
  Heart,
  Info,
  Loader2,
  Play,
  ShieldCheck,
  Sparkles,
  Star,
  Tv,
  Youtube,
} from 'lucide-react';
import { CinemaImage } from './CinemaImage.jsx';
import { MovieRow } from './MovieRow.jsx';
import {
  fetchMovieDetails,
  fetchTitleWatchProviders,
  resolveFreeSource,
} from '../../services/cinemaApi.js';
import {
  AVAILABILITY_TYPE_LABELS,
  SUPPORTED_REGIONS,
  canPlayMovie,
  getMediaMetaLine,
  getSafeTrailerEmbedUrl,
  safeExternalUrl,
  sanitizeEmbedUrl,
} from '../../utils/cinemaHelpers.js';

export function MovieDetailsPage({
  movie: initialMovie,
  fallbackSimilar = [],
  isWatchlisted = false,
  isFavorited = false,
  watchlist = [],
  favorites = [],
  progressMap = {},
  onBack,
  onWatch,
  onOpenDetails,
  onToggleWatchlist,
  onToggleFavorite,
  region: initialRegion = 'US',
}) {
  const [details, setDetails] = useState(initialMovie);
  const [similar, setSimilar] = useState(fallbackSimilar);
  const [loading, setLoading] = useState(false);
  const [showTrailer, setShowTrailer] = useState(false);
  const [selectedFileUrl, setSelectedFileUrl] = useState(initialMovie?.videoUrl || '');
  const [watchRegion, setWatchRegion] = useState(initialRegion);
  const [watchData, setWatchData] = useState(initialMovie?.watchProviders || null);
  const [watchLoading, setWatchLoading] = useState(false);
  const [selectedOfferKey, setSelectedOfferKey] = useState(null);
  const [resolvingFree, setResolvingFree] = useState(false);
  const [freeResolveNote, setFreeResolveNote] = useState(null);

  useEffect(() => {
    setWatchRegion(initialRegion);
  }, [initialRegion]);

  useEffect(() => {
    let cancelled = false;
    setDetails(initialMovie);
    setSimilar(fallbackSimilar);
    setShowTrailer(false);
    setSelectedFileUrl(initialMovie?.videoUrl || '');
    setWatchData(initialMovie?.watchProviders || null);
    setSelectedOfferKey(null);
    setResolvingFree(false);
    setFreeResolveNote(null);

    if (!initialMovie) return undefined;
    setLoading(true);
    fetchMovieDetails(initialMovie, initialRegion)
      .then((res) => {
        if (cancelled) return;
        if (res?.movie) {
          setDetails(res.movie);
          setSelectedFileUrl(res.movie.videoUrl || '');
          if (res.movie.watchProviders) {
            setWatchData(res.movie.watchProviders);
            const firstOffer = res.movie.watchProviders.offers?.[0];
            if (firstOffer) {
              setSelectedOfferKey(`${firstOffer.availabilityType}-${firstOffer.providerId}`);
            }
          }
        }
        if (Array.isArray(res?.similar) && res.similar.length > 0) {
          setSimilar(res.similar);
        }
      })
      .catch(() => {
        // Keep initial movie metadata on network failure
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [initialMovie?.id, initialRegion]);

  const handleChangeWatchRegion = async (nextRegion) => {
    setWatchRegion(nextRegion);
    setSelectedOfferKey(null);
    if (!details?.tmdbId) return;
    setWatchLoading(true);
    try {
      const wp = await fetchTitleWatchProviders(details.mediaType, details.tmdbId, nextRegion, details.title);
      setWatchData(wp);
      if (wp?.offers?.[0]) {
        setSelectedOfferKey(`${wp.offers[0].availabilityType}-${wp.offers[0].providerId}`);
      }
    } catch {
      setWatchData(null);
    } finally {
      setWatchLoading(false);
    }
  };

  if (!details) return null;

  const playable = canPlayMovie(details);
  const safeEmbedUrl = sanitizeEmbedUrl(details.embedUrl);
  const trailerUrl = getSafeTrailerEmbedUrl(details.trailerKey);
  const metaLine = getMediaMetaLine(details);
  const licenseLink = safeExternalUrl(details.licenseUrl);
  const wikiLink = safeExternalUrl(details.wikiPageUrl);
  const savedProg = progressMap[details.id];

  const freeOffers = (Array.isArray(watchData?.offers) ? watchData.offers : []).filter(
    (o) => o?.availabilityType === 'free' || o?.availabilityType === 'ads',
  );
  const selectedOffer =
    freeOffers.find((o) => `${o.availabilityType}-${o.providerId}` === selectedOfferKey) || freeOffers[0] || null;

  const handleWatchFree = async () => {
    setFreeResolveNote(null);

    if (playable) {
      onWatch?.(
        {
          ...details,
          videoUrl: selectedFileUrl || details.videoUrl,
        },
        'stream',
      );
      return;
    }

    if (safeEmbedUrl) {
      onWatch?.(details, 'embed');
      return;
    }

    // Attempt live verified free source lookup (PixelRush library + Internet Archive public-domain/CC + MIME verification)
    setResolvingFree(true);
    try {
      const res = await resolveFreeSource(details);
      const resolved = res?.movie || res?.resolvedMovie;
      if (res?.found && resolved && canPlayMovie(resolved)) {
        const merged = {
          ...details,
          videoUrl: resolved.videoUrl,
          subtitlesUrl: resolved.subtitlesUrl || details.subtitlesUrl || '',
          playable: true,
          streamVerified: true,
          rightsPermitted: true,
          sourceType: resolved.sourceType || details.sourceType,
          licenseInfo: resolved.licenseInfo || details.licenseInfo,
          licenseUrl: resolved.licenseUrl || details.licenseUrl,
          wikiPageUrl: resolved.wikiPageUrl || details.wikiPageUrl,
          playableFiles: resolved.playableFiles || details.playableFiles || [],
          durationSec: resolved.durationSec || details.durationSec || 0,
          fileSizeMB: resolved.fileSizeMB || details.fileSizeMB || 0,
        };
        setDetails(merged);
        setSelectedFileUrl(merged.videoUrl);
        onWatch?.(merged, 'stream');
        return;
      }

      if (freeOffers.length > 0) {
        setFreeResolveNote({
          kind: 'info',
          text:
            res?.reason ||
            `No direct embeddable file is hosted on Internet Archive, but "${details.title}" is legally free on ${freeOffers
              .slice(0, 3)
              .map((o) => o.providerName)
              .join(', ')} below.`,
        });
      } else {
        setFreeResolveNote({
          kind: 'unavailable',
          text:
            res?.reason ||
            `No verified public-domain or open MP4/WebM/HLS stream is currently available for "${details.title}". PixelRush never scrapes copyrighted or paid streaming services.`,
        });
      }
    } catch (err) {
      setFreeResolveNote({
        kind: 'unavailable',
        text: err.message || 'Could not verify a free stream source right now.',
      });
    } finally {
      setResolvingFree(false);
    }
  };

  const handlePlayTrailerModal = () => {
    if (!trailerUrl) return;
    onWatch?.(details, 'trailer');
  };

  const availabilityBadge = (() => {
    if (playable || safeEmbedUrl) {
      return {
        text: '100% Free · Watch Directly Inside PixelRush',
        tone: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
        isFree: true,
      };
    }
    if (freeOffers.length > 0) {
      return {
        text: `Verified Free / Free with Ads in ${watchRegion} (${freeOffers.slice(0, 3).map((s) => s.providerName).join(', ')})`,
        tone: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
        isFree: true,
      };
    }
    if (watchData?.hasPaidOnlyCatalog) {
      return {
        text: 'No Verified Free Source Listed — PixelRush Does Not Send Users to Paid Services',
        tone: 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]',
        isFree: false,
      };
    }
    return {
      text: 'Click WATCH FREE to scan verified public-domain & open archives',
      tone: 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]',
      isFree: false,
    };
  })();

  const renderFreeOfferChip = (offer) => {
    const key = `${offer.availabilityType}-${offer.providerId}`;
    const active = selectedOffer && `${selectedOffer.availabilityType}-${selectedOffer.providerId}` === key;
    const meta = AVAILABILITY_TYPE_LABELS[offer.availabilityType] || AVAILABILITY_TYPE_LABELS.free;

    return (
      <button
        key={key}
        type="button"
        onClick={() => setSelectedOfferKey(key)}
        className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-all cursor-pointer ${
          active
            ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)]/15 shadow-sm'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-secondary)]/60'
        }`}
      >
        {offer.logoUrl && (
          <img
            src={offer.logoUrl}
            alt={offer.providerName}
            referrerPolicy="no-referrer"
            className="h-9 w-9 rounded-lg object-cover shrink-0 border border-white/10"
          />
        )}
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="text-xs font-bold text-[var(--text-primary)] truncate">
            {offer.providerName}
          </div>
          <div className={`text-[11px] font-semibold ${meta.tone}`}>
            {meta.label}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Back navigation */}
      <div>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-secondary)] transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Cinema
        </button>
      </div>

      {/* Hero Backdrop & Poster Split */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="relative h-56 sm:h-72 md:h-96 w-full overflow-hidden bg-black">
          <CinemaImage
            src={details.banner || details.thumbnail}
            alt={details.title}
            title={details.title}
            loading="eager"
            className="h-full w-full object-cover opacity-75"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-surface)] via-[var(--bg-surface)]/45 to-black/30" />
        </div>

        <div className="relative -mt-24 sm:-mt-32 px-5 pb-8 sm:px-8 md:px-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end">
            {/* Poster */}
            <div className="w-36 sm:w-44 md:w-52 shrink-0 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black shadow-2xl aspect-[2/3]">
              <CinemaImage
                src={details.thumbnail || details.banner}
                alt={`${details.title} poster`}
                title={details.title}
                loading="eager"
                className="h-full w-full object-cover"
              />
            </div>

            {/* Info column */}
            <div className="flex-1 min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[var(--text-secondary)]">
                <span className="text-[var(--accent-secondary)] font-semibold">
                  {details.mediaType === 'tv' ? 'TV Series' : details.category || 'Movie'}
                </span>
                {metaLine && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{metaLine}</span>
                  </>
                )}
                {Number(details.rating) > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-amber-300 font-semibold tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-amber-300" />
                      {Number(details.rating).toFixed(1)} / 10
                    </span>
                  </>
                )}
                {loading && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-secondary)]" />
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)] text-balance">
                {details.title}
              </h1>

              {details.genres?.length > 0 && (
                <p className="text-xs text-[var(--text-muted)]">
                  {details.genres.join(' · ')}
                </p>
              )}

              {/* Primary WATCH FREE Action */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleWatchFree}
                  disabled={resolvingFree}
                  className="pr-glow-btn inline-flex items-center gap-2 rounded-xl px-7 py-3.5 text-sm font-extrabold tracking-wider cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {resolvingFree ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Play className="h-4 w-4 fill-current" />
                  )}
                  {resolvingFree
                    ? 'Verifying Free Source...'
                    : 'WATCH FREE'}
                  {playable && savedProg?.percent > 2 && savedProg?.percent < 95
                    ? ` (${Math.round(savedProg.percent)}%)`
                    : ''}
                </button>

                {trailerUrl && (
                  <button
                    type="button"
                    onClick={() => setShowTrailer((v) => !v)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Youtube className="h-4 w-4 text-rose-400" />
                    {showTrailer ? 'Hide Trailer' : 'Watch Trailer'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onToggleWatchlist?.(details)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    isWatchlisted
                      ? 'border-amber-400/60 bg-amber-500/20 text-amber-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-amber-400/60'
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${isWatchlisted ? 'fill-current' : ''}`} />
                  {isWatchlisted ? 'In Watchlist' : 'Add to Watchlist'}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavorite?.(details)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    isFavorited
                      ? 'border-rose-400/60 bg-rose-500/20 text-rose-300'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-rose-400/60'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFavorited ? 'fill-current' : ''}`} />
                  {isFavorited ? 'Favorited' : 'Favorite'}
                </button>
              </div>

              {freeResolveNote && (
                <div
                  className={`mt-2 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs leading-relaxed ${
                    freeResolveNote.kind === 'info'
                      ? 'border-sky-500/40 bg-sky-500/10 text-sky-200'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
                  }`}
                >
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div className="space-y-2">
                    <p>{freeResolveNote.text}</p>
                    {trailerUrl && (
                      <button
                        type="button"
                        onClick={handlePlayTrailerModal}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/20 cursor-pointer"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        Watch Official Trailer in Player
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Inline Trailer Embed Preview */}
          {showTrailer && trailerUrl && (
            <div className="mt-6 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black aspect-video max-w-3xl">
              <iframe
                title={`${details.title} official trailer`}
                src={trailerUrl}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          )}

          {/* Overview + Available Free Sources */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-6">
              <div>
                <h2 className="font-display text-base font-bold text-[var(--text-primary)] mb-2">
                  Overview
                </h2>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-[70ch]">
                  {details.description || 'No synopsis available for this title.'}
                </p>
              </div>

              {details.cast?.length > 0 && (
                <div>
                  <h2 className="font-display text-base font-bold text-[var(--text-primary)] mb-2">
                    Cast
                  </h2>
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                    {details.cast.join(' · ')}
                  </p>
                </div>
              )}

              {/* AVAILABLE FREE SOURCES PANEL */}
              <div className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-extrabold tracking-wide text-[var(--text-primary)]">
                      AVAILABLE FREE SOURCES
                    </h2>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Verified public-domain, Creative Commons, and legal free ad-supported streaming availability.
                    </p>
                  </div>
                  {details.tmdbId && (
                    <select
                      aria-label="Country for free streaming availability"
                      value={watchRegion}
                      onChange={(e) => handleChangeWatchRegion(e.target.value)}
                      className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none cursor-pointer"
                    >
                      {SUPPORTED_REGIONS.map((r) => (
                        <option key={r.code} value={r.code}>
                          {r.label} ({r.code})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {/* Availability summary badge */}
                <div className={`flex flex-wrap items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${availabilityBadge.tone}`}>
                  {availabilityBadge.isFree ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                  ) : (
                    <Sparkles className="h-4 w-4 shrink-0 text-[var(--accent-secondary)]" />
                  )}
                  <span>{availabilityBadge.text}</span>
                </div>

                {/* Built-In Verified Direct Stream / Embed Card */}
                {(playable || safeEmbedUrl) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <ShieldCheck className="h-5 w-5 text-emerald-400 shrink-0" />
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-bold text-emerald-300">PixelRush Built-In Free Player</span>
                          <span className="text-[10px] font-bold text-emerald-300">
                            · {playable ? 'Verified MP4 / WebM / HLS Stream' : 'Authorized Free Embed'}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-[var(--text-secondary)] truncate">
                          {details.sourceType || 'PixelRush Library'} · {details.licenseInfo || 'Public Domain / Authorized Free Source'}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleWatchFree}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-extrabold tracking-wide text-black hover:brightness-110 cursor-pointer shrink-0"
                    >
                      <Play className="h-3.5 w-3.5 fill-black" />
                      WATCH FREE
                    </button>
                  </div>
                )}

                {watchLoading ? (
                  <div className="flex items-center gap-2 py-4 text-xs text-[var(--text-secondary)]">
                    <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-secondary)]" />
                    Checking free streaming platforms in {watchRegion}...
                  </div>
                ) : freeOffers.length > 0 ? (
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <h3 className="text-xs font-bold text-emerald-400">
                        Legal Free &amp; Free-with-Ads Streaming Platforms ({watchRegion})
                      </h3>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {freeOffers.map(renderFreeOfferChip)}
                      </div>
                    </div>

                    {selectedOffer && (
                      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            {selectedOffer.logoUrl && (
                              <img
                                src={selectedOffer.logoUrl}
                                alt={selectedOffer.providerName}
                                referrerPolicy="no-referrer"
                                className="h-7 w-7 rounded-md object-cover border border-white/10"
                              />
                            )}
                            <div>
                              <div className="text-xs font-bold text-[var(--text-primary)]">
                                {selectedOffer.providerName} — {selectedOffer.availabilityLabel}
                              </div>
                              <div className="text-[11px] text-emerald-400">
                                Verified 100% free (no paid subscription required)
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-start gap-2 rounded-lg bg-black/35 px-3 py-2.5 text-xs text-[var(--text-secondary)] leading-relaxed">
                          <Info className="h-4 w-4 text-[var(--accent-secondary)] shrink-0 mt-0.5" />
                          <span>
                            {selectedOffer.internalBlockReason ||
                              `${selectedOffer.providerName} streams free titles inside its official app and does not authorize third-party iframe embedding.`}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          {trailerUrl && (
                            <button
                              type="button"
                              onClick={handlePlayTrailerModal}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent-secondary)]/50 bg-[var(--accent-secondary)]/15 px-3 py-1.5 text-xs font-bold text-[var(--accent-secondary)] hover:bg-[var(--accent-secondary)] hover:text-black transition-colors cursor-pointer"
                            >
                              <Play className="h-3 w-3 fill-current" />
                              Watch Official Trailer Here
                            </button>
                          )}
                          {safeExternalUrl(selectedOffer.officialUrl || selectedOffer.tmdbWatchLink) && (
                            <a
                              href={safeExternalUrl(selectedOffer.officialUrl || selectedOffer.tmdbWatchLink)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500 hover:text-black transition-colors ml-auto"
                            >
                              Watch Free on {selectedOffer.providerName}
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]/70 text-[11px] text-[var(--text-muted)]">
                      <span>Free availability verified via TMDB &amp; JustWatch ({watchData?.region || watchRegion}).</span>
                      {safeExternalUrl(watchData?.link) && (
                        <a
                          href={safeExternalUrl(watchData.link)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--accent-secondary)] hover:underline"
                        >
                          Verify on TMDB <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>
                ) : !playable && !safeEmbedUrl ? (
                  <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-4 space-y-2 text-xs text-[var(--text-secondary)]">
                    <p className="font-semibold text-[var(--text-primary)]">
                      No third-party free platform currently lists this title in {watchRegion}.
                    </p>
                    <p className="text-[var(--text-muted)]">
                      Click <strong className="text-white">WATCH FREE</strong> above to check Internet Archive for a public-domain or open-licensed file.
                      {trailerUrl ? ' You can also watch the official trailer inside PixelRush.' : ''}
                    </p>
                  </div>
                ) : null}
              </div>

              {/* TV Seasons list (when TMDB TV details are returned) */}
              {Array.isArray(details.seasons) && details.seasons.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                  <h2 className="flex items-center gap-2 font-display text-base font-bold text-[var(--text-primary)]">
                    <Tv className="h-4 w-4 text-[var(--accent-secondary)]" />
                    Seasons ({details.numberOfSeasons || details.seasons.length})
                  </h2>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {details.seasons.map((s) => (
                      <div
                        key={s.id || s.seasonNumber}
                        className="flex gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"
                      >
                        <div className="w-14 shrink-0 overflow-hidden rounded-lg bg-black aspect-[2/3]">
                          <CinemaImage src={s.poster || details.thumbnail} alt={s.name} title={s.name} className="h-full w-full object-cover" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate">{s.name}</div>
                          <div className="text-xs text-[var(--text-muted)] tabular-nums">
                            {s.episodeCount || 0} episodes{s.airDate ? ` · ${s.airDate.slice(0, 4)}` : ''}
                          </div>
                          {s.overview && (
                            <p className="mt-1 text-xs text-[var(--text-secondary)] line-clamp-2">{s.overview}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Selectable video file quality when Archive returns multiple verified files */}
              {playable && Array.isArray(details.playableFiles) && details.playableFiles.length > 1 && (
                <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                  <label htmlFor="archive-stream-select" className="flex items-center gap-1.5 font-display text-xs font-bold text-[var(--text-secondary)]">
                    <Film className="h-3.5 w-3.5 text-emerald-400" />
                    Available Verified Free Video Files
                  </label>
                  <select
                    id="archive-stream-select"
                    value={selectedFileUrl}
                    onChange={(e) => setSelectedFileUrl(e.target.value)}
                    className="w-full max-w-md rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
                  >
                    {details.playableFiles.map((f) => (
                      <option key={f.url} value={f.url}>
                        {f.name} ({f.format}{f.sizeMB ? ` · ${f.sizeMB} MB` : ''})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Metadata & Rights Sidebar */}
            <aside className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 text-xs">
              <div className="space-y-2.5 divide-y divide-[var(--border-subtle)]/70">
                <div className="flex justify-between gap-3 pb-2">
                  <span className="text-[var(--text-muted)]">Director / Creator</span>
                  <span className="font-semibold text-[var(--text-primary)] text-right truncate max-w-[180px]">
                    {details.director || 'Not listed'}
                  </span>
                </div>
                <div className="flex justify-between gap-3 py-2">
                  <span className="text-[var(--text-muted)]">Release</span>
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                    {details.releaseDate || details.releaseYear || 'Unknown'}
                  </span>
                </div>
                <div className="flex justify-between gap-3 py-2">
                  <span className="text-[var(--text-muted)]">Runtime</span>
                  <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                    {details.runtime || 'Unknown'}
                  </span>
                </div>
                <div className="flex justify-between gap-3 py-2">
                  <span className="text-[var(--text-muted)]">Source</span>
                  <span className="font-semibold text-[var(--text-primary)]">{details.sourceType || 'Free Catalog'}</span>
                </div>
                <div className="flex justify-between gap-3 py-2">
                  <span className="text-[var(--text-muted)]">Access</span>
                  <span className={`font-semibold text-right ${availabilityBadge.isFree ? 'text-emerald-400' : 'text-[var(--text-secondary)]'}`}>
                    {playable || safeEmbedUrl ? 'Free · Built-In Player' : freeOffers.length > 0 ? 'Free / Free with Ads' : 'Check Free Archive'}
                  </span>
                </div>
                {details.fileSizeMB > 0 && (
                  <div className="flex justify-between gap-3 py-2">
                    <span className="text-[var(--text-muted)]">File Size</span>
                    <span className="font-semibold text-[var(--text-primary)] tabular-nums">{details.fileSizeMB} MB</span>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3.5 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-emerald-300">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>{playable || safeEmbedUrl ? 'Verified Free License' : 'Legal Free Discovery'}</span>
                </div>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  {details.licenseInfo ||
                    (playable
                      ? 'Public Domain / Authorized Open Stream'
                      : 'Metadata and free availability synced via TMDB & JustWatch. Zero paywalls, subscriptions, or pirated links.')}
                </p>
                {details.attribution && (
                  <p className="text-[11px] text-[var(--text-muted)]">{details.attribution}</p>
                )}
                {(licenseLink || wikiLink) && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {licenseLink && (
                      <a
                        href={licenseLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-300 hover:underline"
                      >
                        License <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {wikiLink && (
                      <a
                        href={wikiLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sky-300 hover:underline"
                      >
                        Source Page <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>
      </section>

      {/* Similar Titles */}
      {similar.length > 0 && (
        <MovieRow
          title="More Free Titles Like This"
          movies={similar}
          watchlist={watchlist}
          favorites={favorites}
          progressMap={progressMap}
          onOpenDetails={onOpenDetails}
          onWatch={onWatch}
          onToggleWatchlist={onToggleWatchlist}
          onToggleFavorite={onToggleFavorite}
        />
      )}
    </div>
  );
}
