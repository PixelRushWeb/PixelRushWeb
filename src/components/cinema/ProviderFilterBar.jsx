import { useState } from 'react';
import { Archive, ChevronDown, ChevronUp, Globe, Info, Library, Sparkles } from 'lucide-react';
import { SUPPORTED_REGIONS } from '../../utils/cinemaHelpers.js';

const MODE_OPTIONS = [
  { id: 'all', label: 'All Free' },
  { id: 'playable', label: 'Free to Watch' },
  { id: 'public_domain', label: 'Public Domain' },
  { id: 'ads', label: 'Free with Ads' },
  { id: 'movie', label: 'Movies' },
  { id: 'tv', label: 'TV Shows' },
  { id: 'documentaries', label: 'Documentaries' },
];

const FALLBACK_FREE_PLATFORMS = [
  { key: 'tubi', label: 'Tubi' },
  { key: 'pluto', label: 'Pluto TV' },
  { key: 'plex', label: 'Plex' },
  { key: 'roku', label: 'The Roku Channel' },
  { key: 'youtube', label: 'YouTube Free Movies' },
  { key: 'freevee', label: 'Amazon Freevee' },
  { key: 'crackle', label: 'Crackle' },
];

const BUILTIN_FREE_SOURCES = [
  { key: 'archive', label: 'Internet Archive', icon: Archive },
  { key: 'wikimedia', label: 'Wikimedia Commons', icon: Library },
];

export function ProviderFilterBar({
  featuredProviders = [],
  otherProviders = [],
  selectedProvider = 'all',
  onSelectProvider,
  activeMode = 'all',
  onSelectMode,
  region = 'US',
  onRegionChange,
  tmdbConfigured = false,
}) {
  const [showMore, setShowMore] = useState(false);
  const displayFeatured = featuredProviders.length > 0 ? featuredProviders : FALLBACK_FREE_PLATFORMS;

  return (
    <section
      aria-label="Free streaming source and category filters"
      className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 sm:p-5"
    >
      {/* Top row: Free categories & country selector */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {MODE_OPTIONS.map((mode) => {
            const active = activeMode === mode.id && (mode.id !== 'all' || selectedProvider === 'all');
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectMode?.(mode.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent-secondary)] text-black'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>

        <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs text-[var(--text-secondary)]">
          <Globe className="h-3.5 w-3.5 text-[var(--accent-secondary)] shrink-0" />
          <span className="sr-only">Free availability country</span>
          <select
            value={region}
            onChange={(e) => onRegionChange?.(e.target.value)}
            className="bg-transparent text-xs font-semibold text-[var(--text-primary)] focus:outline-none cursor-pointer"
          >
            {SUPPORTED_REGIONS.map((r) => (
              <option key={r.code} value={r.code} className="bg-[#0f1f18] text-white">
                {r.label} ({r.code})
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Free streaming source chips (no paid platforms) */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectProvider?.('all')}
            className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              selectedProvider === 'all'
                ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)]/15 text-[var(--accent-secondary)]'
                : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            All Free Sources
          </button>

          {BUILTIN_FREE_SOURCES.map((src) => {
            const Icon = src.icon;
            const isSelected = selectedProvider === src.key;
            return (
              <button
                key={src.key}
                type="button"
                onClick={() => onSelectProvider?.(src.key)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-emerald-400/70 hover:text-emerald-300'
                }`}
              >
                <Icon className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>{src.label}</span>
              </button>
            );
          })}

          {displayFeatured.map((provider) => {
            const isSelected = selectedProvider === provider.key;
            const disabled = tmdbConfigured && provider.available === false;
            return (
              <button
                key={provider.key}
                type="button"
                disabled={disabled}
                onClick={() => onSelectProvider?.(provider.key)}
                title={disabled ? `Not listed free in ${region}` : `Browse free titles on ${provider.label} (${region})`}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed ${
                  isSelected
                    ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)]/20 text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent-secondary)]/70 hover:text-[var(--text-primary)]'
                }`}
              >
                {provider.logoUrl && (
                  <img
                    src={provider.logoUrl}
                    alt={`${provider.label} logo`}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-5 w-5 rounded-md object-cover shrink-0"
                  />
                )}
                <span>{provider.label}</span>
              </button>
            );
          })}

          {tmdbConfigured && otherProviders.length > 0 && (
            <button
              type="button"
              onClick={() => setShowMore((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] cursor-pointer whitespace-nowrap"
            >
              More Free Services ({otherProviders.length})
              {showMore ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>

        {/* Expandable catalog of additional TMDB free/ad-supported providers */}
        {showMore && otherProviders.length > 0 && (
          <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
            {otherProviders.map((provider) => {
              const isSelected = selectedProvider === provider.key;
              return (
                <button
                  key={provider.providerId}
                  type="button"
                  onClick={() => onSelectProvider?.(provider.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)]/20 text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--accent-secondary)]/60 hover:text-[var(--text-primary)]'
                  }`}
                >
                  {provider.logoUrl && (
                    <img
                      src={provider.logoUrl}
                      alt={provider.providerName}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-4 w-4 rounded object-cover"
                    />
                  )}
                  <span className="truncate max-w-[140px]">{provider.providerName}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Free-only & JustWatch attribution */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <Info className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
          100% Free &amp; Legal Cinema: watch verified public-domain films right inside PixelRush or browse ad-supported titles.
        </span>
        <span>Free availability powered by TMDB &amp; JustWatch</span>
      </div>
    </section>
  );
}
