import { useEffect, useState } from 'react';
import { ShieldCheck, UserPlus, LogIn, Globe } from 'lucide-react';
import { isStaticPagesHost } from '../utils/assetUrl';
import {
  getStaticAuthStatus,
  staticClaimOwner,
  staticLogin,
  staticSignup,
} from '../utils/staticAuth';

export function AuthView({
  authStatus,
  backendAvailable = true,
  initialMode = 'login',
  onAuthenticated,
  onBanned,
}) {
  const isStaticEnv = !backendAvailable || isStaticPagesHost() || Boolean(authStatus?.staticMode);
  const effectiveStatus = authStatus || (isStaticEnv ? getStaticAuthStatus() : null);

  const [mode, setMode] = useState(
    effectiveStatus?.ownerSetupRequired && initialMode === 'owner-setup' ? 'owner-setup' : initialMode,
  );
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [suggestMode, setSuggestMode] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (effectiveStatus?.ownerSetupRequired && initialMode === 'owner-setup') {
      setMode('owner-setup');
    }
  }, [effectiveStatus?.ownerSetupRequired, initialMode]);

  const runStaticAuth = async () => {
    if (mode === 'owner-setup') {
      return staticClaimOwner(password);
    }
    if (mode === 'signup') {
      return staticSignup(username, password);
    }
    return staticLogin(username, password);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuggestMode(null);
    setSubmitting(true);

    try {
      if (isStaticEnv) {
        const result = await runStaticAuth();
        if (!result.ok) {
          setError(result.error || 'Authentication failed.');
          if (result.suggestMode) setSuggestMode(result.suggestMode);
          return;
        }
        onAuthenticated(result.token, result.user, result.tags || []);
        setUsername('');
        setPassword('');
        return;
      }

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

      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        // Static hosting (e.g. GitHub Pages 404/405 HTML) — handle authentication in browser storage
        const fallback = await runStaticAuth();
        if (!fallback.ok) {
          setError(fallback.error || 'Authentication failed.');
          if (fallback.suggestMode) setSuggestMode(fallback.suggestMode);
          return;
        }
        onAuthenticated(fallback.token, fallback.user, fallback.tags || []);
        setUsername('');
        setPassword('');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        if (data?.ban && onBanned) {
          onBanned(data.ban);
          return;
        }
        setError(data?.error || 'Authentication failed.');
        return;
      }

      onAuthenticated(data.token, data.user, data.tags || []);
      setUsername('');
      setPassword('');
    } catch {
      if (isStaticPagesHost() || !backendAvailable) {
        const fallback = await runStaticAuth();
        if (fallback.ok) {
          onAuthenticated(fallback.token, fallback.user, fallback.tags || []);
          setUsername('');
          setPassword('');
          return;
        }
        setError(fallback.error || 'Authentication failed.');
        if (fallback.suggestMode) setSuggestMode(fallback.suggestMode);
      } else {
        setError('Could not reach the server. Try again.');
      }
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
              ? `Owner Setup (${effectiveStatus?.ownerUsername || 'CJ'})`
              : mode === 'signup'
                ? 'Sign Up'
                : 'Sign In'}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
            {mode === 'owner-setup'
              ? 'Claim the Owner account to unlock the Owner Panel and Staff tools.'
              : mode === 'signup'
                ? 'Create a username and password to save your profile, XP, RushCoins, and watchlists.'
                : 'Welcome back. Enter your username and password to continue.'}
          </p>
        </div>

        {isStaticEnv && (
          <div className="mx-6 mt-5 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
            <Globe className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" aria-hidden="true" />
            <span>
              Browser Account Mode active on GitHub Pages — accounts, XP, RushCoins, and Cinema watchlists save directly in this browser.
            </span>
          </div>
        )}

        <div className="px-6 pt-5">
          <div className="flex gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
                setSuggestMode(null);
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
                setSuggestMode(null);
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
            {effectiveStatus?.ownerSetupRequired && (
              <button
                type="button"
                onClick={() => {
                  setMode('owner-setup');
                  setError('');
                  setSuggestMode(null);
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
              <label htmlFor="page-auth-username" className="block text-sm font-medium text-[var(--text-secondary)]">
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
            <label htmlFor="page-auth-password" className="block text-sm font-medium text-[var(--text-secondary)]">
              {mode === 'owner-setup' ? `Password for ${effectiveStatus?.ownerUsername || 'CJ'}` : 'Password'}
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
            <div className="space-y-2">
              <p className="text-xs font-medium text-rose-400" role="alert">
                {error}
              </p>
              {suggestMode === 'owner-setup' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('owner-setup');
                    setError('');
                    setSuggestMode(null);
                  }}
                  className="text-xs font-semibold text-amber-300 underline underline-offset-2 hover:text-amber-200 cursor-pointer"
                >
                  Set up Owner account ({effectiveStatus?.ownerUsername || 'CJ'}) →
                </button>
              )}
              {suggestMode === 'signup' && (
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setError('');
                    setSuggestMode(null);
                  }}
                  className="text-xs font-semibold text-emerald-300 underline underline-offset-2 hover:text-emerald-200 cursor-pointer"
                >
                  Create "{username.trim() || 'new'}" account with Sign Up →
                </button>
              )}
            </div>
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
