import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Film,
  Loader2,
  Play,
  Plus,
  RefreshCcw,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { CinemaImage } from './CinemaImage.jsx';
import { MoviePlayer } from './MoviePlayer.jsx';
import {
  addCinemaMovie,
  checkAllStreams,
  deleteCinemaMovie,
  removeBrokenStreams,
  updateCinemaMovie,
  uploadCinemaMedia,
  verifyStream,
} from '../../services/cinemaApi.js';
import { canPlayMovie, sanitizeVideoUrl } from '../../utils/cinemaHelpers.js';

const CATEGORY_OPTIONS = [
  'Trending Free Movies',
  'Popular Free Movies',
  'Recently Added',
  'Public Domain Classics',
  'Free Action',
  'Free Horror',
  'Free Comedy',
  'Free Adventure',
  'Free Sci-Fi',
  'Free Animation',
  'Free Documentaries',
  'Free TV Shows',
  'Public-Domain Movies',
  'Short Films',
];

const LICENSE_PRESETS = [
  'Public Domain',
  'CC0 1.0 Public Domain',
  'Creative Commons Attribution (CC BY 4.0)',
  'Authorized Free Distribution (Verified)',
  'Custom / Unverified',
];

const EMPTY_FORM = {
  title: '',
  mediaType: 'movie',
  category: 'Public-Domain Movies',
  categories: ['Recently Added', 'Public Domain Classics'],
  genres: 'Classic, Drama',
  releaseYear: String(new Date().getFullYear()),
  runtime: '',
  director: '',
  cast: '',
  rating: '7.0',
  description: '',
  thumbnail: '',
  banner: '',
  videoUrl: '',
  subtitlesUrl: '',
  sourceType: 'PixelRush Library',
  licensePreset: 'Public Domain',
  licenseInfo: 'Public Domain',
  attribution: '',
  featured: false,
  permissionsConfirmed: false,
};

function parseCategoriesInput(value) {
  if (Array.isArray(value)) return value.map((s) => String(s || '').trim()).filter(Boolean);
  return String(value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function detectLicensePreset(licenseText) {
  const val = String(licenseText || '').trim();
  const match = LICENSE_PRESETS.find((preset) => preset.toLowerCase() === val.toLowerCase());
  return match || 'Custom / Unverified';
}

export function CinemaAdminPanel({ movies = [], token, onMoviesChanged }) {
  const [mode, setMode] = useState('list'); // list | form
  const [searchText, setSearchText] = useState('');
  const [filterHealth, setFilterHealth] = useState('all'); // all | verified | broken | featured
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [checkingId, setCheckingId] = useState(null);
  const [batchChecking, setBatchChecking] = useState(false);
  const [removingBroken, setRemovingBroken] = useState(false);
  const [confirmRemoveBroken, setConfirmRemoveBroken] = useState(false);
  const [uploadingField, setUploadingField] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [statusBanner, setStatusBanner] = useState(null);
  const [verifyResult, setVerifyResult] = useState(null);
  const [testPlayMovie, setTestPlayMovie] = useState(null);

  const filteredMovies = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return movies.filter((m) => {
      if (filterHealth === 'verified' && (!m.streamVerified || !m.playable)) return false;
      if (filterHealth === 'broken' && m.streamVerified !== false && m.rightsPermitted !== false && m.playable !== false) {
        return false;
      }
      if (filterHealth === 'featured' && !m.featured) return false;
      if (!q) return true;
      return (
        String(m.title || '').toLowerCase().includes(q) ||
        String(m.director || '').toLowerCase().includes(q) ||
        String(m.category || '').toLowerCase().includes(q) ||
        String(m.sourceType || '').toLowerCase().includes(q)
      );
    });
  }, [movies, searchText, filterHealth]);

  const brokenCount = useMemo(
    () => movies.filter((m) => m.streamVerified === false || m.rightsPermitted === false || m.playable === false).length,
    [movies],
  );
  const verifiedCount = useMemo(
    () => movies.filter((m) => m.streamVerified === true && m.playable !== false && m.rightsPermitted !== false).length,
    [movies],
  );

  const openNew = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM });
    setVerifyResult(null);
    setStatusBanner(null);
    setMode('form');
  };

  const openEdit = (movie) => {
    const cats = parseCategoriesInput(movie.categories?.length ? movie.categories : movie.category);
    const licenseInfo = movie.licenseInfo || '';
    setEditingId(movie.id);
    setForm({
      title: movie.title || '',
      mediaType: movie.mediaType === 'tv' ? 'tv' : 'movie',
      category: movie.category || cats[0] || 'Public-Domain Movies',
      categories: cats,
      genres: Array.isArray(movie.genres) ? movie.genres.join(', ') : '',
      releaseYear: movie.releaseYear || '',
      runtime: movie.runtime || '',
      director: movie.director || '',
      cast: Array.isArray(movie.cast) ? movie.cast.join(', ') : '',
      rating: String(movie.rating ?? '0'),
      description: movie.description || '',
      thumbnail: movie.thumbnail || '',
      banner: movie.banner || '',
      videoUrl: movie.videoUrl || '',
      subtitlesUrl: movie.subtitlesUrl || '',
      sourceType: movie.sourceType || 'PixelRush Library',
      licensePreset: detectLicensePreset(licenseInfo),
      licenseInfo,
      attribution: movie.attribution || '',
      featured: Boolean(movie.featured),
      permissionsConfirmed: true,
    });
    setVerifyResult(null);
    setStatusBanner(null);
    setMode('form');
  };

  const toggleCategoryChip = (cat) => {
    setForm((prev) => {
      const current = Array.isArray(prev.categories) ? prev.categories : [];
      const exists = current.includes(cat);
      const next = exists ? current.filter((c) => c !== cat) : [...current, cat];
      return {
        ...prev,
        categories: next,
        category: next[0] || prev.category,
      };
    });
  };

  const handleTestStream = async (url, idForSpin = 'form') => {
    if (!url) return;
    setCheckingId(idForSpin);
    if (idForSpin === 'form') setVerifyResult(null);
    try {
      const res = await verifyStream(url);
      if (idForSpin === 'form') {
        setVerifyResult(res);
      } else {
        setStatusBanner({
          kind: res.ok ? 'ok' : 'error',
          text: res.ok
            ? `Stream verified (HTTP ${res.status}${res.contentType ? ` · ${res.contentType}` : ''}${res.sizeMB ? ` · ${res.sizeMB} MB` : ''}).`
            : `Stream check failed: ${res.error || 'Unavailable'}`,
        });
      }
    } catch (err) {
      if (idForSpin === 'form') {
        setVerifyResult({ ok: false, error: err.message });
      } else {
        setStatusBanner({ kind: 'error', text: err.message });
      }
    } finally {
      setCheckingId(null);
    }
  };

  const handleBatchCheck = async () => {
    setBatchChecking(true);
    setStatusBanner(null);
    try {
      const data = await checkAllStreams(token);
      if (Array.isArray(data?.movies)) {
        onMoviesChanged?.(data.movies);
      }
      const okCount = (data?.results || []).filter((r) => r.ok).length;
      const failCount = (data?.results || []).length - okCount;
      setStatusBanner({
        kind: failCount === 0 ? 'ok' : 'error',
        text: `Checked ${okCount + failCount} titles: ${okCount} verified playable, ${failCount} failed or unverified.`,
      });
    } catch (err) {
      setStatusBanner({ kind: 'error', text: err.message });
    } finally {
      setBatchChecking(false);
    }
  };

  const handleRemoveBroken = async () => {
    setRemovingBroken(true);
    setStatusBanner(null);
    try {
      const data = await removeBrokenStreams(token);
      if (Array.isArray(data?.movies)) {
        onMoviesChanged?.(data.movies);
      }
      setConfirmRemoveBroken(false);
      setStatusBanner({
        kind: 'ok',
        text:
          data?.removedCount > 0
            ? `Removed ${data.removedCount} broken or unverified source(s) from the catalog.`
            : 'No broken sources found in the catalog.',
      });
    } catch (err) {
      setStatusBanner({ kind: 'error', text: err.message });
    } finally {
      setRemovingBroken(false);
    }
  };

  const handleUploadFile = async (field, file) => {
    if (!file) return;
    setUploadingField(field);
    setStatusBanner(null);
    try {
      const uploaded = await uploadCinemaMedia(token, file);
      setForm((prev) => ({
        ...prev,
        [field]: uploaded.url,
        ...(field === 'thumbnail' && !prev.banner ? { banner: uploaded.url } : {}),
      }));
      setStatusBanner({
        kind: 'ok',
        text: `Uploaded ${file.name} (${uploaded.sizeMB} MB).`,
      });
    } catch (err) {
      setStatusBanner({ kind: 'error', text: err.message });
    } finally {
      setUploadingField(null);
    }
  };

  const handleToggleFeatured = async (movie) => {
    try {
      const data = await updateCinemaMovie(token, movie.id, { featured: !movie.featured });
      if (data?.movie) {
        onMoviesChanged?.(movies.map((m) => (m.id === movie.id ? data.movie : m)));
        setStatusBanner({
          kind: 'ok',
          text: `${data.movie.title} ${data.movie.featured ? 'added to' : 'removed from'} Featured Banner.`,
        });
      }
    } catch (err) {
      setStatusBanner({ kind: 'error', text: err.message });
    }
  };

  const handleDelete = async (movie) => {
    try {
      await deleteCinemaMovie(token, movie.id);
      onMoviesChanged?.(movies.filter((m) => m.id !== movie.id));
      setConfirmDeleteId(null);
      setStatusBanner({ kind: 'ok', text: `Removed "${movie.title}" from the catalog.` });
    } catch (err) {
      setStatusBanner({ kind: 'error', text: err.message });
    }
  };

  const handleTestPlayForm = () => {
    const safeUrl = sanitizeVideoUrl(form.videoUrl);
    if (!safeUrl) {
      setStatusBanner({
        kind: 'error',
        text: 'Enter a valid MP4, WebM, or HLS (.m3u8) video URL before testing playback (image URLs are rejected).',
      });
      return;
    }
    setTestPlayMovie({
      id: editingId || 'admin-preview',
      title: form.title.trim() || 'Stream Playback Test',
      releaseYear: form.releaseYear.trim() || 'Preview',
      thumbnail: form.thumbnail.trim(),
      banner: form.banner.trim(),
      videoUrl: safeUrl,
      subtitlesUrl: form.subtitlesUrl.trim(),
      sourceType: form.sourceType.trim() || 'Staff Test Stream',
      licenseInfo: form.licenseInfo.trim() || 'License Under Review',
      playable: true,
      streamVerified: true,
      rightsPermitted: true,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusBanner(null);
    if (!form.title.trim() || !form.videoUrl.trim()) {
      setStatusBanner({ kind: 'error', text: 'Title and direct video URL (or uploaded file) are required.' });
      return;
    }
    if (!form.permissionsConfirmed) {
      setStatusBanner({
        kind: 'error',
        text: 'Confirm that this film is public domain, Creative Commons, or authorized for free streaming before saving.',
      });
      return;
    }

    const cats = form.categories.length > 0 ? form.categories : [form.category];
    const payload = {
      title: form.title.trim(),
      mediaType: form.mediaType,
      category: form.category || cats[0] || 'Public-Domain Movies',
      categories: cats,
      genres: form.genres.split(',').map((s) => s.trim()).filter(Boolean),
      releaseYear: form.releaseYear.trim(),
      runtime: form.runtime.trim(),
      director: form.director.trim(),
      cast: form.cast.split(',').map((s) => s.trim()).filter(Boolean),
      rating: Number(form.rating) || 0,
      description: form.description.trim(),
      thumbnail: form.thumbnail.trim(),
      banner: form.banner.trim(),
      videoUrl: form.videoUrl.trim(),
      subtitlesUrl: form.subtitlesUrl.trim(),
      sourceType: form.sourceType.trim() || 'PixelRush Library',
      licenseInfo: form.licenseInfo.trim() || 'Authorized Distribution',
      attribution: form.attribution.trim(),
      featured: form.featured,
    };

    setSaving(true);
    try {
      if (editingId) {
        const data = await updateCinemaMovie(token, editingId, payload);
        if (data?.movie) {
          onMoviesChanged?.(movies.map((m) => (m.id === editingId ? data.movie : m)));
        }
        const verified = data?.movie?.playable;
        setStatusBanner({
          kind: verified ? 'ok' : 'error',
          text: verified
            ? `Saved "${payload.title}" — stream & license verified playable.`
            : `Saved "${payload.title}", but marked non-playable: ${data?.movie?.lastCheckError || 'Unverified stream or license'}`,
        });
      } else {
        const data = await addCinemaMovie(token, payload);
        if (data?.movie) {
          onMoviesChanged?.([data.movie, ...movies]);
        }
        const verified = Boolean(data?.streamCheck?.ok && data?.movie?.playable);
        setStatusBanner({
          kind: verified ? 'ok' : 'error',
          text: verified
            ? `Published "${payload.title}" and verified HTTP/MIME + license.`
            : `Added "${payload.title}" as non-playable: ${data?.streamCheck?.error || data?.movie?.lastCheckError || 'Verify URL and license'}`,
        });
      }
      setMode('list');
    } catch (err) {
      setStatusBanner({ kind: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const licenseLooksUnverified = /copyright|all rights reserved|unverified|restricted|custom/i.test(form.licenseInfo);

  return (
    <section className="space-y-6 pb-12">
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            Cinema Source &amp; Catalog Management
          </h2>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Add authorized free films, upload posters or videos, verify licenses &amp; HTTP/MIME streams, test playback, and prune broken sources. Unverified streams are automatically withheld from playback.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMode('list')}
            className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer transition-colors ${
              mode === 'list'
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Catalog ({movies.length})
          </button>
          <button
            type="button"
            onClick={openNew}
            className="pr-glow-btn inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Add Movie Source
          </button>
        </div>
      </div>

      {statusBanner && (
        <div
          className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold ${
            statusBanner.kind === 'ok'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
              : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
          }`}
        >
          {statusBanner.kind === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{statusBanner.text}</span>
        </div>
      )}

      {mode === 'list' ? (
        <div className="space-y-4">
          {/* Stats & Controls */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="search"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Filter catalog..."
                  className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-secondary)] focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 text-xs">
                {[
                  { id: 'all', label: `All (${movies.length})` },
                  { id: 'verified', label: `Verified (${verifiedCount})` },
                  { id: 'broken', label: `Broken / Unverified (${brokenCount})` },
                  { id: 'featured', label: 'Featured' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterHealth(tab.id)}
                    className={`rounded-md px-2.5 py-1 font-semibold cursor-pointer whitespace-nowrap ${
                      filterHealth === tab.id
                        ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleBatchCheck}
                disabled={batchChecking}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-secondary)] cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {batchChecking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Activity className="h-3.5 w-3.5" />}
                Verify All Streams
              </button>

              {brokenCount > 0 && (
                confirmRemoveBroken ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleRemoveBroken}
                      disabled={removingBroken}
                      className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer disabled:opacity-50"
                    >
                      {removingBroken ? 'Removing...' : `Confirm Remove (${brokenCount})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveBroken(false)}
                      className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-2 text-xs text-[var(--text-muted)] hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveBroken(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove Broken Sources ({brokenCount})
                  </button>
                )
              )}
            </div>
          </div>

          <div className="divide-y divide-[var(--border-subtle)] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
            {filteredMovies.length === 0 ? (
              <div className="p-10 text-center text-xs text-[var(--text-muted)]">
                No matching titles in this filter.
              </div>
            ) : (
              filteredMovies.map((m) => (
                <div
                  key={m.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between hover:bg-[var(--bg-elevated)]/30 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="h-16 w-11 shrink-0 overflow-hidden rounded-lg bg-black border border-[var(--border-subtle)]">
                      <CinemaImage src={m.thumbnail} alt={m.title} title={m.title} className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                        {m.title}
                      </div>
                      <p className="mt-0.5 text-xs text-[var(--text-muted)] truncate tabular-nums">
                        {m.releaseYear || 'Classic'} · {m.category} · {m.sourceType}
                      </p>
                      <p className="mt-0.5 text-[11px] truncate">
                        <span
                          className={
                            m.streamVerified === false || m.playable === false || m.rightsPermitted === false
                              ? 'text-rose-400 font-semibold'
                              : 'text-emerald-400 font-semibold'
                          }
                        >
                          {m.streamVerified === false || m.playable === false || m.rightsPermitted === false
                            ? 'Unverified / Broken'
                            : 'Verified Playable'}
                        </span>
                        <span className="text-[var(--text-muted)]"> · {m.licenseInfo || 'Public Domain'}</span>
                        {m.lastCheckError && (
                          <span className="text-rose-300"> · {m.lastCheckError}</span>
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setTestPlayMovie({ ...m, playable: true, streamVerified: true, rightsPermitted: true })}
                      disabled={!canPlayMovie({ ...m, playable: true, streamVerified: true, rightsPermitted: true })}
                      title="Test video playback in player"
                      aria-label={`Test play ${m.title}`}
                      className="inline-flex h-9 items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500 hover:text-black transition-colors cursor-pointer disabled:opacity-40"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      Test Play
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleFeatured(m)}
                      title={m.featured ? 'Remove from featured banner' : 'Feature on homepage banner'}
                      aria-label={m.featured ? `Unfeature ${m.title}` : `Feature ${m.title}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg border transition-colors cursor-pointer ${
                        m.featured
                          ? 'border-amber-400/60 bg-amber-500/20 text-amber-300'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-amber-300'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${m.featured ? 'fill-current' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTestStream(m.videoUrl, m.id)}
                      disabled={checkingId === m.id}
                      title="Verify stream HTTP & MIME"
                      aria-label={`Test stream for ${m.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sky-300 hover:border-sky-400 cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCcw className={`h-4 w-4 ${checkingId === m.id ? 'animate-spin' : ''}`} />
                    </button>

                    <button
                      type="button"
                      onClick={() => openEdit(m)}
                      title="Edit details"
                      aria-label={`Edit ${m.title}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent-secondary)] cursor-pointer"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>

                    {confirmDeleteId === m.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDelete(m)}
                          className="rounded-lg bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded-lg border border-[var(--border-subtle)] px-2.5 py-2 text-xs text-[var(--text-muted)] hover:text-white cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(m.id)}
                        title="Delete movie"
                        aria-label={`Delete ${m.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-rose-400 hover:border-rose-500 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-8"
        >
          <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-4">
            <h3 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
              <Film className="h-5 w-5 text-[var(--accent-secondary)]" />
              {editingId ? 'Edit Free Movie Source' : 'Add Authorized Free Movie or TV Show'}
            </h3>
            <button
              type="button"
              onClick={() => setMode('list')}
              className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="md:col-span-2">
              <label htmlFor="admin-title" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Title *
              </label>
              <input
                id="admin-title"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Movie or TV episode title"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="admin-type" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Format
              </label>
              <select
                id="admin-type"
                value={form.mediaType}
                onChange={(e) => setForm({ ...form, mediaType: e.target.value })}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              >
                <option value="movie">Movie</option>
                <option value="tv">TV Show / Episode</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
            <div>
              <label htmlFor="admin-category" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Primary Category
              </label>
              <select
                id="admin-category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="admin-year" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Release Year
              </label>
              <input
                id="admin-year"
                value={form.releaseYear}
                onChange={(e) => setForm({ ...form, releaseYear: e.target.value })}
                placeholder="1968"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="admin-runtime" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Runtime
              </label>
              <input
                id="admin-runtime"
                value={form.runtime}
                onChange={(e) => setForm({ ...form, runtime: e.target.value })}
                placeholder="1h 36m"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="admin-rating" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Rating (0–10)
              </label>
              <input
                id="admin-rating"
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: e.target.value })}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none tabular-nums"
              />
            </div>
          </div>

          {/* Interactive Homepage Category Checkboxes */}
          <div className="space-y-2">
            <span className="block text-xs font-bold text-[var(--text-secondary)]">
              Homepage Categories (Select all that apply)
            </span>
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_OPTIONS.map((cat) => {
                const selected = form.categories.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategoryChip(cat)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'border-[var(--accent-secondary)] bg-[var(--accent-secondary)]/20 text-[var(--accent-secondary)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {selected ? '✓ ' : '+ '}
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="admin-genres" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Genres (comma-separated)
              </label>
              <input
                id="admin-genres"
                value={form.genres}
                onChange={(e) => setForm({ ...form, genres: e.target.value })}
                placeholder="Horror, Thriller, Classic"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="admin-director" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Director / Creator
              </label>
              <input
                id="admin-director"
                value={form.director}
                onChange={(e) => setForm({ ...form, director: e.target.value })}
                placeholder="George A. Romero"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="admin-cast" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Cast (comma-separated)
              </label>
              <input
                id="admin-cast"
                value={form.cast}
                onChange={(e) => setForm({ ...form, cast: e.target.value })}
                placeholder="Actor One, Actor Two"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-desc" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
              Synopsis
            </label>
            <textarea
              id="admin-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Accurate description of the film..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none resize-y"
            />
          </div>

          {/* Video source, upload, HTTP/MIME verification, and in-player test */}
          <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="admin-video-url" className="text-xs font-bold text-[var(--text-primary)]">
                Authorized Video URL (MP4 / WebM / HLS) *
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-secondary)] cursor-pointer">
                  {uploadingField === 'videoUrl' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                  Upload MP4/WebM
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    className="hidden"
                    onChange={(e) => handleUploadFile('videoUrl', e.target.files?.[0])}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => handleTestStream(form.videoUrl, 'form')}
                  disabled={checkingId === 'form' || !form.videoUrl.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-secondary)] px-3 py-1.5 text-xs font-bold text-black hover:brightness-110 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCcw className={`h-3.5 w-3.5 ${checkingId === 'form' ? 'animate-spin' : ''}`} />
                  Verify HTTP &amp; MIME
                </button>
                <button
                  type="button"
                  onClick={handleTestPlayForm}
                  disabled={!form.videoUrl.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500 hover:text-black cursor-pointer disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Test Play Video
                </button>
              </div>
            </div>
            <input
              id="admin-video-url"
              required
              value={form.videoUrl}
              onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
              placeholder="https://archive.org/download/.../movie.mp4"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
            />
            {verifyResult && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                  verifyResult.ok
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
                }`}
              >
                {verifyResult.ok
                  ? `Verified Reachable (HTTP ${verifyResult.status}) · MIME: ${verifyResult.contentType}${verifyResult.corsAllowed ? ' · CORS OK' : ''}${verifyResult.sizeMB ? ` · ${verifyResult.sizeMB} MB` : ''}`
                  : `Verification Failed: ${verifyResult.error || 'Unavailable'}`}
              </div>
            )}

            <div>
              <label htmlFor="admin-subtitles-url" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Optional Subtitles URL (.vtt or .srt)
              </label>
              <input
                id="admin-subtitles-url"
                value={form.subtitlesUrl}
                onChange={(e) => setForm({ ...form, subtitlesUrl: e.target.value })}
                placeholder="https://archive.org/download/.../subtitles.vtt"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>
          </div>

          {/* Poster & Backdrop artwork uploads + previews */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="admin-poster" className="text-xs font-bold text-[var(--text-secondary)]">
                  Poster Artwork URL
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent-secondary)] hover:underline cursor-pointer">
                  <Upload className="h-3 w-3" />
                  {uploadingField === 'thumbnail' ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handleUploadFile('thumbnail', e.target.files?.[0])}
                  />
                </label>
              </div>
              <input
                id="admin-poster"
                value={form.thumbnail}
                onChange={(e) => setForm({ ...form, thumbnail: e.target.value })}
                placeholder="https://archive.org/services/img/..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="admin-banner" className="text-xs font-bold text-[var(--text-secondary)]">
                  Backdrop Banner Artwork URL
                </label>
                <label className="inline-flex items-center gap-1 text-[11px] font-bold text-[var(--accent-secondary)] hover:underline cursor-pointer">
                  <Upload className="h-3 w-3" />
                  {uploadingField === 'banner' ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="hidden"
                    onChange={(e) => handleUploadFile('banner', e.target.files?.[0])}
                  />
                </label>
              </div>
              <input
                id="admin-banner"
                value={form.banner}
                onChange={(e) => setForm({ ...form, banner: e.target.value })}
                placeholder="https://archive.org/services/img/..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>
          </div>

          {/* License verification controls */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div>
              <label htmlFor="admin-source" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Source Name
              </label>
              <input
                id="admin-source"
                value={form.sourceType}
                onChange={(e) => setForm({ ...form, sourceType: e.target.value })}
                placeholder="PixelRush Library / Internet Archive"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="admin-license-preset" className="mb-1 flex items-center gap-1 text-xs font-bold text-[var(--text-secondary)]">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                License Verification
              </label>
              <select
                id="admin-license-preset"
                value={form.licensePreset}
                onChange={(e) => {
                  const preset = e.target.value;
                  setForm({
                    ...form,
                    licensePreset: preset,
                    licenseInfo: preset === 'Custom / Unverified' ? '' : preset,
                  });
                }}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              >
                {LICENSE_PRESETS.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="admin-license" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                License Details / Rights Text
              </label>
              <input
                id="admin-license"
                value={form.licenseInfo}
                onChange={(e) => setForm({ ...form, licenseInfo: e.target.value })}
                placeholder="Public Domain / CC BY 4.0"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>

            {licenseLooksUnverified && (
              <div className="md:col-span-3 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
                Unverified or restrictive licenses are automatically flagged as non-playable (`playable: false`) on save.
              </div>
            )}

            <div className="md:col-span-3">
              <label htmlFor="admin-attribution" className="mb-1 block text-xs font-bold text-[var(--text-secondary)]">
                Creator Attribution
              </label>
              <input
                id="admin-attribution"
                value={form.attribution}
                onChange={(e) => setForm({ ...form, attribution: e.target.value })}
                placeholder="Optional credit line"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent-secondary)] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="flex items-center gap-2.5 text-xs text-[var(--text-primary)] cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="h-4 w-4 accent-[var(--accent-secondary)]"
              />
              Feature this title in the PixelRush Cinema hero banner
            </label>
            <label className="flex items-center gap-2.5 text-xs text-emerald-300 cursor-pointer">
              <input
                type="checkbox"
                checked={form.permissionsConfirmed}
                onChange={(e) => setForm({ ...form, permissionsConfirmed: e.target.checked })}
                className="h-4 w-4 accent-emerald-500"
              />
              I confirm this media is public domain, Creative Commons, or authorized for free streaming on PixelRush.
            </label>
          </div>

          <div className="flex justify-end gap-3 border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={() => setMode('list')}
              className="rounded-xl border border-[var(--border-subtle)] px-5 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="pr-glow-btn inline-flex items-center gap-2 rounded-xl px-6 py-2.5 text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingId ? 'Save Changes' : 'Verify & Publish Source'}
            </button>
          </div>
        </form>
      )}

      {/* Built-In Test Play Preview Modal */}
      {testPlayMovie && (
        <MoviePlayer
          movie={testPlayMovie}
          mode="stream"
          onClose={() => setTestPlayMovie(null)}
        />
      )}
    </section>
  );
}
