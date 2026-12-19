import { useState, useEffect, useMemo } from 'react';
import {
  Bookmark,
  ChevronLeft,
  Clock,
  ExternalLink,
  Film,
  Flame,
  Heart,
  Play,
  Search,
  Sparkles,
  Star,
  Trash2,
  AlertCircle,
  RefreshCcw,
} from 'lucide-react';

const CATEGORIES = [
  'All',
  'Trending',
  'Netflix',
  'HBO',
  'Tubi',
  'Action',
  'Comedy',
  'Horror',
  'Animation',
  'Sci-Fi',
];

const MOVIES_DATABASE = [
  {
    id: 'stranger-things',
    title: 'Stranger Things: Upside Down',
    category: 'Sci-Fi',
    subCategory: 'Netflix',
    rating: 4.9,
    releaseDate: '2025',
    duration: '2h 15m',
    genres: ['Sci-Fi', 'Horror', 'Adventure'],
    description: 'When a young boy vanishes, a small town uncovers a mystery involving secret experiments, terrifying supernatural forces and one strange little girl.',
    director: 'The Duffer Brothers',
    cast: ['Millie Bobby Brown', 'David Harbour', 'Winona Ryder'],
    thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1600&q=85',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    featured: true,
  },
  {
    id: 'dune-part-two',
    title: 'Dune: Part Two (HBO Max)',
    category: 'Sci-Fi',
    subCategory: 'HBO',
    rating: 4.9,
    releaseDate: '2024',
    duration: '2h 46m',
    genres: ['Sci-Fi', 'Adventure', 'Action'],
    description: 'Paul Atreides unites with Chani and the Fremen while seeking revenge against the conspirators who destroyed his family.',
    director: 'Denis Villeneuve',
    cast: ['Timothée Chalamet', 'Zendaya', 'Rebecca Ferguson'],
    thumbnail: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1600&q=85',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    featured: false,
  },
  {
    id: 'extraction',
    title: 'Extraction: Global Op (Netflix)',
    category: 'Action',
    subCategory: 'Netflix',
    rating: 4.8,
    releaseDate: '2025',
    duration: '2h 02m',
    genres: ['Action', 'Thriller'],
    description: 'A fearless black-market mercenary embarks on a deadly rescue mission when he is hired to rescue the kidnapped son of an international crime lord.',
    director: 'Sam Hargrave',
    cast: ['Chris Hemsworth', 'Golshifteh Farahani'],
    thumbnail: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1600&q=85',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/SubaruOutbackSeeTheWorld.mp4',
    featured: false,
  },
  {
    id: 'the-batman',
    title: 'The Batman: Gotham Nights (HBO)',
    category: 'Action',
    subCategory: 'HBO',
    rating: 4.8,
    releaseDate: '2024',
    duration: '2h 56m',
    genres: ['Action', 'Crime', 'Mystery'],
    description: 'When a sadistic serial killer begins murdering key political figures in Gotham, Batman is forced to investigate the city hidden corruption.',
    director: 'Matt Reeves',
    cast: ['Robert Pattinson', 'Zoë Kravitz', 'Paul Dano'],
    thumbnail: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=1600&q=85',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    featured: false,
  },
  {
    id: 'train-to-busan',
    title: 'Train to Busan (Tubi Free)',
    category: 'Horror',
    subCategory: 'Tubi',
    rating: 4.8,
    releaseDate: '2023',
    duration: '1h 58m',
    genres: ['Horror', 'Action', 'Thriller'],
    description: 'While a zombie virus breaks out in South Korea, passengers struggle to survive on the train from Seoul to Busan.',
    director: 'Sang-ho Yeon',
    cast: ['Gong Yoo', 'Ma Dong-seok', 'Jung Yu-mi'],
    thumbnail: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1600&q=85',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    featured: false,
  },
  {
    id: 'glass-onion',
    title: 'Glass Onion: A Knives Out Mystery (Netflix)',
    category: 'Comedy',
    subCategory: 'Netflix',
    rating: 4.7,
    releaseDate: '2024',
    duration: '2h 19m',
    genres: ['Comedy', 'Mystery', 'Crime'],
    description: 'Famed southern detective Benoit Blanc travels to Greece for his latest case involving a tech billionaire and his eclectic friends.',
    director: 'Rian Johnson',
    cast: ['Daniel Craig', 'Edward Norton', 'Janelle Monáe'],
    thumbnail: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=1600&q=85',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    featured: false,
  },
  {
    id: 'house-of-dragon',
    title: 'House of the Dragon: Dance of Dragons (HBO)',
    category: 'Adventure',
    subCategory: 'HBO',
    rating: 4.9,
    releaseDate: '2025',
    duration: '1h 05m (Series)',
    genres: ['Adventure', 'Drama', 'Fantasy'],
    description: 'An internal succession war within House Targaryen at the height of its power in Westeros 200 years before Game of Thrones.',
    director: 'Ryan Condal',
    cast: ['Emma D Arcy', 'Matt Smith', 'Olivia Cooke'],
    thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1600&q=85',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    featured: false,
  },
  {
    id: 'sharknado-tubi',
    title: 'Sharknado: Reborn (Tubi Cult)',
    category: 'Comedy',
    subCategory: 'Tubi',
    rating: 4.3,
    releaseDate: '2022',
    duration: '1h 26m',
    genres: ['Comedy', 'Sci-Fi', 'Action'],
    description: 'A freak hurricane hits Los Angeles, causing a massive water spout that sweeps man-eating sharks out of the ocean and onto city streets.',
    director: 'Anthony C. Ferrante',
    cast: ['Ian Ziering', 'Tara Reid'],
    thumbnail: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=1600&q=85',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    featured: false,
  },
];

const STORAGE_KEYS = {
  watchlist: 'pixelrush_movies_watchlist_v1',
  favorites: 'pixelrush_movies_favorites_v1',
  recent: 'pixelrush_movies_recent_v1',
  continueWatching: 'pixelrush_movies_continue_v1',
};

function readStorage(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

export function MoviesView() {
  const [subTab, setSubTab] = useState('browse');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [isPlayerOpen, setIsPlayerOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const [watchlist, setWatchlist] = useState(() => readStorage(STORAGE_KEYS.watchlist, []));
  const [favorites, setFavorites] = useState(() => readStorage(STORAGE_KEYS.favorites, []));
  const [recentlyViewed, setRecentlyViewed] = useState(() => readStorage(STORAGE_KEYS.recent, []));
  const [continueWatching, setContinueWatching] = useState(() => readStorage(STORAGE_KEYS.continueWatching, []));

  useEffect(() => {
    writeStorage(STORAGE_KEYS.watchlist, watchlist);
  }, [watchlist]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.favorites, favorites);
  }, [favorites]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.recent, recentlyViewed);
  }, [recentlyViewed]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.continueWatching, continueWatching);
  }, [continueWatching]);

  const triggerLoading = () => {
    setLoading(true);
    setLoadError(null);
    setTimeout(() => setLoading(false), 300);
  };

  const handleSelectCategory = (cat) => {
    setSelectedCategory(cat);
    triggerLoading();
  };

  const toggleWatchlist = (movie) => {
    setWatchlist((prev) => {
      const exists = prev.some((m) => m.id === movie.id);
      if (exists) return prev.filter((m) => m.id !== movie.id);
      return [movie, ...prev];
    });
  };

  const toggleFavorite = (movie) => {
    setFavorites((prev) => {
      const exists = prev.some((m) => m.id === movie.id);
      if (exists) return prev.filter((m) => m.id !== movie.id);
      return [movie, ...prev];
    });
  };

  const handleOpenMovie = (movie) => {
    setSelectedMovie(movie);
    setRecentlyViewed((prev) => [movie, ...prev.filter((m) => m.id !== movie.id)].slice(0, 20));
  };

  const handleStartPlaying = (movie) => {
    handleOpenMovie(movie);
    setIsPlayerOpen(true);
    setContinueWatching((prev) => [
      { ...movie, progress: Math.floor(Math.random() * 50) + 15, updatedAt: new Date().toISOString() },
      ...prev.filter((m) => m.id !== movie.id),
    ].slice(0, 10));
  };

  const filteredMovies = useMemo(() => {
    let list = MOVIES_DATABASE;
    if (selectedCategory === 'Trending') {
      list = list.filter((m) => m.rating >= 4.8);
    } else if (selectedCategory === 'Netflix') {
      list = list.filter((m) => m.subCategory === 'Netflix');
    } else if (selectedCategory === 'HBO') {
      list = list.filter((m) => m.subCategory === 'HBO');
    } else if (selectedCategory === 'Tubi') {
      list = list.filter((m) => m.subCategory === 'Tubi');
    } else if (selectedCategory !== 'All') {
      list = list.filter((m) => m.category === selectedCategory || m.genres.includes(selectedCategory));
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.category.toLowerCase().includes(q) ||
          m.subCategory.toLowerCase().includes(q) ||
          m.genres.some((g) => g.toLowerCase().includes(q))
      );
    }
    return list;
  }, [selectedCategory, searchQuery]);

  const featuredMovie = MOVIES_DATABASE.find((m) => m.featured) || MOVIES_DATABASE[0];

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-8 animate-fadeIn">
      {/* Top Header & Navigation Sub-Tabs */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-primary)]/30 bg-[var(--accent-primary)]/10 px-3 py-1 text-xs font-bold text-[var(--accent-secondary)] mb-2">
            <Film className="h-3.5 w-3.5" /> Netflix, HBO, Tubi &amp; AJSMovies Hub
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Cinematic Streaming Library
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Browse premium movies and series, maintain your watchlist, and stream in HD.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5 shrink-0">
          {[
            { id: 'browse', label: 'Browse', icon: Film },
            { id: 'watchlist', label: `Watchlist (${watchlist.length})`, icon: Bookmark },
            { id: 'favorites', label: `Favorites (${favorites.length})`, icon: Heart },
            { id: 'recent', label: `History (${recentlyViewed.length})`, icon: Clock },
            { id: 'watching', label: `Continue (${continueWatching.length})`, icon: Play },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSubTab(item.id);
                  triggerLoading();
                }}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition-all ${
                  isActive ? 'pr-glow-btn shadow-md' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* External AJSMovies & Streaming Portal Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-r from-[var(--bg-surface)] via-[var(--bg-elevated)] to-[var(--bg-surface)] p-5 sm:p-6 shadow-lg">
        <div className="absolute top-0 right-0 -mt-4 -mr-4 h-32 w-32 rounded-full bg-[var(--accent-primary)]/15 blur-2xl pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-bold text-[var(--accent-secondary)]">
              <Sparkles className="h-4 w-4" /> Official beta.ajsmovies.net Portal
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              Explore External Movie Provider
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Streaming provider <code className="font-mono text-amber-300">beta.ajsmovies.net</code> enforces strict browser security policies preventing direct iframe embedding. Open it securely in a dedicated window or watch our integrated Netflix, HBO, &amp; Tubi HD catalog below.
            </p>
          </div>
          <a
            href="https://beta.ajsmovies.net"
            target="_blank"
            rel="noopener noreferrer"
            className="pr-glow-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold shadow-lg transition-transform hover:scale-105 shrink-0 cursor-pointer"
          >
            Open AJSMovies <ExternalLink className="h-4 w-4" />
          </a>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 space-y-4">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--accent-primary)] border-t-transparent" />
          <p className="text-sm font-semibold text-[var(--text-secondary)] animate-pulse">Loading cinematic library...</p>
        </div>
      ) : loadError ? (
        <div className="rounded-2xl border border-rose-500/40 bg-rose-500/10 p-6 text-center space-y-3">
          <AlertCircle className="mx-auto h-8 w-8 text-rose-400" />
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">Failed to load movies</h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto">{loadError}</p>
          <button
            type="button"
            onClick={triggerLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500 cursor-pointer"
          >
            <RefreshCcw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      ) : subTab === 'browse' ? (
        <div className="space-y-8 animate-fadeIn">
          {selectedCategory === 'All' && !searchQuery && featuredMovie && (
            <div className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
              <div className="absolute inset-0 z-0">
                <img
                  src={featuredMovie.banner}
                  alt={featuredMovie.title}
                  className="h-full w-full object-cover opacity-35 filter brightness-95"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-[var(--bg-canvas)] via-[var(--bg-canvas)]/80 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-canvas)] via-transparent to-transparent" />
              </div>

              <div className="relative z-10 p-6 sm:p-10 md:p-12 max-w-2xl space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[var(--accent-primary)] px-3 py-0.5 text-xs font-bold text-white shadow">
                    Netflix / HBO Featured
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-xs font-bold text-amber-300">
                    <Star className="h-3 w-3 fill-amber-300" /> {featuredMovie.rating}
                  </span>
                  <span className="text-xs text-[var(--text-muted)] font-medium">{featuredMovie.duration} • {featuredMovie.releaseDate}</span>
                </div>

                <h2 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold text-[var(--text-primary)] tracking-tight">
                  {featuredMovie.title}
                </h2>

                <p className="text-sm sm:text-base text-[var(--text-secondary)] line-clamp-3">
                  {featuredMovie.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => handleStartPlaying(featuredMovie)}
                    className="pr-glow-btn inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold shadow-xl cursor-pointer transition-transform hover:scale-105"
                  >
                    <Play className="h-4 w-4 fill-current" /> Watch Movie Now
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenMovie(featuredMovie)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/90 px-5 py-3.5 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    More Info
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Search & Categories */}
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative w-full md:w-80">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search Netflix, HBO, Tubi movies..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-10 pr-4 py-2.5 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none shadow-sm"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto w-full md:w-auto pb-2 md:pb-0 scrollbar-none">
              {CATEGORIES.map((cat) => {
                const isActive = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleSelectCategory(cat)}
                    className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                      isActive
                        ? 'bg-[var(--accent-primary)] text-white shadow'
                        : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grid */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                {selectedCategory === 'All' ? 'All Movies & Series' : `${selectedCategory} Collection`}
                <span className="ml-2 text-xs text-[var(--text-muted)] font-normal">({filteredMovies.length} available)</span>
              </h3>
            </div>

            {filteredMovies.length === 0 ? (
              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center space-y-3">
                <Film className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
                <h4 className="font-display text-base font-bold text-[var(--text-primary)]">No movies found</h4>
                <p className="text-xs text-[var(--text-secondary)]">Try searching for another title or clearing filters.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {filteredMovies.map((movie) => {
                  const isWatchlisted = watchlist.some((m) => m.id === movie.id);
                  const isFavorited = favorites.some((m) => m.id === movie.id);
                  return (
                    <div
                      key={movie.id}
                      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-md hover:border-[var(--accent-primary)] transition-all hover:-translate-y-1"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden bg-[var(--bg-canvas)]">
                        <img
                          src={movie.thumbnail}
                          alt={movie.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-surface)] via-transparent to-transparent opacity-80" />

                        <div className="absolute top-3 left-3 flex items-center gap-1.5">
                          <span className="rounded-md bg-black/60 backdrop-blur px-2 py-0.5 text-[10px] font-bold text-amber-300 flex items-center gap-1">
                            <Star className="h-3 w-3 fill-amber-300" /> {movie.rating}
                          </span>
                          <span className="rounded-md bg-[var(--accent-primary)]/80 backdrop-blur px-2 py-0.5 text-[10px] font-bold text-white">
                            {movie.subCategory}
                          </span>
                        </div>

                        <div className="absolute top-3 right-3">
                          <button
                            type="button"
                            onClick={() => toggleFavorite(movie)}
                            aria-label="Favorite"
                            className={`rounded-full p-2 backdrop-blur transition-colors cursor-pointer ${
                              isFavorited ? 'bg-rose-600 text-white' : 'bg-black/50 text-white hover:bg-black/80'
                            }`}
                          >
                            <Heart className={`h-3.5 w-3.5 ${isFavorited ? 'fill-current' : ''}`} />
                          </button>
                        </div>

                        <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/40 backdrop-blur-[2px]">
                          <button
                            type="button"
                            onClick={() => handleStartPlaying(movie)}
                            className="pr-glow-btn flex h-12 w-12 items-center justify-center rounded-full shadow-lg transform hover:scale-110 cursor-pointer"
                          >
                            <Play className="h-5 w-5 fill-current ml-0.5" />
                          </button>
                        </div>
                      </div>

                      <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between text-[11px] text-[var(--accent-secondary)] font-semibold">
                            <span>{movie.category}</span>
                            <span>{movie.duration}</span>
                          </div>
                          <h4 className="font-display text-base font-bold text-[var(--text-primary)] mt-0.5 line-clamp-1">
                            {movie.title}
                          </h4>
                          <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                            {movie.description}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-[var(--border-subtle)]">
                          <button
                            type="button"
                            onClick={() => handleOpenMovie(movie)}
                            className="text-xs font-semibold text-[var(--accent-secondary)] hover:underline cursor-pointer"
                          >
                            Details &amp; Info
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleWatchlist(movie)}
                            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                              isWatchlisted
                                ? 'bg-[var(--accent-primary)] text-white'
                                : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            <Bookmark className="h-3.5 w-3.5" />
                            {isWatchlisted ? 'Saved' : 'Watchlist'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : subTab === 'watchlist' ? (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">My Watchlist</h2>
            <span className="text-xs text-[var(--text-muted)]">{watchlist.length} movies saved</span>
          </div>

          {watchlist.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center space-y-3">
              <Bookmark className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
              <h4 className="font-display text-base font-bold text-[var(--text-primary)]">Your watchlist is empty</h4>
              <p className="text-xs text-[var(--text-secondary)]">Click the Watchlist button on any movie card to save it for later.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {watchlist.map((movie) => (
                <div key={movie.id} className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-md">
                  <div className="space-y-2">
                    <div className="aspect-[16/10] overflow-hidden rounded-xl bg-[var(--bg-canvas)]">
                      <img src={movie.thumbnail} alt={movie.title} className="h-full w-full object-cover" />
                    </div>
                    <h4 className="font-display text-base font-bold text-[var(--text-primary)]">{movie.title}</h4>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{movie.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => handleStartPlaying(movie)}
                      className="pr-glow-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" /> Watch
                    </button>
                    <button
                      type="button"
                      onClick={() => setWatchlist(watchlist.filter((m) => m.id !== movie.id))}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400 hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : subTab === 'favorites' ? (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Favorite Movies</h2>
            <span className="text-xs text-[var(--text-muted)]">{favorites.length} favorites</span>
          </div>

          {favorites.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center space-y-3">
              <Heart className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
              <h4 className="font-display text-base font-bold text-[var(--text-primary)]">No favorite movies yet</h4>
              <p className="text-xs text-[var(--text-secondary)]">Tap the heart icon on any movie to add it to your favorites.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {favorites.map((movie) => (
                <div key={movie.id} className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-md">
                  <div className="space-y-2">
                    <div className="aspect-[16/10] overflow-hidden rounded-xl bg-[var(--bg-canvas)]">
                      <img src={movie.thumbnail} alt={movie.title} className="h-full w-full object-cover" />
                    </div>
                    <h4 className="font-display text-base font-bold text-[var(--text-primary)]">{movie.title}</h4>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{movie.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => handleStartPlaying(movie)}
                      className="pr-glow-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" /> Watch
                    </button>
                    <button
                      type="button"
                      onClick={() => setFavorites(favorites.filter((m) => m.id !== movie.id))}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-rose-400 hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : subTab === 'recent' ? (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Recently Viewed</h2>
            {recentlyViewed.length > 0 && (
              <button
                type="button"
                onClick={() => setRecentlyViewed([])}
                className="text-xs font-semibold text-rose-400 hover:underline cursor-pointer"
              >
                Clear History
              </button>
            )}
          </div>

          {recentlyViewed.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center space-y-3">
              <Clock className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
              <h4 className="font-display text-base font-bold text-[var(--text-primary)]">No viewing history</h4>
              <p className="text-xs text-[var(--text-secondary)]">Movies you explore or watch will appear here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {recentlyViewed.map((movie) => (
                <div key={movie.id} className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 shadow-md">
                  <div className="space-y-2">
                    <div className="aspect-[16/10] overflow-hidden rounded-xl bg-[var(--bg-canvas)]">
                      <img src={movie.thumbnail} alt={movie.title} className="h-full w-full object-cover" />
                    </div>
                    <h4 className="font-display text-base font-bold text-[var(--text-primary)]">{movie.title}</h4>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{movie.description}</p>
                  </div>
                  <div className="flex items-center justify-between pt-4 mt-4 border-t border-[var(--border-subtle)]">
                    <button
                      type="button"
                      onClick={() => handleStartPlaying(movie)}
                      className="pr-glow-btn inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" /> Replay
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecentlyViewed(recentlyViewed.filter((m) => m.id !== movie.id))}
                      className="text-xs font-semibold text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : subTab === 'watching' ? (
        <div className="space-y-6 animate-fadeIn">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Continue Watching</h2>
            <span className="text-xs text-[var(--text-muted)]">{continueWatching.length} active streams</span>
          </div>

          {continueWatching.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center space-y-3">
              <Play className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
              <h4 className="font-display text-base font-bold text-[var(--text-primary)]">No active streams</h4>
              <p className="text-xs text-[var(--text-secondary)]">Start watching any movie to pick up right where you left off.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
              {continueWatching.map((movie) => (
                <div key={movie.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 space-y-3 shadow-md">
                  <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-[var(--bg-canvas)]">
                    <img src={movie.thumbnail} alt={movie.title} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={() => handleStartPlaying(movie)}
                        className="pr-glow-btn flex h-10 w-10 items-center justify-center rounded-full shadow-lg cursor-pointer"
                      >
                        <Play className="h-4 w-4 fill-current ml-0.5" />
                      </button>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 h-1.5 bg-black/60">
                      <div className="h-full bg-[var(--accent-primary)]" style={{ width: `${movie.progress || 35}%` }} />
                    </div>
                  </div>
                  <div>
                    <h4 className="font-display text-base font-bold text-[var(--text-primary)]">{movie.title}</h4>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">Progress: {movie.progress || 35}% completed</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* Movie Details Modal */}
      {selectedMovie && !isPlayerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-3xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
            <div className="relative h-64 sm:h-80 w-full overflow-hidden shrink-0">
              <img src={selectedMovie.banner || selectedMovie.thumbnail} alt={selectedMovie.title} className="h-full w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-surface)] via-transparent to-black/40" />
              <button
                type="button"
                onClick={() => setSelectedMovie(null)}
                className="absolute top-4 right-4 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 cursor-pointer"
              >
                ✕
              </button>
              <div className="absolute bottom-6 left-6 right-6">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-300 mb-1">
                  <Star className="h-3.5 w-3.5 fill-amber-300" /> {selectedMovie.rating} • {selectedMovie.releaseDate} • {selectedMovie.duration}
                </div>
                <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">{selectedMovie.title}</h3>
              </div>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto">
              <div className="flex flex-wrap gap-2">
                {selectedMovie.genres.map((g) => (
                  <span key={g} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]">
                    {g}
                  </span>
                ))}
              </div>

              <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{selectedMovie.description}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
                <div>
                  <span className="font-bold text-[var(--text-primary)]">Director:</span> {selectedMovie.director || 'Studio Production'}
                </div>
                <div>
                  <span className="font-bold text-[var(--text-primary)]">Cast:</span> {selectedMovie.cast?.join(', ') || 'Ensemble Cast'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMovie(null);
                    handleStartPlaying(selectedMovie);
                  }}
                  className="pr-glow-btn inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm font-bold shadow-lg cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" /> Play HD Stream
                </button>
                <button
                  type="button"
                  onClick={() => toggleWatchlist(selectedMovie)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                >
                  <Bookmark className="h-4 w-4" /> {watchlist.some((m) => m.id === selectedMovie.id) ? 'In Watchlist' : 'Add to Watchlist'}
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavorite(selectedMovie)}
                  className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                >
                  <Heart className={`h-4 w-4 ${favorites.some((m) => m.id === selectedMovie.id) ? 'fill-rose-500 text-rose-500' : ''}`} /> Favorite
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Video Streaming Player Modal */}
      {isPlayerOpen && selectedMovie && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-black/95 backdrop-blur-md animate-fadeIn">
          <div className="relative w-full max-w-5xl rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden shadow-2xl flex flex-col max-h-[95vh]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-6 py-4 bg-[var(--bg-surface)]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsPlayerOpen(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" /> Back to Browse
                </button>
                <span className="text-[var(--border-subtle)]">|</span>
                <h3 className="font-display text-base font-bold text-[var(--text-primary)] truncate max-w-md">
                  {selectedMovie.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPlayerOpen(false)}
                className="rounded-full bg-[var(--bg-canvas)] px-3 py-1 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--accent-primary)] cursor-pointer"
              >
                Close Player ✕
              </button>
            </div>

            <div className="relative aspect-video w-full bg-black flex items-center justify-center">
              <video
                src={selectedMovie.videoUrl}
                controls
                autoPlay
                className="h-full w-full object-contain"
                poster={selectedMovie.banner || selectedMovie.thumbnail}
              >
                Your browser does not support video playback.
              </video>
            </div>

            <div className="p-6 bg-[var(--bg-surface)] flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h4 className="font-display text-base font-bold text-[var(--text-primary)]">{selectedMovie.title}</h4>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">{selectedMovie.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href="https://beta.ajsmovies.net"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2 text-xs font-bold text-[var(--accent-secondary)] hover:border-[var(--accent-primary)] cursor-pointer"
                >
                  Open beta.ajsmovies.net <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
