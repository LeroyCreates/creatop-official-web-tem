/**
 * StatCard — Metric display card with icon and gradient background
 */
import type { LucideIcon } from 'lucide-react';

interface StatCardProps {
  icon: LucideIcon;
  value: string | number;
  label: string;
  iconColor?: string;
  bgColor?: string;
}

export function StatCard({ icon: Icon, value, label, iconColor = 'text-primary', bgColor = 'from-primary/10 to-primary/5' }: StatCardProps) {
  return (
    <div className={`rounded-xl bg-gradient-to-br ${bgColor} border border-border/30 p-3 flex items-center gap-3`}>
      <div className={`rounded-lg bg-background/80 p-2 shadow-sm ${iconColor}`}>
        <Icon className="h-4 w-4" />
      </div>
      <div>
        <div className="text-lg font-bold text-foreground tabular-nums leading-tight">{value}</div>
        <div className="text-[10px] text-muted-foreground uppercase tracking-wide">{label}</div>
      </div>
    </div>
  );
}
