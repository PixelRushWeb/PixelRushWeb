import React, { useState, useEffect, useMemo } from 'react';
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
  Tv,
  Globe,
  Filter,
  Check,
  RefreshCcw,
  AlertCircle,
  Shield,
  Lock,
  Plus,
} from 'lucide-react';
import { CinemaPlayer } from './CinemaPlayer.jsx';
import { CinemaAdminModal } from './CinemaAdminModal.jsx';

const DEFAULT_MOVIES = [
  {
    id: 'night-of-the-living-dead',
    title: 'Night of the Living Dead',
    category: 'Horror',
    genres: ['Horror', 'Classic', 'Thriller'],
    releaseYear: '1968',
    runtime: '1h 36m',
    director: 'George A. Romero',
    description: 'A group of people hide from bloodthirsty ghouls in a farmhouse in Pennsylvania. Widely regarded as a masterpiece and the origin of the modern zombie film.',
    thumbnail: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=1600&q=85',
    videoUrl: 'https://archive.org/download/night_of_the_living_dead/night_of_the_living_dead_512kb.mp4',
    sourceType: 'Internet Archive',
    licenseInfo: 'Public Domain (Verified)',
    featured: true,
  },
  {
    id: 'plan-9-from-outer-space',
    title: 'Plan 9 from Outer Space',
    category: 'Sci-Fi',
    genres: ['Sci-Fi', 'Classic', 'Adventure'],
    releaseYear: '1959',
    runtime: '1h 19m',
    director: 'Ed Wood',
    description: 'Aliens resurrect the dead on Earth to stop humanity from creating a doomsday weapon that could destroy the universe.',
    thumbnail: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=1600&q=85',
    videoUrl: 'https://archive.org/download/Plan9fromOuterSpace_1959/Plan_9_from_Outer_Space_512kb.mp4',
    sourceType: 'Internet Archive',
    licenseInfo: 'Public Domain (Verified)',
    featured: false,
  },
  {
    id: 'his-girl-friday',
    title: 'His Girl Friday',
    category: 'Comedy',
    genres: ['Comedy', 'Romance', 'Classic'],
    releaseYear: '1940',
    runtime: '1h 32m',
    director: 'Howard Hawks',
    description: 'A newspaper editor uses every trick in the book to prevent his ex-wife from marrying a dull insurance man.',
    thumbnail: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?w=1600&q=85',
    videoUrl: 'https://archive.org/download/HisGirlFriday_201503/HisGirlFriday.mp4',
    sourceType: 'Internet Archive',
    licenseInfo: 'Public Domain (Verified)',
    featured: true,
  },
  {
    id: 'charade',
    title: 'Charade',
    category: 'Trending Classics',
    genres: ['Action', 'Comedy', 'Mystery'],
    releaseYear: '1963',
    runtime: '1h 53m',
    director: 'Stanley Donen',
    description: 'Romance and suspense ensue in Paris as a woman is pursued by several men who want a fortune her murdered husband had stolen.',
    thumbnail: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=1600&q=85',
    videoUrl: 'https://archive.org/download/Charade1963/Charade1963_512kb.mp4',
    sourceType: 'Internet Archive',
    licenseInfo: 'Public Domain (Verified)',
    featured: false,
  },
  {
    id: 'le-voyage-dans-la-lune',
    title: 'A Trip to the Moon (Le Voyage dans la Lune)',
    category: 'Short Films',
    genres: ['Sci-Fi', 'Adventure', 'Animation'],
    releaseYear: '1902',
    runtime: '14m',
    director: 'Georges Méliès',
    description: 'A seminal silent sci-fi short film following a group of astronomers who travel to the moon in a cannon-propelled capsule.',
    thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=1600&q=85',
    videoUrl: 'https://archive.org/download/LeVoyageDansLaLune1902/A_Trip_to_the_Moon_512kb.mp4',
    sourceType: 'Internet Archive',
    licenseInfo: 'Public Domain (Verified)',
    featured: false,
  },
  {
    id: 'big-buck-bunny',
    title: 'Big Buck Bunny',
    category: 'Animation',
    genres: ['Animation', 'Comedy', 'Adventure'],
    releaseYear: '2008',
    runtime: '10m',
    director: 'Sacha Goedegebure',
    description: 'A large and lovable rabbit deals with three bullying rodents in a delightful animated short film.',
    thumbnail: 'https://images.unsplash.com/photo-1535223289827-42f1e9919769?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1535223289827-42f1e9919769?w=1600&q=85',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
    sourceType: 'PixelRush Library',
    licenseInfo: 'Creative Commons Attribution 3.0',
    featured: false,
  },
  {
    id: 'tears-of-steel',
    title: 'Tears of Steel',
    category: 'Sci-Fi',
    genres: ['Sci-Fi', 'Action'],
    releaseYear: '2012',
    runtime: '12m',
    director: 'Ian Hubert',
    description: 'In a dystopian future, a group of warriors and scientists gather at the Old Amsterdam canal to stage a desperate rescue.',
    thumbnail: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=800&q=80',
    banner: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?w=1600&q=85',
    videoUrl: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/TearsOfSteel.mp4',
    sourceType: 'PixelRush Library',
    licenseInfo: 'Creative Commons Attribution',
    featured: false,
  },
];

const CATEGORIES = [
  'All',
  'Trending Classics',
  'Public Domain Movies',
  'Action',
  'Comedy',
  'Horror',
  'Adventure',
  'Sci-Fi',
  'Animation',
  'Documentaries',
  'Short Films',
  'Recently Added',
];

export function MoviesView({ user }) {
  const [movies, setMovies] = useState(DEFAULT_MOVIES);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('catalog'); // catalog, archive, wikimedia, watchlist, favorites, history
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [playingMovie, setPlayingMovie] = useState(null);
  const [showAdminModal, setShowAdminModal] = useState(false);

  // User lists
  const [watchlist, setWatchlist] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [history, setHistory] = useState([]);
  const [progressMap, setProgressMap] = useState({});

  // External source searches
  const [archiveResults, setArchiveResults] = useState([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const [archiveQuery, setArchiveQuery] = useState('silent film OR classic feature');

  const [wikimediaResults, setWikimediaResults] = useState([]);
  const [wikimediaLoading, setWikimediaLoading] = useState(false);

  const isStaff = user?.role === 'owner' || user?.role === 'admin' || user?.role === 'mod';

  // Load from local storage / backend sync
  useEffect(() => {
    try {
      const savedWatchlist = localStorage.getItem('pixelrush_cinema_watchlist');
      if (savedWatchlist) setWatchlist(JSON.parse(savedWatchlist));

      const savedFavs = localStorage.getItem('pixelrush_cinema_favorites');
      if (savedFavs) setFavorites(JSON.parse(savedFavs));

      const savedHist = localStorage.getItem('pixelrush_cinema_history');
      if (savedHist) setHistory(JSON.parse(savedHist));

      const savedProg = localStorage.getItem('pixelrush_cinema_progress');
      if (savedProg) setProgressMap(JSON.parse(savedProg));

      const savedCustomMovies = localStorage.getItem('pixelrush_cinema_custom_movies');
      if (savedCustomMovies) {
        const parsed = JSON.parse(savedCustomMovies);
        setMovies([...DEFAULT_MOVIES, ...parsed]);
      }
    } catch {
      // ignore
    }
  }, []);

  const saveToStorage = (key, val) => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore
    }
  };

  const handleToggleWatchlist = (movieId) => {
    let next;
    if (watchlist.includes(movieId)) {
      next = watchlist.filter((id) => id !== movieId);
    } else {
      next = [...watchlist, movieId];
    }
    setWatchlist(next);
    saveToStorage('pixelrush_cinema_watchlist', next);
  };

  const handleToggleFavorite = (movieId) => {
    let next;
    if (favorites.includes(movieId)) {
      next = favorites.filter((id) => id !== movieId);
    } else {
      next = [...favorites, movieId];
    }
    setFavorites(next);
    saveToStorage('pixelrush_cinema_favorites', next);
  };

  const handleProgressUpdate = (movieId, currentTime, duration) => {
    const nextProg = { ...progressMap, [movieId]: currentTime };
    setProgressMap(nextProg);
    saveToStorage('pixelrush_cinema_progress', nextProg);

    // Add to history if not last
    if (!history.includes(movieId)) {
      const nextHist = [movieId, ...history.slice(0, 19)];
      setHistory(nextHist);
      saveToStorage('pixelrush_cinema_history', nextHist);
    }
  };

  // Search Internet Archive
  const searchInternetArchive = async (e) => {
    e?.preventDefault();
    setArchiveLoading(true);
    try {
      const url = `https://archive.org/advancedsearch.php?q=mediatype:(movies)+AND+(${encodeURIComponent(archiveQuery)})+AND+rights:(public_domain+OR+cc0+OR+creative+commons)&fl=identifier,title,description,year,creator,rights,downloads&rows=20&output=json`;
      const res = await fetch(url);
      const data = await res.json();
      const docs = data?.response?.docs || [];
      
      const formatted = docs.map((doc) => ({
        id: `archive-${doc.identifier}`,
        title: doc.title || doc.identifier,
        category: 'Public Domain Movies',
        genres: ['Classic', 'Archive'],
        releaseYear: String(doc.year || '2026'),
        runtime: '1h 30m',
        director: doc.creator || 'Internet Archive Contributor',
        description: doc.description || 'Verified public domain movie retrieved from Internet Archive moving image collection.',
        thumbnail: `https://archive.org/services/img/${doc.identifier}`,
        banner: `https://archive.org/services/img/${doc.identifier}`,
        videoUrl: `https://archive.org/download/${doc.identifier}/${doc.identifier}.mp4`,
        sourceType: 'Internet Archive',
        licenseInfo: doc.rights || 'Public Domain',
        isExternalArchive: true,
      }));
      setArchiveResults(formatted);
    } catch {
      setArchiveResults([]);
    } finally {
      setArchiveLoading(false);
    }
  };

  // Search Wikimedia Commons
  const searchWikimediaCommons = async () => {
    setWikimediaLoading(true);
    try {
      const url = 'https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=Category:Public_domain_films_with_video&gcmlimit=20&prop=imageinfo&iiprop=url|extmetadata|mime&format=json&origin=*';
      const res = await fetch(url);
      const data = await res.json();
      const pages = data?.query?.pages || {};
      
      const formatted = Object.values(pages)
        .map((p) => {
          const info = p.imageinfo?.[0];
          if (!info || !info.url) return null;
          return {
            id: `wiki-${p.pageid}`,
            title: p.title.replace(/^File:/, '').replace(/\.\w+$/, ''),
            category: 'Public Domain Movies',
            genres: ['Public Domain', 'Wikimedia'],
            releaseYear: '2026',
            runtime: '1h 00m',
            director: info.extmetadata?.Artist?.value || 'Wikimedia Commons',
            description: info.extmetadata?.ImageDescription?.value || 'Freely licensed film from Wikimedia Commons.',
            thumbnail: info.url,
            banner: info.url,
            videoUrl: info.url,
            sourceType: 'Wikimedia Commons',
            licenseInfo: info.extmetadata?.LicenseShortName?.value || 'Public Domain / CC0',
            isExternalWikimedia: true,
          };
        })
        .filter(Boolean);
      setWikimediaResults(formatted);
    } catch {
      setWikimediaResults([]);
    } finally {
      setWikimediaLoading(false);
    }
  };

  useEffect(() => {
    searchInternetArchive();
    searchWikimediaCommons();
  }, []);

  // Admin handlers
  const handleAddCustomMovie = (newMovie) => {
    const item = { id: `custom-${Date.now()}`, ...newMovie };
    const updated = [...movies, item];
    setMovies(updated);
    const customOnly = updated.filter((m) => m.id.startsWith('custom-'));
    saveToStorage('pixelrush_cinema_custom_movies', customOnly);
  };

  const handleUpdateMovie = (id, updatedFields) => {
    const updated = movies.map((m) => (m.id === id ? { ...m, ...updatedFields } : m));
    setMovies(updated);
    const customOnly = updated.filter((m) => m.id.startsWith('custom-'));
    saveToStorage('pixelrush_cinema_custom_movies', customOnly);
  };

  const handleDeleteMovie = (id) => {
    if (!confirm('Are you sure you want to delete this movie from the catalog?')) return;
    const updated = movies.filter((m) => m.id !== id);
    setMovies(updated);
    const customOnly = updated.filter((m) => m.id.startsWith('custom-'));
    saveToStorage('pixelrush_cinema_custom_movies', customOnly);
  };

  // Filtered movies
  const filteredMovies = useMemo(() => {
    let list = movies;

    if (activeTab === 'watchlist') {
      list = movies.filter((m) => watchlist.includes(m.id));
    } else if (activeTab === 'favorites') {
      list = movies.filter((m) => favorites.includes(m.id));
    } else if (activeTab === 'history') {
      list = history.map((id) => movies.find((m) => m.id === id)).filter(Boolean);
    }

    if (activeCategory !== 'All' && activeTab === 'catalog') {
      list = list.filter((m) => m.category === activeCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (m) =>
          m.title.toLowerCase().includes(q) ||
          m.description.toLowerCase().includes(q) ||
          m.director?.toLowerCase().includes(q) ||
          m.genres?.some((g) => g.toLowerCase().includes(q))
      );
    }

    return list;
  }, [movies, activeCategory, searchQuery, activeTab, watchlist, favorites, history]);

  const featuredMovie = movies.find((m) => m.featured) || movies[0];

  return (
    <div className="space-y-6 pb-16">
      {/* Top Banner Carousel / Hero */}
      {activeTab === 'catalog' && !searchQuery && activeCategory === 'All' && featuredMovie && (
        <div className="relative w-full aspect-[21/9] min-h-[320px] max-h-[480px] rounded-3xl overflow-hidden border border-[var(--border-subtle)] shadow-2xl group">
          <img src={featuredMovie.banner || featuredMovie.thumbnail} alt={featuredMovie.title} className="w-full h-full object-cover brightness-75 group-hover:scale-105 transition-transform duration-700" />
          <div className="absolute inset-0 bg-gradient-to-t from-[var(--bg-canvas)] via-black/50 to-transparent flex flex-col justify-end p-6 md:p-10 space-y-3">
            <div className="flex items-center space-x-2">
              <span className="px-2.5 py-1 bg-[var(--primary)] text-black font-display font-bold text-xs rounded-md uppercase tracking-wider">
                Featured Classic
              </span>
              <span className="px-2.5 py-1 bg-black/60 backdrop-blur-md text-[var(--text-secondary)] font-mono text-xs rounded-md border border-[var(--border-subtle)]">
                {featuredMovie.releaseYear} • {featuredMovie.runtime}
              </span>
              <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 font-mono text-xs rounded-md border border-emerald-500/30">
                {featuredMovie.licenseInfo}
              </span>
            </div>
            <h1 className="font-display font-extrabold text-2xl md:text-4xl text-white drop-shadow-lg max-w-2xl">
              {featuredMovie.title}
            </h1>
            <p className="text-xs md:text-sm text-[var(--text-secondary)] line-clamp-2 max-w-xl">
              {featuredMovie.description}
            </p>
            <div className="flex items-center space-x-4 pt-2">
              <button
                type="button"
                onClick={() => setPlayingMovie(featuredMovie)}
                className="px-6 py-3 rounded-xl bg-[var(--primary)] text-black font-display font-bold text-sm flex items-center space-x-2 hover:brightness-110 transition-all shadow-lg"
              >
                <Play className="h-5 w-5 fill-black" />
                <span>Watch Now (Free)</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedMovie(featuredMovie)}
                className="px-6 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-display font-bold text-sm hover:bg-[var(--bg-surface-hover)] transition-all"
              >
                Movie Details
              </button>
              {isStaff && (
                <button
                  type="button"
                  onClick={() => setShowAdminModal(true)}
                  className="px-4 py-3 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-amber-400 font-display font-bold text-sm flex items-center space-x-1.5 hover:bg-amber-500/20 transition-all"
                >
                  <Lock className="h-4 w-4" />
                  <span>Admin Management</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Header and Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <Film className="h-6 w-6 text-[var(--primary)]" />
            <h2 className="font-display font-bold text-xl text-[var(--text-primary)]">PixelRush Cinema</h2>
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Free legal movie streaming library powered by Internet Archive, Wikimedia Commons, and curated public domain classics.
          </p>
        </div>

        <div className="flex items-center flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`px-4 py-2 rounded-xl font-display text-xs font-bold transition-all ${
              activeTab === 'catalog' ? 'bg-[var(--primary)] text-black shadow-lg' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-subtle)]'
            }`}
          >
            Movie Catalog
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('archive')}
            className={`px-4 py-2 rounded-xl font-display text-xs font-bold transition-all ${
              activeTab === 'archive' ? 'bg-[var(--primary)] text-black shadow-lg' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-subtle)]'
            }`}
          >
            Internet Archive Search
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('wikimedia')}
            className={`px-4 py-2 rounded-xl font-display text-xs font-bold transition-all ${
              activeTab === 'wikimedia' ? 'bg-[var(--primary)] text-black shadow-lg' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-subtle)]'
            }`}
          >
            Wikimedia Commons
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('watchlist')}
            className={`px-4 py-2 rounded-xl font-display text-xs font-bold transition-all ${
              activeTab === 'watchlist' ? 'bg-[var(--primary)] text-black shadow-lg' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-subtle)]'
            }`}
          >
            Watchlist ({watchlist.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('favorites')}
            className={`px-4 py-2 rounded-xl font-display text-xs font-bold transition-all ${
              activeTab === 'favorites' ? 'bg-[var(--primary)] text-black shadow-lg' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-subtle)]'
            }`}
          >
            Favorites ({favorites.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('history')}
            className={`px-4 py-2 rounded-xl font-display text-xs font-bold transition-all ${
              activeTab === 'history' ? 'bg-[var(--primary)] text-black shadow-lg' : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white border border-[var(--border-subtle)]'
            }`}
          >
            Recently Watched
          </button>
          {isStaff && (
            <button
              type="button"
              onClick={() => setShowAdminModal(true)}
              className="px-4 py-2 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-400 font-display text-xs font-bold flex items-center space-x-1 hover:bg-amber-500/30 transition-all"
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Admin Panel</span>
            </button>
          )}
        </div>
      </div>

      {/* Search and Category Filter (Catalog Tab) */}
      {activeTab === 'catalog' && (
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search movies by title, director, genre, or description..."
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] pl-11 pr-4 py-3 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--primary)] outline-none shadow-sm"
            />
          </div>

          <div className="flex items-center space-x-2 overflow-x-auto pb-2 scrollbar-none">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-xl font-display text-xs font-bold whitespace-nowrap transition-all ${
                  activeCategory === cat
                    ? 'bg-[var(--primary)] text-black shadow-md'
                    : 'bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Internet Archive Search Tab */}
      {activeTab === 'archive' && (
        <div className="space-y-6">
          <form onSubmit={searchInternetArchive} className="flex gap-3">
            <input
              type="text"
              value={archiveQuery}
              onChange={(e) => setArchiveQuery(e.target.value)}
              placeholder="Search Internet Archive moving image collections..."
              className="flex-1 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
            />
            <button
              type="submit"
              className="px-6 py-3 rounded-2xl bg-[var(--primary)] text-black font-display font-bold text-xs hover:brightness-110 transition-all flex items-center space-x-2"
            >
              <Search className="h-4 w-4" />
              <span>Search Archive</span>
            </button>
          </form>

          {archiveLoading ? (
            <div className="text-center py-12 text-[var(--text-secondary)] font-mono text-xs">Querying Internet Archive API...</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {archiveResults.map((m) => (
                <div
                  key={m.id}
                  className="group relative rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden flex flex-col hover:border-[var(--primary)] transition-all shadow-lg"
                >
                  <div className="relative aspect-[2/3] overflow-hidden bg-black">
                    <img src={m.thumbnail} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2 p-2">
                      <button
                        type="button"
                        onClick={() => setPlayingMovie(m)}
                        className="p-3 rounded-full bg-[var(--primary)] text-black hover:scale-110 transition-transform shadow-lg"
                        title="Watch Now"
                      >
                        <Play className="h-5 w-5 fill-black" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedMovie(m)}
                        className="p-3 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-white hover:scale-110 transition-transform"
                        title="Details"
                      >
                        <ExternalLink className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  <div className="p-3 flex flex-col flex-1 justify-between">
                    <div>
                      <h4 className="font-display font-bold text-xs text-[var(--text-primary)] line-clamp-1">{m.title}</h4>
                      <p className="text-[11px] text-[var(--text-secondary)] font-mono mt-0.5">{m.releaseYear}</p>
                    </div>
                    <span className="mt-2 inline-block px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 font-mono text-[9px]">
                      {m.sourceType}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Wikimedia Commons Tab */}
      {activeTab === 'wikimedia' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[var(--text-primary)]">Wikimedia Commons Public Domain Films</h3>
            <button
              type="button"
              onClick={searchWikimediaCommons}
              className="px-4 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs font-display font-bold text-[var(--text-primary)] hover:border-[var(--primary)] transition-all flex items-center space-x-1.5"
            >
              <RefreshCcw className="h-3.5 w-3.5" />
              <span>Refresh Wikimedia</span>
            </button>
          </div>

          {wikimediaLoading ? (
            <div className="text-center py-12 text-[var(--text-secondary)] font-mono text-xs">Fetching Wikimedia Commons media index...</div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              {wikimediaResults.map((m) => (
                <div
                  key={m.id}
                  className="group relative rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden flex flex-col hover:border-[var(--primary)] transition-all shadow-lg"
                >
                  <div className="relative aspect-[2/3] overflow-hidden bg-black">
                    <img src={m.thumbnail} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-2 p-2">
                      <button
                        type="button"
                        onClick={() => setPlayingMovie(m)}
                        className="p-3 rounded-full bg-[var(--primary)] text-black hover:scale-110 transition-transform shadow-lg"
                        title="Watch Now"
                      >
                        <Play className="h-5 w-5 fill-black" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedMovie(m)}
                        className="p-3 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-white hover:scale-110 transition-transform"
                        title="Details"
                      >
                        <ExternalLink className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                  <div className="p-3 flex flex-col flex-1 justify-between">
                    <div>
                      <h4 className="font-display font-bold text-xs text-[var(--text-primary)] line-clamp-1">{m.title}</h4>
                      <p className="text-[11px] text-[var(--text-secondary)] font-mono mt-0.5">Wikimedia Public Domain</p>
                    </div>
                    <span className="mt-2 inline-block px-2 py-0.5 rounded bg-sky-500/20 text-sky-400 font-mono text-[9px]">
                      {m.sourceType}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Grid for Catalog / Watchlist / Favorites / History */}
      {activeTab !== 'archive' && activeTab !== 'wikimedia' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5">
          {filteredMovies.map((m) => {
            const isWatchlisted = watchlist.includes(m.id);
            const isFavorited = favorites.includes(m.id);
            const prog = progressMap[m.id];

            return (
              <div
                key={m.id}
                className="group relative rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] overflow-hidden flex flex-col hover:border-[var(--primary)] transition-all shadow-xl"
              >
                <div className="relative aspect-[2/3] overflow-hidden bg-black">
                  <img src={m.thumbnail} alt={m.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  
                  {/* Progress bar if watched partially */}
                  {prog && (
                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/60">
                      <div className="h-full bg-[var(--primary)]" style={{ width: '45%' }} />
                    </div>
                  )}

                  <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center space-y-3 p-4">
                    <button
                      type="button"
                      onClick={() => setPlayingMovie({ ...m, savedProgress: prog })}
                      className="px-5 py-2.5 rounded-xl bg-[var(--primary)] text-black font-display font-bold text-xs flex items-center space-x-1.5 hover:scale-105 transition-transform shadow-lg"
                    >
                      <Play className="h-4 w-4 fill-black" />
                      <span>Watch Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedMovie(m)}
                      className="px-5 py-2.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-display font-bold text-xs hover:bg-[var(--bg-surface-hover)] transition-all"
                    >
                      Details & Info
                    </button>
                  </div>

                  {/* Top quick actions */}
                  <div className="absolute top-2 right-2 flex items-center space-x-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleWatchlist(m.id);
                      }}
                      className={`p-1.5 rounded-lg border backdrop-blur-md transition-colors ${
                        isWatchlisted
                          ? 'bg-amber-500/20 border-amber-500/50 text-amber-400'
                          : 'bg-black/40 border-white/10 text-white hover:text-amber-400'
                      }`}
                      title="Watchlist"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavorite(m.id);
                      }}
                      className={`p-1.5 rounded-lg border backdrop-blur-md transition-colors ${
                        isFavorited
                          ? 'bg-rose-500/20 border-rose-500/50 text-rose-500'
                          : 'bg-black/40 border-white/10 text-white hover:text-rose-500'
                      }`}
                      title="Favorite"
                    >
                      <Heart className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-3.5 flex flex-col flex-1 justify-between space-y-2">
                  <div>
                    <h4 className="font-display font-bold text-xs text-[var(--text-primary)] line-clamp-1">{m.title}</h4>
                    <div className="flex items-center space-x-2 mt-1 text-[11px] text-[var(--text-secondary)] font-mono">
                      <span>{m.releaseYear}</span>
                      <span>•</span>
                      <span>{m.runtime}</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-[var(--border-subtle)]">
                    <span className="px-2 py-0.5 rounded bg-black/40 text-[var(--primary)] font-mono text-[9px]">
                      {m.sourceType}
                    </span>
                    <span className="text-[10px] text-emerald-400 font-mono truncate max-w-[100px]">{m.licenseInfo}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {filteredMovies.length === 0 && (
        <div className="text-center py-16 bg-[var(--bg-surface)] rounded-2xl border border-[var(--border-subtle)] space-y-3">
          <Film className="h-12 w-12 text-[var(--text-muted)] mx-auto" />
          <h3 className="font-display font-bold text-base text-[var(--text-primary)]">No movies found</h3>
          <p className="text-xs text-[var(--text-secondary)] max-w-sm mx-auto">
            Try adjusting your search query or switching categories, or add custom movies in the admin panel.
          </p>
        </div>
      )}

      {/* Movie Details Modal */}
      {selectedMovie && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="w-full max-w-3xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-2xl shadow-2xl overflow-hidden flex flex-col md:flex-row">
            <div className="relative md:w-1/3 aspect-[2/3] md:aspect-auto bg-black">
              <img src={selectedMovie.thumbnail} alt={selectedMovie.title} className="w-full h-full object-cover" />
            </div>
            <div className="p-6 md:w-2/3 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-1 bg-[var(--primary)] text-black font-display font-bold text-xs rounded-md">
                    {selectedMovie.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedMovie(null)}
                    className="p-1.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-rose-600 transition-colors"
                  >
                    ✕
                  </button>
                </div>

                <h3 className="font-display font-extrabold text-2xl text-[var(--text-primary)]">{selectedMovie.title}</h3>

                <div className="flex items-center space-x-3 text-xs text-[var(--text-secondary)] font-mono">
                  <span>Release: {selectedMovie.releaseYear}</span>
                  <span>•</span>
                  <span>Runtime: {selectedMovie.runtime}</span>
                  {selectedMovie.director && (
                    <>
                      <span>•</span>
                      <span>Director: {selectedMovie.director}</span>
                    </>
                  )}
                </div>

                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{selectedMovie.description}</p>

                <div className="flex flex-wrap gap-1.5 pt-2">
                  {selectedMovie.genres?.map((g) => (
                    <span key={g} className="px-2 py-0.5 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-mono text-[11px]">
                      {g}
                    </span>
                  ))}
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1 text-xs font-mono text-[var(--text-muted)]">
                  <div>Source: <span className="text-[var(--text-primary)]">{selectedMovie.sourceType}</span></div>
                  <div>License & Rights: <span className="text-emerald-400">{selectedMovie.licenseInfo}</span></div>
                </div>
              </div>

              <div className="flex items-center space-x-3 pt-4 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => {
                    const m = selectedMovie;
                    setSelectedMovie(null);
                    setPlayingMovie(m);
                  }}
                  className="flex-1 px-6 py-3 rounded-xl bg-[var(--primary)] text-black font-display font-bold text-xs flex items-center justify-center space-x-2 hover:brightness-110 transition-all shadow-lg"
                >
                  <Play className="h-4 w-4 fill-black" />
                  <span>Watch Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleWatchlist(selectedMovie.id)}
                  className={`p-3 rounded-xl border transition-colors ${
                    watchlist.includes(selectedMovie.id)
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-400'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'
                  }`}
                  title="Watchlist"
                >
                  <Bookmark className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleFavorite(selectedMovie.id)}
                  className={`p-3 rounded-xl border transition-colors ${
                    favorites.includes(selectedMovie.id)
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-500'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'
                  }`}
                  title="Favorite"
                >
                  <Heart className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      {playingMovie && (
        <CinemaPlayer
          movie={playingMovie}
          onClose={() => setPlayingMovie(null)}
          onProgressUpdate={handleProgressUpdate}
          onToggleWatchlist={() => handleToggleWatchlist(playingMovie.id)}
          onToggleFavorite={() => handleToggleFavorite(playingMovie.id)}
          isWatchlisted={watchlist.includes(playingMovie.id)}
          isFavorited={favorites.includes(playingMovie.id)}
        />
      )}

      {/* Admin Management Modal */}
      <CinemaAdminModal
        isOpen={showAdminModal}
        onClose={() => setShowAdminModal(false)}
        movies={movies}
        onAddMovie={handleAddCustomMovie}
        onUpdateMovie={handleUpdateMovie}
        onDeleteMovie={handleDeleteMovie}
      />
    </div>
  );
}
