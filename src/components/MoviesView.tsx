import { useState } from 'react';
import { ExternalLink, Film, Headphones, Plus, Trash2, Tv, Video } from 'lucide-react';

interface WatchItem {
  id: string;
  title: string;
  year: string;
  status: 'Watching' | 'Want to Watch' | 'Watched';
}

const LEGAL_HUBS = [
  { name: 'Internet Archive Classic Films', desc: 'Thousands of free public-domain feature films, cartoons, and sci-fi classics.', url: 'https://archive.org/details/feature_films' },
  { name: 'Tubi Free Movies', desc: 'Ad-supported free legal movie and TV streaming library.', url: 'https://tubitv.com' },
  { name: 'Pluto TV On Demand', desc: 'Free ad-supported live channels and movies.', url: 'https://pluto.tv' },
  { name: 'YouTube Free Movies', desc: 'Official ad-supported movies hosted on YouTube.', url: 'https://www.youtube.com/feed/storefront?bp=ogUCKAI%3D' },
];

const RECOMMENDATIONS = [
  { title: 'Night of the Living Dead (1968)', tag: 'Public Domain Classic', note: 'Available free on Internet Archive.' },
  { title: 'House on Haunted Hill (1959)', tag: 'Retro Mystery', note: 'Iconic classic cinema on Archive.org.' },
  { title: 'The General (1926)', tag: 'Action Comedy', note: 'Timeless Buster Keaton stunts.' },
  { title: 'Santa Claus Conquers the Martians (1964)', tag: 'Holiday Cult Classic', note: 'Fun festive movie night pick.' },
];

const PODCASTS = [
  { name: 'Waveform: The MKBHD Podcast', desc: 'Tech, gaming hardware, and creative gear.', url: 'https://www.youtube.com/@Waveform' },
  { name: 'Dropped Frames', desc: 'Gaming industry news and streamer discussions.', url: 'https://www.youtube.com/results?search_query=Dropped+Frames+podcast' },
  { name: 'Sacred Symbols', desc: 'Deep-dive console gaming commentary.', url: 'https://www.youtube.com/results?search_query=Sacred+Symbols+podcast' },
];

const CREATORS = [
  { name: 'Mark Rober', niche: 'Engineering & Builds', url: 'https://www.youtube.com/@MarkRober' },
  { name: 'MrBeast Gaming', niche: 'Challenges & Tournaments', url: 'https://www.youtube.com/@MrBeastGaming' },
  { name: 'Game Theory', niche: 'Lore & Breakdowns', url: 'https://www.youtube.com/@GameTheory' },
  { name: 'Linus Tech Tips', niche: 'PC Builds & Tech', url: 'https://www.youtube.com/@LinusTechTips' },
];

const GAMING_VIDEOS = [
  { title: 'Official Trailer Search (YouTube)', url: 'https://www.youtube.com/results?search_query=official+movie+trailer+2026' },
  { title: 'Indie Game Showcase Trailers', url: 'https://www.youtube.com/results?search_query=indie+game+official+trailer' },
  { title: 'Retro Arcade Speedruns', url: 'https://www.youtube.com/results?search_query=arcade+world+record+speedrun' },
];

const STORAGE_KEY = 'pixelrush_watchlist_v1';

function loadWatchlist(): WatchItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

type MediaTab = 'movies' | 'trailers' | 'podcasts' | 'creators';

export function MoviesView() {
  const [tab, setTab] = useState<MediaTab>('movies');
  const [items, setItems] = useState<WatchItem[]>(() => loadWatchlist());
  const [title, setTitle] = useState('');
  const [year, setYear] = useState('');
  const [status, setStatus] = useState<WatchItem['status']>('Want to Watch');

  const save = (next: WatchItem[]) => {
    setItems(next);
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    save([{ id: `${Date.now()}`, title: title.trim(), year: year.trim(), status }, ...items]);
    setTitle('');
    setYear('');
  };

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Media &amp; Entertainment
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Watchlists, legal movie catalogs, trailers, recommendations, podcasts, and creator video directories.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shrink-0">
          {([
            { id: 'movies', label: 'Movies & Watchlist', icon: Film },
            { id: 'trailers', label: 'Trailers & Videos', icon: Video },
            { id: 'podcasts', label: 'Podcasts', icon: Headphones },
            { id: 'creators', label: 'Creators & Channels', icon: Tv },
          ] as const).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === item.id ? 'pr-glow-btn' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'movies' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 text-xs text-[var(--text-secondary)]">
            Unofficial streaming sites like <code className="font-mono">beta.ajsmovies.net</code> are not embedded or scraped here. Browse legal free catalogs and track your watchlist below.
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LEGAL_HUBS.map((hub) => (
              <div key={hub.name} className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 hover:border-[var(--accent-primary)] transition-colors">
                <div>
                  <Film className="h-5 w-5 text-[var(--accent-secondary)] mb-2" aria-hidden="true" />
                  <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{hub.name}</h3>
                  <p className="mt-1.5 text-xs text-[var(--text-secondary)]">{hub.desc}</p>
                </div>
                <a href={hub.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:text-[var(--accent-secondary)]">
                  Visit catalog <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-3">Holiday &amp; Classic Recommendations</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {RECOMMENDATIONS.map((r) => (
                <div key={r.title} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                  <div className="text-[11px] font-semibold text-[var(--accent-secondary)]">{r.tag}</div>
                  <div className="font-display text-sm font-bold text-[var(--text-primary)]">{r.title}</div>
                  <div className="text-xs text-[var(--text-muted)] mt-0.5">{r.note}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">My Watchlist</h2>
            <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
              <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Movie title" className="sm:col-span-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]" />
              <input type="text" value={year} onChange={(e) => setYear(e.target.value)} placeholder="Year" className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]" />
              <select value={status} onChange={(e) => setStatus(e.target.value as WatchItem['status'])} className="sm:col-span-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]">
                <option>Want to Watch</option>
                <option>Watching</option>
                <option>Watched</option>
              </select>
              <button type="submit" className="sm:col-span-2 pr-glow-btn inline-flex items-center justify-center gap-1 rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer">
                <Plus className="h-4 w-4" /> Add
              </button>
            </form>
            {items.length === 0 ? (
              <p className="mt-4 text-sm text-[var(--text-muted)]">Your watchlist is empty.</p>
            ) : (
              <ul className="mt-4 divide-y divide-[var(--border-subtle)]">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between py-3">
                    <div>
                      <span className="font-semibold text-[var(--text-primary)]">{item.title}</span>
                      {item.year && <span className="ml-2 text-xs text-[var(--text-muted)]">({item.year})</span>}
                      <span className="ml-3 text-xs text-[var(--accent-secondary)]">{item.status}</span>
                    </div>
                    <button type="button" onClick={() => save(items.filter((i) => i.id !== item.id))} className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {tab === 'trailers' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {GAMING_VIDEOS.map((v) => (
            <div key={v.title} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
              <div>
                <Video className="h-5 w-5 text-[var(--accent-primary)] mb-2" />
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{v.title}</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">Official YouTube trailer &amp; gaming video feeds.</p>
              </div>
              <a href={v.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-secondary)] hover:underline">
                Watch on YouTube <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
        </div>
      )}

      {tab === 'podcasts' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {PODCASTS.map((p) => (
            <div key={p.name} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
              <div>
                <Headphones className="h-5 w-5 text-[var(--accent-secondary)] mb-2" />
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{p.name}</h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">{p.desc}</p>
              </div>
              <a href={p.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline">
                Listen <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
        </div>
      )}

      {tab === 'creators' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CREATORS.map((c) => (
            <div key={c.name} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4">
              <div>
                <Tv className="h-5 w-5 text-emerald-400 mb-2" />
                <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{c.name}</h3>
                <p className="text-xs text-[var(--text-muted)] mt-1">{c.niche}</p>
              </div>
              <a href={c.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-secondary)] hover:underline">
                Visit Channel <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
