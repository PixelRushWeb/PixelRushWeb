import { useCallback, useEffect, useState } from 'react';
import { Check, KeyRound, Mail, RotateCcw, Shield, Snowflake, Trash2 } from 'lucide-react';
import { DEFAULT_THEME, PFP_COLORS, PFP_ICONS, THEME_PRESETS, } from '../utils/pixelrushLogic';
import { isStaticToken, staticUpdateProfile } from '../utils/staticAuth';
import { AvatarBadge } from './AvatarBadge';
export function SettingsView({ theme, onChangeTheme, snowfallEnabled, onToggleSnowfall, user, tags, token, onUserUpdated, onOpenAuth, }) {
    const [savingProfile, setSavingProfile] = useState(false);
    const [profileMessage, setProfileMessage] = useState('');
    const [bioDraft, setBioDraft] = useState(user?.bio || '');
    // Security Center state
    const [secData, setSecData] = useState(null);
    const [emailInput, setEmailInput] = useState('');
    const [verifyCode, setVerifyCode] = useState('');
    const [demoCode, setDemoCode] = useState('');
    const [totpSecret, setTotpSecret] = useState('');
    const [totpCode, setTotpCode] = useState('');
    const [recoveryCode, setRecoveryCode] = useState('');
    const [secMsg, setSecMsg] = useState('');
    useEffect(() => {
        setBioDraft(user?.bio || '');
    }, [user?.bio]);
    const loadSecurity = useCallback(async () => {
        if (!token || isStaticToken(token))
            return;
        const res = await fetch('/api/security/overview', {
            headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null);
        if (res && res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
            const d = await res.json();
            setSecData(d);
            if (d.email)
                setEmailInput(d.email);
        }
    }, [token]);
    useEffect(() => {
        loadSecurity();
    }, [loadSecurity]);
    const updateColor = (key, value) => {
        onChangeTheme({ ...theme, presetId: 'custom', [key]: value });
    };
    const handleSaveProfile = async (patch) => {
        if (!token || !user)
            return;
        setSavingProfile(true);
        setProfileMessage('');
        try {
            if (isStaticToken(token)) {
                const res = staticUpdateProfile(user.id, patch);
                if (res.ok && res.user) {
                    onUserUpdated(res.user);
                    setProfileMessage('Profile updated.');
                }
                else {
                    setProfileMessage(res.error || 'Could not update profile.');
                }
                return;
            }
            const res = await fetch('/api/profile', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
                body: JSON.stringify(patch),
            });
            const data = await res.json();
            if (res.ok && data.user) {
                onUserUpdated(data.user);
                setProfileMessage('Profile updated.');
            }
            else
                setProfileMessage(data?.error || 'Could not update profile.');
        }
        catch {
            setProfileMessage('Network error while saving profile.');
        }
        finally {
            setSavingProfile(false);
        }
    };
    const handleSaveBio = async () => {
        if (!token || !user)
            return;
        if (isStaticToken(token)) {
            const res = staticUpdateProfile(user.id, { bio: bioDraft });
            if (res.ok && res.user) {
                onUserUpdated(res.user);
                setProfileMessage('Bio saved!');
            }
            return;
        }
        const res = await fetch('/api/profile/bio', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ bio: bioDraft }),
        });
        const d = await res.json();
        if (res.ok && d.user) {
            onUserUpdated(d.user);
            setProfileMessage('Bio saved!');
        }
    };
    const handleSetEmail = async (e) => {
        e.preventDefault();
        if (!token)
            return;
        const res = await fetch('/api/security/email', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ email: emailInput }),
        });
        const d = await res.json();
        if (res.ok) {
            setDemoCode(d.demoVerifyCode || '');
            setSecMsg('Verification code generated.');
            loadSecurity();
        }
        else
            setSecMsg(d.error || 'Could not save email.');
    };
    const handleVerifyEmail = async () => {
        if (!token)
            return;
        const res = await fetch('/api/security/email/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ code: verifyCode }),
        });
        const d = await res.json();
        setSecMsg(res.ok ? 'Email verified!' : d.error || 'Invalid code.');
        if (res.ok) {
            setDemoCode('');
            setVerifyCode('');
            loadSecurity();
        }
    };
    const handleSetup2fa = async () => {
        if (!token)
            return;
        const res = await fetch('/api/security/2fa/setup', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
        });
        const d = await res.json();
        if (res.ok)
            setTotpSecret(d.secret);
    };
    const handleVerify2fa = async () => {
        if (!token)
            return;
        const res = await fetch('/api/security/2fa/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ code: totpCode }),
        });
        const d = await res.json();
        if (res.ok) {
            setRecoveryCode(d.recoveryCode || '');
            setTotpSecret('');
            setTotpCode('');
            setSecMsg('Two-factor authentication enabled!');
            loadSecurity();
        }
        else
            setSecMsg(d.error || 'Invalid 6-digit code.');
    };
    const handleDisable2fa = async () => {
        if (!token)
            return;
        await fetch('/api/security/2fa/disable', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
        });
        setSecMsg('2FA disabled.');
        loadSecurity();
    };
    const handleRevokeSession = async (id) => {
        if (!token)
            return;
        await fetch(`/api/security/sessions/${id}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${token}` },
        });
        loadSecurity();
    };
    const availableTags = user ? tags.filter((t) => user.assignedTagIds.includes(t.id)) : [];
    return (<section className="mx-auto max-w-5xl px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col gap-3 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            Settings &amp; Security
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Switch Christmas &amp; color themes, toggle snowfall, customize your profile, and secure your account.
          </p>
        </div>

        <button type="button" onClick={() => onChangeTheme(DEFAULT_THEME)} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer">
          <RotateCcw className="h-4 w-4" aria-hidden="true"/>
          Reset Christmas Theme
        </button>
      </div>

      {/* Holiday Snowfall toggle */}
      <div className="flex items-center justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
        <div className="flex items-center gap-3">
          <Snowflake className="h-5 w-5 text-sky-300" aria-hidden="true"/>
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">Christmas Snowfall Effect</div>
            <div className="text-xs text-[var(--text-secondary)]">Gentle falling snow across PixelRush (automatically paused with reduced motion).</div>
          </div>
        </div>
        <button type="button" onClick={() => onToggleSnowfall(!snowfallEnabled)} className={`rounded-lg px-4 py-2 text-xs font-bold cursor-pointer ${snowfallEnabled ? 'pr-glow-btn' : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}>
          {snowfallEnabled ? 'On' : 'Off'}
        </button>
      </div>

      {/* Theme Presets */}
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Color Themes</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {THEME_PRESETS.map((preset) => {
            const active = theme.presetId === preset.id;
            return (<button key={preset.id} type="button" onClick={() => onChangeTheme(preset.settings)} aria-pressed={active} className={`flex items-center justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${active
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--text-muted)]'}`}>
                <div>
                  <div className="text-sm font-semibold text-[var(--text-primary)]">{preset.name}</div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <span className="h-4 w-4 rounded-full border border-white/15" style={{ backgroundColor: preset.settings.canvas }}/>
                    <span className="h-4 w-4 rounded-full border border-white/15" style={{ backgroundColor: preset.settings.primary }}/>
                    <span className="h-4 w-4 rounded-full border border-white/15" style={{ backgroundColor: preset.settings.secondary }}/>
                  </div>
                </div>
                {active && <Check className="h-4 w-4 text-[var(--accent-secondary)]" aria-hidden="true"/>}
              </button>);
        })}
        </div>
      </div>

      {/* Custom Color Pickers */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Custom Colors</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { key: 'primary', label: 'Primary Accent' },
            { key: 'secondary', label: 'Secondary Accent' },
            { key: 'canvas', label: 'Background Canvas' },
            { key: 'surface', label: 'Card Surface' },
        ].map((item) => (<label key={item.key} className="flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
              <span className="text-xs font-medium text-[var(--text-secondary)]">{item.label}</span>
              <div className="flex items-center gap-2.5">
                <input type="color" value={theme[item.key]} onChange={(e) => updateColor(item.key, e.target.value)} className="h-9 w-11 cursor-pointer rounded border-0 bg-transparent p-0"/>
                <span className="font-mono text-xs text-[var(--text-primary)]">{theme[item.key].toUpperCase()}</span>
              </div>
            </label>))}
        </div>
      </div>

      {/* Profile Customization */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">Player Profile, Bio &amp; Active Tag</h2>
        {!user ? (<div className="mt-3 flex flex-col items-start gap-3">
            <p className="text-sm text-[var(--text-secondary)]">Sign in to customize your bio, PFP icon, and chat tags.</p>
            <button type="button" onClick={onOpenAuth} className="pr-glow-btn rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer">
              Sign in / Sign up
            </button>
          </div>) : (<div className="mt-5 space-y-5">
            <div className="flex items-center gap-4">
              <AvatarBadge icon={user.pfpIcon} color={user.pfpColor} size="lg"/>
              <div>
                <div className="font-display text-lg font-bold text-[var(--text-primary)]">{user.username}</div>
                <p className="text-xs text-[var(--text-muted)]">
                  Role: {user.role} · Level {user.level ?? 1} · {user.rushCoins ?? 0} RushCoins
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Profile Bio</label>
              <div className="flex gap-2">
                <input type="text" value={bioDraft} onChange={(e) => setBioDraft(e.target.value)} maxLength={220} placeholder="Write a short bio shown on your Profile Card..." className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"/>
                <button type="button" onClick={handleSaveBio} className="pr-glow-btn rounded-lg px-4 py-2 text-xs font-bold cursor-pointer">
                  Save Bio
                </button>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)] mb-2">Profile Icon</p>
              <div className="flex flex-wrap gap-2">
                {PFP_ICONS.map((ic) => (<button key={ic.id} type="button" disabled={savingProfile} onClick={() => handleSaveProfile({ pfpIcon: ic.id })} className={`rounded-lg border p-1.5 cursor-pointer ${user.pfpIcon === ic.id ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]' : 'border-[var(--border-subtle)]'}`}>
                    <AvatarBadge icon={ic.id} color={user.pfpColor} size="sm"/>
                  </button>))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)] mb-2">Icon Color</p>
              <div className="flex flex-wrap gap-2">
                {PFP_COLORS.map((col) => (<button key={col} type="button" disabled={savingProfile} onClick={() => handleSaveProfile({ pfpColor: col })} className={`h-8 w-8 rounded-lg border-2 cursor-pointer ${user.pfpColor.toLowerCase() === col.toLowerCase() ? 'border-white' : 'border-transparent'}`} style={{ backgroundColor: col }}/>))}
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[var(--text-secondary)] mb-2">Active Chat Tag</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => handleSaveProfile({ activeTagId: null })} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${user.activeTagId === null ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)]' : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}>None</button>
                {availableTags.map((tag) => (<button key={tag.id} type="button" onClick={() => handleSaveProfile({ activeTagId: tag.id })} className="rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer" style={user.activeTagId === tag.id ? { backgroundColor: tag.color, color: '#fff', borderColor: '#fff' } : { color: tag.color, borderColor: 'var(--border-subtle)' }}>
                    {tag.name}
                  </button>))}
              </div>
            </div>

            {profileMessage && <p className="text-xs text-emerald-300">{profileMessage}</p>}
          </div>)}
      </div>

      {/* Security Center */}
      {user && secData && (<div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-6">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-emerald-400" aria-hidden="true"/>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Security &amp; Account Safety</h2>
          </div>

          {secMsg && <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200">{secMsg}</div>}

          {/* Email verification */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                <Mail className="h-4 w-4 text-[var(--accent-secondary)]"/> Recovery Email
              </div>
              <span className={`text-xs font-semibold ${secData.emailVerified ? 'text-emerald-400' : 'text-amber-300'}`}>
                {secData.emailVerified ? 'Verified' : 'Unverified'}
              </span>
            </div>
            <form onSubmit={handleSetEmail} className="flex flex-wrap gap-2">
              <input type="email" value={emailInput} onChange={(e) => setEmailInput(e.target.value)} placeholder="you@example.com" className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm text-[var(--text-primary)]"/>
              <button type="submit" className="rounded-lg bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] cursor-pointer">Send Code</button>
            </form>
            {demoCode && (<div className="space-y-2 text-xs">
                <p className="text-amber-300">Preview verification code: <code className="font-mono font-bold">{demoCode}</code></p>
                <div className="flex gap-2">
                  <input type="text" value={verifyCode} onChange={(e) => setVerifyCode(e.target.value)} placeholder="6-digit code" className="w-36 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-[var(--text-primary)]"/>
                  <button type="button" onClick={handleVerifyEmail} className="pr-glow-btn rounded-lg px-3 py-1.5 font-bold cursor-pointer">Confirm Email</button>
                </div>
              </div>)}
          </div>

          {/* Two-factor Authentication */}
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--text-primary)]">
                <KeyRound className="h-4 w-4 text-[var(--accent-primary)]"/> Two-Factor Authentication (TOTP)
              </div>
              <span className={`text-xs font-semibold ${secData.twoFactorEnabled ? 'text-emerald-400' : 'text-[var(--text-muted)]'}`}>
                {secData.twoFactorEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
            {secData.twoFactorEnabled ? (<button type="button" onClick={handleDisable2fa} className="rounded-lg border border-rose-500/40 px-3 py-1.5 text-xs font-semibold text-rose-300 cursor-pointer">Disable 2FA</button>) : !totpSecret ? (<button type="button" onClick={handleSetup2fa} className="pr-glow-btn rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer">Set up Authenticator App</button>) : (<div className="space-y-2 text-xs">
                <p className="text-[var(--text-secondary)]">Add secret key to your authenticator app: <code className="font-mono text-amber-300">{totpSecret}</code></p>
                <div className="flex gap-2">
                  <input type="text" value={totpCode} onChange={(e) => setTotpCode(e.target.value)} placeholder="6-digit code" className="w-36 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-1.5 font-mono text-[var(--text-primary)]"/>
                  <button type="button" onClick={handleVerify2fa} className="pr-glow-btn rounded-lg px-3 py-1.5 font-bold cursor-pointer">Enable 2FA</button>
                </div>
              </div>)}
            {recoveryCode && (<p className="text-xs text-emerald-300">Save your account recovery code securely: <code className="font-mono font-bold">{recoveryCode}</code></p>)}
          </div>

          {/* Sessions & Login History */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2">
              <div className="text-xs font-bold text-[var(--text-primary)]">Active Sessions ({secData.sessions.length})</div>
              {secData.sessions.map((s) => (<div key={s.id} className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                  <span className="font-mono">Session {s.id}…</span>
                  <button type="button" onClick={() => handleRevokeSession(s.id)} className="text-rose-400 hover:underline cursor-pointer inline-flex items-center gap-1">
                    <Trash2 className="h-3 w-3"/> Revoke
                  </button>
                </div>))}
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-2">
              <div className="text-xs font-bold text-[var(--text-primary)]">Recent Login History</div>
              <div className="max-h-32 overflow-y-auto space-y-1 text-[11px]">
                {secData.loginHistory.slice(0, 6).map((l) => (<div key={l.id} className="flex justify-between text-[var(--text-secondary)]">
                    <span className={l.success ? 'text-emerald-400' : 'text-rose-400'}>{l.success ? 'OK' : 'FAIL'} · {l.ip}</span>
                    <span>{new Date(l.createdAt).toLocaleDateString()}</span>
                  </div>))}
              </div>
            </div>
          </div>
        </div>)}
    </section>);
}
