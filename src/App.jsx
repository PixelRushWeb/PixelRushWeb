import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { CATEGORY_FILTER_OPTIONS, filterGames, normalizeLoadedCatalog, pushRecentId, toggleFavoriteId, } from './utils/gamesCatalog';
import { DEFAULT_THEME, applyThemeToRoot, isBanActive, isMaintenanceActive, isMuteActive, sanitizeTheme, } from './utils/pixelrushLogic';
import { Sidebar } from './components/Sidebar';
import { HomeView } from './components/HomeView';
import { ApplyStaffView } from './components/ApplyStaffView';
import { OwnerPanelView } from './components/OwnerPanelView';
import { GameCard } from './components/GameCard';
import { GameCover } from './components/GameCover';
import { GamePlayer } from './components/GamePlayer';
import { AuthView } from './components/AuthView';
import { ChatView } from './components/ChatView';
import { SoundboardView } from './components/SoundboardView';
import { MusicView } from './components/MusicView';
import { AiSupportView } from './components/AiSupportView';
import { MoviesView } from './components/MoviesView';
import { AdminPanelView } from './components/AdminPanelView';
import { SettingsView } from './components/SettingsView';
import { XpHubView } from './components/XpHubView';
import { CommunityView } from './components/CommunityView';
import { SnowfallOverlay } from './components/SnowfallOverlay';
import { BannedScreen, BroadcastBanner, MutedOverlay, UpdatingSoonScreen } from './components/ModerationOverlays';

const STORAGE_KEYS = {
  favorites: 'pixelrush_favorites_v1',
  recent: 'pixelrush_recent_v1',
  theme: 'pixelrush_theme_v2',
  snowfall: 'pixelrush_snowfall_v1',
  sidebar: 'pixelrush_sidebar_collapsed_v1',
};

function readStoredIds(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function readStoredTheme() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.theme);
    if (!raw) return DEFAULT_THEME;
    return sanitizeTheme(JSON.parse(raw));
  } catch {
    return DEFAULT_THEME;
  }
}

export default function App() {
  const globalWsRef = useRef(null);

  const [theme, setTheme] = useState(() => readStoredTheme());
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.sidebar) === '1';
    } catch {
      return false;
    }
  });
  const [snowfallEnabled, setSnowfallEnabled] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.snowfall);
      return raw === null ? true : raw === '1';
    } catch {
      return true;
    }
  });
  const [baseGames, setBaseGames] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(() => readStoredIds(STORAGE_KEYS.favorites));
  const [recentIds, setRecentIds] = useState(() => readStoredIds(STORAGE_KEYS.recent));
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);

  // Auth state held strictly in memory (never localStorage)
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [tags, setTags] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [authStatus, setAuthStatus] = useState(null);
  const [authInitialMode, setAuthInitialMode] = useState('login');

  // Live site-wide moderation & broadcast state
  const [broadcast, setBroadcast] = useState(null);
  const [dismissedBroadcastId, setDismissedBroadcastId] = useState(null);
  const [mutePopup, setMutePopup] = useState(null);
  const [banNotice, setBanNotice] = useState(null);
  const [maintenance, setMaintenance] = useState(null);

  const [activeSection, setActiveSection] = useState('home');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeGameId, setActiveGameId] = useState(null);

  useEffect(() => {
    applyThemeToRoot(theme);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(theme));
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.snowfall, snowfallEnabled ? '1' : '0');
    } catch {
      // ignore
    }
  }, [snowfallEnabled]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.sidebar, sidebarCollapsed ? '1' : '0');
    } catch {
      // ignore
    }
  }, [sidebarCollapsed]);

  useEffect(() => {
    if (!token) {
      setNotifications([]);
      return;
    }
    let cancelled = false;
    fetch('/api/notifications', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && Array.isArray(data?.notifications)) {
          setNotifications(data.notifications);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setLoadError(null);
      try {
        const [gamesRes, authRes, bcRes] = await Promise.all([
          fetch('/games.json'),
          fetch('/api/auth/status').catch(() => null),
          fetch('/api/broadcast').catch(() => null),
        ]);
        if (!gamesRes.ok) throw new Error(`Could not load games.json (HTTP ${gamesRes.status}).`);
        const json = await gamesRes.json();
        if (!cancelled) setBaseGames(normalizeLoadedCatalog(json));
        if (authRes && authRes.ok) {
          const status = await authRes.json();
          if (!cancelled) {
            setAuthStatus(status);
            if (status.maintenance) setMaintenance(status.maintenance);
          }
        }
        if (bcRes && bcRes.ok) {
          const bcData = await bcRes.json();
          if (!cancelled && bcData?.broadcast) setBroadcast(bcData.broadcast);
        }
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load games.json.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let disposed = false;
    let reconnectTimer = null;
    const connect = () => {
      if (disposed) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
      globalWsRef.current = ws;
      ws.addEventListener('open', () => {
        if (token) {
          ws.send(JSON.stringify({ type: 'auth', token }));
        }
      });
      ws.addEventListener('message', (event) => {
        try {
          const data = JSON.parse(String(event.data));
          if (data.type === 'site:broadcast') {
            setBroadcast(data.broadcast || null);
            if (data.broadcast?.id) setDismissedBroadcastId(null);
          } else if (data.type === 'site:maintenance') {
            setMaintenance(data.maintenance || null);
          } else if (data.type === 'auth:ok') {
            if (data.broadcast !== undefined) setBroadcast(data.broadcast || null);
            if (data.maintenance !== undefined) setMaintenance(data.maintenance || null);
          } else if (data.type === 'user:muted' && data.mute) {
            setMutePopup({ until: data.mute.until || null, reason: data.mute.reason || null });
            setUser((prev) =>
              prev
                ? {
                    ...prev,
                    muted: true,
                    mutedUntil: data.mute.until || null,
                    muteReason: data.mute.reason || null,
                  }
                : prev,
            );
          } else if (data.type === 'user:unmuted') {
            setMutePopup(null);
            setUser((prev) => (prev ? { ...prev, muted: false, mutedUntil: null, muteReason: null } : prev));
          } else if (data.type === 'user:banned' && data.ban) {
            setBanNotice(data.ban);
            setToken(null);
            setUser(null);
          } else if (data.type === 'user:update' && data.user) {
            const nextUser = data.user;
            setUser(nextUser);
            const bCheck = isBanActive(nextUser.banned, nextUser.bannedUntil);
            if (bCheck.active) {
              setBanNotice({
                permanent: bCheck.permanent,
                until: bCheck.permanent ? null : nextUser.bannedUntil,
                reason: nextUser.banReason,
              });
              setToken(null);
              setUser(null);
            }
          } else if (data.type === 'tags:update' && Array.isArray(data.tags)) {
            setTags(data.tags);
          } else if (data.type === 'notification:new' && data.notification) {
            setNotifications((prev) => [data.notification, ...prev].slice(0, 50));
          }
        } catch {
          // ignore
        }
      });
      ws.addEventListener('close', () => {
        if (!disposed) {
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      });
    };
    connect();
    return () => {
      disposed = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      globalWsRef.current?.close();
    };
  }, [token]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(favoriteIds));
    } catch {}
  }, [favoriteIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.recent, JSON.stringify(recentIds));
    } catch {}
  }, [recentIds]);

  const activeGame = useMemo(() => baseGames.find((g) => g.id === activeGameId) ?? null, [baseGames, activeGameId]);
  const featuredGame = useMemo(() => baseGames.find((g) => g.id === 'build-duel') ?? baseGames.find((g) => g.featured) ?? baseGames[0] ?? null, [baseGames]);
  const filteredGames = useMemo(
    () =>
      filterGames(baseGames, {
        section: activeSection === 'favorites' || activeSection === 'recent' ? activeSection : 'all',
        category: selectedCategory,
        query: searchQuery,
        favoriteIds,
        recentIds,
      }),
    [baseGames, activeSection, selectedCategory, searchQuery, favoriteIds, recentIds],
  );

  const handlePlayGame = (game) => {
    setActiveGameId(game.id);
    setRecentIds((prev) => pushRecentId(prev, game.id));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectSection = (section) => {
    setActiveSection(section);
    setActiveGameId(null);
    window.scrollTo({ top: 0 });
  };

  const handleToggleFavorite = (id) => {
    setFavoriteIds((prev) => toggleFavoriteId(prev, id));
  };

  const openAuth = useCallback((mode = 'login') => {
    setAuthInitialMode(mode);
    setActiveSection('account');
    setActiveGameId(null);
    window.scrollTo({ top: 0 });
  }, []);

  const handleAuthenticated = (nextToken, nextUser, nextTags) => {
    setBanNotice(null);
    setToken(nextToken);
    setUser(nextUser);
    setTags(nextTags);
    const muteCheck = isMuteActive(nextUser.muted, nextUser.mutedUntil);
    if (muteCheck.active) {
      setMutePopup({ until: nextUser.mutedUntil, reason: nextUser.muteReason });
    }
    setAuthStatus((prev) =>
      prev
        ? {
            ...prev,
            ownerSetupRequired: nextUser.role === 'owner' ? false : prev.ownerSetupRequired,
          }
        : prev,
    );
    if (activeSection === 'account') {
      setActiveSection(nextUser.role === 'owner' ? 'owner-panel' : 'home');
    }
  };

  const handleLogout = async () => {
    if (token) {
      fetch('/api/auth/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    if (globalWsRef.current?.readyState === WebSocket.OPEN) {
      globalWsRef.current.send(JSON.stringify({ type: 'logout' }));
    }
    setToken(null);
    setUser(null);
    setNotifications([]);
    setMutePopup(null);
    setBanNotice(null);
    if (activeSection === 'owner-panel' || activeSection === 'admin') setActiveSection('home');
  };

  if (isMaintenanceActive(maintenance).active && maintenance) {
    return <UpdatingSoonScreen maintenance={maintenance} onUnlocked={() => setMaintenance(null)} onExpired={() => setMaintenance(null)} />;
  }

  if (banNotice) {
    return <BannedScreen ban={banNotice} onExpired={() => setBanNotice(null)} onSignOut={handleLogout} />;
  }

  const isCatalogView = activeSection === 'all' || activeSection === 'favorites' || activeSection === 'recent';
  const showSpotlight =
    activeSection === 'all' && !activeGame && selectedCategory === 'All' && !searchQuery.trim() && featuredGame !== null;

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <SnowfallOverlay enabled={snowfallEnabled} />

      {broadcast && broadcast.id !== dismissedBroadcastId && (
        <BroadcastBanner broadcast={broadcast} onDismiss={() => setDismissedBroadcastId(broadcast.id)} />
      )}

      {mutePopup && <MutedOverlay until={mutePopup.until} reason={mutePopup.reason} onAcknowledge={() => setMutePopup(null)} />}

      {/* Left Sidebar */}
      <Sidebar
        activeSection={activeSection}
        onSelectSection={handleSelectSection}
        isCollapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        user={user}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 px-6 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <span className="font-display text-lg font-bold text-[var(--text-primary)] capitalize">
              {activeSection === 'all' ? 'Games Arcade' : activeSection.replace('-', ' ')}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => handleSelectSection('xp')}
                  className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300 cursor-pointer"
                  title="RushCoins balance"
                >
                  🪙 {user.rushCoins ?? 0} RC
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectSection('settings')}
                  className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
                >
                  <div className="h-6 w-6 rounded-full bg-[var(--accent-primary)] flex items-center justify-center text-white text-[10px] font-bold">
                    {user.username.slice(0, 2).toUpperCase()}
                  </div>
                  <span className="max-w-[100px] truncate">{user.username}</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                >
                  Log out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => openAuth('login')}
                className="pr-glow-btn rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                Sign In
              </button>
            )}
          </div>
        </header>

        {/* Festive Lights Bar */}
        <div className="pr-lights-bar" aria-hidden="true" />

        <main className="relative z-10 flex-1">
          {activeGame ? (
            <GamePlayer
              game={activeGame}
              otherGames={baseGames.filter((g) => g.id !== activeGame.id)}
              isFavorite={favoriteIds.includes(activeGame.id)}
              user={user}
              token={token}
              onUserUpdated={setUser}
              onBack={() => setActiveGameId(null)}
              onSelectGame={handlePlayGame}
              onToggleFavorite={handleToggleFavorite}
            />
          ) : activeSection === 'home' ? (
            <HomeView onSelectSection={handleSelectSection} user={user} onOpenAuth={() => openAuth('login')} />
          ) : activeSection === 'apply-staff' ? (
            <ApplyStaffView user={user} token={token} onOpenAuth={() => openAuth('login')} />
          ) : activeSection === 'owner-panel' ? (
            <OwnerPanelView user={user} token={token} onOpenAuth={() => openAuth('login')} />
          ) : activeSection === 'account' ? (
            <AuthView key={authInitialMode} authStatus={authStatus} initialMode={authInitialMode} onAuthenticated={handleAuthenticated} onBanned={(ban) => setBanNotice(ban)} />
          ) : activeSection === 'xp' ? (
            <XpHubView user={user} token={token} onUserUpdated={setUser} onOpenAuth={() => openAuth('login')} />
          ) : activeSection === 'community' ? (
            <CommunityView user={user} token={token} onOpenAuth={() => openAuth('login')} />
          ) : activeSection === 'chat' ? (
            <ChatView user={user} token={token} tags={tags} onTagsUpdated={setTags} onUserUpdated={setUser} onOpenAuth={() => openAuth('login')} />
          ) : activeSection === 'soundboard' ? (
            <SoundboardView user={user} token={token} onUserUpdated={setUser} onOpenAuth={() => openAuth('login')} />
          ) : activeSection === 'music' ? (
            <MusicView />
          ) : activeSection === 'ai' ? (
            <AiSupportView />
          ) : activeSection === 'movies' ? (
            <MoviesView />
          ) : activeSection === 'admin' ? (
            <AdminPanelView user={user} token={token} onTagsUpdated={setTags} onBroadcastUpdated={setBroadcast} onMaintenanceUpdated={setMaintenance} onOpenAuth={() => openAuth('login')} />
          ) : activeSection === 'settings' ? (
            <SettingsView theme={theme} onChangeTheme={setTheme} snowfallEnabled={snowfallEnabled} onToggleSnowfall={setSnowfallEnabled} user={user} tags={tags} token={token} onUserUpdated={setUser} onOpenAuth={() => openAuth('login')} />
          ) : (
            <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10">
              {/* Featured spotlight hero */}
              {showSpotlight && featuredGame && (
                <section aria-label="Featured game" className="mb-10 grid grid-cols-1 items-stretch overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] md:grid-cols-12">
                  <div className="flex flex-col justify-center gap-4 p-6 sm:p-10 md:col-span-5">
                    <p className="text-xs font-medium text-[var(--accent-secondary)]">
                      <span>Holiday Arcade Edition</span>
                      <span aria-hidden="true"> · </span>
                      <span>{featuredGame.category}</span>
                    </p>
                    <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-[1.08] tracking-tight text-[var(--text-primary)] text-balance">
                      Play games, earn RushCoins, celebrate together.
                    </h1>
                    <p className="text-base leading-relaxed text-[var(--text-secondary)]">
                      {baseGames.length} built-in arcade games with XP &amp; levels, RushCoins shop, tournaments, forums, live chat, Holiday Music, and Netflix/HBO movies.
                    </p>
                    <div className="pt-2 flex flex-wrap items-center gap-4">
                      <button type="button" onClick={() => handlePlayGame(featuredGame)} className="pr-glow-btn rounded-lg px-5 py-2.5 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer">
                        Play {featuredGame.title}
                      </button>
                      <button type="button" onClick={() => handleSelectSection('xp')} className="text-sm font-medium text-[var(--text-secondary)] underline decoration-[var(--accent-secondary)] underline-offset-4 hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer">
                        XP &amp; RushCoins Shop
                      </button>
                    </div>
                  </div>

                  <button type="button" onClick={() => handlePlayGame(featuredGame)} aria-label={`Play featured game ${featuredGame.title}`} className="group relative aspect-video md:aspect-auto md:col-span-7 overflow-hidden cursor-pointer">
                    <GameCover thumbnail={featuredGame.thumbnail} title={featuredGame.title} accent={featuredGame.accent} className="h-full w-full lg:h-full" />
                  </button>
                </section>
              )}

              {/* Games sub-navigation (All / Favorites / Recent) */}
              {isCatalogView && (
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
                  <div className="flex flex-wrap items-center gap-4 text-sm font-medium">
                    {[
                      { id: 'all', label: `All Games (${baseGames.length})` },
                      { id: 'favorites', label: `Favorites (${favoriteIds.length})` },
                      { id: 'recent', label: 'Recent' },
                    ].map((sub) => (
                      <button
                        key={sub.id}
                        type="button"
                        onClick={() => setActiveSection(sub.id)}
                        className={`cursor-pointer whitespace-nowrap pb-0.5 ${
                          activeSection === sub.id
                            ? 'text-[var(--accent-primary)] font-semibold border-b-2 border-[var(--accent-primary)]'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {sub.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Filter & search bar */}
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div role="tablist" aria-label="Filter games by category" className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
                  {CATEGORY_FILTER_OPTIONS.map((cat) => {
                    const isActive = selectedCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setSelectedCategory(cat)}
                        className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          isActive
                            ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true" />
                  <label htmlFor="game-search" className="sr-only">
                    Search games
                  </label>
                  <input
                    id="game-search"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search games..."
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Clear search"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                    <div key={i} className="h-64 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] animate-pulse" />
                  ))}
                </div>
              ) : loadError ? (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-6 text-center">
                  <p className="font-semibold text-rose-200">Could not load game catalog</p>
                  <p className="mt-1 text-sm text-rose-300">{loadError}</p>
                </div>
              ) : filteredGames.length === 0 ? (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                    {activeSection === 'favorites'
                      ? 'No favorite games yet'
                      : activeSection === 'recent'
                      ? 'No recently played games'
                      : 'No matching games found'}
                  </h3>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {activeSection === 'favorites'
                      ? 'Click the heart icon on any game card to save it here.'
                      : activeSection === 'recent'
                      ? 'Launch any game to build your history.'
                      : 'Try clearing your search or choosing another category.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                      setActiveSection('all');
                    }}
                    className="pr-glow-btn mt-4 rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer"
                  >
                    Browse all games
                  </button>
                </div>
              ) : (
                <div data-testid="games-grid" className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredGames.map((game) => (
                    <GameCard key={game.id} game={game} isFavorite={favoriteIds.includes(game.id)} onPlay={handlePlayGame} onToggleFavorite={handleToggleFavorite} />
                  ))}
                </div>
              )}
            </div>
          )}
        </main>

        <footer className="relative z-10 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-sm text-[var(--text-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p>PixelRush · Holiday Edition — Built-in games, Netflix/HBO movies, XP &amp; RushCoins, chat, and staff applications.</p>
            <div className="flex flex-wrap items-center gap-5">
              <button type="button" onClick={() => handleSelectSection('home')} className="hover:text-[var(--text-primary)] cursor-pointer">
                Home
              </button>
              <button type="button" onClick={() => handleSelectSection('movies')} className="hover:text-[var(--text-primary)] cursor-pointer">
                Movies
              </button>
              <button type="button" onClick={() => handleSelectSection('apply-staff')} className="hover:text-[var(--text-primary)] cursor-pointer">
                Apply Staff
              </button>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
