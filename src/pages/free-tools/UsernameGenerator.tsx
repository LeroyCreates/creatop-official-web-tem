import { useState, useMemo } from "react";
import { Copy, Check, Heart, RotateCcw, Sparkles, Trash2 } from "lucide-react";

interface UsernameItem {
  name: string;
  score: number;
  isFavorite: boolean;
}

const PREFIXES_PRO = ["the", "real", "pro", "official", "my", "just", "hey", "its", "mr", "ms"];
const SUFFIXES_PRO = ["official", "pro", "co", "hq", "live", "zone", "hub", "tv", "daily", "era"];
const PREFIXES_CREATIVE = ["creative", "wild", "epic", "ultra", "super", "mega", "neo", "cyber", "vibe", "dream"];
const SUFFIXES_CREATIVE = ["vibes", "crew", "squad", "collective", "hub", "realm", "world", "galaxy"];
const PREFIXES_MINIMAL = ["_", ""];
const SUFFIXES_MINIMAL = ["_", ""];
const PREFIXES_GAMING = ["dark", "shadow", "cyber", "neo", "apex", "void", "titan", "omega", "xtreme"];
const SUFFIXES_GAMING = ["xx", "gg", "slayer", "master", "elite", "pro", "king", "god"];

const VIBES = [
  { key: "cool", label: "Cool", emoji: "❄️" },
  { key: "cute", label: "Cute", emoji: "🌸" },
  { key: "funny", label: "Funny", emoji: "😄" },
  { key: "mysterious", label: "Mysterious", emoji: "🌙" },
  { key: "bold", label: "Bold", emoji: "⚡" },
];

const STYLES = [
  {
    key: "professional",
    label: "Professional",
    description: "Clean, brandable",
  },
  {
    key: "creative",
    label: "Creative",
    description: "Wordplay, combos",
  },
  {
    key: "fun",
    label: "Fun",
    description: "Playful, quirky",
  },
  {
    key: "minimal",
    label: "Minimal",
    description: "Short, clean",
  },
  {
    key: "gaming",
    label: "Gaming",
    description: "Edgy, powerful",
  },
  {
    key: "aesthetic",
    label: "Aesthetic",
    description: "Soft, dreamy",
  },
];

const PLATFORMS = [
  { name: "TikTok", icon: "🎵", url: (username: string) => `https://www.tiktok.com/@${username}` },
  { name: "Instagram", icon: "📷", url: (username: string) => `https://instagram.com/${username}` },
  { name: "YouTube", icon: "▶️", url: (username: string) => `https://youtube.com/@${username}` },
  { name: "Twitter", icon: "𝕏", url: (username: string) => `https://twitter.com/${username}` },
];

const calculateQualityScore = (username: string): number => {
  let score = 5;

  // Length penalty (shorter is better, 6-16 is ideal)
  if (username.length < 3 || username.length > 20) score -= 2;
  else if (username.length < 6 || username.length > 16) score -= 1;

  // Readability bonus
  const hasNumbers = /\d/.test(username);
  const hasUnderscores = /_/.test(username);
  if (hasNumbers || hasUnderscores) score -= 0.5;

  // Uniqueness check (penalty for common patterns)
  if (/^\d+$/.test(username) || username.match(/(.)\1{2,}/)) score -= 1;

  return Math.max(1, Math.min(5, Math.round(score * 10) / 10));
};

const renderStars = (score: number) => {
  const stars = Math.round(score);
  return "⭐".repeat(stars) + "☆".repeat(5 - stars);
};

const generateUsernames = (
  keywords: string,
  style: string,
  vibe: string
): string[] => {
  const usernames: string[] = [];
  const keywordList = keywords
    .toLowerCase()
    .split(",")
    .map((k) => k.trim())
    .filter((k) => k.length > 0)
    .slice(0, 3);

  if (keywordList.length === 0) return [];

  const createVariation = (base: string, prefix?: string, suffix?: string): string => {
    let result = base;
    if (prefix) result = prefix + result;
    if (suffix) result = result + suffix;
    return result;
  };

  switch (style) {
    case "professional":
      keywordList.forEach((keyword) => {
        usernames.push(keyword);
        usernames.push(`${keyword}official`);
        usernames.push(`real${keyword}`);
        usernames.push(`${keyword}pro`);
        usernames.push(`pro${keyword}`);
        usernames.push(`the${keyword}`);
        PREFIXES_PRO.forEach((prefix) => {
          if ((prefix + keyword).length <= 20) {
            usernames.push(prefix + keyword);
          }
        });
        SUFFIXES_PRO.forEach((suffix) => {
          if ((keyword + suffix).length <= 20) {
            usernames.push(keyword + suffix);
          }
        });
      });
      break;

    case "creative":
      keywordList.forEach((keyword) => {
        PREFIXES_CREATIVE.forEach((prefix) => {
          if ((prefix + keyword).length <= 20) {
            usernames.push(prefix + keyword);
          }
          SUFFIXES_CREATIVE.forEach((suffix) => {
            if ((prefix + keyword + suffix).length <= 20) {
              usernames.push(prefix + keyword + suffix);
            }
          });
        });
      });
      keywordList.forEach((kw1, i) => {
        keywordList.forEach((kw2, j) => {
          if (i !== j && (kw1 + kw2).length <= 20) {
            usernames.push(kw1 + kw2);
          }
        });
      });
      break;

    case "fun":
      keywordList.forEach((keyword) => {
        usernames.push(`${keyword}vibes`);
        usernames.push(`${keyword}zone`);
        usernames.push(`${keyword}era`);
        usernames.push(`the${keyword}life`);
        usernames.push(`${keyword}hub`);
        usernames.push(`${keyword}tv`);
        usernames.push(`just${keyword}`);
        usernames.push(`hey${keyword}`);
        for (let i = 1; i <= 3; i++) {
          usernames.push(`${keyword}${i}`);
        }
      });
      break;

    case "minimal":
      keywordList.forEach((keyword) => {
        usernames.push(keyword);
        usernames.push(`_${keyword}`);
        usernames.push(`${keyword}_`);
        usernames.push(`${keyword.charAt(0).toUpperCase()}${keyword.slice(1)}`);
        for (let i = 1; i <= 5; i++) {
          usernames.push(`${keyword}${i}`);
          usernames.push(`${i}${keyword}`);
        }
      });
      break;

    case "gaming":
      keywordList.forEach((keyword) => {
        PREFIXES_GAMING.forEach((prefix) => {
          if ((prefix + keyword).length <= 20) {
            usernames.push(prefix + keyword);
          }
          SUFFIXES_GAMING.forEach((suffix) => {
            if ((prefix + keyword + suffix).length <= 20) {
              usernames.push(prefix + keyword + suffix);
            }
          });
        });
        usernames.push(`${keyword}slayer`);
        usernames.push(`${keyword}master`);
        usernames.push(`${keyword}elite`);
        for (let i = 1; i <= 2; i++) {
          usernames.push(`${keyword}${i}${i}`);
        }
      });
      break;

    case "aesthetic":
      const aestheticPrefixes = ["soft", "dream", "moon", "star", "sky", "cloud", "flower", "gentle"];
      const aestheticSuffixes = ["ly", "ish", "ing", "ed", "drop", "spell", "muse", "bloom"];
      keywordList.forEach((keyword) => {
        aestheticPrefixes.forEach((prefix) => {
          if ((prefix + keyword).length <= 20) {
            usernames.push(prefix + keyword);
          }
        });
        aestheticSuffixes.forEach((suffix) => {
          if ((keyword + suffix).length <= 20) {
            usernames.push(keyword + suffix);
          }
        });
        usernames.push(`${keyword}moon`);
        usernames.push(`${keyword}star`);
        usernames.push(`${keyword}sky`);
      });
      break;

    default:
      break;
  }

  // Filter and deduplicate
  return Array.from(new Set(usernames))
    .filter((u) => u.length >= 3 && u.length <= 24 && /^[a-z0-9_]*$/.test(u))
    .sort(() => Math.random() - 0.5)
    .slice(0, 12);
};

const UsernameGenerator = () => {
  const [keywords, setKeywords] = useState("");
  const [keywordTags, setKeywordTags] = useState<string[]>([]);
  const [style, setStyle] = useState<string>("creative");
  const [vibe, setVibe] = useState<string>("cool");
  const [usernamesData, setUsernamesData] = useState<UsernameItem[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [favorites, setFavorites] = useState<UsernameItem[]>([]);

  const handleKeywordInput = (value: string) => {
    setKeywords(value);
    // Auto-parse if comma is entered
    if (value.includes(",")) {
      const tags = value
        .split(",")
        .map((k) => k.trim())
        .filter((k) => k.length > 0);
      setKeywordTags(tags);
      setKeywords("");
    }
  };

  const addKeywordTag = (tag: string) => {
    if (tag.trim() && !keywordTags.includes(tag.trim()) && keywordTags.length < 3) {
      setKeywordTags([...keywordTags, tag.trim()]);
      setKeywords("");
    }
  };

  const removeKeywordTag = (index: number) => {
    setKeywordTags(keywordTags.filter((_, i) => i !== index));
  };

  const handleGenerate = () => {
    const allKeywords = [...keywordTags, keywords].filter((k) => k.trim()).join(",");
    const generated = generateUsernames(allKeywords, style, vibe);
    const newData = generated.map((name) => ({
      name,
      score: calculateQualityScore(name),
      isFavorite: favorites.some((f) => f.name === name),
    }));
    setUsernamesData(newData);
  };

  const toggleFavorite = (index: number) => {
    const item = usernamesData[index];
    const newIsFavorite = !item.isFavorite;

    setUsernamesData((prev) =>
      prev.map((u, i) =>
        i === index ? { ...u, isFavorite: newIsFavorite } : u
      )
    );

    if (newIsFavorite) {
      setFavorites([...favorites, item]);
    } else {
      setFavorites(favorites.filter((f) => f.name !== item.name));
    }
  };

  const handleGenerateMore = () => {
    const allKeywords = [...keywordTags, keywords].filter((k) => k.trim()).join(",");
    const generated = generateUsernames(allKeywords, style, vibe);
    const newData = generated.map((name) => ({
      name,
      score: calculateQualityScore(name),
      isFavorite: favorites.some((f) => f.name === name),
    }));
    setUsernamesData([...usernamesData, ...newData]);
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const clearAllFavorites = () => {
    setFavorites([]);
    setUsernamesData((prev) =>
      prev.map((item) => ({ ...item, isFavorite: false }))
    );
  };

  const sortedUsernames = useMemo(() => {
    const favs = usernamesData.filter((u) => u.isFavorite);
    const others = usernamesData.filter((u) => !u.isFavorite);
    return [...favs, ...others];
  }, [usernamesData]);

  return (
    <div className="space-y-6 pb-8">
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

        @keyframes popIn {
          0% {
            opacity: 0;
            transform: scale(0.8);
          }
          70% {
            transform: scale(1.05);
          }
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }

        @keyframes heartBeat {
          0%, 100% {
            transform: scale(1);
          }
          50% {
            transform: scale(1.2);
          }
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            max-height: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            max-height: 500px;
            transform: translateY(0);
          }
        }

        .animate-fadeInUp {
          animation: fadeInUp 0.6s ease-out forwards;
        }

        .animate-popIn {
          animation: popIn 0.4s ease-out forwards;
        }

        .animate-shimmer {
          background-size: 200% 100%;
          animation: shimmer 3s infinite;
        }

        .animate-heartBeat {
          animation: heartBeat 0.5s ease-in-out;
        }

        .animate-slideUp {
          animation: slideUp 0.4s ease-out forwards;
        }

        .keyword-tag {
          animation: popIn 0.3s ease-out;
        }

        .username-card {
          animation: fadeInUp 0.5s ease-out forwards;
        }

        .shimmer-gradient {
          background: linear-gradient(
            90deg,
            transparent,
            rgba(255, 255, 255, 0.3),
            transparent
          );
          background-size: 200% 100%;
        }
      `}</style>

      {/* Header */}
      <div className="space-y-2 animate-fadeInUp">
        <div className="flex items-center gap-2">
          <Sparkles className="w-6 h-6 text-primary" />
          <h1 className="text-3xl sm:text-4xl font-bold bg-gradient-to-r from-primary via-blue-500 to-primary bg-clip-text text-transparent">
            Premium Username Generator
          </h1>
        </div>
        <p className="text-muted-foreground text-lg">
          Create the perfect username for your brand in seconds
        </p>
      </div>

      {/* Input Section - Premium Card */}
      <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 p-6 sm:p-8 space-y-6 shadow-lg hover:shadow-xl transition-shadow duration-300 animate-fadeInUp" style={{ animationDelay: "0.1s" }}>

        {/* Keywords Input with Tags */}
        <div className="space-y-4">
          <label className="block text-lg font-semibold text-foreground">
            Your Keywords or Interests
          </label>

          {/* Tag Display */}
          {keywordTags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {keywordTags.map((tag, idx) => (
                <div
                  key={idx}
                  className="keyword-tag rounded-full px-3 py-1 bg-gradient-to-r from-primary/20 to-blue-500/20 border border-primary/40 text-primary text-sm font-medium flex items-center gap-2 hover:border-primary/60 transition-colors"
                >
                  {tag}
                  <button
                    onClick={() => removeKeywordTag(idx)}
                    className="ml-1 hover:scale-110 transition-transform"
                  >
                    {"×"}
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Input Field */}
          <input
            type="text"
            value={keywords}
            onChange={(e) => handleKeywordInput(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === "Enter" && keywords.trim()) {
                addKeywordTag(keywords);
              }
            }}
            placeholder={keywordTags.length >= 3 ? "Maximum 3 keywords reached" : "e.g., beauty, makeup, style"}
            disabled={keywordTags.length >= 3}
            className="w-full rounded-xl h-12 border border-border/40 bg-background/50 px-4 text-foreground placeholder-muted-foreground focus:border-primary/60 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          />

          <p className="text-xs text-muted-foreground">
            Enter keywords and press Enter or comma. Up to 3 keywords for richer combinations.
          </p>
        </div>

        {/* Vibe Selector - Premium Circles */}
        <div className="space-y-4">
          <label className="block text-lg font-semibold text-foreground">
            Pick Your Vibe
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
            {VIBES.map((v, idx) => (
              <button
                key={v.key}
                onClick={() => setVibe(v.key)}
                className={`w-20 h-20 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all duration-300 cursor-pointer ${
                  vibe === v.key
                    ? "border-primary bg-primary/10 shadow-lg shadow-primary/15 -translate-y-1 scale-105"
                    : "border-border/40 hover:border-primary/40 hover:bg-primary/5 hover:-translate-y-1 hover:shadow-lg"
                }`}
                style={{
                  animation: vibe === v.key ? "popIn 0.4s ease-out" : "none",
                }}
              >
                <span className="text-2xl">{v.emoji}</span>
                <span className="text-xs font-semibold text-foreground">{v.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Style Selector - Premium Pills */}
        <div className="space-y-4">
          <label className="block text-lg font-semibold text-foreground">
            Generation Style
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {STYLES.map((s, idx) => (
              <button
                key={s.key}
                onClick={() => setStyle(s.key)}
                className={`rounded-xl px-4 py-2.5 border transition-all duration-300 ${
                  style === s.key
                    ? "border-primary bg-primary text-primary-foreground shadow-md"
                    : "border-border/40 hover:border-primary/30 hover:bg-primary/5 text-foreground"
                }`}
              >
                <p className="font-semibold text-sm">{s.label}</p>
                <p className={`text-xs mt-1 ${style === s.key ? "opacity-90" : "opacity-65"}`}>
                  {s.description}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Generate Button - Premium Gradient with Shimmer */}
        <button
          onClick={handleGenerate}
          disabled={keywordTags.length === 0 && !keywords.trim()}
          className="w-full px-6 py-3 rounded-xl bg-gradient-to-r from-primary to-blue-500 text-white font-semibold hover:shadow-lg hover:shadow-primary/30 active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed duration-300 relative overflow-hidden group"
        >
          <div className="shimmer-gradient group-hover:animate-shimmer absolute inset-0" />
          <span className="relative flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4" />
            Generate Usernames
          </span>
        </button>
      </div>

      {/* Favorites Section */}
      {favorites.length > 0 && (
        <div className="rounded-2xl border border-pink-200/40 bg-gradient-to-b from-pink-50/30 to-pink-50/10 dark:from-pink-950/20 dark:to-pink-950/5 p-6 sm:p-8 space-y-4 shadow-md animate-slideUp" style={{ animationDelay: "0.2s" }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Heart className="w-5 h-5 text-pink-500 fill-pink-500" />
              <h2 className="text-lg font-semibold text-foreground">
                Your Favorites ({favorites.length})
              </h2>
            </div>
            {favorites.length > 0 && (
              <button
                onClick={clearAllFavorites}
                className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs text-muted-foreground hover:text-red-500 hover:bg-red-500/5 transition-colors"
              >
                <Trash2 className="w-3 h-3" />
                Clear
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {favorites.map((item, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-pink-200/60 bg-gradient-to-b from-white to-pink-50/30 dark:from-card dark:to-card/60 p-4 hover:shadow-md hover:border-pink-300/80 hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer"
                style={{
                  animation: "fadeInUp 0.5s ease-out",
                  animationDelay: `${idx * 50}ms`,
                }}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-lg font-semibold font-mono text-foreground">
                      @{item.name}
                    </p>
                    <span className="text-xs text-muted-foreground">
                      {item.name.length} characters • {renderStars(item.score)}
                    </span>
                  </div>
                  <button
                    onClick={() => copyToClipboard(`@${item.name}`, -1)}
                    className="p-2 rounded-lg hover:bg-pink-100/50 dark:hover:bg-pink-900/30 transition-colors"
                  >
                    <Copy className="w-4 h-4 text-pink-500" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!usernamesData.length && keywordTags.length === 0 && !keywords.trim() && (
        <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 p-12 sm:p-16 text-center space-y-4 animate-fadeInUp" style={{ animationDelay: "0.15s" }}>
          <div className="text-6xl mb-4">✨</div>
          <h3 className="text-2xl font-semibold text-foreground">
            Ready to find your perfect username?
          </h3>
          <p className="text-muted-foreground text-lg max-w-md mx-auto">
            Enter keywords and hit Generate to discover usernames tailored to your vibe and style.
          </p>
        </div>
      )}

      {/* Results Section */}
      {usernamesData.length > 0 && (
        <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 p-6 sm:p-8 space-y-6 shadow-lg animate-fadeInUp" style={{ animationDelay: "0.2s" }}>

          {/* Header with Generate More */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-foreground">
                Generated Usernames
              </h2>
              <p className="text-sm text-muted-foreground mt-1">
                {usernamesData.length} options available
              </p>
            </div>
            <button
              onClick={handleGenerateMore}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-primary/20 to-blue-500/20 border border-primary/40 text-primary hover:from-primary/30 hover:to-blue-500/30 hover:border-primary/60 text-sm font-semibold transition-all duration-300 hover:shadow-md active:scale-95"
              title="Generate 12 more usernames"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Generate 12 More</span>
            </button>
          </div>

          {/* Username Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedUsernames.map((item, i) => (
              <div
                key={i}
                className="username-card rounded-xl border border-border/40 bg-gradient-to-b from-card to-card/80 p-4 hover:shadow-md hover:border-primary/30 hover:-translate-y-0.5 transition-all duration-300 group"
                style={{
                  animation: "fadeInUp 0.5s ease-out",
                  animationDelay: `${i * 50}ms`,
                }}
              >
                <div className="space-y-3">
                  {/* Username and Info */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-lg font-semibold font-mono text-foreground truncate">
                        @{item.name}
                      </p>
                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                        <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full font-medium">
                          {item.name.length} chars
                        </span>
                        <span className="text-sm">{renderStars(item.score)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Platform Availability */}
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    {PLATFORMS.map((platform) => (
                      <a
                        key={platform.name}
                        href={platform.url(item.name)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 rounded-md bg-background/50 hover:bg-primary/20 text-xs font-medium text-foreground hover:text-primary transition-all hover:scale-110 active:scale-95"
                        title={`Check on ${platform.name}`}
                      >
                        {platform.icon}
                      </a>
                    ))}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2 pt-2 border-t border-border/20">
                    <button
                      onClick={() => copyToClipboard(`@${item.name}`, i)}
                      className="flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-background/50 hover:bg-primary/10 text-foreground hover:text-primary transition-all active:scale-95 font-medium text-sm"
                      title="Copy username"
                    >
                      {copiedIndex === i ? (
                        <>
                          <Check className="h-4 w-4 text-green-500" />
                          <span>Copied!</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={() => toggleFavorite(i)}
                      className={`flex-1 flex items-center justify-center gap-2 px-3 py-2 rounded-lg transition-all active:scale-95 font-medium text-sm ${
                        item.isFavorite
                          ? "bg-pink-500/20 text-pink-500 border border-pink-500/40 hover:bg-pink-500/30"
                          : "bg-background/50 text-muted-foreground hover:text-pink-500 hover:bg-pink-500/10"
                      }`}
                      title="Add to favorites"
                      style={{
                        animation: item.isFavorite ? "heartBeat 0.5s ease-in-out" : "none",
                      }}
                    >
                      <Heart
                        className="h-4 w-4"
                        fill={item.isFavorite ? "currentColor" : "none"}
                      />
                      <span>{item.isFavorite ? "Saved" : "Save"}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Tips Section */}
          <div className="rounded-xl bg-gradient-to-br from-accent/10 to-primary/10 border border-accent/20 p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <h4 className="font-semibold text-foreground">Pro Tips for Choosing</h4>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-muted-foreground">
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold">{"→"}</span>
                <span>Shorter usernames (6-16 chars) are more memorable</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold">{"→"}</span>
                <span>Easy to spell and pronounce</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold">{"→"}</span>
                <span>Reflect your niche or personal brand</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold">{"→"}</span>
                <span>Avoid excessive numbers or special characters</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold">{"→"}</span>
                <span>Check availability across multiple platforms</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-primary font-bold">{"→"}</span>
                <span>Heart your favorites to save them!</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {/* CTA Footer */}
      <div className="rounded-2xl border border-gradient-to-r from-primary/40 to-blue-500/40 bg-gradient-to-br from-primary/5 to-blue-500/5 p-6 sm:p-8 text-center space-y-3 animate-fadeInUp" style={{ animationDelay: "0.3s" }}>
        <h3 className="text-xl font-bold bg-gradient-to-r from-primary to-blue-500 bg-clip-text text-transparent">
          Want advanced channel branding?
        </h3>
        <p className="text-muted-foreground text-base">
          Try our AI-powered Deep Chat for complete channel optimization strategy and personalized insights
        </p>
        <button className="mx-auto mt-2 px-6 py-2 rounded-lg bg-gradient-to-r from-primary to-blue-500 text-white font-semibold hover:shadow-lg hover:shadow-primary/30 transition-all active:scale-95">
          Explore Deep Chat {"→"}
        </button>
      </div>
    </div>
  );
};

export default UsernameGenerator;
