import { useState, useMemo } from "react";
import { Copy, Check, Heart, RotateCcw } from "lucide-react";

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
  { key: "cool", label: "Cool", emoji: "" },
  { key: "cute", label: "Cute", emoji: "" },
  { key: "funny", label: "Funny", emoji: "" },
  { key: "mysterious", label: "Mysterious", emoji: "" },
  { key: "bold", label: "Bold", emoji: "" },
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
  { name: "TikTok", icon: "", url: (username: string) => `https://www.tiktok.com/@${username}` },
  { name: "Instagram", icon: "", url: (username: string) => `https://instagram.com/${username}` },
  { name: "YouTube", icon: "", url: (username: string) => `https://youtube.com/@${username}` },
  { name: "Twitter", icon: "", url: (username: string) => `https://twitter.com/${username}` },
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
  return "".repeat(stars) + "".repeat(5 - stars);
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
  const [style, setStyle] = useState<string>("creative");
  const [vibe, setVibe] = useState<string>("cool");
  const [usernamesData, setUsernamesData] = useState<UsernameItem[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleGenerate = () => {
    const generated = generateUsernames(keywords, style, vibe);
    const newData = generated.map((name) => ({
      name,
      score: calculateQualityScore(name),
      isFavorite: false,
    }));
    setUsernamesData(newData);
  };

  const toggleFavorite = (index: number) => {
    setUsernamesData((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, isFavorite: !item.isFavorite } : item
      )
    );
  };

  const handleGenerateMore = () => {
    const currentFavorites = usernamesData.filter((u) => u.isFavorite);
    const generated = generateUsernames(keywords, style, vibe);
    const newData = generated.map((name) => ({
      name,
      score: calculateQualityScore(name),
      isFavorite: false,
    }));
    setUsernamesData([...currentFavorites, ...newData]);
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const sortedUsernames = useMemo(() => {
    const favorites = usernamesData.filter((u) => u.isFavorite);
    const others = usernamesData.filter((u) => !u.isFavorite);
    return [...favorites, ...others];
  }, [usernamesData]);

  return (
    <div className="space-y-4">
      {/* Input Section */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm sm:p-8 space-y-6">
        {/* Keywords Input */}
        <div>
          <label className="block mb-3 text-lg font-semibold text-foreground">
            Your Keywords or Interests
          </label>
          <input
            type="text"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
            placeholder="e.g., beauty, makeup, style (up to 3, separated by commas)"
            className="w-full rounded-lg border border-input bg-background px-4 py-3 text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <p className="text-xs text-muted-foreground mt-2">
            Enter up to 3 keywords for richer combinations. We'll blend them together!
          </p>
        </div>

        {/* Vibe Selector */}
        <div>
          <label className="block mb-3 text-lg font-semibold text-foreground">
            Pick Your Vibe
          </label>
          <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
            {VIBES.map((v) => (
              <button
                key={v.key}
                onClick={() => setVibe(v.key)}
                className={`rounded-lg p-3 text-center transition ${
                  vibe === v.key
                    ? "bg-gradient-to-br from-primary to-primary-glow text-white shadow-lg"
                    : "bg-muted hover:bg-muted/80 text-foreground border border-border"
                }`}
              >
                <p className="text-lg">{v.emoji}</p>
                <p className="text-xs font-medium mt-1">{v.label}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Style Selector */}
        <div>
          <label className="block mb-3 text-lg font-semibold text-foreground">
            Generation Style
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {STYLES.map((s) => (
              <button
                key={s.key}
                onClick={() => setStyle(s.key)}
                className={`rounded-lg p-3 text-center transition ${
                  style === s.key
                    ? "bg-gradient-to-br from-primary to-primary-glow text-white shadow-lg"
                    : "bg-muted hover:bg-muted/80 text-foreground border border-border"
                }`}
              >
                <p className="font-medium text-sm">{s.label}</p>
                <p className="text-xs mt-1 opacity-75">{s.description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Generate Button */}
        <button
          onClick={handleGenerate}
          disabled={!keywords.trim()}
          className="w-full px-6 py-3 rounded-lg bg-gradient-to-r from-primary to-primary-glow text-white font-semibold hover:shadow-lg hover:shadow-primary/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Generate Usernames
        </button>
      </div>

      {/* Results */}
      {usernamesData.length > 0 && (
        <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm sm:p-8 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">
              Generated Usernames ({usernamesData.length})
            </h2>
            <button
              onClick={handleGenerateMore}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted hover:bg-muted/80 text-foreground text-sm transition"
              title="Generate 12 more usernames"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Generate 12 more</span>
            </button>
          </div>

          <div className="space-y-2">
            {sortedUsernames.map((item, i) => (
              <div
                key={i}
                className={`flex items-center justify-between gap-3 rounded-lg border p-4 transition ${
                  item.isFavorite
                    ? "border-primary/40 bg-primary/5"
                    : "border-border/60 bg-muted/30 hover:border-primary/30 hover:bg-muted/50"
                }`}
              >
                {/* Username & Score */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-mono font-bold text-foreground">
                      @{item.name}
                    </p>
                    <span className="text-xs bg-muted px-2 py-1 rounded text-muted-foreground">
                      {item.name.length} chars
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Quality:</span>
                    <span className="text-sm">{renderStars(item.score)}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {/* Copy Button */}
                  <button
                    onClick={() => copyToClipboard(`@${item.name}`, i)}
                    className="p-2 rounded-lg hover:bg-background transition text-muted-foreground hover:text-foreground"
                    title="Copy username"
                  >
                    {copiedIndex === i ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>

                  {/* Favorite Button */}
                  <button
                    onClick={() => toggleFavorite(i)}
                    className={`p-2 rounded-lg transition ${
                      item.isFavorite
                        ? "text-red-500 bg-red-500/10"
                        : "text-muted-foreground hover:text-red-500"
                    }`}
                    title="Add to favorites"
                  >
                    <Heart className="h-4 w-4" fill={item.isFavorite ? "currentColor" : "none"} />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Availability Check */}
          <div className="mt-6 rounded-lg bg-muted/50 p-4 space-y-2">
            <h4 className="font-semibold text-foreground text-sm">
              Check Availability on Platforms
            </h4>
            <p className="text-xs text-muted-foreground mb-3">
              Click any icon to check if the username is available:
            </p>
            <div className="flex flex-wrap gap-2">
              {usernamesData.length > 0 &&
                PLATFORMS.map((platform) => (
                  <a
                    key={platform.name}
                    href={platform.url(usernamesData[0].name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-3 py-2 rounded-lg bg-background hover:bg-primary/10 border border-border/60 text-foreground text-sm transition"
                    title={`Check on ${platform.name}`}
                  >
                    {platform.icon} {platform.name}
                  </a>
                ))}
            </div>
          </div>

          {/* Tips */}
          <div className="rounded-lg bg-gradient-to-br from-accent/10 to-primary/10 p-4">
            <h4 className="font-semibold text-foreground text-sm mb-2">Tips for Choosing</h4>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li>Shorter usernames (6-16 chars) are more memorable</li>
              <li>Easy to spell and pronounce</li>
              <li>Reflect your niche or personal brand</li>
              <li>Avoid excessive numbers or special characters</li>
              <li>Check availability across multiple platforms</li>
              <li>Heart your favorites to save them!</li>
            </ul>
          </div>
        </div>
      )}

      {!usernamesData.length && keywords.trim() && (
        <div className="rounded-2xl border border-border/60 bg-card p-6 text-center">
          <p className="text-muted-foreground">
            Click "Generate Usernames" to see suggestions based on your vibe and style
          </p>
        </div>
      )}

      {/* CTA Footer */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6 sm:p-8 text-center">
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Want advanced channel branding?
        </h3>
        <p className="text-muted-foreground">
          Try our AI-powered Deep Chat for complete channel optimization strategy
        </p>
      </div>
    </div>
  );
};

export default UsernameGenerator;