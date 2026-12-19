import { useState, useEffect } from 'react';
import {
  Shield,
  Server,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  Database,
  Lock,
  Terminal,
  Activity,
  AlertTriangle,
  RefreshCcw,
} from 'lucide-react';
import { isStaticToken } from '../utils/staticAuth';
import { isStaticPagesHost } from '../utils/assetUrl';

export function OwnerPanelView({ user, token, onOpenAuth }) {
  const [tab, setTab] = useState('applications'); // 'applications' | 'stats' | 'features' | 'security'
  const [applications, setApplications] = useState([]);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const fetchStaffApps = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/staff/applications', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.applications)) {
          setApplications(data.applications);
        }
      }
    } catch {
      // ignore
    }
  };

  const fetchOverview = async () => {
    if (!token) return;
    if (isStaticToken(token) || isStaticPagesHost()) {
      setLoading(false);
      setOverview({
        stats: {
          uptimeSeconds: 86400,
          totalUsers: 4,
          totalGames: 46,
          activeRooms: 4,
          totalMessages: 12,
          systemStatus: 'Operational (GitHub Pages Mode)',
        },
        diagnostics: {
          environment: 'Static Hosting (GitHub Pages)',
          storageDriver: 'localStorage & BroadcastChannel',
          authProvider: 'PixelRush Static Engine',
          christmasThemeActive: true,
        },
      });
      return;
    }
    setLoading(true);
    try {
      const [appRes, extRes] = await Promise.all([
        fetch('/api/staff/applications', { headers: { Authorization: `Bearer ${token}` } }),
        fetch('/api/admin/extended-overview', { headers: { Authorization: `Bearer ${token}` } }),
      ]);
      if (appRes.ok && (appRes.headers.get('content-type') || '').includes('application/json')) {
        const d = await appRes.json();
        if (Array.isArray(d.applications)) setApplications(d.applications);
      }
      if (extRes.ok && (extRes.headers.get('content-type') || '').includes('application/json')) {
        const d = await extRes.json();
        setOverview(d);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load Owner Panel data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    fetchOverview();
  }, [token]);

  const handleReviewApp = async (appId, action) => {
    if (!token) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch(`/api/staff/applications/${appId}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to review application.');
      setApplications(data.applications);
      setSuccessMsg(`Application successfully ${action === 'accept' ? 'accepted (Promoted to Mod & DM sent)' : 'denied (DM sent)'}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Action failed.');
    }
  };

  const handleTriggerBackup = async () => {
    if (!token) return;
    try {
      const res = await fetch('/api/owner/backup', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setSuccessMsg('System backup snapshot created successfully.');
        fetchOverview();
      }
    } catch {
      setErrorMsg('Backup failed.');
    }
  };

  if (!user || user.role !== 'owner') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center space-y-4">
        <Lock className="mx-auto h-12 w-12 text-amber-500" />
        <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">Owner Access Required</h2>
        <p className="text-sm text-[var(--text-secondary)]">Only the PixelRush Owner account can view the Owner Panel.</p>
        {!user && (
          <button type="button" onClick={onOpenAuth} className="pr-glow-btn rounded-xl px-6 py-3 text-sm font-bold cursor-pointer">
            Sign In
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 space-y-8 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-bold text-rose-400 mb-2">
            <Terminal className="h-3.5 w-3.5" /> Owner Console &amp; Dev Hub
          </div>
          <h1 className="font-display text-3xl font-extrabold text-[var(--text-primary)]">Owner Panel</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Manage staff applications, review applicant responses, promote moderators, and monitor server diagnostics.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5">
          {[
            { id: 'applications', label: `Staff Apps (${applications.filter((a) => a.status === 'pending').length} pending)`, icon: Users },
            { id: 'stats', label: 'Server Stats', icon: Activity },
            { id: 'security', label: 'Security & Backups', icon: Shield },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition-all ${
                  isActive ? 'pr-glow-btn shadow-md' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]/50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs font-semibold text-rose-300">
          <AlertTriangle className="h-4 w-4 shrink-0" /> {errorMsg}
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-300">
          <CheckCircle className="h-4 w-4 shrink-0" /> {successMsg}
        </div>
      )}

      {/* Tab: Staff Applications */}
      {tab === 'applications' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Staff Applications Reviewer</h2>
            <button
              type="button"
              onClick={fetchOverview}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <RefreshCcw className="h-3.5 w-3.5" /> Refresh
            </button>
          </div>

          {applications.length === 0 ? (
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-12 text-center space-y-3">
              <Users className="mx-auto h-10 w-10 text-[var(--text-muted)]" />
              <h3 className="font-display text-base font-bold text-[var(--text-primary)]">No staff applications submitted yet</h3>
              <p className="text-xs text-[var(--text-secondary)]">Applications submitted from the Apply Staff tab will appear here for review.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {applications.map((app) => (
                <div key={app.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4 shadow-md">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-display text-base font-bold text-[var(--text-primary)]">{app.username}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          app.status === 'accepted' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                          app.status === 'denied' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                          'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}>
                          {app.status}
                        </span>
                      </div>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">Submitted on {new Date(app.createdAt).toLocaleString()}</div>
                    </div>

                    {app.status === 'pending' && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleReviewApp(app.id, 'accept')}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500 cursor-pointer shadow"
                        >
                          <CheckCircle className="h-4 w-4" /> Accept &amp; Promote
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReviewApp(app.id, 'deny')}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 cursor-pointer shadow"
                        >
                          <XCircle className="h-4 w-4" /> Deny
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Answers */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
                      <div className="font-bold text-[var(--accent-secondary)]">1. Motivation</div>
                      <p className="text-[var(--text-secondary)]">{app.answers?.why || 'N/A'}</p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
                      <div className="font-bold text-[var(--accent-secondary)]">2. Experience</div>
                      <p className="text-[var(--text-secondary)]">{app.answers?.experience || 'N/A'}</p>
                    </div>
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 space-y-1">
                      <div className="font-bold text-[var(--accent-secondary)]">3. Availability</div>
                      <p className="text-[var(--text-secondary)]">{app.answers?.availability || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: Server Stats */}
      {tab === 'stats' && (
        <div className="space-y-6">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Server Diagnostics &amp; Metrics</h2>
          {overview?.stats ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: 'Total Registered Users', value: overview.stats.totalUsers, icon: Users },
                { label: 'Online Active Players', value: overview.stats.onlineUsers, icon: Activity },
                { label: 'Open Support Tickets', value: overview.stats.openTickets, icon: Server },
                { label: 'Server Memory RSS', value: `${overview.stats.memoryMb} MB`, icon: Database },
                { label: 'Total RushCoins in Economy', value: overview.stats.totalCoins, icon: Terminal },
                { label: 'Total Community XP', value: overview.stats.totalXp, icon: Shield },
                { label: 'Active WebSocket Sessions', value: overview.stats.activeSessions, icon: Users },
                { label: 'Server Uptime', value: `${Math.floor(overview.stats.uptimeSeconds / 60)} mins`, icon: Clock },
              ].map((st) => {
                const Icon = st.icon;
                return (
                  <div key={st.label} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 space-y-2 shadow-md">
                    <Icon className="h-5 w-5 text-[var(--accent-secondary)]" />
                    <div className="text-2xl font-extrabold text-[var(--text-primary)] font-display">{st.value}</div>
                    <div className="text-xs text-[var(--text-secondary)]">{st.label}</div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-[var(--text-muted)]">Loading metrics...</div>
          )}
        </div>
      )}

      {/* Tab: Security & Backups */}
      {tab === 'security' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Security &amp; Snapshots</h2>
            <button
              type="button"
              onClick={handleTriggerBackup}
              className="pr-glow-btn rounded-xl px-4 py-2 text-xs font-bold cursor-pointer"
            >
              Take Manual Backup Snapshot
            </button>
          </div>

          <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-[var(--text-primary)]">Saved System Backups</h3>
            {overview?.backups?.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No backup snapshots recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {overview?.backups?.map((bk) => (
                  <div key={bk.id} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3 text-xs">
                    <div>
                      <span className="font-bold text-[var(--text-primary)]">{bk.filename}</span>
                      <span className="ml-3 text-[var(--text-muted)]">({Math.round(bk.sizeBytes / 1024)} KB)</span>
                    </div>
                    <span className="text-[var(--accent-secondary)]">{new Date(bk.createdAt).toLocaleString()}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
