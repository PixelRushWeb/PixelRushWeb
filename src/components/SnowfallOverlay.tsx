import { useMemo } from 'react';

interface SnowfallOverlayProps {
  enabled: boolean;
}

export function SnowfallOverlay({ enabled }: SnowfallOverlayProps) {
  const flakes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, i) => ({
        id: i,
        left: `${((i * 4.3 + 2) % 98).toFixed(1)}%`,
        size: `${2 + (i % 3) * 1.4}px`,
        duration: `${10 + (i % 6) * 2.4}s`,
        delay: `${-(i * 1.3)}s`,
        opacity: 0.28 + (i % 4) * 0.14,
      })),
    [],
  );

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-40">
      {flakes.map((f) => (
        <span
          key={f.id}
          className="pr-snowflake"
          style={{
            left: f.left,
            width: f.size,
            height: f.size,
            animationDuration: f.duration,
            animationDelay: f.delay,
            opacity: f.opacity,
          }}
        />
      ))}
    </div>
  );
}
