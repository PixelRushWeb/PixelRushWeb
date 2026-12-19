import { isStaticPagesHost } from '../utils/assetUrl.js';

export async function searchJamendoTracks({ query = '', genre = '', limit = 12 } = {}) {
  if (isStaticPagesHost()) {
    return { configured: false, tracks: [] };
  }
  const params = new URLSearchParams({ limit: String(limit) });
  if (query?.trim()) params.set('q', query.trim());
  if (genre && genre !== 'All') params.set('genre', genre);
  const res = await fetch(`/api/music/jamendo/search?${params.toString()}`).catch(() => null);
  if (!res) return { configured: false, tracks: [] };
  return res.json().catch(() => ({ configured: false, tracks: [] }));
}
