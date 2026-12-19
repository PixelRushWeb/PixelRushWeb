import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchUserMusicState, saveUserMusicState } from '../services/pixelRushMusicService.js';

const LOCAL_KEY = 'pixelrush_music_user_state_v3';

function defaultState() {
  return {
    playlists: [],
    likedTrackIds: [],
    favoriteRadioIds: [],
    recentlyPlayed: [],
    preferences: {
      volume: 0.75,
      shuffle: false,
      repeat: 'off',
      preferredGenre: 'All',
    },
  };
}

function readLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (!raw) return defaultState();
    const p = JSON.parse(raw);
    return {
      playlists: Array.isArray(p.playlists) ? p.playlists : [],
      likedTrackIds: Array.isArray(p.likedTrackIds) ? p.likedTrackIds : [],
      favoriteRadioIds: Array.isArray(p.favoriteRadioIds) ? p.favoriteRadioIds : [],
      recentlyPlayed: Array.isArray(p.recentlyPlayed) ? p.recentlyPlayed : [],
      preferences: { ...defaultState().preferences, ...(p.preferences || {}) },
    };
  } catch {
    return defaultState();
  }
}

export function useMusicLibrary(token) {
  const [state, setState] = useState(() => readLocal());
  const stateRef = useRef(state);
  const saveTimerRef = useRef(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetchUserMusicState(token)
      .then((remote) => {
        if (cancelled || !remote) return;
        const merged = {
          playlists: Array.isArray(remote.playlists) ? remote.playlists : [],
          likedTrackIds: Array.isArray(remote.likedTrackIds) ? remote.likedTrackIds : [],
          favoriteRadioIds: Array.isArray(remote.favoriteRadioIds) ? remote.favoriteRadioIds : [],
          recentlyPlayed: Array.isArray(remote.recentlyPlayed) ? remote.recentlyPlayed : [],
          preferences: { ...defaultState().preferences, ...(remote.preferences || {}) },
        };
        stateRef.current = merged;
        setState(merged);
        try { localStorage.setItem(LOCAL_KEY, JSON.stringify(merged)); } catch {}
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [token]);

  const commit = useCallback(
    (updater) => {
      const next = typeof updater === 'function' ? updater(stateRef.current) : updater;
      stateRef.current = next;
      setState(next);
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
      } catch {}
      if (token) {
        if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = window.setTimeout(() => {
          saveUserMusicState(token, next).catch(() => {});
        }, 350);
      }
    },
    [token],
  );

  useEffect(() => () => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
  }, []);

  const toggleLikeTrack = useCallback(
    (trackId) => {
      if (!trackId) return;
      commit((prev) => {
        const exists = prev.likedTrackIds.includes(trackId);
        return {
          ...prev,
          likedTrackIds: exists
            ? prev.likedTrackIds.filter((id) => id !== trackId)
            : [trackId, ...prev.likedTrackIds],
        };
      });
    },
    [commit],
  );

  const toggleFavoriteRadio = useCallback(
    (stationId) => {
      if (!stationId) return;
      commit((prev) => {
        const exists = prev.favoriteRadioIds.includes(stationId);
        return {
          ...prev,
          favoriteRadioIds: exists
            ? prev.favoriteRadioIds.filter((id) => id !== stationId)
            : [stationId, ...prev.favoriteRadioIds],
        };
      });
    },
    [commit],
  );

  const recordPlayed = useCallback(
    (item) => {
      if (!item?.id) return;
      const entry = {
        id: item.id,
        title: item.title || item.name || 'Track',
        artist: item.artist || item.owner || (item.isLive ? 'LIVE Radio' : ''),
        artworkUrl: item.artworkUrl || '',
        source: item.source || 'pixelrush',
        playedAt: new Date().toISOString(),
      };
      commit((prev) => ({
        ...prev,
        recentlyPlayed: [entry, ...prev.recentlyPlayed.filter((r) => r.id !== item.id)].slice(0, 24),
      }));
    },
    [commit],
  );

  const createPlaylist = useCallback(
    (name, description = '') => {
      const clean = String(name || '').trim().slice(0, 60);
      if (!clean) return null;
      const pl = {
        id: `upl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: clean,
        description: String(description || '').trim().slice(0, 180),
        trackIds: [],
        createdAt: new Date().toISOString(),
      };
      commit((prev) => ({ ...prev, playlists: [pl, ...prev.playlists] }));
      return pl;
    },
    [commit],
  );

  const renamePlaylist = useCallback(
    (playlistId, nextName) => {
      const clean = String(nextName || '').trim().slice(0, 60);
      if (!clean) return;
      commit((prev) => ({
        ...prev,
        playlists: prev.playlists.map((p) => (p.id === playlistId ? { ...p, name: clean } : p)),
      }));
    },
    [commit],
  );

  const deletePlaylist = useCallback(
    (playlistId) => {
      commit((prev) => ({
        ...prev,
        playlists: prev.playlists.filter((p) => p.id !== playlistId),
      }));
    },
    [commit],
  );

  const addTrackToPlaylist = useCallback(
    (playlistId, trackId) => {
      if (!playlistId || !trackId) return;
      commit((prev) => ({
        ...prev,
        playlists: prev.playlists.map((p) =>
          p.id === playlistId && !p.trackIds.includes(trackId)
            ? { ...p, trackIds: [...p.trackIds, trackId] }
            : p,
        ),
      }));
    },
    [commit],
  );

  const removeTrackFromPlaylist = useCallback(
    (playlistId, trackId) => {
      commit((prev) => ({
        ...prev,
        playlists: prev.playlists.map((p) =>
          p.id === playlistId
            ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId) }
            : p,
        ),
      }));
    },
    [commit],
  );

  const updatePreferences = useCallback(
    (patch) => {
      commit((prev) => ({
        ...prev,
        preferences: { ...prev.preferences, ...(patch || {}) },
      }));
    },
    [commit],
  );

  return {
    playlists: state.playlists,
    likedTrackIds: state.likedTrackIds,
    favoriteRadioIds: state.favoriteRadioIds,
    recentlyPlayed: state.recentlyPlayed,
    preferences: state.preferences,
    toggleLikeTrack,
    toggleFavoriteRadio,
    recordPlayed,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    updatePreferences,
  };
}
