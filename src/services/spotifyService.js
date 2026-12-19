import { isStaticPagesHost } from '../utils/assetUrl.js';

export async function fetchSpotifyStatus() {
  if (isStaticPagesHost()) {
    return {
      configured: false,
      connected: false,
      staticHost: true,
      redirectUri: `${window.location.origin}/auth/callback`,
      user: null,
      premiumEligible: false,
      jamendoConfigured: false,
    };
  }
  const res = await fetch('/api/spotify/status', { credentials: 'include' });
  if (!res.ok) throw new Error('Could not check Spotify status.');
  return res.json();
}

export async function fetchSpotifyAuthUrl() {
  const res = await fetch('/api/spotify/auth/url', { credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Could not start Spotify connection.');
  }
  return data.url;
}

export async function logoutSpotify() {
  await fetch('/api/spotify/logout', { method: 'POST', credentials: 'include' }).catch(() => {});
}

export async function fetchSpotifySdkToken() {
  const res = await fetch('/api/spotify/token', { credentials: 'include' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.accessToken) {
    throw new Error(data.error || 'Spotify Premium token unavailable.');
  }
  return data.accessToken;
}

export async function searchSpotify(query, { type = 'track,artist,album,playlist', limit = 12 } = {}) {
  if (isStaticPagesHost() || !query?.trim()) {
    return { configured: false, tracks: [], artists: [], albums: [], playlists: [] };
  }
  const params = new URLSearchParams({
    q: query.trim(),
    type,
    limit: String(limit),
  });
  const res = await fetch(`/api/spotify/search?${params.toString()}`, { credentials: 'include' });
  const data = await res.json().catch(() => ({ tracks: [], artists: [], albums: [], playlists: [] }));
  return data;
}

export async function fetchSpotifyFeatured() {
  if (isStaticPagesHost()) {
    return { configured: false, albums: [], playlists: [] };
  }
  const res = await fetch('/api/spotify/featured', { credentials: 'include' }).catch(() => null);
  if (!res || !res.ok) return { configured: false, albums: [], playlists: [] };
  return res.json();
}

export async function fetchMySpotifyPlaylists() {
  if (isStaticPagesHost()) return { playlists: [] };
  const res = await fetch('/api/spotify/me/playlists', { credentials: 'include' });
  const data = await res.json().catch(() => ({ playlists: [] }));
  if (!res.ok) throw new Error(data.error || 'Could not load Spotify playlists.');
  return data;
}

export function buildSpotifyEmbedUrl(spotifyType, spotifyId) {
  const allowed = ['track', 'album', 'playlist', 'artist'];
  if (!allowed.includes(spotifyType)) return '';
  if (!/^[a-zA-Z0-9]{10,40}$/.test(String(spotifyId || ''))) return '';
  return `https://open.spotify.com/embed/${spotifyType}/${encodeURIComponent(spotifyId)}?utm_source=generator&theme=0`;
}

export function safeSpotifyHref(url) {
  try {
    const parsed = new URL(String(url || ''));
    if (parsed.protocol === 'https:' && parsed.hostname.endsWith('spotify.com')) {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}
