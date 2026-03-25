import { type ReactNode, type ComponentType, type SVGProps } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Copy, Play } from 'lucide-react';
import { Button } from '@/components/ui/button';

/* ── ScoreRing ── */
interface ScoreRingProps {
  value: number;
  max: number;
  label: string;
  color?: string;
  size?: number;
  strokeWidth?: number;
}

export const ScoreRing = ({ value, max, label, color = 'text-primary', size = 72, strokeWidth = 6 }: ScoreRingProps) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.min(value / max, 1);
  const offset = circumference * (1 - pct);

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={strokeWidth} className="text-muted/20" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" className={color} />
      </svg>
      <span className={`text-lg font-bold ${color}`}>{value}</span>
      <span className="text-[11px] text-muted-foreground">{label}</span>
    </div>
  );
};

/* ── StatCard ── */
interface StatCardProps {
  label: string;
  value: string | number;
  icon?: LucideIcon;
}

export const StatCard = ({ label, value, icon: Icon }: StatCardProps) => (
  <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-card p-3">
    {Icon && <div className="rounded-lg bg-primary/10 p-1.5"><Icon className="h-4 w-4 text-primary" /></div>}
    <div>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold text-foreground">{String(value)}</div>
    </div>
  </div>
);

/* ── InsightBlock ── */
interface InsightBlockProps {
  icon: LucideIcon;
  title: string;
  accentColor?: string;
  children: ReactNode;
}

export const InsightBlock = ({ icon: Icon, title, accentColor = 'primary', children }: InsightBlockProps) => (
  <div className="rounded-xl border border-border/60 bg-card p-4 space-y-2">
    <div className="flex items-center gap-2">
      <div className={`rounded-lg p-1.5 bg-${accentColor}-500/10`}>
        <Icon className={`h-4 w-4 text-${accentColor}-500`} />
      </div>
      <h4 className="text-sm font-semibold text-foreground">{title}</h4>
    </div>
    <div className="text-sm text-muted-foreground whitespace-pre-line leading-relaxed">{children}</div>
  </div>
);

/* ── SceneCard ── */
interface SceneCardProps {
  variant: 'analysis' | 'script';
  timeRange?: string;
  duration?: string | number;
  sceneDescription?: string;
  characterActions?: string;
  originalDialogue?: string;
  chineseDialogue?: string;
  subtitleText?: string;
  productionTips?: string;
  keyFrame?: string;
  hasVideo?: boolean;
  onPlay?: () => void;
  onCopy?: () => void;
  sceneType?: string;
  visualDescription?: string;
  visualDirection?: string;
  productIntegration?: string;
  productionNotes?: string;
  emotionalTone?: string;
}

export const SceneCard = ({
  variant, timeRange, duration, sceneDescription, characterActions,
  originalDialogue, chineseDialogue, subtitleText, productionTips,
  keyFrame, hasVideo, onPlay, onCopy,
  sceneType, visualDescription, visualDirection, productIntegration,
  productionNotes, emotionalTone,
}: SceneCardProps) => (
  <div className="rounded-xl border border-border/60 bg-card p-4 space-y-2">
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        {timeRange && <span className="text-xs font-mono text-primary">{timeRange}</span>}
        {duration && <span className="text-[11px] text-muted-foreground">({duration})</span>}
        {sceneType && <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">{sceneType}</span>}
      </div>
      <div className="flex items-center gap-1">
        {hasVideo && onPlay && (
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onPlay}><Play className="h-3.5 w-3.5" /></Button>
        )}
        {onCopy && (
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={onCopy}><Copy className="h-3.5 w-3.5" /></Button>
        )}
      </div>
    </div>

    {sceneDescription && <p className="text-sm text-foreground">{sceneDescription}</p>}
    {visualDescription && <p className="text-sm text-foreground">{visualDescription}</p>}
    {characterActions && <p className="text-xs text-muted-foreground"><strong>Actions:</strong> {characterActions}</p>}
    {originalDialogue && <p className="text-xs text-muted-foreground"><strong>Dialogue:</strong> {originalDialogue}</p>}
    {chineseDialogue && <p className="text-xs text-muted-foreground"><strong>中文:</strong> {chineseDialogue}</p>}
    {subtitleText && <p className="text-xs text-muted-foreground"><strong>Subtitle:</strong> {subtitleText}</p>}
    {visualDirection && <p className="text-xs text-muted-foreground"><strong>Direction:</strong> {visualDirection}</p>}
    {productIntegration && <p className="text-xs text-muted-foreground"><strong>Product:</strong> {productIntegration}</p>}
    {productionTips && <p className="text-xs text-muted-foreground italic">{productionTips}</p>}
    {productionNotes && <p className="text-xs text-muted-foreground italic">{productionNotes}</p>}
    {emotionalTone && <p className="text-xs text-muted-foreground"><strong>Tone:</strong> {emotionalTone}</p>}
    {keyFrame && <p className="text-xs text-muted-foreground"><strong>Key Frame:</strong> {keyFrame}</p>}
  </div>
);
