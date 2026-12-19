import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { CINEMA_CATEGORIES, CINEMA_GENRES, SEED_MOVIES } from './cinema/catalogData.js';
import {
  classifyRights,
  discoverByWatchProvider,
  fetchTmdbFeed,
  getArchiveItemMetadata,
  getFreeHomepageFeeds,
  getTitleWatchProviders,
  getTmdbDetails,
  getTmdbImageConfig,
  getWatchProvidersCatalog,
  hasVerifiedFreeAvailability,
  isTmdbConfigured,
  sanitizeRegion,
  searchArchiveMovies,
  searchTmdbMulti,
  searchWikimediaFilms,
  verifyStreamUrl,
} from './cinema/providers.js';
import {
  ALLOWED_UPLOAD_MIMES,
  createRateLimiter,
  resolveSafeUploadPath,
  sanitizeText,
  validateExternalUrl,
} from './cinema/security.js';

export { SEED_MOVIES, CINEMA_CATEGORIES, CINEMA_GENRES };

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB per authorized upload

function normalizeCatalogEntry(raw, fallbackById) {
  if (!raw || typeof raw !== 'object') return null;
  const seed = fallbackById.get(raw.id);
  const hasBadPlaceholder =
    typeof raw.thumbnail === 'string' && raw.thumbnail.includes('images.unsplash.com');
  const hasBrokenCharade =
    typeof raw.videoUrl === 'string' && raw.videoUrl.includes('turner_video_341/341.ia.mp4');
  const hasBadNotldShort =
    raw.id === 'night-of-the-living-dead' &&
    typeof raw.videoUrl === 'string' &&
    raw.videoUrl.includes('VIDEO_TS');

  if (seed && (hasBadPlaceholder || hasBrokenCharade || hasBadNotldShort)) {
    return {
      ...seed,
      views: Number(raw.views ?? seed.views),
      likes: Number(raw.likes ?? seed.likes),
      featured: Boolean(raw.featured ?? seed.featured),
    };
  }
  return {
    ...raw,
    mediaType: raw.mediaType || 'movie',
    categories: Array.isArray(raw.categories) ? raw.categories : [raw.category || 'Public-Domain Movies'],
    genres: Array.isArray(raw.genres) ? raw.genres : ['Classic'],
    cast: Array.isArray(raw.cast) ? raw.cast : [],
    playable: raw.playable !== undefined ? Boolean(raw.playable) : Boolean(raw.videoUrl),
  };
}

function scoreMatch(movie, qLower) {
  if (!qLower) return 0;
  const title = String(movie.title || '').toLowerCase();
  const director = String(movie.director || '').toLowerCase();
  const desc = String(movie.description || '').toLowerCase();
  const cast = Array.isArray(movie.cast) ? movie.cast.join(' ').toLowerCase() : '';
  const genres = Array.isArray(movie.genres) ? movie.genres.join(' ').toLowerCase() : '';
  if (title === qLower) return 100;
  if (title.startsWith(qLower)) return 80;
  if (title.includes(qLower)) return 60;
  if (director.includes(qLower) || cast.includes(qLower)) return 45;
  if (genres.includes(qLower)) return 35;
  if (desc.includes(qLower)) return 20;
  return 0;
}

function sortMoviesList(list, sortBy) {
  const copy = [...list];
  if (sortBy === 'top_rated') {
    copy.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
  } else if (sortBy === 'newest') {
    copy.sort((a, b) => Number(b.releaseYear || 0) - Number(a.releaseYear || 0));
  } else if (sortBy === 'oldest') {
    copy.sort((a, b) => Number(a.releaseYear || 9999) - Number(b.releaseYear || 9999));
  } else if (sortBy === 'title') {
    copy.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
  } else {
    // popular / trending default
    copy.sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
  }
  return copy;
}

export function createCinemaStore(dataDir) {
  const cinemaFile = path.join(dataDir, 'cinema-catalog.json');
  const userCinemaFile = path.join(dataDir, 'cinema-user-state.json');
  const uploadsDir = path.join(dataDir, 'cinema-uploads');

  const seedById = new Map(SEED_MOVIES.map((m) => [m.id, m]));
  let movies = SEED_MOVIES.map((m) => ({ ...m }));
  let userStates = {};

  try {
    if (fs.existsSync(cinemaFile)) {
      const parsed = JSON.parse(fs.readFileSync(cinemaFile, 'utf8'));
      if (Array.isArray(parsed) && parsed.length > 0) {
        const migrated = parsed
          .map((m) => normalizeCatalogEntry(m, seedById))
          .filter(Boolean);
        // Append any newly introduced verified seed films not yet in catalog
        const existingIds = new Set(migrated.map((m) => m.id));
        for (const seed of SEED_MOVIES) {
          if (!existingIds.has(seed.id)) {
            migrated.push({ ...seed });
          }
        }
        movies = migrated;
      }
    }
  } catch (err) {
    console.warn('[Cinema] Error loading cinema catalog:', err?.message);
  }

  try {
    if (fs.existsSync(userCinemaFile)) {
      userStates = JSON.parse(fs.readFileSync(userCinemaFile, 'utf8')) || {};
    }
  } catch (err) {
    console.warn('[Cinema] Error loading user cinema state:', err?.message);
  }

  function saveCatalog() {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const tmp = `${cinemaFile}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(movies, null, 2), 'utf8');
      fs.renameSync(tmp, cinemaFile);
    } catch (err) {
      console.warn('[Cinema] Error saving cinema catalog:', err?.message);
    }
  }

  function saveUserStates() {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const tmp = `${userCinemaFile}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(userStates, null, 2), 'utf8');
      fs.renameSync(tmp, userCinemaFile);
    } catch (err) {
      console.warn('[Cinema] Error saving user states:', err?.message);
    }
  }

  // Persist migrated catalog if it didn't exist yet
  saveCatalog();

  function getUserState(userId) {
    if (!userStates[userId]) {
      userStates[userId] = {
        watchlist: [],
        favorites: [],
        history: [],
        progress: {},
        searchHistory: [],
        savedItems: {},
      };
    }
    if (!Array.isArray(userStates[userId].searchHistory)) userStates[userId].searchHistory = [];
    if (!userStates[userId].savedItems || typeof userStates[userId].savedItems !== 'object') {
      userStates[userId].savedItems = {};
    }
    return userStates[userId];
  }

  function buildRecommendations(userId) {
    const ux = getUserState(userId);
    const interactedIds = new Set([
      ...(ux.watchlist || []),
      ...(ux.favorites || []),
      ...(ux.history || []),
    ]);
    if (interactedIds.size === 0) {
      return sortMoviesList(movies, 'popular').slice(0, 10);
    }
    const genreWeights = new Map();
    for (const id of interactedIds) {
      const m = movies.find((x) => x.id === id) || ux.savedItems?.[id];
      if (!m) continue;
      const weight = ux.favorites?.includes(id) ? 3 : ux.watchlist?.includes(id) ? 2 : 1;
      for (const g of m.genres || []) {
        genreWeights.set(g, (genreWeights.get(g) || 0) + weight);
      }
    }
    const scored = movies
      .filter((m) => !ux.history?.includes(m.id))
      .map((m) => {
        const genreScore = (m.genres || []).reduce((acc, g) => acc + (genreWeights.get(g) || 0), 0);
        return { movie: m, score: genreScore * 10 + Number(m.rating || 0) };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((x) => x.movie);
    return scored.length > 0 ? scored : sortMoviesList(movies, 'top_rated').slice(0, 10);
  }

  const proxyLimiter = createRateLimiter({ windowMs: 60_000, max: 120 });
  const verifyLimiter = createRateLimiter({ windowMs: 60_000, max: 30 });

  function registerRoutes(app, { requireAuth, requireStaff }) {
    // Provider & TMDB status (never exposes secrets!)
    app.get('/api/cinema/status', async (_req, res) => {
      const imgCfg = await getTmdbImageConfig();
      res.json({
        tmdbConfigured: isTmdbConfigured(),
        tmdbImageBaseUrl: imgCfg.baseUrl,
        defaultRegion: 'US',
        justWatchAttribution: true,
        freeOnlyMode: true,
        archiveEnabled: true,
        wikimediaEnabled: true,
        catalogCount: movies.length,
        playableCount: movies.filter((m) => m.playable && m.videoUrl).length,
        categories: CINEMA_CATEGORIES,
        genres: CINEMA_GENRES,
      });
    });

    // Dynamic Free Watch Providers catalog for a country/region
    app.get('/api/cinema/providers', proxyLimiter, async (req, res) => {
      const region = sanitizeRegion(req.query.region || 'US');
      const mediaType = req.query.mediaType === 'tv' ? 'tv' : 'movie';
      try {
        const catalog = await getWatchProvidersCatalog(region, mediaType);
        res.json(catalog);
      } catch (err) {
        res.status(502).json({
          error: 'Could not load free streaming providers from TMDB',
          detail: err.message,
          region,
          configured: isTmdbConfigured(),
          featured: [],
          otherProviders: [],
        });
      }
    });

    // Batched Free Homepage categories (cached per region)
    app.get('/api/cinema/free-home', proxyLimiter, async (req, res) => {
      const region = sanitizeRegion(req.query.region || 'US');
      try {
        const data = await getFreeHomepageFeeds(region);
        res.json(data);
      } catch (err) {
        res.status(502).json({
          error: 'Could not load free homepage catalog',
          detail: err.message,
          configured: isTmdbConfigured(),
          region,
          rows: {},
        });
      }
    });

    // Resolve a verified directly playable legal free source inside PixelRush (for WATCH FREE button)
    app.get('/api/cinema/resolve-free-source', proxyLimiter, async (req, res) => {
      const title = sanitizeText(String(req.query.title || ''), 140);
      const year = sanitizeText(String(req.query.year || ''), 10);
      const id = sanitizeText(String(req.query.id || ''), 120);
      const mediaType = req.query.mediaType === 'tv' ? 'tv' : 'movie';

      const norm = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const targetNorm = norm(title);

      // 1. Check verified PixelRush library first
      const localMatch = movies.find(
        (m) =>
          m.playable &&
          m.streamVerified !== false &&
          m.videoUrl &&
          ((id && (m.id === id || (m.tmdbId && `tmdb-${m.mediaType}-${m.tmdbId}` === id))) ||
            (targetNorm && norm(m.title) === targetNorm && (!year || !m.releaseYear || m.releaseYear === year))),
      );
      if (localMatch) {
        const check = await verifyStreamUrl(localMatch.videoUrl);
        if (check.ok && check.isCompatible) {
          res.json({
            found: true,
            sourceType: localMatch.sourceType,
            videoUrl: localMatch.videoUrl,
            subtitlesUrl: localMatch.subtitlesUrl || '',
            mimeType: check.contentType || localMatch.mimeType || 'video/mp4',
            licenseInfo: localMatch.licenseInfo,
            attribution: localMatch.attribution,
            movie: localMatch,
            resolvedMovie: localMatch,
          });
          return;
        }
      }

      // 2. Search Internet Archive public-domain / CC collections for exact match with HTTP + MIME verification
      if (targetNorm && mediaType === 'movie') {
        try {
          const arcRes = await searchArchiveMovies(title, 1, 8);
          const candidate = (arcRes?.results || []).find(
            (item) =>
              item.playable &&
              item.rightsPermitted &&
              item.videoUrl &&
              (norm(item.title) === targetNorm || norm(item.title).includes(targetNorm)) &&
              (!year || !item.releaseYear || Math.abs(Number(item.releaseYear) - Number(year)) <= 1),
          );
          if (candidate) {
            res.json({
              found: true,
              sourceType: candidate.sourceType,
              videoUrl: candidate.videoUrl,
              subtitlesUrl: candidate.subtitlesUrl || '',
              mimeType: candidate.mimeType || 'video/mp4',
              licenseInfo: candidate.licenseInfo,
              attribution: candidate.attribution,
              movie: candidate,
              resolvedMovie: candidate,
            });
            return;
          }
        } catch {
          // fall through to honest unavailable response
        }
      }

      res.json({
        found: false,
        reason:
          'No open-license MP4, WebM, or authorized embed stream was verified for direct playback inside PixelRush.',
      });
    });

    // Free streaming discovery filtered strictly by free|ads monetization, provider, mediaType, region, genre & page
    app.get('/api/cinema/streaming', proxyLimiter, async (req, res) => {
      const providerKey = sanitizeText(String(req.query.provider || ''), 40).toLowerCase();
      const providerIdRaw = Number(req.query.providerId);
      const providerId = Number.isInteger(providerIdRaw) && providerIdRaw > 0 ? providerIdRaw : null;
      const mediaType = req.query.mediaType === 'tv' ? 'tv' : 'movie';
      const feed = sanitizeText(String(req.query.feed || 'popular'), 30).toLowerCase();
      const rawMon = sanitizeText(String(req.query.monetization || 'free|ads'), 20).toLowerCase();
      const monetization = rawMon === 'free' || rawMon === 'ads' ? rawMon : 'free|ads';
      const region = sanitizeRegion(req.query.region || 'US');
      const page = Math.max(1, Math.min(20, Number(req.query.page) || 1));
      const genre = sanitizeText(String(req.query.genre || ''), 40);

      try {
        const data = await discoverByWatchProvider({
          providerKey: providerKey === 'all' ? '' : providerKey,
          providerId,
          mediaType,
          feed,
          monetization,
          region,
          page,
          genre,
        });
        res.json(data);
      } catch (err) {
        res.status(502).json({
          error: 'Could not load free streaming catalog',
          detail: err.message,
          configured: isTmdbConfigured(),
          region,
          results: [],
          page: 1,
          totalPages: 1,
        });
      }
    });

    // Per-title Free Watch Providers availability (strictly free & free-with-ads tiers)
    app.get('/api/cinema/watch-providers/:mediaType/:id', proxyLimiter, async (req, res) => {
      const region = sanitizeRegion(req.query.region || 'US');
      const title = sanitizeText(String(req.query.title || ''), 120);
      if (!isTmdbConfigured()) {
        res.status(503).json({ error: 'TMDB API credentials are not configured on the server.' });
        return;
      }
      try {
        const data = await getTitleWatchProviders(req.params.mediaType, req.params.id, region, title);
        res.json(
          data || {
            region,
            offers: [],
            freeOffers: [],
            free: [],
            ads: [],
            hasFreeOption: false,
            verifiedFree: false,
            hasPaidOnlyCatalog: false,
            subscriptionSummary: 'No verified free stream or free platform listed in this region.',
            attribution: 'Free availability powered by TMDB & JustWatch',
          },
        );
      } catch (err) {
        res.status(502).json({ error: 'Could not load free watch providers', detail: err.message });
      }
    });

    // Local Library Catalog with search, category/genre filter, sort, pagination
    app.get('/api/cinema/movies', (req, res) => {
      const q = sanitizeText(String(req.query.q || ''), 100).toLowerCase();
      const category = sanitizeText(String(req.query.category || ''), 60);
      const genre = sanitizeText(String(req.query.genre || ''), 40);
      const mediaType = sanitizeText(String(req.query.mediaType || ''), 20);
      const sortBy = sanitizeText(String(req.query.sort || 'popular'), 30);
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.max(1, Math.min(100, Number(req.query.limit) || 50));

      let list = movies;
      if (category && category !== 'All') {
        list = list.filter(
          (m) =>
            m.category === category ||
            (Array.isArray(m.categories) && m.categories.includes(category)) ||
            (Array.isArray(m.genres) && m.genres.includes(category)),
        );
      }
      if (genre && genre !== 'All') {
        list = list.filter((m) => Array.isArray(m.genres) && m.genres.some((g) => g.toLowerCase() === genre.toLowerCase()));
      }
      if (mediaType === 'movie' || mediaType === 'tv') {
        list = list.filter((m) => (m.mediaType || 'movie') === mediaType);
      }
      if (q) {
        list = list
          .map((m) => ({ m, s: scoreMatch(m, q) }))
          .filter((x) => x.s > 0)
          .sort((a, b) => b.s - a.s)
          .map((x) => x.m);
      } else {
        list = sortMoviesList(list, sortBy);
      }

      const total = list.length;
      const start = (page - 1) * limit;
      const paged = list.slice(start, start + limit);

      res.json({
        movies: paged,
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      });
    });

    // Single Movie Details + Similar
    app.get('/api/cinema/movies/:id', (req, res) => {
      const movie = movies.find((m) => m.id === req.params.id);
      if (!movie) {
        res.status(404).json({ error: 'Movie not found' });
        return;
      }
      const similar = movies
        .filter(
          (m) =>
            m.id !== movie.id &&
            (m.category === movie.category ||
              (Array.isArray(m.genres) && m.genres.some((g) => (movie.genres || []).includes(g)))),
        )
        .slice(0, 8);
      res.json({ movie, similar });
    });

    // Track real view count
    app.post('/api/cinema/movies/:id/view', (req, res) => {
      const movie = movies.find((m) => m.id === req.params.id);
      if (movie) {
        movie.views = Number(movie.views || 0) + 1;
        saveCatalog();
        res.json({ views: movie.views });
        return;
      }
      res.json({ views: 0 });
    });

    // Discovery feed (merges TMDB when configured, otherwise serves real local/IA library)
    app.get('/api/cinema/discover', proxyLimiter, async (req, res) => {
      const feed = sanitizeText(String(req.query.feed || 'trending'), 40).toLowerCase();
      const page = Math.max(1, Math.min(20, Number(req.query.page) || 1));
      const region = sanitizeRegion(req.query.region || 'US');

      if (isTmdbConfigured() && feed !== 'public_domain' && feed !== 'shorts') {
        try {
          const tmdbRes = await fetchTmdbFeed(feed, page, region);
          res.json({
            feed,
            source: 'tmdb',
            region,
            tmdbConfigured: true,
            results: tmdbRes.results,
            page: tmdbRes.page,
            totalPages: tmdbRes.totalPages,
            attribution: tmdbRes.attribution,
          });
          return;
        } catch (err) {
          console.warn('[Cinema] TMDB discover error:', err.message);
        }
      }

      const feedCategoryMap = {
        trending: 'Trending',
        popular: 'Popular',
        top_rated: 'Top Rated',
        recent: 'Recently Released',
        public_domain: 'Public-Domain Movies',
        action: 'Action',
        comedy: 'Comedy',
        horror: 'Horror',
        scifi: 'Sci-Fi',
        animation: 'Animation',
        adventure: 'Adventure',
        documentaries: 'Documentaries',
        shorts: 'Short Films',
        tv: 'TV Shows',
      };

      let list = [];
      if (feed === 'coming_soon') {
        list = [];
      } else if (feed === 'top_rated') {
        list = sortMoviesList(movies, 'top_rated');
      } else if (feed === 'recent') {
        list = sortMoviesList(movies, 'newest');
      } else if (feedCategoryMap[feed]) {
        const cat = feedCategoryMap[feed];
        list = movies.filter(
          (m) =>
            m.category === cat ||
            (Array.isArray(m.categories) && m.categories.includes(cat)) ||
            (Array.isArray(m.genres) && m.genres.includes(cat)),
        );
      } else {
        list = sortMoviesList(movies, 'popular');
      }

      res.json({
        feed,
        source: 'library',
        tmdbConfigured: isTmdbConfigured(),
        results: list,
        page: 1,
        totalPages: 1,
      });
    });

    // Live Autocomplete Suggestions
    app.get('/api/cinema/suggestions', proxyLimiter, async (req, res) => {
      const q = sanitizeText(String(req.query.q || ''), 80);
      if (q.length < 2) {
        res.json({ suggestions: [] });
        return;
      }
      const qLower = q.toLowerCase();
      const seen = new Set();
      const suggestions = [];

      // Local catalog matches (title, director, cast, genre)
      for (const m of movies) {
        if (m.title.toLowerCase().includes(qLower) && !seen.has(`movie:${m.id}`)) {
          seen.add(`movie:${m.id}`);
          suggestions.push({
            id: m.id,
            label: m.title,
            sublabel: `${m.releaseYear || 'Classic'} · ${m.category} · Free`,
            type: m.mediaType === 'tv' ? 'tv' : 'movie',
            item: m,
          });
        }
        if (m.director && m.director.toLowerCase().includes(qLower) && !seen.has(`dir:${m.director}`)) {
          seen.add(`dir:${m.director}`);
          suggestions.push({
            id: `dir-${m.director}`,
            label: m.director,
            sublabel: 'Director',
            type: 'person',
            query: m.director,
          });
        }
        for (const actor of m.cast || []) {
          if (actor.toLowerCase().includes(qLower) && !seen.has(`actor:${actor}`)) {
            seen.add(`actor:${actor}`);
            suggestions.push({
              id: `actor-${actor}`,
              label: actor,
              sublabel: 'Actor',
              type: 'person',
              query: actor,
            });
          }
        }
      }
      for (const g of CINEMA_GENRES) {
        if (g.toLowerCase().includes(qLower) && !seen.has(`genre:${g}`)) {
          seen.add(`genre:${g}`);
          suggestions.push({
            id: `genre-${g}`,
            label: g,
            sublabel: 'Genre',
            type: 'genre',
            query: g,
          });
        }
      }

      if (isTmdbConfigured() && suggestions.length < 8) {
        try {
          const tmdbRes = await searchTmdbMulti(q, 1);
          for (const item of tmdbRes.results.slice(0, 6)) {
            if (!seen.has(`tmdb:${item.id}`)) {
              seen.add(`tmdb:${item.id}`);
              suggestions.push({
                id: item.id,
                label: item.title,
                sublabel: `${item.releaseYear || ''} · ${item.mediaType === 'tv' ? 'TV Show' : 'Movie'} · TMDB`,
                type: item.mediaType,
                item,
              });
            }
          }
        } catch {
          // ignore TMDB suggestion errors
        }
      }

      res.json({ suggestions: suggestions.slice(0, 10) });
    });

    // Universal Search across Library + TMDB + Archive + Wikimedia
    app.get('/api/cinema/search', proxyLimiter, async (req, res) => {
      const q = sanitizeText(String(req.query.q || ''), 100);
      const source = sanitizeText(String(req.query.source || 'all'), 20).toLowerCase();
      const page = Math.max(1, Math.min(20, Number(req.query.page) || 1));
      const sortBy = sanitizeText(String(req.query.sort || 'popular'), 20);
      const genre = sanitizeText(String(req.query.genre || ''), 40);
      const providerKey = sanitizeText(String(req.query.provider || ''), 40).toLowerCase();
      const mediaTypeFilter = sanitizeText(String(req.query.mediaType || ''), 10).toLowerCase();
      const freeOnly = req.query.freeOnly !== '0' && req.query.freeOnly !== 'false';
      const adsOnly = req.query.adsOnly === '1' || req.query.adsOnly === 'true';
      const publicDomainOnly = req.query.publicDomainOnly === '1' || req.query.publicDomainOnly === 'true';
      const region = sanitizeRegion(req.query.region || 'US');

      if (!q) {
        res.json({
          results: [],
          people: [],
          page: 1,
          totalPages: 1,
          region,
          tmdbConfigured: isTmdbConfigured(),
        });
        return;
      }

      const qLower = q.toLowerCase();
      let combined = [];
      let people = [];
      let totalPages = 1;

      if ((source === 'all' || source === 'library') && (!providerKey || providerKey === 'all' || providerKey === 'archive' || providerKey === 'wikimedia')) {
        const localHits = movies
          .map((m) => ({ m, s: scoreMatch(m, qLower) }))
          .filter((x) => x.s > 0)
          .sort((a, b) => b.s - a.s)
          .map((x) => x.m);
        combined = combined.concat(localHits);
      }

      if ((source === 'all' || source === 'tmdb') && providerKey !== 'archive' && providerKey !== 'wikimedia' && !publicDomainOnly && isTmdbConfigured()) {
        try {
          const tmdbRes = await searchTmdbMulti(q, page, region);
          people = tmdbRes.people || [];
          totalPages = Math.max(totalPages, tmdbRes.totalPages || 1);
          const existingKeys = new Set(combined.map((m) => `${m.title.toLowerCase()}-${m.releaseYear}`));
          for (const item of tmdbRes.results) {
            const key = `${item.title.toLowerCase()}-${item.releaseYear}`;
            if (!existingKeys.has(key)) {
              existingKeys.add(key);
              combined.push(item);
            }
          }
        } catch (err) {
          console.warn('[Cinema] TMDB search error:', err.message);
        }
      }

      if (source === 'archive') {
        try {
          const arcRes = await searchArchiveMovies(q, page, 12);
          combined = arcRes.results;
          totalPages = arcRes.totalPages;
        } catch (err) {
          res.status(502).json({ error: 'Internet Archive search failed', detail: err.message });
          return;
        }
      }

      if (source === 'wikimedia') {
        try {
          const wikiRes = await searchWikimediaFilms(q, 16);
          combined = wikiRes.results;
          totalPages = 1;
        } catch (err) {
          res.status(502).json({ error: 'Wikimedia Commons search failed', detail: err.message });
          return;
        }
      }

      if (mediaTypeFilter === 'movie' || mediaTypeFilter === 'tv') {
        combined = combined.filter((m) => (m.mediaType || 'movie') === mediaTypeFilter);
      }

      if (publicDomainOnly) {
        combined = combined.filter(
          (m) =>
            String(m.licenseInfo || '').toLowerCase().includes('public domain') ||
            String(m.licenseInfo || '').toLowerCase().includes('cc0') ||
            String(m.licenseInfo || '').toLowerCase().includes('cc by') ||
            (Array.isArray(m.categories) && m.categories.includes('Public-Domain Movies')),
        );
      }

      if (providerKey === 'archive') {
        combined = combined.filter((m) => String(m.sourceType || '').toLowerCase().includes('archive'));
      } else if (providerKey === 'wikimedia') {
        combined = combined.filter((m) => String(m.sourceType || '').toLowerCase().includes('wikimedia'));
      } else if (providerKey && providerKey !== 'all') {
        combined = combined.filter((m) =>
          Array.isArray(m.watchProviders?.offers) &&
          m.watchProviders.offers.some((o) => o.providerKey === providerKey || `id-${o.providerId}` === providerKey),
        );
      }

      if (adsOnly) {
        combined = combined.filter((m) => hasVerifiedFreeAvailability(m, 'ads'));
      } else if (freeOnly) {
        combined = combined.filter((m) => hasVerifiedFreeAvailability(m, 'any'));
      }

      if (genre && genre !== 'All') {
        const gLower = genre.toLowerCase();
        combined = combined.filter((m) => {
          const genreList = Array.isArray(m.genres) ? m.genres.map((x) => x.toLowerCase()) : [];
          const catList = Array.isArray(m.categories) ? m.categories.map((x) => x.toLowerCase()) : [];
          if (gLower === 'documentary' || gLower === 'documentaries') {
            return genreList.some((x) => x.includes('documentary')) || catList.some((x) => x.includes('documentar'));
          }
          return genreList.includes(gLower) || catList.includes(gLower);
        });
      }

      if (sortBy !== 'relevance') {
        combined = sortMoviesList(combined, sortBy);
      }

      res.json({
        results: combined,
        people,
        page,
        totalPages,
        region,
        tmdbConfigured: isTmdbConfigured(),
        attribution: 'Free availability powered by TMDB & JustWatch',
      });
    });

    // TMDB Full Details + credits + similar + trailers + region WHERE TO WATCH (proxy keeps API key strictly server-side)
    app.get('/api/cinema/tmdb/:mediaType/:id', proxyLimiter, async (req, res) => {
      const region = sanitizeRegion(req.query.region || 'US');
      try {
        const result = await getTmdbDetails(req.params.mediaType, req.params.id, region);
        res.json(result);
      } catch (err) {
        const status = err.message.includes('not configured') ? 503 : 502;
        res.status(status).json({ error: err.message });
      }
    });

    // Stream Health Verification (SSRF-safe, follows safe redirects)
    app.post('/api/cinema/verify-stream', verifyLimiter, async (req, res) => {
      const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
      if (!url) {
        res.status(400).json({ error: 'url parameter is required' });
        return;
      }
      const result = await verifyStreamUrl(url);
      res.json(result);
    });

    // Search Internet Archive (uses Metadata API to resolve real MP4/WebM files & rights)
    app.get('/api/cinema/search-archive', proxyLimiter, async (req, res) => {
      const q = sanitizeText(String(req.query.q || 'classic feature'), 100);
      const page = Math.max(1, Math.min(20, Number(req.query.page) || 1));
      try {
        const result = await searchArchiveMovies(q, page, 12);
        res.json(result);
      } catch (err) {
        res.status(502).json({ error: 'Failed to search Internet Archive', detail: err.message });
      }
    });

    // Fetch single Internet Archive item metadata + verified playable files
    app.get('/api/cinema/archive/:identifier', proxyLimiter, async (req, res) => {
      try {
        const item = await getArchiveItemMetadata(req.params.identifier);
        res.json({ item });
      } catch (err) {
        res.status(502).json({ error: 'Failed to load Internet Archive item', detail: err.message });
      }
    });

    // Search Wikimedia Commons (server-side proxy with thumbnail & license extraction)
    app.get('/api/cinema/search-wikimedia', proxyLimiter, async (req, res) => {
      const q = sanitizeText(String(req.query.q || ''), 100);
      try {
        const result = await searchWikimediaFilms(q, 16);
        res.json(result);
      } catch (err) {
        res.status(502).json({ error: 'Failed to search Wikimedia Commons', detail: err.message });
      }
    });

    // Serve uploaded authorized video/poster media safely with Range support
    app.get('/api/cinema/media/:filename', (req, res) => {
      const resolved = resolveSafeUploadPath(uploadsDir, req.params.filename);
      if (!resolved || !fs.existsSync(resolved)) {
        res.status(404).json({ error: 'Media file not found' });
        return;
      }
      const ext = path.extname(resolved).toLowerCase();
      const mimeMap = {
        '.mp4': 'video/mp4',
        '.webm': 'video/webm',
        '.jpg': 'image/jpeg',
        '.jpeg': 'image/jpeg',
        '.png': 'image/png',
        '.webp': 'image/webp',
      };
      const contentType = mimeMap[ext] || 'application/octet-stream';
      const stat = fs.statSync(resolved);
      const fileSize = stat.size;
      const range = req.headers.range;

      res.setHeader('Content-Type', contentType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('X-Content-Type-Options', 'nosniff');

      if (range && contentType.startsWith('video/')) {
        const parts = range.replace(/bytes=/, '').split('-');
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        if (Number.isNaN(start) || start >= fileSize || end >= fileSize || start > end) {
          res.status(416).setHeader('Content-Range', `bytes */${fileSize}`).end();
          return;
        }
        res.status(206);
        res.setHeader('Content-Range', `bytes ${start}-${end}/${fileSize}`);
        res.setHeader('Content-Length', end - start + 1);
        fs.createReadStream(resolved, { start, end }).pipe(res);
      } else {
        res.setHeader('Content-Length', fileSize);
        fs.createReadStream(resolved).pipe(res);
      }
    });

    // Authorized Staff Media Upload (videos: MP4/WebM, posters: JPG/PNG/WebP)
    app.post(
      '/api/cinema/upload',
      requireAuth,
      requireStaff,
      express.raw({ type: ['video/mp4', 'video/webm', 'image/jpeg', 'image/png', 'image/webp'], limit: MAX_UPLOAD_BYTES }),
      (req, res) => {
        const contentType = String(req.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
        const ext = ALLOWED_UPLOAD_MIMES.get(contentType);
        if (!ext) {
          res.status(400).json({ error: 'Unsupported file type. Upload MP4, WebM, JPG, PNG, or WebP.' });
          return;
        }
        if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
          res.status(400).json({ error: 'Empty file payload.' });
          return;
        }
        fs.mkdirSync(uploadsDir, { recursive: true });
        const filename = `pr-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
        const targetPath = resolveSafeUploadPath(uploadsDir, filename);
        if (!targetPath) {
          res.status(400).json({ error: 'Invalid upload destination.' });
          return;
        }
        fs.writeFileSync(targetPath, req.body);
        res.status(201).json({
          url: `/api/cinema/media/${filename}`,
          filename,
          mimeType: contentType,
          sizeMB: Math.round((req.body.length / 1048576) * 100) / 100,
        });
      },
    );

    // User Watchlist, Favorites, History, Progress, Search History (Account-isolated)
    app.get('/api/cinema/user-state', requireAuth, (req, res) => {
      const userState = getUserState(req.user.id);
      res.json({ state: userState });
    });

    app.post('/api/cinema/user-state', requireAuth, (req, res) => {
      const userState = getUserState(req.user.id);
      const { watchlist, favorites, history, progress, searchHistory, savedItems } = req.body || {};

      if (Array.isArray(watchlist)) {
        userState.watchlist = watchlist.filter((id) => typeof id === 'string').slice(0, 200);
      }
      if (Array.isArray(favorites)) {
        userState.favorites = favorites.filter((id) => typeof id === 'string').slice(0, 200);
      }
      if (Array.isArray(history)) {
        userState.history = history.filter((id) => typeof id === 'string').slice(0, 100);
      }
      if (Array.isArray(searchHistory)) {
        userState.searchHistory = searchHistory
          .map((q) => sanitizeText(q, 80))
          .filter(Boolean)
          .slice(0, 15);
      }
      if (progress && typeof progress === 'object' && !Array.isArray(progress)) {
        const merged = { ...(userState.progress || {}) };
        for (const [key, val] of Object.entries(progress)) {
          if (typeof key === 'string' && val && typeof val === 'object') {
            merged[key] = {
              currentTime: Math.max(0, Number(val.currentTime) || 0),
              duration: Math.max(0, Number(val.duration) || 0),
              percent: Math.max(0, Math.min(100, Number(val.percent) || 0)),
              updatedAt: Number(val.updatedAt) || Date.now(),
            };
          }
        }
        userState.progress = merged;
      }
      if (savedItems && typeof savedItems === 'object' && !Array.isArray(savedItems)) {
        const nextSaved = { ...(userState.savedItems || {}) };
        for (const [key, item] of Object.entries(savedItems)) {
          if (typeof key !== 'string' || !item || typeof item !== 'object') continue;
          nextSaved[key] = {
            id: sanitizeText(String(item.id || key), 160),
            title: sanitizeText(String(item.title || 'Untitled'), 160),
            releaseYear: sanitizeText(String(item.releaseYear || ''), 10),
            runtime: sanitizeText(String(item.runtime || ''), 30),
            thumbnail: validateExternalUrl(item.thumbnail || '', { allowRelativeMedia: true }).ok ? item.thumbnail : '',
            banner: validateExternalUrl(item.banner || '', { allowRelativeMedia: true }).ok ? item.banner : '',
            category: sanitizeText(String(item.category || 'Movies'), 60),
            genres: Array.isArray(item.genres) ? item.genres.slice(0, 6).map((g) => sanitizeText(String(g), 30)) : [],
            rating: Number(item.rating || 0),
            mediaType: item.mediaType === 'tv' ? 'tv' : 'movie',
            sourceType: sanitizeText(String(item.sourceType || ''), 50),
            licenseInfo: sanitizeText(String(item.licenseInfo || ''), 80),
            videoUrl: validateExternalUrl(item.videoUrl || '', { allowRelativeMedia: true }).ok ? item.videoUrl : '',
            playable: Boolean(item.playable && item.videoUrl),
            description: sanitizeText(String(item.description || ''), 500),
            tmdbId: item.tmdbId ? Number(item.tmdbId) : undefined,
            archiveIdentifier: item.archiveIdentifier ? sanitizeText(String(item.archiveIdentifier), 120) : undefined,
          };
        }
        userState.savedItems = nextSaved;
      }

      saveUserStates();
      res.json({ state: userState });
    });

    // Personalized Recommendations for signed-in user
    app.get('/api/cinema/recommendations', requireAuth, (req, res) => {
      res.json({ recommendations: buildRecommendations(req.user.id) });
    });

    // Staff / Admin Management: Add Movie (NEVER auto-marks unverified sources playable!)
    app.post('/api/cinema/movies', requireAuth, requireStaff, async (req, res) => {
      const body = req.body || {};
      const title = sanitizeText(String(body.title || ''), 120);
      const videoUrl = typeof body.videoUrl === 'string' ? body.videoUrl.trim() : '';

      if (!title || !videoUrl) {
        res.status(400).json({ error: 'Title and video URL are required.' });
        return;
      }
      const videoCheck = validateExternalUrl(videoUrl, { allowRelativeMedia: true });
      if (!videoCheck.ok) {
        res.status(400).json({ error: videoCheck.error });
        return;
      }

      let thumbnail = '';
      if (body.thumbnail) {
        const thumbCheck = validateExternalUrl(body.thumbnail, { allowRelativeMedia: true });
        if (!thumbCheck.ok) {
          res.status(400).json({ error: `Invalid poster URL: ${thumbCheck.error}` });
          return;
        }
        thumbnail = thumbCheck.url;
      }

      let banner = thumbnail;
      if (body.banner) {
        const bannerCheck = validateExternalUrl(body.banner, { allowRelativeMedia: true });
        if (!bannerCheck.ok) {
          res.status(400).json({ error: `Invalid backdrop URL: ${bannerCheck.error}` });
          return;
        }
        banner = bannerCheck.url;
      }

      const rawLicenseInfo = sanitizeText(String(body.licenseInfo || ''), 120);
      const licenseUrl = typeof body.licenseUrl === 'string' ? body.licenseUrl.trim() : '';
      const rightsCheck = classifyRights(licenseUrl, rawLicenseInfo);
      const streamCheck = await verifyStreamUrl(videoCheck.url);

      // Strict policy: unverified stream OR unverified license CANNOT become playable
      const isVerifiedPlayable = Boolean(
        (streamCheck.ok && streamCheck.isCompatible) && rightsCheck.permitted,
      );
      const failureReason = !rightsCheck.permitted
        ? `Unverified or restricted license: ${rightsCheck.label}`
        : !streamCheck.ok || !streamCheck.isCompatible
          ? streamCheck.error || 'Video source failed format/availability check'
          : null;

      const movie = {
        id: `movie-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`,
        mediaType: body.mediaType === 'tv' ? 'tv' : 'movie',
        title,
        category: sanitizeText(String(body.category || 'Public-Domain Movies'), 60),
        categories: Array.isArray(body.categories) && body.categories.length > 0
          ? body.categories.map((c) => sanitizeText(String(c), 40)).filter(Boolean)
          : ['Recently Added', sanitizeText(String(body.category || 'Public-Domain Movies'), 60)],
        genres: Array.isArray(body.genres) && body.genres.length > 0
          ? body.genres.map((g) => sanitizeText(String(g), 30)).filter(Boolean)
          : ['Classic'],
        releaseYear: sanitizeText(String(body.releaseYear || new Date().getFullYear()), 10),
        runtime: sanitizeText(String(body.runtime || 'Unknown'), 30),
        durationSec: Math.max(0, Number(body.durationSec || 0)),
        director: sanitizeText(String(body.director || 'Staff Curated'), 120),
        cast: Array.isArray(body.cast) ? body.cast.map((c) => sanitizeText(String(c), 80)).filter(Boolean) : [],
        rating: Math.max(0, Math.min(10, Number(body.rating || 0))),
        description: sanitizeText(String(body.description || 'Added to PixelRush Cinema with verified distribution permission.'), 1000),
        thumbnail,
        banner,
        videoUrl: videoCheck.url,
        subtitlesUrl: body.subtitlesUrl && validateExternalUrl(body.subtitlesUrl, { allowRelativeMedia: true }).ok
          ? body.subtitlesUrl.trim()
          : '',
        mimeType: streamCheck.contentType || '',
        fileSizeMB: streamCheck.sizeMB || 0,
        sourceType: sanitizeText(String(body.sourceType || 'PixelRush Library'), 60),
        licenseInfo: rawLicenseInfo || rightsCheck.label,
        licenseUrl: validateExternalUrl(licenseUrl).ok ? licenseUrl : '',
        attribution: sanitizeText(String(body.attribution || body.sourceType || 'PixelRush Library'), 180),
        featured: Boolean(body.featured && isVerifiedPlayable),
        rightsPermitted: rightsCheck.permitted,
        playable: isVerifiedPlayable,
        streamVerified: Boolean(streamCheck.ok && streamCheck.isCompatible),
        lastCheckedAt: new Date().toISOString(),
        lastCheckError: failureReason,
        views: 0,
        likes: 0,
        addedBy: req.user.username,
        addedAt: new Date().toISOString(),
      };

      movies.unshift(movie);
      saveCatalog();
      res.status(201).json({ movie, streamCheck, rightsCheck });
    });

    // Staff / Admin Management: Edit Movie (re-verifies changed stream or license, never auto-enables unverified source)
    app.patch('/api/cinema/movies/:id', requireAuth, requireStaff, async (req, res) => {
      const idx = movies.findIndex((m) => m.id === req.params.id);
      if (idx === -1) {
        res.status(404).json({ error: 'Movie not found' });
        return;
      }

      const current = movies[idx];
      const b = req.body || {};
      const next = { ...current };

      if (typeof b.title === 'string' && b.title.trim()) next.title = sanitizeText(b.title, 120);
      if (typeof b.category === 'string' && b.category.trim()) next.category = sanitizeText(b.category, 60);
      if (Array.isArray(b.categories)) next.categories = b.categories.map((c) => sanitizeText(String(c), 40)).filter(Boolean);
      if (Array.isArray(b.genres)) next.genres = b.genres.map((g) => sanitizeText(String(g), 30)).filter(Boolean);
      if (b.mediaType === 'movie' || b.mediaType === 'tv') next.mediaType = b.mediaType;
      if (b.releaseYear !== undefined) next.releaseYear = sanitizeText(String(b.releaseYear), 10);
      if (typeof b.runtime === 'string') next.runtime = sanitizeText(b.runtime, 30);
      if (b.durationSec !== undefined) next.durationSec = Math.max(0, Number(b.durationSec) || 0);
      if (typeof b.director === 'string') next.director = sanitizeText(b.director, 120);
      if (Array.isArray(b.cast)) next.cast = b.cast.map((c) => sanitizeText(String(c), 80)).filter(Boolean);
      if (b.rating !== undefined) next.rating = Math.max(0, Math.min(10, Number(b.rating) || 0));
      if (typeof b.description === 'string') next.description = sanitizeText(b.description, 1000);
      if (typeof b.sourceType === 'string') next.sourceType = sanitizeText(b.sourceType, 60);
      if (typeof b.licenseInfo === 'string') next.licenseInfo = sanitizeText(b.licenseInfo, 120);
      if (typeof b.attribution === 'string') next.attribution = sanitizeText(b.attribution, 180);
      if (typeof b.subtitlesUrl === 'string') {
        next.subtitlesUrl = b.subtitlesUrl.trim() && validateExternalUrl(b.subtitlesUrl, { allowRelativeMedia: true }).ok
          ? b.subtitlesUrl.trim()
          : '';
      }
      if (typeof b.featured === 'boolean') next.featured = b.featured;

      let reverifyUrl = false;
      if (typeof b.videoUrl === 'string' && b.videoUrl.trim() && b.videoUrl.trim() !== current.videoUrl) {
        const vc = validateExternalUrl(b.videoUrl, { allowRelativeMedia: true });
        if (!vc.ok) {
          res.status(400).json({ error: `Invalid video URL: ${vc.error}` });
          return;
        }
        next.videoUrl = vc.url;
        reverifyUrl = true;
      }

      if (typeof b.thumbnail === 'string') {
        if (!b.thumbnail.trim()) {
          next.thumbnail = '';
        } else {
          const tc = validateExternalUrl(b.thumbnail, { allowRelativeMedia: true });
          if (!tc.ok) {
            res.status(400).json({ error: `Invalid poster URL: ${tc.error}` });
            return;
          }
          next.thumbnail = tc.url;
        }
      }
      if (typeof b.banner === 'string') {
        if (!b.banner.trim()) {
          next.banner = '';
        } else {
          const bc = validateExternalUrl(b.banner, { allowRelativeMedia: true });
          if (!bc.ok) {
            res.status(400).json({ error: `Invalid backdrop URL: ${bc.error}` });
            return;
          }
          next.banner = bc.url;
        }
      }

      const rightsCheck = classifyRights(next.licenseUrl || '', next.licenseInfo || '');
      next.rightsPermitted = rightsCheck.permitted;

      if (reverifyUrl || b.forceVerify) {
        const sc = await verifyStreamUrl(next.videoUrl);
        next.streamVerified = Boolean(sc.ok && sc.isCompatible);
        next.mimeType = sc.contentType || next.mimeType;
        next.fileSizeMB = sc.sizeMB || next.fileSizeMB;
        next.lastCheckedAt = new Date().toISOString();
        next.lastCheckError = next.streamVerified
          ? (rightsCheck.permitted ? null : `Unverified license: ${rightsCheck.label}`)
          : sc.error || 'Unavailable stream';
      }

      // Enforce strict gate: never allow unverified or unlicensed item to become playable
      next.playable = Boolean(next.videoUrl && next.streamVerified && next.rightsPermitted);
      if (!next.playable) next.featured = false;

      next.id = current.id;
      next.updatedAt = new Date().toISOString();
      next.updatedBy = req.user.username;

      movies[idx] = next;
      saveCatalog();
      res.json({ movie: next });
    });

    // Staff / Admin Management: Batch Health Check all catalog streams
    app.post('/api/cinema/movies/check-all', requireAuth, requireStaff, verifyLimiter, async (_req, res) => {
      const results = [];
      for (let i = 0; i < movies.length; i++) {
        const m = movies[i];
        if (!m.videoUrl) {
          results.push({ id: m.id, title: m.title, ok: false, error: 'Missing video URL' });
          continue;
        }
        const check = await verifyStreamUrl(m.videoUrl);
        const rightsCheck = classifyRights(m.licenseUrl || '', m.licenseInfo || '');
        const verified = Boolean(check.ok && check.isCompatible);
        movies[i] = {
          ...m,
          rightsPermitted: rightsCheck.permitted,
          streamVerified: verified,
          playable: Boolean(verified && rightsCheck.permitted),
          lastCheckedAt: new Date().toISOString(),
          lastCheckError: !verified
            ? check.error || 'Unavailable'
            : !rightsCheck.permitted
              ? `Unverified license: ${rightsCheck.label}`
              : null,
        };
        results.push({
          id: m.id,
          title: m.title,
          ok: verified && rightsCheck.permitted,
          status: check.status,
          contentType: check.contentType,
          error: movies[i].lastCheckError,
        });
      }
      saveCatalog();
      res.json({ movies, results });
    });

    // Staff / Admin Management: Remove all broken / unverified sources
    app.post('/api/cinema/movies/remove-broken', requireAuth, requireStaff, (req, res) => {
      const before = movies.length;
      const removed = [];
      movies = movies.filter((m) => {
        const broken = m.streamVerified === false || !m.videoUrl || m.playable === false;
        if (broken) removed.push({ id: m.id, title: m.title });
        return !broken;
      });
      saveCatalog();
      res.json({ ok: true, removedCount: before - movies.length, removed, movies });
    });

    // Staff / Admin Management: Delete Movie
    app.delete('/api/cinema/movies/:id', requireAuth, requireStaff, (req, res) => {
      const initialLen = movies.length;
      movies = movies.filter((m) => m.id !== req.params.id);

      if (movies.length === initialLen) {
        res.status(404).json({ error: 'Movie not found' });
        return;
      }

      saveCatalog();
      res.json({ ok: true, remaining: movies.length });
    });
  }

  return {
    registerRoutes,
    getMovies: () => movies,
    verifyStream: verifyStreamUrl,
  };
}
