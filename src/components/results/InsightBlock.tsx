/**
 * InsightBlock — Content block with colored left border accent
 * Used for Core Hotspots, Popular Factors, Production Tips, etc.
 */
import type { LucideIcon } from 'lucide-react';

interface InsightBlockProps {
  icon?: LucideIcon;
  title: string;
  children: React.ReactNode;
  accentColor?: 'primary' | 'amber' | 'emerald' | 'blue' | 'red';
  className?: string;
}

const ACCENT_STYLES = {
  primary: 'border-l-primary bg-primary/5',
  amber: 'border-l-amber-500 bg-amber-50/50 dark:bg-amber-950/15',
  emerald: 'border-l-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/15',
  blue: 'border-l-blue-500 bg-blue-50/50 dark:bg-blue-950/15',
  red: 'border-l-red-500 bg-red-50/50 dark:bg-red-950/15',
};

const ICON_STYLES = {
  primary: 'text-primary',
  amber: 'text-amber-600',
  emerald: 'text-emerald-600',
  blue: 'text-blue-600',
  red: 'text-red-600',
};

export function InsightBlock({ icon: Icon, title, children, accentColor = 'primary', className = '' }: InsightBlockProps) {
  return (
    <div className={`rounded-xl border-l-4 ${ACCENT_STYLES[accentColor]} px-4 py-3 ${className}`}>
      <div className="flex items-center gap-1.5 mb-1.5">
        {Icon && <Icon className={`h-3.5 w-3.5 ${ICON_STYLES[accentColor]}`} />}
        <span className={`text-xs font-semibold ${ICON_STYLES[accentColor]} uppercase tracking-wide`}>{title}</span>
      </div>
      <div className="text-sm text-foreground/80 leading-relaxed">{children}</div>
    </div>
  );
}
