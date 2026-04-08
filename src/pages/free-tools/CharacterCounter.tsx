import { useState, useCallback } from "react";
import { Type, Hash, BarChart3, TrendingUp } from "lucide-react";
import { ToolPanel, ResultStat, CopyButton, EmptyState } from "@/components/free-tools";

const PLATFORM_LIMITS = {
  tiktok_caption: {
    label: "TikTok Caption",
    limit: 2200,
    category: "TikTok",
    description: "Maximum characters for video captions",
  },
  tiktok_bio: {
    label: "TikTok Bio",
    limit: 80,
    category: "TikTok",
    description: "Maximum characters for profile bio",
  },
  tiktok_comment: {
    label: "TikTok Comment",
    limit: 150,
    category: "TikTok",
    description: "Maximum characters for a comment",
  },
  tiktok_username: {
    label: "TikTok Username",
    limit: 24,
    category: "TikTok",
    description: "Maximum characters for username",
  },
  instagram_caption: {
    label: "Instagram Caption",
    limit: 2200,
    category: "Instagram",
    description: "Maximum characters for carousel/post captions",
  },
  youtube_title: {
    label: "YouTube Title",
    limit: 100,
    category: "YouTube",
    description: "Maximum characters for video title",
  },
  twitter: {
    label: "Twitter/X Post",
    limit: 280,
    category: "Twitter/X",
    description: "Maximum characters per post",
  },
};

type FieldType = keyof typeof PLATFORM_LIMITS;

interface KeywordDensity {
  word: string;
  count: number;
  percentage: number;
}

const CharacterCounter = () => {
  const [text, setText] = useState("");
  const [fieldType, setFieldType] = useState<FieldType>("tiktok_caption");

  // ===== CORE CALCULATIONS (unchanged) =====
  const currentLimit = PLATFORM_LIMITS[fieldType];
  const charCount = text.length;
  const charCountWithoutSpaces = text.replace(/\s/g, "").length;
  const percentage = (charCount / currentLimit.limit) * 100;

  const wordCount = text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;

  const sentenceCount = text
    .split(/[.!?]+/)
    .filter((s) => s.trim().length > 0).length;

  const paragraphCount = text
    .split(/\n+/)
    .filter((p) => p.trim().length > 0).length;

  const emojiRegex = /(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])/g;
  const emojiCount = (text.match(emojiRegex) || []).length;

  const hashtagRegex = /#[\w\u4e00-\u9fa5]+/g;
  const hashtags = text.match(hashtagRegex) || [];
  const hashtagCount = hashtags.length;

  const readingTimeSeconds = Math.ceil((wordCount / 200) * 60);
  const speakingTimeSeconds = Math.ceil((wordCount / 150) * 60);

  const getKeywordDensity = (): KeywordDensity[] => {
    if (wordCount === 0) return [];
    const words = text
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 2)
      .filter((w) => !/^[.,!?;:—-]+$/.test(w));

    const wordMap = new Map<string, number>();
    words.forEach((word) => {
      const clean = word.replace(/^[.,!?;:—-]+|[.,!?;:—-]+$/g, "");
      if (clean.length > 2) {
        wordMap.set(clean, (wordMap.get(clean) || 0) + 1);
      }
    });

    return Array.from(wordMap.entries())
      .map(([word, count]) => ({
        word,
        count,
        percentage: (count / words.length) * 100,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  };

  const keywordDensity = getKeywordDensity();

  const platformComparison = [
    { key: "tiktok_caption" as FieldType, name: "TikTok", chars: 2200 },
    { key: "instagram_caption" as FieldType, name: "Instagram", chars: 2200 },
    { key: "youtube_title" as FieldType, name: "YouTube", chars: 100 },
    { key: "twitter" as FieldType, name: "Twitter/X", chars: 280 },
  ];

  const getBarColor = (pct: number) => {
    if (pct > 100) return "bg-red-500";
    if (pct >= 90) return "bg-amber-500";
    return "bg-gradient-to-r from-violet-500 to-fuchsia-500";
  };

  const remaining = currentLimit.limit - charCount;
  const overLimit = remaining < 0;

  return (
    <div className="space-y-6">
      {/* Platform selector */}
      <ToolPanel
        title="Choose a platform"
        description="Pick where you'll post and we'll track its character budget."
        icon={<TrendingUp className="h-5 w-5" />}
        size="compact"
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {Object.entries(PLATFORM_LIMITS).map(([key, field]) => {
            const active = fieldType === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setFieldType(key as FieldType)}
                className={`rounded-2xl border px-4 py-3 text-left transition-all ${
                  active
                    ? "border-violet-500/60 bg-gradient-to-br from-violet-500/10 to-fuchsia-500/10 shadow-sm shadow-violet-500/20"
                    : "border-border/60 bg-background/60 hover:border-violet-400/50 hover:bg-violet-500/5"
                }`}
              >
                <p className={`text-sm font-semibold ${active ? "text-violet-700 dark:text-violet-300" : "text-foreground"}`}>
                  {field.label}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Max <span className="font-semibold text-foreground">{field.limit}</span>
                </p>
              </button>
            );
          })}
        </div>
      </ToolPanel>

      {/* Editor + stats grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ToolPanel
            title="Your text"
            description={currentLimit.description}
            icon={<Type className="h-5 w-5" />}
            toolbar={
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setText("")}
                  className="rounded-xl border border-border/60 bg-background px-3 py-1.5 text-xs font-medium text-muted-foreground hover:text-foreground hover:border-violet-400/50 transition"
                >
                  Clear
                </button>
                <CopyButton value={text} label="Copy" />
              </div>
            }
          >
            <div className="relative">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={`Enter your ${currentLimit.label.toLowerCase()} here...`}
                className="w-full min-h-[240px] resize-y rounded-2xl border border-border/60 bg-background px-5 py-4 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500/40 transition"
              />
              <div className="pointer-events-none absolute bottom-3 right-4 rounded-full bg-background/80 px-2.5 py-0.5 text-xs font-medium text-muted-foreground backdrop-blur">
                {charCount}/{currentLimit.limit}
              </div>
            </div>

            {/* Budget bar */}
            <div className="mt-5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-muted-foreground uppercase tracking-wider">
                  {currentLimit.label} budget
                </span>
                <span className={`font-semibold tabular-nums ${overLimit ? "text-red-500" : "text-foreground"}`}>
                  {overLimit
                    ? `Over by ${Math.abs(remaining)}`
                    : `${remaining} remaining`}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${getBarColor(percentage)}`}
                  style={{ width: `${Math.min(percentage, 100)}%` }}
                />
              </div>
            </div>
          </ToolPanel>
        </div>

        <ToolPanel
          title="Stats"
          icon={<BarChart3 className="h-5 w-5" />}
          size="compact"
        >
          {charCount === 0 ? (
            <EmptyState
              icon={<Type className="h-5 w-5" />}
              title="Start typing"
              description="Live counts and reading time will appear here."
            />
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <ResultStat label="Characters" value={charCount} tone="violet" />
              <ResultStat label="No spaces" value={charCountWithoutSpaces} tone="default" />
              <ResultStat label="Words" value={wordCount} tone="violet" />
              <ResultStat label="Sentences" value={sentenceCount} tone="default" />
              <ResultStat label="Paragraphs" value={paragraphCount} tone="default" />
              <ResultStat label="Emojis" value={emojiCount} tone="default" />
              <ResultStat label="Hashtags" value={hashtagCount} tone="default" />
              <ResultStat label="Read sec" value={readingTimeSeconds} tone="default" unit="s" />
              <ResultStat label="Speak sec" value={speakingTimeSeconds} tone="default" unit="s" />
            </div>
          )}
        </ToolPanel>
      </div>

      {/* Per-platform progress */}
      <ToolPanel title="Platform fit" icon={<Hash className="h-5 w-5" />} size="compact">
        <div className="grid gap-4 sm:grid-cols-2">
          {platformComparison.map((platform) => {
            const pct = (charCount / platform.chars) * 100;
            const over = charCount > platform.chars;
            return (
              <div
                key={platform.key}
                className="rounded-2xl border border-border/60 bg-background/80 p-4"
              >
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold text-foreground">{platform.name}</p>
                  <p className={`text-xs font-medium tabular-nums ${over ? "text-red-500" : "text-muted-foreground"}`}>
                    {charCount}/{platform.chars}
                  </p>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${getBarColor(pct)}`}
                    style={{ width: `${Math.min(pct, 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </ToolPanel>

      {/* Top keywords */}
      {keywordDensity.length > 0 && (
        <ToolPanel title="Top keywords" icon={<TrendingUp className="h-5 w-5" />} size="compact">
          <div className="space-y-3">
            {keywordDensity.map((kw, idx) => (
              <div key={idx}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-semibold text-foreground">{kw.word}</span>
                  <span className="text-xs text-muted-foreground tabular-nums">
                    {kw.count}x · {kw.percentage.toFixed(1)}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all duration-500"
                    style={{ width: `${Math.min(kw.percentage * 10, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </ToolPanel>
      )}
    </div>
  );
};

export default CharacterCounter;
