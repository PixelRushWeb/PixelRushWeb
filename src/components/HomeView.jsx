import { Bell, Flame, Gift, Shield, Sparkles, Trophy, Tv, Zap } from 'lucide-react';

const UPDATES = [
  {
    version: 'v3.2.0 (Holiday Edition)',
    date: 'December 2026',
    tag: 'Major Update',
    summary: 'Left collapsible sidebar navigation, dedicated Home updates tab, Owner Panel with Staff Application reviewer, and the rebuilt PixelRush Cinema free movie library.',
    highlights: [
      'Collapsible Left Sidebar with instant toggle button to show or put away.',
      'New Home updates & announcements feed with changelogs and patch notes.',
      'Owner Panel & Dev Tools for managing server settings, backups, and security alerts.',
      'Staff Application system where players can apply for Moderator and owners can Accept/Deny with instant DM notifications and auto-promotion.',
      'Rebuilt PixelRush Cinema with verified public-domain classics, Internet Archive & Wikimedia Commons integration, built-in HTML5 player, watchlists, and staff library tools.',
    ],
  },
  {
    version: 'v3.1.0',
    date: 'December 2026',
    tag: 'Feature Release',
    summary: 'XP & Levels progression hub, daily login streaks, RushCoins economy shop, and avatar customization.',
    highlights: [
      'Play any built-in arcade game to earn XP and level up.',
      'RushCoins daily login streak rewards and challenges.',
      'Avatar frames, name colors, and profile badge collector shop.',
    ],
  },
  {
    version: 'v3.0.0',
    date: 'November 2026',
    tag: 'Arcade Evolution',
    summary: 'Real-time WebSocket chat rooms, DMs, VIP SoundboardMax, and AI support assistant.',
    highlights: [
      'Multiplayer chat rooms with password protection and custom tags.',
      'VIP SoundboardMax with interactive synthesis and embed audio.',
      'Gemini AI support assistant and holiday snowfall atmosphere.',
    ],
  },
];

export function HomeView({ onSelectSection, user, onOpenAuth }) {
  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-8 animate-fadeIn">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-[var(--border-subtle)] bg-gradient-to-r from-[var(--bg-surface)] via-[var(--bg-elevated)] to-[var(--bg-surface)] p-6 sm:p-10 shadow-2xl">
        <div className="absolute top-0 right-0 -mt-8 -mr-8 h-48 w-48 rounded-full bg-[var(--accent-primary)]/15 blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-secondary)]/40 bg-[var(--accent-secondary)]/10 px-3 py-1 text-xs font-bold text-[var(--accent-secondary)]">
            <Sparkles className="h-3.5 w-3.5" /> Welcome to PixelRush Holiday Edition
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Unblocked Arcade, Chat &amp; Media Hub
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
            Discover unblocked games, stream verified free films in PixelRush Cinema, chat live with friends, collect RushCoins, and climb the global XP leaderboard.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onSelectSection('all')}
              className="pr-glow-btn inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-bold shadow-lg cursor-pointer transition-transform hover:scale-105"
            >
              <Flame className="h-4 w-4" /> Browse Games
            </button>
            <button
              type="button"
              onClick={() => onSelectSection('movies')}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-5 py-3.5 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <Tv className="h-4 w-4" /> Stream Movies
            </button>
            {!user && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-5 py-3.5 text-sm font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
              >
                <Gift className="h-4 w-4" /> Sign In / Claim Bonus
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Quick Navigation Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { title: 'Arcade Games', desc: 'Play 30+ unblocked iframe & HTML5 games.', icon: Flame, section: 'all', color: 'text-rose-500' },
          { title: 'PixelRush Cinema', desc: 'Free public-domain films, discovery & player.', icon: Tv, section: 'movies', color: 'text-amber-500' },
          { title: 'XP & RushCoins', desc: 'Level up and shop custom avatar frames.', icon: Trophy, section: 'xp', color: 'text-emerald-400' },
          { title: 'Apply for Staff', desc: 'Submit moderator applications for review.', icon: Shield, section: 'apply-staff', color: 'text-sky-400' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.title}
              type="button"
              onClick={() => onSelectSection(card.section)}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 text-left hover:border-[var(--accent-primary)] transition-all hover:-translate-y-1 cursor-pointer shadow-md"
            >
              <div>
                <Icon className={`h-6 w-6 ${card.color} mb-3`} />
                <h3 className="font-display text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-secondary)] transition-colors">
                  {card.title}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{card.desc}</p>
              </div>
              <div className="mt-4 text-xs font-semibold text-[var(--accent-primary)] flex items-center gap-1">
                Open section →
              </div>
            </button>
          );
        })}
      </div>

      {/* Updates & Patch Notes Feed */}
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center gap-2">
            <Bell className="h-5 w-5 text-[var(--accent-secondary)]" />
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Updates &amp; Patch Notes</h2>
          </div>
          <span className="rounded-full bg-[var(--accent-primary)]/10 px-3 py-1 text-xs font-bold text-[var(--accent-secondary)] border border-[var(--accent-primary)]/20">
            Latest: v3.2.0
          </span>
        </div>

        <div className="space-y-6">
          {UPDATES.map((update) => (
            <div key={update.version} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-display text-base font-bold text-[var(--text-primary)]">{update.version}</span>
                  <span className="rounded-md bg-[var(--accent-primary)] px-2 py-0.5 text-[10px] font-bold text-white">{update.tag}</span>
                </div>
                <span className="text-xs text-[var(--text-muted)] font-medium">{update.date}</span>
              </div>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">{update.summary}</p>
              <ul className="space-y-1.5 pt-1">
                {update.highlights.map((h, i) => (
                  <li key={i} className="flex items-start gap-2 text-xs text-[var(--text-primary)]">
                    <span className="text-[var(--accent-secondary)] mt-0.5 font-bold">›</span> {h}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
