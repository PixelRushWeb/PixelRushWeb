import { resolveAppUrl } from '../utils/assetUrl.js';

function authHeaders(token, extra = {}) {
  const headers = { ...extra };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

async function parseJsonOrThrow(res, fallbackMsg) {
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    throw new Error(data?.error || `${fallbackMsg} (HTTP ${res.status})`);
  }
  return data;
}

async function fetchStaticCinemaSeed() {
  const res = await fetch(resolveAppUrl('/cinema-seed.json'));
  if (!res.ok) throw new Error('Could not load static cinema catalog');
  return res.json();
}

export async function fetchCinemaStatus() {
  try {
    const res = await fetch('/api/cinema/status');
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      return await res.json();
    }
  } catch {
    // static host fallback below
  }
  const seed = await fetchStaticCinemaSeed();
  return {
    tmdbConfigured: false,
    tmdbImageBaseUrl: seed.tmdbImageBaseUrl || 'https://image.tmdb.org/t/p/',
    archiveEnabled: false,
    wikimediaEnabled: false,
    staticMode: true,
    catalogCount: seed.movies?.length || 0,
    playableCount: seed.movies?.filter((m) => m.playable && m.videoUrl).length || 0,
    categories: seed.categories || [],
    genres: seed.genres || [],
  };
}

export async function fetchCatalog(params = {}) {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  }
  try {
    const res = await fetch(`/api/cinema/movies?${sp.toString()}`);
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      return await res.json();
    }
    if (res.status !== 404 && ct.includes('application/json')) {
      return parseJsonOrThrow(res, 'Could not load movies catalog');
    }
  } catch {
    // static host fallback below
  }
  const seed = await fetchStaticCinemaSeed();
  return {
    movies: Array.isArray(seed.movies) ? seed.movies : [],
    total: Array.isArray(seed.movies) ? seed.movies.length : 0,
    staticMode: true,
  };
}

export async function fetchWatchProviders(region = 'US', mediaType = 'movie') {
  try {
    const res = await fetch(
      `/api/cinema/providers?region=${encodeURIComponent(region)}&mediaType=${encodeURIComponent(mediaType)}`,
    );
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      return await res.json();
    }
  } catch {
    // static host fallback
  }
  return {
    configured: false,
    region,
    mediaType,
    featured: [],
    otherProviders: [],
    allProviders: [],
    attribution: 'Streaming availability powered by TMDB & JustWatch',
  };
}

export async function fetchFreeHomepageFeeds(region = 'US') {
  try {
    const res = await fetch(`/api/cinema/free-home?region=${encodeURIComponent(region)}`);
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      return await res.json();
    }
  } catch {
    // static host fallback
  }
  return {
    configured: false,
    region,
    rows: {},
    attribution: 'Free availability powered by TMDB & JustWatch',
  };
}

export async function resolveFreeSource(movie) {
  const sp = new URLSearchParams({
    title: movie?.title || '',
    year: movie?.releaseYear || '',
    id: movie?.id || '',
    mediaType: movie?.mediaType === 'tv' ? 'tv' : 'movie',
  });
  const res = await fetch(`/api/cinema/resolve-free-source?${sp.toString()}`);
  return parseJsonOrThrow(res, 'Could not resolve a free playable source');
}

export async function fetchStreamingCatalog({
  provider = '',
  providerId = '',
  mediaType = 'movie',
  feed = 'popular',
  monetization = 'free|ads',
  region = 'US',
  page = 1,
  genre = '',
} = {}) {
  const sp = new URLSearchParams({
    mediaType,
    feed,
    monetization,
    region,
    page: String(page),
  });
  if (provider && provider !== 'all') sp.set('provider', provider);
  if (providerId) sp.set('providerId', String(providerId));
  if (genre && genre !== 'All') sp.set('genre', genre);
  const res = await fetch(`/api/cinema/streaming?${sp.toString()}`);
  return parseJsonOrThrow(res, 'Could not load free streaming catalog');
}

export async function fetchTitleWatchProviders(mediaType, tmdbId, region = 'US', title = '') {
  const sp = new URLSearchParams({ region });
  if (title) sp.set('title', title);
  const res = await fetch(
    `/api/cinema/watch-providers/${encodeURIComponent(mediaType === 'tv' ? 'tv' : 'movie')}/${encodeURIComponent(tmdbId)}?${sp.toString()}`,
  );
  return parseJsonOrThrow(res, 'Could not load watch providers');
}

export async function fetchDiscoverFeed(feed, page = 1, region = 'US') {
  const res = await fetch(
    `/api/cinema/discover?feed=${encodeURIComponent(feed)}&page=${encodeURIComponent(page)}&region=${encodeURIComponent(region)}`,
  );
  return parseJsonOrThrow(res, 'Could not load discovery feed');
}

export async function fetchMovieDetails(movie, region = 'US') {
  if (movie?.tmdbId) {
    const type = movie.mediaType === 'tv' ? 'tv' : 'movie';
    const res = await fetch(`/api/cinema/tmdb/${type}/${movie.tmdbId}?region=${encodeURIComponent(region)}`);
    return parseJsonOrThrow(res, 'Could not load TMDB details');
  }
  if (movie?.archiveIdentifier && !movie?.playableFiles) {
    try {
      const res = await fetch(`/api/cinema/archive/${encodeURIComponent(movie.archiveIdentifier)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.item) {
          return {
            movie: {
              ...movie,
              ...data.item,
              title: movie.title || data.item.title,
              description: movie.description || data.item.description,
              thumbnail: movie.thumbnail || data.item.thumbnail,
              banner: movie.banner || data.item.banner,
              director: movie.director || data.item.director,
              cast: movie.cast?.length ? movie.cast : data.item.cast,
              rating: movie.rating || data.item.rating,
              genres: movie.genres?.length ? movie.genres : data.item.genres,
            },
            similar: [],
          };
        }
      }
    } catch {
      // fall through to local details
    }
  }
  if (movie?.id && !movie.id.startsWith('wiki-') && !movie.id.startsWith('archive-')) {
    const res = await fetch(`/api/cinema/movies/${encodeURIComponent(movie.id)}`);
    if (res.ok) return res.json();
  }
  return { movie, similar: [] };
}

export async function fetchSuggestions(query) {
  const res = await fetch(`/api/cinema/suggestions?q=${encodeURIComponent(query)}`);
  return parseJsonOrThrow(res, 'Could not load suggestions');
}

export async function searchCinema({
  q,
  source = 'all',
  page = 1,
  sort = 'popular',
  genre = '',
  provider = '',
  mediaType = '',
  freeOnly = true,
  adsOnly = false,
  publicDomainOnly = false,
  region = 'US',
}) {
  const sp = new URLSearchParams({ q, source, page: String(page), sort, region });
  if (genre && genre !== 'All') sp.set('genre', genre);
  if (provider && provider !== 'all') sp.set('provider', provider);
  if (mediaType === 'movie' || mediaType === 'tv') sp.set('mediaType', mediaType);
  sp.set('freeOnly', freeOnly ? '1' : '0');
  if (adsOnly) sp.set('adsOnly', '1');
  if (publicDomainOnly) sp.set('publicDomainOnly', '1');
  try {
    const res = await fetch(`/api/cinema/search?${sp.toString()}`);
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      return await res.json();
    }
    if (res.status !== 404 && ct.includes('application/json')) {
      return parseJsonOrThrow(res, 'Search failed');
    }
  } catch {
    // static host fallback below
  }
  const seed = await fetchStaticCinemaSeed();
  const qLower = String(q || '').trim().toLowerCase();
  const filtered = (Array.isArray(seed.movies) ? seed.movies : []).filter((m) => {
    if (genre && genre !== 'All') {
      const gLower = genre.toLowerCase();
      const inGenre =
        (Array.isArray(m.genres) && m.genres.some((g) => g.toLowerCase().includes(gLower))) ||
        String(m.category || '').toLowerCase().includes(gLower);
      if (!inGenre) return false;
    }
    if (mediaType && m.mediaType !== mediaType) return false;
    if (!qLower) return true;
    return [m.title, m.director, m.description, m.category, ...(m.genres || []), ...(m.cast || [])]
      .join(' ')
      .toLowerCase()
      .includes(qLower);
  });
  return { results: filtered, people: [], totalPages: 1, staticMode: true };
}

export async function searchArchive(q, page = 1) {
  const res = await fetch(`/api/cinema/search-archive?q=${encodeURIComponent(q)}&page=${encodeURIComponent(page)}`);
  return parseJsonOrThrow(res, 'Internet Archive search failed');
}

export async function searchWikimedia(q = '') {
  const res = await fetch(`/api/cinema/search-wikimedia?q=${encodeURIComponent(q)}`);
  return parseJsonOrThrow(res, 'Wikimedia Commons search failed');
}

export async function verifyStream(url) {
  const res = await fetch('/api/cinema/verify-stream', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });
  return parseJsonOrThrow(res, 'Stream check failed');
}

export async function recordMovieView(id) {
  fetch(`/api/cinema/movies/${encodeURIComponent(id)}/view`, { method: 'POST' }).catch(() => {});
}

export async function fetchUserCinemaState(token) {
  const res = await fetch('/api/cinema/user-state', { headers: authHeaders(token) });
  return parseJsonOrThrow(res, 'Could not load your cinema library');
}

export async function saveUserCinemaState(token, payload) {
  const res = await fetch('/api/cinema/user-state', {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res, 'Could not save your cinema library');
}

export async function fetchRecommendations(token) {
  const res = await fetch('/api/cinema/recommendations', { headers: authHeaders(token) });
  return parseJsonOrThrow(res, 'Could not load recommendations');
}

export async function addCinemaMovie(token, movie) {
  const res = await fetch('/api/cinema/movies', {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(movie),
  });
  return parseJsonOrThrow(res, 'Could not add movie');
}

export async function updateCinemaMovie(token, id, patch) {
  const res = await fetch(`/api/cinema/movies/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(patch),
  });
  return parseJsonOrThrow(res, 'Could not update movie');
}

export async function deleteCinemaMovie(token, id) {
  const res = await fetch(`/api/cinema/movies/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  return parseJsonOrThrow(res, 'Could not delete movie');
}

export async function checkAllStreams(token) {
  const res = await fetch('/api/cinema/movies/check-all', {
    method: 'POST',
    headers: authHeaders(token),
  });
  return parseJsonOrThrow(res, 'Could not run stream health check');
}

export async function removeBrokenStreams(token) {
  const res = await fetch('/api/cinema/movies/remove-broken', {
    method: 'POST',
    headers: authHeaders(token),
  });
  return parseJsonOrThrow(res, 'Could not remove broken streams');
}

export async function uploadCinemaMedia(token, file) {
  const res = await fetch('/api/cinema/upload', {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': file.type || 'application/octet-stream' }),
    body: file,
  });
  return parseJsonOrThrow(res, 'File upload failed');
}
