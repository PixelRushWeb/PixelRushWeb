import { createTtlCache, stripHtml, validateExternalUrl } from './security.js';

const USER_AGENT = 'PixelRushCinema/3.0 (Legal Public-Domain & TMDB Discovery)';

const tmdbCache = createTtlCache({ ttlMs: 10 * 60_000, maxEntries: 300 });
const watchProvidersCatalogCache = createTtlCache({ ttlMs: 6 * 60 * 60_000, maxEntries: 40 });
const titleProvidersCache = createTtlCache({ ttlMs: 30 * 60_000, maxEntries: 600 });
const archiveCache = createTtlCache({ ttlMs: 15 * 60_000, maxEntries: 200 });
const wikimediaCache = createTtlCache({ ttlMs: 15 * 60_000, maxEntries: 150 });
const streamHealthCache = createTtlCache({ ttlMs: 3 * 60_000, maxEntries: 300 });

const AVAILABILITY_META = {
  free: { key: 'free', label: 'Free', shortLabel: 'Free', requiresSubscription: false, isFree: true },
  ads: { key: 'ads', label: 'Free with Ads', shortLabel: 'Free with Ads', requiresSubscription: false, isFree: true },
};

// Free legal streaming platform definitions — numeric TMDB provider IDs resolved dynamically per region.
// Paid subscription services (Netflix, Disney+, Max, Hulu, Prime Video) are intentionally excluded.
const FREE_PLATFORM_DEFS = [
  {
    key: 'tubi',
    label: 'Tubi',
    tier: 'free',
    match: (name) => name === 'tubi tv' || name === 'tubi',
    fallbackMatch: (name) => name.includes('tubi'),
    officialUrlFor: (title) => `https://tubitv.com/search/${encodeURIComponent(String(title || '').slice(0, 80))}`,
    embedPolicy: 'Tubi streams free with ads through its official app/site and does not expose open embeddable video streams to external sites.',
  },
  {
    key: 'pluto',
    label: 'Pluto TV',
    tier: 'free',
    match: (name) => name === 'pluto tv',
    fallbackMatch: (name) => name.includes('pluto tv') || name === 'pluto',
    officialUrlFor: () => 'https://pluto.tv/',
    embedPolicy: 'Pluto TV streams free ad-supported channels and VOD exclusively inside official Pluto TV apps and does not permit external embedding.',
  },
  {
    key: 'plex',
    label: 'Plex',
    tier: 'free',
    match: (name) => name === 'plex' || name === 'plex channel',
    fallbackMatch: (name) => /\bplex\b/.test(name),
    officialUrlFor: (title) => `https://watch.plex.tv/search?q=${encodeURIComponent(String(title || '').slice(0, 80))}`,
    embedPolicy: 'Plex free ad-supported movies require playback inside Plex’s official player due to distributor licensing and ad-insertion rules.',
  },
  {
    key: 'roku',
    label: 'The Roku Channel',
    tier: 'free',
    match: (name) => name === 'the roku channel' || name === 'roku channel',
    fallbackMatch: (name) => name.includes('roku channel') && !name.includes('premium'),
    officialUrlFor: (title) => `https://therokuchannel.roku.com/search/${encodeURIComponent(String(title || '').slice(0, 80))}`,
    embedPolicy: 'The Roku Channel streams free titles on Roku’s official portal and does not support third-party embedded playback.',
  },
  {
    key: 'youtube',
    label: 'YouTube Free Movies',
    tier: 'free',
    match: (name) => name === 'youtube free',
    fallbackMatch: (name) => name === 'youtube',
    officialUrlFor: (title) =>
      `https://www.youtube.com/results?search_query=${encodeURIComponent(`${String(title || '').slice(0, 70)} official free movie`)}`,
    embedPolicy: 'YouTube ad-supported Free with Ads movies play inside YouTube unless an authorized embeddable video ID is published.',
  },
  {
    key: 'freevee',
    label: 'Amazon Freevee',
    tier: 'free',
    match: (name) => name.includes('freevee'),
    fallbackMatch: (name) => name.includes('freevee'),
    officialUrlFor: (title) => `https://www.amazon.com/s?i=instant-video&k=${encodeURIComponent(String(title || '').slice(0, 80))}`,
    embedPolicy: 'Freevee ad-supported streams require DRM verification and do not permit external iframe embedding.',
  },
  {
    key: 'crackle',
    label: 'Crackle',
    tier: 'free',
    match: (name) => name === 'crackle',
    fallbackMatch: (name) => name.includes('crackle'),
    officialUrlFor: () => 'https://www.crackle.com/',
    embedPolicy: 'Crackle free ad-supported titles do not support third-party embedding.',
  },
];

// Additional verified legal free library/ad-supported domains.
const EXTRA_FREE_PROVIDER_URLS = [
  {
    match: (name) => name.includes('hoopla'),
    label: 'Hoopla',
    officialUrlFor: (title) => `https://www.hoopladigital.com/search?q=${encodeURIComponent(String(title || '').slice(0, 80))}`,
  },
  {
    match: (name) => name.includes('kanopy'),
    label: 'Kanopy',
    officialUrlFor: (title) => `https://www.kanopy.com/en/search?query=${encodeURIComponent(String(title || '').slice(0, 80))}`,
  },
  {
    match: (name) => name.includes('vudu') || name.includes('fandango'),
    label: 'Fandango Free',
    officialUrlFor: (title) => `https://athome.fandango.com/content/movies/free`,
  },
  {
    match: (name) => name.includes('popcornflix'),
    label: 'Popcornflix',
    officialUrlFor: () => 'https://www.popcornflix.com/',
  },
];

const EXCLUDED_PAID_PROVIDER_REGEX = /(netflix|\bmax\b|hbo|disney|hulu|prime video|apple tv|paramount|peacock|starz|showtime|amc\+|mgm\+|britbox|acorn|crunchyroll|shudder|mubi|criterion|bet\+)/i;

const GENRE_NAME_TO_TMDB_ID = {
  action: 28,
  adventure: 12,
  animation: 16,
  comedy: 35,
  crime: 80,
  documentary: 99,
  documentaries: 99,
  drama: 18,
  family: 10751,
  fantasy: 14,
  history: 36,
  horror: 27,
  music: 10402,
  mystery: 9648,
  romance: 10749,
  'sci-fi': 878,
  thriller: 53,
  war: 10752,
  western: 37,
};

const TV_GENRE_NAME_TO_TMDB_ID = {
  action: 10759,
  adventure: 10759,
  animation: 16,
  comedy: 35,
  crime: 80,
  documentary: 99,
  documentaries: 99,
  drama: 18,
  family: 10751,
  kids: 10762,
  mystery: 9648,
  'sci-fi': 10765,
  fantasy: 10765,
  western: 37,
};

export function sanitizeRegion(region) {
  const clean = String(region || 'US').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(clean) ? clean : 'US';
}

function safeHttpsLink(raw) {
  if (typeof raw !== 'string') return '';
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

function detectFreePlatformDef(providerName) {
  const lower = String(providerName || '').trim().toLowerCase();
  return (
    FREE_PLATFORM_DEFS.find((d) => d.match(lower)) ||
    FREE_PLATFORM_DEFS.find((d) => d.fallbackMatch(lower)) ||
    null
  );
}

function buildOfficialFreeProviderUrl(providerName, title, tmdbWatchLink) {
  const safeWatch = safeHttpsLink(tmdbWatchLink);
  const lower = String(providerName || '').trim().toLowerCase();
  const def = detectFreePlatformDef(lower);
  if (def) {
    return {
      url: safeHttpsLink(def.officialUrlFor(title)) || safeWatch,
      label: `Open on ${def.label}`,
      embedPolicy: def.embedPolicy,
    };
  }
  const extra = EXTRA_FREE_PROVIDER_URLS.find((entry) => entry.match(lower));
  if (extra) {
    return {
      url: safeHttpsLink(extra.officialUrlFor(title)) || safeWatch,
      label: `Open on ${extra.label}`,
      embedPolicy: `${extra.label} offers free access inside its official platform and does not expose embeddable streams.`,
    };
  }
  return {
    url: safeWatch,
    label: safeWatch ? `View ${providerName} free listing` : providerName,
    embedPolicy: `${providerName} does not permit direct third-party video embedding.`,
  };
}

function normalizeProviderLogo(provider, imgCfg) {
  return provider?.logo_path ? `${imgCfg.baseUrl}w92${provider.logo_path}` : '';
}

function normalizeWatchOffers(regionData, imgCfg, title = '') {
  const safeLink = safeHttpsLink(regionData?.link || '');
  const buckets = {
    free: [],
    ads: [],
  };
  const offers = [];
  const seenKey = new Set();

  // Strictly extract ONLY verified FREE and FREE-WITH-ADS tiers.
  // Never emit paid flatrate/rent/buy links or recommend subscription platforms.
  for (const type of ['free', 'ads']) {
    const arr = Array.isArray(regionData?.[type]) ? regionData[type] : [];
    const meta = AVAILABILITY_META[type];
    for (const p of arr) {
      if (!p?.provider_id || !p?.provider_name) continue;
      if (EXCLUDED_PAID_PROVIDER_REGEX.test(p.provider_name)) continue;
      const dedupeKey = `${type}:${p.provider_id}`;
      if (seenKey.has(dedupeKey)) continue;
      seenKey.add(dedupeKey);
      const def = detectFreePlatformDef(p.provider_name);
      const action = buildOfficialFreeProviderUrl(p.provider_name, title, safeLink);
      const entry = {
        providerId: p.provider_id,
        providerKey: def?.key || `id-${p.provider_id}`,
        providerName: p.provider_name,
        logoUrl: normalizeProviderLogo(p, imgCfg),
        availabilityType: meta.key,
        availabilityLabel: meta.label,
        availabilityShort: meta.shortLabel,
        verifiedFree: true,
        requiresSubscription: false,
        displayPriority: Number(p.display_priority ?? 999),
        officialUrl: action.url,
        actionLabel: action.label,
        internalPlaybackPermitted: false,
        internalBlockReason: action.embedPolicy,
        tmdbWatchLink: safeLink,
      };
      buckets[type].push(entry);
      offers.push(entry);
    }
    buckets[type].sort((a, b) => a.displayPriority - b.displayPriority);
  }

  let summaryType = null;
  if (buckets.free.length > 0) summaryType = AVAILABILITY_META.free;
  else if (buckets.ads.length > 0) summaryType = AVAILABILITY_META.ads;

  const hasFreeOption = buckets.free.length > 0 || buckets.ads.length > 0;
  const hasPaidOnlyCatalog =
    !hasFreeOption &&
    ((Array.isArray(regionData?.flatrate) && regionData.flatrate.length > 0) ||
      (Array.isArray(regionData?.rent) && regionData.rent.length > 0) ||
      (Array.isArray(regionData?.buy) && regionData.buy.length > 0));

  return {
    link: safeLink,
    free: buckets.free,
    ads: buckets.ads,
    offers,
    freeOffers: [...buckets.free, ...buckets.ads],
    hasFreeOption,
    verifiedFree: hasFreeOption,
    hasPaidOnlyCatalog,
    summaryType: summaryType ? summaryType.key : '',
    summaryLabel: summaryType ? summaryType.label : '',
    summaryShort: summaryType ? summaryType.shortLabel : '',
    subscriptionSummary: hasFreeOption
      ? 'Verified free or ad-supported access available.'
      : hasPaidOnlyCatalog
        ? 'Not currently listed free in this region — PixelRush never sends users to paid subscriptions, rentals, or purchases.'
        : 'No verified free stream or free platform listed in this region.',
    attribution: 'Free availability powered by TMDB & JustWatch',
  };
}

export async function getWatchProvidersCatalog(region = 'US', mediaType = 'movie') {
  const safeRegion = sanitizeRegion(region);
  const type = mediaType === 'tv' ? 'tv' : 'movie';
  if (!isTmdbConfigured()) {
    return {
      configured: false,
      region: safeRegion,
      mediaType: type,
      featured: FREE_PLATFORM_DEFS.map((d) => ({
        key: d.key,
        label: d.label,
        tier: d.tier,
        providerId: null,
        providerName: d.label,
        logoUrl: '',
        available: false,
      })),
      otherProviders: [],
      allProviders: [],
      attribution: 'Free availability powered by TMDB & JustWatch',
    };
  }

  const cacheKey = `free-catalog-v4:${type}:${safeRegion}`;
  const cached = watchProvidersCatalogCache.get(cacheKey);
  if (cached) return cached;

  const imgCfg = await getTmdbImageConfig();
  const data = await tmdbFetch(`/watch/providers/${type}`, { watch_region: safeRegion });
  const raw = Array.isArray(data?.results) ? data.results : [];

  // Filter out strictly subscription/paid-only platforms so PixelRush remains 100% free-only
  const allProviders = raw
    .filter((p) => p?.provider_name && !EXCLUDED_PAID_PROVIDER_REGEX.test(p.provider_name))
    .map((p) => {
      const def = detectFreePlatformDef(p.provider_name);
      const priority = Number(
        p.display_priorities?.[safeRegion] ?? p.display_priority ?? 999,
      );
      return {
        providerId: p.provider_id,
        key: def?.key || `id-${p.provider_id}`,
        providerName: p.provider_name,
        label: def?.label || p.provider_name,
        tier: 'free',
        logoUrl: normalizeProviderLogo(p, imgCfg),
        priority,
        isFeatured: Boolean(def),
      };
    })
    .sort((a, b) => a.priority - b.priority);

  const featured = FREE_PLATFORM_DEFS.map((def) => {
    const matches = raw.filter((p) => {
      const lower = String(p.provider_name || '').trim().toLowerCase();
      return def.match(lower) || def.fallbackMatch(lower);
    });
    const exact = matches.find((p) => def.match(String(p.provider_name || '').trim().toLowerCase())) || matches[0];
    if (!exact) {
      return {
        key: def.key,
        label: def.label,
        tier: def.tier,
        providerId: null,
        providerIds: [],
        providerName: def.label,
        logoUrl: '',
        available: false,
      };
    }
    return {
      key: def.key,
      label: def.label,
      tier: def.tier,
      providerId: exact.provider_id,
      providerIds: matches.map((m) => m.provider_id),
      providerName: exact.provider_name,
      logoUrl: normalizeProviderLogo(exact, imgCfg),
      available: true,
    };
  });

  const featuredIds = new Set(featured.flatMap((f) => f.providerIds || []).filter(Boolean));
  const otherProviders = allProviders
    .filter((p) => !featuredIds.has(p.providerId))
    .slice(0, 30);

  const payload = {
    configured: true,
    region: safeRegion,
    mediaType: type,
    featured,
    otherProviders,
    allProviders,
    attribution: 'Free availability powered by TMDB & JustWatch',
  };
  watchProvidersCatalogCache.set(cacheKey, payload);
  return payload;
}

export async function getTitleWatchProviders(mediaType, tmdbId, region = 'US', title = '') {
  const safeRegion = sanitizeRegion(region);
  const type = mediaType === 'tv' ? 'tv' : 'movie';
  const idNum = Number(tmdbId);
  if (!isTmdbConfigured() || !Number.isInteger(idNum) || idNum <= 0) {
    return null;
  }

  const cacheKey = `title-free-v4:${type}:${idNum}:${safeRegion}`;
  const cached = titleProvidersCache.get(cacheKey);
  if (cached) return cached;

  const imgCfg = await getTmdbImageConfig();
  const data = await tmdbFetch(`/${type}/${idNum}/watch/providers`);
  const regionData = data?.results?.[safeRegion] || null;
  const normalized = {
    region: safeRegion,
    ...normalizeWatchOffers(regionData, imgCfg, title),
  };
  titleProvidersCache.set(cacheKey, normalized);
  return normalized;
}

async function enrichItemsWithProviders(items, region = 'US', maxItems = 20) {
  if (!isTmdbConfigured() || !Array.isArray(items) || items.length === 0) return items;
  const safeRegion = sanitizeRegion(region);
  const targets = items.slice(0, maxItems);
  await Promise.all(
    targets.map(async (item) => {
      if (!item?.tmdbId) return;
      try {
        const wp = await getTitleWatchProviders(item.mediaType, item.tmdbId, safeRegion, item.title);
        if (wp) {
          item.watchProviders = wp;
        }
      } catch {
        // Keep item without failing the entire list
      }
    }),
  );
  return items;
}

export function hasVerifiedFreeAvailability(item, monetizationFilter = 'any', requiredProviderIds = null) {
  if (!item) return false;
  if (item.playable && item.videoUrl && item.rightsPermitted !== false && !item.tmdbId) {
    return true;
  }
  const wp = item.watchProviders;
  if (!wp) return false;
  const freeList = Array.isArray(wp.free) ? wp.free : [];
  const adsList = Array.isArray(wp.ads) ? wp.ads : [];
  let matchingOffers = [];
  if (monetizationFilter === 'free') {
    matchingOffers = freeList;
  } else if (monetizationFilter === 'ads') {
    matchingOffers = adsList;
  } else {
    matchingOffers = [...freeList, ...adsList];
  }
  if (matchingOffers.length === 0) return false;
  if (Array.isArray(requiredProviderIds) && requiredProviderIds.length > 0) {
    const idSet = new Set(requiredProviderIds.map(Number));
    return matchingOffers.some((o) => idSet.has(Number(o.providerId)));
  }
  return true;
}

function dedupeTmdbItems(items) {
  const seen = new Set();
  const out = [];
  for (const item of items || []) {
    if (!item?.id || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push(item);
  }
  return out;
}

export async function discoverByWatchProvider({
  providerKey = '',
  providerId = null,
  mediaType = 'movie',
  feed = 'popular',
  monetization = 'free|ads',
  region = 'US',
  page = 1,
  genre = '',
}) {
  const safeRegion = sanitizeRegion(region);
  if (!isTmdbConfigured()) {
    return { configured: false, region: safeRegion, results: [], page: 1, totalPages: 0, totalResults: 0, provider: null };
  }

  const safePage = Math.max(1, Math.min(20, Number(page) || 1));
  const type = mediaType === 'tv' ? 'tv' : 'movie';
  const imgCfg = await getTmdbImageConfig();
  // Strictly allow only free/ads monetization — never paid flatrate/rent/buy.
  const allowedMon = new Set(['free', 'ads', 'free|ads']);
  const cleanMonetization = allowedMon.has(monetization) ? monetization : 'free|ads';

  let resolvedProviderIds = providerId && Number.isInteger(Number(providerId)) ? [Number(providerId)] : [];
  let matchedProvider = null;

  if (providerKey || resolvedProviderIds.length > 0) {
    const catalog = await getWatchProvidersCatalog(safeRegion, type);
    if (providerKey) {
      matchedProvider =
        catalog.featured.find((p) => p.key === providerKey) ||
        catalog.allProviders.find((p) => p.key === providerKey) ||
        null;
      if (Array.isArray(matchedProvider?.providerIds) && matchedProvider.providerIds.length > 0) {
        resolvedProviderIds = matchedProvider.providerIds;
      } else if (matchedProvider?.providerId) {
        resolvedProviderIds = [matchedProvider.providerId];
      }
    } else if (resolvedProviderIds.length > 0) {
      matchedProvider = catalog.allProviders.find((p) => p.providerId === resolvedProviderIds[0]) || null;
    }
    if (providerKey && resolvedProviderIds.length === 0) {
      return {
        configured: true,
        region: safeRegion,
        mediaType: type,
        results: [],
        page: 1,
        totalPages: 1,
        totalResults: 0,
        provider: matchedProvider,
        attribution: 'Free availability powered by TMDB & JustWatch',
      };
    }
  }

  const params = {
    watch_region: safeRegion,
    with_watch_monetization_types: cleanMonetization,
    page: safePage,
    include_adult: 'false',
  };

  if (resolvedProviderIds.length > 0) {
    params.with_watch_providers = resolvedProviderIds.join('|');
  }

  if (feed === 'recent') {
    const today = new Date().toISOString().slice(0, 10);
    if (type === 'tv') {
      params.sort_by = 'first_air_date.desc';
      params['first_air_date.lte'] = today;
      params['vote_count.gte'] = 3;
    } else {
      params.sort_by = 'primary_release_date.desc';
      params['primary_release_date.lte'] = today;
      params['vote_count.gte'] = 3;
    }
  } else if (feed === 'top_rated') {
    params.sort_by = 'vote_average.desc';
    params['vote_count.gte'] = type === 'tv' ? 60 : 120;
  } else {
    params.sort_by = 'popularity.desc';
  }

  if (genre && genre !== 'All') {
    const gMap = type === 'tv' ? TV_GENRE_NAME_TO_TMDB_ID : GENRE_NAME_TO_TMDB_ID;
    const gId = gMap[String(genre).trim().toLowerCase()];
    if (gId) params.with_genres = String(gId);
  }

  const data = await tmdbFetch(`/discover/${type}`, params);
  const raw = Array.isArray(data?.results) ? data.results : [];
  const items = dedupeTmdbItems(raw.map((item) => normalizeTmdbItem(item, imgCfg, type)));

  await enrichItemsWithProviders(items, safeRegion, 20);
  const filterMode = cleanMonetization === 'free' ? 'free' : cleanMonetization === 'ads' ? 'ads' : 'any';
  const results = items.filter((item) =>
    hasVerifiedFreeAvailability(item, filterMode, resolvedProviderIds.length > 0 ? resolvedProviderIds : null),
  );

  return {
    configured: true,
    region: safeRegion,
    mediaType: type,
    feed,
    monetization: cleanMonetization,
    provider: matchedProvider,
    results,
    page: data?.page || safePage,
    totalPages: Math.min(data?.total_pages || 1, 20),
    totalResults: data?.total_results || results.length,
    attribution: 'Free availability powered by TMDB & JustWatch',
  };
}

const TMDB_GENRE_MAP = {
  28: 'Action',
  12: 'Adventure',
  16: 'Animation',
  35: 'Comedy',
  80: 'Crime',
  99: 'Documentary',
  18: 'Drama',
  10751: 'Family',
  14: 'Fantasy',
  36: 'History',
  27: 'Horror',
  10402: 'Music',
  9648: 'Mystery',
  10749: 'Romance',
  878: 'Sci-Fi',
  10770: 'TV Movie',
  53: 'Thriller',
  10752: 'War',
  37: 'Western',
  10759: 'Action',
  10762: 'Kids',
  10765: 'Sci-Fi',
};

const FEED_TO_TMDB_GENRE = {
  action: 28,
  adventure: 12,
  animation: 16,
  comedy: 35,
  horror: 27,
  scifi: 878,
  documentaries: 99,
};

function formatRuntimeSeconds(seconds) {
  const s = Math.round(Number(seconds) || 0);
  if (s <= 0) return 'Unknown';
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${String(m).padStart(2, '0')}m`;
  return `${Math.max(1, m)}m`;
}

function formatRuntimeMinutes(minutes) {
  const m = Math.round(Number(minutes) || 0);
  if (m <= 0) return 'Unknown';
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h > 0) return `${h}h ${rem}m`;
  return `${m}m`;
}

export function isTmdbConfigured() {
  return Boolean(
    (process.env.TMDB_READ_TOKEN && process.env.TMDB_READ_TOKEN.trim()) ||
      (process.env.TMDB_API_KEY && process.env.TMDB_API_KEY.trim()),
  );
}

async function tmdbFetch(endpoint, params = {}) {
  const readToken = (process.env.TMDB_READ_TOKEN || '').trim();
  const apiKey = (process.env.TMDB_API_KEY || '').trim();
  if (!readToken && !apiKey) {
    throw new Error('TMDB API credentials are not configured on the server.');
  }

  const url = new URL(`https://api.themoviedb.org/3${endpoint}`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }
  if (!readToken && apiKey) {
    url.searchParams.set('api_key', apiKey);
  }

  const cacheKey = url.pathname + '?' + [...url.searchParams.entries()].filter(([k]) => k !== 'api_key').map(([k, v]) => `${k}=${v}`).sort().join('&');
  const cached = tmdbCache.get(cacheKey);
  if (cached) return cached;

  const headers = {
    Accept: 'application/json',
    'User-Agent': USER_AGENT,
  };
  if (readToken) {
    headers.Authorization = `Bearer ${readToken}`;
  }

  const res = await fetch(url.toString(), {
    headers,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`TMDB returned HTTP ${res.status}`);
  }
  const data = await res.json();
  tmdbCache.set(cacheKey, data);
  return data;
}

export async function getTmdbImageConfig() {
  if (!isTmdbConfigured()) {
    return {
      configured: false,
      baseUrl: 'https://image.tmdb.org/t/p/',
      posterSize: 'w500',
      backdropSize: 'w1280',
    };
  }
  try {
    const cfg = await tmdbFetch('/configuration');
    const baseUrl = cfg?.images?.secure_base_url || 'https://image.tmdb.org/t/p/';
    return {
      configured: true,
      baseUrl,
      posterSize: 'w500',
      backdropSize: 'w1280',
    };
  } catch {
    return {
      configured: true,
      baseUrl: 'https://image.tmdb.org/t/p/',
      posterSize: 'w500',
      backdropSize: 'w1280',
    };
  }
}

function normalizeTmdbItem(item, imgCfg, forcedMediaType = null) {
  const mediaType = forcedMediaType || (item.media_type === 'tv' ? 'tv' : 'movie');
  const title = item.title || item.name || item.original_title || item.original_name || 'Untitled';
  const date = item.release_date || item.first_air_date || '';
  const genres = Array.isArray(item.genre_ids)
    ? item.genre_ids.map((id) => TMDB_GENRE_MAP[id]).filter(Boolean)
    : Array.isArray(item.genres)
      ? item.genres.map((g) => g.name).filter(Boolean)
      : [];

  return {
    id: `tmdb-${mediaType}-${item.id}`,
    tmdbId: item.id,
    mediaType,
    title,
    category: mediaType === 'tv' ? 'TV Shows' : genres[0] || 'Popular',
    categories: mediaType === 'tv' ? ['TV Shows'] : genres,
    genres: genres.length ? genres : [mediaType === 'tv' ? 'TV Show' : 'Movie'],
    releaseYear: date ? date.slice(0, 4) : '',
    releaseDate: date,
    runtime: item.runtime ? formatRuntimeMinutes(item.runtime) : mediaType === 'tv' ? 'TV Series' : 'Feature',
    durationSec: item.runtime ? Number(item.runtime) * 60 : 0,
    director: item.director || '',
    cast: Array.isArray(item.cast) ? item.cast : [],
    rating: Number(item.vote_average || 0),
    voteCount: Number(item.vote_count || 0),
    description: item.overview || 'No description provided by TMDB.',
    thumbnail: item.poster_path ? `${imgCfg.baseUrl}${imgCfg.posterSize}${item.poster_path}` : '',
    banner: item.backdrop_path
      ? `${imgCfg.baseUrl}${imgCfg.backdropSize}${item.backdrop_path}`
      : item.poster_path
        ? `${imgCfg.baseUrl}${imgCfg.posterSize}${item.poster_path}`
        : '',
    videoUrl: '',
    playable: false,
    streamVerified: false,
    sourceType: 'TMDB Discovery',
    licenseInfo: 'Metadata only — no free stream linked',
    attribution: 'Metadata & artwork provided by TMDB',
    trailerKey: item.trailerKey || '',
  };
}

export async function fetchTmdbFeed(feed, page = 1, region = 'US') {
  if (!isTmdbConfigured()) {
    return { configured: false, results: [], page: 1, totalPages: 0 };
  }
  const safeRegion = sanitizeRegion(region);
  const imgCfg = await getTmdbImageConfig();
  const safePage = Math.max(1, Math.min(20, Number(page) || 1));
  const cleanFeed = String(feed || 'free_movies').toLowerCase();
  const today = new Date().toISOString().slice(0, 10);

  let data;
  let forcedType = 'movie';
  let monetizationFilter = 'any';

  if (cleanFeed === 'free_ads') {
    monetizationFilter = 'ads';
    data = await tmdbFetch('/discover/movie', {
      watch_region: safeRegion,
      with_watch_monetization_types: 'ads',
      sort_by: 'popularity.desc',
      include_adult: 'false',
      page: safePage,
    });
  } else if (cleanFeed === 'free_tv' || cleanFeed === 'tv') {
    forcedType = 'tv';
    data = await tmdbFetch('/discover/tv', {
      watch_region: safeRegion,
      with_watch_monetization_types: 'free|ads',
      sort_by: 'popularity.desc',
      include_adult: 'false',
      page: safePage,
    });
  } else if (cleanFeed === 'free_recent' || cleanFeed === 'recent') {
    data = await tmdbFetch('/discover/movie', {
      watch_region: safeRegion,
      with_watch_monetization_types: 'free|ads',
      sort_by: 'primary_release_date.desc',
      'primary_release_date.lte': today,
      include_adult: 'false',
      page: safePage,
    });
  } else if (cleanFeed === 'free_trending' || cleanFeed === 'trending') {
    // Query TMDB trending movies and intersect with free|ads discover results so trending free titles are always populated
    const [trendingData, popularFree] = await Promise.all([
      tmdbFetch('/trending/movie/week', { page: safePage }).catch(() => ({ results: [] })),
      tmdbFetch('/discover/movie', {
        watch_region: safeRegion,
        with_watch_monetization_types: 'free|ads',
        sort_by: 'popularity.desc',
        'vote_count.gte': 25,
        include_adult: 'false',
        page: safePage,
      }),
    ]);
    const trendingItems = dedupeTmdbItems((trendingData?.results || []).map((item) => normalizeTmdbItem(item, imgCfg, 'movie')));
    await enrichItemsWithProviders(trendingItems, safeRegion, 20);
    const verifiedTrending = trendingItems.filter((item) => hasVerifiedFreeAvailability(item, 'any'));

    const fallbackItems = dedupeTmdbItems((popularFree?.results || []).map((item) => normalizeTmdbItem(item, imgCfg, 'movie')));
    await enrichItemsWithProviders(fallbackItems, safeRegion, 20);
    const verifiedFallback = fallbackItems.filter((item) => hasVerifiedFreeAvailability(item, 'any'));

    const combined = dedupeTmdbItems([...verifiedTrending, ...verifiedFallback]);
    return {
      configured: true,
      results: combined.slice(0, 20),
      page: safePage,
      totalPages: Math.min(popularFree?.total_pages || 1, 20),
      totalResults: combined.length,
      attribution: 'Free availability powered by TMDB & JustWatch',
    };
  } else if (cleanFeed === 'top_rated') {
    data = await tmdbFetch('/discover/movie', {
      watch_region: safeRegion,
      with_watch_monetization_types: 'free|ads',
      sort_by: 'vote_average.desc',
      'vote_count.gte': 120,
      include_adult: 'false',
      page: safePage,
    });
  } else {
    const genreSlug = cleanFeed.replace(/^free_/, '');
    const genreId = FEED_TO_TMDB_GENRE[genreSlug];
    data = await tmdbFetch('/discover/movie', {
      watch_region: safeRegion,
      with_watch_monetization_types: 'free|ads',
      sort_by: 'popularity.desc',
      include_adult: 'false',
      ...(genreId ? { with_genres: genreId } : {}),
      page: safePage,
    });
  }

  const raw = (data?.results || []).filter((r) => r.media_type !== 'person');
  const normalized = dedupeTmdbItems(raw.map((item) => normalizeTmdbItem(item, imgCfg, forcedType)));
  await enrichItemsWithProviders(normalized, safeRegion, 20);
  let results = normalized.filter((item) => hasVerifiedFreeAvailability(item, monetizationFilter));

  // If page 1 returned fewer than 8 verified free items, check page 2 to keep rows richly populated
  if (safePage === 1 && results.length < 8 && (data?.total_pages || 1) >= 2 && cleanFeed !== 'free_trending') {
    const extraParams =
      cleanFeed === 'free_ads'
        ? { watch_region: safeRegion, with_watch_monetization_types: 'ads', sort_by: 'popularity.desc', include_adult: 'false', page: 2 }
        : cleanFeed === 'free_tv' || cleanFeed === 'tv'
          ? { watch_region: safeRegion, with_watch_monetization_types: 'free|ads', sort_by: 'popularity.desc', include_adult: 'false', page: 2 }
          : cleanFeed === 'free_recent' || cleanFeed === 'recent'
            ? { watch_region: safeRegion, with_watch_monetization_types: 'free|ads', sort_by: 'primary_release_date.desc', 'primary_release_date.lte': today, include_adult: 'false', page: 2 }
            : {
                watch_region: safeRegion,
                with_watch_monetization_types: 'free|ads',
                sort_by: 'popularity.desc',
                include_adult: 'false',
                ...(FEED_TO_TMDB_GENRE[cleanFeed.replace(/^free_/, '')] ? { with_genres: FEED_TO_TMDB_GENRE[cleanFeed.replace(/^free_/, '')] } : {}),
                page: 2,
              };
    const p2Data = await tmdbFetch(forcedType === 'tv' ? '/discover/tv' : '/discover/movie', extraParams).catch(() => null);
    if (p2Data?.results?.length) {
      const p2Items = dedupeTmdbItems(p2Data.results.map((item) => normalizeTmdbItem(item, imgCfg, forcedType)));
      await enrichItemsWithProviders(p2Items, safeRegion, 20);
      const p2Verified = p2Items.filter((item) => hasVerifiedFreeAvailability(item, monetizationFilter));
      results = dedupeTmdbItems([...results, ...p2Verified]);
    }
  }

  return {
    configured: true,
    results,
    page: data?.page || safePage,
    totalPages: Math.min(data?.total_pages || 1, 20),
    totalResults: data?.total_results || results.length,
    attribution: 'Free availability powered by TMDB & JustWatch',
  };
}

export async function getFreeHomepageFeeds(region = 'US') {
  const safeRegion = sanitizeRegion(region);
  const cacheKey = `free-home-v4:${safeRegion}`;
  const cached = tmdbCache.get(cacheKey);
  if (cached) return cached;

  if (!isTmdbConfigured()) {
    return {
      configured: false,
      region: safeRegion,
      rows: {},
      attribution: 'Free availability powered by TMDB & JustWatch',
    };
  }

  const feedIds = [
    'free_trending',
    'free_movies',
    'free_recent',
    'free_action',
    'free_horror',
    'free_comedy',
    'free_adventure',
    'free_scifi',
    'free_animation',
    'free_documentaries',
    'free_tv',
    'free_ads',
  ];

  const entries = [];
  for (let i = 0; i < feedIds.length; i += 3) {
    const batch = feedIds.slice(i, i + 3);
    const batchResults = await Promise.all(
      batch.map((id) =>
        fetchTmdbFeed(id, 1, safeRegion)
          .then((res) => [id, Array.isArray(res?.results) ? res.results : []])
          .catch(() => [id, []]),
      ),
    );
    entries.push(...batchResults);
  }

  const rows = {};
  for (const [id, list] of entries) {
    rows[id] = list;
  }

  const payload = {
    configured: true,
    region: safeRegion,
    rows,
    attribution: 'Free availability powered by TMDB & JustWatch',
  };
  const allPopulated = feedIds.every((id) => Array.isArray(rows[id]) && rows[id].length > 0);
  if (allPopulated) {
    tmdbCache.set(cacheKey, payload);
  }
  return payload;
}

export async function searchTmdbMulti(query, page = 1, region = 'US') {
  if (!isTmdbConfigured() || !query.trim()) {
    return { configured: isTmdbConfigured(), results: [], people: [], page: 1, totalPages: 0 };
  }
  const safeRegion = sanitizeRegion(region);
  const imgCfg = await getTmdbImageConfig();
  const safePage = Math.max(1, Math.min(20, Number(page) || 1));
  const cleanQuery = query.trim();

  // Check if user searched directly by a genre name (e.g., "Action", "Horror", "Sci-Fi", "Documentaries")
  const directGenreId = GENRE_NAME_TO_TMDB_ID[cleanQuery.toLowerCase()];

  const data = await tmdbFetch('/search/multi', {
    query: cleanQuery,
    include_adult: 'false',
    page: safePage,
  });

  const items = [];
  const people = [];
  let topPersonId = null;

  for (const r of data?.results || []) {
    if (r.media_type === 'person') {
      if (!topPersonId) topPersonId = r.id;
      people.push({
        id: `tmdb-person-${r.id}`,
        tmdbPersonId: r.id,
        name: r.name,
        department: r.known_for_department || 'Cast/Crew',
        profileUrl: r.profile_path ? `${imgCfg.baseUrl}w185${r.profile_path}` : '',
        knownFor: (r.known_for || []).slice(0, 3).map((k) => k.title || k.name).filter(Boolean),
      });
      for (const kf of r.known_for || []) {
        if ((kf.media_type === 'movie' || kf.media_type === 'tv') && !items.some((x) => x.tmdbId === kf.id && x.mediaType === kf.media_type)) {
          items.push(normalizeTmdbItem(kf, imgCfg));
        }
      }
    } else if (r.media_type === 'movie' || r.media_type === 'tv') {
      items.push(normalizeTmdbItem(r, imgCfg));
    }
  }

  // If query matched a top actor or director, pull their combined credits (cast & crew) so full filmographies appear
  if (topPersonId && safePage === 1) {
    try {
      const credits = await tmdbFetch(`/person/${topPersonId}/combined_credits`);
      const castList = Array.isArray(credits?.cast) ? credits.cast : [];
      const crewList = Array.isArray(credits?.crew)
        ? credits.crew.filter((c) => c.job === 'Director' || c.job === 'Executive Producer' || c.job === 'Writer')
        : [];
      const combinedCredits = [...crewList, ...castList]
        .filter((c) => c?.media_type === 'movie' || c?.media_type === 'tv')
        .sort((a, b) => Number(b.popularity || 0) - Number(a.popularity || 0))
        .slice(0, 14);
      for (const c of combinedCredits) {
        if (!items.some((x) => x.tmdbId === c.id && x.mediaType === c.media_type)) {
          items.push(normalizeTmdbItem(c, imgCfg));
        }
      }
    } catch {
      // ignore person credits error
    }
  }

  // If query directly matches a genre name, include free/ad-supported TMDB titles in that genre
  if (directGenreId && safePage === 1) {
    try {
      const genreRes = await tmdbFetch('/discover/movie', {
        watch_region: safeRegion,
        with_watch_monetization_types: 'free|ads',
        with_genres: String(directGenreId),
        sort_by: 'popularity.desc',
        include_adult: 'false',
        page: 1,
      });
      for (const gm of (genreRes?.results || []).slice(0, 12)) {
        if (!items.some((x) => x.tmdbId === gm.id && x.mediaType === 'movie')) {
          items.push(normalizeTmdbItem(gm, imgCfg, 'movie'));
        }
      }
    } catch {
      // ignore genre discover fallback error
    }
  }

  const deduped = dedupeTmdbItems(items);
  await enrichItemsWithProviders(deduped, safeRegion, 24);

  return {
    configured: true,
    results: deduped,
    people,
    page: data?.page || safePage,
    totalPages: Math.min(data?.total_pages || 1, 20),
    totalResults: data?.total_results || deduped.length,
    attribution: 'Free availability powered by TMDB & JustWatch',
  };
}

export async function getTmdbDetails(mediaType, tmdbId, region = 'US') {
  if (!isTmdbConfigured()) {
    throw new Error('TMDB API credentials are not configured on the server.');
  }
  const safeRegion = sanitizeRegion(region);
  const type = mediaType === 'tv' ? 'tv' : 'movie';
  const idNum = Number(tmdbId);
  if (!Number.isInteger(idNum) || idNum <= 0) {
    throw new Error('Invalid TMDB ID.');
  }

  const imgCfg = await getTmdbImageConfig();
  const data = await tmdbFetch(`/${type}/${idNum}`, {
    append_to_response: 'credits,similar,videos,watch/providers',
  });

  const directors = (data?.credits?.crew || [])
    .filter((c) => c.job === 'Director' || (type === 'tv' && c.job === 'Executive Producer'))
    .slice(0, 2)
    .map((c) => c.name);
  const cast = (data?.credits?.cast || []).slice(0, 12).map((c) => c.name);
  const trailer = (data?.videos?.results || []).find(
    (v) => v.site === 'YouTube' && (v.type === 'Trailer' || v.type === 'Teaser'),
  );

  const movie = normalizeTmdbItem(
    {
      ...data,
      director: directors.join(', ') || (Array.isArray(data.created_by) ? data.created_by.map((c) => c.name).join(', ') : ''),
      cast,
      trailerKey: trailer?.key || '',
      runtime: data.runtime || (Array.isArray(data.episode_run_time) ? data.episode_run_time[0] : 0),
    },
    imgCfg,
    type,
  );

  const regionWatchData = data?.['watch/providers']?.results?.[safeRegion] || null;
  movie.watchProviders = {
    region: safeRegion,
    ...normalizeWatchOffers(regionWatchData, imgCfg, movie.title),
  };
  titleProvidersCache.set(`title:${type}:${idNum}:${safeRegion}`, movie.watchProviders);

  if (type === 'tv') {
    movie.seasons = Array.isArray(data.seasons)
      ? data.seasons.map((s) => ({
          id: s.id,
          name: s.name,
          seasonNumber: s.season_number,
          episodeCount: s.episode_count,
          airDate: s.air_date,
          overview: s.overview,
          poster: s.poster_path ? `${imgCfg.baseUrl}w300${s.poster_path}` : '',
        }))
      : [];
    movie.numberOfSeasons = data.number_of_seasons || movie.seasons.length;
    movie.numberOfEpisodes = data.number_of_episodes || 0;
  }

  const similar = dedupeTmdbItems(
    (data?.similar?.results || []).slice(0, 10).map((s) => normalizeTmdbItem(s, imgCfg, type)),
  );
  return { movie, similar };
}

export function classifyRights(licenseUrl, rightsText, collections = []) {
  const combined = `${licenseUrl || ''} ${rightsText || ''}`.toLowerCase();
  if (/all rights reserved|in copyright|copyrighted|no redistribution|do not distribute|unauthorized/i.test(combined)) {
    return { permitted: false, label: rightsText || 'Copyright Restricted (Blocked)' };
  }
  if (
    combined.includes('publicdomain') ||
    combined.includes('public domain') ||
    combined.includes('cc0') ||
    combined.includes('mark/1.0')
  ) {
    return { permitted: true, label: 'Public Domain / CC0' };
  }
  if (
    combined.includes('creativecommons.org/licenses/by') ||
    combined.includes('cc-by') ||
    combined.includes('cc by') ||
    combined.includes('creative commons')
  ) {
    return { permitted: true, label: 'Creative Commons' };
  }
  // Check if item belongs explicitly to vetted Internet Archive public-domain / open collections
  const colList = (Array.isArray(collections) ? collections : [collections]).map((c) => String(c || '').toLowerCase());
  const openCollections = ['feature_films', 'classic_cartoons', 'prelinger', 'opensource_movies', 'sci-fi_horror'];
  if (!rightsText && !licenseUrl && colList.some((c) => openCollections.includes(c))) {
    return { permitted: true, label: 'Open Archive Collection (Public Domain)' };
  }
  if (combined.includes('authorized') || combined.includes('open distribution')) {
    return { permitted: true, label: rightsText || 'Authorized Distribution' };
  }
  return { permitted: false, label: rightsText || 'Rights Unverified (Blocked)' };
}

export async function getArchiveItemMetadata(identifier) {
  const cleanId = String(identifier || '').trim();
  if (!/^[a-zA-Z0-9._-]+$/.test(cleanId)) {
    throw new Error('Invalid Internet Archive identifier');
  }
  const cached = archiveCache.get(`meta:${cleanId}`);
  if (cached) return cached;

  const res = await fetch(`https://archive.org/metadata/${encodeURIComponent(cleanId)}`, {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    throw new Error(`Internet Archive returned HTTP ${res.status}`);
  }
  const data = await res.json();
  const meta = data?.metadata || {};
  const files = Array.isArray(data?.files) ? data.files : [];

  const playableFiles = files
    .filter((f) => {
      if (!f?.name) return false;
      if (!/\.(mp4|webm|ogv)$/i.test(f.name)) return false;
      if (/\.thumbs|preview|_sample|trailer/i.test(f.name)) return false;
      const sz = Number(f.size || 0);
      if (sz > 0 && sz < 512 * 1024) return false;
      return true;
    })
    .map((f) => {
      const sizeBytes = Number(f.size || 0);
      const lengthSec = Math.round(Number(f.length || 0));
      const lowerName = f.name.toLowerCase();
      const ext = lowerName.endsWith('.webm') ? 'webm' : lowerName.endsWith('.ogv') ? 'ogv' : 'mp4';
      const mimeType = ext === 'webm' ? 'video/webm' : ext === 'ogv' ? 'video/ogg' : 'video/mp4';
      return {
        name: f.name,
        format: f.format || ext.toUpperCase(),
        mimeType,
        sizeBytes,
        sizeMB: Math.round((sizeBytes / 1048576) * 10) / 10,
        durationSec: lengthSec,
        url: `https://archive.org/download/${encodeURIComponent(cleanId)}/${encodeURIComponent(f.name).replace(/%2F/g, '/')}`,
      };
    })
    .sort((a, b) => {
      const aScore = (a.mimeType === 'video/mp4' ? 0 : a.mimeType === 'video/webm' ? 1 : 2) + (a.sizeMB > 0 && a.sizeMB <= 900 ? 0 : 1);
      const bScore = (b.mimeType === 'video/mp4' ? 0 : b.mimeType === 'video/webm' ? 1 : 2) + (b.sizeMB > 0 && b.sizeMB <= 900 ? 0 : 1);
      if (aScore !== bScore) return aScore - bScore;
      if (Math.abs(a.durationSec - b.durationSec) > 300) return b.durationSec - a.durationSec;
      return a.sizeBytes - b.sizeBytes;
    });

  // Check if Internet Archive provides WebVTT subtitles inside this item
  const subtitleFile = files.find((f) => f?.name && /\.vtt$/i.test(f.name));
  const subtitlesUrl = subtitleFile
    ? `https://archive.org/download/${encodeURIComponent(cleanId)}/${encodeURIComponent(subtitleFile.name).replace(/%2F/g, '/')}`
    : '';

  const licenseUrl = Array.isArray(meta.licenseurl) ? meta.licenseurl[0] : meta.licenseurl || '';
  const rightsRaw = Array.isArray(meta.rights) ? meta.rights.join(', ') : meta.rights || '';
  const rightsCheck = classifyRights(licenseUrl, rightsRaw, meta.collection);
  const rawDesc = Array.isArray(meta.description) ? meta.description.join(' ') : meta.description || '';
  const rawCreator = Array.isArray(meta.creator) ? meta.creator.join(', ') : meta.creator || '';
  const bestFile = playableFiles[0] || null;
  const yearVal = String(meta.year || meta.date || '').slice(0, 4);

  // Verify HTTP availability & MIME type of best candidate file when rights pass
  let verifiedAvailable = false;
  let lastCheckError = null;
  if (bestFile && rightsCheck.permitted) {
    const check = await verifyStreamUrl(bestFile.url);
    verifiedAvailable = Boolean(check.ok && check.isCompatible);
    if (!verifiedAvailable) {
      lastCheckError = check.error || 'Archive stream failed availability or MIME verification.';
    }
  } else if (!bestFile) {
    lastCheckError = 'No browser-compatible MP4 or WebM video file found in this Archive item.';
  } else {
    lastCheckError = `License/rights could not be verified: ${rightsCheck.label}`;
  }

  const item = {
    id: `archive-${cleanId}`,
    archiveIdentifier: cleanId,
    mediaType: 'movie',
    title: Array.isArray(meta.title) ? meta.title[0] : meta.title || cleanId,
    category: 'Public-Domain Movies',
    categories: ['Public-Domain Movies'],
    genres: ['Classic', 'Archive'],
    releaseYear: /^\d{4}$/.test(yearVal) ? yearVal : '',
    runtime: bestFile?.durationSec ? formatRuntimeSeconds(bestFile.durationSec) : 'Unknown',
    durationSec: bestFile?.durationSec || 0,
    director: stripHtml(rawCreator, 120) || 'Archive Contributor',
    cast: [],
    rating: 0,
    description: stripHtml(rawDesc, 800) || 'Archival film retrieved from Internet Archive.',
    thumbnail: `https://archive.org/services/img/${encodeURIComponent(cleanId)}`,
    banner: `https://archive.org/services/img/${encodeURIComponent(cleanId)}`,
    videoUrl: bestFile && rightsCheck.permitted && verifiedAvailable ? bestFile.url : '',
    subtitlesUrl,
    mimeType: bestFile?.mimeType || '',
    fileSizeMB: bestFile?.sizeMB || 0,
    playable: Boolean(bestFile && rightsCheck.permitted && verifiedAvailable),
    streamVerified: Boolean(bestFile && rightsCheck.permitted && verifiedAvailable),
    rightsPermitted: rightsCheck.permitted,
    lastCheckError,
    playableFiles,
    sourceType: 'Internet Archive',
    licenseInfo: rightsCheck.label,
    licenseUrl: licenseUrl || '',
    attribution: `Internet Archive — ${cleanId}`,
  };

  archiveCache.set(`meta:${cleanId}`, item);
  return item;
}

export async function searchArchiveMovies(query, page = 1, rows = 12) {
  const cleanQ = String(query || '').trim().slice(0, 100) || 'classic feature';
  const safePage = Math.max(1, Math.min(20, Number(page) || 1));
  const safeRows = Math.max(1, Math.min(18, Number(rows) || 12));
  const cacheKey = `search:${cleanQ.toLowerCase()}:${safePage}:${safeRows}`;
  const cached = archiveCache.get(cacheKey);
  if (cached) return cached;

  // Sanitize Lucene operators so user punctuation cannot break IA search
  const luceneSafe = cleanQ.replace(/[():"[\]{}\\^~*?+!|&]/g, ' ').replace(/\s+/g, ' ').trim() || 'classic film';
  // Query Internet Archive Advanced Search using valid collections/licenses (avoid leading-wildcard OR groups that crash IA Elasticsearch)
  const iaQuery =
    `mediatype:(movies) AND (${luceneSafe}) AND ` +
    `(collection:(feature_films OR opensource_movies OR classic_cartoons OR sci-fi_horror OR prelinger) OR licenseurl:*publicdomain* OR licenseurl:*creativecommons*)`;
  const url = new URL('https://archive.org/advancedsearch.php');
  url.searchParams.set('q', iaQuery);
  url.searchParams.append('fl[]', 'identifier');
  url.searchParams.append('fl[]', 'title');
  url.searchParams.append('fl[]', 'description');
  url.searchParams.append('fl[]', 'year');
  url.searchParams.append('fl[]', 'creator');
  url.searchParams.append('fl[]', 'licenseurl');
  url.searchParams.append('fl[]', 'rights');
  url.searchParams.append('fl[]', 'downloads');
  url.searchParams.append('sort[]', 'downloads desc');
  url.searchParams.set('rows', String(safeRows));
  url.searchParams.set('page', String(safePage));
  url.searchParams.set('output', 'json');

  const res = await fetch(url.toString(), {
    headers: { 'User-Agent': USER_AGENT },
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) {
    throw new Error(`Internet Archive search returned HTTP ${res.status}`);
  }
  const data = await res.json();
  if (data?.error) {
    throw new Error(`Internet Archive search error: ${data.error}`);
  }
  const docs = data?.response?.docs || [];
  const totalFound = Number(data?.response?.numFound || 0);

  // Resolve real playable MP4/WebM files via Metadata API (bounded parallel batch)
  const resolved = await Promise.all(
    docs.map(async (doc) => {
      try {
        const full = await getArchiveItemMetadata(doc.identifier);
        return {
          ...full,
          downloads: Number(doc.downloads || 0),
        };
      } catch {
        const licenseUrl = Array.isArray(doc.licenseurl) ? doc.licenseurl[0] : doc.licenseurl || '';
        const rightsRaw = Array.isArray(doc.rights) ? doc.rights.join(', ') : doc.rights || '';
        const rightsCheck = classifyRights(licenseUrl, rightsRaw);
        return {
          id: `archive-${doc.identifier}`,
          archiveIdentifier: doc.identifier,
          mediaType: 'movie',
          title: doc.title || doc.identifier,
          category: 'Public-Domain Movies',
          categories: ['Public-Domain Movies'],
          genres: ['Classic', 'Archive'],
          releaseYear: doc.year ? String(doc.year).slice(0, 4) : '',
          runtime: 'Unknown',
          durationSec: 0,
          director: stripHtml(String(doc.creator || ''), 120) || 'Archive Contributor',
          cast: [],
          rating: 0,
          description: stripHtml(String(doc.description || ''), 500) || 'Internet Archive moving image record.',
          thumbnail: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
          banner: `https://archive.org/services/img/${encodeURIComponent(doc.identifier)}`,
          videoUrl: '',
          playable: false,
          streamVerified: false,
          rightsPermitted: rightsCheck.permitted,
          sourceType: 'Internet Archive',
          licenseInfo: rightsCheck.label,
          licenseUrl,
          attribution: `Internet Archive — ${doc.identifier}`,
          downloads: Number(doc.downloads || 0),
        };
      }
    }),
  );

  // Prefer items with confirmed playable MP4/WebM files
  const sorted = resolved.sort((a, b) => Number(b.playable) - Number(a.playable));
  const payload = {
    results: sorted,
    page: safePage,
    totalFound,
    totalPages: Math.max(1, Math.min(20, Math.ceil(totalFound / safeRows))),
  };
  archiveCache.set(cacheKey, payload);
  return payload;
}

export async function searchWikimediaFilms(query = '', limit = 16) {
  const cleanQ = String(query || '').trim().slice(0, 100);
  const safeLimit = Math.max(1, Math.min(24, Number(limit) || 16));
  const cacheKey = `wiki:${cleanQ.toLowerCase()}:${safeLimit}`;
  const cached = wikimediaCache.get(cacheKey);
  if (cached) return cached;

  async function fetchWikiPages(params) {
    const url = new URL('https://commons.wikimedia.org/w/api.php');
    url.searchParams.set('action', 'query');
    url.searchParams.set('prop', 'imageinfo');
    url.searchParams.set('iiprop', 'url|mime|size|dimensions|extmetadata');
    url.searchParams.set('iiurlwidth', '640');
    url.searchParams.set('format', 'json');
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, String(v));
    }
    const res = await fetch(url.toString(), {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(9000),
    });
    if (!res.ok) {
      throw new Error(`Wikimedia Commons returned HTTP ${res.status}`);
    }
    const data = await res.json();
    if (data?.error) {
      return { pages: [], error: data.error.info || data.error.code || 'Wikimedia search busy' };
    }
    return { pages: Object.values(data?.query?.pages || {}), error: null };
  }

  function normalizeWikiPages(pages) {
    return pages
      .map((p) => {
        const info = p.imageinfo?.[0];
        if (!info?.url) return null;
        const mime = String(info.mime || '').toLowerCase();
        const isWebmOrMp4 = mime.includes('webm') || mime.includes('mp4') || /\.(webm|mp4)$/i.test(info.url);
        if (!isWebmOrMp4) return null;

        const meta = info.extmetadata || {};
        const licenseShort = stripHtml(meta.LicenseShortName?.value || '', 80) || 'Public Domain / CC';
        const licenseUrl = stripHtml(meta.LicenseUrl?.value || '', 200);
        const artist = stripHtml(meta.Artist?.value || meta.Credit?.value || '', 120) || 'Wikimedia Commons Contributor';
        const desc = stripHtml(meta.ImageDescription?.value || '', 600) || 'Freely licensed video from Wikimedia Commons.';
        const dateRaw = stripHtml(meta.DateTimeOriginal?.value || meta.DateTime?.value || '', 40);
        const yearMatch = dateRaw.match(/\b(18|19|20)\d{2}\b/);
        const thumbUrl = info.thumburl || '';
        const fileSizeMB = Math.round(((Number(info.size || 0)) / 1048576) * 10) / 10;
        const durationSec = Math.round(Number(info.duration || 0));
        const rightsCheck = classifyRights(licenseUrl, licenseShort);

        return {
          id: `wiki-${p.pageid}`,
          mediaType: 'movie',
          title: String(p.title || '')
            .replace(/^File:/i, '')
            .replace(/\.\w+$/, '')
            .replace(/_/g, ' ')
            .trim(),
          category: 'Public-Domain Movies',
          categories: ['Public-Domain Movies'],
          genres: ['Public Domain', 'Wikimedia'],
          releaseYear: yearMatch ? yearMatch[0] : '',
          runtime: durationSec > 0 ? formatRuntimeSeconds(durationSec) : 'Film',
          durationSec,
          director: artist,
          cast: [],
          rating: 0,
          description: desc,
          // Only use actual generated image thumbnail (never a raw .webm URL inside <img>)
          thumbnail: thumbUrl,
          banner: thumbUrl,
          videoUrl: rightsCheck.permitted ? info.url : '',
          mimeType: mime || (info.url.endsWith('.webm') ? 'video/webm' : 'video/mp4'),
          fileSizeMB,
          playable: Boolean(rightsCheck.permitted && isWebmOrMp4),
          streamVerified: Boolean(rightsCheck.permitted && isWebmOrMp4),
          rightsPermitted: rightsCheck.permitted,
          sourceType: 'Wikimedia Commons',
          licenseInfo: licenseShort,
          licenseUrl,
          attribution: `${artist} (${licenseShort}) via Wikimedia Commons`,
          wikiPageUrl: info.descriptionurl || '',
        };
      })
      .filter(Boolean);
  }

  let results = [];
  if (cleanQ) {
    const primary = await fetchWikiPages({
      generator: 'search',
      gsrnamespace: 6,
      gsrlimit: safeLimit,
      gsrsearch: `filetype:video ${cleanQ}`,
    });
    results = normalizeWikiPages(primary.pages);
    if (results.length === 0) {
      const secondary = await fetchWikiPages({
        generator: 'search',
        gsrnamespace: 6,
        gsrlimit: Math.min(30, safeLimit * 2),
        gsrsearch: `${cleanQ} webm`,
      });
      results = normalizeWikiPages(secondary.pages);
      if (results.length === 0 && (primary.error || secondary.error)) {
        throw new Error(`Wikimedia Commons search temporarily busy (${primary.error || secondary.error}). Try browsing featured videos.`);
      }
    }
  } else {
    const [animated, featured] = await Promise.all([
      fetchWikiPages({
        generator: 'categorymembers',
        gcmtitle: 'Category:Animated_short_films',
        gcmtype: 'file',
        gcmlimit: 20,
      }),
      fetchWikiPages({
        generator: 'categorymembers',
        gcmtitle: 'Category:Featured_media',
        gcmtype: 'file',
        gcmlimit: 20,
      }),
    ]);
    const seen = new Set();
    for (const item of [...normalizeWikiPages(animated.pages), ...normalizeWikiPages(featured.pages)]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        results.push(item);
      }
    }
    results = results.slice(0, safeLimit);
  }

  const payload = { results };
  wikimediaCache.set(cacheKey, payload);
  return payload;
}

export async function verifyStreamUrl(rawUrl) {
  const checked = validateExternalUrl(rawUrl, { allowRelativeMedia: true });
  if (!checked.ok) {
    return { ok: false, isCompatible: false, error: checked.error };
  }
  if (/\.(jpe?g|png|webp|gif|svg|avif|bmp)(\?|#|$)/i.test(rawUrl)) {
    return {
      ok: false,
      isCompatible: false,
      contentType: 'image',
      error: 'Poster or image URLs cannot be used as video streams.',
    };
  }
  if (checked.isLocalMedia) {
    return {
      ok: true,
      isCompatible: true,
      corsAllowed: true,
      status: 200,
      contentType: rawUrl.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4',
      url: rawUrl,
      isLocalMedia: true,
    };
  }

  const cached = streamHealthCache.get(checked.url);
  if (cached) return cached;

  try {
    const res = await fetch(checked.url, {
      method: 'GET',
      headers: {
        Range: 'bytes=0-1023',
        Origin: 'https://pixelrushweb.github.io',
        'User-Agent': USER_AGENT,
      },
      redirect: 'follow',
      signal: AbortSignal.timeout(9000),
    });

    const status = res.status || 0;
    const contentType = String(res.headers.get('content-type') || '').toLowerCase();
    const acao = String(res.headers.get('access-control-allow-origin') || '');
    const contentRange = String(res.headers.get('content-range') || '');
    const contentLength = String(res.headers.get('content-length') || '');
    const acceptRangesHdr = String(res.headers.get('accept-ranges') || '').toLowerCase();
    const finalUrl = res.url || checked.url;
    await res.body?.cancel().catch(() => {});

    const totalMatch = contentRange.match(/\/(\d+)$/);
    const totalBytes = totalMatch ? Number(totalMatch[1]) : Number(contentLength || 0);

    const isImageOrHtml =
      contentType.startsWith('image/') ||
      contentType.includes('text/html') ||
      contentType.includes('application/json');
    const isHls =
      contentType.includes('mpegurl') ||
      contentType.includes('m3u8') ||
      finalUrl.toLowerCase().includes('.m3u8');
    const isVideoMime =
      !isImageOrHtml &&
      (contentType.includes('video/mp4') ||
        contentType.includes('video/webm') ||
        contentType.includes('video/ogg') ||
        contentType.includes('video/') ||
        contentType.includes('octet-stream') ||
        isHls);
    const ok = (status >= 200 && status < 300) || status === 206;
    const corsAllowed = !isHls || acao === '*' || acao.includes('pixelrush') || Boolean(acao);

    const result = {
      ok,
      status,
      contentType: contentType || 'unknown',
      sizeMB: totalBytes > 0 ? Math.round((totalBytes / 1048576) * 10) / 10 : 0,
      isCompatible: ok && isVideoMime,
      isHls,
      corsAllowed,
      acceptRanges: acceptRangesHdr === 'bytes' || status === 206,
      url: checked.url,
      finalUrl,
      checkedAt: new Date().toISOString(),
      error: !ok
        ? `Video host returned HTTP ${status}${status === 403 || status === 410 ? ' (link expired or access forbidden)' : status === 404 ? ' (video file not found)' : ''}`
        : !isVideoMime
          ? `Unsupported or non-video MIME type: ${contentType || 'none'}`
          : null,
    };
    streamHealthCache.set(checked.url, result);
    return result;
  } catch (err) {
    const isTimeout = err?.name === 'TimeoutError' || /timeout|aborted/i.test(String(err?.message || ''));
    return {
      ok: false,
      isCompatible: false,
      error: isTimeout
        ? 'Timed out reaching video host (expired or unresponsive).'
        : err?.message || 'Network error reaching video host.',
    };
  }
}
