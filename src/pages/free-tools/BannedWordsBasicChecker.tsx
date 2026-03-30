import { useState } from "react";
import { AlertTriangle, Search } from "lucide-react";

const BANNED_WORDS_DB = {
  violence: {
    category: "Violence & Harm",
    severity: "critical",
    words: [
      { word: "kill", alternatives: ["eliminate", "defeat", "overcome"] },
      { word: "die", alternatives: ["pass away", "end", "stop"] },
      { word: "hurt", alternatives: ["injure", "upset", "bother"] },
      { word: "fight", alternatives: ["compete", "debate", "challenge"] },
      { word: "attack", alternatives: ["criticize", "address", "target"] },
      { word: "shoot", alternatives: ["film", "capture", "photograph"] },
      { word: "bomb", alternatives: ["surprise", "amaze", "delight"] },
      { word: "gun", alternatives: ["weapon", "tool", "device"] },
      { word: "knife", alternatives: ["blade", "cutter", "tool"] },
      { word: "murder", alternatives: ["end", "stop", "terminate"] },
      { word: "blood", alternatives: ["injury", "wound", "damage"] },
      { word: "dead", alternatives: ["gone", "passed", "ended"] },
    ],
  },
  adult: {
    category: "Adult Content",
    severity: "critical",
    words: [
      { word: "porn", alternatives: ["adult content", "mature content"] },
      { word: "sex", alternatives: ["intimacy", "relationship"] },
      { word: "xxx", alternatives: ["explicit", "mature"] },
      { word: "nudes", alternatives: ["photos", "images"] },
      { word: "nude", alternatives: ["bare", "natural"] },
      { word: "naked", alternatives: ["unclothed", "bare"] },
      { word: "orgasm", alternatives: ["climax", "peak"] },
      { word: "cock", alternatives: ["rooster", "male bird"] },
      { word: "dick", alternatives: ["detective", "male name"] },
    ],
  },
  drugs: {
    category: "Drugs & Controlled Substances",
    severity: "critical",
    words: [
      { word: "cocaine", alternatives: ["drug", "substance"] },
      { word: "heroin", alternatives: ["substance", "drug"] },
      { word: "marijuana", alternatives: ["cannabis", "hemp"] },
      { word: "weed", alternatives: ["plant", "cannabis"] },
      { word: "meth", alternatives: ["methamphetamine", "drug"] },
      { word: "acid", alternatives: ["lsd", "chemical", "substance"] },
      { word: "ecstasy", alternatives: ["mdma", "substance"] },
      { word: "molly", alternatives: ["substance", "drug"] },
      { word: "xanax", alternatives: ["medication", "prescription"] },
      { word: "oxy", alternatives: ["oxycodone", "medication"] },
      { word: "lean", alternatives: ["dxm", "cough syrup"] },
      { word: "shroom", alternatives: ["psilocybin", "mushroom"] },
    ],
  },
  gambling: {
    category: "Gambling & Betting",
    severity: "high",
    words: [
      { word: "betting", alternatives: ["wagering", "gaming"] },
      { word: "gamble", alternatives: ["take a chance", "risk"] },
      { word: "casino", alternatives: ["gaming venue", "entertainment"] },
      { word: "slots", alternatives: ["slot machines", "gaming"] },
      { word: "poker", alternatives: ["card game", "game"] },
      { word: "bookie", alternatives: ["bookmaker", "sports betting"] },
      { word: "odds", alternatives: ["probability", "chances"] },
      { word: "jackpot", alternatives: ["prize", "big win"] },
      { word: "sports betting", alternatives: ["sports gaming", "wagering"] },
    ],
  },
  political: {
    category: "Political Content",
    severity: "high",
    words: [
      { word: "election fraud", alternatives: ["election dispute", "election challenge"] },
      { word: "vote rigging", alternatives: ["voting concerns", "election issues"] },
      { word: "conspiracy", alternatives: ["theory", "alleged plot"] },
      { word: "coup", alternatives: ["overthrow", "takeover"] },
      { word: "dictator", alternatives: ["authoritarian leader", "ruler"] },
      { word: "propaganda", alternatives: ["messaging", "information"] },
      { word: "incite", alternatives: ["encourage", "inspire"] },
      { word: "riot", alternatives: ["protest", "demonstration"] },
    ],
  },
  financial: {
    category: "Financial Claims",
    severity: "high",
    words: [
      { word: "guaranteed income", alternatives: ["potential earnings", "possible income"] },
      { word: "get rich", alternatives: ["build wealth", "earn money"] },
      { word: "fast money", alternatives: ["quick earnings", "side income"] },
      { word: "make thousands", alternatives: ["earn more", "boost income"] },
      { word: "crypto guaranteed", alternatives: ["crypto potential", "cryptocurrency opportunity"] },
      { word: "stock tips", alternatives: ["market insights", "investment ideas"] },
      { word: "investment guaranteed", alternatives: ["investment opportunity", "investment potential"] },
      { word: "make millions", alternatives: ["build wealth", "financial growth"] },
    ],
  },
  health: {
    category: "Health Claims",
    severity: "high",
    words: [
      { word: "cure cancer", alternatives: ["cancer treatment", "cancer support"] },
      { word: "cure covid", alternatives: ["covid treatment", "covid prevention"] },
      { word: "cure diabetes", alternatives: ["diabetes management", "diabetes treatment"] },
      { word: "miracle cure", alternatives: ["effective treatment", "medical breakthrough"] },
      { word: "reverse aging", alternatives: ["anti-aging", "age management"] },
      { word: "lose weight", alternatives: ["weight management", "fitness goal"] },
      { word: "detox", alternatives: ["cleanse", "wellness"] },
      { word: "prevent disease", alternatives: ["health maintenance", "wellness"] },
    ],
  },
  spam: {
    category: "Spam & Manipulation",
    severity: "medium",
    words: [
      { word: "click here", alternatives: ["explore", "learn more"] },
      { word: "dm me", alternatives: ["send a message", "contact me"] },
      { word: "follow back", alternatives: ["follow", "follow for more"] },
      { word: "rate me", alternatives: ["share your thoughts", "feedback"] },
      { word: "tag a friend", alternatives: ["share with friends", "recommend"] },
      { word: "comment below", alternatives: ["share your thoughts", "engage"] },
    ],
  },
};

const BannedWordsBasicChecker = () => {
  const [text, setText] = useState("");
  const [searchWord, setSearchWord] = useState("");
  const [violations, setViolations] = useState<any[]>([]);
  const [showWordSearch, setShowWordSearch] = useState(false);
  const [wordSearchResult, setWordSearchResult] = useState<any>(null);

  // Check text for violations
  const checkText = () => {
    const foundViolations: any[] = [];
    const lowerText = text.toLowerCase();

    Object.entries(BANNED_WORDS_DB).forEach(([key, category]: [string, any]) => {
      category.words.forEach((entry: any) => {
        const regex = new RegExp(`\\b${entry.word}\\b`, "gi");
        const matches = lowerText.match(regex);
        if (matches) {
          foundViolations.push({
            word: entry.word,
            count: matches.length,
            category: category.category,
            severity: category.severity,
            alternatives: entry.alternatives,
          });
        }
      });
    });

    setViolations(foundViolations);
  };

  // Search for individual word
  const searchForWord = () => {
    const lower = searchWord.toLowerCase().trim();
    let result = null;

    for (const [key, category] of Object.entries(BANNED_WORDS_DB)) {
      const found = (category as any).words.find((w: any) => w.word === lower);
      if (found) {
        result = {
          word: found.word,
          category: (category as any).category,
          severity: (category as any).severity,
          alternatives: found.alternatives,
        };
        break;
      }
    }

    setWordSearchResult(result);
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-50 border-red-200";
      case "high":
        return "bg-orange-50 border-orange-200";
      case "medium":
        return "bg-yellow-50 border-yellow-200";
      default:
        return "bg-blue-50 border-blue-200";
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case "critical":
        return "bg-red-100 text-red-800";
      case "high":
        return "bg-orange-100 text-orange-800";
      case "medium":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-blue-100 text-blue-800";
    }
  };

  const violationCounts = {
    critical: violations.filter((v) => v.severity === "critical").length,
    high: violations.filter((v) => v.severity === "high").length,
    medium: violations.filter((v) => v.severity === "medium").length,
  };

  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-glow text-white shadow-lg">
              <AlertTriangle className="h-7 w-7" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
            Banned Words Checker
          </h1>
          <p className="mt-2 text-muted-foreground">
            Scan your content for words that could trigger shadow bans
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-4 border-b border-border">
          <button
            onClick={() => setShowWordSearch(false)}
            className={`pb-3 px-4 font-medium transition ${
              !showWordSearch
                ? "border-b-2 border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Scan Text
          </button>
          <button
            onClick={() => setShowWordSearch(true)}
            className={`pb-3 px-4 font-medium transition ${
              showWordSearch
                ? "border-b-2 border-primary text-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Search Word
          </button>
        </div>

        {!showWordSearch ? (
          <>
            {/* Scan Text Tab */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
              <label className="block mb-4 text-lg font-semibold text-foreground">
                Paste Your Caption or Script
              </label>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste your TikTok caption, script, or description here..."
                className="w-full h-40 rounded-lg border border-input bg-background px-4 py-3 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
              />
              <div className="mt-4 flex gap-3">
                <button
                  onClick={checkText}
                  className="px-6 py-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow text-white font-medium hover:shadow-lg hover:shadow-primary/20 transition"
                >
                  Scan Text
                </button>
                <button
                  onClick={() => setText("")}
                  className="px-6 py-2 rounded-lg border border-input hover:bg-muted text-foreground font-medium transition"
                >
                  Clear
                </button>
              </div>
            </div>

            {/* Violations Summary */}
            {violations.length > 0 && (
              <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-foreground mb-4">Scan Results</h2>
                <div className="grid gap-3 grid-cols-3 mb-6">
                  <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-center">
                    <p className="text-2xl font-bold text-red-600">{violationCounts.critical}</p>
                    <p className="text-xs text-red-700 font-medium">Critical</p>
                  </div>
                  <div className="rounded-lg bg-orange-50 border border-orange-200 p-4 text-center">
                    <p className="text-2xl font-bold text-orange-600">{violationCounts.high}</p>
                    <p className="text-xs text-orange-700 font-medium">High Risk</p>
                  </div>
                  <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-4 text-center">
                    <p className="text-2xl font-bold text-yellow-600">{violationCounts.medium}</p>
                    <p className="text-xs text-yellow-700 font-medium">Medium</p>
                  </div>
                </div>

                {/* Violations List */}
                <div className="space-y-3">
                  {violations.map((v, i) => (
                    <div key={i} className={`border rounded-lg p-4 ${getSeverityColor(v.severity)}`}>
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <p className="font-semibold text-foreground">"{v.word}"</p>
                          <p className="text-xs text-muted-foreground mt-1">{v.category}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-1 rounded text-xs font-semibold ${getSeverityBadge(v.severity)}`}>
                            {v.severity.toUpperCase()}
                          </span>
                          <span className="text-sm font-medium text-foreground">×{v.count}</span>
                        </div>
                      </div>
                      <div className="mt-3">
                        <p className="text-xs text-muted-foreground font-medium mb-2">Safe alternatives:</p>
                        <div className="flex flex-wrap gap-2">
                          {v.alternatives.map((alt: string, j: number) => (
                            <span key={j} className="px-2 py-1 rounded bg-background/50 text-xs text-foreground border border-border">
                              {alt}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {violations.length === 0 && text && (
              <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-center">
                <p className="text-lg font-semibold text-green-700">✓ No violations found!</p>
                <p className="text-sm text-green-600 mt-2">Your content appears safe to post.</p>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Word Search Tab */}
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
              <label className="block mb-4 text-lg font-semibold text-foreground">
                Search a Word or Phrase
              </label>
              <div className="flex gap-3 mb-4">
                <input
                  type="text"
                  value={searchWord}
                  onChange={(e) => setSearchWord(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && searchForWord()}
                  placeholder="Enter a word to check..."
                  className="flex-1 rounded-lg border border-input bg-background px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                <button
                  onClick={searchForWord}
                  className="px-6 py-2 rounded-lg bg-gradient-to-r from-primary to-primary-glow text-white font-medium hover:shadow-lg hover:shadow-primary/20 transition flex items-center gap-2"
                >
                  <Search className="h-4 w-4" />
                  Search
                </button>
              </div>

              {wordSearchResult && (
                <div className={`border rounded-lg p-4 ${getSeverityColor(wordSearchResult.severity)}`}>
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-semibold text-foreground text-lg">"{wordSearchResult.word}"</p>
                      <p className="text-sm text-muted-foreground mt-1">{wordSearchResult.category}</p>
                    </div>
                    <span className={`px-3 py-1 rounded text-sm font-semibold ${getSeverityBadge(wordSearchResult.severity)}`}>
                      {wordSearchResult.severity.toUpperCase()}
                    </span>
                  </div>
                  <div className="mt-4">
                    <p className="text-sm text-muted-foreground font-medium mb-2">Safe alternatives:</p>
                    <div className="flex flex-wrap gap-2">
                      {wordSearchResult.alternatives.map((alt: string, i: number) => (
                        <span key={i} className="px-3 py-1 rounded bg-background/50 text-sm text-foreground border border-border">
                          {alt}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {searchWord && !wordSearchResult && (
                <div className="rounded-lg bg-blue-50 border border-blue-200 p-4 text-center">
                  <p className="text-sm text-blue-700">✓ This word is safe to use!</p>
                </div>
              )}
            </div>
          </>
        )}

        {/* CTA Footer */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6 sm:p-8 text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Want AI-powered content safety?
          </h3>
          <p className="text-muted-foreground">
            Try our Script Generator with built-in compliance checking →
          </p>
        </div>
      </div>
    </div>
  );
};

export default BannedWordsBasicChecker;
