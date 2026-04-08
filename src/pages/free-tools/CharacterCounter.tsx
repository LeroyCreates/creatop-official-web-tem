import { useState, useCallback, useEffect } from "react";
import { Copy, Check, TrendingUp } from "lucide-react";
import FreeToolHero from "@/components/FreeToolHero";

const PLATFORM_LIMITS = {
  tiktok_caption: {
    label: "TikTok Caption",
    limit: 2200,
    category: "TikTok",
    description: "Maximum characters for video captions",
    emoji: "🎬",
  },
  tiktok_bio: {
    label: "TikTok Bio",
    limit: 80,
    category: "TikTok",
    description: "Maximum characters for profile bio",
    emoji: "👤",
  },
  tiktok_comment: {
    label: "TikTok Comment",
    limit: 150,
    category: "TikTok",
    description: "Maximum characters for a comment",
    emoji: "💬",
  },
  tiktok_username: {
    label: "TikTok Username",
    limit: 24,
    category: "TikTok",
    description: "Maximum characters for username",
    emoji: "@",
  },
  instagram_caption: {
    label: "Instagram Caption",
    limit: 2200,
    category: "Instagram",
    description: "Maximum characters for carousel/post captions",
    emoji: "📸",
  },
  youtube_title: {
    label: "YouTube Title",
    limit: 100,
    category: "YouTube",
    description: "Maximum characters for video title",
    emoji: "▶️",
  },
  twitter: {
    label: "Twitter/X Post",
    limit: 280,
    category: "Twitter/X",
    description: "Maximum characters per post",
    emoji: "𝕏",
  },
};

type FieldType = keyof typeof PLATFORM_LIMITS;

interface KeywordDensity {
  word: string;
  count: number;
  percentage: number;
}

interface AnimatedCountProps {
  value: number;
  delay?: number;
}

const AnimatedCount = ({ value, delay = 0 }: AnimatedCountProps) => {
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDisplayValue(value);
    }, delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return <span>{displayValue}</span>;
};

const CharacterCounter = () => {
  const [text, setText] = useState("");
  const [fieldType, setFieldType] = useState<FieldType>("tiktok_caption");
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [text]);

  // ===== CORE CALCULATIONS =====
  const currentLimit = PLATFORM_LIMITS[fieldType];
  const charCount = text.length;
  const charCountWithoutSpaces = text.replace(/\s/g, "").length;
  const percentage = (charCount / currentLimit.limit) * 100;

  // Word count
  const wordCount = text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;

  // Sentence count
  const sentenceCount = text
    .split(/[.!?]+/)
    .filter((s) => s.trim().length > 0).length;

  // Paragraph count
  const paragraphCount = text
    .split(/\n+/)
    .filter((p) => p.trim().length > 0).length;

  // Emoji count
  const emojiRegex = /(\u00a9|\u00ae|[\u2000-\u3300]|\ud83c[\ud000-\udfff]|\ud83d[\ud000-\udfff]|\ud83e[\ud000-\udfff])/g;
  const emojiCount = (text.match(emojiRegex) || []).length;

  // Hashtag count
  const hashtagRegex = /#[\w\u4e00-\u9fa5]+/g;
  const hashtags = text.match(hashtagRegex) || [];
  const hashtagCount = hashtags.length;
  const hashtagChars = hashtags.join("").length;

  // Reading time (200 words/min)
  const readingTimeSeconds = Math.ceil((wordCount / 200) * 60);
  const readingTimeMinutes = Math.ceil(readingTimeSeconds / 60);

  // Speaking time (150 words/min)
  const speakingTimeSeconds = Math.ceil((wordCount / 150) * 60);
  const speakingTimeMinutes = Math.ceil(speakingTimeSeconds / 60);

  // Keyword density analysis - top 5 words
  const getKeywordDensity = (): KeywordDensity[] => {
    if (wordCount === 0) return [];

    const words = text
      .toLowerCase()
      .split(/\s+/)
      .filter(w => w.length > 2)
      .filter(w => !/^[.,!?;:—-]+$/.test(w));

    const wordMap = new Map<string, number>();
    words.forEach(word => {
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

  // Platform comparison
  const getPlatformComparison = () => {
    const platforms = [
      { key: "tiktok_caption" as FieldType, name: "TikTok Caption", chars: 2200 },
      { key: "instagram_caption" as FieldType, name: "Instagram", chars: 2200 },
      { key: "youtube_title" as FieldType, name: "YouTube Title", chars: 100 },
      { key: "twitter" as FieldType, name: "Twitter/X", chars: 280 },
    ];
    return platforms;
  };

  // TikTok-specific insights
  const getTikTokInsight = () => {
    if (charCount === 0) return null;

    if (charCount < 50) return "Too short - add more context for better engagement";
    if (charCount >= 80 && charCount <= 200) return `✓ Sweet spot! ${charCount} characters is optimal for TikTok engagement`;
    if (charCount > 200 && charCount < 2200) return `Good length at ${charCount} chars - tells a complete story`;
    if (charCount > 2200) return "Exceeds TikTok limit - trim down for posting";

    return null;
  };

  const getStatusText = () => {
    const remaining = currentLimit.limit - charCount;
    if (remaining < 0) {
      return `Over by ${Math.abs(remaining)} character${Math.abs(remaining) !== 1 ? "s" : ""}`;
    }
    return `${remaining} character${remaining !== 1 ? "s" : ""} remaining`;
  };

  const formatTime = (seconds: number, minutes: number) => {
    if (wordCount === 0) return "0s";
    if (minutes > 0) return `~${minutes}m`;
    return `~${seconds}s`;
  };

  const getCharCountColor = () => {
    if (percentage <= 80) return "from-emerald-500 to-teal-500";
    if (percentage <= 95) return "from-blue-500 to-cyan-500";
    if (percentage <= 100) return "from-amber-500 to-orange-500";
    return "from-red-500 to-pink-500";
  };

  return (
    <div className="space-y-6">
      <FreeToolHero toolId="character-counter" />
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes progressPulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.7;
          }
        }

        @keyframes countUp {
          from {
            opacity: 0;
            transform: translateY(8px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes barFill {
          from {
            width: 0%;
          }
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(-12px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes shimmer {
          0% {
            background-position: -1000px 0;
          }
          100% {
            background-position: 1000px 0;
          }
        }

        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out forwards;
        }

        .animate-scaleIn {
          animation: scaleIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
        }

        .animate-countUp {
          animation: countUp 0.5s ease-out;
        }

        .animate-slideIn {
          animation: slideIn 0.4s ease-out;
        }

        .animate-progressPulse {
          animation: progressPulse 2s ease-in-out infinite;
        }

        .platform-card-stagger:nth-child(1) { animation-delay: 0ms; }
        .platform-card-stagger:nth-child(2) { animation-delay: 60ms; }
        .platform-card-stagger:nth-child(3) { animation-delay: 120ms; }
        .platform-card-stagger:nth-child(4) { animation-delay: 180ms; }
        .platform-card-stagger:nth-child(5) { animation-delay: 240ms; }
        .platform-card-stagger:nth-child(6) { animation-delay: 300ms; }
        .platform-card-stagger:nth-child(7) { animation-delay: 360ms; }

        .stat-card-stagger:nth-child(1) { animation-delay: 100ms; }
        .stat-card-stagger:nth-child(2) { animation-delay: 150ms; }
        .stat-card-stagger:nth-child(3) { animation-delay: 200ms; }
        .stat-card-stagger:nth-child(4) { animation-delay: 250ms; }
        .stat-card-stagger:nth-child(5) { animation-delay: 300ms; }
        .stat-card-stagger:nth-child(6) { animation-delay: 350ms; }
        .stat-card-stagger:nth-child(7) { animation-delay: 400ms; }
        .stat-card-stagger:nth-child(8) { animation-delay: 450ms; }
        .stat-card-stagger:nth-child(9) { animation-delay: 500ms; }
      `}</style>

      {/* Platform Selector - Premium Grid Cards */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card via-card to-card/80 p-6 sm:p-8 shadow-sm backdrop-blur-sm">
        <div className="flex items-center gap-2 mb-5">
          <h2 className="text-xl font-semibold text-foreground">What are you writing?</h2>
          <TrendingUp size={20} className="text-primary/60" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3.5 gap-3">
          {Object.entries(PLATFORM_LIMITS).map(([key, field], idx) => (
            <button
              key={key}
              onClick={() => setFieldType(key as FieldType)}
              className={`platform-card-stagger animate-fadeInUp rounded-xl p-4 text-left transition-all duration-300 border group cursor-pointer ${
                fieldType === key
                  ? "border-primary/60 bg-gradient-to-br from-primary/10 to-primary/5 shadow-md shadow-primary/10 -translate-y-0.5"
                  : "border-border/40 bg-card/40 hover:border-primary/40 hover:bg-primary/5 hover:-translate-y-0.5 hover:shadow-md"
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <span className="text-2xl">{field.emoji}</span>
                {fieldType === key && (
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                )}
              </div>
              <p className="font-semibold text-sm text-foreground group-hover:text-primary transition-colors">
                {field.label}
              </p>
              <p className="text-xs text-muted-foreground/70 mt-1.5">
                Max: <span className="font-medium text-foreground">{field.limit}</span>
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Text Input - Premium Textarea */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card via-card to-card/80 p-6 sm:p-8 shadow-sm backdrop-blur-sm space-y-4 animate-fadeInUp">
        <div>
          <label className="block mb-2 text-base font-semibold text-foreground">
            {currentLimit.label}
          </label>
          <p className="text-xs text-muted-foreground/60 mb-4">{currentLimit.description}</p>
        </div>

        <div className="relative group">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Enter your ${currentLimit.label.toLowerCase()} here...`}
            className="w-full min-h-[220px] rounded-xl border-border/40 bg-background/50 text-base leading-relaxed placeholder-muted-foreground/40 focus:ring-2 focus:ring-primary/20 focus:border-primary/50 shadow-sm transition-all duration-200 resize-none border px-5 py-4 focus:outline-none"
            maxLength={currentLimit.limit + 100}
          />
          <div className="absolute bottom-3 right-3 text-xs font-medium text-muted-foreground/60 pointer-events-none">
            {charCount}/{currentLimit.limit}
          </div>
        </div>

        <div className="flex gap-3 pt-2">
          <button
            onClick={() => setText("")}
            className="px-4 py-2.5 rounded-lg border border-border/40 hover:bg-primary/5 text-foreground font-medium transition-all duration-200 hover:border-primary/40 text-sm"
          >
            Clear
          </button>

          <button
            onClick={handleCopy}
            className={`px-4 py-2.5 rounded-lg font-medium transition-all duration-300 flex items-center gap-2 text-sm ${
              copied
                ? "bg-emerald-500/10 text-emerald-600 border border-emerald-300/50"
                : "border border-border/40 hover:bg-primary/5 text-foreground hover:border-primary/40"
            }`}
          >
            {copied ? (
              <>
                <Check size={16} className="animate-scaleIn" /> Copied!
              </>
            ) : (
              <>
                <Copy size={16} /> Copy Text
              </>
            )}
          </button>
        </div>
      </div>

      {/* Character Budget - Premium Progress Bar */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card via-card to-card/80 p-6 sm:p-8 shadow-sm backdrop-blur-sm space-y-6 animate-fadeInUp">
        <div>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-foreground">Character Budget</h3>
            <div className={`text-3xl font-bold bg-gradient-to-r ${getCharCountColor()} bg-clip-text text-transparent`}>
              {charCount}
            </div>
          </div>

          {/* Enhanced Segmented Progress Bar */}
          <div className="space-y-3">
            <div className="relative h-5 bg-muted/20 rounded-full overflow-hidden border border-border/30">
              {/* Safe Zone (0-80%) */}
              <div
                className="absolute h-full bg-gradient-to-r from-emerald-500 to-teal-400 transition-all duration-500 ease-out rounded-full"
                style={{ width: `${Math.min(percentage, 80)}%` }}
              />
              {/* Optimal Zone (80-95%) */}
              {percentage > 80 && (
                <div
                  className="absolute h-full bg-gradient-to-r from-blue-500 to-cyan-400 transition-all duration-500 ease-out"
                  style={{
                    left: "80%",
                    width: `${Math.min(percentage - 80, 15)}%`,
                  }}
                />
              )}
              {/* Caution Zone (95-100%) */}
              {percentage > 95 && (
                <div
                  className="absolute h-full bg-gradient-to-r from-amber-500 to-orange-400 transition-all duration-500 ease-out"
                  style={{
                    left: "95%",
                    width: `${Math.min(percentage - 95, 5)}%`,
                  }}
                />
              )}
              {/* Over Limit Zone (>100%) */}
              {percentage > 100 && (
                <div
                  className="absolute h-full bg-gradient-to-r from-red-500 to-pink-400 animate-progressPulse"
                  style={{ width: "100%" }}
                />
              )}

              {/* Position Marker */}
              {charCount > 0 && (
                <div
                  className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-0 h-0 transition-all duration-500"
                  style={{ left: `${Math.min(percentage, 100)}%` }}
                >
                  <div className="relative w-4 h-4 -translate-x-2 -translate-y-2">
                    <div className="absolute w-3 h-3 bg-foreground/80 rounded-full shadow-lg" />
                  </div>
                </div>
              )}
            </div>

            {/* Zone Labels */}
            <div className="flex gap-2 text-xs font-medium">
              <span className="px-3 py-1.5 rounded-full bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                Safe
              </span>
              <span className="px-3 py-1.5 rounded-full bg-blue-500/10 text-blue-600 border border-blue-500/20">
                Optimal
              </span>
              <span className="px-3 py-1.5 rounded-full bg-amber-500/10 text-amber-600 border border-amber-500/20">
                Caution
              </span>
              <span className="px-3 py-1.5 rounded-full bg-red-500/10 text-red-600 border border-red-500/20">
                {"Over"}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-border/20">
            <p className={`text-sm font-semibold transition-colors duration-300 ${
              percentage > 100 ? "text-red-600" : "text-emerald-600"
            }`}>
              {getStatusText()}
            </p>
            {percentage > 100 && (
              <div className="mt-3 px-4 py-2.5 rounded-lg bg-red-500/10 border border-red-500/20 flex items-start gap-2">
                <span className="text-base mt-0.5">⚠️</span>
                <p className="text-xs text-red-700 font-medium">Your text exceeds the limit. Edit before posting.</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* TikTok Insights - Dynamic Tips */}
      {fieldType === "tiktok_caption" && getTikTokInsight() && (
        <div className="rounded-xl border-l-4 border-l-primary border border-border/40 bg-gradient-to-br from-primary/5 via-card to-primary/5 p-6 shadow-sm backdrop-blur-sm animate-slideIn">
          <div className="flex items-start gap-3">
            <span className="text-2xl flex-shrink-0 mt-0.5">💡</span>
            <div>
              <p className="text-sm font-semibold text-foreground mb-1">TikTok Insight</p>
              <p className="text-sm text-muted-foreground/80 leading-relaxed">{getTikTokInsight()}</p>
            </div>
          </div>
        </div>
      )}

      {/* Enhanced Statistics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {/* Characters with spaces */}
        <div className="stat-card-stagger animate-fadeInUp rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-5 shadow-sm backdrop-blur-sm text-center hover:border-primary/40 hover:shadow-md transition-all duration-300">
          <p className="text-3xl font-bold bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent mb-1">
            <AnimatedCount value={charCount} delay={100} />
          </p>
          <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-wider">Characters</p>
          <p className="text-xs text-muted-foreground/50 mt-1">(with spaces)</p>
        </div>

        {/* Characters without spaces */}
        <div className="stat-card-stagger animate-fadeInUp rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-5 shadow-sm backdrop-blur-sm text-center hover:border-primary/40 hover:shadow-md transition-all duration-300">
          <p className="text-3xl font-bold bg-gradient-to-r from-blue-500 to-blue-400 bg-clip-text text-transparent mb-1">
            <AnimatedCount value={charCountWithoutSpaces} delay={120} />
          </p>
          <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-wider">No Spaces</p>
          <p className="text-xs text-muted-foreground/50 mt-1">(clean count)</p>
        </div>

        {/* Words */}
        <div className="stat-card-stagger animate-fadeInUp rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-5 shadow-sm backdrop-blur-sm text-center hover:border-primary/40 hover:shadow-md transition-all duration-300">
          <p className="text-3xl font-bold bg-gradient-to-r from-cyan-500 to-blue-400 bg-clip-text text-transparent mb-1">
            <AnimatedCount value={wordCount} delay={140} />
          </p>
          <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-wider">Words</p>
        </div>

        {/* Sentences */}
        <div className="stat-card-stagger animate-fadeInUp rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-5 shadow-sm backdrop-blur-sm text-center hover:border-primary/40 hover:shadow-md transition-all duration-300">
          <p className="text-3xl font-bold bg-gradient-to-r from-teal-500 to-cyan-400 bg-clip-text text-transparent mb-1">
            <AnimatedCount value={sentenceCount} delay={160} />
          </p>
          <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-wider">Sentences</p>
        </div>

        {/* Paragraphs */}
        <div className="stat-card-stagger animate-fadeInUp rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-5 shadow-sm backdrop-blur-sm text-center hover:border-primary/40 hover:shadow-md transition-all duration-300">
          <p className="text-3xl font-bold bg-gradient-to-r from-emerald-500 to-teal-400 bg-clip-text text-transparent mb-1">
            <AnimatedCount value={paragraphCount} delay={180} />
          </p>
          <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-wider">Paragraphs</p>
        </div>

        {/* Reading Time */}
        <div className="stat-card-stagger animate-fadeInUp rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-5 shadow-sm backdrop-blur-sm text-center hover:border-primary/40 hover:shadow-md transition-all duration-300">
          <p className="text-2xl font-bold text-primary mb-1">{formatTime(readingTimeSeconds, readingTimeMinutes)}</p>
          <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-wider">Reading</p>
          <p className="text-xs text-muted-foreground/50 mt-1">(200 wpm)</p>
        </div>

        {/* Speaking Time */}
        <div className="stat-card-stagger animate-fadeInUp rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-5 shadow-sm backdrop-blur-sm text-center hover:border-primary/40 hover:shadow-md transition-all duration-300">
          <p className="text-2xl font-bold text-primary mb-1">{formatTime(speakingTimeSeconds, speakingTimeMinutes)}</p>
          <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-wider">Speaking</p>
          <p className="text-xs text-muted-foreground/50 mt-1">(150 wpm)</p>
        </div>

        {/* Emojis */}
        <div className="stat-card-stagger animate-fadeInUp rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-5 shadow-sm backdrop-blur-sm text-center hover:border-primary/40 hover:shadow-md transition-all duration-300">
          <p className="text-3xl font-bold text-primary mb-1">
            <AnimatedCount value={emojiCount} delay={200} />
          </p>
          <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-wider">Emojis</p>
          <p className="text-xs text-muted-foreground/50 mt-1">(+17% boost)</p>
        </div>

        {/* Hashtags */}
        <div className="stat-card-stagger animate-fadeInUp rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-5 shadow-sm backdrop-blur-sm text-center hover:border-primary/40 hover:shadow-md transition-all duration-300">
          <p className="text-3xl font-bold text-primary mb-1">
            <AnimatedCount value={hashtagCount} delay={220} />
          </p>
          <p className="text-xs text-muted-foreground/60 font-medium uppercase tracking-wider">Hashtags</p>
          <p className="text-xs text-muted-foreground/50 mt-1">{hashtagChars} chars</p>
        </div>
      </div>

      {/* Keyword Density - Horizontal Bar Chart */}
      {keywordDensity.length > 0 && (
        <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card via-card to-card/80 p-6 sm:p-8 shadow-sm backdrop-blur-sm animate-fadeInUp">
          <div className="flex items-center gap-2 mb-6">
            <h3 className="font-semibold text-foreground">Top Keywords</h3>
            <TrendingUp size={18} className="text-primary/60" />
          </div>
          <div className="space-y-4">
            {keywordDensity.map((kw, idx) => (
              <div key={idx} className="group animate-slideIn">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                    {kw.word}
                  </span>
                  <span className="text-xs font-medium text-muted-foreground/60">
                    {kw.count}x ({kw.percentage.toFixed(1)}%)
                  </span>
                </div>
                <div className="h-3 bg-muted/20 rounded-full overflow-hidden border border-border/30 group-hover:border-primary/30 transition-all">
                  <div
                    className="h-full bg-gradient-to-r from-primary to-primary/60 transition-all duration-500 ease-out rounded-full"
                    style={{ width: `${Math.min(kw.percentage * 10, 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Platform Comparison - Compact */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card via-card to-card/80 p-6 sm:p-8 shadow-sm backdrop-blur-sm animate-fadeInUp">
        <div className="flex items-center gap-2 mb-6">
          <h3 className="font-semibold text-foreground">Platform Limits</h3>
          <span className="text-xs font-medium text-muted-foreground/60 ml-auto">How your text fits</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {getPlatformComparison().map((platform) => (
            <div
              key={platform.key}
              className={`rounded-lg p-4 text-center border transition-all duration-300 group hover:shadow-md ${
                fieldType === platform.key
                  ? "border-primary/60 bg-primary/5 shadow-sm"
                  : "border-border/40 bg-muted/20 hover:border-primary/40 hover:bg-primary/5"
              }`}
            >
              <p className="text-xs font-medium text-muted-foreground/60 mb-2 group-hover:text-primary/70 transition-colors">
                {platform.name}
              </p>
              <div className="h-2 bg-muted/40 rounded-full overflow-hidden mb-2.5 border border-border/30">
                <div
                  className={`h-full transition-all duration-500 rounded-full ${
                    charCount > platform.chars
                      ? "bg-gradient-to-r from-red-500 to-pink-400"
                      : "bg-gradient-to-r from-emerald-500 to-teal-400"
                  }`}
                  style={{ width: `${Math.min((charCount / platform.chars) * 100, 100)}%` }}
                />
              </div>
              <p className={`text-sm font-bold transition-colors ${
                charCount > platform.chars ? "text-red-600" : "text-emerald-600"
              }`}>
                {charCount}/{platform.chars}
              </p>
              <p className="text-xs text-muted-foreground/60 mt-1">
                {charCount > platform.chars
                  ? `+${charCount - platform.chars} over`
                  : `${platform.chars - charCount} left`}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Creator Tips */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card via-card to-card/80 p-6 sm:p-8 shadow-sm backdrop-blur-sm animate-fadeInUp">
        <h3 className="font-semibold text-foreground mb-5">Creator Tips</h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border/40 bg-card/40 p-4 hover:border-primary/40 transition-all duration-300">
            <p className="text-sm font-semibold text-foreground mb-2">📱 TikTok Captions</p>
            <p className="text-xs text-muted-foreground/70 leading-relaxed">
              80-200 chars performs best. Use line breaks for readability. Emojis boost engagement by 17%.
            </p>
          </div>
          <div className="rounded-lg border border-border/40 bg-card/40 p-4 hover:border-primary/40 transition-all duration-300">
            <p className="text-sm font-semibold text-foreground mb-2">📸 Instagram & YouTube</p>
            <p className="text-xs text-muted-foreground/70 leading-relaxed">
              Longer captions (100-200 words) encourage deeper engagement. Use hashtags wisely (5-10 optimal).
            </p>
          </div>
          <div className="rounded-lg border border-border/40 bg-card/40 p-4 hover:border-primary/40 transition-all duration-300">
            <p className="text-sm font-semibold text-foreground mb-2">💬 Hashtags & Keywords</p>
            <p className="text-xs text-muted-foreground/70 leading-relaxed">
              Track keyword density to avoid repetition. Mix branded and discovery hashtags for reach.
            </p>
          </div>
        </div>
      </div>

      {/* CTA Footer */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-primary/10 via-primary/5 to-primary/10 p-8 sm:p-10 text-center shadow-sm backdrop-blur-sm hover:shadow-md transition-all duration-300 animate-fadeInUp">
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Want AI-written captions?
        </h3>
        <p className="text-muted-foreground/80 text-sm mb-4">
          Try our Script Generator for engagement-optimized captions
        </p>
        <div className="inline-block px-4 py-2 rounded-lg bg-primary/10 border border-primary/30 text-primary font-medium text-sm hover:bg-primary/20 transition-all duration-300 cursor-pointer">
          Explore Now {"→"}
        </div>
      </div>
    </div>
  );
};

export default CharacterCounter;