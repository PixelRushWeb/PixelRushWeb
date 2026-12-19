import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Heart,
  LifeBuoy,
  MessageSquare,
  Plus,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type { ForumPost, PublicUser, SupportTicket, TicketCategory } from '../types';
import { DEPARTMENTS, TICKET_CATEGORIES } from '../utils/pixelrushLogic';

interface CommunityViewProps {
  user: PublicUser | null;
  token: string | null;
  onOpenAuth: () => void;
}

type CommunityTab = 'forums' | 'tickets' | 'apply';

export function CommunityView({ user, token, onOpenAuth }: CommunityViewProps) {
  const [tab, setTab] = useState<CommunityTab>('forums');
  const [posts, setPosts] = useState<ForumPost[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Forum form
  const [postCat, setPostCat] = useState<ForumPost['category']>('Discussion');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [pollLines, setPollLines] = useState('Build Duel 1v1\nSpike Dash\nWord Blitz');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  // Ticket form
  const [tkCat, setTkCat] = useState<TicketCategory>('General Support');
  const [tkPriority, setTkPriority] = useState<SupportTicket['priority']>('Normal');
  const [tkSubject, setTkSubject] = useState('');
  const [tkBody, setTkBody] = useState('');
  const [tkReplies, setTkReplies] = useState<Record<string, string>>({});

  // Ban appeal form
  const [appealUser, setAppealUser] = useState(user?.username || '');
  const [appealReason, setAppealReason] = useState('');

  // Staff app form
  const [appDept, setAppDept] = useState<string>(DEPARTMENTS[0]);
  const [appExp, setAppExp] = useState('');
  const [appWhy, setAppWhy] = useState('');
  const [appHours, setAppHours] = useState('5-10 hrs/week');

  const notify = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 4000);
  };

  const loadData = useCallback(async () => {
    try {
      const fRes = await fetch('/api/forums');
      if (fRes.ok) setPosts((await fRes.json()).posts || []);
      if (token) {
        const tRes = await fetch('/api/tickets/mine', { headers: { Authorization: `Bearer ${token}` } });
        if (tRes.ok) setTickets((await tRes.json()).tickets || []);
      }
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) { onOpenAuth(); return; }
    const pollOptions =
      postCat === 'Poll'
        ? pollLines.split('\n').map((s) => s.trim()).filter(Boolean)
        : undefined;
    const res = await fetch('/api/forums', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ category: postCat, title: postTitle, content: postContent, pollOptions }),
    });
    const data = await res.json();
    if (res.ok && data.post) {
      setPosts((prev) => [data.post, ...prev]);
      setPostTitle('');
      setPostContent('');
      notify('Post published! +20 XP awarded.');
    } else {
      notify(data.error || 'Could not create post.');
    }
  };

  const handleLikePost = async (id: string) => {
    if (!token) { onOpenAuth(); return; }
    const res = await fetch(`/api/forums/${id}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const d = await res.json();
      setPosts((prev) => prev.map((p) => (p.id === id ? d.post : p)));
    }
  };

  const handleVote = async (postId: string, optionId: string) => {
    if (!token) { onOpenAuth(); return; }
    const res = await fetch(`/api/forums/${postId}/vote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ optionId }),
    });
    if (res.ok) {
      const d = await res.json();
      setPosts((prev) => prev.map((p) => (p.id === postId ? d.post : p)));
      notify('Vote recorded!');
    }
  };

  const handleComment = async (postId: string) => {
    if (!token) { onOpenAuth(); return; }
    const content = (commentDrafts[postId] || '').trim();
    if (!content) return;
    const res = await fetch(`/api/forums/${postId}/comment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ content }),
    });
    if (res.ok) {
      const d = await res.json();
      setPosts((prev) => prev.map((p) => (p.id === postId ? d.post : p)));
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) { onOpenAuth(); return; }
    const res = await fetch('/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ category: tkCat, priority: tkPriority, subject: tkSubject, message: tkBody }),
    });
    const data = await res.json();
    if (res.ok && data.ticket) {
      setTickets((prev) => [data.ticket, ...prev]);
      setTkSubject('');
      setTkBody('');
      notify(`Ticket ${data.ticket.ticketCode} opened & auto-assigned!`);
    } else {
      notify(data.error || 'Could not create ticket.');
    }
  };

  const handleTicketReply = async (ticketId: string) => {
    if (!token) return;
    const content = (tkReplies[ticketId] || '').trim();
    if (!content) return;
    const res = await fetch(`/api/tickets/${ticketId}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ content }),
    });
    if (res.ok) {
      const d = await res.json();
      setTickets((prev) => prev.map((t) => (t.id === ticketId ? d.ticket : t)));
      setTkReplies((prev) => ({ ...prev, [ticketId]: '' }));
    }
  };

  const handleToggleTicketStatus = async (ticket: SupportTicket) => {
    if (!token) return;
    const next = ticket.status === 'Closed' ? 'Open' : 'Closed';
    const res = await fetch(`/api/tickets/${ticket.id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status: next }),
    });
    if (res.ok) {
      const d = await res.json();
      setTickets((prev) => prev.map((t) => (t.id === ticket.id ? d.ticket : t)));
    }
  };

  const handleSubmitAppeal = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/appeals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: appealUser, reason: appealReason }),
    });
    const d = await res.json();
    if (res.ok) {
      setAppealReason('');
      notify(`Ban appeal ${d.appeal.caseNumber} submitted for Admin review.`);
    } else {
      notify(d.error || 'Could not submit appeal.');
    }
  };

  const handleStaffApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) { onOpenAuth(); return; }
    const message = `Department: ${appDept}\nAvailability: ${appHours}\n\nPrior Experience:\n${appExp}\n\nWhy PixelRush:\n${appWhy}`;
    const res = await fetch('/api/tickets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        category: 'Staff Applications',
        priority: 'Normal',
        subject: `Staff Application — ${appDept} (${user?.username})`,
        message,
      }),
    });
    const d = await res.json();
    if (res.ok && d.ticket) {
      setAppExp('');
      setAppWhy('');
      notify(`Application ${d.ticket.ticketCode} sent to the Staff Team!`);
      loadData();
    } else {
      notify(d.error || 'Could not submit application.');
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Community Hub
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Post on the forums, vote in community polls, open support tickets, or apply to join the PixelRush staff team.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1 shrink-0">
          {(
            [
              { id: 'forums', label: 'Forums & Polls', icon: MessageSquare },
              { id: 'tickets', label: 'Support Center', icon: LifeBuoy },
              { id: 'apply', label: 'Apply for Staff', icon: ShieldCheck },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer ${
                  tab === item.id ? 'pr-glow-btn' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {statusMsg && (
        <div role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
          {statusMsg}
        </div>
      )}

      {tab === 'forums' && (
        <div className="space-y-6">
          <form onSubmit={handleCreatePost} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Create Post or Poll</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <select
                value={postCat}
                onChange={(e) => setPostCat(e.target.value as ForumPost['category'])}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="Discussion">Discussion</option>
                <option value="Game Recommendation">Game Recommendation</option>
                <option value="Poll">Community Poll</option>
                <option value="Showcase">Showcase</option>
              </select>
              <input
                type="text"
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="Post title"
                className="sm:col-span-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
            </div>
            <textarea
              value={postContent}
              onChange={(e) => setPostContent(e.target.value)}
              rows={3}
              placeholder="Share thoughts, recommend a game, or ask the community..."
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
            {postCat === 'Poll' && (
              <textarea
                value={pollLines}
                onChange={(e) => setPollLines(e.target.value)}
                rows={3}
                placeholder="One poll option per line"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-xs font-mono text-[var(--text-primary)]"
              />
            )}
            <div className="flex justify-end">
              <button type="submit" className="pr-glow-btn inline-flex items-center gap-1.5 rounded-lg px-5 py-2 text-sm font-semibold cursor-pointer">
                <Plus className="h-4 w-4" aria-hidden="true" />
                {user ? 'Publish (+20 XP)' : 'Sign in to Post'}
              </button>
            </div>
          </form>

          <div className="space-y-4">
            {posts.map((post) => {
              const totalVotes = post.pollOptions
                ? post.pollOptions.reduce((sum, o) => sum + o.voterIds.length, 0)
                : 0;
              const liked = user ? post.likes.includes(user.id) : false;
              return (
                <article key={post.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-semibold text-[var(--accent-secondary)]">
                        {post.category} · by {post.author}
                      </div>
                      <h3 className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5">{post.title}</h3>
                    </div>
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {new Date(post.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="text-sm text-[var(--text-secondary)] whitespace-pre-wrap">{post.content}</p>

                  {post.pollOptions && post.pollOptions.length > 0 && (
                    <div className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)] mb-1">
                        <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
                        Live Poll ({totalVotes} votes)
                      </div>
                      {post.pollOptions.map((opt) => {
                        const pct = totalVotes > 0 ? Math.round((opt.voterIds.length / totalVotes) * 100) : 0;
                        const voted = user ? opt.voterIds.includes(user.id) : false;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleVote(post.id, opt.id)}
                            className={`relative w-full overflow-hidden rounded-lg border px-3 py-2 text-left text-xs font-semibold cursor-pointer ${
                              voted ? 'border-[var(--accent-secondary)]' : 'border-[var(--border-subtle)]'
                            }`}
                          >
                            <span
                              className="absolute inset-y-0 left-0 bg-[var(--accent-primary)]/25 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                            <span className="relative flex justify-between text-[var(--text-primary)]">
                              <span>{opt.label}</span>
                              <span>{pct}% ({opt.voterIds.length})</span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="flex items-center gap-4 border-t border-[var(--border-subtle)] pt-3">
                    <button
                      type="button"
                      onClick={() => handleLikePost(post.id)}
                      className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                        liked ? 'text-rose-400' : 'text-[var(--text-secondary)] hover:text-rose-400'
                      }`}
                    >
                      <Heart className={`h-3.5 w-3.5 ${liked ? 'fill-current' : ''}`} aria-hidden="true" />
                      {post.likes.length} Like{post.likes.length === 1 ? '' : 's'}
                    </button>
                    <span className="text-xs text-[var(--text-muted)]">
                      {post.comments.length} comment{post.comments.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  {post.comments.length > 0 && (
                    <div className="space-y-2 border-l-2 border-[var(--border-subtle)] pl-4">
                      {post.comments.map((c) => (
                        <div key={c.id} className="text-xs">
                          <span className="font-bold text-[var(--text-primary)]">{c.author}: </span>
                          <span className="text-[var(--text-secondary)]">{c.content}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {user && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={commentDrafts[post.id] || ''}
                        onChange={(e) => setCommentDrafts((p) => ({ ...p, [post.id]: e.target.value }))}
                        placeholder="Write a comment..."
                        className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                      />
                      <button
                        type="button"
                        onClick={() => handleComment(post.id)}
                        className="rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] cursor-pointer hover:bg-[var(--accent-primary)]/40"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'tickets' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-6">
            <form onSubmit={handleCreateTicket} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Open Support Ticket</h2>
              <select
                value={tkCat}
                onChange={(e) => setTkCat(e.target.value as TicketCategory)}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {TICKET_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={tkPriority}
                onChange={(e) => setTkPriority(e.target.value as SupportTicket['priority'])}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                <option value="Low">Low Priority</option>
                <option value="Normal">Normal Priority</option>
                <option value="High">High Priority</option>
                <option value="Urgent">Urgent</option>
              </select>
              <input
                type="text"
                value={tkSubject}
                onChange={(e) => setTkSubject(e.target.value)}
                placeholder="Subject summary"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <textarea
                value={tkBody}
                onChange={(e) => setTkBody(e.target.value)}
                rows={4}
                placeholder="Describe the issue or request..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
              />
              <button type="submit" className="pr-glow-btn w-full rounded-lg py-2.5 text-sm font-bold cursor-pointer">
                Submit Ticket
              </button>
            </form>

            <form onSubmit={handleSubmitAppeal} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
              <h2 className="font-display text-base font-bold text-[var(--text-primary)]">Ban Appeal Form</h2>
              <input
                type="text"
                value={appealUser}
                onChange={(e) => setAppealUser(e.target.value)}
                placeholder="Account username"
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <textarea
                value={appealReason}
                onChange={(e) => setAppealReason(e.target.value)}
                rows={3}
                placeholder="Explain why your ban should be reviewed..."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
              <button type="submit" className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2 text-xs font-bold text-[var(--text-primary)] cursor-pointer hover:border-[var(--accent-primary)]">
                Submit Ban Appeal
              </button>
            </form>
          </div>

          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">My Tickets</h2>
            {!user ? (
              <p className="text-sm text-[var(--text-muted)]">Sign in to open and track support tickets.</p>
            ) : tickets.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">You have no support tickets yet.</p>
            ) : (
              tickets.map((t) => (
                <div key={t.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono text-[var(--accent-secondary)]">
                        {t.ticketCode} · {t.category} · {t.priority}
                      </div>
                      <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{t.subject}</h3>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        Status: <strong className="text-[var(--text-primary)]">{t.status}</strong> · Assigned: {t.assignedTo || 'Unassigned'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleTicketStatus(t)}
                      className="rounded-lg border border-[var(--border-subtle)] px-3 py-1 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer"
                    >
                      {t.status === 'Closed' ? 'Reopen' : 'Close'}
                    </button>
                  </div>
                  <div className="space-y-2 rounded-xl bg-[var(--bg-canvas)] p-3 max-h-48 overflow-y-auto">
                    {t.messages.map((m) => (
                      <div key={m.id} className="text-xs">
                        <strong className="text-[var(--text-primary)]">{m.author}</strong>{' '}
                        <span className="text-[10px] text-[var(--text-muted)]">({m.authorRole})</span>:
                        <p className="text-[var(--text-secondary)] whitespace-pre-wrap mt-0.5">{m.content}</p>
                      </div>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tkReplies[t.id] || ''}
                      onChange={(e) => setTkReplies((p) => ({ ...p, [t.id]: e.target.value }))}
                      placeholder="Reply to ticket..."
                      className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs text-[var(--text-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => handleTicketReply(t.id)}
                      className="pr-glow-btn inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      <Send className="h-3 w-3" aria-hidden="true" />
                      Send
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'apply' && (
        <form onSubmit={handleStaffApply} className="mx-auto max-w-2xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 text-[var(--accent-secondary)]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-2xl font-extrabold text-[var(--text-primary)]">Join the PixelRush Team</h2>
              <p className="text-xs text-[var(--text-secondary)]">Applications go straight to the Staff Review &amp; Interview queue.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Preferred Department
              <select
                value={appDept}
                onChange={(e) => setAppDept(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Weekly Availability
              <input
                type="text"
                value={appHours}
                onChange={(e) => setAppHours(e.target.value)}
                className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)]"
              />
            </label>
          </div>

          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Past moderation, support, or community experience
            <textarea
              required
              rows={3}
              value={appExp}
              onChange={(e) => setAppExp(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
          </label>

          <label className="block text-xs font-semibold text-[var(--text-secondary)]">
            Why do you want to join PixelRush staff?
            <textarea
              required
              rows={4}
              value={appWhy}
              onChange={(e) => setAppWhy(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"
            />
          </label>

          <button type="submit" className="pr-glow-btn w-full rounded-xl py-3 text-sm font-bold cursor-pointer">
            {user ? 'Submit Staff Application' : 'Sign in to Apply'}
          </button>
        </form>
      )}
    </section>
  );
}
