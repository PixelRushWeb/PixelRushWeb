import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Film,
  Heart,
  Info,
  Loader2,
  Play,
  RefreshCcw,
  Search,
  Shield,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { CinemaImage } from './cinema/CinemaImage.jsx';
import { MovieCard } from './cinema/MovieCard.jsx';
import { MovieRow } from './cinema/MovieRow.jsx';
import { MovieSearch } from './cinema/MovieSearch.jsx';
import { MovieDetailsPage } from './cinema/MovieDetailsPage.jsx';
import { MoviePlayer } from './cinema/MoviePlayer.jsx';
import { CinemaAdminPanel } from './cinema/CinemaAdminPanel.jsx';
import { ProviderFilterBar } from './cinema/ProviderFilterBar.jsx';
import { useCinemaUserState } from '../hooks/useCinemaUserState.js';
import {
  fetchCatalog,
  fetchCinemaStatus,
  fetchFreeHomepageFeeds,
  fetchRecommendations,
  fetchStreamingCatalog,
  fetchWatchProviders,
  recordMovieView,
  searchArchive,
  searchCinema,
  searchWikimedia,
} from '../services/cinemaApi.js';
import {
  canPlayMovie,
  dedupeById,
  getMediaMetaLine,
  getSafeTrailerEmbedUrl,
  isVerifiedFreeMovie,
  sanitizeEmbedUrl,
} from '../utils/cinemaHelpers.js';

const FREE_HOME_SECTIONS = [
  {
    id: 'free_trending',
    title: 'Trending Free Movies',
    subtitle: 'Most watched free titles and playable classics this week',
    kind: 'tmdb_plus_local',
    localMatch: (m) => m.categories?.includes('Trending'),
  },
  {
    id: 'free_movies',
    title: 'Popular Free Movies',
    subtitle: 'Verified free streaming and full-length open films',
    kind: 'tmdb_plus_local',
    localMatch: (m) => m.categories?.includes('Popular') || m.categories?.includes('Top Rated'),
  },
  {
    id: 'free_recent',
    title: 'Recently Added',
    subtitle: 'Latest additions across verified free collections',
    kind: 'tmdb_plus_local',
    localMatch: (m) => m.categories?.includes('Recently Added') || m.categories?.includes('Recently Released'),
  },
  {
    id: 'public_domain',
    title: 'Public Domain Classics',
    subtitle: 'Verified public-domain films streaming free directly inside PixelRush',
    kind: 'public_domain',
    provider: 'archive',
  },
  {
    id: 'free_action',
    title: 'Free Action',
    subtitle: 'Explosive stunts, crime capers, and classic martial arts',
    kind: 'tmdb_plus_local',
    genre: 'Action',
  },
  {
    id: 'free_horror',
    title: 'Free Horror',
    subtitle: 'Cult midnight chillers, haunted classics, and creature features',
    kind: 'tmdb_plus_local',
    genre: 'Horror',
  },
  {
    id: 'free_comedy',
    title: 'Free Comedy',
    subtitle: 'Screwball classics, slapstick legends, and free laughs',
    kind: 'tmdb_plus_local',
    genre: 'Comedy',
  },
  {
    id: 'free_adventure',
    title: 'Free Adventure',
    subtitle: 'High-seas expeditions, swashbucklers, and grand quests',
    kind: 'tmdb_plus_local',
    genre: 'Adventure',
  },
  {
    id: 'free_scifi',
    title: 'Free Sci-Fi',
    subtitle: 'Space odysseys, dystopian futures, and vintage atomic cinema',
    kind: 'tmdb_plus_local',
    genre: 'Sci-Fi',
  },
  {
    id: 'free_animation',
    title: 'Free Animation',
    subtitle: 'Hand-drawn classics, short films, and open-licensed animation',
    kind: 'tmdb_plus_local',
    genre: 'Animation',
  },
  {
    id: 'free_documentaries',
    title: 'Free Documentaries',
    subtitle: 'Real-world investigations, space flights, and restored history',
    kind: 'tmdb_plus_local',
    genre: 'Documentary',
    mode: 'documentaries',
  },
  {
    id: 'free_tv',
    title: 'Free TV Shows',
    subtitle: 'Free-to-stream series and vintage television broadcasts',
    kind: 'tv',
    mode: 'tv',
  },
];

export function MoviesView({ user = null, token = null, onOpenAuth }) {
  const [status, setStatus] = useState({ tmdbConfigured: false, genres: [] });
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  const [freeHomeRows, setFreeHomeRows] = useState({});
  const [recommendations, setRecommendations] = useState([]);

  // Free provider & country region state (default US)
  const [region, setRegion] = useState('US');
  const [providerCatalog, setProviderCatalog] = useState({ featured: [], otherProviders: [], allProviders: [] });
  const [selectedProvider, setSelectedProvider] = useState('all');
  const [browseMode, setBrowseMode] = useState('all'); // all | playable | public_domain | ads | movie | tv | documentaries
  const [providerResults, setProviderResults] = useState([]);
  const [providerPage, setProviderPage] = useState(1);
  const [providerTotalPages, setProviderTotalPages] = useState(1);
  const [providerLoading, setProviderLoading] = useState(false);
  const [providerError, setProviderError] = useState(null);

  // Navigation state
  const [activeTab, setActiveTab] = useState('browse'); // browse | watchlist | favorites | history | archive | wikimedia | admin
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [playingMovie, setPlayingMovie] = useState(null);
  const [playingMode, setPlayingMode] = useState('auto');

  // Universal search & browse filter state
  const [searchInput, setSearchInput] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState('');
  const [searchSource, setSearchSource] = useState('all');
  const [selectedGenre, setSelectedGenre] = useState('All');
  const [sortBy, setSortBy] = useState('popular');
  const [searchPage, setSearchPage] = useState(1);
  const [searchTotalPages, setSearchTotalPages] = useState(1);
  const [searchResults, setSearchResults] = useState([]);
  const [searchPeople, setSearchPeople] = useState([]);
  const [isSearching, setIsSearching] = useState(false);

  // Archive tab state
  const [archiveInput, setArchiveInput] = useState('classic feature film');
  const [archiveResults, setArchiveResults] = useState([]);
  const [archivePage, setArchivePage] = useState(1);
  const [archiveTotalPages, setArchiveTotalPages] = useState(1);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveError, setArchiveError] = useState(null);

  // Wikimedia tab state
  const [wikiInput, setWikiInput] = useState('');
  const [wikiResults, setWikiResults] = useState([]);
  const [wikiLoading, setWikiLoading] = useState(false);
  const [wikiError, setWikiError] = useState(null);

  const {
    userState,
    toggleWatchlist,
    toggleFavorite,
    recordProgress,
    addSearchTerm,
    removeSearchTerm,
    clearSearchHistory,
  } = useCinemaUserState({ user, token });

  const isStaff =
    user?.role === 'owner' ||
    user?.role === 'admin' ||
    user?.role === 'mod' ||
    (Array.isArray(user?.assignedTagIds) &&
      (user.assignedTagIds.includes('admin') || user.assignedTagIds.includes('mod')));

  // Initial load: provider status + catalog + batched free homepage sections
  useEffect(() => {
    let cancelled = false;
    async function boot() {
      setLoading(true);
      setLoadError(null);
      try {
        const [st, cat] = await Promise.all([
          fetchCinemaStatus().catch(() => ({ tmdbConfigured: false, genres: [] })),
          fetchCatalog({ limit: 100 }),
        ]);
        if (cancelled) return;
        setStatus(st);
        setMovies(Array.isArray(cat?.movies) ? cat.movies : []);

        if (st?.tmdbConfigured) {
          fetchFreeHomepageFeeds(region)
            .then((res) => {
              if (!cancelled && res?.rows) {
                setFreeHomeRows(res.rows);
              }
            })
            .catch(() => {
              if (!cancelled) setFreeHomeRows({});
            });
        } else {
          setFreeHomeRows({});
        }
      } catch (err) {
        if (!cancelled) setLoadError(err.message || 'Could not load PixelRush Cinema.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    boot();
    return () => {
      cancelled = true;
    };
  }, [region]);

  // Dynamically load TMDB Free Watch Providers catalog for the active region
  useEffect(() => {
    if (!status?.tmdbConfigured) {
      setProviderCatalog({ featured: [], otherProviders: [], allProviders: [] });
      return;
    }
    let cancelled = false;
    fetchWatchProviders(region, 'movie')
      .then((cat) => {
        if (!cancelled && cat) setProviderCatalog(cat);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [status?.tmdbConfigured, region]);

  // Load paginated free provider / mode filtered catalog when user selects a provider or mode
  const isProviderFilterActive = selectedProvider !== 'all' || browseMode !== 'all';

  const loadProviderGrid = useCallback(
    async ({ provider = selectedProvider, mode = browseMode, page = 1, genre = selectedGenre, targetRegion = region } = {}) => {
      setProviderLoading(true);
      setProviderError(null);
      setProviderPage(page);

      try {
        if (mode === 'playable') {
          let list = movies.filter((m) => canPlayMovie(m) || sanitizeEmbedUrl(m.embedUrl));
          if (genre && genre !== 'All') {
            list = list.filter(
              (m) =>
                (Array.isArray(m.genres) && m.genres.some((g) => g.toLowerCase() === genre.toLowerCase())) ||
                m.category?.toLowerCase() === genre.toLowerCase(),
            );
          }
          setProviderResults(list);
          setProviderTotalPages(1);
          return;
        }

        if (mode === 'public_domain' || provider === 'archive') {
          const localArchive = movies.filter(
            (m) =>
              canPlayMovie(m) &&
              (mode === 'public_domain'
                ? /public domain|cc0/i.test(String(m.licenseInfo || '')) ||
                  String(m.category || '').toLowerCase().includes('public')
                : String(m.sourceType || '').toLowerCase().includes('archive')),
          );
          const remote = await searchArchive(genre && genre !== 'All' ? genre : 'classic feature film', page).catch(() => ({
            results: [],
            totalPages: 1,
          }));
          const merged = dedupeById([
            ...(page === 1 ? localArchive : []),
            ...(Array.isArray(remote?.results) ? remote.results : []),
          ]).filter((m) => isVerifiedFreeMovie(m));
          setProviderResults(merged);
          setProviderTotalPages(Number(remote?.totalPages || 1));
          return;
        }

        if (provider === 'wikimedia') {
          const wiki = await searchWikimedia(genre && genre !== 'All' ? genre : '');
          const filtered = (Array.isArray(wiki?.results) ? wiki.results : []).filter((m) => isVerifiedFreeMovie(m));
          setProviderResults(filtered);
          setProviderTotalPages(1);
          return;
        }

        const effectiveGenre = mode === 'documentaries' ? 'Documentary' : genre;

        if (!status?.tmdbConfigured) {
          let localFiltered = movies.filter((m) => canPlayMovie(m));
          if (mode === 'tv') {
            localFiltered = localFiltered.filter((m) => m.mediaType === 'tv');
          } else if (mode === 'movie') {
            localFiltered = localFiltered.filter((m) => m.mediaType !== 'tv');
          } else if (mode === 'documentaries') {
            localFiltered = localFiltered.filter(
              (m) =>
                String(m.category || '').toLowerCase().includes('documentar') ||
                (Array.isArray(m.genres) && m.genres.some((g) => /documentar/i.test(g))),
            );
          }
          if (effectiveGenre && effectiveGenre !== 'All') {
            localFiltered = localFiltered.filter(
              (m) =>
                (Array.isArray(m.genres) && m.genres.some((g) => g.toLowerCase() === effectiveGenre.toLowerCase())) ||
                m.category?.toLowerCase() === effectiveGenre.toLowerCase(),
            );
          }
          setProviderResults(localFiltered);
          setProviderTotalPages(1);
          return;
        }

        const mediaType = mode === 'tv' ? 'tv' : 'movie';
        const monetization = mode === 'ads' ? 'ads' : 'free|ads';
        const isNumericKey = provider.startsWith('id-');
        const res = await fetchStreamingCatalog({
          provider: isNumericKey || provider === 'all' ? '' : provider,
          providerId: isNumericKey ? Number(provider.slice(3)) : '',
          mediaType,
          feed: 'popular',
          monetization,
          region: targetRegion,
          page,
          genre: effectiveGenre,
        });
        const items = (Array.isArray(res?.results) ? res.results : []).filter((m) => isVerifiedFreeMovie(m));
        setProviderResults(items);
        setProviderTotalPages(Number(res?.totalPages || 1));
      } catch (err) {
        setProviderError(err.message || 'Could not load free streaming titles.');
        setProviderResults([]);
      } finally {
        setProviderLoading(false);
      }
    },
    [selectedProvider, browseMode, selectedGenre, region, status?.tmdbConfigured, movies],
  );

  useEffect(() => {
    if (activeSearchQuery) return;
    if (selectedProvider === 'all' && browseMode === 'all') {
      setProviderResults([]);
      setProviderError(null);
      return;
    }
    loadProviderGrid({ provider: selectedProvider, mode: browseMode, page: 1, genre: selectedGenre, targetRegion: region });
  }, [selectedProvider, browseMode, selectedGenre, region, activeSearchQuery, loadProviderGrid]);

  // Load personalized recommendations when signed in and library changes
  useEffect(() => {
    if (!token) {
      setRecommendations([]);
      return;
    }
    let cancelled = false;
    fetchRecommendations(token)
      .then((data) => {
        if (!cancelled && Array.isArray(data?.recommendations)) {
          setRecommendations(data.recommendations);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token, userState.watchlist.length, userState.favorites.length, userState.history.length]);

  const runUniversalSearch = useCallback(
    async (
      query,
      {
        page = 1,
        source = searchSource,
        sort = sortBy,
        genre = selectedGenre,
        provider = selectedProvider,
        mode = browseMode,
        targetRegion = region,
      } = {},
    ) => {
      const clean = String(query || '').trim();
      setActiveSearchQuery(clean);
      setSearchPage(page);
      if (!clean) {
        setSearchResults([]);
        setSearchPeople([]);
        setSearchTotalPages(1);
        return;
      }
      addSearchTerm(clean);
      setIsSearching(true);
      try {
        const mediaType = mode === 'movie' || mode === 'tv' ? mode : '';
        const effectiveGenre = mode === 'documentaries' ? 'Documentaries' : genre;
        const effectiveSource = mode === 'playable' && source === 'all' ? 'library' : source;
        const res = await searchCinema({
          q: clean,
          source: effectiveSource,
          page,
          sort,
          genre: effectiveGenre,
          provider: provider === 'all' ? '' : provider,
          mediaType,
          freeOnly: true,
          adsOnly: mode === 'ads',
          publicDomainOnly: mode === 'public_domain',
          region: targetRegion,
        });
        setSearchResults(Array.isArray(res?.results) ? res.results : []);
        setSearchPeople(Array.isArray(res?.people) ? res.people : []);
        setSearchTotalPages(Number(res?.totalPages || 1));
      } catch {
        setSearchResults([]);
        setSearchPeople([]);
        setSearchTotalPages(1);
      } finally {
        setIsSearching(false);
      }
    },
    [searchSource, sortBy, selectedGenre, selectedProvider, browseMode, region, addSearchTerm],
  );

  // Re-run active search when filters change
  useEffect(() => {
    if (activeSearchQuery) {
      runUniversalSearch(activeSearchQuery, {
        page: 1,
        source: searchSource,
        sort: sortBy,
        genre: selectedGenre,
        provider: selectedProvider,
        mode: browseMode,
        targetRegion: region,
      });
    }
  }, [searchSource, sortBy, selectedGenre, selectedProvider, browseMode, region]);

  const loadArchive = useCallback(async (q = archiveInput, page = 1) => {
    setArchiveLoading(true);
    setArchiveError(null);
    setArchivePage(page);
    try {
      const data = await searchArchive(q, page);
      setArchiveResults(Array.isArray(data?.results) ? data.results : []);
      setArchiveTotalPages(Number(data?.totalPages || 1));
    } catch (err) {
      setArchiveError(err.message || 'Could not reach Internet Archive.');
      setArchiveResults([]);
    } finally {
      setArchiveLoading(false);
    }
  }, [archiveInput]);

  const loadWikimedia = useCallback(async (q = wikiInput) => {
    setWikiLoading(true);
    setWikiError(null);
    try {
      const data = await searchWikimedia(q);
      setWikiResults(Array.isArray(data?.results) ? data.results : []);
    } catch (err) {
      setWikiError(err.message || 'Could not reach Wikimedia Commons.');
      setWikiResults([]);
    } finally {
      setWikiLoading(false);
    }
  }, [wikiInput]);

  // Lazy-load Archive / Wikimedia only when user opens those tabs
  useEffect(() => {
    if (activeTab === 'archive' && archiveResults.length === 0 && !archiveLoading && !archiveError) {
      loadArchive(archiveInput, 1);
    }
    if (activeTab === 'wikimedia' && wikiResults.length === 0 && !wikiLoading && !wikiError) {
      loadWikimedia(wikiInput);
    }
  }, [activeTab]);

  // Resolve items across catalog, free TMDB feeds, search, Archive, Wikimedia, and saved snapshots
  const allKnownById = useMemo(() => {
    const map = new Map();
    for (const [id, snap] of Object.entries(userState.savedItems || {})) {
      if (snap) map.set(id, snap);
    }
    for (const list of Object.values(freeHomeRows)) {
      for (const item of list) map.set(item.id, item);
    }
    for (const item of providerResults) map.set(item.id, item);
    for (const item of searchResults) map.set(item.id, item);
    for (const item of archiveResults) map.set(item.id, item);
    for (const item of wikiResults) map.set(item.id, item);
    for (const item of movies) map.set(item.id, item);
    return map;
  }, [movies, freeHomeRows, providerResults, searchResults, archiveResults, wikiResults, userState.savedItems]);

  const featuredMovie = useMemo(() => {
    const picked = movies.find((m) => m.featured && canPlayMovie(m));
    if (picked) return picked;
    const trendingFree = (freeHomeRows.free_trending || [])[0];
    return movies[0] || trendingFree || null;
  }, [movies, freeHomeRows]);

  const continueWatching = useMemo(() => {
    return Object.entries(userState.progress || {})
      .map(([id, info]) => {
        const movie = allKnownById.get(id);
        if (!movie || !canPlayMovie(movie)) return null;
        return { ...movie, percent: info.percent || 0, updatedAt: info.updatedAt || 0 };
      })
      .filter((m) => m && m.percent > 1 && m.percent < 96)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 12);
  }, [userState.progress, allKnownById]);

  const watchlistItems = useMemo(
    () => userState.watchlist.map((id) => allKnownById.get(id)).filter(Boolean),
    [userState.watchlist, allKnownById],
  );
  const favoriteItems = useMemo(
    () => userState.favorites.map((id) => allKnownById.get(id)).filter(Boolean),
    [userState.favorites, allKnownById],
  );
  const historyItems = useMemo(
    () => userState.history.map((id) => allKnownById.get(id)).filter(Boolean),
    [userState.history, allKnownById],
  );

  // Combine server recommendations with smart local genre-affinity fallback (works for guests too)
  const effectiveRecommendations = useMemo(() => {
    if (recommendations.length > 0) return recommendations;
    const interacted = dedupeById([...watchlistItems, ...favoriteItems, ...historyItems]);
    if (interacted.length === 0) return [];
    const seenIds = new Set(interacted.map((m) => m.id));
    const genreCounts = new Map();
    for (const item of interacted) {
      for (const g of item.genres || []) {
        genreCounts.set(g, (genreCounts.get(g) || 0) + 1);
      }
    }
    const candidates = dedupeById([...movies, ...Object.values(freeHomeRows).flat()])
      .filter((m) => !seenIds.has(m.id) && isVerifiedFreeMovie(m));

    return candidates
      .map((m) => {
        const score = (m.genres || []).reduce((acc, g) => acc + (genreCounts.get(g) || 0), 0);
        return { m, score: score * 10 + (canPlayMovie(m) ? 3 : 0) + Number(m.rating || 0) * 0.2 };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((entry) => entry.m);
  }, [recommendations, watchlistItems, favoriteItems, historyItems, movies, freeHomeRows]);

  // Filtered library grid when filtering by genre or sorting without a search query
  const filteredCatalog = useMemo(() => {
    let list = [...movies];
    if (selectedGenre !== 'All') {
      list = list.filter(
        (m) =>
          (Array.isArray(m.genres) && m.genres.some((g) => g.toLowerCase() === selectedGenre.toLowerCase())) ||
          m.category?.toLowerCase() === selectedGenre.toLowerCase(),
      );
    }
    const copy = [...list];
    if (sortBy === 'top_rated') copy.sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0));
    else if (sortBy === 'newest') copy.sort((a, b) => Number(b.releaseYear || 0) - Number(a.releaseYear || 0));
    else if (sortBy === 'oldest') copy.sort((a, b) => Number(a.releaseYear || 9999) - Number(b.releaseYear || 9999));
    else if (sortBy === 'title') copy.sort((a, b) => String(a.title || '').localeCompare(String(b.title || '')));
    else copy.sort((a, b) => Number(b.views || 0) - Number(a.views || 0));
    return copy;
  }, [movies, selectedGenre, sortBy]);

  const getFreeSectionItems = (section) => {
    const tmdbItems = (freeHomeRows[section.id] || []).filter((item) => isVerifiedFreeMovie(item));
    const playableLocal = movies.filter((m) => canPlayMovie(m));

    if (section.kind === 'public_domain') {
      return dedupeById(
        playableLocal.filter(
          (m) =>
            m.category === 'Public-Domain Movies' ||
            (Array.isArray(m.categories) && m.categories.includes('Public-Domain Movies')) ||
            (Array.isArray(m.categories) && m.categories.includes('Public Domain Classics')) ||
            String(m.licenseInfo || '').toLowerCase().includes('public domain'),
        ),
      ).slice(0, 18);
    }

    if (section.kind === 'tv') {
      const localTv = playableLocal.filter(
        (m) => m.mediaType === 'tv' || m.category === 'TV Shows' || m.categories?.includes('Free TV Shows'),
      );
      return dedupeById([...localTv, ...tmdbItems]).slice(0, 18);
    }

    let matchedLocal = playableLocal;
    if (section.genre) {
      const gLower = section.genre.toLowerCase();
      matchedLocal = playableLocal.filter(
        (m) =>
          (Array.isArray(m.genres) && m.genres.some((g) => g.toLowerCase().includes(gLower))) ||
          String(m.category || '').toLowerCase().includes(gLower) ||
          (Array.isArray(m.categories) && m.categories.some((c) => c.toLowerCase().includes(gLower))),
      );
    } else if (section.localMatch) {
      matchedLocal = playableLocal.filter(section.localMatch);
    }

    if (section.id === 'free_recent') {
      matchedLocal = [...matchedLocal].sort((a, b) => Number(b.releaseYear || 0) - Number(a.releaseYear || 0));
    }

    return dedupeById([...matchedLocal, ...tmdbItems]).slice(0, 18);
  };

  const handleWatch = useCallback((movie, mode = 'auto') => {
    const canStream = canPlayMovie(movie);
    const hasEmbed = Boolean(sanitizeEmbedUrl(movie?.embedUrl));
    const hasTrailer = Boolean(getSafeTrailerEmbedUrl(movie?.trailerKey));
    if (mode === 'trailer' && !hasTrailer) return;
    if (mode === 'embed' && !hasEmbed) return;
    if (mode === 'stream' && !canStream) return;
    if (mode === 'auto' && !canStream && !hasEmbed && !hasTrailer) {
      setSelectedMovie(movie);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    recordMovieView(movie.id);
    setPlayingMode(mode);
    setPlayingMovie(movie);
  }, []);

  const handleOpenDetails = useCallback((movie) => {
    setSelectedMovie(movie);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSelectSuggestion = (s) => {
    if (s.item) {
      handleOpenDetails(s.item);
    } else if (s.type === 'genre' && s.query) {
      setSelectedGenre(s.query);
      setActiveSearchQuery('');
      setSearchInput('');
      setActiveTab('browse');
    } else if (s.query) {
      setSearchInput(s.query);
      runUniversalSearch(s.query, { page: 1 });
    }
  };

  const similarToSelected = useMemo(() => {
    if (!selectedMovie) return [];
    return movies
      .filter(
        (m) =>
          m.id !== selectedMovie.id &&
          (m.category === selectedMovie.category ||
            (Array.isArray(m.genres) && m.genres.some((g) => (selectedMovie.genres || []).includes(g)))),
      )
      .slice(0, 8);
  }, [selectedMovie, movies]);

  const tabs = [
    { id: 'browse', label: 'Browse Free Cinema' },
    { id: 'watchlist', label: `Watchlist (${userState.watchlist.length})` },
    { id: 'favorites', label: `Favorites (${userState.favorites.length})` },
    { id: 'history', label: 'Recently Watched' },
    { id: 'archive', label: 'Internet Archive' },
    { id: 'wikimedia', label: 'Wikimedia Commons' },
    ...(isStaff ? [{ id: 'admin', label: 'Manage Sources', icon: Shield }] : []),
  ];

  // Dedicated Movie Details View
  if (selectedMovie) {
    return (
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
        <MovieDetailsPage
          movie={selectedMovie}
          fallbackSimilar={similarToSelected}
          isWatchlisted={userState.watchlist.includes(selectedMovie.id)}
          isFavorited={userState.favorites.includes(selectedMovie.id)}
          watchlist={userState.watchlist}
          favorites={userState.favorites}
          progressMap={userState.progress}
          onBack={() => setSelectedMovie(null)}
          onWatch={handleWatch}
          onOpenDetails={handleOpenDetails}
          onToggleWatchlist={toggleWatchlist}
          onToggleFavorite={toggleFavorite}
          region={region}
        />

        {playingMovie && (
          <MoviePlayer
            movie={playingMovie}
            mode={playingMode}
            initialProgress={userState.progress[playingMovie.id]?.currentTime || 0}
            isWatchlisted={userState.watchlist.includes(playingMovie.id)}
            isFavorited={userState.favorites.includes(playingMovie.id)}
            onClose={() => setPlayingMovie(null)}
            onProgressUpdate={recordProgress}
            onToggleWatchlist={toggleWatchlist}
            onToggleFavorite={toggleFavorite}
          />
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-8 pb-16">
      {/* Header & Sub-Navigation */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            PixelRush Cinema
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)]">
            100% free movies, TV shows &amp; public-domain cinema — streaming directly inside PixelRush from Internet Archive, Wikimedia Commons, and verified free collections.
          </p>
        </div>

        <nav aria-label="Cinema sections" className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'pr-glow-btn'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {Icon && <Icon className="h-3.5 w-3.5" />}
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Sync status notice for guests */}
      {!user && (activeTab === 'watchlist' || activeTab === 'favorites' || activeTab === 'history') && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <Info className="h-4 w-4 shrink-0" />
            <span>Your watchlist and history are saved locally in this browser. Sign in to sync across sessions under your PixelRush account.</span>
          </div>
          {onOpenAuth && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-lg bg-[var(--accent-secondary)] px-3 py-1.5 font-bold text-black hover:brightness-110 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      )}

      {/* BROWSE FREE CINEMA */}
      {activeTab === 'browse' && (
        <div className="space-y-8">
          <MovieSearch
            value={searchInput}
            onChange={setSearchInput}
            onSubmit={(q) => runUniversalSearch(q, { page: 1 })}
            onSelectSuggestion={handleSelectSuggestion}
            source={searchSource}
            onSourceChange={setSearchSource}
            genre={selectedGenre}
            onGenreChange={setSelectedGenre}
            genres={status.genres || []}
            sortBy={sortBy}
            onSortChange={setSortBy}
            activeFilter={browseMode}
            onFilterChange={(mode) => {
              setBrowseMode(mode);
              if (mode === 'all') setSelectedProvider('all');
            }}
            searchHistory={userState.searchHistory}
            onRemoveHistoryTerm={removeSearchTerm}
            onClearHistory={clearSearchHistory}
            tmdbConfigured={status.tmdbConfigured}
            isSearching={isSearching}
          />

          <ProviderFilterBar
            featuredProviders={providerCatalog.featured}
            otherProviders={providerCatalog.otherProviders}
            selectedProvider={selectedProvider}
            onSelectProvider={(prov) => {
              setSelectedProvider(prov);
              setActiveSearchQuery('');
              setSearchInput('');
            }}
            activeMode={browseMode}
            onSelectMode={(mode) => {
              setBrowseMode(mode);
              if (mode === 'all') setSelectedProvider('all');
            }}
            region={region}
            onRegionChange={setRegion}
            tmdbConfigured={status.tmdbConfigured}
          />

          {loading ? (
            <div className="space-y-6">
              <div className="h-80 w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="aspect-[2/3] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
                ))}
              </div>
            </div>
          ) : loadError ? (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-8 text-center space-y-2">
              <p className="font-display text-base font-bold text-rose-200">Unable to load cinema catalog</p>
              <p className="text-xs text-rose-300">{loadError}</p>
            </div>
          ) : activeSearchQuery ? (
            /* Universal Free Search Results */
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Free Results for &ldquo;{activeSearchQuery}&rdquo;
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setActiveSearchQuery('');
                    setSearchResults([]);
                    setSearchPeople([]);
                  }}
                  className="text-xs font-semibold text-[var(--accent-secondary)] hover:underline cursor-pointer"
                >
                  Clear search
                </button>
              </div>

              {searchPeople.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {searchPeople.slice(0, 6).map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs"
                    >
                      <div className="h-9 w-9 overflow-hidden rounded-full bg-black shrink-0">
                        <CinemaImage src={p.profileUrl} alt={p.name} title={p.name} className="h-full w-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-[var(--text-primary)] truncate">{p.name}</div>
                        <div className="text-[11px] text-[var(--text-muted)] truncate">{p.department}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {isSearching ? (
                <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--text-secondary)]">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-secondary)]" />
                  Searching verified free sources...
                </div>
              ) : searchResults.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center space-y-2">
                  <Search className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">No matching free titles found</h3>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Try another title, actor, director, or switch to the Internet Archive or Wikimedia Commons tabs.
                  </p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {searchResults.map((movie) => (
                      <MovieCard
                        key={movie.id}
                        movie={movie}
                        isWatchlisted={userState.watchlist.includes(movie.id)}
                        isFavorited={userState.favorites.includes(movie.id)}
                        progressPercent={userState.progress[movie.id]?.percent || 0}
                        onOpenDetails={handleOpenDetails}
                        onWatch={handleWatch}
                        onToggleWatchlist={toggleWatchlist}
                        onToggleFavorite={toggleFavorite}
                      />
                    ))}
                  </div>
                  {searchTotalPages > 1 && (
                    <div className="flex items-center justify-center gap-3 pt-4">
                      <button
                        type="button"
                        disabled={searchPage <= 1}
                        onClick={() => runUniversalSearch(activeSearchQuery, { page: searchPage - 1 })}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" /> Prev
                      </button>
                      <span className="text-xs text-[var(--text-muted)] tabular-nums">
                        Page {searchPage} of {searchTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={searchPage >= searchTotalPages}
                        onClick={() => runUniversalSearch(activeSearchQuery, { page: searchPage + 1 })}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                      >
                        Next <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : isProviderFilterActive ? (
            /* Paginated Free Streaming Source / Category Filtered Grid */
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {(() => {
                    const builtinNames = { archive: 'Internet Archive', wikimedia: 'Wikimedia Commons' };
                    const matched =
                      providerCatalog.featured?.find((p) => p.key === selectedProvider) ||
                      providerCatalog.allProviders?.find((p) => p.key === selectedProvider);
                    const pLabel = builtinNames[selectedProvider] || matched?.label || (selectedProvider !== 'all' ? selectedProvider.toUpperCase() : 'All Free Sources');
                    const modeLabels = {
                      playable: 'Free to Watch Inside PixelRush',
                      public_domain: 'Public Domain Classics',
                      ads: 'Free with Ads',
                      movie: 'Free Movies',
                      tv: 'Free TV Shows',
                      documentaries: 'Free Documentaries',
                      all: 'Free Titles',
                    };
                    const mLabel = modeLabels[browseMode] || 'Free Titles';
                    return `${pLabel} · ${mLabel} (${region})`;
                  })()}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedProvider('all');
                    setBrowseMode('all');
                  }}
                  className="text-xs font-semibold text-[var(--accent-secondary)] hover:underline cursor-pointer"
                >
                  Clear filters
                </button>
              </div>

              {providerLoading ? (
                <div className="flex items-center justify-center gap-2 py-16 text-sm text-[var(--text-secondary)]">
                  <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-secondary)]" />
                  Loading verified free availability in {region}...
                </div>
              ) : providerError ? (
                <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-8 text-center space-y-2">
                  <p className="font-display text-sm font-bold text-amber-200">{providerError}</p>
                </div>
              ) : providerResults.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-muted)]">
                  No verified free titles found for this filter in {region}.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                    {providerResults.map((movie) => (
                      <MovieCard
                        key={movie.id}
                        movie={movie}
                        isWatchlisted={userState.watchlist.includes(movie.id)}
                        isFavorited={userState.favorites.includes(movie.id)}
                        progressPercent={userState.progress[movie.id]?.percent || 0}
                        onOpenDetails={handleOpenDetails}
                        onWatch={handleWatch}
                        onToggleWatchlist={toggleWatchlist}
                        onToggleFavorite={toggleFavorite}
                      />
                    ))}
                  </div>
                  {providerTotalPages > 1 && (
                    <div className="flex items-center justify-center gap-3 pt-4">
                      <button
                        type="button"
                        disabled={providerPage <= 1}
                        onClick={() => loadProviderGrid({ page: providerPage - 1 })}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                      >
                        <ChevronLeft className="h-4 w-4" /> Prev
                      </button>
                      <span className="text-xs text-[var(--text-muted)] tabular-nums">
                        Page {providerPage} of {providerTotalPages}
                      </span>
                      <button
                        type="button"
                        disabled={providerPage >= providerTotalPages}
                        onClick={() => loadProviderGrid({ page: providerPage + 1 })}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                      >
                        Next <ChevronRight className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : selectedGenre !== 'All' ? (
            /* Filtered Genre Grid */
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">{selectedGenre}</h2>
                <button
                  type="button"
                  onClick={() => setSelectedGenre('All')}
                  className="text-xs font-semibold text-[var(--accent-secondary)] hover:underline cursor-pointer"
                >
                  Show all rows
                </button>
              </div>
              {filteredCatalog.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-muted)]">
                  No titles found in {selectedGenre}. Try searching Internet Archive for more free films.
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {filteredCatalog.map((movie) => (
                    <MovieCard
                      key={movie.id}
                      movie={movie}
                      isWatchlisted={userState.watchlist.includes(movie.id)}
                      isFavorited={userState.favorites.includes(movie.id)}
                      progressPercent={userState.progress[movie.id]?.percent || 0}
                      onOpenDetails={handleOpenDetails}
                      onWatch={handleWatch}
                      onToggleWatchlist={toggleWatchlist}
                      onToggleFavorite={toggleFavorite}
                    />
                  ))}
                </div>
              )}
            </div>
          ) : (
            /* Complete Free Cinema Homepage */
            <div className="space-y-10">
              {/* Featured Hero Banner */}
              {featuredMovie && (
                <section
                  aria-label="Featured free film"
                  className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-black min-h-[340px] sm:min-h-[420px] flex items-end"
                >
                  <CinemaImage
                    src={featuredMovie.banner || featuredMovie.thumbnail}
                    alt={featuredMovie.title}
                    title={featuredMovie.title}
                    loading="eager"
                    className="absolute inset-0 h-full w-full object-cover opacity-70"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/15" />
                  <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />

                  <div className="relative z-10 max-w-2xl space-y-3 p-6 sm:p-10 md:p-12">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[var(--text-secondary)]">
                      <span className="font-bold text-[var(--accent-secondary)]">Featured Free Pick</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{getMediaMetaLine(featuredMovie)}</span>
                      {Number(featuredMovie.rating) > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-amber-300 tabular-nums">
                            <Star className="h-3.5 w-3.5 fill-amber-300" />
                            {Number(featuredMovie.rating).toFixed(1)}
                          </span>
                        </>
                      )}
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {featuredMovie.licenseInfo}
                      </span>
                    </div>

                    <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white text-balance">
                      {featuredMovie.title}
                    </h2>

                    <p className="text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                      {featuredMovie.description}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() =>
                          canPlayMovie(featuredMovie) ? handleWatch(featuredMovie) : handleOpenDetails(featuredMovie)
                        }
                        className="pr-glow-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-extrabold tracking-wide cursor-pointer whitespace-nowrap"
                      >
                        <Play className="h-4 w-4 fill-current" />
                        WATCH FREE
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenDetails(featuredMovie)}
                        className="rounded-xl border border-white/25 bg-black/55 px-5 py-3 text-sm font-bold text-white backdrop-blur-sm hover:bg-black/80 cursor-pointer whitespace-nowrap"
                      >
                        More Details
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleWatchlist(featuredMovie)}
                        aria-label="Toggle watchlist"
                        className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border backdrop-blur-sm transition-colors cursor-pointer ${
                          userState.watchlist.includes(featuredMovie.id)
                            ? 'border-amber-400/70 bg-amber-500/25 text-amber-300'
                            : 'border-white/20 bg-black/55 text-white hover:border-amber-400/60'
                        }`}
                      >
                        <Bookmark className={`h-5 w-5 ${userState.watchlist.includes(featuredMovie.id) ? 'fill-current' : ''}`} />
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* Continue Watching */}
              {continueWatching.length > 0 && (
                <MovieRow
                  title="Continue Watching"
                  subtitle="Pick up right where you left off"
                  variant="wide"
                  movies={continueWatching}
                  watchlist={userState.watchlist}
                  favorites={userState.favorites}
                  progressMap={userState.progress}
                  onOpenDetails={handleOpenDetails}
                  onWatch={handleWatch}
                  onToggleWatchlist={toggleWatchlist}
                  onToggleFavorite={toggleFavorite}
                />
              )}

              {/* Watchlist */}
              {watchlistItems.length > 0 && (
                <MovieRow
                  title="Watchlist"
                  subtitle="Your saved free movies and classics"
                  movies={watchlistItems.slice(0, 18)}
                  watchlist={userState.watchlist}
                  favorites={userState.favorites}
                  progressMap={userState.progress}
                  onOpenDetails={handleOpenDetails}
                  onWatch={handleWatch}
                  onToggleWatchlist={toggleWatchlist}
                  onToggleFavorite={toggleFavorite}
                  onSeeAll={() => {
                    setActiveTab('watchlist');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {/* Recently Watched */}
              {historyItems.length > 0 && (
                <MovieRow
                  title="Recently Watched"
                  subtitle="Jump back into films you recently opened"
                  movies={historyItems.slice(0, 12)}
                  watchlist={userState.watchlist}
                  favorites={userState.favorites}
                  progressMap={userState.progress}
                  onOpenDetails={handleOpenDetails}
                  onWatch={handleWatch}
                  onToggleWatchlist={toggleWatchlist}
                  onToggleFavorite={toggleFavorite}
                  onSeeAll={() => {
                    setActiveTab('history');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              )}

              {/* Recommended For You */}
              {effectiveRecommendations.length > 0 && (
                <MovieRow
                  title="Recommended For You"
                  subtitle="Free picks matched to your watchlist, favorites, and viewing history"
                  movies={effectiveRecommendations}
                  watchlist={userState.watchlist}
                  favorites={userState.favorites}
                  progressMap={userState.progress}
                  onOpenDetails={handleOpenDetails}
                  onWatch={handleWatch}
                  onToggleWatchlist={toggleWatchlist}
                  onToggleFavorite={toggleFavorite}
                />
              )}

              {/* All 12 Free Cinema Homepage Rows */}
              {FREE_HOME_SECTIONS.map((section) => {
                const rowItems = getFreeSectionItems(section);
                if (rowItems.length === 0) return null;
                return (
                  <MovieRow
                    key={section.id}
                    title={section.title}
                    subtitle={section.subtitle}
                    movies={rowItems}
                    watchlist={userState.watchlist}
                    favorites={userState.favorites}
                    progressMap={userState.progress}
                    onOpenDetails={handleOpenDetails}
                    onWatch={handleWatch}
                    onToggleWatchlist={toggleWatchlist}
                    onToggleFavorite={toggleFavorite}
                    onSeeAll={() => {
                      if (section.kind === 'public_domain') {
                        setSelectedProvider('archive');
                        setBrowseMode('public_domain');
                      } else if (section.mode) {
                        setSelectedProvider('all');
                        setBrowseMode(section.mode);
                      } else if (section.genre) {
                        setSelectedGenre(section.genre);
                      } else {
                        setSelectedProvider('all');
                        setBrowseMode('playable');
                      }
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />
                );
              })}

              {/* TMDB & JustWatch attribution footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5 text-[11px] text-[var(--text-muted)]">
                <span>
                  Metadata &amp; artwork powered by TMDB and Internet Archive / Wikimedia Commons. Free streaming availability provided by JustWatch.
                </span>
                <span>
                  100% Free &amp; Legal Streaming — PixelRush never hosts or links to copyrighted pirate streams or paid paywalls.
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* WATCHLIST / FAVORITES / HISTORY */}
      {(activeTab === 'watchlist' || activeTab === 'favorites' || activeTab === 'history') && (() => {
        const list =
          activeTab === 'watchlist'
            ? watchlistItems
            : activeTab === 'favorites'
              ? favoriteItems
              : historyItems;
        const heading =
          activeTab === 'watchlist'
            ? 'Your Watchlist'
            : activeTab === 'favorites'
              ? 'Your Favorites'
              : 'Recently Watched';
        const emptyIcon =
          activeTab === 'watchlist' ? Bookmark : activeTab === 'favorites' ? Heart : Clock;
        const EmptyIcon = emptyIcon;

        return (
          <section className="space-y-5">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">{heading}</h2>
            {list.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center space-y-2">
                <EmptyIcon className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">Nothing here yet</h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  Browse Free Cinema to save movies and classics to your account.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('browse')}
                  className="pr-glow-btn mt-3 rounded-xl px-5 py-2.5 text-xs font-bold cursor-pointer"
                >
                  Browse Free Cinema
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {list.map((movie) => (
                  <MovieCard
                    key={movie.id}
                    movie={movie}
                    isWatchlisted={userState.watchlist.includes(movie.id)}
                    isFavorited={userState.favorites.includes(movie.id)}
                    progressPercent={userState.progress[movie.id]?.percent || 0}
                    onOpenDetails={handleOpenDetails}
                    onWatch={handleWatch}
                    onToggleWatchlist={toggleWatchlist}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })()}

      {/* INTERNET ARCHIVE SEARCH */}
      {activeTab === 'archive' && (
        <section className="space-y-6">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadArchive(archiveInput, 1);
            }}
            className="flex flex-col gap-2.5 sm:flex-row"
          >
            <input
              type="search"
              value={archiveInput}
              onChange={(e) => setArchiveInput(e.target.value)}
              placeholder="Search public-domain & CC films on Internet Archive..."
              className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-secondary)] focus:outline-none"
            />
            <button
              type="submit"
              disabled={archiveLoading}
              className="pr-glow-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {archiveLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              Search Archive
            </button>
          </form>

          {archiveError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-300">
              {archiveError}
            </div>
          )}

          {archiveLoading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-xs text-[var(--text-secondary)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-secondary)]" />
              Checking Internet Archive licenses, MIME types, and playable MP4/WebM files...
            </div>
          ) : archiveResults.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-muted)]">
              No verified public-domain or open-licensed films found for &ldquo;{archiveInput}&rdquo;.
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {archiveResults.map((movie) => (
                  <MovieCard
                    key={movie.id}
                    movie={movie}
                    isWatchlisted={userState.watchlist.includes(movie.id)}
                    isFavorited={userState.favorites.includes(movie.id)}
                    progressPercent={userState.progress[movie.id]?.percent || 0}
                    onOpenDetails={handleOpenDetails}
                    onWatch={handleWatch}
                    onToggleWatchlist={toggleWatchlist}
                    onToggleFavorite={toggleFavorite}
                  />
                ))}
              </div>
              {archiveTotalPages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    disabled={archivePage <= 1}
                    onClick={() => loadArchive(archiveInput, archivePage - 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="h-4 w-4" /> Prev
                  </button>
                  <span className="text-xs text-[var(--text-muted)] tabular-nums">
                    Page {archivePage} of {archiveTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={archivePage >= archiveTotalPages}
                    onClick={() => loadArchive(archiveInput, archivePage + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] disabled:opacity-40 cursor-pointer"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* WIKIMEDIA COMMONS */}
      {activeTab === 'wikimedia' && (
        <section className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadWikimedia(wikiInput);
              }}
              className="flex flex-1 gap-2.5"
            >
              <input
                type="search"
                value={wikiInput}
                onChange={(e) => setWikiInput(e.target.value)}
                placeholder="Search public-domain videos on Wikimedia Commons (leave blank for featured)..."
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={wikiLoading}
                className="pr-glow-btn inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Search className="h-4 w-4" />
                Search
              </button>
            </form>
            <button
              type="button"
              onClick={() => loadWikimedia(wikiInput)}
              disabled={wikiLoading}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-secondary)] cursor-pointer disabled:opacity-50"
            >
              <RefreshCcw className={`h-4 w-4 ${wikiLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {wikiError && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-300">
              {wikiError}
            </div>
          )}

          {wikiLoading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-xs text-[var(--text-secondary)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-secondary)]" />
              Loading freely licensed films from Wikimedia Commons...
            </div>
          ) : wikiResults.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-xs text-[var(--text-muted)]">
              <Film className="mx-auto mb-2 h-8 w-8 opacity-60" />
              No compatible WebM/MP4 public-domain films matched that query.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {wikiResults.map((movie) => (
                <MovieCard
                  key={movie.id}
                  movie={movie}
                  isWatchlisted={userState.watchlist.includes(movie.id)}
                  isFavorited={userState.favorites.includes(movie.id)}
                  progressPercent={userState.progress[movie.id]?.percent || 0}
                  onOpenDetails={handleOpenDetails}
                  onWatch={handleWatch}
                  onToggleWatchlist={toggleWatchlist}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* ADMIN MANAGEMENT PANEL (Staff only) */}
      {activeTab === 'admin' && isStaff && (
        <CinemaAdminPanel
          movies={movies}
          token={token}
          onMoviesChanged={setMovies}
        />
      )}

      {/* Built-in Unified PixelRush Video & Trailer Player */}
      {playingMovie && (
        <MoviePlayer
          movie={playingMovie}
          mode={playingMode}
          initialProgress={userState.progress[playingMovie.id]?.currentTime || 0}
          isWatchlisted={userState.watchlist.includes(playingMovie.id)}
          isFavorited={userState.favorites.includes(playingMovie.id)}
          onClose={() => setPlayingMovie(null)}
          onProgressUpdate={recordProgress}
          onToggleWatchlist={toggleWatchlist}
          onToggleFavorite={toggleFavorite}
        />
      )}
    </div>
  );
}
