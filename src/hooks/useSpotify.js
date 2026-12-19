import { useCallback, useEffect, useRef, useState } from 'react';
import {
  fetchMySpotifyPlaylists,
  fetchSpotifyAuthUrl,
  fetchSpotifyFeatured,
  fetchSpotifySdkToken,
  fetchSpotifyStatus,
  logoutSpotify,
} from '../services/spotifyService.js';

export function useSpotify() {
  const [status, setStatus] = useState({
    loading: true,
    configured: false,
    hasClientSecret: false,
    connected: false,
    staticHost: false,
    redirectUri: '',
    user: null,
    premiumEligible: false,
    jamendoConfigured: false,
  });
  const [connecting, setConnecting] = useState(false);
  const [authError, setAuthError] = useState('');
  const [userPlaylists, setUserPlaylists] = useState([]);
  const [featuredAlbums, setFeaturedAlbums] = useState([]);
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkDeviceId, setSdkDeviceId] = useState(null);
  const [sdkError, setSdkError] = useState('');

  const popupRef = useRef(null);
  const pollTimerRef = useRef(null);
  const sdkPlayerRef = useRef(null);

  const refreshStatus = useCallback(async () => {
    try {
      const next = await fetchSpotifyStatus();
      setStatus({ loading: false, ...next });
      if (next.connected) {
        fetchMySpotifyPlaylists()
          .then((d) => setUserPlaylists(Array.isArray(d.playlists) ? d.playlists : []))
          .catch(() => setUserPlaylists([]));
      } else {
        setUserPlaylists([]);
      }
      if (next.configured) {
        fetchSpotifyFeatured()
          .then((d) => setFeaturedAlbums(Array.isArray(d.albums) ? d.albums : []))
          .catch(() => setFeaturedAlbums([]));
      }
    } catch {
      setStatus((prev) => ({ ...prev, loading: false }));
    }
  }, []);

  useEffect(() => {
    refreshStatus();
  }, [refreshStatus]);

  useEffect(() => {
    const onMessage = (event) => {
      if (event.origin !== window.location.origin) return;
      if (popupRef.current && event.source !== popupRef.current) return;
      const data = event.data;
      if (!data || data.provider !== 'spotify') return;
      if (pollTimerRef.current) {
        window.clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
      popupRef.current = null;
      setConnecting(false);
      if (data.type === 'OAUTH_AUTH_SUCCESS') {
        setAuthError('');
        refreshStatus();
      } else if (data.type === 'OAUTH_AUTH_ERROR') {
        setAuthError(data.error || 'Spotify connection was cancelled.');
      }
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
    };
  }, [refreshStatus]);

  const connect = useCallback(async () => {
    setAuthError('');
    setConnecting(true);
    try {
      const url = await fetchSpotifyAuthUrl();
      const popup = window.open(url, 'spotify_oauth_popup', 'width=560,height=720');
      if (!popup) {
        setConnecting(false);
        setAuthError('Popup was blocked by your browser. Please allow popups for this site and click Connect again.');
        return;
      }
      popupRef.current = popup;
      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
      pollTimerRef.current = window.setInterval(() => {
        if (!popup || popup.closed) {
          window.clearInterval(pollTimerRef.current);
          pollTimerRef.current = null;
          popupRef.current = null;
          setConnecting(false);
          refreshStatus();
        }
      }, 600);
    } catch (err) {
      setConnecting(false);
      setAuthError(err instanceof Error ? err.message : 'Could not open Spotify login.');
    }
  }, [refreshStatus]);

  const disconnect = useCallback(async () => {
    await logoutSpotify();
    if (sdkPlayerRef.current) {
      try { sdkPlayerRef.current.disconnect(); } catch {}
      sdkPlayerRef.current = null;
    }
    setSdkReady(false);
    setSdkDeviceId(null);
    setUserPlaylists([]);
    refreshStatus();
  }, [refreshStatus]);

  // Load official Spotify Web Playback SDK ONLY for connected Spotify Premium accounts
  useEffect(() => {
    if (!status.connected || !status.premiumEligible) return undefined;
    let disposed = false;

    const initPlayer = () => {
      if (disposed || !window.Spotify?.Player) return;
      const player = new window.Spotify.Player({
        name: 'PixelRush Music Web Player',
        getOAuthToken: (cb) => {
          fetchSpotifySdkToken()
            .then((tok) => cb(tok))
            .catch((e) => setSdkError(e.message));
        },
        volume: 0.7,
      });
      player.addListener('ready', ({ device_id }) => {
        if (!disposed) {
          setSdkDeviceId(device_id);
          setSdkReady(true);
          setSdkError('');
        }
      });
      player.addListener('not_ready', () => {
        if (!disposed) setSdkReady(false);
      });
      player.addListener('authentication_error', ({ message }) => {
        if (!disposed) setSdkError(message || 'Spotify SDK authentication error.');
      });
      player.addListener('account_error', ({ message }) => {
        if (!disposed) setSdkError(message || 'Spotify Premium is required for SDK playback.');
      });
      player.connect();
      sdkPlayerRef.current = player;
    };

    if (window.Spotify?.Player) {
      initPlayer();
    } else if (!document.getElementById('spotify-web-playback-sdk')) {
      window.onSpotifyWebPlaybackSDKReady = initPlayer;
      const script = document.createElement('script');
      script.id = 'spotify-web-playback-sdk';
      script.src = 'https://sdk.scdn.co/spotify-player.js';
      script.async = true;
      document.body.appendChild(script);
    }

    return () => {
      disposed = true;
      if (sdkPlayerRef.current) {
        try { sdkPlayerRef.current.disconnect(); } catch {}
        sdkPlayerRef.current = null;
      }
    };
  }, [status.connected, status.premiumEligible]);

  const playSpotifyUriViaSdk = useCallback(
    async (uri) => {
      if (!sdkReady || !sdkDeviceId || !uri) return false;
      try {
        const token = await fetchSpotifySdkToken();
        const isContext = uri.includes(':album:') || uri.includes(':playlist:') || uri.includes(':artist:');
        const body = isContext ? { context_uri: uri } : { uris: [uri] };
        const res = await fetch(`https://api.spotify.com/v1/me/player/play?device_id=${encodeURIComponent(sdkDeviceId)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(body),
        });
        return res.ok || res.status === 204;
      } catch {
        return false;
      }
    },
    [sdkReady, sdkDeviceId],
  );

  return {
    status,
    connecting,
    authError,
    userPlaylists,
    featuredAlbums,
    sdkReady,
    sdkDeviceId,
    sdkError,
    connect,
    disconnect,
    refreshStatus,
    playSpotifyUriViaSdk,
  };
}
