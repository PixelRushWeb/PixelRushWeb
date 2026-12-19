import { useCallback, useEffect, useState } from 'react';
import { Heart, Loader2, Pause, Play, Radio, Search } from 'lucide-react';
import { DEFAULT_RADIO_CATEGORIES, fetchRadioStations } from '../../services/radioService.js';

export function RadioPlayer({
  categories = DEFAULT_RADIO_CATEGORIES,
  currentTrack,
  isPlaying,
  favoriteRadioIds = [],
  onPlayStation,
  onTogglePlayPause,
  onToggleFavoriteRadio,
}) {
  const [selectedCat, setSelectedCat] = useState(categories[0]?.id || 'lofi');
  const [query, setQuery] = useState('');
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const activeCategory = categories.find((c) => c.id === selectedCat) || categories[0];

  const loadStations = useCallback(async (tag, q) => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchRadioStations({ tag, query: q, limit: 12 });
      setStations(Array.isArray(data.stations) ? data.stations : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load radio stations.');
      setStations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStations(activeCategory?.tag || 'lofi', '');
  }, [activeCategory?.tag, loadStations]);

  const handleSearch = (e) => {
    e.preventDefault();
    loadStations(activeCategory?.tag || 'all', query);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)] flex items-center gap-2">
            <Radio className="h-6 w-6 text-rose-400" />
            Live Internet Radio
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Real HTTPS radio streams from Radio Browser — plays directly inside PixelRush.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a station..."
              className="w-48 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
            />
          </div>
          <button type="submit" className="pr-glow-btn rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer">
            Search
          </button>
        </form>
      </div>

      {/* Category Chips */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => {
              setSelectedCat(cat.id);
              setQuery('');
            }}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              selectedCat === cat.id
                ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)]/15 text-[var(--accent-secondary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:text-white'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {activeCategory && (
        <p className="text-xs text-[var(--text-muted)]">{activeCategory.description}</p>
      )}

      {error && (
        <p className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
          {error}
        </p>
      )}

      {loading ? (
        <div className="flex items-center gap-2 py-10 text-sm text-[var(--text-secondary)]">
          <Loader2 className="h-4 w-4 animate-spin text-[var(--accent-secondary)]" />
          Tuning {activeCategory?.label || 'stations'}...
        </div>
      ) : stations.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center text-xs text-[var(--text-muted)]">
          No HTTPS stations returned for this filter right now. Try another genre radio above.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {stations.map((station) => {
            const isCurrent = currentTrack?.id === station.id;
            const active = isCurrent && isPlaying;
            const isFav = favoriteRadioIds.includes(station.id);

            return (
              <div
                key={station.id}
                className={`flex items-center gap-3 rounded-xl border p-3.5 transition-colors ${
                  isCurrent
                    ? 'border-rose-500/60 bg-rose-500/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent-secondary)]/60'
                }`}
              >
                <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-black border border-[var(--border-subtle)] flex items-center justify-center">
                  {station.artworkUrl ? (
                    <img
                      src={station.artworkUrl}
                      alt=""
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Radio className="h-5 w-5 text-rose-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="inline-flex shrink-0 items-center rounded bg-rose-500 px-1.5 py-0.5 text-[9px] font-extrabold text-white">
                      LIVE
                    </span>
                    <span className="truncate text-xs font-bold text-[var(--text-primary)]" title={station.name}>
                      {station.name}
                    </span>
                  </div>
                  <div className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                    {[station.country, station.codec, station.bitrate ? `${station.bitrate} kbps` : '']
                      .filter(Boolean)
                      .join(' · ') || 'Radio Browser'}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavoriteRadio?.(station.id)}
                    aria-label={isFav ? `Unfavorite ${station.name}` : `Favorite ${station.name}`}
                    className={`p-1.5 cursor-pointer ${isFav ? 'text-rose-400' : 'text-[var(--text-muted)] hover:text-rose-400'}`}
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => (isCurrent ? onTogglePlayPause?.() : onPlayStation?.(station))}
                    aria-label={active ? `Pause ${station.name}` : `Play ${station.name}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--accent-primary)] text-white hover:brightness-110 cursor-pointer"
                  >
                    {active ? <Pause className="h-4 w-4 fill-white" /> : <Play className="h-4 w-4 fill-white ml-0.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
