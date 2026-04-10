/**
 * SceneCard — Scene display card with mini video player + colored sections
 * Matches extension UI: left side video thumbnail, right side colored info cards
 */
import { useRef, useEffect, useCallback, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Copy, Play, Pause, Lightbulb, Clapperboard, Palette, RefreshCw, VideoOff } from 'lucide-react';

/** i18n labels for scene dimension headings */
export interface SceneLabels {
  sceneDescription?: string;
  characterActions?: string;
  originalDialogue?: string;
  translatedDialogue?: string;
  subtitleText?: string;
  productionTips?: string;
  keyFrame?: string;
}

interface AnalysisSceneProps {
  variant: 'analysis';
  timeRange: string;
  duration: number;
  sceneDescription: string;
  characterActions?: string;
  originalDialogue?: string;
  /** New field name — preferred */
  translatedDialogue?: string;
  /** @deprecated backward compat for saved results */
  chineseDialogue?: string;
  subtitleText?: string;
  productionTips?: string;
  keyFrame?: string;
  onPlay?: () => void;
  onCopy?: () => void;
  hasVideo?: boolean;
  /** Video URL for mini player */
  videoUrl?: string;
  /** Scene start time in seconds */
  startTime?: number;
  /** Scene end time in seconds */
  endTime?: number;
  /** Scene index (1-based) */
  sceneIndex?: number;
  /** Callback to refresh expired video URL — returns new URL */
  onRefreshUrl?: () => Promise<string>;
  /** i18n labels for dimension headings */
  labels?: SceneLabels;
}

interface ScriptSceneProps {
  variant: 'script';
  timeRange: string;
  duration: number;
  sceneType: string;
  visualDescription: string;
  characterActions?: string;
  originalDialogue: string;
  translatedDialogue?: string;
  chineseDialogue?: string;
  visualDirection?: string;
  productIntegration?: string;
  productionNotes?: string;
  emotionalTone?: string;
  /** Optional props to satisfy union type usage */
  videoUrl?: string;
  startTime?: number;
  endTime?: number;
  sceneIndex?: number;
  labels?: SceneLabels;
}

type SceneCardProps = AnalysisSceneProps | ScriptSceneProps;

export function SceneCard(props: SceneCardProps) {
  if (props.variant === 'analysis') return <AnalysisScene {...props} />;
  return <ScriptScene {...props} />;
}

/**
 * Mini video player that plays only a specific time segment.
 * Auto-refreshes expired CDN URLs via onRefreshUrl callback.
 */
function MiniSegmentPlayer({ videoUrl, startTime, endTime, sceneIndex, onRefreshUrl }: {
  videoUrl: string;
  startTime: number;
  endTime: number;
  sceneIndex: number;
  onRefreshUrl?: () => Promise<string>;
}) {
  const miniRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentSrc, setCurrentSrc] = useState(videoUrl);
  const [refreshing, setRefreshing] = useState(false);
  const [failed, setFailed] = useState(false);
  const hasTriedRefresh = useRef(false);

  // Update src when parent changes videoUrl
  useEffect(() => {
    setCurrentSrc(videoUrl);
    setFailed(false);
    hasTriedRefresh.current = false;
  }, [videoUrl]);

  // Handle video load error — try refreshing URL once
  const handleError = useCallback(async () => {
    if (hasTriedRefresh.current || !onRefreshUrl) {
      setFailed(true);
      return;
    }
    hasTriedRefresh.current = true;
    setRefreshing(true);

    try {
      const newUrl = await onRefreshUrl();
      if (newUrl) {
        setCurrentSrc(newUrl);
        setFailed(false);
      } else {
        setFailed(true);
      }
    } catch {
      setFailed(true);
    } finally {
      setRefreshing(false);
    }
  }, [onRefreshUrl]);

  // Seek to startTime once metadata is loaded
  useEffect(() => {
    const video = miniRef.current;
    if (!video) return;

    const handleLoaded = () => {
      video.currentTime = startTime;
    };

    video.addEventListener('loadedmetadata', handleLoaded);
    // If already loaded
    if (video.readyState >= 1) {
      video.currentTime = startTime;
    }

    return () => video.removeEventListener('loadedmetadata', handleLoaded);
  }, [startTime, currentSrc]);

  // Stop at endTime
  useEffect(() => {
    const video = miniRef.current;
    if (!video) return;

    const checkEnd = () => {
      if (video.currentTime >= endTime) {
        video.pause();
        video.currentTime = startTime;
        setIsPlaying(false);
      }
    };

    video.addEventListener('timeupdate', checkEnd);
    return () => video.removeEventListener('timeupdate', checkEnd);
  }, [startTime, endTime]);

  const togglePlay = useCallback(() => {
    const video = miniRef.current;
    if (!video || failed || refreshing) return;

    if (isPlaying) {
      video.pause();
      setIsPlaying(false);
    } else {
      // Reset to start if at end
      if (video.currentTime >= endTime || video.currentTime < startTime) {
        video.currentTime = startTime;
      }
      video.play().catch(() => {});
      setIsPlaying(true);
    }
  }, [isPlaying, startTime, endTime, failed, refreshing]);

  // Sync pause state
  useEffect(() => {
    const video = miniRef.current;
    if (!video) return;
    const handlePause = () => setIsPlaying(false);
    const handlePlay = () => setIsPlaying(true);
    video.addEventListener('pause', handlePause);
    video.addEventListener('play', handlePlay);
    return () => {
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('play', handlePlay);
    };
  }, []);

  return (
    <div className="relative flex flex-col items-center gap-2">
      {/* Video with purple border */}
      <div className="relative rounded-xl overflow-hidden border-2 border-primary/40 shadow-md w-[180px] lg:w-[200px] aspect-[9/16] bg-black">
        {!failed ? (
          <video
            ref={miniRef}
            src={currentSrc}
            playsInline
            preload="metadata"
            className="absolute inset-0 w-full h-full object-cover"
            onError={handleError}
          />
        ) : null}

        {/* Refreshing overlay */}
        {refreshing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-10">
            <RefreshCw className="h-6 w-6 text-white animate-spin" />
            <span className="text-white text-[10px] mt-1.5">Refreshing...</span>
          </div>
        )}

        {/* Failed overlay */}
        {failed && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/70 z-10">
            <VideoOff className="h-6 w-6 text-white/60" />
            <span className="text-white/60 text-[10px] mt-1.5">Video unavailable</span>
            {onRefreshUrl && (
              <button
                onClick={async () => {
                  hasTriedRefresh.current = false;
                  setFailed(false);
                  await handleError();
                }}
                className="mt-2 text-[10px] text-primary-foreground bg-primary/80 hover:bg-primary rounded-full px-2.5 py-0.5 transition"
              >
                Retry
              </button>
            )}
          </div>
        )}

        {/* Play/Pause overlay button */}
        {!refreshing && !failed && (
          <button
            onClick={togglePlay}
            className="absolute inset-0 flex items-center justify-center bg-black/20 hover:bg-black/30 transition group"
          >
            {!isPlaying && (
              <div className="h-10 w-10 rounded-full bg-white/80 flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                <Play className="h-5 w-5 text-black ml-0.5" />
              </div>
            )}
          </button>
        )}

        {/* Scene number badge */}
        <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10">
          <span className="text-white text-xs font-bold bg-black/50 rounded-full px-2.5 py-0.5">#{sceneIndex}</span>
        </div>
      </div>
      {/* Time range */}
      <Badge variant="outline" className="text-[10px] font-mono rounded-full border-primary/30 text-primary">{formatTimeRange(startTime, endTime)}</Badge>
    </div>
  );
}

/** Format seconds to MM:SS-MM:SS */
function formatTimeRange(start: number, end: number): string {
  const fmt = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m.toString().padStart(2, '0')}:${sec.toString().padStart(2, '0')}`;
  };
  return `${fmt(start)}-${fmt(end)}`;
}

/** Normalize text for comparison — strip whitespace, punctuation, case */
function normalizeForCompare(text: string): string {
  return text.replace(/[\s\p{P}]/gu, '').toLowerCase();
}

/** Check if two texts are substantially similar (same content, minor formatting differences) */
function isSimilarText(a: string, b: string): boolean {
  const na = normalizeForCompare(a);
  const nb = normalizeForCompare(b);
  if (na === nb) return true;
  // If >80% overlap by length ratio, treat as same
  if (na.length === 0 || nb.length === 0) return false;
  const shorter = Math.min(na.length, nb.length);
  const longer = Math.max(na.length, nb.length);
  return shorter / longer > 0.8 && na.includes(nb.slice(0, Math.floor(nb.length * 0.7)));
}

function AnalysisScene({
  timeRange, duration, sceneDescription, characterActions,
  originalDialogue, translatedDialogue, chineseDialogue, subtitleText, productionTips,
  keyFrame, onPlay, onCopy, hasVideo, videoUrl, startTime, endTime, sceneIndex,
  onRefreshUrl, labels,
}: AnalysisSceneProps) {
  const hasMiniPlayer = !!(videoUrl && startTime !== undefined && endTime !== undefined);
  const resolvedTranslation = translatedDialogue || chineseDialogue;
  const L = {
    sceneDescription: labels?.sceneDescription || 'Scene Description',
    characterActions: labels?.characterActions || 'Character Actions',
    originalDialogue: labels?.originalDialogue || 'Original Dialogue',
    translatedDialogue: labels?.translatedDialogue || 'Translated Dialogue',
    subtitleText: labels?.subtitleText || 'Subtitle Text',
    productionTips: labels?.productionTips || 'Production Tips',
    keyFrame: labels?.keyFrame || 'Key Frame',
  };

  return (
    <div className="rounded-2xl border border-border/60 bg-card shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      {/* Header with time + actions */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border/30">
        <div className="flex items-center gap-2.5">
          <Badge variant="default" className="text-xs font-mono rounded-lg bg-primary/90">{timeRange}</Badge>
          {duration > 0 && <span className="text-xs text-muted-foreground">({duration}s)</span>}
        </div>
        <div className="flex items-center gap-1">
          {onCopy && (
            <button onClick={onCopy} className="h-7 w-7 rounded-lg flex items-center justify-center hover:bg-muted transition" title="Copy text">
              <Copy className="h-3.5 w-3.5 text-muted-foreground" />
            </button>
          )}
        </div>
      </div>

      {/* Content: mini player (left) + colored sections (right) */}
      <div className={`p-4 lg:p-5 ${hasMiniPlayer ? 'flex flex-col lg:flex-row lg:items-center gap-5' : ''}`}>
        {/* Left: Mini video player */}
        {hasMiniPlayer && (
          <div className="shrink-0 flex justify-center lg:justify-start">
            <MiniSegmentPlayer
              videoUrl={videoUrl}
              startTime={startTime!}
              endTime={endTime!}
              sceneIndex={sceneIndex || 1}
              onRefreshUrl={onRefreshUrl}
            />
          </div>
        )}

        {/* Right: Colored section cards */}
        <div className="flex-1 space-y-2.5 min-w-0">
          {/* Scene Description — light blue */}
          <div className="rounded-xl bg-blue-50/50 dark:bg-blue-950/10 border border-blue-100/60 dark:border-blue-900/20 px-4 py-3">
            <span className="text-xs font-bold text-blue-700 dark:text-blue-400 block mb-1">{L.sceneDescription}</span>
            <p className="text-sm text-foreground leading-relaxed">{sceneDescription}</p>
          </div>

          {/* Character Actions — indigo */}
          {characterActions && (
            <div className="rounded-xl bg-indigo-50/40 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-900/20 px-4 py-3">
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-400 block mb-1">{L.characterActions}</span>
              <p className="text-sm text-foreground leading-relaxed">{characterActions}</p>
            </div>
          )}

          {/* Original Dialogue — sky blue */}
          {originalDialogue && (
            <div className="rounded-xl bg-sky-50/40 dark:bg-sky-950/10 border border-sky-100/50 dark:border-sky-900/20 px-4 py-3">
              <span className="text-xs font-bold text-sky-700 dark:text-sky-400 block mb-1">{L.originalDialogue}</span>
              <p className="text-sm text-foreground italic leading-relaxed">{originalDialogue}</p>
            </div>
          )}

          {/* Translated Dialogue — violet (hidden when same language / similar to original) */}
          {resolvedTranslation && originalDialogue && !isSimilarText(resolvedTranslation, originalDialogue) && (
            <div className="rounded-xl bg-violet-50/40 dark:bg-violet-950/10 border border-violet-100/50 dark:border-violet-900/20 px-4 py-3">
              <span className="text-xs font-bold text-violet-700 dark:text-violet-400 block mb-1">{L.translatedDialogue}</span>
              <p className="text-sm text-foreground leading-relaxed">{resolvedTranslation}</p>
            </div>
          )}

          {/* Subtitle Text — rose */}
          {subtitleText && (
            <div className="rounded-xl bg-rose-50/40 dark:bg-rose-950/10 border border-rose-100/50 dark:border-rose-900/20 px-4 py-3">
              <span className="text-xs font-bold text-rose-700 dark:text-rose-400 block mb-1">{L.subtitleText}</span>
              <p className="text-sm text-foreground leading-relaxed">{subtitleText}</p>
            </div>
          )}

          {/* Production Tips — amber */}
          {productionTips && (
            <div className="rounded-xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-100/50 dark:border-amber-900/20 px-4 py-3">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-400 block mb-1">{L.productionTips}</span>
              <p className="text-sm text-foreground/80 italic leading-relaxed">{productionTips}</p>
            </div>
          )}

          {/* Key Frame — emerald */}
          {keyFrame && (
            <div className="rounded-xl bg-emerald-50/40 dark:bg-emerald-950/10 border border-emerald-100/50 dark:border-emerald-900/20 px-4 py-3">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 block mb-1">{L.keyFrame}</span>
              <p className="text-sm text-foreground leading-relaxed">{keyFrame}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ScriptScene({
  timeRange, duration, sceneType, visualDescription, characterActions,
  originalDialogue, translatedDialogue, chineseDialogue, visualDirection, productIntegration,
  productionNotes, emotionalTone,
}: ScriptSceneProps) {
  const resolvedTranslation = translatedDialogue || chineseDialogue;
  return (
    <div className="rounded-2xl border border-border/60 bg-card shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-5 py-3 border-b border-border/30">
        <div className="flex items-center gap-2.5">
          <Badge variant="secondary" className="text-[10px] font-semibold uppercase rounded-lg">{sceneType}</Badge>
          <Badge variant="default" className="text-xs font-mono rounded-lg bg-primary/90">{timeRange}</Badge>
        </div>
        <span className="text-xs text-muted-foreground">{duration}s</span>
      </div>

      {/* Content */}
      <div className="p-4 lg:p-5 space-y-3">
        <div className="rounded-xl bg-blue-50/50 dark:bg-blue-950/10 border border-blue-100/60 dark:border-blue-900/20 px-4 py-3">
          <span className="text-xs font-bold text-blue-700 dark:text-blue-400 block mb-1">Visual Description</span>
          <p className="text-sm text-foreground leading-relaxed">{visualDescription}</p>
          {characterActions && <p className="text-xs text-muted-foreground mt-1.5">{characterActions}</p>}
        </div>

        <div className="rounded-xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/20 px-4 py-3">
          <span className="text-xs font-bold text-amber-700 dark:text-amber-400 block mb-1">Dialogue</span>
          <p className="text-sm italic text-foreground">"{originalDialogue}"</p>
          {resolvedTranslation && originalDialogue && !isSimilarText(resolvedTranslation, originalDialogue) && (
            <p className="text-xs text-muted-foreground mt-1">{resolvedTranslation}</p>
          )}
        </div>

        {(visualDirection || productIntegration) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {visualDirection && (
              <div className="rounded-xl bg-indigo-50/40 dark:bg-indigo-950/10 border border-indigo-100/50 dark:border-indigo-900/20 px-4 py-3">
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-400 block mb-1">Direction</span>
                <p className="text-xs text-foreground">{visualDirection}</p>
              </div>
            )}
            {productIntegration && (
              <div className="rounded-xl bg-emerald-50/40 dark:bg-emerald-950/10 border border-emerald-100/50 dark:border-emerald-900/20 px-4 py-3">
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 block mb-1">Product Integration</span>
                <p className="text-xs text-foreground">{productIntegration}</p>
              </div>
            )}
          </div>
        )}

        {emotionalTone && (
          <div className="rounded-xl bg-violet-50/40 dark:bg-violet-950/10 border border-violet-100/50 dark:border-violet-900/20 px-4 py-3">
            <span className="text-xs font-bold text-violet-700 dark:text-violet-400 block mb-1">Emotional Tone</span>
            <p className="text-xs text-foreground">{emotionalTone}</p>
          </div>
        )}
      </div>

      {productionNotes && (
        <div className="px-5 py-3 bg-amber-50/30 dark:bg-amber-950/5 border-t border-border/30">
          <div className="flex items-start gap-1.5">
            <Lightbulb className="h-3.5 w-3.5 text-amber-600 mt-0.5 shrink-0" />
            <p className="text-xs text-foreground/80">{productionNotes}</p>
          </div>
        </div>
      )}
    </div>
  );
}
