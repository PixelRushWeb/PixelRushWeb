import {
  Home,
  Gamepad2,
  Trophy,
  Users,
  MessageSquare,
  Volume2,
  Music,
  Bot,
  Film,
  Shield,
  Settings,
  User,
  PanelLeftClose,
  PanelLeftOpen,
  Lock,
  ShieldCheck,
} from 'lucide-react';

export function Sidebar({ activeSection, onSelectSection, isCollapsed, onToggleCollapse, user, tags = [] }) {
  const userTagIds = Array.isArray(user?.assignedTagIds) ? user.assignedTagIds : [];
  const hasStaffTag = userTagIds.some((id) => {
    const lowerId = String(id || '').trim().toLowerCase();
    const tagName = String(tags.find((t) => t.id === id)?.name || '').trim().toLowerCase();
    return lowerId === 'mod' || lowerId === 'admin' || tagName === 'mod' || tagName === 'moderator' || tagName === 'admin';
  });
  const isStaffOrOwner = user?.role === 'owner' || user?.role === 'admin' || user?.role === 'mod' || hasStaffTag;
  const isOwner = user?.role === 'owner';

  const navItems = [
    { id: 'home', label: 'Home & Updates', icon: Home },
    { id: 'all', label: 'Games Arcade', icon: Gamepad2 },
    { id: 'xp', label: 'XP & Coins', icon: Trophy },
    { id: 'community', label: 'Community', icon: Users },
    { id: 'chat', label: 'Chat & DMs', icon: MessageSquare },
    { id: 'soundboard', label: 'Soundboard', icon: Volume2 },
    { id: 'music', label: 'Music Radio', icon: Music },
    { id: 'ai', label: 'AI Support', icon: Bot },
    { id: 'movies', label: 'Movies Hub', icon: Film },
    { id: 'apply-staff', label: 'Apply for Staff', icon: Shield },
    ...(isStaffOrOwner ? [{ id: 'admin', label: 'Staff Panel', icon: ShieldCheck }] : []),
    ...(isOwner ? [{ id: 'owner-panel', label: 'Owner Panel', icon: Lock }] : []),
    { id: 'settings', label: 'Settings', icon: Settings },
    ...(!user ? [{ id: 'account', label: 'Sign In', icon: User }] : []),
  ];

  return (
    <aside
      aria-label="Sidebar navigation"
      className={`relative z-30 flex shrink-0 flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-300 ${
        isCollapsed ? 'w-14 sm:w-20' : 'w-64'
      }`}
    >
      {/* Top Toggle Button above it all */}
      <div className="flex items-center justify-between p-3 sm:p-4 border-b border-[var(--border-subtle)]">
        {!isCollapsed && (
          <span className="font-display text-lg font-extrabold pr-brand-gradient tracking-tight">
            PixelRush
          </span>
        )}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer mx-auto transition-colors"
          title={isCollapsed ? 'Show Sidebar' : 'Put Away Sidebar'}
        >
          {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto p-2 sm:p-3 space-y-1.5 scrollbar-none">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeSection === item.id ||
            (item.id === 'all' && (activeSection === 'favorites' || activeSection === 'recent'));

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center ${
                isCollapsed ? 'justify-center px-2' : 'gap-3 px-3.5'
              } rounded-xl py-2.5 text-xs font-bold transition-all cursor-pointer ${
                isActive
                  ? 'pr-glow-btn shadow-md'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/60'
              }`}
              title={isCollapsed ? item.label : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!isCollapsed && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* User profile footer info */}
      {user && !isCollapsed && (
        <div className="p-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 m-3 rounded-xl flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 truncate">
            <div className="h-8 w-8 rounded-full bg-[var(--accent-primary)] flex items-center justify-center text-white font-bold text-xs shrink-0">
              {user.username.slice(0, 2).toUpperCase()}
            </div>
            <div className="truncate">
              <div className="text-xs font-bold text-[var(--text-primary)] truncate">{user.username}</div>
              <div className="text-[10px] text-[var(--accent-secondary)] capitalize">{user.role}</div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
