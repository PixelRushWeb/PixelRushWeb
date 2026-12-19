import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Bug,
  Coins,
  Crown,
  Database,
  Download,
  Flag,
  Gamepad2,
  LifeBuoy,
  MessageSquare,
  ShieldAlert,
  Trophy,
} from 'lucide-react';
import type {
  BackupRecord,
  BanAppeal,
  BugEntry,
  CustomRank,
  CustomSoundSubmission,
  FeatureFlags,
  PromoCode,
  PublicUser,
  ReportEntry,
  SecurityAlert,
  StaffRecord,
  SupportTicket,
  Tournament,
  WarningEntry,
} from '../types';
import { DEPARTMENTS } from '../utils/pixelrushLogic';

interface StaffCommandCenterProps {
  user: PublicUser;
  token: string;
  users: PublicUser[];
}

type CmdTab = 'overview' | 'moderation' | 'tickets' | 'economy' | 'staffhub' | 'dev' | 'owner';

interface OverviewPayload {
  stats: Record<string, number | string | null>;
  warnings: WarningEntry[];
  reports: ReportEntry[];
  appeals: BanAppeal[];
  tickets: SupportTicket[];
  staffChat: Array<{ id: string; author: string; role: string; content: string; createdAt: string }>;
  staffRecords: StaffRecord[];
  customRanks: CustomRank[];
  promoCodes: PromoCode[];
  features: FeatureFlags;
  bugs: BugEntry[];
  customSounds: CustomSoundSubmission[];
  backups: BackupRecord[];
  securityAlerts: SecurityAlert[];
  permissionHistory: Array<{ id: string; actor: string; target: string; detail: string; createdAt: string }>;
  automationLog: Array<{ id: string; rule: string; detail: string; createdAt: string }>;
  tournaments: Tournament[];
}

export function StaffCommandCenter({ user, token, users }: StaffCommandCenterProps) {
  const [tab, setTab] = useState<CmdTab>('overview');
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [msg, setMsg] = useState('');

  // Form states
  const [warnUserId, setWarnUserId] = useState('');
  const [warnReason, setWarnReason] = useState('');
  const [coinUser, setCoinUser] = useState('');
  const [coinDelta, setCoinDelta] = useState('100');
  const [coinReason, setCoinReason] = useState('Staff holiday gift');
  const [promoCode, setPromoCode] = useState('');
  const [promoCoins, setPromoCoins] = useState('100');
  const [gameTitle, setGameTitle] = useState('');
  const [gameSrc, setGameSrc] = useState('/games/');
  const [gameCat, setGameCat] = useState('Arcade');
  const [staffMsgDraft, setStaffMsgDraft] = useState('');
  const [recKind, setRecKind] = useState<StaffRecord['kind']>('task');
  const [recTitle, setRecTitle] = useState('');
  const [recDetail, setRecDetail] = useState('');
  const [bugTitle, setBugTitle] = useState('');
  const [tourneyTitle, setTourneyTitle] = useState('');
  const [tourneyGame, setTourneyGame] = useState('Build Duel 1v1');
  const [rankName, setRankName] = useState('');
  const [rankColor, setRankColor] = useState('#f59e0b');
  const [ticketReplies, setTicketReplies] = useState<Record<string, string>>({});
  const [ticketInternal, setTicketInternal] = useState<Record<string, boolean>>({});
  const [confirmAction, setConfirmAction] = useState<string | null>(null);

  const isOwner = user.role === 'owner';
  const isAdminPlus = user.role === 'owner' || user.role === 'admin';
  const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` };

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/extended-overview', { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) setData(await res.json());
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const toast = (m: string) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 3500);
  };

  if (!data) {
    return <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 text-sm text-[var(--text-muted)]">Loading Command Center…</div>;
  }

  return (
    <div className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] pb-4">
        <div>
          <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">
            PixelRush Command Console
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Moderation, Support Tickets, Economy, Staff Hub, Developer Tools &amp; Owner Controls.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {([
            { id: 'overview', label: 'Analytics & Auto', icon: Activity },
            { id: 'moderation', label: 'Warnings & Reports', icon: Flag },
            { id: 'tickets', label: 'Tickets & Apps', icon: LifeBuoy },
            { id: 'economy', label: 'Coins & Content', icon: Coins },
            { id: 'staffhub', label: 'Staff Hub', icon: MessageSquare },
            { id: 'dev', label: 'Dev Tools', icon: Bug },
            ...(isOwner ? [{ id: 'owner' as const, label: 'Owner Console', icon: Crown }] : []),
          ] as Array<{ id: CmdTab; label: string; icon: typeof Activity }>).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === t.id ? 'pr-glow-btn' : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {msg && <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-200">{msg}</div>}

      {tab === 'overview' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Total Users', data.stats.totalUsers],
              ['Online Now', data.stats.onlineUsers],
              ['Open Tickets', data.stats.openTickets],
              ['Open Reports', data.stats.openReports],
              ['Pending Appeals', data.stats.pendingAppeals],
              ['Total RushCoins', data.stats.totalCoins],
              ['Forum Posts', data.stats.totalForumPosts],
              ['Game Reviews', data.stats.totalReviews],
            ].map(([label, val]) => (
              <div key={String(label)} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div className="text-[11px] text-[var(--text-muted)]">{label}</div>
                <div className="font-display text-2xl font-extrabold text-[var(--text-primary)]">{val}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="text-xs font-bold text-[var(--text-primary)] mb-2">Smart Automation Activity</div>
            <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
              {data.automationLog.map((a) => (
                <div key={a.id} className="flex justify-between gap-3">
                  <span><strong className="text-amber-300">{a.rule}:</strong> <span className="text-[var(--text-secondary)]">{a.detail}</span></span>
                  <span className="text-[10px] text-[var(--text-muted)] shrink-0">{new Date(a.createdAt).toLocaleTimeString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'moderation' && (
        <div className="space-y-5">
          {/* Issue Warning */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/warn', {
                method: 'POST',
                headers,
                body: JSON.stringify({ userId: warnUserId, reason: warnReason }),
              });
              const d = await res.json();
              toast(res.ok ? `Warning ${d.warning.caseNumber} issued.` : d.error || 'Error');
              if (res.ok) { setWarnReason(''); load(); }
            }}
            className="grid grid-cols-1 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:grid-cols-12"
          >
            <select value={warnUserId} onChange={(e) => setWarnUserId(e.target.value)} className="sm:col-span-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]">
              <option value="">Select player to warn…</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.username}</option>)}
            </select>
            <input type="text" value={warnReason} onChange={(e) => setWarnReason(e.target.value)} placeholder="Warning reason…" className="sm:col-span-7 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-xs text-[var(--text-primary)]" />
            <button type="submit" className="sm:col-span-2 pr-glow-btn rounded-lg py-2 text-xs font-bold cursor-pointer">Issue Warning</button>
          </form>

          {/* Live Reports Queue */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Live Reports Queue ({data.reports.length})</h3>
            {data.reports.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No open reports.</p>
            ) : (
              data.reports.map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
                  <div>
                    <span className="font-mono text-amber-300">{r.caseNumber}</span> · <strong>{r.targetType}:{r.targetRef}</strong> — {r.reason}
                    <div className="text-[11px] text-[var(--text-muted)]">By {r.reporter} · Status: {r.status} · Assigned: {r.assignedTo || 'Unassigned'}</div>
                  </div>
                  <div className="flex gap-1.5">
                    {(['Investigating', 'Resolved', 'Dismissed'] as const).map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={async () => {
                          await fetch(`/api/admin/reports/${r.id}`, { method: 'POST', headers, body: JSON.stringify({ status: s }) });
                          load();
                        }}
                        className="rounded border border-[var(--border-subtle)] px-2 py-1 text-[11px] cursor-pointer hover:border-[var(--accent-primary)]"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Warnings & Ban Appeals */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2">
              <h3 className="text-xs font-bold text-[var(--text-primary)]">Warning History ({data.warnings.length})</h3>
              <div className="max-h-40 overflow-y-auto space-y-1.5 text-xs">
                {data.warnings.map((w) => (
                  <div key={w.id}><span className="font-mono text-amber-300">{w.caseNumber}</span> <strong>{w.targetUsername}</strong>: {w.reason}</div>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2">
              <h3 className="text-xs font-bold text-[var(--text-primary)]">Ban Appeals ({data.appeals.length})</h3>
              {data.appeals.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-2 text-xs">
                  <span><strong>{a.username}</strong> ({a.status}): {a.reason.slice(0, 60)}</span>
                  {isAdminPlus && (
                    <div className="flex gap-1">
                      <button type="button" onClick={async () => { await fetch(`/api/admin/appeals/${a.id}`, { method: 'POST', headers, body: JSON.stringify({ status: 'Approved' }) }); load(); }} className="rounded bg-emerald-600 px-2 py-0.5 text-[10px] text-white cursor-pointer">Approve</button>
                      <button type="button" onClick={async () => { await fetch(`/api/admin/appeals/${a.id}`, { method: 'POST', headers, body: JSON.stringify({ status: 'Denied' }) }); load(); }} className="rounded bg-rose-600 px-2 py-0.5 text-[10px] text-white cursor-pointer">Deny</button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'tickets' && (
        <div className="space-y-3">
          {data.tickets.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">No support tickets or staff applications yet.</p>
          ) : (
            data.tickets.map((t) => (
              <div key={t.id} className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2">
                <div className="flex flex-wrap justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono text-amber-300">{t.ticketCode} · {t.category} · {t.priority} · {t.status}</div>
                    <div className="text-sm font-bold text-[var(--text-primary)]">{t.subject} <span className="text-xs font-normal text-[var(--text-muted)]">by {t.creator}</span></div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await fetch(`/api/tickets/${t.id}/status`, { method: 'POST', headers, body: JSON.stringify({ status: t.status === 'Closed' ? 'Open' : 'Closed' }) });
                      load();
                    }}
                    className="rounded border border-[var(--border-subtle)] px-2.5 py-1 text-xs cursor-pointer"
                  >
                    {t.status === 'Closed' ? 'Reopen' : 'Close'}
                  </button>
                </div>
                <div className="max-h-32 overflow-y-auto space-y-1 text-xs text-[var(--text-secondary)]">
                  {t.messages.map((m) => (
                    <div key={m.id} className={m.internal ? 'text-amber-300' : ''}>
                      <strong>{m.author}{m.internal ? ' [Internal]' : ''}:</strong> {m.content}
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    value={ticketReplies[t.id] || ''}
                    onChange={(e) => setTicketReplies((p) => ({ ...p, [t.id]: e.target.value }))}
                    placeholder="Reply or add internal note…"
                    className="flex-1 min-w-[180px] rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                  />
                  <label className="inline-flex items-center gap-1 text-[11px] text-amber-300">
                    <input type="checkbox" checked={Boolean(ticketInternal[t.id])} onChange={(e) => setTicketInternal((p) => ({ ...p, [t.id]: e.target.checked }))} />
                    Internal note
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      const content = (ticketReplies[t.id] || '').trim();
                      if (!content) return;
                      await fetch(`/api/tickets/${t.id}/reply`, {
                        method: 'POST',
                        headers,
                        body: JSON.stringify({ content, internal: Boolean(ticketInternal[t.id]) }),
                      });
                      setTicketReplies((p) => ({ ...p, [t.id]: '' }));
                      load();
                    }}
                    className="pr-glow-btn rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer"
                  >
                    Send
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'economy' && isAdminPlus && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/coins', {
                method: 'POST',
                headers,
                body: JSON.stringify({ username: coinUser, delta: Number(coinDelta), reason: coinReason }),
              });
              const d = await res.json();
              toast(res.ok ? `Updated ${coinUser} balance to ${d.balance} RC` : d.error || 'Error');
              if (res.ok) load();
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2.5"
          >
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-300"><Coins className="h-4 w-4" /> Grant / Adjust RushCoins</div>
            <input type="text" value={coinUser} onChange={(e) => setCoinUser(e.target.value)} placeholder="Username" className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]" />
            <input type="number" value={coinDelta} onChange={(e) => setCoinDelta(e.target.value)} placeholder="Amount (negative to deduct)" className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]" />
            <input type="text" value={coinReason} onChange={(e) => setCoinReason(e.target.value)} placeholder="Reason" className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]" />
            <button type="submit" className="pr-glow-btn w-full rounded-lg py-2 text-xs font-bold cursor-pointer">Apply Coin Change</button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/promos', {
                method: 'POST',
                headers,
                body: JSON.stringify({ code: promoCode, coins: Number(promoCoins) }),
              });
              const d = await res.json();
              toast(res.ok ? `Promo ${d.promo.code} created!` : d.error || 'Error');
              if (res.ok) { setPromoCode(''); load(); }
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2.5"
          >
            <div className="text-sm font-bold text-[var(--text-primary)]">Create Promo Code</div>
            <input type="text" value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="CODE (e.g. HOLIDAY250)" className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs uppercase text-[var(--text-primary)]" />
            <input type="number" value={promoCoins} onChange={(e) => setPromoCoins(e.target.value)} placeholder="Coins value" className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]" />
            <button type="submit" className="pr-glow-btn w-full rounded-lg py-2 text-xs font-bold cursor-pointer">Create Code</button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/games', {
                method: 'POST',
                headers,
                body: JSON.stringify({ title: gameTitle, src: gameSrc, category: gameCat }),
              });
              const d = await res.json();
              toast(res.ok ? `Added game "${d.game.title}" to games.json!` : d.error || 'Error');
              if (res.ok) { setGameTitle(''); setGameSrc('/games/'); }
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2.5"
          >
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]"><Gamepad2 className="h-4 w-4" /> Game Manager</div>
            <input type="text" value={gameTitle} onChange={(e) => setGameTitle(e.target.value)} placeholder="Game Title" className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]" />
            <input type="text" value={gameSrc} onChange={(e) => setGameSrc(e.target.value)} placeholder="/games/my-game.html or https://..." className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-xs text-[var(--text-primary)]" />
            <select value={gameCat} onChange={(e) => setGameCat(e.target.value)} className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]">
              <option>Arcade</option><option>Puzzle</option><option>Classic</option><option>Skill</option>
            </select>
            <button type="submit" className="pr-glow-btn w-full rounded-lg py-2 text-xs font-bold cursor-pointer">Add Game to Catalog</button>
          </form>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const res = await fetch('/api/admin/tournaments', {
                method: 'POST',
                headers,
                body: JSON.stringify({ title: tourneyTitle, gameTitle: tourneyGame, prizeCoins: 300 }),
              });
              toast(res.ok ? 'Tournament created!' : 'Error');
              if (res.ok) { setTourneyTitle(''); load(); }
            }}
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2.5"
          >
            <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]"><Trophy className="h-4 w-4 text-amber-400" /> Create Tournament</div>
            <input type="text" value={tourneyTitle} onChange={(e) => setTourneyTitle(e.target.value)} placeholder="Tournament Name" className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]" />
            <input type="text" value={tourneyGame} onChange={(e) => setTourneyGame(e.target.value)} placeholder="Game Title" className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]" />
            <button type="submit" className="pr-glow-btn w-full rounded-lg py-2 text-xs font-bold cursor-pointer">Launch Tournament</button>
          </form>
        </div>
      )}

      {tab === 'staffhub' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Private Staff Chat */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 flex flex-col gap-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Private Staff Chat</h3>
            <div className="max-h-60 overflow-y-auto space-y-2 text-xs flex-1">
              {data.staffChat.map((m) => (
                <div key={m.id}>
                  <strong className="text-amber-300">{m.author}</strong> <span className="text-[10px] text-[var(--text-muted)]">({m.role})</span>: {m.content}
                </div>
              ))}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!staffMsgDraft.trim()) return;
                await fetch('/api/admin/staff-chat', { method: 'POST', headers, body: JSON.stringify({ content: staffMsgDraft }) });
                setStaffMsgDraft('');
                load();
              }}
              className="flex gap-2"
            >
              <input type="text" value={staffMsgDraft} onChange={(e) => setStaffMsgDraft(e.target.value)} placeholder="Message staff channel…" className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs text-[var(--text-primary)]" />
              <button type="submit" className="pr-glow-btn rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer">Send</button>
            </form>
          </div>

          {/* Staff Records (Forums, Shifts, Leave, Promotions, Training, Tasks, Reviews, Awards) */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
            <h3 className="text-sm font-bold text-[var(--text-primary)]">Staff Hub Records</h3>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!recTitle.trim()) return;
                await fetch('/api/admin/staff-records', {
                  method: 'POST',
                  headers,
                  body: JSON.stringify({ kind: recKind, title: recTitle, detail: recDetail }),
                });
                setRecTitle('');
                setRecDetail('');
                load();
              }}
              className="space-y-2"
            >
              <div className="grid grid-cols-2 gap-2">
                <select value={recKind} onChange={(e) => setRecKind(e.target.value as StaffRecord['kind'])} className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2 py-1.5 text-xs text-[var(--text-primary)]">
                  <option value="task">Task Assignment</option>
                  <option value="announcement">Staff Announcement</option>
                  <option value="forum">Private Staff Forum</option>
                  <option value="calendar">Calendar Event</option>
                  <option value="shift">Shift Schedule</option>
                  <option value="leave">Leave Request</option>
                  <option value="promotion">Promotion Request</option>
                  <option value="training">Training / Handbook</option>
                  <option value="meeting">Meeting Notes</option>
                  <option value="review">Performance Review</option>
                  <option value="award">Recognition Award</option>
                  <option value="disciplinary">Disciplinary Record</option>
                </select>
                <input type="text" value={recTitle} onChange={(e) => setRecTitle(e.target.value)} placeholder="Title…" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]" />
              </div>
              <div className="flex gap-2">
                <input type="text" value={recDetail} onChange={(e) => setRecDetail(e.target.value)} placeholder="Details…" className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]" />
                <button type="submit" className="pr-glow-btn rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer">Post</button>
              </div>
            </form>

            <div className="max-h-48 overflow-y-auto space-y-1.5 text-xs">
              {data.staffRecords.map((rec) => (
                <div key={rec.id} className="rounded-lg bg-[var(--bg-surface)] px-3 py-2">
                  <div className="font-bold text-[var(--text-primary)]">
                    <span className="text-amber-300 uppercase text-[10px] mr-1.5">{rec.kind}</span>
                    {rec.title}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{rec.detail} · by {rec.author}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'dev' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"><div className="text-[11px] text-[var(--text-muted)]">Uptime</div><div className="font-mono text-lg font-bold">{data.stats.uptimeSeconds}s</div></div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"><div className="text-[11px] text-[var(--text-muted)]">Memory (RSS)</div><div className="font-mono text-lg font-bold">{data.stats.memoryMb} MB</div></div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"><div className="text-[11px] text-[var(--text-muted)]">Active Sessions</div><div className="font-mono text-lg font-bold">{data.stats.activeSessions}</div></div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3"><div className="text-[11px] text-[var(--text-muted)]">DB Health</div><div className="font-mono text-lg font-bold text-emerald-400">{data.stats.lastError ? 'WARN' : 'OK'}</div></div>
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!bugTitle.trim()) return;
              await fetch('/api/admin/bugs', { method: 'POST', headers, body: JSON.stringify({ title: bugTitle }) });
              setBugTitle('');
              load();
            }}
            className="flex gap-2"
          >
            <input type="text" value={bugTitle} onChange={(e) => setBugTitle(e.target.value)} placeholder="Log a bug or issue…" className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-xs text-[var(--text-primary)]" />
            <button type="submit" className="pr-glow-btn rounded-lg px-4 py-2 text-xs font-bold cursor-pointer">Track Bug</button>
          </form>

          <div className="space-y-1.5 text-xs">
            {data.bugs.map((b) => (
              <div key={b.id} className="rounded-lg bg-[var(--bg-canvas)] px-3 py-2 flex justify-between">
                <span><strong>{b.title}</strong> ({b.severity})</span>
                <span className="text-[var(--text-muted)]">{b.status}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'owner' && isOwner && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
            <span className="inline-flex items-center gap-1.5 font-bold"><Crown className="h-4 w-4" /> PixelRush Owner Console</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction('backup')}
                className="inline-flex items-center gap-1 rounded bg-amber-500 px-3 py-1 font-bold text-black cursor-pointer"
              >
                <Database className="h-3.5 w-3.5" /> Create Backup
              </button>
              <a
                href="/api/owner/export"
                onClick={(e) => {
                  e.preventDefault();
                  fetch('/api/owner/export', { headers: { Authorization: `Bearer ${token}` } })
                    .then((r) => r.blob())
                    .then((b) => {
                      const url = URL.createObjectURL(b);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'pixelrush-analytics.json';
                      a.click();
                      URL.revokeObjectURL(url);
                    });
                }}
                className="inline-flex items-center gap-1 rounded border border-amber-400/50 px-3 py-1 font-bold text-amber-200 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" /> Export Analytics
              </a>
            </div>
          </div>

          {confirmAction === 'backup' && (
            <div className="flex items-center justify-between rounded-xl border border-rose-500/50 bg-rose-500/10 px-4 py-3 text-xs">
              <span>Confirm creating a full server snapshot backup?</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await fetch('/api/owner/backup', { method: 'POST', headers });
                    const d = await res.json();
                    toast(res.ok ? `Backup saved: ${d.backup.filename}` : 'Backup failed');
                    setConfirmAction(null);
                    load();
                  }}
                  className="rounded bg-emerald-600 px-3 py-1 font-bold text-white cursor-pointer"
                >
                  Confirm
                </button>
                <button type="button" onClick={() => setConfirmAction(null)} className="rounded bg-[var(--bg-elevated)] px-3 py-1 cursor-pointer">Cancel</button>
              </div>
            </div>
          )}

          {/* Feature Flags */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
            <div className="text-xs font-bold text-[var(--text-primary)] mb-3">Site Feature Controls</div>
            <div className="flex flex-wrap gap-2">
              {(Object.keys(data.features) as Array<keyof FeatureFlags>).map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={async () => {
                    await fetch('/api/owner/features', {
                      method: 'PATCH',
                      headers,
                      body: JSON.stringify({ features: { [k]: !data.features[k] } }),
                    });
                    load();
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                    data.features[k]
                      ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                      : 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                  }`}
                >
                  {k}: {data.features[k] ? 'ON' : 'OFF'}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Staff Ranks & Departments */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!rankName.trim()) return;
                await fetch('/api/owner/ranks', {
                  method: 'POST',
                  headers,
                  body: JSON.stringify({ name: rankName, color: rankColor, permissions: ['tickets', 'warnings'] }),
                });
                setRankName('');
                toast('Custom staff rank created!');
                load();
              }}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2"
            >
              <div className="text-xs font-bold text-[var(--text-primary)]">Custom Staff Ranks ({data.customRanks.length})</div>
              <div className="flex gap-2">
                <input type="text" value={rankName} onChange={(e) => setRankName(e.target.value)} placeholder="Rank name" className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs text-[var(--text-primary)]" />
                <input type="color" value={rankColor} onChange={(e) => setRankColor(e.target.value)} className="h-8 w-10 rounded cursor-pointer" />
                <button type="submit" className="pr-glow-btn rounded-lg px-3 text-xs font-bold cursor-pointer">Create</button>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {data.customRanks.map((r) => (
                  <span key={r.id} className="rounded px-2 py-0.5 text-[11px] font-bold" style={{ backgroundColor: `${r.color}25`, color: r.color }}>{r.name}</span>
                ))}
              </div>
            </form>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-300"><ShieldAlert className="h-4 w-4" /> Security Alerts ({data.securityAlerts.length})</div>
              <div className="max-h-28 overflow-y-auto space-y-1 text-xs text-[var(--text-secondary)]">
                {data.securityAlerts.length === 0 ? <p className="text-[var(--text-muted)]">No security alerts.</p> : data.securityAlerts.map((a) => (
                  <div key={a.id}>{a.message}</div>
                ))}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] pt-1">Departments: {DEPARTMENTS.join(' · ')}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
