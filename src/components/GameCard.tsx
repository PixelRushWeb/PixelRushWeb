import { Heart } from 'lucide-react';
import type { GameEntry } from '../types';
import { GameCover } from './GameCover';

interface GameCardProps {
  game: GameEntry;
  isFavorite: boolean;
  onPlay: (game: GameEntry) => void;
  onToggleFavorite: (id: string) => void;
}

export function GameCard({ game, isFavorite, onPlay, onToggleFavorite }: GameCardProps) {
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-all duration-200 hover:border-[var(--accent-primary)] hover:shadow-[0_10px_28px_-14px_rgba(168,85,247,0.55)]">
      <button
        type="button"
        onClick={() => onPlay(game)}
        aria-label={`Play ${game.title}`}
        className="relative aspect-video w-full overflow-hidden text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent-primary)]"
      >
        <GameCover
          thumbnail={game.thumbnail}
          title={game.title}
          accent={game.accent}
          className="h-full w-full"
        />
      </button>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onPlay(game)}
            className="font-display text-lg font-bold leading-snug tracking-tight text-[var(--text-primary)] text-left hover:text-[var(--accent-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded"
          >
            {game.title}
          </button>

          <button
            type="button"
            onClick={() => onToggleFavorite(game.id)}
            aria-label={
              isFavorite ? `Remove ${game.title} from favorites` : `Save ${game.title} to favorites`
            }
            aria-pressed={isFavorite}
            className={`shrink-0 rounded-md p-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-secondary)] ${
              isFavorite
                ? 'text-[var(--accent-secondary)] hover:bg-[var(--bg-elevated)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          <span>{game.category}</span>
          <span aria-hidden="true"> · </span>
          <span>{game.isCustom ? 'Custom iframe' : game.author}</span>
        </p>

        <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-2">
          {game.description}
        </p>

        <div className="mt-auto pt-3 flex items-center justify-between border-t border-[var(--border-subtle)]/70">
          <button
            type="button"
            onClick={() => onPlay(game)}
            className="text-sm font-semibold text-[var(--accent-primary)] hover:text-[var(--accent-secondary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-primary)] rounded"
          >
            Play now
          </button>
          <span className="text-xs font-mono text-[var(--text-muted)]">iframe</span>
        </div>
      </div>
    </article>
  );
}
