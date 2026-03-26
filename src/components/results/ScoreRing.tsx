/**
 * ScoreRing — SVG circular progress ring for score display
 * Used for Viral/Conversion/Quality/Compliance scores
 */
interface ScoreRingProps {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label: string;
  className?: string;
}

export function ScoreRing({
  value,
  max,
  size = 80,
  strokeWidth = 6,
  color = 'text-primary',
  label,
  className = '',
}: ScoreRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const percentage = Math.min(value / max, 1);
  const offset = circumference * (1 - percentage);

  // Extract color for SVG stroke from Tailwind class
  const strokeColorMap: Record<string, string> = {
    'text-primary': 'stroke-primary',
    'text-emerald-500': 'stroke-emerald-500',
    'text-amber-500': 'stroke-amber-500',
    'text-red-500': 'stroke-red-500',
    'text-blue-500': 'stroke-blue-500',
  };
  const strokeClass = strokeColorMap[color] || 'stroke-primary';

  return (
    <div className={`flex flex-col items-center gap-1.5 ${className}`}>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {/* Background ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            className="stroke-muted/40"
          />
          {/* Progress ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            className={`${strokeClass} transition-[stroke-dashoffset] duration-700 ease-out`}
          />
        </svg>
        {/* Center value */}
        <div className="absolute inset-0 flex items-center justify-center">
          <span className={`text-lg font-black ${color}`}>
            {max <= 10 ? value.toFixed(1) : Math.round(value)}
          </span>
        </div>
      </div>
      <div className="text-center">
        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">{label}</div>
        <div className="text-[9px] text-muted-foreground/60">/{max}</div>
      </div>
    </div>
  );
}
