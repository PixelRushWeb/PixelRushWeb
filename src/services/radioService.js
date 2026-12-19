import { isStaticPagesHost } from '../utils/assetUrl.js';

export const DEFAULT_RADIO_CATEGORIES = [
  { id: 'hip-hop', label: 'Hip-Hop Radio', tag: 'hip hop', description: 'Non-stop hip-hop beats, classics & fresh cuts' },
  { id: 'rap', label: 'Rap Radio', tag: 'rap', description: 'Underground, boom-bap & modern rap streams' },
  { id: 'pop', label: 'Pop Radio', tag: 'pop', description: 'Upbeat chart pop & indie pop hits' },
  { id: 'edm', label: 'EDM Radio', tag: 'edm', description: 'House, trance, bass & festival electronics' },
  { id: 'rock', label: 'Rock Radio', tag: 'rock', description: 'Alternative, classic & indie rock stations' },
  { id: 'jazz', label: 'Jazz Radio', tag: 'jazz', description: 'Smooth jazz, bebop & midnight lounge' },
  { id: 'lofi', label: 'Lo-Fi Radio', tag: 'lofi', description: 'Chillhop beats for gaming, focus & study' },
  { id: 'country', label: 'Country Radio', tag: 'country', description: 'Modern & classic country stations' },
  { id: 'gaming', label: 'Gaming Radio', tag: 'chiptune', description: 'Chiptune, synthwave & game soundtrack streams' },
];

function safeHttps(url) {
  try {
    const parsed = new URL(String(url || ''));
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export async function fetchRadioStations({ tag = 'lofi', query = '', limit = 12 } = {}) {
  if (!isStaticPagesHost()) {
    try {
      const params = new URLSearchParams({ limit: String(limit) });
      if (tag) params.set('tag', tag);
      if (query?.trim()) params.set('q', query.trim());
      const res = await fetch(`/api/music/radio?${params.toString()}`);
      if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
        return await res.json();
      }
    } catch {
      // fall through to direct browser lookup
    }
  }

  // Direct CORS-friendly Radio Browser fallback for GitHub Pages static deployments
  const params = new URLSearchParams({
    limit: String(limit * 2),
    order: 'votes',
    reverse: 'true',
    hidebroken: 'true',
    is_https: 'true',
  });
  if (tag && tag !== 'all') params.set('tag', tag);
  if (query?.trim()) params.set('name', query.trim());

  const res = await fetch(`https://de1.api.radio-browser.info/json/stations/search?${params.toString()}`);
  if (!res.ok) throw new Error('Could not reach Radio Browser directory.');
  const rows = await res.json();
  const seen = new Set();
  const stations = (Array.isArray(rows) ? rows : [])
    .map((s) => {
      const streamUrl = safeHttps(s.url_resolved || s.url);
      if (!streamUrl || seen.has(streamUrl) || s.hls === 1) return null;
      seen.add(streamUrl);
      return {
        id: `radio-${s.stationuuid || streamUrl}`,
        name: String(s.name || 'Live Radio').slice(0, 80),
        streamUrl,
        artworkUrl: safeHttps(s.favicon),
        tags: String(s.tags || '').split(',').map((t) => t.trim()).filter(Boolean).slice(0, 4),
        country: String(s.country || '').slice(0, 40),
        codec: String(s.codec || '').slice(0, 12),
        bitrate: Number(s.bitrate || 0),
        homepage: safeHttps(s.homepage),
        votes: Number(s.votes || 0),
        source: 'radio',
        isLive: true,
      };
    })
    .filter(Boolean)
    .slice(0, limit);

  return { stations, categories: DEFAULT_RADIO_CATEGORIES };
}
