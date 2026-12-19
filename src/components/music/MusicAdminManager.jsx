import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Edit3,
  Music2,
  Play,
  Plus,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import {
  addAdminTrack,
  checkStreamHealth,
  deleteAdminTrack,
  fetchMusicLibrary,
  formatDuration,
  updateAdminTrack,
  uploadAdminAudio,
} from '../../services/pixelRushMusicService.js';

const GENRE_OPTIONS = ['Hip-Hop', 'Rap', 'Pop', 'EDM', 'R&B', 'Gaming Music', 'Lo-Fi', 'Jazz', 'Rock', 'Country'];

export function MusicAdminManager({ token }) {
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState('url'); // 'url' | 'upload'
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [healthMap, setHealthMap] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [testAudioUrl, setTestAudioUrl] = useState('');

  const [form, setForm] = useState({
    title: '',
    artist: '',
    album: '',
    genre: 'Lo-Fi',
    license: 'Creative Commons BY-NC 4.0',
    licenseUrl: '',
    audioUrl: '',
    artworkUrl: '',
    durationSec: '',
  });
  const [uploadFile, setUploadFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchMusicLibrary();
      setTracks(Array.isArray(data.tracks) ? data.tracks : []);
    } catch {
      setError('Could not load music catalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const showNotice = (msg) => {
    setNotice(msg);
    setError('');
    window.setTimeout(() => setNotice((prev) => (prev === msg ? '' : prev)), 4000);
  };

  const resetForm = () => {
    setForm({
      title: '',
      artist: '',
      album: '',
      genre: 'Lo-Fi',
      license: 'Creative Commons BY-NC 4.0',
      licenseUrl: '',
      audioUrl: '',
      artworkUrl: '',
      durationSec: '',
    });
    setUploadFile(null);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      if (editingId) {
        const updated = await updateAdminTrack(token, editingId, {
          title: form.title,
          artist: form.artist,
          album: form.album,
          genre: form.genre,
          license: form.license,
          licenseUrl: form.licenseUrl,
          artworkUrl: form.artworkUrl,
        });
        setTracks((prev) => prev.map((t) => (t.id === editingId ? updated : t)));
        showNotice(`Updated "${updated.title}".`);
        resetForm();
      } else if (mode === 'upload') {
        if (!uploadFile) throw new Error('Choose an authorized audio file first.');
        const dataBase64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Could not read file.'));
          reader.readAsDataURL(uploadFile);
        });
        const created = await uploadAdminAudio(token, {
          title: form.title,
          artist: form.artist,
          album: form.album,
          genre: form.genre,
          license: form.license,
          licenseUrl: form.licenseUrl,
          artworkUrl: form.artworkUrl,
          durationSec: Number(form.durationSec || 0),
          mimeType: uploadFile.type || 'audio/mpeg',
          dataBase64,
        });
        setTracks((prev) => [created, ...prev]);
        showNotice(`Uploaded "${created.title}".`);
        resetForm();
      } else {
        const created = await addAdminTrack(token, {
          ...form,
          durationSec: Number(form.durationSec || 0),
        });
        setTracks((prev) => [created, ...prev]);
        showNotice(`Added "${created.title}".`);
        resetForm();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCheck = async (track) => {
    setHealthMap((m) => ({ ...m, [track.id]: { checking: true } }));
    const res = await checkStreamHealth(token, track.audioUrl).catch(() => ({ ok: false, status: 0 }));
    setHealthMap((m) => ({ ...m, [track.id]: { checking: false, ok: Boolean(res.ok), status: res.status || 0 } }));
  };

  const handleDelete = async (track) => {
    try {
      await deleteAdminTrack(token, track.id);
      setTracks((prev) => prev.filter((t) => t.id !== track.id));
      showNotice(`Removed "${track.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete track.');
    }
  };

  const startEdit = (track) => {
    setEditingId(track.id);
    setForm({
      title: track.title || '',
      artist: track.artist || '',
      album: track.album || '',
      genre: track.genre || 'Lo-Fi',
      license: track.license || '',
      licenseUrl: track.licenseUrl || '',
      audioUrl: track.audioUrl || '',
      artworkUrl: track.artworkUrl || '',
      durationSec: String(track.durationSec || ''),
    });
  };

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
            <Music2 className="h-5 w-5 text-[var(--accent-secondary)]" />
            PixelRush Music Management
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Upload authorized audio files, add licensed HTTPS streams, verify playback, edit metadata, and remove broken tracks.
          </p>
        </div>
        {!editingId && (
          <div className="flex gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
            <button
              type="button"
              onClick={() => setMode('url')}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                mode === 'url' ? 'bg-[var(--accent-secondary)] text-black' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Plus className="h-3.5 w-3.5" /> Add URL
            </button>
            <button
              type="button"
              onClick={() => setMode('upload')}
              className={`inline-flex items-center gap-1 rounded-md px-3 py-1 text-xs font-semibold cursor-pointer ${
                mode === 'upload' ? 'bg-[var(--accent-secondary)] text-black' : 'text-[var(--text-secondary)]'
              }`}
            >
              <Upload className="h-3.5 w-3.5" /> Upload Audio
            </button>
          </div>
        )}
      </div>

      {error && <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-300">{error}</p>}
      {notice && <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">{notice}</p>}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <input
          type="text"
          required
          value={form.title}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          placeholder="Track title *"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
        />
        <input
          type="text"
          required
          value={form.artist}
          onChange={(e) => setForm((f) => ({ ...f, artist: e.target.value }))}
          placeholder="Artist *"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
        />
        <input
          type="text"
          value={form.album}
          onChange={(e) => setForm((f) => ({ ...f, album: e.target.value }))}
          placeholder="Album name"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
        />
        <select
          value={form.genre}
          onChange={(e) => setForm((f) => ({ ...f, genre: e.target.value }))}
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
        >
          {GENRE_OPTIONS.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <input
          type="text"
          required
          value={form.license}
          onChange={(e) => setForm((f) => ({ ...f, license: e.target.value }))}
          placeholder="License / permission *"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
        />
        <input
          type="url"
          value={form.artworkUrl}
          onChange={(e) => setForm((f) => ({ ...f, artworkUrl: e.target.value }))}
          placeholder="Artwork HTTPS URL"
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]"
        />

        {!editingId && mode === 'url' && (
          <input
            type="url"
            required
            value={form.audioUrl}
            onChange={(e) => setForm((f) => ({ ...f, audioUrl: e.target.value }))}
            placeholder="Authorized audio HTTPS URL *"
            className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
          />
        )}

        {!editingId && mode === 'upload' && (
          <input
            type="file"
            accept="audio/mpeg,audio/wav,audio/ogg,audio/webm,audio/mp4,audio/aac"
            required
            onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
            className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
          />
        )}

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={submitting}
            className="pr-glow-btn flex-1 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Saving...' : editingId ? 'Save Changes' : mode === 'upload' ? 'Upload Track' : 'Add Track'}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs text-[var(--text-secondary)] cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      {testAudioUrl && (
        <div className="rounded-xl border border-[var(--accent-secondary)]/40 bg-[var(--bg-canvas)] p-3 flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-[var(--accent-secondary)]">Playback Test:</span>
          <audio controls src={testAudioUrl} className="h-8 flex-1 min-w-[200px]" />
          <button
            type="button"
            onClick={() => setTestAudioUrl('')}
            className="text-xs text-[var(--text-muted)] hover:text-white cursor-pointer"
          >
            Close
          </button>
        </div>
      )}

      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {loading ? (
          <p className="text-xs text-[var(--text-muted)]">Loading library...</p>
        ) : (
          tracks.map((t) => {
            const h = healthMap[t.id];
            return (
              <div
                key={t.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-bold text-[var(--text-primary)]">{t.title}</div>
                  <div className="truncate text-[11px] text-[var(--text-muted)]">
                    {t.artist} · {t.genre} · {formatDuration(t.durationSec)} · {t.license}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {h && !h.checking && (
                    <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${h.ok ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {h.ok ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
                      {h.status || (h.ok ? 'OK' : 'ERR')}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setTestAudioUrl(t.audioUrl)}
                    title="Test playback"
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-holly)] cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCheck(t)}
                    title="Check stream health"
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-[var(--accent-secondary)] cursor-pointer"
                  >
                    <Activity className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(t)}
                    title="Edit track"
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-secondary)] hover:text-white cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(t)}
                    title="Delete track"
                    className="rounded-lg border border-[var(--border-subtle)] p-1.5 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
