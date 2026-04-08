import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

interface ResultStatProps {
  label: string;
  /** Numeric value (we animate from 0 → value) */
  value: number;
  /** Optional unit suffix, e.g. "%", "MB", "ms" */
  unit?: string;
  /** Decimal places */
  decimals?: number;
  /** Color tone */
  tone?: "default" | "success" | "warning" | "violet";
  /** Optional sublabel underneath */
  sublabel?: string;
  className?: string;
}

const TONES = {
  default: "text-foreground",
  success: "text-emerald-600 dark:text-emerald-400",
  warning: "text-amber-600 dark:text-amber-400",
  violet: "text-violet-600 dark:text-violet-400",
};

/**
 * Animated number stat (0 → value over ~700ms with eased ramp).
 * Used for "saved 73%", "12 files", etc. — the visible win badge.
 * Respects prefers-reduced-motion (jumps straight to value).
 */
export const ResultStat = ({
  label,
  value,
  unit,
  decimals = 0,
  tone = "violet",
  sublabel,
  className,
}: ResultStatProps) => {
  const [display, setDisplay] = useState(0);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || value === 0) {
      setDisplay(value);
      return;
    }

    const start = performance.now();
    const duration = 700;
    const from = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (value - from) * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [value]);

  return (
    <div
      className={cn(
        "rounded-xl border border-border/60 bg-background p-4 shadow-sm",
        className
      )}
    >
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {label}
      </p>
      <p className={cn("mt-1 text-2xl font-bold tabular-nums", TONES[tone])}>
        {display.toFixed(decimals)}
        {unit && <span className="ml-0.5 text-base font-semibold opacity-80">{unit}</span>}
      </p>
      {sublabel && (
        <p className="mt-0.5 text-xs text-muted-foreground">{sublabel}</p>
      )}
    </div>
  );
};
