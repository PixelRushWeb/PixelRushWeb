import { useState } from 'react';
import { ShieldCheck, UserPlus, LogIn } from 'lucide-react';
import type { AuthStatus, BanNotice, ChatTag, PublicUser } from '../types';

interface AuthViewProps {
  authStatus: AuthStatus | null;
  initialMode?: 'login' | 'signup' | 'owner-setup';
  onAuthenticated: (token: string, user: PublicUser, tags: ChatTag[]) => void;
  onBanned?: (ban: BanNotice) => void;
}

export function AuthView({
  authStatus,
  initialMode = 'login',
  onAuthenticated,
  onBanned,
}: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'signup' | 'owner-setup'>(
    authStatus?.ownerSetupRequired && initialMode === 'owner-setup' ? 'owner-setup' : initialMode,
  );
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const endpoint =
        mode === 'owner-setup'
          ? '/api/auth/claim-owner'
          : mode === 'signup'
            ? '/api/auth/signup'
            : '/api/auth/login';
      const payload = mode === 'owner-setup' ? { password } : { username, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.ban && onBanned) {
          onBanned(data.ban as BanNotice);
          return;
        }
        setError(data?.error || 'Authentication failed.');
        return;
      }
      onAuthenticated(data.token, data.user, data.tags || []);
      setUsername('');
      setPassword('');
    } catch {
      setError('Could not reach the server. Try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl">
        <div className="border-b border-[var(--border-subtle)] px-6 py-5 text-center">
          <h1 className="font-display text-3xl font-extrabold tracking-tight pr-brand-gradient">
            {mode === 'owner-setup'
              ? `Owner Setup (${authStatus?.ownerUsername || 'CJ'})`
              : mode === 'signup'
                ? 'Sign Up'
                : 'Sign In'}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            {mode === 'owner-setup'
              ? 'Claim the Owner account to unlock the Staff Control Panel and VIP PIN settings.'
              : mode === 'signup'
                ? 'Create a username and password for PixelRush Chat, DMs, and VIP access.'
                : 'Welcome back. Enter your username and password to continue.'}
          </p>
        </div>

        <div className="px-6 pt-5">
          <div className="flex gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold cursor-pointer transition-colors ${
                mode === 'login'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`flex flex-1 items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold cursor-pointer transition-colors ${
                mode === 'signup'
                  ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Sign Up
            </button>
            {authStatus?.ownerSetupRequired && (
              <button
                type="button"
                onClick={() => {
                  setMode('owner-setup');
                  setError('');
                }}
                className={`flex flex-1 items-center justify-center gap-1 rounded-md py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  mode === 'owner-setup'
                    ? 'bg-[var(--accent-secondary)] text-white'
                    : 'text-[var(--accent-secondary)] hover:bg-[var(--bg-elevated)]'
                }`}
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Owner
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-6" noValidate>
          {mode !== 'owner-setup' && (
            <div>
              <label
                htmlFor="page-auth-username"
                className="block text-sm font-medium text-[var(--text-secondary)]"
              >
                Username
              </label>
              <input
                id="page-auth-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={mode === 'login' ? 'Your username' : 'Letters, numbers, _ or -'}
                className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="page-auth-password"
              className="block text-sm font-medium text-[var(--text-secondary)]"
            >
              {mode === 'owner-setup' ? `Password for ${authStatus?.ownerUsername || 'CJ'}` : 'Password'}
            </label>
            <input
              id="page-auth-password"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="mt-1.5 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/25"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-400" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="pr-glow-btn w-full rounded-lg py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'owner-setup'
                ? 'Claim Owner Account'
                : mode === 'signup'
                  ? 'Create Account'
                  : 'Sign In'}
          </button>
        </form>
      </div>
    </section>
  );
}
