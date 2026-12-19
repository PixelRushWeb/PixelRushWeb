import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Disc3,
  ExternalLink,
  Heart,
  ListMusic,
  Music,
  Pause,
  Play,
  Plus,
  Radio,
  Trash2,
  Volume2,
} from 'lucide-react';
import { parseMusicEmbedUrl, type MusicSource } from '../utils/pixelrushLogic';

interface SavedTrack {
  id: string;
  title: string;
  source: MusicSource;
  embedUrl: string;
  openUrl: string;
  playlist?: string;
}

const STORAGE_KEY = 'pixelrush_music_library_v2';
const FAV_KEY = 'pixelrush_music_favs_v1';
const RECENT_KEY = 'pixelrush_music_recent_v1';
const PLAYLIST_KEY = 'pixelrush_music_playlists_v1';

const STARTER_TRACKS: SavedTrack[] = [
  {
    id: 'sp-xmas-lofi',
    title: 'Spotify — Cozy Christmas Lofi',
    source: 'spotify',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DX6R7QUWePReA?utm_source=generator&theme=0',
    openUrl: 'https://open.spotify.com/playlist/37i9dQZF1DX6R7QUWePReA',
    playlist: 'Holiday Chill',
  },
  {
    id: 'sp-lofi-beats',
    title: 'Spotify — Lofi Beats',
    source: 'spotify',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DWWQRwui0ExPn?utm_source=generator&theme=0',
    openUrl: 'https://open.spotify.com/playlist/37i9dQZF1DWWQRwui0ExPn',
    playlist: 'Focus',
  },
  {
    id: 'sp-gaming-chill',
    title: 'Spotify — Synthwave Outrun',
    source: 'spotify',
    embedUrl: 'https://open.spotify.com/embed/playlist/37i9dQZF1DXdLEN7aqioXM?utm_source=generator&theme=0',
    openUrl: 'https://open.spotify.com/playlist/37i9dQZF1DXdLEN7aqioXM',
    playlist: 'Gaming',
  },
  {
    id: 'yt-lofi-girl',
    title: 'YouTube Music — Lofi Hip Hop Radio',
    source: 'youtube',
    embedUrl: 'https://www.youtube-nocookie.com/embed/jfKfPfyJRdk',
    openUrl: 'https://music.youtube.com/watch?v=jfKfPfyJRdk',
    playlist: 'Focus',
  },
  {
    id: 'yt-synth-chill',
    title: 'YouTube Music — Synthwave Radio',
    source: 'youtube',
    embedUrl: 'https://www.youtube-nocookie.com/embed/4xDzrJKXOOY',
    openUrl: 'https://music.youtube.com/watch?v=4xDzrJKXOOY',
    playlist: 'Gaming',
  },
];

const LOFI_STATIONS = [
  {
    id: 'holiday-fireplace',
    name: 'Holiday Hearth Carols',
    mood: 'Warm winter chimes & fireplace pads',
    bpm: 74,
    chords: [
      [261.63, 329.63, 392, 493.88],
      [220, 261.63, 329.63, 392],
      [174.61, 220, 261.63, 349.23],
      [196, 246.94, 293.66, 392],
    ],
  },
  {
    id: 'midnight',
    name: 'Midnight Neon',
    mood: 'Warm pads & mellow pulse',
    bpm: 78,
    chords: [
      [220, 261.63, 329.63, 392],
      [174.61, 220, 261.63, 329.63],
      [196, 246.94, 293.66, 392],
      [164.81, 196, 246.94, 329.63],
    ],
  },
  {
    id: 'arcade-chill',
    name: 'Arcade Chillwave',
    mood: 'Soft retro arpeggios',
    bpm: 92,
    chords: [
      [293.66, 349.23, 440, 523.25],
      [220, 261.63, 329.63, 392],
      [233.08, 293.66, 349.23, 440],
      [261.63, 329.63, 392, 493.88],
    ],
  },
  {
    id: 'calm-reset',
    name: 'Calm Reset',
    mood: 'Slow ambient breathing pad',
    bpm: 60,
    chords: [
      [196, 246.94, 293.66, 392],
      [174.61, 220, 261.63, 349.23],
      [164.81, 196, 246.94, 329.63],
      [146.83, 196, 220, 293.66],
    ],
  },
] as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function MusicView() {
  const [tracks, setTracks] = useState<SavedTrack[]>(() => readJson(STORAGE_KEY, STARTER_TRACKS));
  const [favIds, setFavIds] = useState<string[]>(() => readJson(FAV_KEY, []));
  const [recentIds, setRecentIds] = useState<string[]>(() => readJson(RECENT_KEY, ['sp-xmas-lofi']));
  const [playlists, setPlaylists] = useState<string[]>(() =>
    readJson(PLAYLIST_KEY, ['Holiday Chill', 'Focus', 'Gaming']),
  );
  const [activePlaylist, setActivePlaylist] = useState<string>('All');
  const [newPlaylistName, setNewPlaylistName] = useState('');

  const [mode, setMode] = useState<'spotify' | 'youtube' | 'radio'>('spotify');
  const [activeTrackId, setActiveTrackId] = useState<string>(() => STARTER_TRACKS[0].id);

  // Add link form
  const [titleInput, setTitleInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [targetPlaylist, setTargetPlaylist] = useState('Holiday Chill');
  const [formError, setFormError] = useState('');

  // Built-in Lo-Fi Synth Radio
  const [stationId, setStationId] = useState<string>(LOFI_STATIONS[0].id);
  const [isRadioPlaying, setIsRadioPlaying] = useState(false);
  const [radioVolume, setRadioVolume] = useState(0.4);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const stepRef = useRef(0);

  useEffect(() => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(tracks)); } catch {} }, [tracks]);
  useEffect(() => { try { localStorage.setItem(FAV_KEY, JSON.stringify(favIds)); } catch {} }, [favIds]);
  useEffect(() => { try { localStorage.setItem(RECENT_KEY, JSON.stringify(recentIds)); } catch {} }, [recentIds]);
  useEffect(() => { try { localStorage.setItem(PLAYLIST_KEY, JSON.stringify(playlists)); } catch {} }, [playlists]);

  const stopRadio = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setIsRadioPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  useEffect(() => {
    if (gainRef.current && audioCtxRef.current) {
      gainRef.current.gain.setTargetAtTime(radioVolume * 0.2, audioCtxRef.current.currentTime, 0.08);
    }
  }, [radioVolume]);

  const startRadio = useCallback(
    (targetStationId: string) => {
      const station = LOFI_STATIONS.find((s) => s.id === targetStationId) ?? LOFI_STATIONS[0];
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (!gainRef.current) {
        const master = ctx.createGain();
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1150;
        master.gain.value = radioVolume * 0.2;
        master.connect(filter);
        filter.connect(ctx.destination);
        gainRef.current = master;
      }
      const playChord = () => {
        if (!audioCtxRef.current || !gainRef.current) return;
        const c = audioCtxRef.current;
        const now = c.currentTime;
        const chord = station.chords[stepRef.current % station.chords.length];
        stepRef.current += 1;
        const barDur = (60 / station.bpm) * 4;
        chord.forEach((freq, idx) => {
          const osc = c.createOscillator();
          const g = c.createGain();
          osc.type = idx === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq * (idx === 0 ? 0.5 : 1), now);
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(idx === 0 ? 0.3 : 0.16, now + 0.35);
          g.gain.exponentialRampToValueAtTime(0.001, now + barDur);
          osc.connect(g);
          g.connect(gainRef.current!);
          osc.start(now);
          osc.stop(now + barDur + 0.05);
        });
      };
      playChord();
      timerRef.current = window.setInterval(playChord, (60 / station.bpm) * 4 * 1000);
      setStationId(station.id);
      setIsRadioPlaying(true);
    },
    [radioVolume],
  );

  const selectTrack = (trk: SavedTrack) => {
    setMode(trk.source);
    setActiveTrackId(trk.id);
    setRecentIds((prev) => [trk.id, ...prev.filter((id) => id !== trk.id)].slice(0, 8));
  };

  const toggleFav = (id: string) => {
    setFavIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleAddPlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newPlaylistName.trim().slice(0, 28);
    if (!clean || playlists.includes(clean)) return;
    setPlaylists((prev) => [...prev, clean]);
    setTargetPlaylist(clean);
    setNewPlaylistName('');
  };

  const handleAddTrack = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const parsed = parseMusicEmbedUrl(urlInput);
    if (!parsed.ok) {
      setFormError(parsed.error);
      return;
    }
    const next: SavedTrack = {
      id: `trk-${Date.now()}`,
      title: titleInput.trim().slice(0, 60) || (parsed.source === 'spotify' ? 'Spotify Track' : 'YouTube Music Track'),
      source: parsed.source,
      embedUrl: parsed.embedUrl,
      openUrl: parsed.openUrl,
      playlist: targetPlaylist,
    };
    setTracks((prev) => [next, ...prev]);
    selectTrack(next);
    setTitleInput('');
    setUrlInput('');
  };

  const activeTrack =
    tracks.find((t) => t.id === activeTrackId) ?? tracks.find((t) => t.source === mode) ?? null;

  const filteredTracks = tracks.filter((t) => {
    if (activePlaylist === 'Favorites') return favIds.includes(t.id);
    if (activePlaylist === 'Recently Played') return recentIds.includes(t.id);
    if (activePlaylist !== 'All') return t.playlist === activePlaylist;
    return true;
  });
  const recentTracks = recentIds.map((id) => tracks.find((t) => t.id === id)).filter(Boolean) as SavedTrack[];
  const activeStation = LOFI_STATIONS.find((s) => s.id === stationId) ?? LOFI_STATIONS[0];

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">Music</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Play Spotify, YouTube Music, or Holiday Lo-Fi Radio with playlists, favorites, recently played, and volume controls.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shrink-0">
          {([
            { id: 'spotify', label: 'Spotify', icon: Disc3 },
            { id: 'youtube', label: 'YouTube Music', icon: Music },
            { id: 'radio', label: 'Holiday Radio', icon: Radio },
          ] as const).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id !== 'radio' && isRadioPlaying) stopRadio();
                  setMode(item.id);
                }}
                className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  mode === item.id ? 'pr-glow-btn' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Add track to playlist */}
      <form onSubmit={handleAddTrack} className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 md:grid-cols-12">
        <input
          type="text"
          value={titleInput}
          onChange={(e) => setTitleInput(e.target.value)}
          placeholder="Track title"
          className="md:col-span-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
        />
        <input
          type="text"
          value={urlInput}
          onChange={(e) => setUrlInput(e.target.value)}
          placeholder="Paste Spotify or YouTube Music URL"
          className="md:col-span-5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-xs text-[var(--text-primary)]"
        />
        <select
          value={targetPlaylist}
          onChange={(e) => setTargetPlaylist(e.target.value)}
          className="md:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-2 text-xs text-[var(--text-primary)]"
        >
          {playlists.map((pl) => <option key={pl} value={pl}>{pl}</option>)}
        </select>
        <button type="submit" className="md:col-span-2 pr-glow-btn inline-flex items-center justify-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold cursor-pointer">
          <Plus className="h-4 w-4" aria-hidden="true" />
          Save
        </button>
        {formError && <p className="md:col-span-12 text-xs text-rose-400">{formError}</p>}
      </form>

      {/* Radio Control Strip (persistent Play/Pause & Volume) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => (isRadioPlaying ? stopRadio() : startRadio(activeStation.id))}
            className="pr-glow-btn inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold cursor-pointer"
          >
            {isRadioPlaying ? <Pause className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
            {isRadioPlaying ? 'Pause Radio' : 'Play Holiday Radio'}
          </button>
          <span className="text-xs text-[var(--text-secondary)]">
            {isRadioPlaying ? `Playing: ${activeStation.name}` : `Ready: ${activeStation.name}`}
          </span>
        </div>
        <div className="flex items-center gap-2.5 min-w-[190px]">
          <Volume2 className="h-4 w-4 text-[var(--accent-secondary)] shrink-0" aria-hidden="true" />
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={radioVolume}
            onChange={(e) => setRadioVolume(Number(e.target.value))}
            aria-label="Music radio volume"
            className="flex-1 accent-[var(--accent-primary)]"
          />
          <span className="font-mono text-xs text-[var(--text-muted)] w-8 text-right">{Math.round(radioVolume * 100)}%</span>
        </div>
      </div>

      {mode === 'radio' ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {LOFI_STATIONS.map((station) => {
            const active = station.id === activeStation.id && isRadioPlaying;
            return (
              <button
                key={station.id}
                type="button"
                onClick={() => (active ? stopRadio() : startRadio(station.id))}
                className={`flex items-center justify-between rounded-2xl border p-5 text-left cursor-pointer ${
                  station.id === activeStation.id
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
                }`}
              >
                <div>
                  <div className="font-display text-lg font-bold text-[var(--text-primary)]">{station.name}</div>
                  <div className="text-xs text-[var(--text-secondary)]">{station.mood} · {station.bpm} BPM</div>
                </div>
                {active ? <Pause className="h-5 w-5 text-amber-300" /> : <Play className="h-5 w-5 text-[var(--accent-primary)]" />}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3 text-xs">
              <span className="font-bold text-[var(--text-primary)] truncate">
                {activeTrack ? activeTrack.title : 'Select a track'}
              </span>
              {activeTrack && (
                <a href={activeTrack.openUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[var(--accent-secondary)] hover:underline">
                  Open <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
            {activeTrack && (
              <iframe
                key={activeTrack.id}
                src={activeTrack.embedUrl}
                title={activeTrack.title}
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className={`w-full border-0 bg-[var(--bg-canvas)] ${activeTrack.source === 'spotify' ? 'h-[380px]' : 'aspect-video'}`}
              />
            )}
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {['All', 'Favorites', 'Recently Played', ...playlists].map((pl) => (
                <button
                  key={pl}
                  type="button"
                  onClick={() => setActivePlaylist(pl)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                    activePlaylist === pl
                      ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'
                  }`}
                >
                  {pl === 'Favorites' && <Heart className="h-3 w-3" />}
                  {pl === 'Recently Played' && <Clock className="h-3 w-3" />}
                  {pl === 'All' && <ListMusic className="h-3 w-3" />}
                  {pl}
                </button>
              ))}
            </div>

            <form onSubmit={handleAddPlaylist} className="flex gap-2">
              <input
                type="text"
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="New playlist name..."
                className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
              />
              <button type="submit" className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer hover:border-[var(--accent-primary)]">
                + Playlist
              </button>
            </form>

            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {filteredTracks.map((trk) => {
                const fav = favIds.includes(trk.id);
                return (
                  <div
                    key={trk.id}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 ${
                      activeTrack?.id === trk.id
                        ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]'
                    }`}
                  >
                    <button type="button" onClick={() => selectTrack(trk)} className="min-w-0 flex-1 text-left cursor-pointer">
                      <div className="truncate text-xs font-bold text-[var(--text-primary)]">{trk.title}</div>
                      <div className="text-[10px] text-[var(--text-muted)]">{trk.source} · {trk.playlist || 'General'}</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFav(trk.id)}
                      aria-label={`Favorite ${trk.title}`}
                      className={`p-1 cursor-pointer ${fav ? 'text-rose-400' : 'text-[var(--text-muted)] hover:text-rose-400'}`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${fav ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTracks((prev) => prev.filter((x) => x.id !== trk.id))}
                      aria-label={`Remove ${trk.title}`}
                      className="p-1 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {recentTracks.length > 0 && (
              <div className="border-t border-[var(--border-subtle)] pt-3">
                <div className="text-[11px] font-semibold text-[var(--text-muted)] mb-1.5">Recently Played</div>
                <div className="flex flex-wrap gap-1.5">
                  {recentTracks.slice(0, 4).map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => selectTrack(r)}
                      className="rounded bg-[var(--bg-canvas)] px-2 py-1 text-[10px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer truncate max-w-[160px]"
                    >
                      {r.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
