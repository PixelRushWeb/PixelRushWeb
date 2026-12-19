import { useCallback, useEffect, useState } from 'react';
import {
  Ban,
  Calendar,
  Clock,
  Crown,
  Lock,
  Megaphone,
  RotateCcw,
  Shield,
  Trash2,
  UserPlus,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import type {
  BroadcastSeverity,
  ChatTag,
  MaintenanceState,
  ModLogEntry,
  PublicUser,
  SiteBroadcast,
  UserRole,
} from '../types';
import {
  canAssignRole,
  formatRemainingDuration,
  isBanActive,
  isMuteActive,
} from '../utils/pixelrushLogic';
import { AvatarBadge } from './AvatarBadge';
import { StaffCommandCenter } from './StaffCommandCenter';

interface AdminRoomRow {
  id: string;
  name: string;
  hasPassword: boolean;
  isDefault: boolean;
  createdBy: string;
  messageCount: number;
}

interface AdminPanelViewProps {
  user: PublicUser | null;
  token: string | null;
  onTagsUpdated: (tags: ChatTag[]) => void;
  onBroadcastUpdated?: (broadcast: SiteBroadcast | null) => void;
  onMaintenanceUpdated?: (maintenance: MaintenanceState | null) => void;
  onOpenAuth: () => void;
}

export function AdminPanelView({
  user,
  token,
  onTagsUpdated,
  onBroadcastUpdated,
  onMaintenanceUpdated,
  onOpenAuth,
}: AdminPanelViewProps) {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [tags, setTags] = useState<ChatTag[]>([]);
  const [rooms, setRooms] = useState<AdminRoomRow[]>([]);
  const [onlineCount, setOnlineCount] = useState(0);
  const [totalMessages, setTotalMessages] = useState(0);
  const [activeBroadcast, setActiveBroadcast] = useState<SiteBroadcast | null>(null);
  const [broadcastHistory, setBroadcastHistory] = useState<SiteBroadcast[]>([]);
  const [modLogs, setModLogs] = useState<ModLogEntry[]>([]);
  const [vipPinConfigured, setVipPinConfigured] = useState(false);
  const [vipPinFromEnv, setVipPinFromEnv] = useState(false);
  const [updatePinConfigured, setUpdatePinConfigured] = useState(false);
  const [updatePinFromEnv, setUpdatePinFromEnv] = useState(false);
  const [maintenance, setMaintenance] = useState<MaintenanceState | null>(null);
  const [newUpdatePin, setNewUpdatePin] = useState('');
  const [updatePinMsg, setUpdatePinMsg] = useState('');
  const [maintMessage, setMaintMessage] = useState('');
  const [maintError, setMaintError] = useState('');

  const [newPin, setNewPin] = useState('');
  const [pinMsg, setPinMsg] = useState('');
  const [tagName, setTagName] = useState('');
  const [tagColor, setTagColor] = useState('#a855f7');
  const [tagMsg, setTagMsg] = useState('');

  // Broadcast form
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastSeverity, setBroadcastSeverity] = useState<BroadcastSeverity>('info');
  const [broadcastMsg, setBroadcastMsg] = useState('');

  // Member filter & moderation action modal/drawer
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'staff' | 'vip' | 'muted' | 'banned'>('all');
  const [modTarget, setModTarget] = useState<{
    user: PublicUser;
    kind: 'mute' | 'ban1h' | 'banPerm';
  } | null>(null);
  const [modReason, setModReason] = useState('');
  const [muteDuration, setMuteDuration] = useState<number>(60);
  const [addPlayerOpen, setAddPlayerOpen] = useState(false);
  const [addPlayerSearch, setAddPlayerSearch] = useState('');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const isStaff = user?.role === 'owner' || user?.role === 'admin' || user?.role === 'mod';
  const isAdminPlus = user?.role === 'owner' || user?.role === 'admin';

  const loadOverview = useCallback(async () => {
    if (!token || !isStaff) return;
    setError('');
    try {
      const res = await fetch('/api/admin/overview', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not load staff overview.');
        return;
      }
      setUsers(data.users || []);
      setTags(data.tags || []);
      setRooms(data.rooms || []);
      setOnlineCount(Number(data.onlineCount || 0));
      setTotalMessages(Number(data.totalMessages || 0));
      setActiveBroadcast(data.activeBroadcast || null);
      setBroadcastHistory(data.broadcastHistory || []);
      setModLogs(data.modLogs || []);
      setVipPinConfigured(Boolean(data.vipPinConfigured));
      setVipPinFromEnv(Boolean(data.vipPinFromEnv));
      setUpdatePinConfigured(Boolean(data.updatePinConfigured));
      setUpdatePinFromEnv(Boolean(data.updatePinFromEnv));
      setMaintenance(data.maintenance || null);
      onTagsUpdated(data.tags || []);
    } catch {
      setError('Server error loading Staff Control Panel.');
    }
  }, [token, isStaff, onTagsUpdated]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  useEffect(() => {
    if (!addPlayerOpen && !modTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (modTarget) setModTarget(null);
        else setAddPlayerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [addPlayerOpen, modTarget]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? '' : prev)), 3500);
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setBroadcastMsg('');
    try {
      const res = await fetch('/api/admin/broadcast', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: broadcastText, severity: broadcastSeverity }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBroadcastMsg(data?.error || 'Could not send broadcast.');
        return;
      }
      setActiveBroadcast(data.broadcast);
      setBroadcastHistory((prev) => [data.broadcast, ...prev].slice(0, 10));
      if (data.modLogs) setModLogs(data.modLogs);
      if (onBroadcastUpdated) onBroadcastUpdated(data.broadcast);
      setBroadcastText('');
      setBroadcastMsg('Broadcast sent live to the entire website.');
    } catch {
      setBroadcastMsg('Network error sending broadcast.');
    }
  };

  const handleClearBroadcast = async () => {
    if (!token) return;
    const res = await fetch('/api/admin/broadcast', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setActiveBroadcast(null);
      if (data.modLogs) setModLogs(data.modLogs);
      if (onBroadcastUpdated) onBroadcastUpdated(null);
      setBroadcastMsg('Active broadcast cleared.');
    }
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setPinMsg('');
    try {
      const res = await fetch('/api/admin/vip-pin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pin: newPin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinMsg(data?.error || 'Could not update VIP PIN.');
        return;
      }
      setVipPinConfigured(true);
      setNewPin('');
      setPinMsg('VIP PIN saved securely.');
    } catch {
      setPinMsg('Network error updating PIN.');
    }
  };

  const handleSetUpdatePin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setUpdatePinMsg('');
    setMaintError('');
    try {
      const res = await fetch('/api/admin/update-pin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ pin: newUpdatePin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUpdatePinMsg(data?.error || 'Could not save Update PIN.');
        return;
      }
      setUpdatePinConfigured(true);
      setNewUpdatePin('');
      if (data.modLogs) setModLogs(data.modLogs);
      setUpdatePinMsg('Update PIN saved securely.');
    } catch {
      setUpdatePinMsg('Network error saving Update PIN.');
    }
  };

  const handleTriggerUpdateSoon = async () => {
    if (!token) return;
    setMaintError('');
    try {
      const res = await fetch('/api/admin/maintenance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ message: maintMessage.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMaintError(data?.error || 'Could not start Update Soon mode.');
        return;
      }
      setMaintenance(data.maintenance);
      if (data.modLogs) setModLogs(data.modLogs);
      if (onMaintenanceUpdated) onMaintenanceUpdated(data.maintenance);
    } catch {
      setMaintError('Network error starting Update Soon shutdown.');
    }
  };

  const handleCreateTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setTagMsg('');
    try {
      const res = await fetch('/api/admin/tags', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ name: tagName, color: tagColor }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTagMsg(data?.error || 'Could not create tag.');
        return;
      }
      setTags(data.tags || []);
      onTagsUpdated(data.tags || []);
      setTagName('');
      setTagMsg(`Created tag "${data.tag?.name}".`);
    } catch {
      setTagMsg('Network error creating tag.');
    }
  };

  const handleDeleteTag = async (tagId: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/tags/${tagId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setTags(data.tags || []);
      onTagsUpdated(data.tags || []);
      loadOverview();
    }
  };

  const patchUser = async (
    targetId: string,
    patch: {
      vip?: boolean;
      role?: 'admin' | 'mod' | 'member';
      banAction?: 'perm' | '1h' | 'unban';
      banReason?: string;
      muteAction?: 'mute' | 'unmute';
      muteDurationMinutes?: number;
      muteReason?: string;
      assignedTagIds?: string[];
    },
    successLabel?: string,
  ) => {
    if (!token) return;
    setError('');
    try {
      const res = await fetch(`/api/admin/users/${targetId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(patch),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Action failed.');
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === targetId ? data.user : u)));
      if (data.modLogs) setModLogs(data.modLogs);
      if (successLabel) showNotice(successLabel);
    } catch {
      setError('Server error applying moderation action.');
    }
  };

  const handleConfirmModAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modTarget) return;
    const { user: target, kind } = modTarget;
    if (kind === 'mute') {
      await patchUser(
        target.id,
        {
          muteAction: 'mute',
          muteDurationMinutes: muteDuration,
          muteReason: modReason.trim() || undefined,
        },
        `Muted ${target.username}.`,
      );
    } else if (kind === 'ban1h') {
      await patchUser(
        target.id,
        { banAction: '1h', banReason: modReason.trim() || undefined },
        `Banned ${target.username} for 1 hour.`,
      );
    } else if (kind === 'banPerm') {
      await patchUser(
        target.id,
        { banAction: 'perm', banReason: modReason.trim() || undefined },
        `Permanently banned ${target.username}.`,
      );
    }
    setModTarget(null);
    setModReason('');
  };

  const toggleUserTag = (u: PublicUser, tagId: string) => {
    const next = u.assignedTagIds.includes(tagId)
      ? u.assignedTagIds.filter((id) => id !== tagId)
      : [...u.assignedTagIds, tagId];
    patchUser(u.id, { assignedTagIds: next });
  };

  const handleClearRoom = async (roomId: string, roomName: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/rooms/${roomId}/clear`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setRooms((prev) => prev.map((r) => (r.id === roomId ? { ...r, messageCount: 0 } : r)));
      if (data.modLogs) setModLogs(data.modLogs);
      showNotice(`Cleared messages in #${roomName}.`);
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    if (!token) return;
    const res = await fetch(`/api/admin/rooms/${roomId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const data = await res.json();
      setRooms((prev) => prev.filter((r) => r.id !== roomId));
      if (data.modLogs) setModLogs(data.modLogs);
    }
  };

  if (!user || !isStaff) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--accent-secondary)]">
            <Shield className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold text-[var(--text-primary)]">
            Staff Control Panel
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Restricted to the Owner, Admins, and Moderators. Sign in with your staff account to manage roles, broadcasts, mutes, bans, and chat rooms.
          </p>
          {!user && (
            <button
              type="button"
              onClick={onOpenAuth}
              className="pr-glow-btn mt-6 rounded-lg px-6 py-2.5 text-sm font-semibold cursor-pointer"
            >
              Staff Sign In
            </button>
          )}
        </div>
      </section>
    );
  }

  const mutedCount = users.filter((u) => isMuteActive(u.muted, u.mutedUntil).active).length;
  const bannedCount = users.filter((u) => isBanActive(u.banned, u.bannedUntil).active).length;

  const filteredUsers = users.filter((u) => {
    const matchesSearch = u.username.toLowerCase().includes(search.trim().toLowerCase());
    if (!matchesSearch) return false;
    if (filterMode === 'staff') return u.role !== 'member';
    if (filterMode === 'vip') return u.vip;
    if (filterMode === 'muted') return isMuteActive(u.muted, u.mutedUntil).active;
    if (filterMode === 'banned') return isBanActive(u.banned, u.bannedUntil).active;
    return true;
  });

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent-secondary)] capitalize">
            <Crown className="h-3.5 w-3.5" aria-hidden="true" />
            {user.role} Access
          </p>
          <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Staff Control Panel
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Send live site-wide broadcasts, assign roles, mute or ban accounts (1 hour or permanent), create chat tags, and moderate rooms.
          </p>
        </div>
        <button
          type="button"
          onClick={loadOverview}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:text-white cursor-pointer shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Refresh
        </button>
      </div>

      {error && (
        <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-200" role="status">
          {notice}
        </p>
      )}

      {/* Summary metrics */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Accounts', value: users.length },
          { label: 'Online Now', value: onlineCount },
          { label: 'VIP Members', value: users.filter((u) => u.vip).length },
          { label: 'Muted', value: mutedCount },
          { label: 'Banned', value: bannedCount },
          { label: 'Messages', value: totalMessages },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4"
          >
            <div className="text-xs text-[var(--text-muted)]">{stat.label}</div>
            <div className="mt-1 font-display text-2xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      {/* Site-Wide Broadcast Studio (Owner / Admin) */}
      {isAdminPlus && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
                <Megaphone className="h-4 w-4 text-[var(--accent-secondary)]" aria-hidden="true" />
                Site-Wide Broadcast
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Push an instant live announcement banner across the entire website to every visitor and signed-in player.
              </p>
            </div>
            {activeBroadcast && (
              <button
                type="button"
                onClick={handleClearBroadcast}
                className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
              >
                Clear Active Banner
              </button>
            )}
          </div>

          <form onSubmit={handleSendBroadcast} className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <input
              type="text"
              value={broadcastText}
              onChange={(e) => setBroadcastText(e.target.value)}
              placeholder="Write a message to broadcast to the whole website..."
              aria-label="Broadcast message"
              className="md:col-span-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)]"
            />
            <select
              value={broadcastSeverity}
              onChange={(e) => setBroadcastSeverity(e.target.value as BroadcastSeverity)}
              aria-label="Broadcast severity"
              className="md:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2.5 text-sm text-[var(--text-primary)]"
            >
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="urgent">Urgent</option>
            </select>
            <button
              type="submit"
              className="md:col-span-3 pr-glow-btn rounded-lg px-4 py-2.5 text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Send Broadcast
            </button>
          </form>
          {broadcastMsg && <p className="text-xs text-[var(--accent-primary)]">{broadcastMsg}</p>}
          {activeBroadcast && (
            <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Currently Live ({activeBroadcast.severity}):</strong>{' '}
              {activeBroadcast.message}
            </div>
          )}
          {broadcastHistory.length > 0 && (
            <div className="text-xs text-[var(--text-muted)] space-y-1">
              <div className="font-semibold text-[var(--text-secondary)]">Recent Broadcasts</div>
              {broadcastHistory.slice(0, 3).map((b) => (
                <div key={b.id} className="truncate">
                  [{b.severity}] {b.message} — {b.sentBy}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Update Soon (12 hrs) Site Shutdown Control (Owner / Admin) */}
      {isAdminPlus && (
        <div className="rounded-2xl border border-amber-400/50 bg-amber-500/10 p-5 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-amber-200">
                <Wrench className="h-4 w-4 text-amber-300" aria-hidden="true" />
                Update Soon — Site Shutdown (12 hrs)
              </h2>
              <p className="mt-1 text-xs text-amber-100/80">
                Locks the entire website behind a full-screen yellow Updating Soon screen with a 12-hour countdown. Only the Update PIN can reopen the site.
              </p>
              <p className="mt-1 text-xs text-amber-200/90">
                Update PIN status:{' '}
                <strong>{updatePinConfigured ? 'Configured' : 'Not set yet'}</strong>
                {updatePinFromEnv ? ' (controlled by UPDATE_PIN secret)' : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={handleTriggerUpdateSoon}
              disabled={!updatePinConfigured}
              className="inline-flex items-center justify-center gap-2 rounded-xl border-2 border-amber-950 bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-[#1a1100] hover:bg-yellow-300 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
            >
              <Wrench className="h-4 w-4" aria-hidden="true" />
              Update Soon (12 hrs)
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <label
                htmlFor="maint-message"
                className="block text-xs font-medium text-amber-100/90 mb-1"
              >
                Optional notice shown on yellow screen
              </label>
              <input
                id="maint-message"
                type="text"
                value={maintMessage}
                onChange={(e) => setMaintMessage(e.target.value)}
                placeholder="Updating Soon — back in 12 hrs with new games!"
                className="w-full rounded-lg border border-amber-400/35 bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            {!updatePinFromEnv && (
              <form onSubmit={handleSetUpdatePin}>
                <label
                  htmlFor="new-update-pin"
                  className="block text-xs font-medium text-amber-100/90 mb-1"
                >
                  Set or rotate Update PIN
                </label>
                <div className="flex gap-2">
                  <input
                    id="new-update-pin"
                    type="password"
                    inputMode="numeric"
                    value={newUpdatePin}
                    onChange={(e) => setNewUpdatePin(e.target.value)}
                    placeholder="Enter 4–12 digit PIN"
                    className="flex-1 rounded-lg border border-amber-400/35 bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-300 px-4 py-2 text-xs font-bold text-[#1a1100] hover:bg-yellow-200 cursor-pointer whitespace-nowrap"
                  >
                    Save PIN
                  </button>
                </div>
                {updatePinMsg && <p className="mt-1.5 text-xs text-amber-200">{updatePinMsg}</p>}
              </form>
            )}
          </div>

          {!updatePinConfigured && (
            <p className="text-xs font-medium text-amber-200">
              Set an Update PIN first (above or via the <code className="font-mono">UPDATE_PIN</code> secret) before activating Update Soon.
            </p>
          )}
          {maintenance?.active && (
            <p className="text-xs font-semibold text-yellow-300">
              Update Soon screen is currently active.
            </p>
          )}
          {maintError && (
            <p className="text-xs font-semibold text-rose-300" role="alert">
              {maintError}
            </p>
          )}
        </div>
      )}

      {/* VIP PIN + Chat Tags (Owner / Admin) */}
      {isAdminPlus && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[var(--text-primary)]">
              <Lock className="h-4 w-4 text-[var(--accent-primary)]" aria-hidden="true" />
              VIP Soundboard PIN
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Status:{' '}
              <strong className="text-[var(--text-primary)]">
                {vipPinConfigured ? 'Configured' : 'Not set yet'}
              </strong>
              {vipPinFromEnv ? ' (locked by VIP_PIN secret)' : ''}
            </p>
            {!vipPinFromEnv && (
              <form onSubmit={handleSetPin} className="mt-4 flex gap-2">
                <input
                  type="password"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="Set or rotate VIP PIN"
                  aria-label="New VIP PIN"
                  className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 font-mono text-sm text-[var(--text-primary)]"
                />
                <button
                  type="submit"
                  className="pr-glow-btn rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  Save PIN
                </button>
              </form>
            )}
            {pinMsg && <p className="mt-2 text-xs text-[var(--accent-primary)]">{pinMsg}</p>}
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Chat Tags
            </h2>
            <form onSubmit={handleCreateTag} className="mt-3 flex flex-wrap gap-2">
              <input
                type="text"
                value={tagName}
                onChange={(e) => setTagName(e.target.value)}
                placeholder="Tag name (e.g. Pro Gamer)"
                aria-label="New chat tag name"
                className="flex-1 min-w-[140px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <input
                type="color"
                value={tagColor}
                onChange={(e) => setTagColor(e.target.value)}
                aria-label="Tag color"
                className="h-9 w-11 rounded border-0 bg-transparent p-0 cursor-pointer"
              />
              <button
                type="submit"
                className="pr-glow-btn rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                Create Tag
              </button>
            </form>
            {tagMsg && <p className="mt-2 text-xs text-[var(--accent-primary)]">{tagMsg}</p>}

            <div className="mt-4 flex flex-wrap gap-2">
              {tags.map((t) => (
                <div
                  key={t.id}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs font-semibold"
                  style={{ color: t.color }}
                >
                  <span>{t.name}</span>
                  {!['owner', 'admin', 'mod', 'vip'].includes(t.id) && (
                    <button
                      type="button"
                      onClick={() => handleDeleteTag(t.id)}
                      aria-label={`Delete ${t.name} tag`}
                      className="text-[var(--text-muted)] hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Members, Roles, Mute & Ban Table */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] p-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Members, Roles &amp; Moderation
            </h2>
            <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1">
              {(['all', 'staff', 'vip', 'muted', 'banned'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setFilterMode(m)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize cursor-pointer ${
                    filterMode === m
                      ? 'bg-[var(--bg-elevated)] text-white'
                      : 'text-[var(--text-muted)] hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter usernames..."
              aria-label="Filter users"
              className="w-full sm:w-56 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-sm text-[var(--text-primary)]"
            />
            <button
              type="button"
              onClick={() => {
                setAddPlayerOpen(true);
                setAddPlayerSearch('');
                setSelectedPlayerId(null);
              }}
              className="pr-glow-btn inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Player
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/60 text-xs text-[var(--text-muted)]">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">VIP</th>
                <th className="px-4 py-3 font-medium">Chat Tags</th>
                <th className="px-4 py-3 font-medium text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-xs text-[var(--text-muted)]">
                    No matching accounts.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u) => {
                  const banState = isBanActive(u.banned, u.bannedUntil);
                  const muteState = isMuteActive(u.muted, u.mutedUntil);
                  const canEditRole =
                    u.role !== 'owner' &&
                    (user.role === 'owner' || (user.role === 'admin' && u.role !== 'admin'));
                  const canModThis =
                    u.role !== 'owner' &&
                    (user.role === 'owner' ||
                      (user.role === 'admin' && u.role !== 'admin') ||
                      (user.role === 'mod' && u.role === 'member'));

                  return (
                    <tr key={u.id} className="hover:bg-[var(--bg-elevated)]/40">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <AvatarBadge icon={u.pfpIcon} color={u.pfpColor} size="sm" />
                          <div>
                            <div className="font-semibold text-[var(--text-primary)]">
                              {u.username}
                            </div>
                            <div className="flex flex-wrap gap-1.5 text-[11px]">
                              {banState.active && (
                                <span className="text-red-400 font-semibold">
                                  {banState.permanent
                                    ? 'Perm Banned'
                                    : `Banned (${formatRemainingDuration(banState.remainingMs)})`}
                                </span>
                              )}
                              {muteState.active && (
                                <span className="text-amber-400 font-semibold">
                                  {muteState.permanent
                                    ? 'Muted'
                                    : `Muted (${formatRemainingDuration(muteState.remainingMs)})`}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        {canEditRole ? (
                          <select
                            aria-label={`Role for ${u.username}`}
                            value={u.role}
                            onChange={(e) => {
                              const nextRole = e.target.value as 'admin' | 'mod' | 'member';
                              if (canAssignRole(user.role, u.role, nextRole)) {
                                patchUser(u.id, { role: nextRole }, `Updated ${u.username} to ${nextRole}.`);
                              }
                            }}
                            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2 py-1 text-xs font-semibold text-[var(--text-primary)] capitalize cursor-pointer"
                          >
                            <option value="member">Member</option>
                            <option value="mod">Mod</option>
                            {user.role === 'owner' && <option value="admin">Admin</option>}
                          </select>
                        ) : (
                          <span className="text-xs font-semibold capitalize text-[var(--text-secondary)]">
                            {u.role as UserRole}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        {isAdminPlus ? (
                          <button
                            type="button"
                            onClick={() =>
                              patchUser(
                                u.id,
                                { vip: !u.vip },
                                `${u.vip ? 'Removed' : 'Granted'} VIP for ${u.username}.`,
                              )
                            }
                            className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                              u.vip
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                : 'border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-white'
                            }`}
                          >
                            {u.vip ? 'VIP Active' : 'Grant VIP'}
                          </button>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">
                            {u.vip ? 'VIP' : '—'}
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          {tags.map((t) => {
                            const has = u.assignedTagIds.includes(t.id);
                            if (!isAdminPlus && !has) return null;
                            return (
                              <button
                                key={t.id}
                                type="button"
                                disabled={!isAdminPlus}
                                onClick={() => toggleUserTag(u, t.id)}
                                className="rounded px-2 py-0.5 text-[11px] font-semibold cursor-pointer disabled:cursor-default border"
                                style={{
                                  borderColor: has ? t.color : 'var(--border-subtle)',
                                  backgroundColor: has ? `${t.color}28` : 'transparent',
                                  color: has ? t.color : 'var(--text-muted)',
                                }}
                              >
                                {t.name}
                              </button>
                            );
                          })}
                        </div>
                      </td>

                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {canModThis ? (
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            {muteState.active ? (
                              <button
                                type="button"
                                onClick={() =>
                                  patchUser(u.id, { muteAction: 'unmute' }, `Unmuted ${u.username}.`)
                                }
                                className="inline-flex items-center gap-1 rounded bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-300 cursor-pointer"
                              >
                                <Volume2 className="h-3 w-3" aria-hidden="true" />
                                Unmute
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setModTarget({ user: u, kind: 'mute' });
                                  setModReason('');
                                  setMuteDuration(60);
                                }}
                                className="inline-flex items-center gap-1 rounded border border-amber-500/40 px-2.5 py-1 text-xs font-semibold text-amber-300 hover:bg-amber-500/15 cursor-pointer"
                              >
                                <VolumeX className="h-3 w-3" aria-hidden="true" />
                                Mute
                              </button>
                            )}

                            {isAdminPlus &&
                              (banState.active ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchUser(u.id, { banAction: 'unban' }, `Restored ${u.username}.`)
                                  }
                                  className="rounded bg-emerald-500/20 px-2.5 py-1 text-xs font-semibold text-emerald-300 cursor-pointer"
                                >
                                  Unban
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setModTarget({ user: u, kind: 'ban1h' });
                                      setModReason('');
                                    }}
                                    className="inline-flex items-center gap-1 rounded border border-rose-500/40 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                                  >
                                    <Clock className="h-3 w-3" aria-hidden="true" />
                                    Ban 1hr
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setModTarget({ user: u, kind: 'banPerm' });
                                      setModReason('');
                                    }}
                                    className="inline-flex items-center gap-1 rounded bg-red-600/80 px-2.5 py-1 text-xs font-semibold text-white hover:bg-red-600 cursor-pointer"
                                  >
                                    <Ban className="h-3 w-3" aria-hidden="true" />
                                    Ban Perm
                                  </button>
                                </>
                              ))}
                          </div>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">Protected</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Group Chats Manager & Moderation Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] mb-3">
            Group Chat Rooms
          </h2>
          <div className="divide-y divide-[var(--border-subtle)]">
            {rooms.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <div>
                  <span className="font-semibold text-[var(--text-primary)]">#{r.name}</span>
                  <span className="ml-2 text-xs text-[var(--text-muted)]">
                    by {r.createdBy} · {r.messageCount} msgs{r.hasPassword ? ' · Locked' : ''}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleClearRoom(r.id, r.name)}
                    className="text-xs font-medium text-amber-300 hover:text-amber-200 cursor-pointer"
                  >
                    Clear chat
                  </button>
                  {isAdminPlus && !r.isDefault && (
                    <button
                      type="button"
                      onClick={() => handleDeleteRoom(r.id)}
                      className="text-xs font-medium text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      Delete room
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)] mb-3">
            Moderation Log
          </h2>
          <div className="max-h-64 overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {modLogs.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-2">No staff actions recorded yet.</p>
            ) : (
              modLogs.map((log) => (
                <div key={log.id} className="py-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {log.actor} · <span className="text-[var(--accent-primary)]">{log.action}</span>
                      {log.target ? ` → ${log.target}` : ''}
                    </span>
                    <span className="font-mono text-[10px] text-[var(--text-muted)] shrink-0">
                      {new Date(log.createdAt).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  {log.detail && <div className="text-[var(--text-muted)] mt-0.5">{log.detail}</div>}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Extended Staff & Owner Command Center */}
      {user && token && (
        <StaffCommandCenter user={user} token={token} users={users} />
      )}

      {/* Add Player Directory & Quick Action Popup */}
      {addPlayerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-player-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddPlayerOpen(false);
          }}
        >
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--accent-primary)]/50 bg-[var(--bg-surface)] shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] p-5">
              <div>
                <h3
                  id="add-player-title"
                  className="flex items-center gap-2 font-display text-xl font-extrabold text-[var(--text-primary)]"
                >
                  <UserPlus className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
                  Add Player
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Every account registered on PixelRush and the date it was created. Click Add Player to ban, mute, or make them staff.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddPlayerOpen(false)}
                aria-label="Close Add Player popup"
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="border-b border-[var(--border-subtle)] px-5 py-3">
              <input
                type="search"
                value={addPlayerSearch}
                onChange={(e) => setAddPlayerSearch(e.target.value)}
                placeholder="Search accounts by username..."
                aria-label="Search all accounts"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[var(--border-subtle)] px-5 py-2">
              {(() => {
                const list = [...users]
                  .filter((u) =>
                    u.username.toLowerCase().includes(addPlayerSearch.trim().toLowerCase()),
                  )
                  .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

                if (list.length === 0) {
                  return (
                    <p className="py-10 text-center text-sm text-[var(--text-muted)]">
                      No matching player accounts found.
                    </p>
                  );
                }

                return list.map((u) => {
                  const banState = isBanActive(u.banned, u.bannedUntil);
                  const muteState = isMuteActive(u.muted, u.mutedUntil);
                  const isSelected = selectedPlayerId === u.id;
                  const canModThis =
                    u.role !== 'owner' &&
                    (user.role === 'owner' ||
                      (user.role === 'admin' && u.role !== 'admin') ||
                      (user.role === 'mod' && u.role === 'member'));
                  const canEditRole =
                    u.role !== 'owner' &&
                    (user.role === 'owner' || (user.role === 'admin' && u.role !== 'admin'));
                  const createdDate = new Date(u.createdAt);
                  const dateLabel = Number.isNaN(createdDate.getTime())
                    ? 'Unknown date'
                    : createdDate.toLocaleDateString(undefined, {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      });

                  return (
                    <div key={u.id} className="py-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <AvatarBadge icon={u.pfpIcon} color={u.pfpColor} size="sm" />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[var(--text-primary)] truncate">
                                {u.username}
                              </span>
                              <span className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                                {u.role}
                              </span>
                              {u.vip && (
                                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                                  VIP
                                </span>
                              )}
                              {banState.active && (
                                <span className="rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-red-300">
                                  {banState.permanent ? 'Perm Banned' : '1hr Banned'}
                                </span>
                              )}
                              {muteState.active && (
                                <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                                  Muted
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex items-center gap-1 text-xs text-[var(--text-muted)]">
                              <Calendar className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>Joined {dateLabel}</span>
                            </div>
                          </div>
                        </div>

                        {canModThis ? (
                          <button
                            type="button"
                            onClick={() =>
                              setSelectedPlayerId((prev) => (prev === u.id ? null : u.id))
                            }
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap ${
                              isSelected
                                ? 'border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                                : 'pr-glow-btn'
                            }`}
                          >
                            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            {isSelected ? 'Hide Actions' : 'Add Player'}
                          </button>
                        ) : (
                          <span className="text-xs text-[var(--text-muted)]">Protected</span>
                        )}
                      </div>

                      {isSelected && canModThis && (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                          {muteState.active ? (
                            <button
                              type="button"
                              onClick={() =>
                                patchUser(u.id, { muteAction: 'unmute' }, `Unmuted ${u.username}.`)
                              }
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300 cursor-pointer"
                            >
                              <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Unmute
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setModTarget({ user: u, kind: 'mute' });
                                setModReason('');
                                setMuteDuration(60);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/15 cursor-pointer"
                            >
                              <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                              Mute
                            </button>
                          )}

                          {isAdminPlus &&
                            (banState.active ? (
                              <button
                                type="button"
                                onClick={() =>
                                  patchUser(
                                    u.id,
                                    { banAction: 'unban' },
                                    `Restored ${u.username}.`,
                                  )
                                }
                                className="rounded-lg bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-300 cursor-pointer"
                              >
                                Unban
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModTarget({ user: u, kind: 'ban1h' });
                                    setModReason('');
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/15 cursor-pointer"
                                >
                                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                                  Ban 1hr
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setModTarget({ user: u, kind: 'banPerm' });
                                    setModReason('');
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
                                >
                                  <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                  Ban Perm
                                </button>
                              </>
                            ))}

                          {canEditRole && (
                            <>
                              {u.role !== 'mod' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchUser(
                                      u.id,
                                      { role: 'mod' },
                                      `Made ${u.username} a Mod (staff).`,
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-300 hover:bg-cyan-500/20 cursor-pointer"
                                >
                                  <Shield className="h-3.5 w-3.5" aria-hidden="true" />
                                  Staff (Mod)
                                </button>
                              )}
                              {user.role === 'owner' && u.role !== 'admin' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchUser(
                                      u.id,
                                      { role: 'admin' },
                                      `Made ${u.username} an Admin (staff).`,
                                    )
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent-primary)]/50 bg-[var(--accent-primary)]/15 px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/25 cursor-pointer"
                                >
                                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                                  Staff (Admin)
                                </button>
                              )}
                              {u.role !== 'member' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    patchUser(
                                      u.id,
                                      { role: 'member' },
                                      `Removed staff role from ${u.username}.`,
                                    )
                                  }
                                  className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-white cursor-pointer"
                                >
                                  Remove Staff
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  );
                });
              })()}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-5 py-3 text-xs text-[var(--text-muted)]">
              <span>{users.length} total accounts</span>
              <button
                type="button"
                onClick={() => setAddPlayerOpen(false)}
                className="rounded-lg border border-[var(--border-subtle)] px-3.5 py-1.5 font-semibold text-[var(--text-secondary)] hover:text-white cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mute / Ban Confirmation Modal */}
      {modTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <form
            onSubmit={handleConfirmModAction}
            className="w-full max-w-md rounded-2xl border border-red-500/50 bg-[var(--bg-surface)] p-6 space-y-4 shadow-2xl"
          >
            <h3 className="font-display text-xl font-extrabold text-[var(--text-primary)]">
              {modTarget.kind === 'mute'
                ? `Mute ${modTarget.user.username}`
                : modTarget.kind === 'ban1h'
                  ? `Ban ${modTarget.user.username} for 1 hour`
                  : `Permanently Ban ${modTarget.user.username}`}
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              {modTarget.kind === 'mute'
                ? 'A big red mute screen will pop up immediately and block them from chatting or DMing.'
                : modTarget.kind === 'ban1h'
                  ? 'They will be locked out of the entire website for 1 hour with a live red countdown screen.'
                  : 'They will be permanently locked out of the website until an Admin or Owner restores them.'}
            </p>

            {modTarget.kind === 'mute' && (
              <div>
                <label htmlFor="mute-dur" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Mute Duration
                </label>
                <select
                  id="mute-dur"
                  value={muteDuration}
                  onChange={(e) => setMuteDuration(Number(e.target.value))}
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
                >
                  <option value={15}>15 minutes</option>
                  <option value={60}>1 hour</option>
                  <option value={1440}>24 hours</option>
                  <option value={0}>Until unmuted by staff</option>
                </select>
              </div>
            )}

            <div>
              <label htmlFor="mod-reason" className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                Reason (shown to user)
              </label>
              <input
                id="mod-reason"
                type="text"
                value={modReason}
                onChange={(e) => setModReason(e.target.value)}
                placeholder="Spamming, disrespect, breaking rules..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModTarget(null)}
                className="rounded-lg border border-[var(--border-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-500 cursor-pointer"
              >
                Confirm {modTarget.kind === 'mute' ? 'Mute' : modTarget.kind === 'ban1h' ? '1hr Ban' : 'Permanent Ban'}
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
}
