import { cn } from '@/lib/utils';

interface CountdownRingProps {
  remaining: number;
  total: number;
  size?: number;
  strokeWidth?: number;
  className?: string;
}

/** A depleting progress ring around a live countdown number, in the app's one accent color. */
export function CountdownRing({ remaining, total, size = 128, strokeWidth = 8, className }: CountdownRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const fraction = total > 0 ? Math.max(0, Math.min(1, remaining / total)) : 0;
  const offset = circumference * (1 - fraction);

  return (
    <div className={cn('relative inline-flex shrink-0 items-center justify-center', className)} style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={strokeWidth} className="stroke-foreground/10" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="stroke-primary transition-[stroke-dashoffset] duration-1000 ease-linear"
        />
      </svg>
      <span className="absolute cn-font-heading text-3xl font-medium tabular-nums text-primary">{remaining}</span>
    </div>
  );
}
