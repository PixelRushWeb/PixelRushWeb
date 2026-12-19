import type { GameCategory, GameEntry, NavSection, NewGameInput } from '../types';

export const GAME_CATEGORIES: GameCategory[] = ['Arcade', 'Puzzle', 'Classic', 'Skill'];

export const CATEGORY_FILTER_OPTIONS: Array<'All' | GameCategory> = [
  'All',
  ...GAME_CATEGORIES,
];

const ACCENT_BY_CATEGORY: Record<GameCategory, string> = {
  Arcade: '#E84C2B',
  Puzzle: '#D97706',
  Classic: '#1E3A34',
  Skill: '#0284C7',
};

export function validateGameUrl(raw: string): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Enter a game URL or iframe embed code.' };
  }

  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return { ok: false, error: 'Only https://, http://, or local /games/ paths are allowed.' };
  }

  if (trimmed.startsWith('/')) {
    if (trimmed.startsWith('//')) {
      return { ok: false, error: 'Use a full https:// URL or a single-slash local path.' };
    }
    return { ok: true, url: trimmed };
  }

  if (trimmed.startsWith('./')) {
    return { ok: true, url: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, error: 'Only https://, http://, or local /games/ paths are allowed.' };
    }
    return { ok: true, url: parsed.toString() };
  } catch {
    return { ok: false, error: 'Enter a valid URL (for example /games/snake.html or https://example.com/game).' };
  }
}

export function extractIframeSrc(input: string): { ok: true; src: string } | { ok: false; error: string } {
  const trimmed = input.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste an <iframe> snippet or a game URL.' };
  }

  if (/<iframe\b/i.test(trimmed)) {
    const srcMatch =
      trimmed.match(/\bsrc\s*=\s*"([^"]*)"/i) ||
      trimmed.match(/\bsrc\s*=\s*'([^']*)'/i) ||
      trimmed.match(/\bsrc\s*=\s*([^\s>]+)/i);

    if (!srcMatch || !srcMatch[1]) {
      return { ok: false, error: 'Could not find a src="..." attribute inside the <iframe> tag.' };
    }

    const validated = validateGameUrl(srcMatch[1]);
    if (!validated.ok) return validated;
    return { ok: true, src: validated.url };
  }

  const validated = validateGameUrl(trimmed);
  if (!validated.ok) return validated;
  return { ok: true, src: validated.url };
}

export function escapeAttr(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

export function buildIframeMarkup(title: string, src: string): string {
  const safeTitle = escapeAttr(title.trim() || 'Game');
  const safeSrc = escapeAttr(src.trim());
  return `<iframe src="${safeSrc}" title="${safeTitle}" width="100%" height="100%" frameborder="0" allowfullscreen></iframe>`;
}

export function resolveGameSrc(entry: Pick<GameEntry, 'src' | 'iframe'>): string | null {
  if (entry.src) {
    const direct = validateGameUrl(entry.src);
    if (direct.ok) return direct.url;
  }
  if (entry.iframe) {
    const parsed = extractIframeSrc(entry.iframe);
    if (parsed.ok) return parsed.src;
  }
  return null;
}

export function slugifyId(title: string, existingIds: Set<string>): string {
  const base =
    title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'custom-game';

  if (!existingIds.has(base)) return base;
  let n = 2;
  while (existingIds.has(`${base}-${n}`)) {
    n++;
  }
  return `${base}-${n}`;
}

export function validateNewGame(
  input: NewGameInput,
  existingIds: string[],
): { ok: true; game: GameEntry } | { ok: false; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const title = input.title.trim();
  const description = input.description.trim();
  const controls = input.controls.trim();

  if (title.length < 2) {
    errors.title = 'Enter a game title (at least 2 characters).';
  }
  if (!GAME_CATEGORIES.includes(input.category)) {
    errors.category = 'Choose a valid category.';
  }

  const parsedSrc = extractIframeSrc(input.iframeInput);
  if (!parsedSrc.ok) {
    errors.iframeInput = parsedSrc.error;
  }

  if (Object.keys(errors).length > 0 || !parsedSrc.ok) {
    return { ok: false, errors };
  }

  const id = slugifyId(title, new Set(existingIds));
  return {
    ok: true,
    game: {
      id,
      title,
      category: input.category,
      description: description || 'Custom game loaded via iframe embed.',
      controls: controls || 'See in-game controls',
      iframe: buildIframeMarkup(title, parsedSrc.src),
      src: parsedSrc.src,
      thumbnail: `svg:custom:${input.category.toLowerCase()}`,
      accent: ACCENT_BY_CATEGORY[input.category],
      author: input.author?.trim() || 'Custom Embed',
      featured: false,
      isCustom: true,
    },
  };
}

export function normalizeLoadedCatalog(raw: unknown): GameEntry[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const valid: GameEntry[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim() : '';
    const srcCandidate = typeof rec.src === 'string' ? rec.src : '';
    const iframeCandidate = typeof rec.iframe === 'string' ? rec.iframe : '';
    const resolved = resolveGameSrc({ src: srcCandidate, iframe: iframeCandidate });
    if (!title || !resolved) continue;

    const categoryRaw = typeof rec.category === 'string' ? rec.category : 'Arcade';
    const category: GameCategory = GAME_CATEGORIES.includes(categoryRaw as GameCategory)
      ? (categoryRaw as GameCategory)
      : 'Arcade';

    const rawId = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : slugifyId(title, seen);
    const id = seen.has(rawId) ? slugifyId(title, seen) : rawId;
    seen.add(id);

    valid.push({
      id,
      title,
      category,
      description:
        typeof rec.description === 'string' && rec.description.trim()
          ? rec.description.trim()
          : 'Playable iframe game entry.',
      controls:
        typeof rec.controls === 'string' && rec.controls.trim()
          ? rec.controls.trim()
          : 'Keyboard or mouse',
      iframe: iframeCandidate.trim() || buildIframeMarkup(title, resolved),
      src: resolved,
      thumbnail:
        typeof rec.thumbnail === 'string' && rec.thumbnail.trim()
          ? rec.thumbnail.trim()
          : `svg:custom:${category.toLowerCase()}`,
      accent:
        typeof rec.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(rec.accent.trim())
          ? rec.accent.trim()
          : ACCENT_BY_CATEGORY[category],
      author:
        typeof rec.author === 'string' && rec.author.trim() ? rec.author.trim() : 'Community',
      featured: Boolean(rec.featured),
      isCustom: Boolean(rec.isCustom),
    });
  }

  return valid;
}

export function filterGames(
  games: GameEntry[],
  options: {
    section: NavSection;
    category: 'All' | GameCategory;
    query: string;
    favoriteIds: string[];
    recentIds: string[];
  },
): GameEntry[] {
  const favSet = new Set(options.favoriteIds);
  let pool: GameEntry[];

  if (options.section === 'favorites') {
    pool = games.filter((g) => favSet.has(g.id));
  } else if (options.section === 'recent') {
    const byId = new Map(games.map((g) => [g.id, g]));
    pool = options.recentIds
      .map((id) => byId.get(id))
      .filter((g): g is GameEntry => Boolean(g));
  } else {
    pool = [...games];
  }

  if (options.category !== 'All') {
    pool = pool.filter((g) => g.category === options.category);
  }

  const q = options.query.trim().toLowerCase();
  if (q) {
    pool = pool.filter(
      (g) =>
        g.title.toLowerCase().includes(q) ||
        g.description.toLowerCase().includes(q) ||
        g.category.toLowerCase().includes(q) ||
        g.author.toLowerCase().includes(q),
    );
  }

  return pool;
}

export function formatExportJson(games: GameEntry[]): string {
  const cleaned = games.map(({ isCustom: _ignored, ...rest }) => rest);
  return JSON.stringify(cleaned, null, 2);
}

export function pushRecentId(current: string[], id: string, limit = 12): string[] {
  return [id, ...current.filter((item) => item !== id)].slice(0, limit);
}

export function toggleFavoriteId(current: string[], id: string): string[] {
  return current.includes(id) ? current.filter((item) => item !== id) : [id, ...current];
}
