import { useCallback, useEffect, useState } from 'react';
import { Award, Coins, Flame, Gift, ShoppingBag, Sparkles, Trophy, Users, } from 'lucide-react';
import { BADGE_CATALOG, SHOP_CATALOG, computeLevelFromXp, } from '../utils/pixelrushLogic';
import { isStaticPagesHost } from '../utils/assetUrl';
import {
    isStaticToken,
    staticBuyShopItem,
    staticClaimChallenge,
    staticClaimDaily,
    staticEquipItem,
    staticGetChallenges,
    staticGetLeaderboard,
    staticGetTransactions,
    staticRedeemPromo,
} from '../utils/staticAuth';
import { AvatarBadge } from './AvatarBadge';
export function XpHubView({ user, token, onUserUpdated, onOpenAuth }) {
    const [tab, setTab] = useState('rewards');
    const [challenges, setChallenges] = useState([]);
    const [leaderboard, setLeaderboard] = useState([]);
    const [tournaments, setTournaments] = useState([]);
    const [transactions, setTransactions] = useState([]);
    const [shopFilter, setShopFilter] = useState('all');
    const [promoInput, setPromoInput] = useState('');
    const [feedback, setFeedback] = useState(null);
    const authHeaders = token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : undefined;
    const isStaticMode = isStaticToken(token) || (!token && isStaticPagesHost());
    const loadData = useCallback(async () => {
        try {
            if (isStaticMode) {
                setLeaderboard(staticGetLeaderboard());
                if (user?.id) {
                    setChallenges(staticGetChallenges(user.id));
                    setTransactions(staticGetTransactions(user.id));
                }
                return;
            }
            const [lbRes, trRes] = await Promise.all([
                fetch('/api/leaderboard').catch(() => null),
                fetch('/api/tournaments').catch(() => null),
            ]);
            if (lbRes && lbRes.ok && (lbRes.headers.get('content-type') || '').includes('application/json')) {
                const d = await lbRes.json();
                setLeaderboard(d.leaderboard || []);
            }
            else {
                setLeaderboard(staticGetLeaderboard());
            }
            if (trRes && trRes.ok && (trRes.headers.get('content-type') || '').includes('application/json')) {
                const d = await trRes.json();
                setTournaments(d.tournaments || []);
            }
            if (token && !isStaticToken(token)) {
                const [chRes, txRes] = await Promise.all([
                    fetch('/api/challenges', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
                    fetch('/api/economy/transactions', { headers: { Authorization: `Bearer ${token}` } }).catch(() => null),
                ]);
                if (chRes && chRes.ok && (chRes.headers.get('content-type') || '').includes('application/json'))
                    setChallenges((await chRes.json()).challenges || []);
                if (txRes && txRes.ok && (txRes.headers.get('content-type') || '').includes('application/json'))
                    setTransactions((await txRes.json()).transactions || []);
            }
        }
        catch {
            // non-fatal
        }
    }, [token, user?.id, isStaticMode]);
    useEffect(() => {
        loadData();
    }, [loadData]);
    const showMsg = (text, kind = 'ok') => {
        setFeedback({ text, kind });
        setTimeout(() => setFeedback(null), 4000);
    };
    const handleClaimDaily = async () => {
        if (!authHeaders || !user) {
            onOpenAuth();
            return;
        }
        if (isStaticToken(token)) {
            const data = staticClaimDaily(user.id);
            if (data.ok && data.user) {
                onUserUpdated(data.user);
                showMsg(`Day ${data.streak} claimed! +${data.coins} RushCoins & +${data.xp} XP`);
                loadData();
            }
            else {
                showMsg(data.error || 'Could not claim daily reward.', 'err');
            }
            return;
        }
        const res = await fetch('/api/daily/claim', { method: 'POST', headers: authHeaders });
        const data = await res.json();
        if (res.ok && data.user) {
            onUserUpdated(data.user);
            showMsg(`Day ${data.streak} claimed! +${data.coins} RushCoins & +${data.xp} XP`);
            loadData();
        }
        else {
            showMsg(data.error || 'Could not claim daily reward.', 'err');
        }
    };
    const handleClaimChallenge = async (id) => {
        if (!authHeaders || !user) {
            onOpenAuth();
            return;
        }
        if (isStaticToken(token)) {
            const data = staticClaimChallenge(user.id, id);
            if (data.ok && data.user) {
                onUserUpdated(data.user);
                showMsg(`Challenge reward claimed: +${data.def.coinReward} RC & +${data.def.xpReward} XP!`);
                loadData();
            }
            else {
                showMsg(data.error || 'Complete the challenge first.', 'err');
            }
            return;
        }
        const res = await fetch(`/api/challenges/${id}/claim`, { method: 'POST', headers: authHeaders });
        const data = await res.json();
        if (res.ok && data.user) {
            onUserUpdated(data.user);
            showMsg(`Challenge reward claimed: +${data.def.coinReward} RC & +${data.def.xpReward} XP!`);
            loadData();
        }
        else {
            showMsg(data.error || 'Complete the challenge first.', 'err');
        }
    };
    const handleBuyItem = async (itemId) => {
        if (!authHeaders || !user) {
            onOpenAuth();
            return;
        }
        if (isStaticToken(token)) {
            const data = staticBuyShopItem(user.id, itemId);
            if (data.ok && data.user) {
                onUserUpdated(data.user);
                showMsg(`Purchased ${data.item.name}! Equip it in your Inventory.`);
                loadData();
            }
            else {
                showMsg(data.error || 'Purchase failed.', 'err');
            }
            return;
        }
        const res = await fetch('/api/shop/buy', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ itemId }),
        });
        const data = await res.json();
        if (res.ok && data.user) {
            onUserUpdated(data.user);
            showMsg(`Purchased ${data.item.name}! Equip it in your Inventory.`);
            loadData();
        }
        else {
            showMsg(data.error || 'Purchase failed.', 'err');
        }
    };
    const handleEquip = async (slot, itemId) => {
        if (!authHeaders || !user) {
            onOpenAuth();
            return;
        }
        if (isStaticToken(token)) {
            const data = staticEquipItem(user.id, slot, itemId);
            if (data.ok && data.user) {
                onUserUpdated(data.user);
                showMsg(itemId ? 'Item equipped on your profile!' : 'Item unequipped.');
            }
            else {
                showMsg(data.error || 'Could not equip item.', 'err');
            }
            return;
        }
        const res = await fetch('/api/inventory/equip', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ slot, itemId }),
        });
        const data = await res.json();
        if (res.ok && data.user) {
            onUserUpdated(data.user);
            showMsg(itemId ? 'Item equipped on your profile!' : 'Item unequipped.');
        }
        else {
            showMsg(data.error || 'Could not equip item.', 'err');
        }
    };
    const handleRedeemPromo = async (e) => {
        e.preventDefault();
        if (!authHeaders || !user) {
            onOpenAuth();
            return;
        }
        if (isStaticToken(token)) {
            const data = staticRedeemPromo(user.id, promoInput);
            if (data.ok && data.user) {
                onUserUpdated(data.user);
                setPromoInput('');
                showMsg(`Redeemed ${data.code}! +${data.coins} RushCoins added.`);
                loadData();
            }
            else {
                showMsg(data.error || 'Invalid promo code.', 'err');
            }
            return;
        }
        const res = await fetch('/api/promo/redeem', {
            method: 'POST',
            headers: authHeaders,
            body: JSON.stringify({ code: promoInput }),
        });
        const data = await res.json();
        if (res.ok && data.user) {
            onUserUpdated(data.user);
            setPromoInput('');
            showMsg(`Redeemed ${data.code}! +${data.coins} RushCoins added.`);
            loadData();
        }
        else {
            showMsg(data.error || 'Invalid promo code.', 'err');
        }
    };
    const handleJoinTournament = async (id) => {
        if (!authHeaders) {
            onOpenAuth();
            return;
        }
        if (isStaticToken(token)) {
            showMsg('Tournaments require a live PixelRush server.', 'err');
            return;
        }
        const res = await fetch(`/api/tournaments/${id}/join`, { method: 'POST', headers: authHeaders });
        const data = await res.json();
        if (res.ok) {
            showMsg(`Registered for ${data.tournament.title}!`);
            loadData();
        }
        else {
            showMsg(data.error || 'Could not join tournament.', 'err');
        }
    };
    const lvl = computeLevelFromXp(user?.xp ?? 0);
    const today = new Date().toISOString().slice(0, 10);
    const dailyClaimed = user?.lastDailyClaim === today;
    const visibleShop = shopFilter === 'all' ? SHOP_CATALOG : SHOP_CATALOG.filter((i) => i.category === shopFilter);
    const ownedItems = SHOP_CATALOG.filter((i) => user?.ownedItemIds?.includes(i.id));
    const nameColorHex = (id) => SHOP_CATALOG.find((i) => i.id === id)?.preview || undefined;
    const frameBg = (id) => SHOP_CATALOG.find((i) => i.id === id)?.preview || undefined;
    const profileBanner = (id) => SHOP_CATALOG.find((i) => i.id === id)?.preview ||
        'linear-gradient(135deg, var(--bg-surface), var(--bg-elevated))';
    return (<section className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col gap-4 border-b border-[var(--border-subtle)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            XP, RushCoins &amp; Events
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Level up by playing built-in games, claim daily holiday streaks, shop RushCoins cosmetics, and enter tournaments.
          </p>
        </div>

        {user ? (<div className="flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2.5 shrink-0">
            <Coins className="h-5 w-5 text-amber-400" aria-hidden="true"/>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">RushCoins</div>
              <div className="font-display text-lg font-extrabold text-amber-300 tabular-nums">
                {user.rushCoins ?? 0} RC
              </div>
            </div>
            <div className="h-8 w-px bg-[var(--border-subtle)] mx-1"/>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">Level</div>
              <div className="font-display text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
                Lv.{lvl.level}
              </div>
            </div>
          </div>) : (<button type="button" onClick={onOpenAuth} className="pr-glow-btn rounded-lg px-5 py-2.5 text-sm font-semibold cursor-pointer shrink-0">
            Sign in to earn XP &amp; Coins
          </button>)}
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-1.5">
        {[
            { id: 'rewards', label: 'XP & Daily Rewards', icon: Gift },
            { id: 'shop', label: 'RushCoins Shop', icon: ShoppingBag },
            { id: 'inventory', label: 'Inventory & Badges', icon: Award },
            { id: 'leaderboard', label: 'Leaderboards', icon: Sparkles },
            { id: 'tournaments', label: 'Tournaments', icon: Trophy },
        ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (<button key={item.id} type="button" onClick={() => setTab(item.id)} className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold cursor-pointer transition-colors ${active ? 'pr-glow-btn' : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'}`}>
              <Icon className="h-3.5 w-3.5" aria-hidden="true"/>
              {item.label}
            </button>);
        })}
      </div>

      {feedback && (<div role="status" className={`rounded-xl border px-4 py-3 text-sm font-medium ${feedback.kind === 'ok'
                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/40 bg-rose-500/10 text-rose-200'}`}>
          {feedback.text}
        </div>)}

      {tab === 'rewards' && (<div className="space-y-6">
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {/* Level Progress Card */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
                    Player Level
                  </div>
                  <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)]">
                    Level {lvl.level}
                  </h2>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold text-[var(--text-primary)] tabular-nums">
                    {user?.xp ?? 0} Total XP
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    {user?.gamesPlayed ?? 0} games played
                  </div>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex justify-between text-xs text-[var(--text-secondary)]">
                  <span>{lvl.currentLevelXp} XP</span>
                  <span>{lvl.nextLevelXp} XP to Lv.{lvl.level + 1}</span>
                </div>
                <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
                  <div className="h-full rounded-full transition-all duration-300" style={{
                width: `${lvl.progressPct}%`,
                background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
            }}/>
                </div>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Every game launch grants <strong className="text-[var(--text-primary)]">+25 XP</strong> and{' '}
                <strong className="text-amber-300">+10 RushCoins</strong>. Leveling up awards bonus RushCoins automatically.
              </p>
            </div>

            {/* Daily Login Streak Card */}
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
                    <Flame className="h-3.5 w-3.5" aria-hidden="true"/>
                    Daily Login Streak
                  </div>
                  <h2 className="font-display text-3xl font-extrabold text-[var(--text-primary)] mt-1">
                    {user?.loginStreak ?? 0} Day{(user?.loginStreak ?? 0) === 1 ? '' : 's'}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Claim free RushCoins &amp; XP once every day. Keep your streak alive for bigger holiday bonuses!
                  </p>
                </div>
                <Gift className="h-8 w-8 text-[var(--accent-primary)]" aria-hidden="true"/>
              </div>

              <button type="button" disabled={Boolean(user && dailyClaimed)} onClick={handleClaimDaily} className={`rounded-xl px-5 py-3 text-sm font-bold cursor-pointer ${user && dailyClaimed
                ? 'bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed'
                : 'pr-glow-btn'}`}>
                {!user
                ? 'Sign in to claim daily reward'
                : dailyClaimed
                    ? 'Claimed today — come back tomorrow!'
                    : 'Claim Daily Gift (+RushCoins & XP)'}
              </button>
            </div>
          </div>

          {/* Daily Challenges */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Daily Challenges</h2>
            {!user ? (<p className="text-sm text-[var(--text-muted)]">Sign in to track and claim daily challenges.</p>) : (<div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {challenges.map((c) => (<div key={c.id} className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-sm font-bold text-[var(--text-primary)]">{c.title}</h3>
                        <span className="text-xs font-mono text-amber-300">+{c.coinReward} RC</span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">{c.description}</p>
                      <div className="mt-3 text-xs text-[var(--text-muted)]">
                        Progress: <strong className="text-[var(--text-primary)]">{c.progress}/{c.goal}</strong> · +{c.xpReward} XP
                      </div>
                    </div>
                    <button type="button" disabled={!c.completed || c.claimed} onClick={() => handleClaimChallenge(c.id)} className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${c.claimed
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : c.completed
                            ? 'pr-glow-btn'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] cursor-not-allowed'}`}>
                      {c.claimed ? 'Claimed' : c.completed ? 'Claim Reward' : 'In Progress'}
                    </button>
                  </div>))}
              </div>)}
          </div>
        </div>)}

      {tab === 'shop' && (<div className="space-y-6">
          {/* Promo Code Redemption */}
          <form onSubmit={handleRedeemPromo} className="flex flex-col gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:flex-row sm:items-center">
            <div className="flex-1">
              <div className="text-sm font-bold text-[var(--text-primary)]">Redeem Promo Code</div>
              <div className="text-xs text-[var(--text-muted)]">
                Holiday codes active: <code className="text-amber-300">XMAS2026</code> &amp; <code className="text-emerald-300">SNOWDAY</code>
              </div>
            </div>
            <input type="text" value={promoInput} onChange={(e) => setPromoInput(e.target.value)} placeholder="Enter promo code" className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-mono uppercase text-[var(--text-primary)]"/>
            <button type="submit" className="pr-glow-btn rounded-lg px-5 py-2 text-sm font-semibold cursor-pointer whitespace-nowrap">
              Redeem
            </button>
          </form>

          {/* Filter Pills */}
          <div className="flex flex-wrap gap-1.5">
            {['all', 'frame', 'nameColor', 'background', 'badge', 'decoration'].map((cat) => (<button key={cat} type="button" onClick={() => setShopFilter(cat)} className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${shopFilter === cat
                    ? 'border-[var(--accent-primary)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}>
                {cat === 'all' ? 'All Items' : cat === 'nameColor' ? 'Name Colors' : cat[0].toUpperCase() + cat.slice(1) + 's'}
              </button>))}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleShop.map((item) => {
                const owned = user?.ownedItemIds?.includes(item.id);
                return (<div key={item.id} className="flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
                  <div className="space-y-3">
                    <div className="h-16 w-full rounded-lg border border-white/10" style={{ background: item.preview }}/>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-display text-base font-bold text-[var(--text-primary)]">{item.name}</h3>
                        <p className="text-[11px] uppercase tracking-wider text-[var(--accent-secondary)]">
                          {item.rarity} · {item.category}
                        </p>
                      </div>
                      <span className="font-mono text-sm font-bold text-amber-300 whitespace-nowrap">
                        {item.price} RC
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">{item.description}</p>
                  </div>
                  <button type="button" disabled={owned} onClick={() => handleBuyItem(item.id)} className={`w-full rounded-lg py-2 text-xs font-bold cursor-pointer ${owned
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : 'pr-glow-btn'}`}>
                    {owned ? 'Owned in Inventory' : `Buy for ${item.price} RushCoins`}
                  </button>
                </div>);
            })}
          </div>

          {/* Transaction History */}
          {user && (<div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)] mb-3">
                RushCoins Transaction History
              </h2>
              {transactions.length === 0 ? (<p className="text-sm text-[var(--text-muted)]">No transactions yet. Play games or claim daily gifts!</p>) : (<div className="max-h-64 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                  {transactions.map((tx) => (<div key={tx.id} className="flex items-center justify-between py-2.5 text-xs">
                      <div>
                        <span className="font-semibold text-[var(--text-primary)]">{tx.reason}</span>
                        <span className="ml-2 text-[var(--text-muted)]">
                          · {new Date(tx.createdAt).toLocaleString()}
                        </span>
                      </div>
                      <span className={`font-mono font-bold ${tx.delta >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {tx.delta >= 0 ? `+${tx.delta}` : tx.delta} RC
                      </span>
                    </div>))}
                </div>)}
            </div>)}
        </div>)}

      {tab === 'inventory' && (<div className="space-y-6">
          {!user ? (<div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">Sign in to view your collected items and badges.</p>
            </div>) : (<>
              {/* Live Profile Preview Card */}
              <div className="rounded-2xl border border-[var(--border-subtle)] p-6" style={{ background: profileBanner(user.profileBg) }}>
                <div className="flex flex-wrap items-center gap-4">
                  <div className="rounded-2xl p-1" style={{ background: frameBg(user.avatarFrame) || 'transparent' }}>
                    <AvatarBadge icon={user.pfpIcon} color={user.pfpColor} size="lg"/>
                  </div>
                  <div>
                    <div className="font-display text-2xl font-extrabold" style={{ color: nameColorHex(user.nameColor) || 'var(--text-primary)' }}>
                      {user.username}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Level {lvl.level} · {user.xp} XP · {user.rushCoins} RushCoins
                    </p>
                    {user.bio && <p className="mt-1 text-sm text-[var(--text-primary)]/90">{user.bio}</p>}
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Owned Items ({ownedItems.length})
                </h2>
                {ownedItems.length === 0 ? (<p className="text-sm text-[var(--text-muted)]">Visit the RushCoins Shop to collect frames, name colors, and backgrounds.</p>) : (<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {ownedItems.map((item) => {
                        const slot = item.category === 'frame' ? 'frame' : item.category === 'nameColor' ? 'nameColor' : item.category === 'background' ? 'background' : item.category === 'badge' ? 'badge' : null;
                        const equipped = (slot === 'frame' && user.avatarFrame === item.id) ||
                            (slot === 'nameColor' && user.nameColor === item.id) ||
                            (slot === 'background' && user.profileBg === item.id) ||
                            (slot === 'badge' && user.equippedBadgeId === item.id);
                        return (<div key={item.id} className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-8 w-8 rounded-lg shrink-0" style={{ background: item.preview }}/>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-[var(--text-primary)]">{item.name}</div>
                              <div className="text-[11px] text-[var(--text-muted)]">{item.category}</div>
                            </div>
                          </div>
                          {slot && (<button type="button" onClick={() => handleEquip(slot, equipped ? null : item.id)} className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${equipped ? 'bg-emerald-500/20 text-emerald-300' : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-white'}`}>
                              {equipped ? 'Equipped' : 'Equip'}
                            </button>)}
                        </div>);
                    })}
                  </div>)}
              </div>

              <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                  Badges ({user.unlockedBadgeIds?.length || 0}/{BADGE_CATALOG.length})
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {BADGE_CATALOG.map((b) => {
                    const unlocked = user.unlockedBadgeIds?.includes(b.id);
                    const equipped = user.equippedBadgeId === b.id;
                    return (<div key={b.id} className={`rounded-xl border p-3.5 flex items-center justify-between gap-2 ${unlocked ? 'border-[var(--border-subtle)] bg-[var(--bg-canvas)]' : 'border-[var(--border-subtle)]/40 opacity-50'}`}>
                        <div>
                          <div className="text-sm font-bold" style={{ color: unlocked ? b.color : 'var(--text-muted)' }}>
                            {b.name}
                          </div>
                          <div className="text-[11px] text-[var(--text-muted)]">{b.description}</div>
                        </div>
                        {unlocked && (<button type="button" onClick={() => handleEquip('badge', equipped ? null : b.id)} className={`rounded px-2 py-1 text-[11px] font-semibold cursor-pointer shrink-0 ${equipped ? 'bg-amber-500/20 text-amber-300' : 'border border-[var(--border-subtle)] text-[var(--text-secondary)]'}`}>
                            {equipped ? 'Shown' : 'Equip'}
                          </button>)}
                      </div>);
                })}
                </div>
              </div>
            </>)}
        </div>)}

      {tab === 'leaderboard' && (<div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
          <div className="p-5 border-b border-[var(--border-subtle)]">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Top Players</h2>
          </div>
          {leaderboard.length === 0 ? (<p className="p-6 text-sm text-[var(--text-muted)]">No players ranked yet. Sign up and play to claim #1!</p>) : (<div className="divide-y divide-[var(--border-subtle)]">
              {leaderboard.map((row, idx) => (<div key={row.id} className="flex items-center justify-between gap-3 px-5 py-3.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 font-mono text-sm font-bold text-[var(--accent-secondary)]">#{idx + 1}</span>
                    <div className="relative">
                      <AvatarBadge icon={row.pfpIcon} color={row.pfpColor} size="sm"/>
                      {row.online && (<span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-[var(--bg-surface)]"/>)}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold" style={{ color: nameColorHex(row.nameColor) || 'var(--text-primary)' }}>
                        {row.username}
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)]">
                        {row.gamesPlayed} games · {row.loginStreak}d streak
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-sm font-extrabold text-[var(--text-primary)]">Lv.{row.level}</div>
                    <div className="text-[11px] font-mono text-amber-300">{row.xp} XP · {row.rushCoins} RC</div>
                  </div>
                </div>))}
            </div>)}
        </div>)}

      {tab === 'tournaments' && (<div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {tournaments.map((t) => {
                const joined = user ? t.participants.includes(user.username) : false;
                return (<div key={t.id} className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[var(--accent-secondary)]">
                      {t.status} · {t.gameTitle}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[var(--text-primary)] mt-0.5">{t.title}</h3>
                  </div>
                  <div className="rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300 whitespace-nowrap">
                    {t.prizeCoins} RC Prize
                  </div>
                </div>

                <div className="flex items-center gap-4 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" aria-hidden="true"/>
                    {t.participants.length} registered
                  </span>
                  <span>Starts {new Date(t.startsAt).toLocaleDateString()}</span>
                </div>

                {t.champion && (<div className="rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2 text-xs font-bold text-amber-200">
                    Winner: {t.champion}
                  </div>)}

                {t.matches.length > 0 && (<div className="space-y-1.5">
                    <div className="text-xs font-semibold text-[var(--text-muted)]">Bracket Matches</div>
                    {t.matches.map((m) => (<div key={m.id} className="flex items-center justify-between rounded-lg bg-[var(--bg-canvas)] px-3 py-1.5 text-xs">
                        <span>{m.playerA || 'TBD'} vs {m.playerB || 'TBD'}</span>
                        {m.winner && <span className="font-semibold text-emerald-400">W: {m.winner}</span>}
                      </div>))}
                  </div>)}

                {t.status === 'Registration' && (<button type="button" disabled={joined} onClick={() => handleJoinTournament(t.id)} className={`w-full rounded-lg py-2.5 text-sm font-bold cursor-pointer ${joined ? 'bg-emerald-500/20 text-emerald-300 cursor-default' : 'pr-glow-btn'}`}>
                    {joined ? 'Registered!' : 'Register for Event'}
                  </button>)}
              </div>);
            })}
        </div>)}
    </section>);
}
