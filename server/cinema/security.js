import path from 'node:path';

export const ALLOWED_STREAM_PROTOCOLS = new Set(['http:', 'https:']);

export const ALLOWED_PROXY_HOSTS = [
  'archive.org',
  'commons.wikimedia.org',
  'upload.wikimedia.org',
  'api.themoviedb.org',
  'image.tmdb.org',
];

export const ALLOWED_UPLOAD_VIDEO_EXTS = new Set(['.mp4', '.webm']);
export const ALLOWED_UPLOAD_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

export const ALLOWED_UPLOAD_MIMES = new Map([
  ['video/mp4', '.mp4'],
  ['video/webm', '.webm'],
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

export function isForbiddenHost(hostname) {
  const h = String(hostname || '').trim().toLowerCase();
  if (!h) return true;
  const bare = h.startsWith('[') && h.endsWith(']') ? h.slice(1, -1) : h;
  if (
    bare === 'localhost' ||
    bare === '127.0.0.1' ||
    bare === '0.0.0.0' ||
    bare === '::1' ||
    bare === '::' ||
    bare.startsWith('fc') ||
    bare.startsWith('fd') ||
    bare.startsWith('fe80:') ||
    bare.endsWith('.local') ||
    bare.endsWith('.internal') ||
    bare.endsWith('.localhost') ||
    bare.startsWith('10.') ||
    bare.startsWith('192.168.') ||
    bare.startsWith('169.254.') ||
    bare.startsWith('127.') ||
    bare.startsWith('0.') ||
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(bare) ||
    /^::ffff:(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/.test(bare)
  ) {
    return true;
  }
  return false;
}

export function isAllowedProxyHost(hostname) {
  const h = String(hostname || '').trim().toLowerCase();
  if (!h || isForbiddenHost(h)) return false;
  return ALLOWED_PROXY_HOSTS.some((allowed) => h === allowed || h.endsWith(`.${allowed}`));
}

export function validateExternalUrl(rawUrl, { allowRelativeMedia = false, allowedHostsOnly = false } = {}) {
  const value = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (!value) return { ok: false, error: 'URL is required' };

  if (allowRelativeMedia && value.startsWith('/api/cinema/media/')) {
    if (value.includes('..') || value.includes('\\')) {
      return { ok: false, error: 'Invalid media path' };
    }
    return { ok: true, url: value, isLocalMedia: true };
  }

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    return { ok: false, error: 'Invalid URL format' };
  }

  if (!ALLOWED_STREAM_PROTOCOLS.has(parsed.protocol)) {
    return { ok: false, error: 'Only http and https URLs are permitted' };
  }

  if (isForbiddenHost(parsed.hostname)) {
    return { ok: false, error: 'Internal, loopback, and private network hosts are blocked' };
  }

  if (allowedHostsOnly && !isAllowedProxyHost(parsed.hostname)) {
    return { ok: false, error: 'Host is not in the approved media provider list' };
  }

  return { ok: true, url: parsed.toString(), parsed };
}

export function stripHtml(input, maxLen = 600) {
  if (typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeText(input, maxLen = 200) {
  if (typeof input !== 'string') return '';
  return input.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function resolveSafeUploadPath(baseDir, filename) {
  if (typeof filename !== 'string' || !filename.trim()) return null;
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) return null;
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, filename);
  if (!resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

export function createRateLimiter({ windowMs = 60_000, max = 60 } = {}) {
  const hits = new Map();

  // Periodic cleanup to avoid unbounded memory growth
  const cleanup = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now - entry.start >= windowMs) {
        hits.delete(key);
      }
    }
  }, Math.max(windowMs, 30_000));
  if (typeof cleanup.unref === 'function') {
    cleanup.unref();
  }

  return function rateLimitMiddleware(req, res, next) {
    const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
      .split(',')[0]
      .trim();
    const now = Date.now();
    let entry = hits.get(ip);
    if (!entry || now - entry.start >= windowMs) {
      entry = { start: now, count: 0 };
      hits.set(ip, entry);
    }
    entry.count += 1;
    if (entry.count > max) {
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
      return;
    }
    next();
  };
}

export function createTtlCache({ ttlMs = 5 * 60_000, maxEntries = 200 } = {}) {
  const store = new Map();
  return {
    get(key) {
      const hit = store.get(key);
      if (!hit) return undefined;
      if (Date.now() - hit.at >= ttlMs) {
        store.delete(key);
        return undefined;
      }
      return hit.value;
    },
    set(key, value) {
      if (store.size >= maxEntries) {
        const oldestKey = store.keys().next().value;
        if (oldestKey !== undefined) store.delete(oldestKey);
      }
      store.set(key, { at: Date.now(), value });
    },
  };
}
