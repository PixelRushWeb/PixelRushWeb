import { useState } from 'react';
import {
  Disc3,
  ExternalLink,
  Heart,
  Loader2,
  Music2,
  Play,
  Radio,
  Search,
  X,
} from 'lucide-react';
import { formatDuration } from '../../services/pixelRushMusicService.js';
import { safeSpotifyHref, searchSpotify } from '../../services/spotifyService.js';
import { searchJamendoTracks } from '../../services/jamendoService.js';
import { fetchRadioStations } from '../../services/radioService.js';
import { AlbumCard } from './AlbumCard.jsx';
import { ArtistCard } from './ArtistCard.jsx';
import { PlaylistCard } from './PlaylistCard.jsx';

const SOURCE_FILTERS = [
  { id: 'all', label: 'All Sources' },
  { id: 'pixelrush', label: 'PixelRush' },
  { id: 'spotify', label: 'Spotify' },
  { id: 'jamendo', label: 'Jamendo' },
  { id: 'radio', label: 'Radio' },
];

export function MusicSearch({
  localTracks = [],
  localPlaylists = [],
  likedTrackIds = [],
  spotifyStatus,
  onPlayTrack,
  onPlayRadio,
  onToggleLike,
  onOpenLocalPlaylist,
  onOpenSpotifyItem,
}) {
  const [query, setQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [spotifyResults, setSpotifyResults] = useState({ configured: false, tracks: [], artists: [], albums: [], playlists: [], message: '' });
  const [jamendoResults, setJamendoResults] = useState({ configured: false, tracks: [] });
  const [radioResults, setRadioResults] = useState([]);

  const runSearch = async (e) => {
    e?.preventDefault();
    const clean = query.trim();
    if (!clean) return;
    setLoading(true);
    setHasSearched(true);
    try {
      const [sp, jam, rad] = await Promise.all([
        sourceFilter === 'all' || sourceFilter === 'spotify'
          ? searchSpotify(clean, { limit: 10 }).catch(() => ({ configured: false, tracks: [], artists: [], albums: [], playlists: [] }))
          : Promise.resolve({ configured: Boolean(spotifyStatus?.configured), tracks: [], artists: [], albums: [], playlists: [] }),
        sourceFilter === 'all' || sourceFilter === 'jamendo'
          ? searchJamendoTracks({ query: clean, limit: 8 }).catch(() => ({ configured: false, tracks: [] }))
          : Promise.resolve({ configured: false, tracks: [] }),
        sourceFilter === 'all' || sourceFilter === 'radio'
          ? fetchRadioStations({ tag: 'all', query: clean, limit: 8 }).then((d) => d.stations || []).catch(() => [])
          : Promise.resolve([]),
      ]);
      setSpotifyResults(sp);
      setJamendoResults(jam);
      setRadioResults(rad);
    } finally {
      setLoading(false);
    }
  };

  const qLower = query.trim().toLowerCase();
  const matchedLocalTracks = (sourceFilter === 'all' || sourceFilter === 'pixelrush')
    ? localTracks.filter((t) =>
        !qLower ||
        t.title.toLowerCase().includes(qLower) ||
        t.artist.toLowerCase().includes(qLower) ||
        (t.album || '').toLowerCase().includes(qLower) ||
        (t.genre || '').toLowerCase().includes(qLower),
      )
    : [];

  const matchedLocalPlaylists = (sourceFilter === 'all' || sourceFilter === 'pixelrush')
    ? localPlaylists.filter((p) => !qLower || p.name.toLowerCase().includes(qLower))
    : [];

  return (
    <div className="space-y-6">
      <form onSubmit={runSearch} className="space-y-3">
        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search songs, artists, albums, playlists, Spotify, or live radio..."
              aria-label="Unified music search"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-3 pl-10 pr-9 text-sm text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setHasSearched(false);
                  setSpotifyResults({ configured: false, tracks: [], artists: [], albums: [], playlists: [], message: '' });
                  setJamendoResults({ configured: false, tracks: [] });
                  setRadioResults([]);
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={loading}
            className="pr-glow-btn rounded-xl px-6 py-3 text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SOURCE_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setSourceFilter(f.id)}
              className={`rounded-lg border px-3 py-1 text-xs font-semibold cursor-pointer ${
                sourceFilter === f.id
                  ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)]/15 text-[var(--accent-secondary)]'
                  : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </form>

      {loading && (
        <div className="flex items-center gap-2 py-8 text-sm text-[var(--text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-secondary)]" />
          Searching across connected catalogs...
        </div>
      )}

      {/* PixelRush Library Tracks */}
      {matchedLocalTracks.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <span className="rounded bg-[var(--accent-secondary)] px-1.5 py-0.5 text-[10px] font-extrabold text-black">
              PixelRush
            </span>
            Songs ({matchedLocalTracks.length})
          </h3>
          <div className="space-y-1.5">
            {matchedLocalTracks.map((trk) => {
              const liked = likedTrackIds.includes(trk.id);
              return (
                <div
                  key={trk.id}
                  className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 hover:border-[var(--accent-secondary)]/60"
                >
                  <button
                    type="button"
                    onClick={() => onPlayTrack?.(trk, matchedLocalTracks)}
                    className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-black cursor-pointer group"
                    aria-label={`Play ${trk.title}`}
                  >
                    {trk.artworkUrl ? (
                      <img src={trk.artworkUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                    ) : (
                      <Music2 className="h-5 w-5 m-auto text-[var(--text-muted)]" />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100">
                      <Play className="h-4 w-4 fill-white text-white" />
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-[var(--text-primary)]">{trk.title}</div>
                    <div className="truncate text-[11px] text-[var(--text-muted)]">
                      {trk.artist}{trk.album ? ` · ${trk.album}` : ''} · {trk.license}
                    </div>
                  </div>
                  <span className="hidden sm:inline font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    {formatDuration(trk.durationSec)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onToggleLike?.(trk.id)}
                    aria-label={liked ? 'Unlike' : 'Like'}
                    className={`p-1.5 cursor-pointer ${liked ? 'text-rose-400' : 'text-[var(--text-muted)] hover:text-rose-400'}`}
                  >
                    <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* PixelRush Playlists */}
      {matchedLocalPlaylists.length > 0 && hasSearched && (
        <section className="space-y-3">
          <h3 className="font-display text-base font-bold text-[var(--text-primary)]">PixelRush Playlists</h3>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {matchedLocalPlaylists.map((pl) => (
              <PlaylistCard key={pl.id} playlist={pl} onOpen={onOpenLocalPlaylist} />
            ))}
          </div>
        </section>
      )}

      {/* Spotify Results */}
      {hasSearched && (sourceFilter === 'all' || sourceFilter === 'spotify') && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
              <span className="rounded bg-[#1DB954] px-1.5 py-0.5 text-[10px] font-extrabold text-black">
                Spotify
              </span>
              Catalog Results
            </h3>
          </div>

          {spotifyResults.message && spotifyResults.tracks.length === 0 && (
            <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-muted)]">
              {spotifyResults.message}
            </p>
          )}

          {spotifyResults.tracks?.length > 0 && (
            <div className="space-y-1.5">
              {spotifyResults.tracks.map((trk) => (
                <div
                  key={trk.id}
                  className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 hover:border-[#1DB954]/60"
                >
                  <button
                    type="button"
                    onClick={() => onOpenSpotifyItem?.(trk)}
                    className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-black cursor-pointer group"
                    aria-label={`Open Spotify embed for ${trk.title}`}
                  >
                    {trk.artworkUrl ? (
                      <img src={trk.artworkUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                    ) : (
                      <Disc3 className="h-5 w-5 m-auto text-[#1DB954]" />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100">
                      <Play className="h-4 w-4 fill-white text-white" />
                    </span>
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold text-[var(--text-primary)]">{trk.title}</div>
                    <div className="truncate text-[11px] text-[var(--text-muted)]">
                      {trk.artist}{trk.album ? ` · ${trk.album}` : ''}
                    </div>
                  </div>
                  <span className="hidden sm:inline font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                    {formatDuration(trk.durationSec)}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenSpotifyItem?.(trk)}
                    className="rounded-lg bg-[#1DB954]/15 border border-[#1DB954]/40 px-2.5 py-1 text-[11px] font-bold text-[#1DB954] hover:bg-[#1DB954] hover:text-black cursor-pointer"
                  >
                    Play Embed
                  </button>
                  {safeSpotifyHref(trk.openUrl) && (
                    <a
                      href={safeSpotifyHref(trk.openUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Open ${trk.title} on Spotify`}
                      className="p-1 text-[var(--text-muted)] hover:text-[#1DB954]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}

          {spotifyResults.artists?.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-bold text-[var(--text-secondary)]">Spotify Artists</h4>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {spotifyResults.artists.slice(0, 4).map((a) => (
                  <ArtistCard key={a.id} artist={a} onSelect={onOpenSpotifyItem} />
                ))}
              </div>
            </div>
          )}

          {spotifyResults.albums?.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-bold text-[var(--text-secondary)]">Spotify Albums</h4>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {spotifyResults.albums.slice(0, 4).map((al) => (
                  <AlbumCard key={al.id} album={al} onOpen={onOpenSpotifyItem} onPlay={onOpenSpotifyItem} />
                ))}
              </div>
            </div>
          )}

          {spotifyResults.playlists?.length > 0 && (
            <div>
              <h4 className="mb-2 text-xs font-bold text-[var(--text-secondary)]">Spotify Playlists</h4>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {spotifyResults.playlists.slice(0, 4).map((pl) => (
                  <PlaylistCard key={pl.id} playlist={pl} onOpen={onOpenSpotifyItem} onPlay={onOpenSpotifyItem} />
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Jamendo Tracks */}
      {jamendoResults.tracks?.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <span className="rounded bg-emerald-400 px-1.5 py-0.5 text-[10px] font-extrabold text-black">
              Jamendo
            </span>
            Licensed CC Tracks
          </h3>
          <div className="space-y-1.5">
            {jamendoResults.tracks.map((trk) => (
              <div key={trk.id} className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2">
                <button
                  type="button"
                  onClick={() => onPlayTrack?.(trk, jamendoResults.tracks)}
                  className="h-9 w-9 shrink-0 rounded-full bg-emerald-500 text-black flex items-center justify-center cursor-pointer"
                  aria-label={`Play ${trk.title}`}
                >
                  <Play className="h-4 w-4 fill-black ml-0.5" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-[var(--text-primary)]">{trk.title}</div>
                  <div className="truncate text-[11px] text-[var(--text-muted)]">{trk.artist} · {trk.license}</div>
                </div>
                <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                  {formatDuration(trk.durationSec)}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Live Radio */}
      {radioResults.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-display text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded bg-rose-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
              <Radio className="h-2.5 w-2.5" /> LIVE
            </span>
            Radio Stations
          </h3>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {radioResults.map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => onPlayRadio?.(st)}
                className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3 text-left hover:border-rose-500/60 cursor-pointer"
              >
                <Radio className="h-5 w-5 text-rose-400 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-[var(--text-primary)]">{st.name}</div>
                  <div className="truncate text-[11px] text-[var(--text-muted)]">
                    {[st.country, st.codec].filter(Boolean).join(' · ') || 'LIVE stream'}
                  </div>
                </div>
                <Play className="h-4 w-4 text-rose-400 shrink-0" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
