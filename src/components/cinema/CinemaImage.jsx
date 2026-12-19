import { useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import { sanitizeMediaUrl } from '../../utils/cinemaHelpers.js';

export function CinemaImage({
  src,
  alt,
  title = '',
  className = '',
  fallbackClassName = '',
  loading = 'lazy',
}) {
  const safeSrc = sanitizeMediaUrl(src);
  const [failed, setFailed] = useState(!safeSrc);

  useEffect(() => {
    setFailed(!safeSrc);
  }, [safeSrc]);

  if (failed || !safeSrc) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#0f241c] via-[#0a1612] to-[#1a100c] p-4 text-center ${fallbackClassName}`}
        role="img"
        aria-label={alt || title || 'Movie artwork'}
      >
        <Film className="h-8 w-8 text-[var(--accent-secondary)] opacity-70 mb-2" />
        {title && (
          <span className="font-display text-xs font-bold text-[var(--text-secondary)] line-clamp-2 max-w-[160px]">
            {title}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt || title}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
