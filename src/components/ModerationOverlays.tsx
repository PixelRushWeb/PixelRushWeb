import { useEffect, useState } from 'react';
import { Ban, KeyRound, Megaphone, VolumeX, Wrench, X } from 'lucide-react';
import type { BanNotice, MaintenanceState, SiteBroadcast } from '../types';
import { formatRemainingDuration } from '../utils/pixelrushLogic';

interface BroadcastBannerProps {
  broadcast: SiteBroadcast;
  onDismiss: () => void;
}

export function BroadcastBanner({ broadcast, onDismiss }: BroadcastBannerProps) {
  const styles =
    broadcast.severity === 'urgent'
      ? 'border-rose-500/80 bg-rose-950/95 text-rose-50'
      : broadcast.severity === 'warning'
        ? 'border-amber-500/70 bg-amber-950/95 text-amber-50'
        : 'border-[var(--accent-primary)]/70 bg-[#21133b]/95 text-[var(--text-primary)]';

  const label =
    broadcast.severity === 'urgent'
      ? 'Urgent Broadcast'
      : broadcast.severity === 'warning'
        ? 'Staff Warning'
        : 'Site Broadcast';

  return (
    <div
      role="status"
      aria-live="polite"
      className={`border-b px-4 py-2.5 text-sm shadow-lg ${styles}`}
    >
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <Megaphone className="h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="min-w-0 break-words">
            <span className="font-bold mr-2">{label}:</span>
            <span>{broadcast.message}</span>
            <span className="ml-2 text-xs opacity-75">— {broadcast.sentBy}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss broadcast"
          className="rounded p-1 opacity-75 hover:opacity-100 cursor-pointer shrink-0"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

interface MutedOverlayProps {
  until: string | null;
  reason: string | null;
  onAcknowledge: () => void;
}

export function MutedOverlay({ until, reason, onAcknowledge }: MutedOverlayProps) {
  const [remaining, setRemaining] = useState<number>(() =>
    until ? Math.max(0, Date.parse(until) - Date.now()) : Infinity,
  );

  useEffect(() => {
    if (!until) return;
    const id = window.setInterval(() => {
      const next = Math.max(0, Date.parse(until) - Date.now());
      setRemaining(next);
      if (next === 0) onAcknowledge();
    }, 1000);
    return () => clearInterval(id);
  }, [until, onAcknowledge]);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="muted-screen-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-red-950/95 p-6 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg rounded-2xl border-2 border-red-500 bg-gradient-to-b from-red-900 to-[#2b0509] p-8 text-center shadow-[0_0_80px_rgba(239,68,68,0.45)]">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-red-600 text-white shadow-lg">
          <VolumeX className="h-10 w-10" aria-hidden="true" />
        </div>
        <h1
          id="muted-screen-title"
          className="mt-5 font-display text-4xl font-extrabold tracking-tight text-white"
        >
          YOU ARE MUTED
        </h1>
        <p className="mt-3 text-base text-red-100">
          You cannot send messages in group chats or DMs until your mute is lifted by staff.
        </p>
        {reason && (
          <div className="mt-5 rounded-xl border border-red-400/40 bg-black/35 px-4 py-3 text-sm text-red-100">
            <span className="font-semibold text-red-300">Reason: </span>
            {reason}
          </div>
        )}
        <div className="mt-4 font-mono text-lg font-bold text-red-200 tabular-nums">
          {until ? `Time remaining: ${formatRemainingDuration(remaining)}` : 'Duration: Until unmuted by staff'}
        </div>
        <button
          type="button"
          onClick={onAcknowledge}
          className="mt-7 w-full rounded-xl bg-white px-6 py-3 text-sm font-bold text-red-900 hover:bg-red-50 cursor-pointer transition-colors"
        >
          Got it — Back to games
        </button>
      </div>
    </div>
  );
}

interface BannedScreenProps {
  ban: BanNotice;
  onExpired: () => void;
  onSignOut: () => void;
}

export function BannedScreen({ ban, onExpired, onSignOut }: BannedScreenProps) {
  const [remaining, setRemaining] = useState<number>(() =>
    ban.permanent || !ban.until ? Infinity : Math.max(0, Date.parse(ban.until) - Date.now()),
  );

  useEffect(() => {
    if (ban.permanent || !ban.until) return;
    const id = window.setInterval(() => {
      const next = Math.max(0, Date.parse(ban.until!) - Date.now());
      setRemaining(next);
      if (next === 0) onExpired();
    }, 1000);
    return () => clearInterval(id);
  }, [ban, onExpired]);

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="banned-screen-title"
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#1f0407] p-6"
    >
      <div className="w-full max-w-xl rounded-2xl border-2 border-red-500 bg-gradient-to-b from-red-900/95 to-[#1a0305] p-10 text-center shadow-[0_0_100px_rgba(220,38,38,0.55)]">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-red-600 text-white shadow-xl">
          <Ban className="h-12 w-12" aria-hidden="true" />
        </div>
        <h1
          id="banned-screen-title"
          className="mt-6 font-display text-4xl font-extrabold tracking-tight text-white"
        >
          {ban.permanent ? 'PERMANENTLY BANNED' : 'BANNED FOR 1 HOUR'}
        </h1>
        <p className="mt-3 text-base text-red-100">
          {ban.permanent
            ? 'Your account has been permanently suspended from using PixelRush.'
            : 'Your account is temporarily blocked from using PixelRush until the timer expires.'}
        </p>
        {ban.reason && (
          <div className="mt-5 rounded-xl border border-red-400/40 bg-black/40 px-4 py-3 text-sm text-red-100">
            <span className="font-semibold text-red-300">Reason: </span>
            {ban.reason}
          </div>
        )}
        <div className="mt-5 rounded-xl border border-red-500/40 bg-red-950/70 px-4 py-3 font-mono text-2xl font-bold text-white tabular-nums">
          {ban.permanent ? 'No expiration' : formatRemainingDuration(remaining)}
        </div>
        <button
          type="button"
          onClick={onSignOut}
          className="mt-7 rounded-xl border border-red-300/40 bg-black/30 px-6 py-2.5 text-sm font-semibold text-red-100 hover:bg-black/50 cursor-pointer"
        >
          Sign out
        </button>
      </div>
    </div>
  );
}

interface UpdatingSoonScreenProps {
  maintenance: MaintenanceState;
  onUnlocked: () => void;
  onExpired: () => void;
}

export function UpdatingSoonScreen({
  maintenance,
  onUnlocked,
  onExpired,
}: UpdatingSoonScreenProps) {
  const [remaining, setRemaining] = useState<number>(() =>
    Math.max(0, Date.parse(maintenance.until) - Date.now()),
  );
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const tick = () => {
      const next = Math.max(0, Date.parse(maintenance.until) - Date.now());
      setRemaining(next);
      if (next === 0) onExpired();
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [maintenance.until, onExpired]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!pin.trim()) {
      setError('Enter the Update PIN to bring PixelRush back online.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/maintenance/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: pin.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Incorrect Update PIN.');
        return;
      }
      setPin('');
      onUnlocked();
    } catch {
      setError('Network error while checking the PIN.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="updating-soon-title"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-gradient-to-br from-yellow-300 via-amber-400 to-yellow-500 p-6 text-[#1a1100]"
    >
      <div className="w-full max-w-xl rounded-3xl border-4 border-[#1a1100] bg-yellow-300/95 p-8 sm:p-10 text-center shadow-[0_24px_80px_rgba(0,0,0,0.35)]">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl border-4 border-[#1a1100] bg-[#1a1100] text-yellow-300 shadow-lg">
          <Wrench className="h-10 w-10" aria-hidden="true" />
        </div>

        <h1
          id="updating-soon-title"
          className="mt-6 font-display text-4xl sm:text-5xl font-black tracking-tight text-[#1a1100]"
        >
          Updating Soon
        </h1>

        <p className="mt-2 font-display text-2xl font-extrabold text-[#3d2600]">
          12 hrs
        </p>

        <p className="mt-3 text-base font-medium text-[#2c1c00]">
          {maintenance.message || 'PixelRush is temporarily offline while updates are being rolled out.'}
        </p>

        <div className="mt-6 rounded-2xl border-2 border-[#1a1100] bg-[#1a1100] px-5 py-4 text-yellow-300">
          <div className="text-xs font-bold uppercase tracking-widest text-yellow-200/80">
            Estimated Time Remaining
          </div>
          <div
            data-testid="maintenance-countdown"
            className="mt-1 font-mono text-3xl sm:text-4xl font-extrabold tabular-nums text-yellow-300"
          >
            {formatRemainingDuration(remaining)}
          </div>
        </div>

        <form onSubmit={handleUnlock} className="mt-7 space-y-3 text-left">
          <label
            htmlFor="maintenance-pin"
            className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#2c1c00]"
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Staff Update PIN to Unlock
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="maintenance-pin"
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Enter Update PIN"
              autoComplete="off"
              className="flex-1 rounded-xl border-2 border-[#1a1100] bg-white/95 px-4 py-3 text-center font-mono text-lg font-bold tracking-[0.25em] text-[#1a1100] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:text-neutral-500 focus:outline-none focus:ring-2 focus:ring-[#1a1100]"
            />
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl border-2 border-[#1a1100] bg-[#1a1100] px-6 py-3 text-sm font-extrabold text-yellow-300 hover:bg-neutral-900 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {submitting ? 'Checking...' : 'Unlock Site'}
            </button>
          </div>
          {error && (
            <p className="text-sm font-bold text-red-900" role="alert">
              {error}
            </p>
          )}
        </form>

        <p className="mt-5 text-xs font-semibold text-[#3d2600]/80">
          Only the Update PIN can reopen PixelRush before the timer ends.
        </p>
      </div>
    </div>
  );
}

