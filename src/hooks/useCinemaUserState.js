import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchUserCinemaState, saveUserCinemaState } from '../services/cinemaApi.js';
import { isStaticToken } from '../utils/staticAuth.js';

const EMPTY_STATE = {
  watchlist: [],
  favorites: [],
  history: [],
  progress: {},
  searchHistory: [],
  savedItems: {},
};

const GUEST_STORAGE_KEY = 'pixelrush_cinema_guest_state_v2';

function getLocalStorageKey(user, token) {
  if (user?.id && isStaticToken(token)) {
    return `pixelrush_cinema_user_state_v2_${user.id}`;
  }
  return GUEST_STORAGE_KEY;
}

function readLocalCinemaState(storageKey = GUEST_STORAGE_KEY) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { ...EMPTY_STATE };
    const parsed = JSON.parse(raw);
    return {
      watchlist: Array.isArray(parsed.watchlist) ? parsed.watchlist : [],
      favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {},
      searchHistory: Array.isArray(parsed.searchHistory) ? parsed.searchHistory : [],
      savedItems: parsed.savedItems && typeof parsed.savedItems === 'object' ? parsed.savedItems : {},
    };
  } catch {
    return { ...EMPTY_STATE };
  }
}

function writeLocalCinemaState(nextState, storageKey = GUEST_STORAGE_KEY) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(nextState));
  } catch {
    // ignore storage quota errors
  }
}

function snapshotItem(movie) {
  if (!movie?.id) return null;
  return {
    id: movie.id,
    title: movie.title,
    releaseYear: movie.releaseYear || '',
    runtime: movie.runtime || '',
    thumbnail: movie.thumbnail || '',
    banner: movie.banner || movie.thumbnail || '',
    category: movie.category || 'Movies',
    genres: Array.isArray(movie.genres) ? movie.genres.slice(0, 6) : [],
    rating: Number(movie.rating || 0),
    mediaType: movie.mediaType === 'tv' ? 'tv' : 'movie',
    sourceType: movie.sourceType || '',
    licenseInfo: movie.licenseInfo || '',
    videoUrl: movie.videoUrl || '',
    playable: Boolean(movie.playable && movie.videoUrl),
    description: (movie.description || '').slice(0, 500),
    tmdbId: movie.tmdbId,
    archiveIdentifier: movie.archiveIdentifier,
  };
}

export function useCinemaUserState({ user, token }) {
  const isLocalOnly = !user || !token || isStaticToken(token);
  const localKey = getLocalStorageKey(user, token);
  const [userState, setUserState] = useState(() => (isLocalOnly ? readLocalCinemaState(localKey) : { ...EMPTY_STATE }));
  const [syncing, setSyncing] = useState(false);
  const progressTimerRef = useRef(null);
  const latestStateRef = useRef(userState);

  useEffect(() => {
    latestStateRef.current = userState;
  }, [userState]);

  // Reload strictly separated account state whenever the signed-in user changes
  useEffect(() => {
    let cancelled = false;
    if (isLocalOnly) {
      setUserState(readLocalCinemaState(localKey));
      return;
    }
    setSyncing(true);
    fetchUserCinemaState(token)
      .then((data) => {
        if (!cancelled && data?.state) {
          setUserState({
            watchlist: Array.isArray(data.state.watchlist) ? data.state.watchlist : [],
            favorites: Array.isArray(data.state.favorites) ? data.state.favorites : [],
            history: Array.isArray(data.state.history) ? data.state.history : [],
            progress: data.state.progress || {},
            searchHistory: Array.isArray(data.state.searchHistory) ? data.state.searchHistory : [],
            savedItems: data.state.savedItems || {},
          });
        }
      })
      .catch(() => {
        if (!cancelled) setUserState({ ...EMPTY_STATE });
      })
      .finally(() => {
        if (!cancelled) setSyncing(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, token, isLocalOnly, localKey]);

  const persist = useCallback(
    (nextState, { debounce = false } = {}) => {
      latestStateRef.current = nextState;
      setUserState(nextState);
      if (isLocalOnly) {
        writeLocalCinemaState(nextState, localKey);
        return;
      }
      const send = () => {
        saveUserCinemaState(token, nextState).catch(() => {});
      };
      if (debounce) {
        if (progressTimerRef.current) clearTimeout(progressTimerRef.current);
        progressTimerRef.current = setTimeout(send, 2000);
      } else {
        send();
      }
    },
    [token, isLocalOnly, localKey],
  );

  useEffect(() => {
    return () => {
      if (progressTimerRef.current) clearTimeout(progressTimerRef.current);
    };
  }, []);

  const toggleWatchlist = useCallback(
    (movie) => {
      const id = typeof movie === 'string' ? movie : movie?.id;
      if (!id) return;
      const prev = latestStateRef.current;
      const exists = prev.watchlist.includes(id);
      const watchlist = exists ? prev.watchlist.filter((x) => x !== id) : [id, ...prev.watchlist];
      const savedItems = { ...(prev.savedItems || {}) };
      if (!exists && typeof movie === 'object') {
        const snap = snapshotItem(movie);
        if (snap) savedItems[id] = snap;
      }
      persist({ ...prev, watchlist, savedItems });
    },
    [persist],
  );

  const toggleFavorite = useCallback(
    (movie) => {
      const id = typeof movie === 'string' ? movie : movie?.id;
      if (!id) return;
      const prev = latestStateRef.current;
      const exists = prev.favorites.includes(id);
      const favorites = exists ? prev.favorites.filter((x) => x !== id) : [id, ...prev.favorites];
      const savedItems = { ...(prev.savedItems || {}) };
      if (!exists && typeof movie === 'object') {
        const snap = snapshotItem(movie);
        if (snap) savedItems[id] = snap;
      }
      persist({ ...prev, favorites, savedItems });
    },
    [persist],
  );

  const recordProgress = useCallback(
    (movie, currentTime, duration) => {
      const id = typeof movie === 'string' ? movie : movie?.id;
      if (!id) return;
      const prev = latestStateRef.current;
      const safeDuration = Number(duration) || 0;
      const safeTime = Math.max(0, Number(currentTime) || 0);
      const percent = safeDuration > 0 ? Math.min(100, (safeTime / safeDuration) * 100) : 0;
      const progress = {
        ...(prev.progress || {}),
        [id]: {
          currentTime: safeTime,
          duration: safeDuration,
          percent,
          updatedAt: Date.now(),
        },
      };
      const history = [id, ...prev.history.filter((x) => x !== id)].slice(0, 60);
      const savedItems = { ...(prev.savedItems || {}) };
      if (typeof movie === 'object') {
        const snap = snapshotItem(movie);
        if (snap) savedItems[id] = snap;
      }
      persist({ ...prev, progress, history, savedItems }, { debounce: true });
    },
    [persist],
  );

  const addSearchTerm = useCallback(
    (term) => {
      const clean = String(term || '').trim().slice(0, 80);
      if (clean.length < 2) return;
      const prev = latestStateRef.current;
      const searchHistory = [clean, ...prev.searchHistory.filter((x) => x.toLowerCase() !== clean.toLowerCase())].slice(0, 12);
      persist({ ...prev, searchHistory });
    },
    [persist],
  );

  const removeSearchTerm = useCallback(
    (term) => {
      const prev = latestStateRef.current;
      const searchHistory = prev.searchHistory.filter((x) => x !== term);
      persist({ ...prev, searchHistory });
    },
    [persist],
  );

  const clearSearchHistory = useCallback(() => {
    const prev = latestStateRef.current;
    persist({ ...prev, searchHistory: [] });
  }, [persist]);

  return {
    userState,
    syncing,
    toggleWatchlist,
    toggleFavorite,
    recordProgress,
    addSearchTerm,
    removeSearchTerm,
    clearSearchHistory,
  };
}
