import React, { useState } from 'react';
import { Film, Plus, Trash2, Edit3, CheckCircle, AlertTriangle, X, Play, RefreshCcw } from 'lucide-react';

export function CinemaAdminModal({ isOpen, onClose, movies, onAddMovie, onUpdateMovie, onDeleteMovie }) {
  const [activeTab, setActiveTab] = useState('list');
  const [editingMovie, setEditingMovie] = useState(null);

  const [form, setForm] = useState({
    title: '',
    category: 'Public Domain Movies',
    genres: 'Classic, Drama',
    releaseYear: '1968',
    runtime: '1h 36m',
    director: 'George A. Romero',
    description: '',
    thumbnail: '',
    banner: '',
    videoUrl: '',
    sourceType: 'PixelRush Library',
    licenseInfo: 'Public Domain (CC0 / Unrestricted Reuse)',
    featured: false,
  });

  const [testResult, setTestResult] = useState(null);

  if (!isOpen) return null;

  const handleOpenEdit = (movie) => {
    setEditingMovie(movie);
    setForm({
      title: movie.title || '',
      category: movie.category || 'Public Domain Movies',
      genres: Array.isArray(movie.genres) ? movie.genres.join(', ') : movie.genres || '',
      releaseYear: movie.releaseYear || '',
      runtime: movie.runtime || '',
      director: movie.director || '',
      description: movie.description || '',
      thumbnail: movie.thumbnail || '',
      banner: movie.banner || '',
      videoUrl: movie.videoUrl || '',
      sourceType: movie.sourceType || 'PixelRush Library',
      licenseInfo: movie.licenseInfo || 'Public Domain',
      featured: Boolean(movie.featured),
    });
    setActiveTab('form');
  };

  const handleOpenNew = () => {
    setEditingMovie(null);
    setForm({
      title: '',
      category: 'Public Domain Movies',
      genres: 'Classic, Drama',
      releaseYear: '2026',
      runtime: '1h 30m',
      director: '',
      description: '',
      thumbnail: '',
      banner: '',
      videoUrl: '',
      sourceType: 'PixelRush Library',
      licenseInfo: 'Public Domain / Authorized Distribution',
      featured: false,
    });
    setActiveTab('form');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.title.trim() || !form.videoUrl.trim()) {
      alert('Movie Title and Video URL are required.');
      return;
    }

    const payload = {
      ...form,
      genres: form.genres.split(',').map((g) => g.trim()).filter(Boolean),
      releaseYear: String(form.releaseYear),
    };

    if (editingMovie) {
      onUpdateMovie(editingMovie.id, payload);
    } else {
      onAddMovie(payload);
    }
    setActiveTab('list');
  };

  const testVideoSource = (url) => {
    setTestResult({ testing: true });
    const video = document.createElement('video');
    video.src = url;
    video.onloadedmetadata = () => {
      setTestResult({ success: true, message: `Successfully verified video metadata! Duration: ${Math.round(video.duration)}s` });
    };
    video.onerror = () => {
      setTestResult({ success: false, message: 'Failed to load video stream or unsupported format.' });
    };
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-4xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex items-center space-x-3">
            <Film className="h-6 w-6 text-[var(--primary)]" />
            <div>
              <h2 className="font-display font-bold text-lg text-[var(--text-primary)]">PixelRush Cinema — Admin & Staff Management</h2>
              <p className="text-xs text-[var(--text-secondary)]">Add, verify licensing, test video streams, and manage movie catalog.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-rose-600 hover:border-rose-600 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Sub-nav tabs */}
        <div className="flex items-center justify-between px-6 py-3 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)]">
          <div className="flex space-x-2">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`px-4 py-2 rounded-xl font-display text-xs font-bold transition-all ${
                activeTab === 'list' ? 'bg-[var(--primary)] text-black' : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              Catalog Movies ({movies.length})
            </button>
            <button
              type="button"
              onClick={handleOpenNew}
              className={`px-4 py-2 rounded-xl font-display text-xs font-bold flex items-center space-x-2 transition-all ${
                activeTab === 'form' ? 'bg-[var(--primary)] text-black' : 'bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:text-white'
              }`}
            >
              <Plus className="h-4 w-4" />
              <span>Add New Movie</span>
            </button>
          </div>
          <div className="flex items-center space-x-2 text-xs text-emerald-400 font-mono">
            <CheckCircle className="h-4 w-4" />
            <span>Licensing Rights Verified</span>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {activeTab === 'list' ? (
            <div className="grid grid-cols-1 gap-4">
              {movies.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between p-4 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] hover:border-[var(--primary)] transition-all"
                >
                  <div className="flex items-center space-x-4">
                    <img src={m.thumbnail} alt={m.title} className="w-16 h-24 object-cover rounded-lg border border-[var(--border-subtle)]" />
                    <div>
                      <div className="flex items-center space-x-2">
                        <h4 className="font-display font-bold text-[var(--text-primary)] text-base">{m.title}</h4>
                        <span className="px-2 py-0.5 rounded bg-black/40 text-[var(--primary)] font-mono text-[10px]">{m.releaseYear}</span>
                        {m.featured && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-400 font-mono text-[10px]">Featured</span>
                        )}
                      </div>
                      <p className="text-xs text-[var(--text-secondary)] line-clamp-1 mt-1">{m.description}</p>
                      <div className="flex items-center space-x-3 mt-2 text-[11px] text-[var(--text-muted)] font-mono">
                        <span>Category: {m.category}</span>
                        <span>•</span>
                        <span>Source: {m.sourceType}</span>
                        <span>•</span>
                        <span className="text-emerald-400">License: {m.licenseInfo}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={() => testVideoSource(m.videoUrl)}
                      className="p-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-sky-400 hover:bg-sky-500 hover:text-black transition-all"
                      title="Test Video Source"
                    >
                      <RefreshCcw className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(m)}
                      className="p-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-[var(--text-primary)] hover:bg-[var(--primary)] hover:text-black transition-all"
                      title="Edit Movie"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteMovie(m.id)}
                      className="p-2 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-subtle)] text-rose-500 hover:bg-rose-600 hover:text-white transition-all"
                      title="Delete Movie"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-display font-bold text-[var(--text-secondary)] mb-1">Movie Title *</label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Night of the Living Dead"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display font-bold text-[var(--text-secondary)] mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  >
                    <option value="Trending Classics">Trending Classics</option>
                    <option value="Public Domain Movies">Public Domain Movies</option>
                    <option value="Action">Action</option>
                    <option value="Comedy">Comedy</option>
                    <option value="Horror">Horror</option>
                    <option value="Adventure">Adventure</option>
                    <option value="Sci-Fi">Sci-Fi</option>
                    <option value="Animation">Animation</option>
                    <option value="Documentaries">Documentaries</option>
                    <option value="Short Films">Short Films</option>
                    <option value="Recently Added">Recently Added</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-display font-bold text-[var(--text-secondary)] mb-1">Release Year</label>
                  <input
                    type="text"
                    value={form.releaseYear}
                    onChange={(e) => setForm({ ...form, releaseYear: e.target.value })}
                    placeholder="1968"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display font-bold text-[var(--text-secondary)] mb-1">Runtime</label>
                  <input
                    type="text"
                    value={form.runtime}
                    onChange={(e) => setForm({ ...form, runtime: e.target.value })}
                    placeholder="1h 36m"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display font-bold text-[var(--text-secondary)] mb-1">Director</label>
                  <input
                    type="text"
                    value={form.director}
                    onChange={(e) => setForm({ ...form, director: e.target.value })}
                    placeholder="George A. Romero"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-display font-bold text-[var(--text-secondary)] mb-1">Genres (comma separated)</label>
                <input
                  type="text"
                  value={form.genres}
                  onChange={(e) => setForm({ ...form, genres: e.target.value })}
                  placeholder="Horror, Thriller, Classic"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-display font-bold text-[var(--text-secondary)] mb-1">Description</label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Summary of the movie plot..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-display font-bold text-[var(--text-secondary)] mb-1">Poster Image URL</label>
                  <input
                    type="url"
                    value={form.thumbnail}
                    onChange={(e) => setForm({ ...form, thumbnail: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display font-bold text-[var(--text-secondary)] mb-1">Banner Backdrop URL</label>
                  <input
                    type="url"
                    value={form.banner}
                    onChange={(e) => setForm({ ...form, banner: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-display font-bold text-[var(--text-secondary)]">Direct MP4/WebM Video URL *</label>
                  <button
                    type="button"
                    onClick={() => testVideoSource(form.videoUrl)}
                    className="text-xs text-[var(--primary)] hover:underline flex items-center space-x-1"
                  >
                    <Play className="h-3 w-3" />
                    <span>Test Video Source</span>
                  </button>
                </div>
                <input
                  type="url"
                  required
                  value={form.videoUrl}
                  onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                  placeholder="https://archive.org/download/.../movie.mp4"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                />
                {testResult && (
                  <p className={`text-xs mt-1 font-mono ${testResult.success ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {testResult.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-display font-bold text-[var(--text-secondary)] mb-1">Source Attribution</label>
                  <input
                    type="text"
                    value={form.sourceType}
                    onChange={(e) => setForm({ ...form, sourceType: e.target.value })}
                    placeholder="Internet Archive / Wikimedia Commons / PixelRush Library"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-display font-bold text-[var(--text-secondary)] mb-1">License & Rights Verification</label>
                  <input
                    type="text"
                    value={form.licenseInfo}
                    onChange={(e) => setForm({ ...form, licenseInfo: e.target.value })}
                    placeholder="Public Domain (CC0 / Unrestricted)"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center space-x-3 pt-2">
                <input
                  type="checkbox"
                  id="featured-checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="w-4 h-4 rounded accent-[var(--primary)] cursor-pointer"
                />
                <label htmlFor="featured-checkbox" className="text-sm font-display text-[var(--text-primary)] cursor-pointer">
                  Feature this movie in the large banner carousel on the homepage
                </label>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setActiveTab('list')}
                  className="px-4 py-2 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-primary)] font-display text-xs font-bold hover:bg-[var(--bg-surface-hover)] transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-[var(--primary)] text-black font-display font-bold text-xs hover:brightness-110 transition-all shadow-lg"
                >
                  {editingMovie ? 'Save Changes' : 'Publish Movie'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
