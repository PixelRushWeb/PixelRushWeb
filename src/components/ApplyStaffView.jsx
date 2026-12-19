import { useState, useEffect } from 'react';
import { Shield, Send, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { isStaticToken } from '../utils/staticAuth';

export function ApplyStaffView({ user, token, onOpenAuth }) {
  const [why, setWhy] = useState('');
  const [experience, setExperience] = useState('');
  const [availability, setAvailability] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [myApplications, setMyApplications] = useState([]);

  useEffect(() => {
    if (!token || isStaticToken(token)) return;
    fetch('/api/staff/applications/my', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => (res.ok && (res.headers.get('content-type') || '').includes('application/json') ? res.json() : null))
      .then((data) => {
        if (data && Array.isArray(data.applications)) {
          setMyApplications(data.applications);
        }
      })
      .catch(() => {});
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token || !user) {
      onOpenAuth();
      return;
    }
    if (isStaticToken(token)) {
      setErrorMsg('Staff applications require a live PixelRush server connection.');
      return;
    }
    if (!why.trim() || !experience.trim() || !availability.trim()) {
      setErrorMsg('Please fill out all sections of the staff application.');
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const res = await fetch('/api/staff/apply', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          answers: {
            why: why.trim(),
            experience: experience.trim(),
            availability: availability.trim(),
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit staff application.');
      setSuccessMsg('Your staff application has been successfully submitted! The Owner & Admins will review it soon.');
      setWhy('');
      setExperience('');
      setAvailability('');
      setMyApplications((prev) => [data.application, ...prev]);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-8 animate-fadeIn">
      <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10 shadow-xl space-y-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/30 bg-sky-500/10 px-3 py-1 text-xs font-bold text-sky-300">
          <Shield className="h-3.5 w-3.5" /> Staff Recruitment Program
        </div>
        <h1 className="font-display text-3xl font-extrabold text-[var(--text-primary)]">
          Apply for PixelRush Moderator
        </h1>
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
          Want to help keep PixelRush safe, welcoming, and fun? Fill out the staff application below. If accepted by the Owner, you will automatically be promoted to Moderator with staff permissions and receive a direct message confirmation!
        </p>
      </div>

      {!user ? (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">Please sign in to submit your staff application.</p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="pr-glow-btn rounded-xl px-6 py-3 text-sm font-bold cursor-pointer"
          >
            Sign In Now
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-6 shadow-md">
          {errorMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs font-semibold text-rose-300">
              <AlertCircle className="h-4 w-4 shrink-0" /> {errorMsg}
            </div>
          )}
          {successMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4 shrink-0" /> {successMsg}
            </div>
          )}

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[var(--text-primary)]">
              1. Why do you want to become a PixelRush staff member?
            </label>
            <textarea
              rows={3}
              value={why}
              onChange={(e) => setWhy(e.target.value)}
              placeholder="Describe your motivation and how you plan to help the community..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[var(--text-primary)]">
              2. What previous moderation or community management experience do you have?
            </label>
            <textarea
              rows={3}
              value={experience}
              onChange={(e) => setExperience(e.target.value)}
              placeholder="List any past experience on gaming servers, chat rooms, or websites..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-[var(--text-primary)]">
              3. What is your typical weekly availability and timezone?
            </label>
            <input
              type="text"
              value={availability}
              onChange={(e) => setAvailability(e.target.value)}
              placeholder="e.g. 15-20 hours a week, EST timezone"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="pr-glow-btn inline-flex items-center justify-center gap-2 w-full rounded-xl py-3.5 text-sm font-bold shadow-lg cursor-pointer transition-all disabled:opacity-50"
          >
            {submitting ? 'Submitting Application...' : (<><Send className="h-4 w-4" /> Submit Staff Application</>)}
          </button>
        </form>
      )}

      {/* My Past Applications */}
      {user && myApplications.length > 0 && (
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-8 space-y-4">
          <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">My Submitted Applications</h3>
          <div className="space-y-3">
            {myApplications.map((app) => (
              <div key={app.id} className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                <div>
                  <div className="text-xs font-bold text-[var(--text-primary)]">Application #{app.id.slice(0, 8)}</div>
                  <div className="text-[11px] text-[var(--text-muted)] mt-0.5">Submitted on {new Date(app.createdAt).toLocaleDateString()}</div>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider ${
                  app.status === 'accepted' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                  app.status === 'denied' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                  'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}>
                  {app.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
