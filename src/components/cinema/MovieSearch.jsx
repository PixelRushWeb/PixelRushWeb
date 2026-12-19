import { useEffect, useRef, useState } from 'react';
import { Clock, Film, Loader2, Search, ShieldCheck, Tag, Tv, User, X } from 'lucide-react';
import { fetchSuggestions } from '../../services/cinemaApi.js';

const SOURCE_OPTIONS = [
  { id: 'all', label: 'All Free Sources' },
  { id: 'library', label: 'Playable Classics' },
  { id: 'tmdb', label: 'TMDB Free Discovery' },
  { id: 'archive', label: 'Internet Archive' },
  { id: 'wikimedia', label: 'Wikimedia' },
];

const SORT_OPTIONS = [
  { id: 'popular', label: 'Most Popular' },
  { id: 'top_rated', label: 'Top Rated' },
  { id: 'newest', label: 'Newest First' },
  { id: 'oldest', label: 'Oldest First' },
  { id: 'title', label: 'Title A–Z' },
];

const SEARCH_FILTER_CHIPS = [
  { id: 'playable', label: 'Free to Watch' },
  { id: 'public_domain', label: 'Public Domain' },
  { id: 'ads', label: 'Free with Ads' },
  { id: 'movie', label: 'Movies' },
  { id: 'tv', label: 'TV Shows' },
  { id: 'documentaries', label: 'Documentaries' },
];

export function MovieSearch({
  value,
  onChange,
  onSubmit,
  onSelectSuggestion,
  source,
  onSourceChange,
  genre,
  onGenreChange,
  genres = [],
  sortBy,
  onSortChange,
  activeFilter = 'all',
  onFilterChange,
  searchHistory = [],
  onRemoveHistoryTerm,
  onClearHistory,
  tmdbConfigured = false,
  isSearching = false,
}) {
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const wrapperRef = useRef(null);

  useEffect(() => {
    const trimmed = String(value || '').trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }
    let cancelled = false;
    setLoadingSuggestions(true);
    const timer = setTimeout(() => {
      fetchSuggestions(trimmed)
        .then((data) => {
          if (!cancelled) setSuggestions(Array.isArray(data?.suggestions) ? data.suggestions : []);
        })
        .catch(() => {
          if (!cancelled) setSuggestions([]);
        })
        .finally(() => {
          if (!cancelled) setLoadingSuggestions(false);
        });
    }, 240);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value]);

  useEffect(() => {
    const onPointerDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setShowDropdown(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setShowDropdown(false);
    onSubmit?.(value);
  };

  const renderIcon = (type) => {
    if (type === 'tv') return <Tv className="h-4 w-4 text-sky-300" />;
    if (type === 'person') return <User className="h-4 w-4 text-amber-300" />;
    if (type === 'genre') return <Tag className="h-4 w-4 text-emerald-300" />;
    return <Film className="h-4 w-4 text-[var(--accent-secondary)]" />;
  };

  return (
    <div ref={wrapperRef} className="space-y-3">
      <form onSubmit={handleFormSubmit} className="relative flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
          <label htmlFor="cinema-universal-search" className="sr-only">
            Search free movies, TV shows, actors, directors, or genres
          </label>
          <input
            id="cinema-universal-search"
            type="search"
            value={value}
            onFocus={() => setShowDropdown(true)}
            onChange={(e) => {
              onChange(e.target.value);
              setShowDropdown(true);
            }}
            placeholder="Search free movies, TV shows, actors, directors, or genres..."
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-3 pl-11 pr-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-secondary)] focus:outline-none"
          />
          {value && (
            <button
              type="button"
              onClick={() => {
                onChange('');
                onSubmit?.('');
                setSuggestions([]);
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          {/* Suggestions & Search History Dropdown */}
          {showDropdown && (suggestions.length > 0 || loadingSuggestions || (searchHistory.length > 0 && !value.trim())) && (
            <div className="absolute left-0 right-0 top-full z-40 mt-1.5 overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl">
              {value.trim().length >= 2 ? (
                <div className="py-1">
                  {loadingSuggestions ? (
                    <div className="flex items-center gap-2 px-4 py-3 text-xs text-[var(--text-muted)]">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent-secondary)]" />
                      Finding suggestions...
                    </div>
                  ) : (
                    suggestions.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          setShowDropdown(false);
                          onSelectSuggestion?.(s);
                        }}
                        className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[var(--bg-elevated)] cursor-pointer"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--bg-canvas)]">
                          {renderIcon(s.type)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-[var(--text-primary)]">
                            {s.label}
                          </div>
                          <div className="truncate text-xs text-[var(--text-muted)]">{s.sublabel}</div>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              ) : (
                <div className="p-2">
                  <div className="flex items-center justify-between px-2 py-1">
                    <span className="text-xs font-semibold text-[var(--text-muted)]">Recent Searches</span>
                    <button
                      type="button"
                      onClick={onClearHistory}
                      className="text-xs text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                    >
                      Clear all
                    </button>
                  </div>
                  <div className="mt-1 space-y-0.5">
                    {searchHistory.map((term) => (
                      <div
                        key={term}
                        className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-[var(--bg-elevated)]"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setShowDropdown(false);
                            onChange(term);
                            onSubmit?.(term);
                          }}
                          className="flex flex-1 items-center gap-2 text-left text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          <span>{term}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveHistoryTerm?.(term)}
                          aria-label={`Remove ${term} from history`}
                          className="p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <button
          type="submit"
          disabled={isSearching}
          className="pr-glow-btn inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold whitespace-nowrap cursor-pointer disabled:opacity-60"
        >
          {isSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          <span>Search</span>
        </button>
      </form>

      {/* Source & Sort Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          {SOURCE_OPTIONS.map((opt) => {
            const disabled = opt.id === 'tmdb' && !tmdbConfigured;
            const active = source === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() => onSourceChange(opt.id)}
                title={disabled ? 'Configure TMDB_READ_TOKEN or TMDB_API_KEY on the server to search TMDB' : undefined}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  active
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-300">
            <ShieldCheck className="h-3.5 w-3.5" />
            Free Sources Only
          </span>

          <label className="sr-only" htmlFor="cinema-genre-filter">Filter by genre</label>
          <select
            id="cinema-genre-filter"
            value={genre}
            onChange={(e) => onGenreChange(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none cursor-pointer"
          >
            <option value="All">All Genres</option>
            {genres.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>

          <label className="sr-only" htmlFor="cinema-sort-select">Sort results</label>
          <select
            id="cinema-sort-select"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>{opt.label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Filter Chips: Free to Watch | Public Domain | Free with Ads | Movies | TV Shows | Documentaries */}
      {onFilterChange && (
        <div className="flex flex-wrap items-center gap-1.5">
          {SEARCH_FILTER_CHIPS.map((chip) => {
            const active = activeFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => onFilterChange(active ? 'all' : chip.id)}
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)]/20 text-[var(--accent-secondary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-secondary)]/60 hover:text-[var(--text-primary)]'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
