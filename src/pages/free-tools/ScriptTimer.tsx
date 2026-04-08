import { useState, useEffect, useMemo } from "react";
import { Clock, AlertCircle, BarChart3, FileText, Film } from "lucide-react";
import { ToolPanel, ResultStat, CopyButton, EmptyState } from "@/components/free-tools";

interface SceneBreakdown {
  index: number;
  text: string;
  words: number;
  chars: number;
  duration: number;
  cumulativeDuration: number;
}

interface WordStats {
  words: number;
  chars: number;
  sentences: number;
  paragraphs: number;
  avgWordsPerSentence: number;
}

const WPM_PRESETS = [
  { label: "Slow", value: 100 },
  { label: "Conversational", value: 130 },
  { label: "Normal", value: 150 },
  { label: "Fast", value: 170 },
  { label: "Rapid", value: 200 },
];

const ScriptTimer = () => {
  const [script, setScript] = useState("");
  const [detectedLanguage, setDetectedLanguage] = useState<"en" | "cn">("en");
  const [customWPM, setCustomWPM] = useState(130);
  const [duration, setDuration] = useState(0);
  const [scenes, setScenes] = useState<SceneBreakdown[]>([]);
  const [wordStats, setWordStats] = useState<WordStats>({
    words: 0,
    chars: 0,
    sentences: 0,
    paragraphs: 0,
    avgWordsPerSentence: 0,
  });

  const detectLanguage = (text: string): "en" | "cn" => {
    const chineseRegex = /[\u4e00-\u9fff]/g;
    const matches = text.match(chineseRegex);
    const chineseRatio = matches ? matches.length / text.length : 0;
    return chineseRatio > 0.1 ? "cn" : "en";
  };

  const calculateStats = (text: string): WordStats => {
    const detected = detectLanguage(text);
    setDetectedLanguage(detected);

    let wordCount = 0;
    let charCount = text.length;
    let sentenceCount = 0;
    let paragraphCount = text.split(/\n\n+/).filter((p) => p.trim()).length;

    if (detected === "en") {
      const words = text.trim().split(/\s+/).filter((w) => w.length > 0);
      wordCount = words.length;
      sentenceCount = text.split(/[.!?]+/).filter((s) => s.trim()).length;
    } else {
      charCount = text.replace(/\s+/g, "").length;
      wordCount = Math.floor(charCount / 2.5);
      sentenceCount = (text.match(/[。！？]/g) || []).length;
      if (sentenceCount === 0) {
        sentenceCount = text.split(/[.!?]+/).filter((s) => s.trim()).length;
      }
    }

    const avgWordsPerSentence = sentenceCount > 0 ? Math.round(wordCount / sentenceCount) : 0;

    return {
      words: wordCount,
      chars: charCount,
      sentences: sentenceCount || 1,
      paragraphs: Math.max(paragraphCount, 1),
      avgWordsPerSentence,
    };
  };

  const generateSceneBreakdown = (text: string, wpm: number): SceneBreakdown[] => {
    const detected = detectLanguage(text);
    const rate = detected === "cn" ? 250 : wpm;

    const paragraphs = text
      .split(/\n\n+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    let cumulativeTime = 0;
    const out: SceneBreakdown[] = [];

    paragraphs.forEach((para, idx) => {
      let paraWordCount = 0;
      if (detected === "en") {
        paraWordCount = para.split(/\s+/).length;
      } else {
        const charCount = para.replace(/\s+/g, "").length;
        paraWordCount = Math.floor(charCount / 2.5);
      }

      const paraDuration = (paraWordCount / rate) * 60;
      cumulativeTime += paraDuration;

      out.push({
        index: idx + 1,
        text: para.substring(0, 80) + (para.length > 80 ? "..." : ""),
        words: paraWordCount,
        chars: para.replace(/\s+/g, "").length,
        duration: paraDuration,
        cumulativeDuration: cumulativeTime,
      });
    });

    return out;
  };

  const calculateDuration = () => {
    if (!script.trim()) {
      setDuration(0);
      setScenes([]);
      setWordStats({ words: 0, chars: 0, sentences: 0, paragraphs: 0, avgWordsPerSentence: 0 });
      return;
    }

    const stats = calculateStats(script);
    setWordStats(stats);

    const newScenes = generateSceneBreakdown(script, customWPM);
    setScenes(newScenes);

    const totalDuration = newScenes.length > 0 ? newScenes[newScenes.length - 1].cumulativeDuration : 0;
    setDuration(totalDuration);
  };

  useEffect(() => {
    calculateDuration();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [script, customWPM]);

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(minutes).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  const tiktokFormats = useMemo(() => {
    const formats = [
      { name: "15s Story", threshold: 15 },
      { name: "60s Standard", threshold: 60 },
      { name: "3min Extended", threshold: 180 },
      { name: "10min Long", threshold: 600 },
    ];
    return formats.map((f) => ({ ...f, fits: duration > 0 && duration <= f.threshold }));
  }, [duration]);

  const currentFormat = useMemo(() => {
    if (duration === 0) return null;
    if (duration <= 15) return "15s Story";
    if (duration <= 60) return "60s Standard";
    if (duration <= 180) return "3min Extended";
    if (duration <= 600) return "10min Long";
    return "Exceeds limit";
  }, [duration]);

  const exceedsLimit = duration > 600;
  const progressPct = Math.min((duration / 600) * 100, 100);
  const progressColor =
    duration > 600 ? "bg-red-500" : duration > 540 ? "bg-amber-500" : "bg-gradient-to-r from-violet-500 to-fuchsia-500";

  return (
    <div className="space-y-6">
      {/* Countdown hero */}
      <ToolPanel size="compact">
        <div className="flex flex-col items-center text-center gap-4 py-4 sm:flex-row sm:justify-between sm:text-left">
          <div className="flex items-center gap-4">
            <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-lg shadow-violet-500/25">
              <Clock className="h-7 w-7" />
            </div>
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Estimated duration
              </p>
              <p className="text-6xl font-bold tabular-nums bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent leading-none mt-1">
                {formatTime(duration)}
              </p>
            </div>
          </div>
          {currentFormat && (
            <div className="rounded-full border border-border/60 bg-background/80 px-4 py-2 backdrop-blur">
              <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                Best fit
              </p>
              <p className="text-sm font-bold text-foreground">{currentFormat}</p>
            </div>
          )}
        </div>

        {exceedsLimit && (
          <div className="mt-4 flex items-start gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 p-4">
            <AlertCircle className="h-5 w-5 text-red-500 mt-0.5 shrink-0" />
            <p className="text-sm font-medium text-red-700 dark:text-red-300">
              Exceeds TikTok 10-minute limit. Consider splitting into{" "}
              {Math.ceil(duration / 600)} separate videos.
            </p>
          </div>
        )}
      </ToolPanel>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Editor */}
        <div className="lg:col-span-2 space-y-6">
          <ToolPanel
            title="Your script"
            description="Separate paragraphs with blank lines for scene breakdown."
            icon={<FileText className="h-5 w-5" />}
            toolbar={
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setScript("")}
                  className="rounded-xl border border-border/60 bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-violet-400/50 transition"
                >
                  Clear
                </button>
                <CopyButton value={script} label="Copy" />
              </div>
            }
          >
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder="Paste your script here... (separate paragraphs with blank lines for scene breakdown)"
              className="w-full min-h-[280px] resize-y rounded-2xl border border-border/60 bg-background px-5 py-4 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500/40 transition"
            />

            {/* Timeline progress */}
            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium uppercase tracking-wider text-muted-foreground">
                  10-min budget
                </span>
                <span className="font-semibold tabular-nums text-foreground">
                  {formatTime(duration)} / 10:00
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${progressColor}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </ToolPanel>

          {/* TikTok format fit */}
          {script.trim() && (
            <ToolPanel title="TikTok format fit" icon={<Film className="h-5 w-5" />} size="compact">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {tiktokFormats.map((f) => (
                  <div
                    key={f.name}
                    className={`rounded-2xl border p-4 text-center transition ${
                      f.fits
                        ? "border-violet-500/60 bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10 shadow-sm"
                        : "border-border/60 bg-background/60 opacity-60"
                    }`}
                  >
                    <p className={`text-2xl font-bold ${f.fits ? "text-violet-600" : "text-muted-foreground"}`}>
                      {f.fits ? "✓" : "—"}
                    </p>
                    <p className="mt-1 text-xs font-semibold text-foreground">{f.name}</p>
                    <p className="text-[10px] text-muted-foreground">{f.threshold}s max</p>
                  </div>
                ))}
              </div>
            </ToolPanel>
          )}

          {/* Scene breakdown */}
          {scenes.length > 0 && (
            <ToolPanel title="Scene breakdown" icon={<BarChart3 className="h-5 w-5" />} size="compact">
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {scenes.map((scene) => (
                  <div
                    key={scene.index}
                    className="rounded-2xl border border-border/60 bg-background/80 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <span className="inline-block rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 px-2.5 py-0.5 text-[10px] font-bold text-white uppercase tracking-wider">
                          Scene {scene.index}
                        </span>
                        <p className="mt-2 text-sm text-foreground line-clamp-2">{scene.text}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                          <span className="rounded-full bg-muted/60 px-2 py-0.5">{scene.words} words</span>
                          <span className="rounded-full bg-muted/60 px-2 py-0.5">{scene.chars} chars</span>
                        </div>
                      </div>
                      <div className="shrink-0 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 px-3 py-2 text-white text-center shadow-sm">
                        <p className="text-[10px] uppercase tracking-wider opacity-90">Dur</p>
                        <p className="text-base font-bold tabular-nums">{formatTime(scene.duration)}</p>
                      </div>
                    </div>
                    <div className="mt-3 h-2 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-500"
                        style={{ width: `${(scene.cumulativeDuration / Math.max(duration, 1)) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </ToolPanel>
          )}

          {!script.trim() && (
            <EmptyState
              icon={<Clock className="h-5 w-5" />}
              title="No script yet"
              description="Paste your script above to instantly calculate duration and view scene breakdown."
            />
          )}
        </div>

        {/* Right column: speed + stats */}
        <div className="space-y-6">
          <ToolPanel title="Speaking speed" size="compact">
            <div className="space-y-4">
              <div>
                <input
                  type="range"
                  min="80"
                  max="200"
                  step="5"
                  value={customWPM}
                  onChange={(e) => setCustomWPM(parseInt(e.target.value))}
                  className="w-full h-2 rounded-full bg-muted appearance-none cursor-pointer accent-violet-600"
                />
                <div className="mt-1 flex justify-between text-[10px] font-semibold text-muted-foreground">
                  <span>80</span>
                  <span>200</span>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-border/60 bg-background/80 px-4 py-3">
                <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                  Current
                </span>
                <span className="text-2xl font-bold tabular-nums bg-gradient-to-r from-violet-600 to-fuchsia-600 bg-clip-text text-transparent">
                  {customWPM} {detectedLanguage === "cn" ? "CPM" : "WPM"}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {WPM_PRESETS.map((preset) => {
                  const active = customWPM === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setCustomWPM(preset.value)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
                        active
                          ? "border-violet-500/60 bg-violet-600 text-white shadow-lg shadow-violet-500/25"
                          : "border-border/60 bg-background text-muted-foreground hover:text-foreground hover:border-violet-400/50"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </ToolPanel>

          <ToolPanel title="Stats" icon={<BarChart3 className="h-5 w-5" />} size="compact">
            {!script.trim() ? (
              <EmptyState
                icon={<FileText className="h-5 w-5" />}
                title="Awaiting script"
                description="Stats appear once you start typing."
              />
            ) : (
              <div className="grid grid-cols-2 gap-3">
                <ResultStat
                  label={detectedLanguage === "en" ? "Words" : "Chars"}
                  value={detectedLanguage === "en" ? wordStats.words : wordStats.chars}
                  tone="violet"
                />
                <ResultStat label="Sentences" value={wordStats.sentences} tone="default" />
                <ResultStat label="Paragraphs" value={wordStats.paragraphs} tone="default" />
                <ResultStat label="Avg w/sent" value={wordStats.avgWordsPerSentence} tone="default" />
              </div>
            )}
          </ToolPanel>
        </div>
      </div>
    </div>
  );
};

export default ScriptTimer;
