import { CheckCircle2, Disc3, ExternalLink, Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { safeSpotifyHref } from '../../services/spotifyService.js';

export function SpotifyConnect({
  status,
  connecting,
  authError,
  sdkReady,
  sdkError,
  onConnect,
  onDisconnect,
  compact = false,
}) {
  const user = status?.user;
  const callbackUrl = status?.redirectUri || `${window.location.origin}/auth/callback`;

  if (compact) {
    return (
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 space-y-2">
        <div className="flex items-center gap-2">
          <Disc3 className={`h-4 w-4 shrink-0 ${status?.connected ? 'text-[#1DB954]' : 'text-[var(--text-muted)]'}`} />
          <span className="truncate text-xs font-bold text-[var(--text-primary)]">
            {status?.connected ? (user?.displayName || 'Spotify Connected') : 'Spotify Account'}
          </span>
        </div>

        {status?.connected ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold text-[#1DB954]">
              {status.premiumEligible ? (sdkReady ? 'Premium SDK Ready' : 'Premium') : 'Embed Mode'}
            </span>
            <button
              type="button"
              onClick={onDisconnect}
              className="inline-flex items-center gap-1 text-[10px] font-semibold text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
            >
              <LogOut className="h-3 w-3" /> Disconnect
            </button>
          </div>
        ) : status?.configured ? (
          <button
            type="button"
            onClick={onConnect}
            disabled={connecting}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#1DB954] px-3 py-1.5 text-xs font-extrabold text-black hover:brightness-110 disabled:opacity-60 cursor-pointer"
          >
            {connecting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            {connecting ? 'Connecting...' : 'Connect Spotify'}
          </button>
        ) : (
          <p className="text-[10px] leading-snug text-[var(--text-muted)]">
            {status?.staticHost
              ? 'Spotify OAuth requires the PixelRush backend server.'
              : 'Add SPOTIFY_CLIENT_ID in Secrets to link your account.'}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.displayName}
              referrerPolicy="no-referrer"
              className="h-11 w-11 rounded-full object-cover border border-[#1DB954]/60 shrink-0"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1DB954]/15 text-[#1DB954] shrink-0">
              <Disc3 className="h-6 w-6" />
            </div>
          )}
          <div className="min-w-0">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)] truncate">
              {status?.connected ? `Connected as ${user?.displayName || 'Spotify User'}` : 'Connect Spotify'}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {status?.connected
                ? status.premiumEligible
                  ? sdkReady
                    ? 'Spotify Premium Web Playback SDK active + official embeds available.'
                    : 'Spotify Premium detected. Initializing Web Playback SDK...'
                  : 'Free account connected — browse playlists & play via official Spotify embeds.'
                : 'Sign in with secure OAuth PKCE to search Spotify, browse your playlists, and play official embeds.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {status?.connected ? (
            <>
              {safeSpotifyHref(user?.openUrl) && (
                <a
                  href={safeSpotifyHref(user.openUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-[#1DB954]"
                >
                  Profile <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={onDisconnect}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" /> Disconnect
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onConnect}
              disabled={!status?.configured || connecting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#1DB954] px-4 py-2 text-xs font-extrabold text-black hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {connecting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
              {connecting ? 'Waiting for Spotify...' : 'Connect Spotify Account'}
            </button>
          )}
        </div>
      </div>

      {!status?.configured && !status?.loading && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-100 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            Spotify Developer credentials needed
          </div>
          <p className="text-[11px] leading-relaxed text-amber-100/90">
            Add <code className="font-mono">SPOTIFY_CLIENT_ID</code> and <code className="font-mono">SPOTIFY_CLIENT_SECRET</code> in{' '}
            <strong>Settings → Secrets</strong>, and add this Redirect URI in your Spotify Developer Dashboard:
          </p>
          <code className="block truncate rounded bg-black/40 px-2.5 py-1 font-mono text-[11px] text-emerald-300">
            {callbackUrl}
          </code>
        </div>
      )}

      {(authError || sdkError) && (
        <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
          {authError || sdkError}
        </p>
      )}
    </div>
  );
}
