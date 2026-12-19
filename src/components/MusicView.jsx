import { useEffect, useState } from 'react';
import {
  Check,
  Edit3,
  Heart,
  Loader2,
  Music2,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { useMusicPlayer } from '../hooks/useMusicPlayer.js';
import { useSpotify } from '../hooks/useSpotify.js';
import { fetchMusicLibrary, formatDuration } from '../services/pixelRushMusicService.js';
import { MusicSidebar } from './music/MusicSidebar.jsx';
import { MusicHome } from './music/MusicHome.jsx';
import { MusicSearch } from './music/MusicSearch.jsx';
import { MusicQueue } from './music/MusicQueue.jsx';
import { RadioPlayer } from './music/RadioPlayer.jsx';
import { SpotifyConnect } from './music/SpotifyConnect.jsx';
import { SpotifyEmbed } from './music/SpotifyEmbed.jsx';
import { PlaylistCard } from './music/PlaylistCard.jsx';

export function MusicView({ library }) {
  const player = useMusicPlayer();
  const spotify = useSpotify();

  const [activeTab, setActiveTab] = useState('home'); // home | search | library | made-for-you | liked | recent | radio | playlists
  const [tracks, setTracks] = useState([]);
  const [curatedPlaylists, setCuratedPlaylists] = useState([]);
  const [radioCategories, setRadioCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Playlist view / editing
  const [activePlaylistId, setActivePlaylistId] = useState(null);
  const [newPlName, setNewPlName] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [renamingId, setRenamingId] = useState(null);
  const [renameDraft, setRenameDraft] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchMusicLibrary()
      .then((data) => {
        if (cancelled) return;
        setTracks(Array.isArray(data.tracks) ? data.tracks : []);
        setCuratedPlaylists(Array.isArray(data.curatedPlaylists) ? data.curatedPlaylists : []);
        setRadioCategories(Array.isArray(data.radioCategories) ? data.radioCategories : []);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Could not load music library.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const openSpotifyItem = (item) => {
    player.playTrack({ ...item, source: 'spotify' });
  };

  const handleCreatePlaylist = (e) => {
    e.preventDefault();
    const created = library.createPlaylist(newPlName);
    if (created) {
      setNewPlName('');
      setShowCreateForm(false);
      setActiveTab('playlists');
      setActivePlaylistId(created.id);
    }
  };

  const allLocalPlaylists = [...library.playlists, ...curatedPlaylists];
  const selectedPlaylist = allLocalPlaylists.find((p) => p.id === activePlaylistId) || null;
  const isUserPlaylist = Boolean(selectedPlaylist && library.playlists.some((p) => p.id === selectedPlaylist.id));

  const renderTrackList = (list, { allowRemoveFromPlaylistId = null } = {}) => {
    if (list.length === 0) {
      return (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-muted)]">
          No tracks here yet. Browse Home or Search to discover music.
        </div>
      );
    }
    return (
      <div className="space-y-1.5">
        {list.map((trk) => {
          const liked = library.likedTrackIds.includes(trk.id);
          const isCurrent = player.currentTrack?.id === trk.id;
          return (
            <div
              key={trk.id}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-colors ${
                isCurrent
                  ? 'border-[var(--accent-holly)]/60 bg-[var(--accent-holly)]/10'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-secondary)]/60'
              }`}
            >
              <button
                type="button"
                onClick={() => player.playTrack(trk, list)}
                aria-label={`Play ${trk.title}`}
                className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-black cursor-pointer group"
              >
                {trk.artworkUrl ? (
                  <img src={trk.artworkUrl} alt="" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
                ) : (
                  <Music2 className="h-5 w-5 m-auto text-[var(--text-muted)]" />
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover:opacity-100">
                  <Play className="h-4 w-4 fill-white text-white ml-0.5" />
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
                onClick={() => library.toggleLikeTrack(trk.id)}
                aria-label={liked ? `Unlike ${trk.title}` : `Like ${trk.title}`}
                className={`p-1.5 cursor-pointer ${liked ? 'text-rose-400' : 'text-[var(--text-muted)] hover:text-rose-400'}`}
              >
                <Heart className={`h-4 w-4 ${liked ? 'fill-current' : ''}`} />
              </button>

              {allowRemoveFromPlaylistId && (
                <button
                  type="button"
                  onClick={() => library.removeTrackFromPlaylist(allowRemoveFromPlaylistId, trk.id)}
                  aria-label={`Remove ${trk.title} from playlist`}
                  className="p-1.5 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const likedTracks = library.likedTrackIds.map((id) => tracks.find((t) => t.id === id)).filter(Boolean);
  const recentTrackItems = library.recentlyPlayed.map((r) => tracks.find((t) => t.id === r.id)).filter(Boolean);

  return (
    <section className="mx-auto max-w-[1560px] px-3 py-5 sm:px-6 pb-28">
      <div className="flex flex-col gap-5 lg:flex-row">
        {/* LEFT SIDEBAR */}
        <MusicSidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            setActivePlaylistId(null);
          }}
          likedCount={library.likedTrackIds.length}
          playlists={library.playlists}
          activePlaylistId={activePlaylistId}
          onSelectPlaylist={(id) => {
            setActivePlaylistId(id);
            setActiveTab('playlists');
          }}
          onCreatePlaylistClick={() => {
            setActiveTab('playlists');
            setActivePlaylistId(null);
            setShowCreateForm(true);
          }}
          spotify={spotify}
        />

        {/* CENTER MAIN CONTENT */}
        <div className="min-w-0 flex-1 space-y-6">
          {/* Official Spotify Embed Drawer (shown whenever user opens a Spotify track, album, or playlist) */}
          {player.activeSpotifyItem && (
            <SpotifyEmbed
              item={player.activeSpotifyItem}
              onClose={() => player.setActiveSpotifyItem(null)}
              sdkReady={spotify.sdkReady}
              onPlayViaSdk={spotify.playSpotifyUriViaSdk}
            />
          )}

          {loading ? (
            <div className="flex items-center gap-2 py-12 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--accent-secondary)]" />
              Loading PixelRush Music...
            </div>
          ) : error ? (
            <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
              {error}
            </p>
          ) : selectedPlaylist ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                <div className="min-w-0 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-secondary)]">
                    {isUserPlaylist ? 'My Playlist' : 'Curated Playlist'}
                  </span>
                  {renamingId === selectedPlaylist.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        library.renamePlaylist(selectedPlaylist.id, renameDraft);
                        setRenamingId(null);
                      }}
                      className="flex items-center gap-2"
                    >
                      <input
                        type="text"
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm font-bold text-white"
                      />
                      <button type="submit" className="rounded-lg bg-[var(--accent-holly)] p-1.5 text-black cursor-pointer">
                        <Check className="h-4 w-4" />
                      </button>
                    </form>
                  ) : (
                    <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] truncate">
                      {selectedPlaylist.name}
                    </h2>
                  )}
                  <p className="text-xs text-[var(--text-muted)]">
                    {selectedPlaylist.description || `${selectedPlaylist.trackIds?.length || 0} tracks`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const list = (selectedPlaylist.trackIds || []).map((id) => tracks.find((t) => t.id === id)).filter(Boolean);
                      if (list[0]) player.playTrack(list[0], list);
                    }}
                    className="pr-glow-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" /> Play All
                  </button>
                  {isUserPlaylist && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingId(selectedPlaylist.id);
                          setRenameDraft(selectedPlaylist.name);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)] hover:text-white cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          library.deletePlaylist(selectedPlaylist.id);
                          setActivePlaylistId(null);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </button>
                    </>
                  )}
                </div>
              </div>

              {renderTrackList(
                (selectedPlaylist.trackIds || []).map((id) => tracks.find((t) => t.id === id)).filter(Boolean),
                { allowRemoveFromPlaylistId: isUserPlaylist ? selectedPlaylist.id : null },
              )}

              {isUserPlaylist && (
                <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <h3 className="text-xs font-bold text-[var(--text-primary)]">Add PixelRush tracks to this playlist</h3>
                  <div className="max-h-56 space-y-1 overflow-y-auto pr-1">
                    {tracks
                      .filter((t) => !(selectedPlaylist.trackIds || []).includes(t.id))
                      .map((t) => (
                        <div key={t.id} className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-canvas)] px-3 py-1.5 text-xs">
                          <span className="truncate text-[var(--text-secondary)]">
                            <strong className="text-[var(--text-primary)]">{t.title}</strong> · {t.artist}
                          </span>
                          <button
                            type="button"
                            onClick={() => library.addTrackToPlaylist(selectedPlaylist.id, t.id)}
                            className="inline-flex items-center gap-1 rounded bg-[var(--accent-secondary)] px-2 py-0.5 text-[10px] font-bold text-black cursor-pointer shrink-0"
                          >
                            <Plus className="h-3 w-3" /> Add
                          </button>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'home' ? (
            <div className="space-y-6">
              <SpotifyConnect
                status={spotify.status}
                connecting={spotify.connecting}
                authError={spotify.authError}
                sdkReady={spotify.sdkReady}
                sdkError={spotify.sdkError}
                onConnect={spotify.connect}
                onDisconnect={spotify.disconnect}
              />
              <MusicHome
                tracks={tracks}
                curatedPlaylists={curatedPlaylists}
                spotifyAlbums={spotify.featuredAlbums}
                recentlyPlayed={library.recentlyPlayed}
                likedTrackIds={library.likedTrackIds}
                userPlaylists={library.playlists}
                onPlayTrack={(t, q) => player.playTrack(t, q)}
                onToggleLike={library.toggleLikeTrack}
                onAddToQueue={player.addToQueue}
                onAddTrackToPlaylist={library.addTrackToPlaylist}
                onOpenLocalPlaylist={(pl) => {
                  setActivePlaylistId(pl.id);
                  setActiveTab('playlists');
                }}
                onOpenSpotifyItem={openSpotifyItem}
              />
            </div>
          ) : activeTab === 'search' ? (
            <MusicSearch
              localTracks={tracks}
              localPlaylists={allLocalPlaylists}
              likedTrackIds={library.likedTrackIds}
              spotifyStatus={spotify.status}
              onPlayTrack={(t, q) => player.playTrack(t, q)}
              onPlayRadio={player.playRadioStation}
              onToggleLike={library.toggleLikeTrack}
              onOpenLocalPlaylist={(pl) => {
                setActivePlaylistId(pl.id);
                setActiveTab('playlists');
              }}
              onOpenSpotifyItem={openSpotifyItem}
            />
          ) : activeTab === 'radio' ? (
            <RadioPlayer
              categories={radioCategories.length > 0 ? radioCategories : undefined}
              currentTrack={player.currentTrack}
              isPlaying={player.isPlaying}
              favoriteRadioIds={library.favoriteRadioIds}
              onPlayStation={player.playRadioStation}
              onTogglePlayPause={player.togglePlayPause}
              onToggleFavoriteRadio={library.toggleFavoriteRadio}
            />
          ) : activeTab === 'liked' ? (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
                Liked Songs ({likedTracks.length})
              </h2>
              {renderTrackList(likedTracks)}
            </div>
          ) : activeTab === 'recent' ? (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
                Recently Played
              </h2>
              {renderTrackList(recentTrackItems)}
            </div>
          ) : activeTab === 'made-for-you' ? (
            <div className="space-y-4">
              <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">Made For You</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {curatedPlaylists.map((pl) => (
                  <PlaylistCard
                    key={pl.id}
                    playlist={pl}
                    onOpen={(p) => {
                      setActivePlaylistId(p.id);
                      setActiveTab('playlists');
                    }}
                    onPlay={(p) => {
                      const list = (p.trackIds || []).map((id) => tracks.find((t) => t.id === id)).filter(Boolean);
                      if (list[0]) player.playTrack(list[0], list);
                    }}
                  />
                ))}
              </div>
            </div>
          ) : (
            /* Your Library / My Playlists */
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
                  {activeTab === 'library' ? 'Your Library' : 'My Playlists'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowCreateForm((v) => !v)}
                  className="pr-glow-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Plus className="h-4 w-4" /> New Playlist
                </button>
              </div>

              {showCreateForm && (
                <form onSubmit={handleCreatePlaylist} className="flex gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
                  <input
                    type="text"
                    required
                    value={newPlName}
                    onChange={(e) => setNewPlName(e.target.value)}
                    placeholder="Playlist name..."
                    className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-white"
                  />
                  <button type="submit" className="pr-glow-btn rounded-lg px-4 py-2 text-xs font-bold cursor-pointer">
                    Create
                  </button>
                </form>
              )}

              {library.playlists.length > 0 ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {library.playlists.map((pl) => (
                    <PlaylistCard
                      key={pl.id}
                      playlist={pl}
                      onOpen={(p) => setActivePlaylistId(p.id)}
                      onPlay={(p) => {
                        const list = (p.trackIds || []).map((id) => tracks.find((t) => t.id === id)).filter(Boolean);
                        if (list[0]) player.playTrack(list[0], list);
                      }}
                    />
                  ))}
                </div>
              ) : (
                <p className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-xs text-[var(--text-muted)]">
                  Create your first custom playlist above to save your favorite PixelRush tracks.
                </p>
              )}

              {spotify.userPlaylists.length > 0 && (
                <section className="space-y-3">
                  <h3 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <span className="rounded bg-[#1DB954] px-1.5 py-0.5 text-[10px] font-extrabold text-black">Spotify</span>
                    Your Spotify Playlists
                  </h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    {spotify.userPlaylists.map((pl) => (
                      <PlaylistCard
                        key={pl.id}
                        playlist={pl}
                        onOpen={openSpotifyItem}
                        onPlay={openSpotifyItem}
                      />
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>

        {/* RIGHT SIDEBAR: Now Playing, Queue, Artist Info */}
        <aside className="hidden xl:flex w-72 shrink-0 flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 h-fit sticky top-20">
          {player.currentTrack && (
            <div className="space-y-3 pb-4 border-b border-[var(--border-subtle)]">
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Now Playing
              </div>
              <div className="overflow-hidden rounded-xl bg-black aspect-square border border-[var(--border-subtle)]">
                {player.currentTrack.artworkUrl ? (
                  <img
                    src={player.currentTrack.artworkUrl}
                    alt={player.currentTrack.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-[var(--accent-secondary)]">
                    <Music2 className="h-12 w-12" />
                  </div>
                )}
              </div>
              <div>
                <div className="truncate font-display text-sm font-bold text-[var(--text-primary)]">
                  {player.currentTrack.title}
                </div>
                <div className="truncate text-xs text-[var(--text-muted)]">
                  {player.currentTrack.artist}
                </div>
                {player.currentTrack.license && (
                  <div className="mt-1 text-[10px] text-[var(--text-muted)]">
                    {player.currentTrack.origin || 'PixelRush'} · {player.currentTrack.license}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="max-h-96 overflow-hidden flex flex-col">
            <MusicQueue
              queue={player.queue}
              currentIndex={player.currentIndex}
              isPlaying={player.isPlaying}
              onSelectTrack={(item, q) => player.playTrack(item, q)}
              onRemove={player.removeFromQueue}
              onMove={player.moveQueueItem}
              onClear={player.clearQueue}
            />
          </div>
        </aside>
      </div>
    </section>
  );
}
