import { useState } from "react";
import { Type } from "lucide-react";

const CHARACTER_LIMITS = {
  caption: {
    label: "TikTok Caption",
    limit: 2200,
    description: "Maximum characters for video captions",
  },
  bio: {
    label: "Bio",
    limit: 80,
    description: "Maximum characters for profile bio",
  },
  comment: {
    label: "Comment",
    limit: 150,
    description: "Maximum characters for a comment",
  },
  username: {
    label: "Username",
    limit: 24,
    description: "Maximum characters for TikTok username",
  },
};

type FieldType = keyof typeof CHARACTER_LIMITS;

const CharacterCounter = () => {
  const [text, setText] = useState("");
  const [fieldType, setFieldType] = useState<FieldType>("caption");

  const currentLimit = CHARACTER_LIMITS[fieldType];
  const charCount = text.length;
  const percentage = (charCount / currentLimit.limit) * 100;

  // Calculate word count
  const wordCount = text
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0).length;

  // Calculate sentence count
  const sentenceCount = text
    .split(/[.!?]+/)
    .filter((s) => s.trim().length > 0).length;

  // Estimate reading time (average 200 words per minute)
  const readingTimeSeconds = Math.ceil((wordCount / 200) * 60);
  const readingTimeMinutes = Math.ceil(readingTimeSeconds / 60);

  const getBarColor = () => {
    if (percentage <= 80) return "bg-green-500";
    if (percentage <= 95) return "bg-yellow-500";
    return "bg-red-500";
  };

  const getStatusText = () => {
    const remaining = currentLimit.limit - charCount;
    if (remaining < 0) {
      return `Over by ${Math.abs(remaining)} characters`;
    }
    return `${remaining} characters remaining`;
  };

  const formatReadingTime = () => {
    if (wordCount === 0) return "0 seconds";
    if (readingTimeMinutes > 0) return `~${readingTimeMinutes} minute${readingTimeMinutes > 1 ? "s" : ""}`;
    return `~${readingTimeSeconds} second${readingTimeSeconds > 1 ? "s" : ""}`;
  };

  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-glow text-white shadow-lg">
              <Type className="h-7 w-7" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
            TikTok Character Counter
          </h1>
          <p className="mt-2 text-muted-foreground">
            Real-time character and word counting for TikTok
          </p>
        </div>

        {/* Field Type Selector */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <label className="block mb-4 text-lg font-semibold text-foreground">
            What are you writing?
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Object.entries(CHARACTER_LIMITS).map(([key, field]) => (
              <button
                key={key}
                onClick={() => setFieldType(key as FieldType)}
                className={`rounded-lg p-3 text-center transition ${
                  fieldType === key
                    ? "bg-gradient-to-r from-primary to-primary-glow text-white shadow-lg"
                    : "bg-muted hover:bg-muted/80 text-foreground border border-border"
                }`}
              >
                <p className="font-medium text-sm">{field.label}</p>
                <p className="text-xs mt-1 opacity-75">{field.limit} chars</p>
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
            maxLength={currentLimit.limit + 50}
          />

          <div className="mt-4 flex gap-3">
            <button
              onClick={() => setText("")}
              className="px-4 py-2 rounded-lg border border-input hover:bg-muted text-foreground font-medium transition"
            >
              Clear
            </button>

            <button
              onClick={() => {
                navigator.clipboard.writeText(text);
                // Simple feedback
                alert("Text copied to clipboard!");
              }}
              className="px-4 py-2 rounded-lg border border-input hover:bg-muted text-foreground font-medium transition"
            >
              Copy Text
            </button>
          </div>
        </div>

        {/* Character Progress */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <p className="text-lg font-semibold text-foreground">Characters</p>
              <p className={`text-2xl font-bold ${percentage > 100 ? "text-red-600" : "text-primary"}`}>
                {charCount} / {currentLimit.limit}
              </p>
            </div>

            {/* Progress Bar */}
            <div className="relative h-3 bg-muted rounded-full overflow-hidden">
              <div
                className={`h-full ${getBarColor()} transition-all duration-200`}
                style={{ width: `${Math.min(percentage, 100)}%` }}
              />
            </div>

            <p className={`mt-2 text-sm font-medium ${percentage > 100 ? "text-red-600" : "text-muted-foreground"}`}>
              {getStatusText()}
            </p>

            {percentage > 100 && (
              <p className="mt-2 text-xs bg-red-50 border border-red-200 rounded-lg p-2 text-red-700">
                ⚠️ Your text exceeds the limit for this field. Please edit before posting.
              </p>
            )}
          </div>
        </div>

        {/* Statistics Grid */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Words */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm text-center">
            <p className="text-3xl font-bold text-primary mb-1">{wordCount}</p>
            <p className="text-xs text-muted-foreground font-medium">Words</p>
          </div>

          {/* Sentences */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm text-center">
            <p className="text-3xl font-bold text-primary mb-1">{sentenceCount}</p>
            <p className="text-xs text-muted-foreground font-medium">Sentences</p>
          </div>

          {/* Reading Time */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm text-center">
            <p className="text-lg font-bold text-primary mb-1">{formatReadingTime()}</p>
            <p className="text-xs text-muted-foreground font-medium">Est. Reading Time</p>
          </div>

          {/* Average Word Length */}
          <div className="rounded-2xl border border-border bg-card p-5 shadow-sm text-center">
            <p className="text-3xl font-bold text-primary mb-1">
              {wordCount > 0 ? (charCount / wordCount).toFixed(1) : "0"}
            </p>
            <p className="text-xs text-muted-foreground font-medium">Avg. Chars/Word</p>
          </div>
        </div>

        {/* Tips */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="font-semibold text-foreground mb-3">Writing Tips for TikTok</h3>
          <div className="space-y-3 text-sm text-muted-foreground">
            <div>
              <p className="font-medium text-foreground mb-1">✓ Captions (2200 chars)</p>
              <p>Use the full space for stories, context, and engaging hooks. Most creators use 100-200 characters.</p>
            </div>
            <div>
              <p className="font-medium text-foreground mb-1">✓ Bio (80 chars)</p>
              <p>Keep it clear and benefit-focused. Example: "Beauty tutorials + skincare tips 💄"</p>
            </div>
            <div>
              <p className="font-medium text-foreground mb-1">✓ Comments (150 chars)</p>
              <p>Replies are limited. Keep them punchy and engaging to encourage responses.</p>
            </div>
            <div>
              <p className="font-medium text-foreground mb-1">✓ Username (24 chars)</p>
              <p>Make it memorable, easy to spell, and relevant to your niche.</p>
            </div>
            <div>
              <p className="font-medium text-foreground mb-1">✓ Pro Tip</p>
              <p>Shorter captions often perform better (80-100 chars). Use line breaks for readability!</p>
            </div>
          </div>
        </div>

        {/* CTA Footer */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6 sm:p-8 text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Want AI-written captions?
          </h3>
          <p className="text-muted-foreground">
            Try our Script Generator for engagement-optimized captions →
          </p>
        </div>
      </div>
    </div>
  );
};

export default CharacterCounter;
