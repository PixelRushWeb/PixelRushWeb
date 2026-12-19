import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, Heart, Lock, Plus, Search, Square, Trash2, Volume2, X, } from 'lucide-react';
import { SYNTH_CATEGORIES, SYNTH_SOUNDS } from '../utils/pixelrushLogic';
import { isStaticToken, staticUnlockVip } from '../utils/staticAuth';
const FAV_SOUNDS_KEY = 'pixelrush_fav_sounds_v1';
function loadFavoriteSounds() {
    try {
        const raw = localStorage.getItem(FAV_SOUNDS_KEY);
        if (!raw)
            return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
    }
    catch {
        return [];
    }
}
export function SoundboardView({ user, token, onUserUpdated, onOpenAuth }) {
    const [pin, setPin] = useState('');
    const [error, setError] = useState('');
    const [unlocked, setUnlocked] = useState(false);
    const [vipPinConfigured, setVipPinConfigured] = useState(true);
    const [embeds, setEmbeds] = useState([]);
    // Built-in PixelRush Soundboard controls
    const [volume, setVolume] = useState(0.55);
    const [pitch, setPitch] = useState(1.0);
    const [overlapMode, setOverlapMode] = useState(true);
    const [category, setCategory] = useState('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [favoriteIds, setFavoriteIds] = useState(() => loadFavoriteSounds());
    const [playingId, setPlayingId] = useState(null);
    // Optional SoundboardMax embed form
    const [newTitle, setNewTitle] = useState('');
    const [newUrl, setNewUrl] = useState('');
    const [embedError, setEmbedError] = useState('');
    const audioCtxRef = useRef(null);
    const activeNodesRef = useRef([]);
    useEffect(() => {
        let active = true;
        async function load() {
            if (!token) {
                setUnlocked(false);
                return;
            }
            if (isStaticToken(token)) {
                const hasVip = Boolean(user?.vip || user?.role === 'owner' || user?.role === 'admin');
                setUnlocked(hasVip);
                setVipPinConfigured(true);
                setEmbeds([]);
                return;
            }
            try {
                const res = await fetch('/api/soundboard', {
                    headers: { Authorization: `Bearer ${token}` },
                });
                if (!res.ok || !(res.headers.get('content-type') || '').includes('application/json'))
                    return;
                const data = await res.json();
                if (!active)
                    return;
                setUnlocked(Boolean(data.unlocked));
                setVipPinConfigured(Boolean(data.vipPinConfigured));
                setEmbeds(Array.isArray(data.embeds) ? data.embeds : []);
            }
            catch {
                // ignore transient network errors
            }
        }
        load();
        return () => {
            active = false;
        };
    }, [token, user?.vip, user?.role]);
    useEffect(() => {
        try {
            localStorage.setItem(FAV_SOUNDS_KEY, JSON.stringify(favoriteIds));
        }
        catch {
            // ignore storage errors
        }
    }, [favoriteIds]);
    const toggleFavoriteSound = (id) => {
        setFavoriteIds((prev) => prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]);
    };
    const stopAllSounds = useCallback(() => {
        for (const node of activeNodesRef.current) {
            try {
                node.stop();
            }
            catch {
                // already stopped
            }
        }
        activeNodesRef.current = [];
        setPlayingId(null);
    }, []);
    const playSynth = useCallback((id) => {
        try {
            if (!overlapMode) {
                stopAllSounds();
            }
            if (!audioCtxRef.current) {
                audioCtxRef.current = new (window.AudioContext ||
                    window.webkitAudioContext)();
            }
            const ctx = audioCtxRef.current;
            if (ctx.state === 'suspended') {
                ctx.resume().catch(() => { });
            }
            const now = ctx.currentTime;
            const p = pitch;
            const register = (node) => {
                activeNodesRef.current.push(node);
                node.addEventListener('ended', () => {
                    activeNodesRef.current = activeNodesRef.current.filter((n) => n !== node);
                });
            };
            const tone = (freq, endFreq, startOffset, dur, type = 'sawtooth', gainScale = 0.25) => {
                const osc = ctx.createOscillator();
                const g = ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(Math.max(30, freq * p), now + startOffset);
                osc.frequency.exponentialRampToValueAtTime(Math.max(25, endFreq * p), now + startOffset + dur);
                g.gain.setValueAtTime(Math.max(0.001, volume * gainScale), now + startOffset);
                g.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
                osc.connect(g);
                g.connect(ctx.destination);
                register(osc);
                osc.start(now + startOffset);
                osc.stop(now + startOffset + dur);
            };
            const noise = (startOffset, dur, filterType, freq, gainScale = 0.25) => {
                const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * dur));
                const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i += 1) {
                    data[i] = Math.random() * 2 - 1;
                }
                const src = ctx.createBufferSource();
                src.buffer = buffer;
                const filter = ctx.createBiquadFilter();
                filter.type = filterType;
                filter.frequency.setValueAtTime(Math.max(80, freq * p), now + startOffset);
                const g = ctx.createGain();
                g.gain.setValueAtTime(Math.max(0.001, volume * gainScale), now + startOffset);
                g.gain.exponentialRampToValueAtTime(0.001, now + startOffset + dur);
                src.connect(filter);
                filter.connect(g);
                g.connect(ctx.destination);
                register(src);
                src.start(now + startOffset);
                src.stop(now + startOffset + dur);
            };
            switch (id) {
                case 'vineboom':
                    tone(130, 36, 0, 0.72, 'sine', 0.52);
                    tone(92, 30, 0, 0.55, 'triangle', 0.34);
                    noise(0, 0.14, 'lowpass', 240, 0.2);
                    break;
                case 'dramatic':
                    tone(110, 110, 0, 0.65, 'sawtooth', 0.2);
                    tone(165, 165, 0, 0.65, 'sawtooth', 0.16);
                    tone(220, 214, 0, 0.72, 'triangle', 0.24);
                    break;
                case 'plottwist':
                    tone(440, 440, 0, 0.14, 'sawtooth', 0.2);
                    tone(415, 415, 0.16, 0.14, 'sawtooth', 0.2);
                    tone(311, 294, 0.34, 0.45, 'sawtooth', 0.26);
                    break;
                case 'rewind':
                    noise(0, 0.26, 'bandpass', 1800, 0.26);
                    tone(1600, 240, 0, 0.14, 'sawtooth', 0.18);
                    tone(260, 1500, 0.14, 0.16, 'sawtooth', 0.16);
                    break;
                case 'sadviolin':
                    tone(659, 648, 0, 0.38, 'triangle', 0.22);
                    tone(587, 578, 0.39, 0.38, 'triangle', 0.22);
                    tone(523, 505, 0.78, 0.58, 'triangle', 0.24);
                    break;
                case 'sparkle':
                    tone(1046, 1319, 0, 0.12, 'sine', 0.18);
                    tone(1319, 1568, 0.08, 0.14, 'sine', 0.18);
                    tone(1568, 2093, 0.16, 0.28, 'triangle', 0.18);
                    break;
                case 'popclick':
                    tone(420, 920, 0, 0.075, 'sine', 0.32);
                    break;
                case 'waitwhat':
                    tone(784, 784, 0, 0.12, 'sine', 0.22);
                    tone(622, 622, 0.14, 0.12, 'sine', 0.22);
                    tone(587, 540, 0.28, 0.32, 'triangle', 0.22);
                    break;
                case 'airhorn':
                    tone(440, 440, 0, 0.26, 'sawtooth', 0.18);
                    tone(554, 554, 0, 0.26, 'sawtooth', 0.18);
                    tone(440, 430, 0.29, 0.36, 'sawtooth', 0.2);
                    tone(554, 540, 0.29, 0.36, 'sawtooth', 0.2);
                    break;
                case 'boom':
                    tone(145, 34, 0, 0.65, 'sine', 0.45);
                    tone(85, 30, 0, 0.4, 'triangle', 0.22);
                    break;
                case 'clap':
                    for (let i = 0; i < 4; i += 1) {
                        noise(i * 0.055, 0.11, 'bandpass', 1400 + i * 180, 0.24);
                    }
                    noise(0.24, 0.22, 'bandpass', 1800, 0.2);
                    break;
                case 'cheer':
                    noise(0, 0.9, 'bandpass', 950, 0.18);
                    noise(0.08, 0.85, 'highpass', 1600, 0.12);
                    tone(523, 659, 0.05, 0.4, 'triangle', 0.08);
                    break;
                case 'victory':
                    tone(523, 523, 0, 0.12, 'triangle');
                    tone(659, 659, 0.12, 0.12, 'triangle');
                    tone(784, 784, 0.24, 0.12, 'triangle');
                    tone(1046, 1046, 0.36, 0.45, 'triangle', 0.28);
                    break;
                case 'coin':
                    tone(988, 988, 0, 0.07, 'square', 0.16);
                    tone(1319, 1319, 0.07, 0.26, 'square', 0.18);
                    break;
                case 'levelup':
                    tone(440, 440, 0, 0.08, 'triangle');
                    tone(554, 554, 0.08, 0.08, 'triangle');
                    tone(659, 659, 0.16, 0.08, 'triangle');
                    tone(880, 880, 0.24, 0.36, 'triangle');
                    break;
                case 'jump':
                    tone(260, 720, 0, 0.18, 'square', 0.18);
                    break;
                case 'powerup':
                    for (let i = 0; i < 6; i += 1) {
                        tone(300 + i * 110, 360 + i * 110, i * 0.045, 0.07, 'square', 0.15);
                    }
                    break;
                case 'countdown':
                    tone(440, 440, 0, 0.14, 'square', 0.18);
                    tone(440, 440, 0.26, 0.14, 'square', 0.18);
                    tone(880, 880, 0.52, 0.38, 'sawtooth', 0.22);
                    break;
                case 'rimshot':
                    tone(220, 110, 0, 0.08, 'triangle', 0.3);
                    tone(160, 80, 0.14, 0.08, 'triangle', 0.3);
                    noise(0.28, 0.28, 'highpass', 2800, 0.26);
                    break;
                case 'bruh':
                    tone(165, 86, 0, 0.42, 'sawtooth', 0.28);
                    tone(120, 70, 0, 0.42, 'triangle', 0.2);
                    break;
                case 'fail':
                    tone(330, 310, 0, 0.22, 'sawtooth', 0.2);
                    tone(294, 270, 0.24, 0.22, 'sawtooth', 0.2);
                    tone(247, 175, 0.48, 0.48, 'sawtooth', 0.22);
                    break;
                case 'boing':
                    tone(190, 560, 0, 0.11, 'sine', 0.3);
                    tone(560, 260, 0.11, 0.11, 'sine', 0.26);
                    tone(260, 480, 0.22, 0.12, 'sine', 0.22);
                    tone(480, 300, 0.34, 0.16, 'sine', 0.18);
                    break;
                case 'laser':
                    tone(1280, 130, 0, 0.22, 'sawtooth', 0.22);
                    break;
                case 'glitch':
                    tone(820, 200, 0, 0.06, 'square', 0.18);
                    noise(0.05, 0.06, 'bandpass', 2400, 0.22);
                    tone(1200, 180, 0.1, 0.07, 'sawtooth', 0.18);
                    tone(540, 960, 0.17, 0.1, 'square', 0.16);
                    break;
                case 'warp':
                    tone(180, 1400, 0, 0.36, 'sawtooth', 0.18);
                    tone(120, 980, 0.05, 0.4, 'sine', 0.2);
                    break;
                case 'explosion':
                    noise(0, 0.65, 'lowpass', 620, 0.42);
                    tone(120, 32, 0, 0.48, 'sine', 0.34);
                    break;
                case 'siren':
                    tone(580, 920, 0, 0.22, 'square', 0.15);
                    tone(920, 580, 0.22, 0.22, 'square', 0.15);
                    tone(580, 920, 0.44, 0.22, 'square', 0.15);
                    break;
                case 'buzzer':
                    tone(145, 140, 0, 0.34, 'sawtooth', 0.24);
                    tone(152, 146, 0, 0.34, 'square', 0.18);
                    break;
                case 'radar':
                    tone(1480, 1480, 0, 0.26, 'sine', 0.2);
                    tone(1480, 1480, 0.34, 0.22, 'sine', 0.12);
                    break;
                case 'bell':
                    tone(1046, 1046, 0, 0.55, 'sine', 0.24);
                    tone(2093, 2093, 0, 0.3, 'triangle', 0.1);
                    break;
                case 'whoosh':
                    noise(0, 0.42, 'bandpass', 480, 0.3);
                    noise(0.06, 0.32, 'highpass', 1800, 0.14);
                    break;
                default:
                    tone(880, 880, 0, 0.1, 'sine', 0.22);
                    tone(1174, 1174, 0.11, 0.2, 'sine', 0.22);
                    break;
            }
            setPlayingId(id);
            window.setTimeout(() => {
                setPlayingId((curr) => (curr === id ? null : curr));
            }, 280);
        }
        catch {
            // Audio context blocked
        }
    }, [overlapMode, pitch, stopAllSounds, volume]);
    // Keyboard hotkey support when unlocked and not typing in an input
    useEffect(() => {
        if (!unlocked)
            return;
        const onKeyDown = (e) => {
            const target = e.target;
            if (target &&
                (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
                return;
            }
            if (e.metaKey || e.ctrlKey || e.altKey)
                return;
            const key = e.key.toUpperCase();
            if (key === 'ESCAPE') {
                stopAllSounds();
                return;
            }
            const match = SYNTH_SOUNDS.find((s) => s.hotkey?.toUpperCase() === key);
            if (match) {
                e.preventDefault();
                playSynth(match.id);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [playSynth, stopAllSounds, unlocked]);
    const handleUnlock = async (e) => {
        e.preventDefault();
        setError('');
        if (!token || !user) {
            onOpenAuth();
            return;
        }
        if (isStaticToken(token)) {
            if (!pin.trim()) {
                setError('Enter any PIN (4+ characters) to unlock VIP Soundboard in browser mode.');
                return;
            }
            const res = staticUnlockVip(user.id);
            if (res.ok && res.user) {
                setUnlocked(true);
                setPin('');
                onUserUpdated(res.user);
            }
            return;
        }
        try {
            const res = await fetch('/api/soundboard/unlock', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ pin }),
            });
            const data = await res.json();
            if (!res.ok) {
                setError(data?.error || 'Could not unlock VIP.');
                return;
            }
            setUnlocked(true);
            setPin('');
            setEmbeds(Array.isArray(data.embeds) ? data.embeds : []);
            if (data.user)
                onUserUpdated(data.user);
        }
        catch {
            setError('Server error while checking PIN.');
        }
    };
    const handleAddEmbed = async (e) => {
        e.preventDefault();
        setEmbedError('');
        if (!token)
            return;
        try {
            const res = await fetch('/api/soundboard/embeds', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ title: newTitle, url: newUrl }),
            });
            const data = await res.json();
            if (!res.ok) {
                setEmbedError(data?.error || 'Could not add SoundboardMax embed.');
                return;
            }
            setEmbeds((prev) => [data.embed, ...prev]);
            setNewTitle('');
            setNewUrl('');
        }
        catch {
            setEmbedError('Server error while saving embed.');
        }
    };
    const handleDeleteEmbed = async (id) => {
        if (!token)
            return;
        try {
            const res = await fetch(`/api/soundboard/embeds/${id}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${token}` },
            });
            if (res.ok) {
                setEmbeds((prev) => prev.filter((e) => e.id !== id));
            }
        }
        catch {
            // ignore
        }
    };
    const filteredSounds = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return SYNTH_SOUNDS.filter((sound) => {
            if (category === 'Favorites' && !favoriteIds.includes(sound.id))
                return false;
            if (category !== 'All' && category !== 'Favorites' && sound.category !== category)
                return false;
            if (q && !sound.label.toLowerCase().includes(q) && !sound.category.toLowerCase().includes(q)) {
                return false;
            }
            return true;
        });
    }, [category, favoriteIds, searchQuery]);
    if (!user) {
        return (<section className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--accent-primary)]">
            <Lock className="h-7 w-7" aria-hidden="true"/>
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-[var(--text-primary)]">
            VIP Soundboard
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Sign in with your PixelRush account to unlock the built-in 32-sound arcade and viral deck with a VIP PIN or staff grant.
          </p>
          <button type="button" onClick={onOpenAuth} className="pr-glow-btn mt-6 rounded-lg px-6 py-2.5 text-sm font-semibold cursor-pointer">
            Sign in to unlock
          </button>
        </div>
      </section>);
    }
    if (!unlocked) {
        return (<section className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--accent-secondary)]">
            <Lock className="h-7 w-7" aria-hidden="true"/>
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-[var(--text-primary)]">
            VIP Soundboard Locked
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Enter your VIP PIN to unlock the built-in PixelRush Soundboard and earn the VIP chat tag, or ask an Admin to grant VIP in the Staff Control Panel.
          </p>

          {!vipPinConfigured ? (<p className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)]">
              The VIP PIN has not been set yet. Ask the Owner to set it in the Staff Control Panel (or via the <code className="font-mono">VIP_PIN</code> secret).
            </p>) : (<form onSubmit={handleUnlock} className="mt-6 space-y-3 text-left">
              <label htmlFor="vip-pin" className="block text-xs font-medium text-[var(--text-secondary)]">
                VIP PIN
              </label>
              <input id="vip-pin" type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="Enter VIP PIN" className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-2.5 text-center font-mono text-lg tracking-[0.25em] text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25"/>
              {error && (<p className="text-xs font-medium text-rose-400" role="alert">
                  {error}
                </p>)}
              <button type="submit" className="pr-glow-btn w-full rounded-lg py-2.5 text-sm font-semibold cursor-pointer">
                Unlock VIP Soundboard
              </button>
            </form>)}
        </div>
      </section>);
    }
    return (<section className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[var(--accent-secondary)]">VIP Access Unlocked</p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            PixelRush Soundboard
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            32 original synthesized sounds including the new Viral (TikTok-style) pack. Press any hotkey badge or click a pad to play.
          </p>
        </div>
        <button type="button" onClick={stopAllSounds} className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer shrink-0">
          <Square className="h-3.5 w-3.5 fill-current" aria-hidden="true"/>
          Stop All (Esc)
        </button>
      </div>

      {/* Mixer Bar: Volume, Pitch, Overlap */}
      <div className="grid grid-cols-1 gap-4 md:gap-7 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4 md:grid-cols-12 md:items-center">
        <div className="flex items-center gap-3 md:col-span-4">
          <Volume2 className="h-4 w-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true"/>
          <label htmlFor="sb-volume" className="text-xs font-semibold text-[var(--text-secondary)] shrink-0">
            Volume
          </label>
          <input id="sb-volume" type="range" min="0" max="1" step="0.05" value={volume} onChange={(e) => setVolume(Number(e.target.value))} className="flex-1 accent-[var(--accent-primary)]"/>
          <span className="font-mono text-xs text-[var(--text-muted)] w-9 text-right tabular-nums">
            {Math.round(volume * 100)}%
          </span>
        </div>

        <div className="flex items-center gap-3 md:col-span-4">
          <label htmlFor="sb-pitch" className="text-xs font-semibold text-[var(--text-secondary)] shrink-0">
            Pitch
          </label>
          <input id="sb-pitch" type="range" min="0.6" max="1.6" step="0.05" value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="flex-1 accent-[var(--accent-secondary)]"/>
          <span className="font-mono text-xs text-[var(--text-muted)] w-10 text-right tabular-nums">
            {pitch.toFixed(2)}x
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 md:col-span-4 md:justify-end">
          <button type="button" onClick={() => setOverlapMode((v) => !v)} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${overlapMode
            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--text-primary)]'
            : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-white'}`}>
            Overlap Mode: {overlapMode ? 'On' : 'Off'}
          </button>
          <button type="button" onClick={() => {
            setVolume(0.55);
            setPitch(1.0);
        }} className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
            Reset
          </button>
        </div>
      </div>

      {/* Category tabs + Search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Filter sound effects" className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1">
          {SYNTH_CATEGORIES.map((cat) => (<button key={cat} type="button" role="tab" aria-selected={category === cat} onClick={() => setCategory(cat)} className={`rounded-md px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${category === cat
                ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}>
              {cat}
              {cat === 'Favorites' && favoriteIds.length > 0 ? ` (${favoriteIds.length})` : ''}
            </button>))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" aria-hidden="true"/>
          <input type="search" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search sounds..." aria-label="Search sounds" className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] py-2 pl-9 pr-9 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"/>
          {searchQuery && (<button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
              <X className="h-4 w-4" aria-hidden="true"/>
            </button>)}
        </div>
      </div>

      {/* 24-Pad Sound Grid */}
      {filteredSounds.length === 0 ? (<div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center text-sm text-[var(--text-secondary)]">
          No sounds match your filter. Click the heart icon on any sound pad to save favorites here.
        </div>) : (<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {filteredSounds.map((sound) => {
                const isFav = favoriteIds.includes(sound.id);
                const isActive = playingId === sound.id;
                return (<div key={sound.id} className={`relative flex flex-col justify-between rounded-xl border bg-[var(--bg-surface)] p-4 transition-all ${isActive
                        ? 'scale-[0.98] border-[var(--accent-primary)] shadow-[0_0_24px_rgba(168,85,247,0.35)]'
                        : 'border-[var(--border-subtle)] hover:border-[var(--accent-primary)]/70'}`}>
                <div className="flex items-start justify-between gap-2">
                  <span className="h-2.5 w-10 rounded-full mt-1" style={{ backgroundColor: sound.color }}/>
                  <div className="flex items-center gap-1.5">
                    {sound.hotkey && (<kbd className="rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--text-muted)]">
                        {sound.hotkey}
                      </kbd>)}
                    <button type="button" onClick={() => toggleFavoriteSound(sound.id)} aria-label={isFav ? `Unfavorite ${sound.label}` : `Favorite ${sound.label}`} className={`rounded p-1 cursor-pointer ${isFav ? 'text-rose-400' : 'text-[var(--text-muted)] hover:text-rose-300'}`}>
                      <Heart className={`h-3.5 w-3.5 ${isFav ? 'fill-current' : ''}`} aria-hidden="true"/>
                    </button>
                  </div>
                </div>

                <button type="button" onClick={() => playSynth(sound.id)} className="mt-3 text-left cursor-pointer">
                  <span className="block font-display text-base font-bold text-[var(--text-primary)]">
                    {sound.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-[var(--text-muted)]">
                    {sound.category}
                  </span>
                </button>
              </div>);
            })}
        </div>)}

      {/* Optional SoundboardMax Embed Pinner */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Pin an Official SoundboardMax Embed
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              PixelRush does not copy third-party audio files from soundboardmax.com. You can open SoundboardMax directly or paste an official embed URL below to pin it for VIPs.
            </p>
          </div>
          <a href="https://soundboardmax.com" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:underline shrink-0">
            Visit soundboardmax.com
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true"/>
          </a>
        </div>

        <form onSubmit={handleAddEmbed} className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <input type="text" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Sound name" aria-label="Sound title" className="md:col-span-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"/>
          <input type="text" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} placeholder="https://soundboardmax.com/... or <iframe> snippet" aria-label="SoundboardMax embed URL" className="md:col-span-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 font-mono text-xs text-[var(--text-primary)]"/>
          <button type="submit" className="md:col-span-2 inline-flex items-center justify-center gap-1.5 pr-glow-btn rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer">
            <Plus className="h-4 w-4" aria-hidden="true"/>
            Save
          </button>
        </form>
        {embedError && (<p className="text-xs font-medium text-rose-400" role="alert">
            {embedError}
          </p>)}

        {embeds.length > 0 && (<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {embeds.map((item) => (<div key={item.id} className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                <div className="flex items-center justify-between px-3.5 py-2 border-b border-[var(--border-subtle)]">
                  <div>
                    <div className="text-sm font-semibold text-[var(--text-primary)]">
                      {item.title}
                    </div>
                    <div className="text-xs text-[var(--text-muted)]">
                      Added by {item.addedBy}
                    </div>
                  </div>
                  {(user.role === 'owner' ||
                    user.role === 'admin' ||
                    item.addedBy === user.username) && (<button type="button" onClick={() => handleDeleteEmbed(item.id)} aria-label={`Remove ${item.title}`} className="rounded p-1.5 text-[var(--text-muted)] hover:text-rose-400 cursor-pointer">
                      <Trash2 className="h-4 w-4" aria-hidden="true"/>
                    </button>)}
                </div>
                <iframe src={item.url} title={item.title} sandbox="allow-scripts allow-same-origin allow-forms" className="h-36 w-full border-0"/>
              </div>))}
          </div>)}
      </div>
    </section>);
}
