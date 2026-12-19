import { Heart, Music2, Play, Plus } from 'lucide-react';
import { formatDuration } from '../../services/pixelRushMusicService.js';
import { AlbumCard } from './AlbumCard.jsx';
import { ArtistCard } from './ArtistCard.jsx';
import { PlaylistCard } from './PlaylistCard.jsx';

const HOME_GENRES = ['Hip-Hop', 'Rap', 'Pop', 'EDM', 'R&B', 'Gaming Music', 'Lo-Fi'];

export function MusicHome({
  tracks = [],
  curatedPlaylists = [],
  spotifyAlbums = [],
  recentlyPlayed = [],
  likedTrackIds = [],
  userPlaylists = [],
  onPlayTrack,
  onToggleLike,
  onAddToQueue,
  onAddTrackToPlaylist,
  onOpenLocalPlaylist,
  onOpenSpotifyItem,
  onSelectArtist,
}) {
  // Derive unique albums and artists from real verified tracks
  const albumMap = new Map();
  const artistMap = new Map();
  for (const t of tracks) {
    const albumKey = `${t.album || t.title}::${t.artist}`;
    if (!albumMap.has(albumKey)) {
      albumMap.set(albumKey, {
        id: `alb-${t.id}`,
        name: t.album || t.title,
        artist: t.artist,
        releaseDate: t.releaseDate,
        artworkUrl: t.artworkUrl,
        source: t.source,
        firstTrack: t,
      });
    }
    const artistKey = t.artist || 'Unknown';
    if (!artistMap.has(artistKey)) {
      artistMap.set(artistKey, {
        id: `art-${artistKey}`,
        name: artistKey,
        artworkUrl: t.artworkUrl,
        trackCount: 1,
        source: t.source,
        firstTrack: t,
      });
    } else {
      artistMap.get(artistKey).trackCount += 1;
    }
  }

  const albums = [...albumMap.values()];
  const artists = [...artistMap.values()];
  const trending = tracks.filter((t) => t.trending).slice(0, 8);
  const newReleases = [...tracks]
    .sort((a, b) => String(b.releaseDate || '').localeCompare(String(a.releaseDate || '')))
    .slice(0, 6);

  const renderTrackRow = (trk, list) => {
    const liked = likedTrackIds.includes(trk.id);
    return (
      <div
        key={trk.id}
        className="group flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2.5 transition-colors hover:border-[var(--accent-secondary)]/60 hover:bg-[var(--bg-elevated)]"
      >
        <button
          type="button"
          onClick={() => onPlayTrack?.(trk, list)}
          className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-black cursor-pointer"
          aria-label={`Play ${trk.title}`}
        >
          {trk.artworkUrl ? (
            <img src={trk.artworkUrl} alt="" loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
          ) : (
            <Music2 className="h-5 w-5 m-auto text-[var(--text-muted)]" />
          )}
          <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition-opacity group-hover:opacity-100">
            <Play className="h-4 w-4 fill-white text-white ml-0.5" />
          </span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate text-sm font-bold text-[var(--text-primary)]">{trk.title}</span>
            <span className="hidden sm:inline shrink-0 rounded bg-[var(--accent-secondary)]/15 px-1.5 py-0.5 text-[9px] font-bold text-[var(--accent-secondary)]">
              {trk.genre}
            </span>
          </div>
          <div className="truncate text-xs text-[var(--text-muted)]">
            {trk.artist}{trk.license ? ` · ${trk.license}` : ''}
          </div>
        </div>

        <span className="hidden md:inline font-mono text-xs text-[var(--text-muted)] tabular-nums">
          {formatDuration(trk.durationSec)}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onToggleLike?.(trk.id)}
            aria-label={liked ? `Unlike ${trk.title}` : `Like ${trk.title}`}
            className={`p-1.5 cursor-pointer ${liked ? 'text-rose-400' : 'text-[var(--text-muted)] hover:text-rose-400'}`}
          >
            <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => onAddToQueue?.(trk)}
            aria-label={`Queue ${trk.title}`}
            title="Add to queue"
            className="p-1.5 text-[var(--text-muted)] hover:text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" />
          </button>
          {userPlaylists.length > 0 && (
            <select
              aria-label={`Add ${trk.title} to playlist`}
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  onAddTrackToPlaylist?.(e.target.value, trk.id);
                  e.target.value = '';
                }
              }}
              className="hidden sm:block max-w-[110px] rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-1 text-[10px] text-[var(--text-secondary)] cursor-pointer"
            >
              <option value="">+ Playlist</option>
              {userPlaylists.map((pl) => (
                <option key={pl.id} value={pl.id}>{pl.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-gradient-to-br from-[#0f2e22] via-[var(--bg-surface)] to-[#2a120f] p-6 sm:p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
          Dual Music Platform
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--text-primary)]">
          Welcome to PixelRush Music
        </h1>
        <p className="mt-2 max-w-[62ch] text-sm text-[var(--text-secondary)]">
          Stream verified Creative Commons tracks and live HTTPS radio directly inside PixelRush, or connect Spotify for official catalog search, playlists, and embeds.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {tracks[0] && (
            <button
              type="button"
              onClick={() => onPlayTrack?.(tracks[0], tracks)}
              className="pr-glow-btn inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Play Featured
            </button>
          )}
        </div>
      </div>

      {/* Recently Played */}
      {recentlyPlayed.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Recently Played</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {recentlyPlayed.slice(0, 4).map((item) => {
              const found = tracks.find((t) => t.id === item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => (found ? onPlayTrack?.(found, tracks) : null)}
                  className="flex items-center gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 text-left hover:border-[var(--accent-secondary)]/60 cursor-pointer"
                >
                  {item.artworkUrl ? (
                    <img src={item.artworkUrl} alt="" referrerPolicy="no-referrer" className="h-11 w-11 rounded-lg object-cover shrink-0 bg-black" />
                  ) : (
                    <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--bg-canvas)] text-[var(--text-muted)] shrink-0">
                      <Music2 className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[var(--text-primary)]">{item.title}</div>
                    <div className="truncate text-[10px] text-[var(--text-muted)]">{item.artist}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Trending Songs */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Trending Songs</h2>
        <div className="space-y-2">
          {(trending.length > 0 ? trending : tracks.slice(0, 6)).map((t) => renderTrackRow(t, tracks))}
        </div>
      </section>

      {/* Curated Playlists */}
      {curatedPlaylists.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Made For You</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {curatedPlaylists.map((pl) => (
              <PlaylistCard
                key={pl.id}
                playlist={pl}
                onOpen={onOpenLocalPlaylist}
                onPlay={(p) => {
                  const plTracks = (p.trackIds || []).map((id) => tracks.find((t) => t.id === id)).filter(Boolean);
                  if (plTracks[0]) onPlayTrack?.(plTracks[0], plTracks);
                }}
              />
            ))}
          </div>
        </section>
      )}

      {/* Popular Artists */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Popular Artists</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {artists.slice(0, 6).map((a) => (
            <ArtistCard
              key={a.id}
              artist={a}
              onSelect={(art) => (onSelectArtist ? onSelectArtist(art) : art.firstTrack && onPlayTrack?.(art.firstTrack, tracks))}
            />
          ))}
        </div>
      </section>

      {/* Spotify New Releases (when connected/configured) */}
      {spotifyAlbums.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
            <span className="rounded bg-[#1DB954] px-2 py-0.5 text-xs font-extrabold text-black">Spotify</span>
            New Releases
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {spotifyAlbums.slice(0, 5).map((al) => (
              <AlbumCard key={al.id} album={al} onOpen={onOpenSpotifyItem} onPlay={onOpenSpotifyItem} />
            ))}
          </div>
        </section>
      )}

      {/* PixelRush New Releases / Recommended Albums */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">New Releases &amp; Recommended Albums</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {(newReleases.length > 0 ? albums : albums).slice(0, 8).map((alb) => (
            <AlbumCard
              key={alb.id}
              album={alb}
              onOpen={(a) => a.firstTrack && onPlayTrack?.(a.firstTrack, tracks)}
              onPlay={(a) => a.firstTrack && onPlayTrack?.(a.firstTrack, tracks)}
            />
          ))}
        </div>
      </section>

      {/* Genre Shelves */}
      {HOME_GENRES.map((genre) => {
        const gTracks = tracks.filter((t) => (t.genre || '').toLowerCase() === genre.toLowerCase());
        if (gTracks.length === 0) return null;
        return (
          <section key={genre} className="space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">{genre}</h2>
            <div className="space-y-2">{gTracks.map((t) => renderTrackRow(t, gTracks))}</div>
          </section>
        );
      })}
    </div>
  );
}
