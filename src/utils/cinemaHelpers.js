export function formatTime(secs) {
  const value = Number(secs);
  if (!Number.isFinite(value) || value < 0) return '0:00';
  const totalSecs = Math.floor(value);
  const h = Math.floor(totalSecs / 3600);
  const m = Math.floor((totalSecs % 3600) / 60);
  const s = totalSecs % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function sanitizeMediaUrl(url) {
  if (typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/api/cinema/media/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function isImageMediaUrl(url) {
  if (typeof url !== 'string') return false;
  return /\.(jpe?g|png|webp|gif|svg|avif|bmp)(\?|#|$)/i.test(url.trim());
}

export function sanitizeVideoUrl(url) {
  const safe = sanitizeMediaUrl(url);
  if (!safe || isImageMediaUrl(safe)) return '';
  return safe;
}

export function canPlayMovie(movie) {
  if (!movie) return false;
  if (movie.playable === false) return false;
  if (movie.rightsPermitted === false) return false;
  if (movie.streamVerified === false) return false;
  const safe = sanitizeVideoUrl(movie.videoUrl);
  return Boolean(safe);
}

export function isHlsUrl(url) {
  if (typeof url !== 'string') return false;
  return url.toLowerCase().includes('.m3u8');
}

export function getLicenseShortLabel(movie) {
  if (!movie) return '';
  if (movie.sourceType === 'TMDB Discovery') return 'Info Only';
  const raw = String(movie.licenseInfo || '');
  if (/public domain/i.test(raw)) return 'Public Domain';
  if (/cc0/i.test(raw)) return 'CC0 Free';
  if (/cc by/i.test(raw) || /creative commons/i.test(raw)) return 'Creative Commons';
  if (/authorized/i.test(raw)) return 'Authorized';
  return raw || 'Verified';
}

export function getMediaMetaLine(movie) {
  if (!movie) return '';
  const parts = [];
  if (movie.releaseYear) parts.push(movie.releaseYear);
  if (movie.runtime && movie.runtime !== 'Unknown') parts.push(movie.runtime);
  if (movie.mediaType === 'tv') parts.push('TV');
  return parts.join(' · ');
}

export function safeExternalUrl(url) {
  const safe = sanitizeMediaUrl(url);
  return safe || null;
}

export function dedupeById(items) {
  const seen = new Set();
  const out = [];
  for (const item of items || []) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

export const SUPPORTED_REGIONS = [
  { code: 'US', label: 'United States' },
  { code: 'CA', label: 'Canada' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'AU', label: 'Australia' },
  { code: 'DE', label: 'Germany' },
  { code: 'FR', label: 'France' },
  { code: 'MX', label: 'Mexico' },
  { code: 'BR', label: 'Brazil' },
  { code: 'JP', label: 'Japan' },
];

const ALLOWED_EMBED_HOST_PATTERNS = [
  /^www\.youtube-nocookie\.com$/,
  /^www\.youtube\.com$/,
  /^archive\.org$/,
  /^player\.vimeo\.com$/,
  /^www\.dailymotion\.com$/,
];

export function sanitizeEmbedUrl(url) {
  if (typeof url !== 'string') return '';
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol !== 'https:') return '';
    const host = parsed.hostname.toLowerCase();
    const isAllowedHost = ALLOWED_EMBED_HOST_PATTERNS.some((rx) => rx.test(host));
    if (!isAllowedHost) return '';
    if ((host === 'www.youtube.com' || host === 'www.youtube-nocookie.com') && !parsed.pathname.startsWith('/embed/')) {
      return '';
    }
    if (host === 'archive.org' && !parsed.pathname.startsWith('/embed/')) {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

export function getSafeTrailerEmbedUrl(trailerKey) {
  if (typeof trailerKey !== 'string') return '';
  const clean = trailerKey.trim();
  if (!/^[a-zA-Z0-9_-]{6,20}$/.test(clean)) return '';
  return `https://www.youtube-nocookie.com/embed/${clean}?rel=0&modestbranding=1`;
}

export function getInternalPlaybackCapability(movie) {
  if (!movie) return 'none';
  if (canPlayMovie(movie)) return 'stream';
  if (sanitizeEmbedUrl(movie.embedUrl)) return 'embed';
  if (getSafeTrailerEmbedUrl(movie.trailerKey)) return 'trailer';
  return 'external_only';
}

export const AVAILABILITY_TYPE_LABELS = {
  free: { label: 'Free', short: 'Free', tone: 'text-emerald-400' },
  ads: { label: 'Free with Ads', short: 'Free with Ads', tone: 'text-sky-300' },
};

export function isVerifiedFreeMovie(movie) {
  if (!movie) return false;
  if (canPlayMovie(movie)) return true;
  const wp = movie.watchProviders;
  if (!wp) return false;
  const freeCount = Array.isArray(wp.free) ? wp.free.length : 0;
  const adsCount = Array.isArray(wp.ads) ? wp.ads.length : 0;
  if (freeCount > 0 || adsCount > 0) return true;
  return Array.isArray(wp.offers) && wp.offers.some((o) => o.availabilityType === 'free' || o.availabilityType === 'ads');
}

export function getUniqueProviderLogos(movie, max = 4) {
  const offers = movie?.watchProviders?.offers;
  if (!Array.isArray(offers) || offers.length === 0) return [];
  // Strictly only show verified free & free-with-ads provider logos
  const freeOnly = offers.filter((o) => o?.availabilityType === 'free' || o?.availabilityType === 'ads');
  if (freeOnly.length === 0) return [];
  const priority = { free: 0, ads: 1 };
  const sorted = [...freeOnly].sort(
    (a, b) => (priority[a?.availabilityType] ?? 9) - (priority[b?.availabilityType] ?? 9),
  );
  const seen = new Set();
  const out = [];
  for (const o of sorted) {
    if (!o?.providerId || seen.has(o.providerId)) continue;
    seen.add(o.providerId);
    const meta = AVAILABILITY_TYPE_LABELS[o.availabilityType] || AVAILABILITY_TYPE_LABELS.free;
    out.push({
      providerId: o.providerId,
      providerName: o.providerName,
      logoUrl: sanitizeMediaUrl(o.logoUrl),
      availabilityType: o.availabilityType,
      availabilityLabel: meta.label,
    });
    if (out.length >= max) break;
  }
  return out;
}

export function getCardAvailability(movie) {
  if (!movie) return { label: '', tone: 'text-[var(--text-muted)]', verifiedFree: false };
  if (canPlayMovie(movie)) {
    return {
      label: `Watch Free · ${getLicenseShortLabel(movie)}`,
      fullLabel: 'Verified free movie playable directly inside PixelRush',
      tone: 'text-emerald-400',
      isThirdParty: false,
      verifiedFree: true,
    };
  }
  if (sanitizeEmbedUrl(movie.embedUrl)) {
    return {
      label: 'Authorized Free Embed',
      fullLabel: 'Official free embedded player supported inside PixelRush',
      tone: 'text-emerald-300',
      isThirdParty: false,
      verifiedFree: true,
    };
  }
  const offers = Array.isArray(movie?.watchProviders?.offers) ? movie.watchProviders.offers : [];
  const hasFree = Boolean(movie?.watchProviders?.free?.length) || offers.some((o) => o.availabilityType === 'free');
  const hasAds = Boolean(movie?.watchProviders?.ads?.length) || offers.some((o) => o.availabilityType === 'ads');
  if (hasFree) {
    return {
      label: 'Free',
      fullLabel: 'Verified free streaming available',
      tone: 'text-emerald-400',
      isThirdParty: true,
      verifiedFree: true,
    };
  }
  if (hasAds) {
    return {
      label: 'Free with Ads',
      fullLabel: 'Verified free ad-supported streaming available',
      tone: 'text-sky-300',
      isThirdParty: true,
      verifiedFree: true,
    };
  }
  return {
    label: 'Source Info Only',
    fullLabel: 'Open details to check for a verified free source',
    tone: 'text-[var(--text-muted)]',
    isThirdParty: true,
    verifiedFree: false,
  };
}


