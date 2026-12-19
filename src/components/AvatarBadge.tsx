import {
  Crown,
  Flame,
  Gamepad2,
  Ghost,
  Headphones,
  Rocket,
  Shield,
  Star,
  Sword,
  Zap,
} from 'lucide-react';

interface AvatarBadgeProps {
  icon: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const ICON_MAP: Record<string, typeof Gamepad2> = {
  gamepad: Gamepad2,
  crown: Crown,
  flame: Flame,
  zap: Zap,
  star: Star,
  shield: Shield,
  headphones: Headphones,
  ghost: Ghost,
  rocket: Rocket,
  sword: Sword,
};

export function AvatarBadge({ icon, color, size = 'md', className = '' }: AvatarBadgeProps) {
  const Icon = ICON_MAP[icon] ?? Gamepad2;
  const dims =
    size === 'sm'
      ? 'h-7 w-7 rounded-lg'
      : size === 'lg'
        ? 'h-12 w-12 rounded-xl'
        : 'h-9 w-9 rounded-lg';
  const iconDims = size === 'sm' ? 'h-3.5 w-3.5' : size === 'lg' ? 'h-6 w-6' : 'h-4 w-4';

  return (
    <div
      className={`flex shrink-0 items-center justify-center text-white font-bold shadow-sm ${dims} ${className}`}
      style={{ backgroundColor: color || '#a855f7' }}
      aria-hidden="true"
    >
      <Icon className={iconDims} />
    </div>
  );
}
