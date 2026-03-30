import { useState } from "react";
import { User, Copy, Check, ExternalLink } from "lucide-react";

const PREFIXES = ["creative", "the", "my", "just", "its", "hey", "real", "not", "pro", "mr", "ms"];
const SUFFIXES = ["official", "hq", "co", "daily", "vibes", "era", "zone", "hub", "tv", "pro", "live"];

const generateUsernames = (keyword: string, style: string): string[] => {
  const usernames: string[] = [];
  const keywords = keyword
    .toLowerCase()
    .split(",")
    .map((k) => k.trim())
    .filter((k) => k.length > 0);

  if (keywords.length === 0) return [];

  const k = keywords[0];

  // Generate variations based on style
  switch (style) {
    case "professional":
      keywords.forEach((keyword) => {
        usernames.push(keyword);
        usernames.push(`${keyword}official`);
        usernames.push(`real${keyword}`);
        usernames.push(`${keyword}pro`);
        usernames.push(`pro${keyword}`);
        usernames.push(`the${keyword}`);
      });
      break;

    case "creative":
      PREFIXES.forEach((prefix) => {
        keywords.forEach((keyword) => {
          usernames.push(`${prefix}${keyword}`);
          SUFFIXES.forEach((suffix) => {
            if ((prefix + keyword + suffix).length <= 24) {
              usernames.push(`${prefix}${keyword}${suffix}`);
            }
          });
        });
      });
      break;

    case "fun":
      keywords.forEach((keyword) => {
        usernames.push(`${keyword}vibes`);
        usernames.push(`${keyword}zone`);
        usernames.push(`${keyword}era`);
        usernames.push(`the${keyword}life`);
        usernames.push(`${keyword}hub`);
        usernames.push(`${keyword}tv`);
        for (let i = 1; i <= 5; i++) {
          usernames.push(`${keyword}${i}`);
        }
      });
      break;

    case "minimal":
      keywords.forEach((keyword) => {
        usernames.push(keyword);
        usernames.push(`_${keyword}`);
        usernames.push(`${keyword}_`);
        for (let i = 1; i <= 3; i++) {
          usernames.push(`${keyword}${i}`);
        }
      });
      break;

    default:
      break;
  }

  // Filter by length and remove duplicates
  return Array.from(new Set(usernames))
    .filter((u) => u.length >= 3 && u.length <= 24)
    .slice(0, 12);
};

const UsernameGenerator = () => {
  const [keywords, setKeywords] = useState("");
  const [style, setStyle] = useState<"professional" | "creative" | "fun" | "minimal">("creative");
  const [usernames, setUsernames] = useState<string[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleGenerate = () => {
    const generated = generateUsernames(keywords, style);
    setUsernames(generated);
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const openTikTok = (username: string) => {
    window.open(`https://www.tiktok.com/@${username}`, "_blank");
  };

  const getCharacterCount = (text: string) => {
    return text.length;
  };

  const styles = [
    {
      key: "professional",
      label: "Professional",
      description: "Clean & credible",
    },
    {
      key: "creative",
      label: "Creative",
      description: "Unique & memorable",
    },
    {
      key: "fun",
      label: "Fun",
      description: "Playful & engaging",
    },
    {
      key: "minimal",
      label: "Minimal",
      description: "Simple & timeless",
    },
  ];

  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-glow text-white shadow-lg">
              <User className="h-7 w-7" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
            TikTok Username Generator
          </h1>
          <p className="mt-2 text-muted-foreground">
            Create memorable, available usernames for your TikTok account
          </p>
        </div>

        {/* Input Section */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8 space-y-6">
          {/* Keywords Input */}
          <div>
            <label className="block mb-3 text-lg font-semibold text-foreground">
              Your Keywords or Interests
            </label>
            <input
              type="text"
              value={keywords}
              onChange={(e) => setKeywords(e.target.value)}
              placeholder="e.g., beauty, makeup, cosmetics (separate by commas)"
              className="w-full rounded-lg border border-input bg-background px-4 py-3 text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <p className="text-xs text-muted-foreground mt-2">
              Enter 1-3 keywords separated by commas. Keep it simple!
            </p>
          </div>

          {/* Style Selector */}
          <div>
            <label className="block mb-3 text-lg font-semibold text-foreground">
              Username Style
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {styles.map((s) => (
                <button
                  key={s.key}
                  onClick={() => setStyle(s.key as any)}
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
        {usernames.length > 0 && (
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <h2 className="mb-4 text-lg font-semibold text-foreground">
              Generated Usernames ({usernames.length})
            </h2>
            <div className="space-y-2">
              {usernames.map((username, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-4 hover:border-primary/30 hover:bg-muted/50 transition"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-mono font-bold text-foreground truncate">
                      @{username}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {getCharacterCount(username)} characters
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-shrink-0">
                    <button
                      onClick={() => copyToClipboard(`@${username}`, i)}
                      className="p-2 rounded-lg hover:bg-background transition text-muted-foreground hover:text-foreground"
                      title="Copy username"
                    >
                      {copiedIndex === i ? (
                        <Check className="h-4 w-4 text-green-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>

                    <button
                      onClick={() => openTikTok(username)}
                      className="p-2 rounded-lg hover:bg-background transition text-muted-foreground hover:text-primary"
                      title="Check on TikTok"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Tips */}
            <div className="mt-6 rounded-lg bg-gradient-to-br from-accent/10 to-primary/10 p-4">
              <h4 className="font-semibold text-foreground text-sm mb-2">Tips for Choosing</h4>
              <ul className="space-y-1 text-xs text-muted-foreground">
                <li>✓ Easy to spell and pronounce</li>
                <li>✓ Related to your niche (boosts discoverability)</li>
                <li>✓ 3-20 characters is ideal</li>
                <li>✓ Avoid numbers unless essential</li>
                <li>✓ Check availability by clicking the link</li>
              </ul>
            </div>
          </div>
        )}

        {!usernames.length && keywords.trim() && (
          <div className="rounded-2xl border border-border bg-card p-6 text-center">
            <p className="text-muted-foreground">Click "Generate Usernames" to see suggestions</p>
          </div>
        )}

        {/* CTA Footer */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6 sm:p-8 text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Want channel branding guidance?
          </h3>
          <p className="text-muted-foreground">
            Try our Deep Chat for complete channel optimization strategy →
          </p>
        </div>
      </div>
    </div>
  );
};

export default UsernameGenerator;
