import { useState, useMemo } from "react";
import { Heart, RotateCcw, Sparkles, Trash2, User } from "lucide-react";
import FreeToolHero from "@/components/FreeToolHero";
import {
  ToolPanel,
  CopyButton,
  SuccessConfetti,
  EmptyState,
} from "@/components/free-tools";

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
  const [hasGenerated, setHasGenerated] = useState(false);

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
    if (newData.length > 0) setHasGenerated(true);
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
    <div className="space-y-6 pb-8 p-4 sm:p-6">
      <SuccessConfetti trigger={hasGenerated} />
      <FreeToolHero toolId="username-generator" />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2 space-y-6">
          <ToolPanel
            title="Configure"
            description="Add up to 3 keywords and pick a vibe"
            icon={<User className="h-5 w-5" />}
          >
            <div className="space-y-5">
              <div>
                <label className="block mb-2 text-sm font-semibold text-foreground">Keywords</label>
                {keywordTags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-2">
                    {keywordTags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="rounded-full bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-300 px-3 py-1.5 text-sm border border-violet-200/50 flex items-center gap-2"
                      >
                        {tag}
                        <button type="button" onClick={() => removeKeywordTag(idx)} className="hover:scale-110 transition-transform">×</button>
                      </span>
                    ))}
                  </div>
                )}
                <input
                  type="text"
                  value={keywords}
                  onChange={(e) => handleKeywordInput(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && keywords.trim()) addKeywordTag(keywords);
                  }}
                  placeholder={keywordTags.length >= 3 ? "Maximum 3 keywords" : "beauty, makeup, style..."}
                  disabled={keywordTags.length >= 3}
                  className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 disabled:opacity-50"
                />
                <p className="text-xs text-muted-foreground mt-2">Press Enter or comma to add. Up to 3.</p>
              </div>

              <div>
                <label className="block mb-2 text-sm font-semibold text-foreground">Vibe</label>
                <div className="grid grid-cols-5 gap-2">
                  {VIBES.map((v) => (
                    <button
                      key={v.key}
                      type="button"
                      onClick={() => setVibe(v.key)}
                      className={`rounded-xl border px-2 py-2 text-xs font-medium transition-all ${
                        vibe === v.key
                          ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-500/25"
                          : "border-border/60 bg-background hover:border-violet-400/60 text-foreground"
                      }`}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block mb-2 text-sm font-semibold text-foreground">Style</label>
                <div className="grid grid-cols-2 gap-2">
                  {STYLES.map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setStyle(s.key)}
                      className={`rounded-xl border px-3 py-2 text-left transition-all ${
                        style === s.key
                          ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-500/25"
                          : "border-border/60 bg-background hover:border-violet-400/60 text-foreground"
                      }`}
                    >
                      <p className="text-sm font-semibold">{s.label}</p>
                      <p className={`text-xs ${style === s.key ? "opacity-90" : "opacity-70"}`}>{s.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={keywordTags.length === 0 && !keywords.trim()}
                className="w-full bg-violet-600 hover:bg-violet-700 text-white rounded-xl shadow-lg shadow-violet-500/25 px-6 py-3 font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Sparkles className="h-4 w-4" />
                Generate Usernames
              </button>
            </div>
          </ToolPanel>

          {favorites.length > 0 && (
            <ToolPanel
              title={`Favorites (${favorites.length})`}
              icon={<Heart className="h-5 w-5" />}
              size="compact"
              toolbar={
                <button
                  type="button"
                  onClick={clearAllFavorites}
                  className="flex items-center gap-1 px-2 py-1 rounded-lg text-xs text-muted-foreground hover:text-red-500 transition-colors"
                >
                  <Trash2 className="w-3 h-3" /> Clear
                </button>
              }
            >
              <div className="space-y-2">
                {favorites.map((item, idx) => (
                  <div key={idx} className="flex items-center justify-between rounded-xl border border-border/60 bg-background px-3 py-2">
                    <span className="font-mono text-sm font-semibold text-foreground truncate">@{item.name}</span>
                    <CopyButton value={`@${item.name}`} label="" size="icon" />
                  </div>
                ))}
              </div>
            </ToolPanel>
          )}
        </div>

        <div className="lg:col-span-3">
          <ToolPanel
            title="Generated Usernames"
            description={usernamesData.length > 0 ? `${usernamesData.length} options` : "Hit Generate to begin"}
            icon={<Sparkles className="h-5 w-5" />}
            toolbar={
              usernamesData.length > 0 ? (
                <button
                  type="button"
                  onClick={handleGenerateMore}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border/60 hover:border-violet-400/60 text-xs font-semibold text-foreground transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> 12 More
                </button>
              ) : undefined
            }
          >
            {usernamesData.length === 0 ? (
              <EmptyState
                icon={<Sparkles className="h-5 w-5" />}
                title="Ready to find your username?"
                description="Add keywords on the left and click Generate."
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {sortedUsernames.map((item, i) => (
                  <div
                    key={i}
                    className="rounded-2xl p-4 border border-border/60 bg-background/80 backdrop-blur shadow-sm hover:shadow-md hover:border-violet-400/40 transition-all"
                  >
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <p className="text-base font-semibold font-mono text-foreground truncate">@{item.name}</p>
                      <span className="text-xs rounded-full bg-violet-50 dark:bg-violet-950/30 text-violet-700 px-2 py-0.5 border border-violet-200/50">
                        {item.name.length} chars
                      </span>
                    </div>
                    <p className="text-sm mb-3">{renderStars(item.score)}</p>
                    <div className="flex gap-1.5 mb-3">
                      {PLATFORMS.map((platform) => (
                        <a
                          key={platform.name}
                          href={platform.url(item.name)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2 py-0.5 rounded-md bg-muted/40 hover:bg-violet-100 dark:hover:bg-violet-950/40 text-[11px] font-medium text-muted-foreground hover:text-violet-700 transition-colors"
                          title={`Check on ${platform.name}`}
                        >
                          {platform.name}
                        </a>
                      ))}
                    </div>
                    <div className="flex gap-2 pt-3 border-t border-border/40">
                      <CopyButton value={`@${item.name}`} label="Copy" className="flex-1" />
                      <button
                        type="button"
                        onClick={() => toggleFavorite(i)}
                        className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                          item.isFavorite
                            ? "bg-violet-600 text-white border-violet-600"
                            : "border-border/60 bg-background hover:border-violet-400/60 text-foreground"
                        }`}
                      >
                        <Heart className="h-3.5 w-3.5" fill={item.isFavorite ? "currentColor" : "none"} />
                        {item.isFavorite ? "Saved" : "Save"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ToolPanel>
        </div>
      </div>
    </div>
  );
};


export default UsernameGenerator;
