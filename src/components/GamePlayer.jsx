import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Copy, Flag, Heart, Maximize2, Minimize2, RotateCcw, Star, ThumbsUp, Trash2, } from 'lucide-react';
import { GameCover } from './GameCover';
import { isStaticPagesHost, resolveAppUrl } from '../utils/assetUrl.js';
import {
    isStaticToken,
    staticAwardGameXp,
    staticGetReviews,
    staticPostReview,
} from '../utils/staticAuth.js';
export function GamePlayer({ game, otherGames, isFavorite, user, token, onUserUpdated, onBack, onSelectGame, onToggleFavorite, onDeleteCustom, }) {
    const stageRef = useRef(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [theater, setTheater] = useState(false);
    const [copied, setCopied] = useState(false);
    const [xpBanner, setXpBanner] = useState(null);
    // Game Reviews state
    const [reviews, setReviews] = useState([]);
    const [avgRating, setAvgRating] = useState(0);
    const [rating, setRating] = useState(5);
    const [reviewText, setReviewText] = useState('');
    const [reviewMsg, setReviewMsg] = useState('');
    useEffect(() => {
        setReloadKey(0);
        if (isStaticToken(token) || isStaticPagesHost()) {
            const d = staticGetReviews(game.id);
            setReviews(d.reviews || []);
            setAvgRating(d.averageRating || 0);
            return;
        }
        // Load reviews for this game
        fetch(`/api/games/${encodeURIComponent(game.id)}/reviews`)
            .then((r) => (r.ok && (r.headers.get('content-type') || '').includes('application/json') ? r.json() : null))
            .then((d) => {
            if (d) {
                setReviews(d.reviews || []);
                setAvgRating(d.averageRating || 0);
            }
        })
            .catch(() => { });
    }, [game.id, token]);
    // Award XP & RushCoins once when a signed-in user launches a game
    useEffect(() => {
        if (!token)
            return;
        if (isStaticToken(token) && user?.id) {
            const d = staticAwardGameXp(user.id);
            if (d?.user) {
                onUserUpdated?.(d.user);
                setXpBanner(d.leveledUp
                    ? `LEVEL UP! Lv.${d.user.level} · +${d.awardedXp} XP & +${d.awardedCoins} RushCoins`
                    : `+${d.awardedXp} XP · +${d.awardedCoins} RushCoins`);
                const t = setTimeout(() => setXpBanner(null), 4000);
                return () => clearTimeout(t);
            }
            return;
        }
        let active = true;
        fetch('/api/xp/game-played', {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
        })
            .then((r) => (r.ok && (r.headers.get('content-type') || '').includes('application/json') ? r.json() : null))
            .then((d) => {
            if (!active || !d?.user)
                return;
            onUserUpdated?.(d.user);
            setXpBanner(d.leveledUp
                ? `LEVEL UP! Lv.${d.user.level} · +${d.awardedXp} XP & +${d.awardedCoins} RushCoins`
                : `+${d.awardedXp} XP · +${d.awardedCoins} RushCoins`);
            setTimeout(() => setXpBanner(null), 4000);
        })
            .catch(() => { });
        return () => {
            active = false;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [game.id, token]);
    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === 'Escape' && theater)
                setTheater(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [theater]);
    const handleFullscreen = async () => {
        const el = stageRef.current;
        if (!el)
            return;
        try {
            if (document.fullscreenElement)
                await document.exitFullscreen();
            else if (el.requestFullscreen)
                await el.requestFullscreen();
        }
        catch {
            setTheater((prev) => !prev);
        }
    };
    const handleCopyEmbed = async () => {
        try {
            await navigator.clipboard.writeText(game.iframe);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        }
        catch {
            setCopied(false);
        }
    };
    const handleSubmitReview = async (e) => {
        e.preventDefault();
        if (!token || !user) {
            setReviewMsg('Sign in to post a review.');
            return;
        }
        if (isStaticToken(token)) {
            const d = staticPostReview(user, game.id, rating, reviewText);
            if (d.ok && d.review) {
                setReviews((prev) => [d.review, ...prev]);
                setReviewText('');
                setReviewMsg('Review posted! +15 XP earned.');
                if (d.user)
                    onUserUpdated?.(d.user);
            }
            else {
                setReviewMsg(d.error || 'Could not post review.');
            }
            return;
        }
        const res = await fetch(`/api/games/${encodeURIComponent(game.id)}/reviews`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ rating, content: reviewText }),
        });
        const d = await res.json();
        if (res.ok && d.review) {
            setReviews((prev) => [d.review, ...prev]);
            setReviewText('');
            setReviewMsg('Review posted! +15 XP earned.');
        }
        else {
            setReviewMsg(d.error || 'Could not post review.');
        }
    };
    const handleLikeReview = async (id) => {
        if (!token || isStaticToken(token))
            return;
        const res = await fetch(`/api/reviews/${id}/like`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
            const d = await res.json();
            setReviews((prev) => prev.map((r) => (r.id === id ? d.review : r)));
        }
    };
    const handleReportReview = async (id) => {
        if (!token || isStaticToken(token))
            return;
        await fetch(`/api/reviews/${id}/report`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify({ reason: 'Inappropriate review' }),
        });
        setReviewMsg('Review reported to moderation queue.');
    };
    return (<section aria-label={`Playing ${game.title}`} className={`mx-auto px-4 sm:px-6 py-6 sm:py-8 ${theater ? 'max-w-[1400px]' : 'max-w-5xl'}`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer">
          <ArrowLeft className="h-4 w-4" aria-hidden="true"/>
          Back to games
        </button>

        {xpBanner && (<div className="rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1.5 text-xs font-bold text-amber-200">
            {xpBanner}
          </div>)}

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => onToggleFavorite(game.id)} aria-pressed={isFavorite} className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${isFavorite
            ? 'border-[var(--accent-primary)] bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
            : 'border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'}`}>
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true"/>
            {isFavorite ? 'Favorited' : 'Favorite'}
          </button>

          <button type="button" onClick={() => setReloadKey((k) => k + 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] whitespace-nowrap shrink-0 cursor-pointer">
            <RotateCcw className="h-4 w-4" aria-hidden="true"/>
            Reload
          </button>

          <button type="button" onClick={() => setTheater((t) => !t)} aria-pressed={theater} className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] whitespace-nowrap shrink-0 cursor-pointer">
            {theater ? <Minimize2 className="h-4 w-4" aria-hidden="true"/> : <Maximize2 className="h-4 w-4" aria-hidden="true"/>}
            {theater ? 'Standard' : 'Wide'}
          </button>

          <button type="button" onClick={handleFullscreen} className="pr-glow-btn rounded-lg px-3.5 py-2 text-sm font-semibold whitespace-nowrap shrink-0 cursor-pointer">
            Fullscreen
          </button>
        </div>
      </div>

      <div ref={stageRef} className={`relative w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] shadow-xl ${theater ? 'h-[min(78vh,760px)]' : 'h-[min(70vh,600px)] min-h-[420px]'}`}>
        <iframe key={`${game.id}-${reloadKey}`} src={resolveAppUrl(game.src)} title={game.title} sandbox="allow-scripts allow-pointer-lock allow-forms" allow="fullscreen; autoplay" className="h-full w-full border-0 bg-white"/>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 border-b border-[var(--border-subtle)] pb-8 md:grid-cols-3">
        <div className="md:col-span-2">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
            {game.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            {game.category} · {game.author}
            {reviews.length > 0 && ` · ★ ${avgRating} (${reviews.length} review${reviews.length === 1 ? '' : 's'})`}
          </p>
          <p className="mt-3 text-base leading-relaxed text-[var(--text-secondary)] max-w-2xl">
            {game.description}
          </p>
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            <strong className="font-semibold text-[var(--text-primary)]">Controls:</strong> {game.controls}
          </p>
          {game.isCustom && onDeleteCustom && (<button type="button" onClick={() => onDeleteCustom(game.id)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-rose-400 hover:text-rose-300 cursor-pointer">
              <Trash2 className="h-4 w-4" aria-hidden="true"/>
              Remove custom game
            </button>)}
        </div>

        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">Iframe entry</h2>
            <button type="button" onClick={handleCopyEmbed} className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer">
              {copied ? (<>
                  <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true"/>
                  Copied
                </>) : (<>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true"/>
                  Copy
                </>)}
            </button>
          </div>
          <pre className="mt-2 rounded-lg bg-[var(--bg-canvas)] p-3 font-mono text-xs leading-relaxed text-[var(--text-secondary)] whitespace-pre-wrap break-all">
            <code>{game.iframe}</code>
          </pre>
        </div>
      </div>

      {/* Game Reviews */}
      <div className="mt-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">Player Reviews</h2>
          <span className="text-xs font-semibold text-amber-300">
            {reviews.length > 0 ? `★ ${avgRating} / 5 (${reviews.length})` : 'Be the first to rate!'}
          </span>
        </div>

        <form onSubmit={handleSubmitReview} className="space-y-3">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((s) => (<button key={s} type="button" onClick={() => setRating(s)} aria-label={`Rate ${s} stars`} className="cursor-pointer">
                <Star className={`h-5 w-5 ${s <= rating ? 'fill-amber-400 text-amber-400' : 'text-[var(--text-muted)]'}`} aria-hidden="true"/>
              </button>))}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input type="text" value={reviewText} onChange={(e) => setReviewText(e.target.value)} placeholder={user ? 'Share what you think of this game...' : 'Sign in to write a review'} className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm text-[var(--text-primary)]"/>
            <button type="submit" className="pr-glow-btn rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer">
              Post Review
            </button>
          </div>
          {reviewMsg && <p className="text-xs text-emerald-300">{reviewMsg}</p>}
        </form>

        <div className="space-y-3 divide-y divide-[var(--border-subtle)]">
          {reviews.map((rev) => (<div key={rev.id} className="pt-3 flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-[var(--text-primary)]">
                  {rev.author}{' '}
                  <span className="ml-1 text-amber-400">{'★'.repeat(rev.rating)}</span>
                </div>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">{rev.content}</p>
              </div>
              <div className="flex items-center gap-3 text-xs text-[var(--text-muted)] shrink-0">
                <button type="button" onClick={() => handleLikeReview(rev.id)} className="inline-flex items-center gap-1 hover:text-emerald-300 cursor-pointer">
                  <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true"/>
                  {rev.likes.length}
                </button>
                <button type="button" onClick={() => handleReportReview(rev.id)} aria-label="Report review" className="hover:text-rose-400 cursor-pointer">
                  <Flag className="h-3.5 w-3.5" aria-hidden="true"/>
                </button>
              </div>
            </div>))}
        </div>
      </div>

      {otherGames.length > 0 && (<div className="mt-8">
          <h2 className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)]">More games</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {otherGames.slice(0, 4).map((item) => (<button key={item.id} type="button" onClick={() => onSelectGame(item)} className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-left transition-all hover:border-[var(--accent-primary)] cursor-pointer">
                <div className="aspect-video w-full overflow-hidden">
                  <GameCover thumbnail={item.thumbnail} title={item.title} accent={item.accent} className="h-full w-full"/>
                </div>
                <div className="p-3">
                  <div className="font-display text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors">
                    {item.title}
                  </div>
                  <div className="mt-0.5 text-xs text-[var(--text-muted)]">{item.category}</div>
                </div>
              </button>))}
          </div>
        </div>)}
    </section>);
}
