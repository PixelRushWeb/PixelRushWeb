import {
  Clock,
  Compass,
  Heart,
  Home,
  Library,
  ListMusic,
  Plus,
  Radio,
  Search,
  Sparkles,
} from 'lucide-react';
import { SpotifyConnect } from './SpotifyConnect.jsx';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'search', label: 'Search', icon: Search },
  { id: 'library', label: 'Your Library', icon: Library },
  { id: 'made-for-you', label: 'Made For You', icon: Sparkles },
  { id: 'liked', label: 'Liked Songs', icon: Heart },
  { id: 'recent', label: 'Recently Played', icon: Clock },
  { id: 'radio', label: 'Radio', icon: Radio },
  { id: 'playlists', label: 'My Playlists', icon: ListMusic },
];

export function MusicSidebar({
  activeTab,
  onSelectTab,
  likedCount = 0,
  playlists = [],
  activePlaylistId = null,
  onSelectPlaylist,
  onCreatePlaylistClick,
  spotify,
}) {
  return (
    <aside className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-3.5 lg:w-60 lg:shrink-0">
      <div className="flex items-center gap-2 px-2 pt-1">
        <Compass className="h-5 w-5 text-[var(--accent-secondary)]" />
        <span className="font-display text-sm font-extrabold tracking-tight text-[var(--text-primary)]">
          PixelRush Music
        </span>
      </div>

      <nav aria-label="Music navigation" className="grid grid-cols-2 gap-1 sm:grid-cols-4 lg:grid-cols-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id && !activePlaylistId;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--bg-elevated)] text-[var(--accent-secondary)] border border-[var(--accent-secondary)]/40'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/60 hover:text-[var(--text-primary)] border border-transparent'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'liked' && likedCount > 0 && (
                <span className="rounded bg-[var(--accent-primary)]/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300 tabular-nums">
                  {likedCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="hidden lg:flex flex-col gap-2 border-t border-[var(--border-subtle)] pt-3">
        <div className="flex items-center justify-between px-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
            Playlists
          </span>
          {onCreatePlaylistClick && (
            <button
              type="button"
              onClick={onCreatePlaylistClick}
              aria-label="Create playlist"
              className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="max-h-40 space-y-1 overflow-y-auto pr-1">
          {playlists.length === 0 ? (
            <p className="px-2 text-[11px] text-[var(--text-muted)]">No playlists yet.</p>
          ) : (
            playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                onClick={() => onSelectPlaylist?.(pl.id)}
                className={`block w-full truncate rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                  activePlaylistId === pl.id
                    ? 'bg-[var(--bg-elevated)] font-bold text-[var(--accent-secondary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]/60 hover:text-white'
                }`}
              >
                {pl.name}
              </button>
            ))
          )}
        </div>
      </div>

      {spotify && (
        <div className="hidden lg:block mt-auto pt-2 border-t border-[var(--border-subtle)]">
          <SpotifyConnect
            compact
            status={spotify.status}
            connecting={spotify.connecting}
            authError={spotify.authError}
            sdkReady={spotify.sdkReady}
            sdkError={spotify.sdkError}
            onConnect={spotify.connect}
            onDisconnect={spotify.disconnect}
          />
        </div>
      )}
    </aside>
  );
}
