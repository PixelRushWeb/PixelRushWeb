/**
 * Resolves static/public URLs (e.g. "/games.json", "/games/snake.html",
 * "/src/assets/images/...") relative to the configured Vite base path so
 * PixelRush works both at "/" in local/AI Studio dev and at "/PixelRushWeb/"
 * on GitHub Pages.
 */
export function getBaseUrl() {
  const raw =
    typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL
      ? String(import.meta.env.BASE_URL)
      : '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export function resolveAppUrl(url) {
  if (!url || typeof url !== 'string') return url;
  const trimmed = url.trim();
  if (
    !trimmed ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:') ||
    trimmed.startsWith('svg:') ||
    trimmed.startsWith('#')
  ) {
    return trimmed;
  }

  const base = getBaseUrl();
  if (base !== '/' && trimmed.startsWith(base)) {
    return trimmed;
  }

  const cleaned = trimmed.replace(/^(\.\/|\/)+/, '');
  return `${base}${cleaned}`;
}

export function isStaticPagesHost() {
  if (typeof window === 'undefined') return false;
  return /\.github\.io$/i.test(window.location.hostname || '');
}
