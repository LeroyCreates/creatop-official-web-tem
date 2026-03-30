import { useState, useCallback } from "react";
import { Copy, Check } from "lucide-react";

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
      .filter(w => !/^[.,!?;:\u2014-]+$/.test(w));

    const wordMap = new Map<string, number>();
    words.forEach(word => {
      const clean = word.replace(/^[.,!?;:\u2014-]+|[.,!?;:\u2014-]+$/g, "");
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

    // Optimal range: 80-200 chars for TikTok captions
    if (charCount < 50) return "Too short - add more context for better engagement";
    if (charCount >= 80 && charCount <= 200) return `✓ Sweet spot! ${charCount} characters is optimal for TikTok engagement`;
    if (charCount > 200 && charCount < 2200) return `Good length at ${charCount} chars - tells a complete story`;
    if (charCount > 2200) return "Exceeds TikTok limit - trim down for posting";

    return null;
  };

  const getBarColor = () => {
    if (percentage <= 80) return "bg-green-500";
    if (percentage <= 95) return "bg-blue-500";
    if (percentage <= 100) return "bg-yellow-500";
    return "bg-red-500";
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

  return (
    <div className="space-y-4">
      {/* Platform Selector */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <label className="block mb-4 text-lg font-semibold text-foreground">
          What are you writing?
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {Object.entries(PLATFORM_LIMITS).map(([key, field]) => (
            <button
              key={key}
              onClick={() => setFieldType(key as FieldType)}
              className={`rounded-lg p-3 text-left transition ${
                fieldType === key
                  ? "bg-gradient-to-r from-primary to-primary-glow text-white shadow-lg"
                  : "bg-muted hover:bg-muted/80 text-foreground border border-border"
              }`}
            >
              <p className="font-medium text-sm">{field.label}</p>
              <p className="text-xs mt-1 opacity-75">{field.limit} max</p>
            </button>
          ))}
        </div>
      </div>

      {/* Text Input */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <label className="block mb-3 text-lg font-semibold text-foreground">
          {currentLimit.label}
        </label>
        <p className="text-xs text-muted-foreground mb-3">{currentLimit.description}</p>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Enter your ${currentLimit.label.toLowerCase()} here...`}
          className="w-full h-48 rounded-lg border border-input bg-background px-4 py-3 text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
          maxLength={currentLimit.limit + 100}
        />

        <div className="mt-4 flex gap-3">
          <button
            onClick={() => setText("")}
            className="px-4 py-2 rounded-lg border border-input hover:bg-muted text-foreground font-medium transition"
          >
            Clear
          </button>

          <button
            onClick={handleCopy}
            className={`px-4 py-2 rounded-lg font-medium transition flex items-center gap-2 ${
              copied
                ? "bg-green-500/20 text-green-600 border border-green-300"
                : "border border-input hover:bg-muted text-foreground"
            }`}
          >
            {copied ? (
              <>
                <Check size={16} /> Copied!
              </>
            ) : (
              <>
                <Copy size={16} /> Copy Text
              </>
            )}
          </button>
        </div>
      </div>

      {/* Character Budget - Segmented Progress Bar */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 space-y-6">
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-lg font-semibold text-foreground">Character Budget</p>
            <p className={`text-2xl font-bold ${percentage > 100 ? "text-red-600" : "text-primary"}`}>
              {charCount} / {currentLimit.limit}
            </p>
          </div>

          {/* Segmented Progress Bar with Zones */}
          <div className="relative h-4 bg-muted rounded-full overflow-hidden flex">
            {/* Safe Zone (0-80%) */}
            <div
              className="bg-green-500 transition-all duration-200"
              style={{ width: `${Math.min(80, percentage)}%` }}
            />
            {/* Optimal Zone (80-95%) */}
            {percentage > 80 && (
              <div
                className="bg-blue-500 transition-all duration-200"
                style={{ width: `${Math.min(percentage - 80, 15)}%` }}
              />
            )}
            {/* Near Limit Zone (95-100%) */}
            {percentage > 95 && (
              <div
                className="bg-yellow-500 transition-all duration-200"
                style={{ width: `${Math.min(percentage - 95, 5)}%` }}
              />
            )}
            {/* Over Limit Zone (>100%) */}
            {percentage > 100 && (
              <div
                className="bg-red-500 transition-all duration-200"
                style={{ width: "100%" }}
              />
            )}
          </div>

          <div className="mt-3 flex gap-2 text-xs">
            <span className="px-2 py-1 rounded bg-green-100 text-green-700">Safe: 0-80%</span>
            <span className="px-2 py-1 rounded bg-blue-100 text-blue-700">Optimal: 80-95%</span>
            <span className="px-2 py-1 rounded bg-yellow-100 text-yellow-700">Caution: 95-100%</span>
            <span className="px-2 py-1 rounded bg-red-100 text-red-700">{"Over: >100%"}</span>
          </div>

          <p className={`mt-3 text-sm font-medium ${percentage > 100 ? "text-red-600" : "text-muted-foreground"}`}>
            {getStatusText()}
          </p>

          {percentage > 100 && (
            <p className="mt-3 text-xs bg-red-50 border border-red-200 rounded-lg p-2 text-red-700">
              Your text exceeds the limit. Edit before posting.
            </p>
          )}
        </div>
      </div>

      {/* TikTok-Specific Insights */}
      {fieldType === "tiktok_caption" && getTikTokInsight() && (
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-primary-glow/5 p-5 shadow-sm">
          <p className="text-sm font-medium text-foreground">💡 TikTok Insight</p>
          <p className="text-sm text-muted-foreground mt-2">{getTikTokInsight()}</p>
        </div>
      )}

      {/* Enhanced Statistics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Characters with spaces */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm text-center">
          <p className="text-3xl font-bold text-primary mb-1">{charCount}</p>
          <p className="text-xs text-muted-foreground font-medium">Characters</p>
          <p className="text-xs text-muted-foreground mt-1">(with spaces)</p>
        </div>

        {/* Characters without spaces */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm text-center">
          <p className="text-3xl font-bold text-primary mb-1">{charCountWithoutSpaces}</p>
          <p className="text-xs text-muted-foreground font-medium">Characters</p>
          <p className="text-xs text-muted-foreground mt-1">(no spaces)</p>
        </div>

        {/* Words */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm text-center">
          <p className="text-3xl font-bold text-primary mb-1">{wordCount}</p>
          <p className="text-xs text-muted-foreground font-medium">Words</p>
        </div>

        {/* Sentences */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm text-center">
          <p className="text-3xl font-bold text-primary mb-1">{sentenceCount}</p>
          <p className="text-xs text-muted-foreground font-medium">Sentences</p>
        </div>

        {/* Paragraphs */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm text-center">
          <p className="text-3xl font-bold text-primary mb-1">{paragraphCount}</p>
          <p className="text-xs text-muted-foreground font-medium">Paragraphs</p>
        </div>

        {/* Reading Time */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm text-center">
          <p className="text-lg font-bold text-primary mb-1">{formatTime(readingTimeSeconds, readingTimeMinutes)}</p>
          <p className="text-xs text-muted-foreground font-medium">Reading Time</p>
          <p className="text-xs text-muted-foreground mt-1">(200 wpm)</p>
        </div>

        {/* Speaking Time */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm text-center">
          <p className="text-lg font-bold text-primary mb-1">{formatTime(speakingTimeSeconds, speakingTimeMinutes)}</p>
          <p className="text-xs text-muted-foreground font-medium">Speaking Time</p>
          <p className="text-xs text-muted-foreground mt-1">(150 wpm)</p>
        </div>

        {/* Emojis */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm text-center">
          <p className="text-3xl font-bold text-primary mb-1">{emojiCount}</p>
          <p className="text-xs text-muted-foreground font-medium">Emojis</p>
          <p className="text-xs text-muted-foreground mt-1">(+17% engagement)</p>
        </div>

        {/* Hashtags */}
        <div className="rounded-2xl border border-border/60 bg-card p-5 shadow-sm text-center">
          <p className="text-3xl font-bold text-primary mb-1">{hashtagCount}</p>
          <p className="text-xs text-muted-foreground font-medium">Hashtags</p>
          <p className="text-xs text-muted-foreground mt-1">{hashtagChars} chars</p>
        </div>
      </div>

      {/* Keyword Density Analysis */}
      {keywordDensity.length > 0 && (
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h3 className="font-semibold text-foreground mb-4">Top Keywords</h3>
          <div className="space-y-3">
            {keywordDensity.map((kw, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <div className="flex items-center gap-3 flex-1">
                  <span className="text-sm font-medium text-foreground">{kw.word}</span>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${Math.min(kw.percentage * 10, 100)}%` }}
                    />
                  </div>
                </div>
                <span className="text-xs text-muted-foreground ml-2">
                  {kw.count}x ({kw.percentage.toFixed(1)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Platform Comparison */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h3 className="font-semibold text-foreground mb-4">Platform Limits</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {getPlatformComparison().map((platform) => (
            <div
              key={platform.key}
              className={`rounded-lg p-3 text-center border transition ${
                fieldType === platform.key
                  ? "border-primary bg-primary/5"
                  : "border-border/60 bg-muted/20"
              }`}
            >
              <p className="text-xs font-medium text-muted-foreground mb-1">{platform.name}</p>
              <p
                className={`text-sm font-bold ${
                  charCount > platform.chars ? "text-red-600" : "text-primary"
                }`}
              >
                {charCount}/{platform.chars}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                {charCount > platform.chars
                  ? `+${charCount - platform.chars}`
                  : `${platform.chars - charCount} left`}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Tips */}
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h3 className="font-semibold text-foreground mb-3">Creator Tips</h3>
        <div className="space-y-3 text-sm text-muted-foreground">
          <div>
            <p className="font-medium text-foreground mb-1">TikTok Captions</p>
            <p>80-200 chars performs best. Use line breaks for readability. Emojis boost engagement by 17%.</p>
          </div>
          <div>
            <p className="font-medium text-foreground mb-1">Instagram & YouTube</p>
            <p>Longer captions (100-200 words) encourage deeper engagement. Use hashtags wisely (5-10 optimal).</p>
          </div>
          <div>
            <p className="font-medium text-foreground mb-1">Hashtags & Keywords</p>
            <p>Track keyword density to avoid repetition. Mix branded and discovery hashtags for reach.</p>
          </div>
        </div>
      </div>

      {/* CTA Footer */}
      <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6 sm:p-8 text-center">
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Want AI-written captions?
        </h3>
        <p className="text-muted-foreground">
          Try our Script Generator for engagement-optimized captions
        </p>
      </div>
    </div>
  );
};

export default CharacterCounter;