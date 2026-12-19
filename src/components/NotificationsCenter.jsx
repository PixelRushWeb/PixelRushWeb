import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  CheckCheck,
  Coins,
  Megaphone,
  MessageSquare,
  Shield,
  Sparkles,
  Trash2,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'dm', label: 'DMs' },
  { id: 'rewards', label: 'Rewards' },
  { id: 'updates', label: 'Updates' },
];

function getNotificationMeta(type) {
  switch (type) {
    case 'dm':
      return {
        icon: MessageSquare,
        iconBg: 'bg-sky-500/15 border-sky-500/35 text-sky-300',
        accentBorder: 'border-sky-500/40',
        category: 'dm',
      };
    case 'economy':
      return {
        icon: Coins,
        iconBg: 'bg-amber-500/15 border-amber-500/35 text-amber-300',
        accentBorder: 'border-amber-500/40',
        category: 'rewards',
      };
    case 'xp':
      return {
        icon: Sparkles,
        iconBg: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
        accentBorder: 'border-emerald-500/40',
        category: 'rewards',
      };
    case 'achievement':
      return {
        icon: Trophy,
        iconBg: 'bg-orange-500/15 border-orange-500/35 text-orange-300',
        accentBorder: 'border-orange-500/40',
        category: 'rewards',
      };
    case 'friend':
      return {
        icon: UserPlus,
        iconBg: 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300',
        accentBorder: 'border-emerald-500/40',
        category: 'updates',
      };
    case 'announcement':
      return {
        icon: Megaphone,
        iconBg: 'bg-rose-500/15 border-rose-500/35 text-rose-300',
        accentBorder: 'border-rose-500/40',
        category: 'updates',
      };
    default:
      return {
        icon: Shield,
        iconBg: 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]',
        accentBorder: 'border-[var(--border-subtle)]',
        category: 'updates',
      };
  }
}

export function resolveNotificationSection(note) {
  if (!note) return 'home';
  const title = String(note.title || '').toLowerCase();
  const body = String(note.body || '').toLowerCase();
  if (note.type === 'dm') return 'chat';
  if (note.type === 'economy' || note.type === 'xp' || note.type === 'achievement') return 'xp';
  if (note.type === 'friend') return 'community';
  if (note.type === 'announcement') {
    if (title.includes('staff application') || body.includes('pixelrush dm')) return 'chat';
    if (title.includes('moved to staff') || title.includes('promoted')) return 'admin';
    if (title.includes('tournament')) return 'community';
    return 'home';
  }
  return 'home';
}

function formatRelativeTime(iso) {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return new Date(ts).toLocaleDateString();
}

export function NotificationBell({
  notifications = [],
  onMarkRead,
  onMarkAllRead,
  onClearAll,
  onOpenNotification,
}) {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('all');
  const containerRef = useRef(null);

  const unreadCount = useMemo(
    () => notifications.reduce((acc, n) => acc + (n.read ? 0 : 1), 0),
    [notifications],
  );

  const filtered = useMemo(() => {
    if (filter === 'all') return notifications;
    return notifications.filter((n) => getNotificationMeta(n.type).category === filter);
  }, [notifications, filter]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleItemClick = (note) => {
    if (!note.read) onMarkRead?.(note.id);
    setOpen(false);
    onOpenNotification?.(note);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        title="Notifications"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-extrabold leading-none text-white shadow">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications panel"
          className="absolute right-0 mt-2 w-[min(92vw,376px)] overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl z-50"
        >
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[var(--accent-secondary)]" />
              <span className="text-sm font-bold text-[var(--text-primary)]">Notifications</span>
              {unreadCount > 0 && (
                <span className="rounded bg-rose-500/20 px-1.5 py-0.5 text-[10px] font-bold text-rose-300">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => onMarkAllRead?.()}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-[var(--accent-secondary)] hover:bg-[var(--bg-elevated)] cursor-pointer"
                  title="Mark all as read"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Read all
                </button>
              )}
              {notifications.length > 0 && (
                <button
                  type="button"
                  onClick={() => onClearAll?.()}
                  className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-rose-400 cursor-pointer"
                  title="Clear all notifications"
                  aria-label="Clear all notifications"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/50 px-3 py-2">
            {FILTERS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  filter === tab.id
                    ? 'bg-[var(--accent-primary)]/20 text-[var(--accent-secondary)] border border-[var(--accent-primary)]/35'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="max-h-[380px] overflow-y-auto divide-y divide-[var(--border-subtle)]">
            {filtered.length === 0 ? (
              <div className="px-6 py-10 text-center">
                <Bell className="mx-auto h-7 w-7 text-[var(--text-muted)] opacity-50 mb-2" />
                <p className="text-xs font-semibold text-[var(--text-secondary)]">
                  {filter === 'all' ? 'You are all caught up.' : 'No notifications in this category yet.'}
                </p>
              </div>
            ) : (
              filtered.map((note) => {
                const meta = getNotificationMeta(note.type);
                const Icon = meta.icon;
                return (
                  <button
                    key={note.id}
                    type="button"
                    onClick={() => handleItemClick(note)}
                    className={`w-full flex items-start gap-3 px-4 py-3 text-left transition-colors cursor-pointer hover:bg-[var(--bg-elevated)]/60 ${
                      note.read ? 'opacity-80' : 'bg-[var(--bg-elevated)]/30'
                    }`}
                  >
                    <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${meta.iconBg}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-[var(--text-primary)] leading-snug line-clamp-1">
                          {note.title}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[10px] text-[var(--text-muted)]">
                            {formatRelativeTime(note.createdAt)}
                          </span>
                          {!note.read && <span className="h-2 w-2 rounded-full bg-amber-400" aria-label="Unread" />}
                        </div>
                      </div>
                      {note.body && (
                        <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] leading-relaxed line-clamp-2">
                          {note.body}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function NotificationToasts({ toasts = [], onDismiss, onOpen }) {
  if (!toasts.length) return null;
  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex w-[min(92vw,352px)] flex-col gap-2.5 pointer-events-none"
    >
      {toasts.map((note) => {
        const meta = getNotificationMeta(note.type);
        const Icon = meta.icon;
        return (
          <div
            key={note.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${meta.accentBorder} bg-[var(--bg-surface)]/95 p-3.5 shadow-2xl backdrop-blur-md transition-all`}
          >
            <button
              type="button"
              onClick={() => onOpen?.(note)}
              className="flex flex-1 items-start gap-3 text-left min-w-0 cursor-pointer"
            >
              <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${meta.iconBg}`}>
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-[var(--text-primary)] leading-snug truncate">
                  {note.title}
                </p>
                {note.body && (
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)] leading-snug line-clamp-2">
                    {note.body}
                  </p>
                )}
              </div>
            </button>
            <button
              type="button"
              onClick={() => onDismiss?.(note.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] cursor-pointer shrink-0"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
