import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  DEFAULT_CURATED_PLAYLISTS,
  MUSIC_GENRES,
  RADIO_CATEGORIES,
  SEED_TRACKS,
} from './music/catalogData.js';
import {
  createRateLimiter,
  createTtlCache,
  sanitizeText,
  validateExternalUrl,
} from './cinema/security.js';

const SPOTIFY_AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
const SPOTIFY_TOKEN_URL = 'https://accounts.spotify.com/api/token';
const SPOTIFY_API_BASE = 'https://api.spotify.com/v1';
const SPOTIFY_SCOPES = [
  'user-read-private',
  'user-read-email',
  'playlist-read-private',
  'playlist-read-collaborative',
  'streaming',
  'user-read-playback-state',
  'user-modify-playback-state',
].join(' ');

const STATE_COOKIE_NAME = 'pr_spotify_state_nonce';
const SESSION_COOKIE_NAME = 'pr_spotify_session';
const STATE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const MAX_PENDING_STATES = 500;
const MAX_SESSIONS = 2000;
const MAX_AUDIO_UPLOAD_BYTES = 15 * 1024 * 1024;

const ALLOWED_AUDIO_MIMES = new Map([
  ['audio/mpeg', '.mp3'],
  ['audio/mp3', '.mp3'],
  ['audio/wav', '.wav'],
  ['audio/x-wav', '.wav'],
  ['audio/ogg', '.ogg'],
  ['audio/webm', '.webm'],
  ['audio/mp4', '.m4a'],
  ['audio/aac', '.aac'],
]);

const RADIO_HOSTS = [
  'https://de1.api.radio-browser.info',
  'https://fr1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
];

const globalStore = globalThis;
const pendingStates = (globalStore.__prSpotifyStates ??= new Map());
const spotifySessions = (globalStore.__prSpotifySessions ??= new Map());
const appClientTokenCache = (globalStore.__prSpotifyAppToken ??= { token: null, expiresAt: 0 });

const spotifySearchCache = createTtlCache({ ttlMs: 5 * 60_000, maxEntries: 200 });
const jamendoCache = createTtlCache({ ttlMs: 10 * 60_000, maxEntries: 150 });
const radioCache = createTtlCache({ ttlMs: 5 * 60_000, maxEntries: 120 });

function getAppUrl() {
  const raw = (process.env['APP_URL'] || 'http://localhost:3000').trim();
  return raw.replace(/\/+$/, '');
}

function getExpectedOrigin() {
  try {
    return new URL(getAppUrl()).origin;
  } catch {
    return 'http://localhost:3000';
  }
}

function isAllowedOrigin(originHeader) {
  return Boolean(originHeader && originHeader === getExpectedOrigin());
}

function getSpotifyRedirectUri() {
  return `${getAppUrl()}/auth/callback`;
}

function getSpotifyCredentials() {
  const clientId = (process.env['SPOTIFY_CLIENT_ID'] || '').trim();
  const clientSecret = (process.env['SPOTIFY_CLIENT_SECRET'] || '').trim();
  return { clientId, clientSecret, configured: Boolean(clientId) };
}

function getJamendoClientId() {
  return (process.env['JAMENDO_CLIENT_ID'] || '').trim();
}

function parseCookies(header) {
  const out = {};
  if (!header || typeof header !== 'string') return out;
  const parts = header.split(';');
  for (const part of parts) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

function base64Url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function safeHttpsUrl(raw) {
  if (typeof raw !== 'string') return '';
  try {
    const u = new URL(raw.trim());
    return u.protocol === 'https:' ? u.toString() : '';
  } catch {
    return '';
  }
}

function setCookieHeader(res, name, value, opts = {}) {
  const pieces = [`${name}=${encodeURIComponent(value)}`];
  pieces.push(`Path=${opts.path || '/'}`);
  if (opts.maxAge !== undefined) pieces.push(`Max-Age=${Math.floor(opts.maxAge)}`);
  if (opts.httpOnly !== false) pieces.push('HttpOnly');
  if (opts.secure !== false) pieces.push('Secure');
  if (opts.sameSite) pieces.push(`SameSite=${opts.sameSite}`);
  res.append('Set-Cookie', pieces.join('; '));
}

function createSpotifyOAuthState() {
  const now = Date.now();
  for (const [k, v] of pendingStates.entries()) {
    if (v.expiresAt <= now) pendingStates.delete(k);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldest = pendingStates.keys().next().value;
    if (!oldest) break;
    pendingStates.delete(oldest);
  }
  const state = crypto.randomBytes(24).toString('hex');
  const nonce = crypto.randomBytes(24).toString('hex');
  const codeVerifier = base64Url(crypto.randomBytes(48));
  const codeChallenge = base64Url(crypto.createHash('sha256').update(codeVerifier).digest());
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    codeVerifier,
    expiresAt: now + STATE_TTL_MS,
  });
  return { state, nonce, codeChallenge };
}

function consumeSpotifyOAuthState(incomingState, cookieNonce) {
  if (!incomingState || !cookieNonce) return null;
  const entry = pendingStates.get(incomingState);
  if (!entry) return null;
  pendingStates.delete(incomingState); // Single-use
  if (entry.expiresAt <= Date.now()) return null;
  const expectedBuf = Buffer.from(entry.nonceHash, 'utf8');
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), 'utf8');
  if (expectedBuf.length !== actualBuf.length || !crypto.timingSafeEqual(expectedBuf, actualBuf)) {
    return null;
  }
  return entry;
}

function saveSpotifySession(sessionId, payload) {
  const now = Date.now();
  for (const [k, v] of spotifySessions.entries()) {
    if (v.expiresAt <= now) spotifySessions.delete(k);
  }
  while (spotifySessions.size >= MAX_SESSIONS) {
    const oldest = spotifySessions.keys().next().value;
    if (!oldest) break;
    spotifySessions.delete(oldest);
  }
  spotifySessions.set(sessionId, { ...payload, expiresAt: now + SESSION_TTL_MS });
}

function getSpotifySession(req) {
  const cookies = parseCookies(req.headers.cookie);
  const sid = cookies[SESSION_COOKIE_NAME];
  if (!sid) return null;
  const entry = spotifySessions.get(sid);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    spotifySessions.delete(sid);
    return null;
  }
  return { sid, entry };
}

function renderOAuthCallbackHtml(success, errorMessage) {
  const payload = success
    ? { type: 'OAUTH_AUTH_SUCCESS', provider: 'spotify' }
    : { type: 'OAUTH_AUTH_ERROR', provider: 'spotify', error: errorMessage || 'Spotify connection failed.' };
  const safeJson = JSON.stringify(payload).replace(/</g, '\\u003c');
  const statusText = success
    ? 'Spotify connected! This window will close automatically.'
    : 'Spotify connection could not be completed. You can close this window and try again.';
  return `<!doctype html>
<html>
  <head><meta charset="utf-8" /><title>PixelRush — Spotify OAuth</title></head>
  <body style="background:#08120e;color:#f7faf8;font-family:system-ui,sans-serif;padding:28px;text-align:center;">
    <script>
      (function () {
        var msg = ${safeJson};
        if (window.opener) {
          window.opener.postMessage(msg, window.location.origin);
          window.close();
        } else {
          window.location.href = '/#/music';
        }
      })();
    </script>
    <p>${statusText}</p>
  </body>
</html>`;
}

async function refreshUserSpotifyToken(entry) {
  if (!entry.refreshToken) return null;
  const { clientId, clientSecret } = getSpotifyCredentials();
  if (!clientId) return null;

  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: entry.refreshToken,
  });
  const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
  if (clientSecret) {
    headers['Authorization'] = `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`;
  } else {
    body.set('client_id', clientId);
  }

  const resp = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers,
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) return null;
  const data = await resp.json();
  if (!data?.access_token) return null;
  entry.accessToken = data.access_token;
  entry.accessExpiresAt = Date.now() + Math.max(60, Number(data.expires_in || 3600) - 60) * 1000;
  if (data.refresh_token) entry.refreshToken = data.refresh_token;
  return entry.accessToken;
}

async function getValidUserAccessToken(entry) {
  if (entry.accessToken && entry.accessExpiresAt > Date.now() + 15_000) {
    return entry.accessToken;
  }
  return refreshUserSpotifyToken(entry);
}

async function getAppSpotifyToken() {
  const { clientId, clientSecret } = getSpotifyCredentials();
  if (!clientId || !clientSecret) return null;
  if (appClientTokenCache.token && appClientTokenCache.expiresAt > Date.now() + 30_000) {
    return appClientTokenCache.token;
  }
  const resp = await fetch(SPOTIFY_TOKEN_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`,
    },
    body: new URLSearchParams({ grant_type: 'client_credentials' }),
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) return null;
  const data = await resp.json();
  if (!data?.access_token) return null;
  appClientTokenCache.token = data.access_token;
  appClientTokenCache.expiresAt = Date.now() + Math.max(60, Number(data.expires_in || 3600) - 60) * 1000;
  return data.access_token;
}

function normalizeSpotifyTrack(t) {
  if (!t?.id) return null;
  const img = t.album?.images?.[0]?.url || t.album?.images?.[1]?.url || '';
  return {
    id: `sp-track-${t.id}`,
    spotifyId: t.id,
    spotifyType: 'track',
    uri: t.uri || `spotify:track:${t.id}`,
    title: t.name || 'Unknown Track',
    artist: Array.isArray(t.artists) ? t.artists.map((a) => a.name).join(', ') : 'Unknown Artist',
    artists: Array.isArray(t.artists) ? t.artists.map((a) => ({ id: a.id, name: a.name, url: safeHttpsUrl(a.external_urls?.spotify) })) : [],
    album: t.album?.name || '',
    albumId: t.album?.id || '',
    releaseDate: t.album?.release_date || '',
    durationSec: Math.round(Number(t.duration_ms || 0) / 1000),
    artworkUrl: safeHttpsUrl(img),
    openUrl: safeHttpsUrl(t.external_urls?.spotify || `https://open.spotify.com/track/${t.id}`),
    embedUrl: `https://open.spotify.com/embed/track/${encodeURIComponent(t.id)}?utm_source=generator&theme=0`,
    explicit: Boolean(t.explicit),
    source: 'spotify',
    playableInNativePlayer: false,
  };
}

function normalizeSpotifyArtist(a) {
  if (!a?.id) return null;
  return {
    id: `sp-artist-${a.id}`,
    spotifyId: a.id,
    spotifyType: 'artist',
    name: a.name || 'Unknown Artist',
    genres: Array.isArray(a.genres) ? a.genres.slice(0, 4) : [],
    followers: Number(a.followers?.total || 0),
    popularity: Number(a.popularity || 0),
    artworkUrl: safeHttpsUrl(a.images?.[0]?.url || a.images?.[1]?.url || ''),
    openUrl: safeHttpsUrl(a.external_urls?.spotify || `https://open.spotify.com/artist/${a.id}`),
    embedUrl: `https://open.spotify.com/embed/artist/${encodeURIComponent(a.id)}?utm_source=generator&theme=0`,
    source: 'spotify',
  };
}

function normalizeSpotifyAlbum(al) {
  if (!al?.id) return null;
  return {
    id: `sp-album-${al.id}`,
    spotifyId: al.id,
    spotifyType: 'album',
    name: al.name || 'Unknown Album',
    artist: Array.isArray(al.artists) ? al.artists.map((a) => a.name).join(', ') : 'Unknown Artist',
    releaseDate: al.release_date || '',
    totalTracks: Number(al.total_tracks || 0),
    artworkUrl: safeHttpsUrl(al.images?.[0]?.url || al.images?.[1]?.url || ''),
    openUrl: safeHttpsUrl(al.external_urls?.spotify || `https://open.spotify.com/album/${al.id}`),
    embedUrl: `https://open.spotify.com/embed/album/${encodeURIComponent(al.id)}?utm_source=generator&theme=0`,
    source: 'spotify',
  };
}

function normalizeSpotifyPlaylist(pl) {
  if (!pl?.id) return null;
  return {
    id: `sp-playlist-${pl.id}`,
    spotifyId: pl.id,
    spotifyType: 'playlist',
    name: pl.name || 'Spotify Playlist',
    description: sanitizeText(pl.description || '', 180),
    owner: pl.owner?.display_name || pl.owner?.id || 'Spotify',
    trackCount: Number(pl.tracks?.total || 0),
    artworkUrl: safeHttpsUrl(pl.images?.[0]?.url || ''),
    openUrl: safeHttpsUrl(pl.external_urls?.spotify || `https://open.spotify.com/playlist/${pl.id}`),
    embedUrl: `https://open.spotify.com/embed/playlist/${encodeURIComponent(pl.id)}?utm_source=generator&theme=0`,
    source: 'spotify',
  };
}

function defaultUserMusicState() {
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

function resolveSafeAudioUploadPath(uploadDir, filename) {
  const safeName = path.basename(String(filename || ''));
  if (!safeName || safeName !== filename || !/^[a-zA-Z0-9._-]+$/.test(safeName)) return null;
  const resolved = path.resolve(uploadDir, safeName);
  if (!resolved.startsWith(path.resolve(uploadDir) + path.sep)) return null;
  return resolved;
}

export function createMusicStore(dataDir) {
  const musicFile = path.join(dataDir, 'pixelrush-music.json');
  const uploadDir = path.join(dataDir, 'music-uploads');
  const apiRateLimit = createRateLimiter({ windowMs: 60_000, max: 60 });

  function loadMusicState() {
    try {
      if (fs.existsSync(musicFile)) {
        const parsed = JSON.parse(fs.readFileSync(musicFile, 'utf8'));
        return {
          tracks: Array.isArray(parsed.tracks) && parsed.tracks.length > 0 ? parsed.tracks : [...SEED_TRACKS],
          curatedPlaylists: Array.isArray(parsed.curatedPlaylists) && parsed.curatedPlaylists.length > 0
            ? parsed.curatedPlaylists
            : [...DEFAULT_CURATED_PLAYLISTS],
          userStates: parsed.userStates && typeof parsed.userStates === 'object' ? parsed.userStates : {},
        };
      }
    } catch {
      // fall through
    }
    return {
      tracks: [...SEED_TRACKS],
      curatedPlaylists: [...DEFAULT_CURATED_PLAYLISTS],
      userStates: {},
    };
  }

  const musicState = loadMusicState();

  function saveMusicState() {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const tmp = `${musicFile}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(musicState, null, 2), 'utf8');
      fs.renameSync(tmp, musicFile);
    } catch {
      // non-fatal
    }
  }

  function registerRoutes(app, { requireAuth, requireStaff }) {
    // Ensure trust proxy is enabled so Secure SameSite=None cookies work behind Nginx
    app.set('trust proxy', 1);

    // ─── Spotify OAuth Authorization Code + PKCE ─────────────────────────────
    app.get('/api/spotify/status', async (req, res) => {
      const creds = getSpotifyCredentials();
      const sess = getSpotifySession(req);
      let user = null;
      let connected = false;
      if (sess) {
        const tok = await getValidUserAccessToken(sess.entry).catch(() => null);
        if (tok) {
          connected = true;
          user = sess.entry.user || null;
        }
      }
      res.json({
        configured: creds.configured,
        hasClientSecret: Boolean(creds.clientSecret),
        connected,
        redirectUri: getSpotifyRedirectUri(),
        user,
        premiumEligible: Boolean(user?.product === 'premium'),
        jamendoConfigured: Boolean(getJamendoClientId()),
      });
    });

    app.get('/api/spotify/auth/url', (_req, res) => {
      const { clientId } = getSpotifyCredentials();
      if (!clientId) {
        res.status(400).json({
          error: 'SPOTIFY_CLIENT_ID is not configured yet. Add it in Settings → Secrets to connect Spotify.',
        });
        return;
      }
      const { state, nonce, codeChallenge } = createSpotifyOAuthState();
      setCookieHeader(res, STATE_COOKIE_NAME, nonce, {
        path: '/auth/callback',
        maxAge: 600,
        httpOnly: true,
        secure: true,
        sameSite: 'None',
      });
      const params = new URLSearchParams({
        client_id: clientId,
        response_type: 'code',
        redirect_uri: getSpotifyRedirectUri(),
        scope: SPOTIFY_SCOPES,
        state,
        code_challenge_method: 'S256',
        code_challenge: codeChallenge,
        show_dialog: 'true',
      });
      res.json({ url: `${SPOTIFY_AUTHORIZE_URL}?${params.toString()}` });
    });

    const handleSpotifyCallback = async (req, res) => {
      const clearStateCookie = () =>
        setCookieHeader(res, STATE_COOKIE_NAME, '', {
          path: '/auth/callback',
          maxAge: 0,
          httpOnly: true,
          secure: true,
          sameSite: 'None',
        });

      const errorParam = typeof req.query.error === 'string' ? req.query.error : '';
      if (errorParam) {
        clearStateCookie();
        res.status(400).type('html').send(renderOAuthCallbackHtml(false, `Spotify returned: ${errorParam}`));
        return;
      }

      const code = typeof req.query.code === 'string' ? req.query.code : '';
      const incomingState = typeof req.query.state === 'string' ? req.query.state : '';
      const cookies = parseCookies(req.headers.cookie);
      const nonceCookie = cookies[STATE_COOKIE_NAME];

      clearStateCookie();
      const verified = consumeSpotifyOAuthState(incomingState, nonceCookie);
      if (!code || !verified) {
        res.status(400).type('html').send(renderOAuthCallbackHtml(false, 'Security state check failed. Please retry connecting Spotify.'));
        return;
      }

      const { clientId, clientSecret } = getSpotifyCredentials();
      if (!clientId) {
        res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'SPOTIFY_CLIENT_ID is missing on the server.'));
        return;
      }

      try {
        const body = new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: getSpotifyRedirectUri(),
          code_verifier: verified.codeVerifier,
        });
        const headers = { 'Content-Type': 'application/x-www-form-urlencoded' };
        if (clientSecret) {
          headers['Authorization'] = `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString('base64')}`;
        } else {
          body.set('client_id', clientId);
        }

        const tokenResp = await fetch(SPOTIFY_TOKEN_URL, {
          method: 'POST',
          headers,
          body,
          signal: AbortSignal.timeout(10_000),
        });
        const tokenText = await tokenResp.text();
        let tokenData = null;
        try { tokenData = JSON.parse(tokenText); } catch { tokenData = null; }
        if (!tokenResp.ok || !tokenData?.access_token) {
          res.status(400).type('html').send(
            renderOAuthCallbackHtml(false, tokenData?.error_description || 'Could not exchange Spotify authorization code.'),
          );
          return;
        }

        // Fetch profile to record display name, avatar & Premium eligibility (no raw token sent to client)
        let user = null;
        try {
          const meResp = await fetch(`${SPOTIFY_API_BASE}/me`, {
            headers: { Authorization: `Bearer ${tokenData.access_token}` },
            signal: AbortSignal.timeout(8000),
          });
          if (meResp.ok) {
            const me = await meResp.json();
            user = {
              id: me.id,
              displayName: me.display_name || me.id || 'Spotify Listener',
              avatarUrl: safeHttpsUrl(me.images?.[0]?.url || ''),
              product: me.product || 'free',
              country: me.country || '',
              openUrl: safeHttpsUrl(me.external_urls?.spotify || ''),
            };
          }
        } catch {
          user = null;
        }

        const sessionId = crypto.randomBytes(32).toString('hex');
        saveSpotifySession(sessionId, {
          accessToken: tokenData.access_token,
          refreshToken: tokenData.refresh_token || null,
          accessExpiresAt: Date.now() + Math.max(60, Number(tokenData.expires_in || 3600) - 60) * 1000,
          user,
        });
        setCookieHeader(res, SESSION_COOKIE_NAME, sessionId, {
          path: '/',
          maxAge: 7 * 24 * 3600,
          httpOnly: true,
          secure: true,
          sameSite: 'None',
        });
        res.status(200).type('html').send(renderOAuthCallbackHtml(true));
      } catch {
        res.status(500).type('html').send(renderOAuthCallbackHtml(false, 'Temporary error contacting Spotify. Please try again.'));
      }
    };

    app.get('/auth/callback', handleSpotifyCallback);
    app.get('/auth/callback/', handleSpotifyCallback);

    app.post('/api/spotify/logout', (req, res) => {
      if (!isAllowedOrigin(req.headers.origin)) {
        res.status(403).json({ error: 'Invalid origin.' });
        return;
      }
      const sess = getSpotifySession(req);
      if (sess) spotifySessions.delete(sess.sid);
      setCookieHeader(res, SESSION_COOKIE_NAME, '', {
        path: '/',
        maxAge: 0,
        httpOnly: true,
        secure: true,
        sameSite: 'None',
      });
      res.json({ ok: true });
    });

    // Only provides short-lived SDK token to an authenticated Spotify Premium session
    app.get('/api/spotify/token', async (req, res) => {
      const sess = getSpotifySession(req);
      if (!sess) {
        res.status(401).json({ error: 'Connect your Spotify account first.' });
        return;
      }
      if (sess.entry.user?.product !== 'premium') {
        res.status(403).json({ error: 'Spotify Web Playback SDK requires a Spotify Premium account. Official embeds still work!' });
        return;
      }
      const token = await getValidUserAccessToken(sess.entry);
      if (!token) {
        res.status(401).json({ error: 'Spotify session expired. Please reconnect.' });
        return;
      }
      res.json({ accessToken: token, expiresAt: sess.entry.accessExpiresAt });
    });

    app.get('/api/spotify/search', apiRateLimit, async (req, res) => {
      const q = sanitizeText(req.query.q || '', 120);
      const rawType = typeof req.query.type === 'string' ? req.query.type : 'track,artist,album,playlist';
      const validTypes = rawType
        .split(',')
        .map((s) => s.trim())
        .filter((s) => ['track', 'artist', 'album', 'playlist'].includes(s));
      const types = validTypes.length > 0 ? [...new Set(validTypes)].join(',') : 'track,artist,album,playlist';
      const limit = Math.max(1, Math.min(20, Number(req.query.limit) || 12));

      if (!q) {
        res.json({ configured: getSpotifyCredentials().configured, tracks: [], artists: [], albums: [], playlists: [] });
        return;
      }

      const sess = getSpotifySession(req);
      const accessToken = sess
        ? await getValidUserAccessToken(sess.entry).catch(() => null)
        : await getAppSpotifyToken().catch(() => null);

      if (!accessToken) {
        res.json({
          configured: getSpotifyCredentials().configured,
          requiresAuth: getSpotifyCredentials().configured,
          tracks: [],
          artists: [],
          albums: [],
          playlists: [],
          message: getSpotifyCredentials().configured
            ? 'Connect your Spotify account or add SPOTIFY_CLIENT_SECRET to search Spotify live.'
            : 'Spotify credentials are not configured yet. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in Settings → Secrets.',
        });
        return;
      }

      const cacheKey = `sp:${types}:${limit}:${q.toLowerCase()}`;
      const cached = spotifySearchCache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      try {
        const resp = await fetch(
          `${SPOTIFY_API_BASE}/search?q=${encodeURIComponent(q)}&type=${encodeURIComponent(types)}&limit=${limit}`,
          {
            headers: { Authorization: `Bearer ${accessToken}` },
            signal: AbortSignal.timeout(8000),
          },
        );
        if (!resp.ok) {
          res.status(resp.status === 429 ? 429 : 502).json({
            configured: true,
            tracks: [],
            artists: [],
            albums: [],
            playlists: [],
            error: resp.status === 429 ? 'Spotify rate limit reached. Try again shortly.' : 'Spotify search request failed.',
          });
          return;
        }
        const data = await resp.json();
        const payload = {
          configured: true,
          tracks: (data.tracks?.items || []).map(normalizeSpotifyTrack).filter(Boolean),
          artists: (data.artists?.items || []).map(normalizeSpotifyArtist).filter(Boolean),
          albums: (data.albums?.items || []).map(normalizeSpotifyAlbum).filter(Boolean),
          playlists: (data.playlists?.items || []).map(normalizeSpotifyPlaylist).filter(Boolean),
        };
        spotifySearchCache.set(cacheKey, payload);
        res.json(payload);
      } catch {
        res.status(502).json({ configured: true, tracks: [], artists: [], albums: [], playlists: [], error: 'Could not reach Spotify.' });
      }
    });

    app.get('/api/spotify/featured', apiRateLimit, async (req, res) => {
      const sess = getSpotifySession(req);
      const accessToken = sess
        ? await getValidUserAccessToken(sess.entry).catch(() => null)
        : await getAppSpotifyToken().catch(() => null);

      if (!accessToken) {
        res.json({ configured: getSpotifyCredentials().configured, albums: [], playlists: [] });
        return;
      }
      const cacheKey = 'sp:featured:v1';
      const cached = spotifySearchCache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }
      try {
        const [relRes] = await Promise.all([
          fetch(`${SPOTIFY_API_BASE}/browse/new-releases?limit=10`, {
            headers: { Authorization: `Bearer ${accessToken}` },
            signal: AbortSignal.timeout(8000),
          }),
        ]);
        const relData = relRes.ok ? await relRes.json() : {};
        const payload = {
          configured: true,
          albums: (relData.albums?.items || []).map(normalizeSpotifyAlbum).filter(Boolean),
          playlists: [],
        };
        spotifySearchCache.set(cacheKey, payload);
        res.json(payload);
      } catch {
        res.json({ configured: true, albums: [], playlists: [] });
      }
    });

    app.get('/api/spotify/me/playlists', async (req, res) => {
      const sess = getSpotifySession(req);
      if (!sess) {
        res.status(401).json({ error: 'Connect your Spotify account to view your playlists.', playlists: [] });
        return;
      }
      const accessToken = await getValidUserAccessToken(sess.entry);
      if (!accessToken) {
        res.status(401).json({ error: 'Spotify session expired. Please reconnect.', playlists: [] });
        return;
      }
      try {
        const resp = await fetch(`${SPOTIFY_API_BASE}/me/playlists?limit=24`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: AbortSignal.timeout(8000),
        });
        if (!resp.ok) {
          res.status(502).json({ error: 'Could not load Spotify playlists.', playlists: [] });
          return;
        }
        const data = await resp.json();
        res.json({
          playlists: (data.items || []).map(normalizeSpotifyPlaylist).filter(Boolean),
        });
      } catch {
        res.status(502).json({ error: 'Temporary error reaching Spotify.', playlists: [] });
      }
    });

    // ─── Jamendo Official API Proxy (License-Checked) ────────────────────────
    app.get('/api/music/jamendo/search', apiRateLimit, async (req, res) => {
      const clientId = getJamendoClientId();
      if (!clientId) {
        res.json({
          configured: false,
          tracks: [],
          message: 'Jamendo API is not configured yet. Add JAMENDO_CLIENT_ID in Settings → Secrets to enable Jamendo streams.',
        });
        return;
      }
      const q = sanitizeText(req.query.q || '', 100);
      const genre = sanitizeText(req.query.genre || '', 40);
      const limit = Math.max(1, Math.min(24, Number(req.query.limit) || 12));
      const cacheKey = `jam:${q}:${genre}:${limit}`;
      const cached = jamendoCache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }
      try {
        const params = new URLSearchParams({
          client_id: clientId,
          format: 'json',
          limit: String(limit),
          audioformat: 'mp32',
          include: 'licenses+musicinfo',
          order: 'popularity_total',
        });
        if (q) params.set('search', q);
        if (genre && genre.toLowerCase() !== 'all') params.set('tags', genre.toLowerCase());
        const resp = await fetch(`https://api.jamendo.com/v3.0/tracks/?${params.toString()}`, {
          signal: AbortSignal.timeout(8000),
        });
        if (!resp.ok) {
          res.status(502).json({ configured: true, tracks: [], error: 'Jamendo request failed.' });
          return;
        }
        const data = await resp.json();
        const tracks = (data?.results || [])
          .filter((t) => {
            const lic = String(t.license_ccurl || '');
            const audio = safeHttpsUrl(t.audio || '');
            // Only allow tracks with an explicit Creative Commons license URL & HTTPS stream
            return Boolean(audio && /creativecommons\.org\/(licenses|publicdomain)/i.test(lic));
          })
          .map((t) => ({
            id: `jam-${t.id}`,
            title: t.name || 'Untitled',
            artist: t.artist_name || 'Jamendo Artist',
            album: t.album_name || '',
            genre: Array.isArray(t.musicinfo?.tags?.genres) && t.musicinfo.tags.genres[0]
              ? t.musicinfo.tags.genres[0]
              : (genre || 'Independent'),
            releaseDate: t.releasedate || '',
            durationSec: Number(t.duration || 0),
            audioUrl: safeHttpsUrl(t.audio),
            artworkUrl: safeHttpsUrl(t.album_image || t.image || ''),
            source: 'jamendo',
            origin: 'Jamendo',
            license: t.license_ccurl ? 'Creative Commons (Jamendo)' : '',
            licenseUrl: safeHttpsUrl(t.license_ccurl),
            attribution: `${t.artist_name || 'Artist'} via Jamendo`,
            streamVerified: true,
          }));
        const payload = { configured: true, tracks };
        jamendoCache.set(cacheKey, payload);
        res.json(payload);
      } catch {
        res.status(502).json({ configured: true, tracks: [], error: 'Could not reach Jamendo API.' });
      }
    });

    // ─── Radio Browser Proxy (HTTPS Streams Only) ────────────────────────────
    app.get('/api/music/radio', apiRateLimit, async (req, res) => {
      const tag = sanitizeText(req.query.tag || '', 40).toLowerCase();
      const q = sanitizeText(req.query.q || '', 80);
      const limit = Math.max(1, Math.min(24, Number(req.query.limit) || 12));
      const cacheKey = `radio:${tag}:${q.toLowerCase()}:${limit}`;
      const cached = radioCache.get(cacheKey);
      if (cached) {
        res.json(cached);
        return;
      }

      const params = new URLSearchParams({
        limit: String(Math.min(40, limit * 2)),
        order: 'votes',
        reverse: 'true',
        hidebroken: 'true',
        is_https: 'true',
      });
      if (tag && tag !== 'all') params.set('tag', tag);
      if (q) params.set('name', q);

      for (const host of RADIO_HOSTS) {
        try {
          const resp = await fetch(`${host}/json/stations/search?${params.toString()}`, {
            headers: { 'User-Agent': 'PixelRushMusic/2.0' },
            signal: AbortSignal.timeout(7000),
          });
          if (!resp.ok) continue;
          const rows = await resp.json();
          if (!Array.isArray(rows)) continue;
          const seen = new Set();
          const stations = rows
            .map((s) => {
              const streamUrl = safeHttpsUrl(s.url_resolved || s.url || '');
              if (!streamUrl || seen.has(streamUrl)) return null;
              if (s.hls === 1) return null; // Prefer direct MP3/AAC/OGG audio streams for HTML5 <audio>
              seen.add(streamUrl);
              return {
                id: `radio-${s.stationuuid || crypto.createHash('md5').update(streamUrl).digest('hex').slice(0, 10)}`,
                name: sanitizeText(s.name || 'Live Radio', 80),
                streamUrl,
                artworkUrl: safeHttpsUrl(s.favicon || ''),
                tags: String(s.tags || '')
                  .split(',')
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .slice(0, 4),
                country: sanitizeText(s.country || '', 40),
                codec: sanitizeText(s.codec || '', 12),
                bitrate: Number(s.bitrate || 0),
                homepage: safeHttpsUrl(s.homepage || ''),
                votes: Number(s.votes || 0),
                source: 'radio',
                isLive: true,
              };
            })
            .filter(Boolean)
            .slice(0, limit);
          const payload = { stations, categories: RADIO_CATEGORIES };
          radioCache.set(cacheKey, payload);
          res.json(payload);
          return;
        } catch {
          // try next mirror
        }
      }
      res.status(502).json({ stations: [], categories: RADIO_CATEGORIES, error: 'Radio Browser directory is temporarily unreachable.' });
    });

    // ─── PixelRush Music Library & Per-Account Sync ──────────────────────────
    app.get('/api/music/library', (_req, res) => {
      res.json({
        tracks: musicState.tracks,
        genres: MUSIC_GENRES,
        curatedPlaylists: musicState.curatedPlaylists,
        radioCategories: RADIO_CATEGORIES,
      });
    });

    app.get('/api/music/user-state', requireAuth, (req, res) => {
      const uid = req.user.id;
      const saved = musicState.userStates[uid] || defaultUserMusicState();
      res.json(saved);
    });

    app.put('/api/music/user-state', requireAuth, (req, res) => {
      const uid = req.user.id;
      const body = req.body || {};
      const cleanPlaylists = Array.isArray(body.playlists)
        ? body.playlists.slice(0, 40).map((pl) => ({
            id: sanitizeText(pl.id || crypto.randomUUID(), 64),
            name: sanitizeText(pl.name || 'Untitled Playlist', 60),
            description: sanitizeText(pl.description || '', 180),
            trackIds: Array.isArray(pl.trackIds)
              ? pl.trackIds.filter((id) => typeof id === 'string').slice(0, 200)
              : [],
            createdAt: typeof pl.createdAt === 'string' ? pl.createdAt : new Date().toISOString(),
          }))
        : [];
      const next = {
        playlists: cleanPlaylists,
        likedTrackIds: Array.isArray(body.likedTrackIds)
          ? [...new Set(body.likedTrackIds.filter((id) => typeof id === 'string'))].slice(0, 500)
          : [],
        favoriteRadioIds: Array.isArray(body.favoriteRadioIds)
          ? [...new Set(body.favoriteRadioIds.filter((id) => typeof id === 'string'))].slice(0, 200)
          : [],
        recentlyPlayed: Array.isArray(body.recentlyPlayed)
          ? body.recentlyPlayed.filter((r) => r && typeof r.id === 'string').slice(0, 30)
          : [],
        preferences: {
          volume: Math.max(0, Math.min(1, Number(body.preferences?.volume ?? 0.75))),
          shuffle: Boolean(body.preferences?.shuffle),
          repeat: ['off', 'all', 'one'].includes(body.preferences?.repeat) ? body.preferences.repeat : 'off',
          preferredGenre: sanitizeText(body.preferences?.preferredGenre || 'All', 30),
        },
      };
      musicState.userStates[uid] = next;
      saveMusicState();
      res.json(next);
    });

    // Safe uploaded audio serving
    app.get('/api/music/uploads/:filename', (req, res) => {
      const target = resolveSafeAudioUploadPath(uploadDir, req.params.filename);
      if (!target || !fs.existsSync(target)) {
        res.status(404).json({ error: 'Audio file not found.' });
        return;
      }
      const ext = path.extname(target).toLowerCase();
      const mimeByExt = {
        '.mp3': 'audio/mpeg',
        '.wav': 'audio/wav',
        '.ogg': 'audio/ogg',
        '.webm': 'audio/webm',
        '.m4a': 'audio/mp4',
        '.aac': 'audio/aac',
      };
      res.setHeader('Content-Type', mimeByExt[ext] || 'application/octet-stream');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.sendFile(target);
    });

    // ─── Staff Music Management (Owner / Admin / Mod) ────────────────────────
    app.post('/api/music/admin/tracks', requireAuth, requireStaff, (req, res) => {
      const b = req.body || {};
      const title = sanitizeText(b.title || '', 100);
      const artist = sanitizeText(b.artist || '', 80);
      const album = sanitizeText(b.album || 'Single', 80);
      const genre = MUSIC_GENRES.includes(b.genre) ? b.genre : sanitizeText(b.genre || 'Lo-Fi', 40);
      const license = sanitizeText(b.license || '', 80);
      const audioCheck = validateExternalUrl(b.audioUrl || '');
      if (!title || !artist) {
        res.status(400).json({ error: 'Enter both a track title and artist name.' });
        return;
      }
      if (!license) {
        res.status(400).json({ error: 'License or distribution permission info is required.' });
        return;
      }
      if (!audioCheck.ok || !audioCheck.url.startsWith('https://')) {
        res.status(400).json({ error: audioCheck.error || 'Provide a valid HTTPS audio stream URL.' });
        return;
      }
      const artworkUrl = safeHttpsUrl(b.artworkUrl || '');
      const licenseUrl = safeHttpsUrl(b.licenseUrl || '');
      const track = {
        id: `pr-${crypto.randomUUID().slice(0, 10)}`,
        title,
        artist,
        album,
        genre,
        releaseDate: sanitizeText(b.releaseDate || new Date().toISOString().slice(0, 10), 10),
        durationSec: Math.max(0, Number(b.durationSec || 0)),
        audioUrl: audioCheck.url,
        artworkUrl,
        source: 'pixelrush',
        origin: 'PixelRush Library',
        license,
        licenseUrl,
        attribution: sanitizeText(b.attribution || `${artist} — authorized by ${req.user.username}`, 140),
        streamVerified: true,
        featured: Boolean(b.featured),
        trending: Boolean(b.trending),
        addedBy: req.user.username,
        plays: 0,
        likes: 0,
      };
      musicState.tracks.unshift(track);
      saveMusicState();
      res.status(201).json({ track });
    });

    app.post(
      '/api/music/admin/upload',
      express.json({ limit: '22mb' }),
      requireAuth,
      requireStaff,
      (req, res) => {
        const b = req.body || {};
        const title = sanitizeText(b.title || '', 100);
        const artist = sanitizeText(b.artist || '', 80);
        const album = sanitizeText(b.album || 'Single', 80);
        const genre = MUSIC_GENRES.includes(b.genre) ? b.genre : sanitizeText(b.genre || 'Lo-Fi', 40);
        const license = sanitizeText(b.license || '', 80);
        const mime = String(b.mimeType || '').toLowerCase();
        const ext = ALLOWED_AUDIO_MIMES.get(mime);

        if (!title || !artist || !license) {
          res.status(400).json({ error: 'Title, artist, and license confirmation are required.' });
          return;
        }
        if (!ext) {
          res.status(400).json({ error: 'Unsupported audio type. Upload MP3, WAV, OGG, WebM, M4A, or AAC.' });
          return;
        }
        const rawB64 = typeof b.dataBase64 === 'string' ? b.dataBase64.replace(/^data:[^;]+;base64,/, '') : '';
        if (!rawB64) {
          res.status(400).json({ error: 'No audio file data received.' });
          return;
        }
        const buf = Buffer.from(rawB64, 'base64');
        if (buf.length < 1024 || buf.length > MAX_AUDIO_UPLOAD_BYTES) {
          res.status(400).json({ error: 'Audio file must be between 1 KB and 15 MB.' });
          return;
        }

        fs.mkdirSync(uploadDir, { recursive: true });
        const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
        const dest = resolveSafeAudioUploadPath(uploadDir, filename);
        if (!dest) {
          res.status(400).json({ error: 'Invalid upload destination.' });
          return;
        }
        fs.writeFileSync(dest, buf);

        const track = {
          id: `pr-up-${crypto.randomUUID().slice(0, 10)}`,
          title,
          artist,
          album,
          genre,
          releaseDate: sanitizeText(b.releaseDate || new Date().toISOString().slice(0, 10), 10),
          durationSec: Math.max(0, Number(b.durationSec || 0)),
          audioUrl: `/api/music/uploads/${filename}`,
          artworkUrl: safeHttpsUrl(b.artworkUrl || ''),
          source: 'pixelrush',
          origin: 'Uploaded to PixelRush',
          license,
          licenseUrl: safeHttpsUrl(b.licenseUrl || ''),
          attribution: sanitizeText(b.attribution || `Uploaded by ${req.user.username}`, 140),
          uploadedFile: filename,
          streamVerified: true,
          featured: Boolean(b.featured),
          trending: Boolean(b.trending),
          addedBy: req.user.username,
          plays: 0,
          likes: 0,
        };
        musicState.tracks.unshift(track);
        saveMusicState();
        res.status(201).json({ track });
      },
    );

    app.patch('/api/music/admin/tracks/:id', requireAuth, requireStaff, (req, res) => {
      const track = musicState.tracks.find((t) => t.id === req.params.id);
      if (!track) {
        res.status(404).json({ error: 'Track not found.' });
        return;
      }
      const b = req.body || {};
      if (typeof b.title === 'string' && b.title.trim()) track.title = sanitizeText(b.title, 100);
      if (typeof b.artist === 'string' && b.artist.trim()) track.artist = sanitizeText(b.artist, 80);
      if (typeof b.album === 'string') track.album = sanitizeText(b.album, 80);
      if (typeof b.genre === 'string' && b.genre.trim()) track.genre = sanitizeText(b.genre, 40);
      if (typeof b.license === 'string' && b.license.trim()) track.license = sanitizeText(b.license, 80);
      if (typeof b.artworkUrl === 'string') track.artworkUrl = safeHttpsUrl(b.artworkUrl);
      if (typeof b.licenseUrl === 'string') track.licenseUrl = safeHttpsUrl(b.licenseUrl);
      if (typeof b.featured === 'boolean') track.featured = b.featured;
      if (typeof b.trending === 'boolean') track.trending = b.trending;
      saveMusicState();
      res.json({ track });
    });

    app.delete('/api/music/admin/tracks/:id', requireAuth, requireStaff, (req, res) => {
      const idx = musicState.tracks.findIndex((t) => t.id === req.params.id);
      if (idx < 0) {
        res.status(404).json({ error: 'Track not found.' });
        return;
      }
      const [removed] = musicState.tracks.splice(idx, 1);
      if (removed?.uploadedFile) {
        const p = resolveSafeAudioUploadPath(uploadDir, removed.uploadedFile);
        if (p && fs.existsSync(p)) {
          try { fs.unlinkSync(p); } catch {}
        }
      }
      saveMusicState();
      res.json({ ok: true });
    });

    app.post('/api/music/admin/check-stream', requireAuth, requireStaff, async (req, res) => {
      const rawUrl = String(req.body?.url || '').trim();
      if (rawUrl.startsWith('/api/music/uploads/')) {
        const fn = rawUrl.replace('/api/music/uploads/', '');
        const p = resolveSafeAudioUploadPath(uploadDir, fn);
        const ok = Boolean(p && fs.existsSync(p));
        res.json({ ok, status: ok ? 200 : 404, contentType: ok ? 'audio/local' : '' });
        return;
      }
      const check = validateExternalUrl(rawUrl);
      if (!check.ok || !check.url.startsWith('https://')) {
        res.status(400).json({ ok: false, error: check.error || 'Only valid HTTPS stream URLs can be checked.' });
        return;
      }
      try {
        const r = await fetch(check.url, {
          method: 'HEAD',
          redirect: 'follow',
          signal: AbortSignal.timeout(7000),
        });
        const ct = r.headers.get('content-type') || '';
        res.json({
          ok: r.ok && (/audio|ogg|mpeg|mp4|aac|wav|octet-stream/i.test(ct) || !ct),
          status: r.status,
          contentType: ct,
        });
      } catch (err) {
        res.json({ ok: false, status: 0, error: err instanceof Error ? err.message : 'Stream unreachable.' });
      }
    });
  }

  return { registerRoutes };
}
