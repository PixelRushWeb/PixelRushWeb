import { useEffect, useState } from 'react';
import { Bell, Coins, Snowflake } from 'lucide-react';
import type { NavSection, NotificationItem, PublicUser } from '../types';
import { AvatarBadge } from './AvatarBadge';

interface HeaderProps {
  activeSection: NavSection;
  user: PublicUser | null;
  token: string | null;
  notifications?: NotificationItem[];
  onNotificationsRead?: () => void;
  onSelectSection: (section: NavSection) => void;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function Header({
  activeSection,
  user,
  token,
  notifications = [],
  onNotificationsRead,
  onSelectSection,
  onOpenAuth,
  onLogout,
}: HeaderProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const unread = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    setNotifOpen(false);
  }, [activeSection]);

  const handleMarkRead = async () => {
    if (!token) return;
    await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }).catch(() => {});
    onNotificationsRead?.();
  };

  const isStaff = user?.role === 'owner' || user?.role === 'admin' || user?.role === 'mod';
  const navItems: Array<{ id: NavSection; label: string }> = [
    { id: 'all', label: 'Games' },
    { id: 'xp', label: 'XP & Coins' },
    { id: 'community', label: 'Community' },
    { id: 'chat', label: 'Chat' },
    { id: 'music', label: 'Music' },
    { id: 'soundboard', label: 'Soundboard' },
    { id: 'ai', label: 'AI' },
    { id: 'movies', label: 'Media' },
    { id: 'websites', label: 'Websites' },
    { id: 'settings', label: 'Settings' },
    ...(isStaff ? [{ id: 'admin' as NavSection, label: 'Staff' }] : []),
    ...(!user ? [{ id: 'account' as NavSection, label: 'Sign In' }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectSection('all')}
          className="inline-flex items-center gap-1.5 font-display text-2xl font-extrabold tracking-tight pr-brand-gradient whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded-md"
        >
          <Snowflake className="h-5 w-5 text-sky-200 shrink-0" aria-hidden="true" />
          PixelRush
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-3.5 xl:gap-4 text-[13px] font-medium"
        >
          {navItems.map((item) => {
            const isActive =
              activeSection === item.id ||
              (item.id === 'all' &&
                (activeSection === 'favorites' || activeSection === 'recent'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded ${
                  isActive
                    ? 'text-[var(--text-primary)] font-semibold'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[20px] h-0.5"
                    style={{
                      background:
                        'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
                    }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          {user ? (
            <div className="relative flex items-center gap-2">
              <button
                type="button"
                onClick={() => onSelectSection('xp')}
                className="hidden xl:inline-flex items-center gap-1 rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300 cursor-pointer whitespace-nowrap"
                title="RushCoins balance"
              >
                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                {user.rushCoins ?? 0}
              </button>

              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifications"
                className="relative rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unread > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--accent-primary)] px-1 text-[10px] font-bold text-white">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-12 z-50 w-80 max-w-[90vw] rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-2xl overflow-hidden">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-2.5">
                    <span className="text-xs font-bold text-[var(--text-primary)]">Notifications</span>
                    {unread > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkRead}
                        className="text-[11px] font-semibold text-[var(--accent-secondary)] hover:underline cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                    {notifications.length === 0 ? (
                      <p className="p-4 text-xs text-[var(--text-muted)]">No notifications yet.</p>
                    ) : (
                      notifications.slice(0, 15).map((n) => (
                        <div key={n.id} className={`p-3 ${n.read ? 'opacity-70' : 'bg-[var(--bg-elevated)]/40'}`}>
                          <div className="text-xs font-bold text-[var(--text-primary)]">{n.title}</div>
                          <div className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{n.body}</div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => onSelectSection('settings')}
                className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-primary)] whitespace-nowrap shrink-0 cursor-pointer"
                title="Profile & Settings"
              >
                <AvatarBadge icon={user.pfpIcon} color={user.pfpColor} size="sm" />
                <span className="max-w-[80px] truncate hidden sm:inline">{user.username}</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent-primary)] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Log out
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="lg:hidden pr-glow-btn rounded-lg px-4 py-2 text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}
        </div>
      </div>

      {/* Festive Christmas fairy-light trim */}
      <div className="pr-lights-bar" aria-hidden="true" />

      {/* Compact mobile/tablet navigation row */}
      <nav
        aria-label="Mobile navigation"
        className="flex lg:hidden items-center gap-4 overflow-x-auto px-4 py-1.5 text-xs font-medium"
      >
        {navItems.map((item) => {
          const isActive =
            activeSection === item.id ||
            (item.id === 'all' &&
              (activeSection === 'favorites' || activeSection === 'recent'));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`whitespace-nowrap shrink-0 py-1 cursor-pointer ${
                isActive
                  ? 'text-[var(--accent-secondary)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
