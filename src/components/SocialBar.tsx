import { useCallback, useEffect, useState } from 'react';
import { Flag, ShieldAlert, UserPlus, X } from 'lucide-react';
import type { PublicProfileCard, PublicUser } from '../types';
import { BADGE_CATALOG, SHOP_CATALOG } from '../utils/pixelrushLogic';
import { AvatarBadge } from './AvatarBadge';

interface FriendEntry {
  id: string;
  username: string;
  pfpIcon: string;
  pfpColor: string;
  role: string;
  online: boolean;
  level: number;
  nameColor: string | null;
}

interface SocialBarProps {
  user: PublicUser;
  token: string;
  onStartDm?: (username: string) => void;
}

export function SocialBar({ user, token, onStartDm }: SocialBarProps) {
  const [open, setOpen] = useState(false);
  const [friends, setFriends] = useState<FriendEntry[]>([]);
  const [incoming, setIncoming] = useState<FriendEntry[]>([]);
  const [friendName, setFriendName] = useState('');
  const [status, setStatus] = useState('');
  const [viewingProfile, setViewingProfile] = useState<PublicProfileCard | null>(null);

  const loadFriends = useCallback(async () => {
    try {
      const res = await fetch('/api/friends', { headers: { Authorization: `Bearer ${token}` } });
      if (res.ok) {
        const d = await res.json();
        setFriends(d.friends || []);
        setIncoming(d.incoming || []);
      }
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadFriends();
  }, [loadFriends, open]);

  const handleAddFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendName.trim()) return;
    const res = await fetch('/api/friends/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ username: friendName.trim() }),
    });
    const d = await res.json();
    setStatus(res.ok ? `Request sent to ${friendName.trim()}!` : d.error || 'Could not add friend.');
    if (res.ok) {
      setFriendName('');
      loadFriends();
    }
  };

  const handleRespond = async (userId: string, accept: boolean) => {
    await fetch('/api/friends/respond', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId, accept }),
    });
    loadFriends();
  };

  const openProfile = async (username: string) => {
    const res = await fetch(`/api/profiles/${encodeURIComponent(username)}`);
    if (res.ok) {
      const d = await res.json();
      setViewingProfile(d.profile);
    }
  };

  const handleBlock = async (userId: string) => {
    await fetch('/api/users/block', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ userId }),
    });
    setStatus('Block status updated.');
  };

  const handleReport = async (username: string) => {
    await fetch('/api/reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ targetType: 'user', targetRef: username, reason: 'Reported from Chat profile' }),
    });
    setStatus(`Reported ${username} to staff.`);
  };

  const colorFor = (id: string | null | undefined) => SHOP_CATALOG.find((i) => i.id === id)?.preview;

  return (
    <div className="mb-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-semibold text-[var(--text-primary)] cursor-pointer hover:border-[var(--accent-primary)]"
          >
            <UserPlus className="h-3.5 w-3.5 text-[var(--accent-secondary)]" aria-hidden="true" />
            Friends ({friends.length})
            {incoming.length > 0 && (
              <span className="ml-1 rounded-full bg-[var(--accent-primary)] px-1.5 text-[10px] text-white">
                {incoming.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => openProfile(user.username)}
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            My Profile Card
          </button>
          {status && <span className="text-emerald-300 font-medium">{status}</span>}
        </div>

        <form onSubmit={handleAddFriend} className="flex items-center gap-2">
          <input
            type="text"
            value={friendName}
            onChange={(e) => setFriendName(e.target.value)}
            placeholder="Lookup or add friend..."
            className="w-44 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
          />
          <button
            type="submit"
            className="pr-glow-btn rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer"
          >
            Add
          </button>
          {friendName.trim() && (
            <button
              type="button"
              onClick={() => openProfile(friendName.trim())}
              className="rounded-lg border border-[var(--border-subtle)] px-2 py-1 text-xs text-[var(--text-secondary)] cursor-pointer"
            >
              View
            </button>
          )}
        </form>
      </div>

      {open && (
        <div className="mt-3 border-t border-[var(--border-subtle)] pt-3 space-y-3">
          {incoming.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">Incoming Requests</div>
              {incoming.map((req) => (
                <div key={req.id} className="flex items-center justify-between rounded-lg bg-[var(--bg-canvas)] px-3 py-1.5 text-xs">
                  <span className="font-semibold text-[var(--text-primary)]">{req.username} (Lv.{req.level})</span>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => handleRespond(req.id, true)} className="rounded bg-emerald-600 px-2 py-0.5 text-white font-semibold cursor-pointer">Accept</button>
                    <button type="button" onClick={() => handleRespond(req.id, false)} className="rounded bg-[var(--bg-elevated)] px-2 py-0.5 text-[var(--text-secondary)] cursor-pointer">Decline</button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {friends.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No friends added yet. Enter a username above to send a request.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {friends.map((f) => (
                <div key={f.id} className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs">
                  <span className={`h-2 w-2 rounded-full ${f.online ? 'bg-emerald-400' : 'bg-slate-500'}`} title={f.online ? 'Online' : 'Offline'} />
                  <button
                    type="button"
                    onClick={() => openProfile(f.username)}
                    className="font-bold cursor-pointer hover:underline"
                    style={{ color: colorFor(f.nameColor) || 'var(--text-primary)' }}
                  >
                    {f.username}
                  </button>
                  <span className="text-[10px] text-[var(--text-muted)]">Lv.{f.level}</span>
                  {onStartDm && (
                    <button
                      type="button"
                      onClick={() => onStartDm(f.username)}
                      className="text-[10px] font-semibold text-[var(--accent-secondary)] cursor-pointer hover:underline"
                    >
                      DM
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {viewingProfile && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setViewingProfile(null)}
        >
          <div
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="relative h-24 p-4 flex justify-end"
              style={{
                background:
                  colorFor(viewingProfile.profileBg) ||
                  'linear-gradient(135deg, var(--accent-primary), var(--bg-elevated))',
              }}
            >
              <button
                type="button"
                onClick={() => setViewingProfile(null)}
                aria-label="Close profile"
                className="h-8 w-8 rounded-full bg-black/45 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="px-6 pb-6 -mt-10 space-y-4">
              <div className="flex items-end gap-3">
                <div
                  className="rounded-2xl p-1"
                  style={{ background: colorFor(viewingProfile.avatarFrame) || 'var(--bg-surface)' }}
                >
                  <AvatarBadge icon={viewingProfile.pfpIcon} color={viewingProfile.pfpColor} size="lg" />
                </div>
                <div className="pb-1">
                  <div
                    className="font-display text-2xl font-extrabold"
                    style={{ color: colorFor(viewingProfile.nameColor) || 'var(--text-primary)' }}
                  >
                    {viewingProfile.username}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    <span className={viewingProfile.online ? 'text-emerald-400' : ''}>
                      {viewingProfile.online ? '● Online' : '○ Offline'}
                    </span>{' '}
                    · {viewingProfile.role.toUpperCase()} · Lv.{viewingProfile.level} ({viewingProfile.xp} XP)
                  </div>
                </div>
              </div>

              <p className="text-sm text-[var(--text-secondary)]">
                {viewingProfile.bio || 'No bio added yet.'}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {viewingProfile.unlockedBadgeIds.map((bid) => {
                  const def = BADGE_CATALOG.find((b) => b.id === bid);
                  if (!def) return null;
                  return (
                    <span
                      key={bid}
                      className="rounded px-2 py-0.5 text-[11px] font-bold"
                      style={{ backgroundColor: `${def.color}25`, color: def.color }}
                    >
                      {def.name}
                    </span>
                  );
                })}
              </div>

              {viewingProfile.id !== user.id && (
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => handleBlock(viewingProfile.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer hover:text-rose-300"
                  >
                    <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
                    Block / Unblock
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReport(viewingProfile.username)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-300 cursor-pointer hover:bg-rose-500/15"
                  >
                    <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                    Report Player
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
