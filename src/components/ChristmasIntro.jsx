import { useEffect, useState, useRef } from 'react';
import { Sparkles, Play, Gift, Star, Volume2, VolumeX } from 'lucide-react';

export function ChristmasIntro({ onComplete }) {
  const [fadingOut, setFadingOut] = useState(false);
  const [soundMuted, setSoundMuted] = useState(false);
  const audioCtxRef = useRef(null);
  const timerRef = useRef(null);

  // Play synthesized magical Christmas jingle bell arpeggio using Web Audio API
  useEffect(() => {
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      const ctx = new AudioContextClass();
      audioCtxRef.current = ctx;

      const playBellNote = (freq, timeOffset, duration = 0.8) => {
        if (soundMuted || ctx.state === 'closed') return;
        try {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + timeOffset);

          gain.gain.setValueAtTime(0.001, ctx.currentTime + timeOffset);
          gain.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + timeOffset + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + timeOffset + duration);

          osc.connect(gain);
          gain.connect(ctx.destination);

          osc.start(ctx.currentTime + timeOffset);
          osc.stop(ctx.currentTime + timeOffset + duration);
        } catch {}
      };

      // Magical jingle melody (E5, G5, B5, C6, E6 chime)
      const notes = [
        { f: 659.25, t: 0.1 },
        { f: 783.99, t: 0.35 },
        { f: 987.77, t: 0.6 },
        { f: 1046.5, t: 0.85 },
        { f: 1318.5, t: 1.2 },
        { f: 987.77, t: 1.5 },
        { f: 1046.5, t: 1.8 },
      ];

      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      notes.forEach((n) => playBellNote(n.f, n.t, 1.2));
    } catch {}

    timerRef.current = window.setTimeout(() => {
      setFadingOut(true);
      const finishTimer = window.setTimeout(() => {
        if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
          audioCtxRef.current.close().catch(() => {});
        }
        onComplete?.();
      }, 600);
      return () => clearTimeout(finishTimer);
    }, 4500);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [onComplete, soundMuted]);

  const handleDismiss = () => {
    setFadingOut(true);
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => {});
    }
    setTimeout(() => {
      onComplete?.();
    }, 500);
  };

  return (
    <div
      role="dialog"
      aria-label="Christmas Holiday Intro"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#08120e] text-[#f7faf8] transition-opacity duration-600 px-6 overflow-hidden ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Dreamy Christmas glowing blur orb background */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] rounded-full bg-gradient-to-tr from-red-600/35 via-emerald-600/30 to-amber-500/25 blur-[150px] pointer-events-none animate-pulse" />

      {/* Falling snowflakes */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {Array.from({ length: 40 }).map((_, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-white/75 animate-ping"
            style={{
              top: `${(i * 9) % 100}%`,
              left: `${(i * 17) % 100}%`,
              width: `${2 + (i % 4) * 2}px`,
              height: `${2 + (i % 4) * 2}px`,
              animationDuration: `${2.2 + (i % 4)}s`,
              animationDelay: `${(i * 0.2) % 3}s`,
            }}
          />
        ))}
      </div>

      {/* Main Christmas Card Box with intense glow blur */}
      <div className="relative z-10 max-w-xl w-full text-center space-y-6 p-8 sm:p-10 rounded-3xl border-2 border-emerald-500/50 bg-[#0f1f18]/90 backdrop-blur-3xl shadow-[0_0_120px_rgba(16,185,129,0.3)]">
        {/* Festive Top Badges */}
        <div className="flex items-center justify-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-500/40 bg-red-500/20 px-3.5 py-1 text-xs font-bold text-red-300 shadow">
            <Gift className="h-3.5 w-3.5 text-red-400" /> Holiday Special
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/20 px-3.5 py-1 text-xs font-bold text-amber-300 shadow">
            <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" /> Merry Christmas
          </span>
        </div>

        <div className="space-y-3">
          <h1 className="font-display text-4xl sm:text-6xl font-black tracking-tight pr-brand-gradient drop-shadow-lg">
            Welcome to PixelRush
          </h1>
          <p className="text-sm sm:text-base text-[#c1d6cc] max-w-md mx-auto leading-relaxed font-sans">
            Step into the Winter Wonderland Arcade! Unblocked games, holiday music, free movies, and festive celebrations await you.
          </p>
        </div>

        {/* Christmas Fairy Lights Trim Bar */}
        <div className="pr-lights-bar w-full rounded-full my-2" aria-hidden="true" />

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleDismiss}
            className="pr-glow-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-8 py-4 text-sm font-extrabold shadow-xl cursor-pointer hover:scale-105 transition-transform"
          >
            <Play className="h-4 w-4 fill-current" /> Open Holiday Arcade
          </button>
        </div>
      </div>

      {/* Mute sound & skip controls in top corners */}
      <div className="absolute top-6 right-6 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setSoundMuted((m) => !m)}
          aria-label={soundMuted ? 'Unmute intro sound' : 'Mute intro sound'}
          className="rounded-xl border border-emerald-500/30 bg-[#0f1f18] p-2.5 text-xs font-bold text-[#c1d6cc] hover:text-white hover:border-amber-500 cursor-pointer transition-colors shadow-lg"
          title={soundMuted ? 'Unmute jingle' : 'Mute jingle'}
        >
          {soundMuted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
        </button>
        <button
          type="button"
          onClick={handleDismiss}
          className="rounded-xl border border-emerald-500/30 bg-[#0f1f18] px-4 py-2.5 text-xs font-bold text-[#c1d6cc] hover:text-white hover:border-red-500 cursor-pointer transition-colors shadow-lg"
        >
          Skip Intro →
        </button>
      </div>
    </div>
  );
}
