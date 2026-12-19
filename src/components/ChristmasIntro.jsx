import { useEffect, useState } from 'react';
import { Sparkles, Play, Volume2, VolumeX } from 'lucide-react';

export function ChristmasIntro({ onComplete }) {
  const [fadingOut, setFadingOut] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    // Automatically dismiss intro after 4.2 seconds with smooth fade out
    const timer = window.setTimeout(() => {
      setFadingOut(true);
      const finishTimer = window.setTimeout(() => {
        onComplete?.();
      }, 600);
      return () => clearTimeout(finishTimer);
    }, 4200);

    return () => clearTimeout(timer);
  }, [onComplete]);

  const handleDismiss = () => {
    setFadingOut(true);
    setTimeout(() => {
      onComplete?.();
    }, 500);
  };

  return (
    <div
      role="dialog"
      aria-label="Holiday Intro"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#08120e] text-[#f7faf8] transition-opacity duration-600 px-6 overflow-hidden ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Festive background radial glow */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-red-600/20 via-amber-500/15 to-emerald-500/20 blur-[120px] pointer-events-none animate-pulse" />

      {/* Floating snowflakes animation */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {Array.from({ length: 28 }).map((_, i) => (
          <span
            key={i}
            className="absolute rounded-full bg-white/60 animate-ping"
            style={{
              top: `${(i * 13) % 100}%`,
              left: `${(i * 17) % 100}%`,
              width: `${3 + (i % 3) * 2}px`,
              height: `${3 + (i % 3) * 2}px`,
              animationDuration: `${3 + (i % 5)}s`,
              animationDelay: `${(i * 0.3) % 3}s`,
            }}
          />
        ))}
      </div>

      {/* Main Content Box */}
      <div className="relative z-10 max-w-xl w-full text-center space-y-6 p-8 rounded-3xl border border-[#254437] bg-[#0f1f18]/90 backdrop-blur-2xl shadow-[0_0_80px_rgba(16,185,129,0.15)] animate-bounce-subtle">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 px-4 py-1.5 text-xs font-bold text-amber-300">
          <Sparkles className="h-4 w-4 text-amber-400" /> Holiday Edition 2026
        </div>

        <div className="space-y-2">
          <h1 className="font-display text-4xl sm:text-6xl font-black tracking-tight pr-brand-gradient drop-shadow-md">
            Welcome to PixelRush
          </h1>
          <p className="text-sm sm:text-base text-[#c1d6cc] max-w-md mx-auto leading-relaxed font-sans">
            Your ultimate unblocked arcade, free cinema hub, live chat, and holiday soundtrack experience.
          </p>
        </div>

        {/* Festive Lights Decoration Bar */}
        <div className="pr-lights-bar w-full rounded-full" aria-hidden="true" />

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleDismiss}
            className="pr-glow-btn w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl px-8 py-3.5 text-sm font-extrabold shadow-lg cursor-pointer hover:scale-105 transition-transform"
          >
            <Play className="h-4 w-4 fill-current" /> Enter PixelRush
          </button>
        </div>
      </div>

      {/* Skip button in top corner */}
      <button
        type="button"
        onClick={handleDismiss}
        className="absolute top-6 right-6 rounded-xl border border-[#254437] bg-[#0f1f18] px-4 py-2 text-xs font-bold text-[#c1d6cc] hover:text-white hover:border-amber-500 cursor-pointer transition-colors"
      >
        Skip Intro →
      </button>
    </div>
  );
}
