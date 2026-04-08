import { useMemo, useState } from "react";
import { Search, ShieldAlert, ShieldCheck, FileText } from "lucide-react";
import { ToolPanel, ResultStat, CopyButton, EmptyState } from "@/components/free-tools";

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

interface Violation {
  word: string;
  count: number;
  category: string;
  severity: string;
  alternatives: string[];
}

const severityToHighlight = (severity: string) => {
  switch (severity) {
    case "critical":
      return "bg-red-500/20 text-red-700 dark:text-red-300";
    case "high":
      return "bg-amber-500/20 text-amber-700 dark:text-amber-300";
    case "medium":
      return "bg-yellow-500/20 text-yellow-700 dark:text-yellow-300";
    default:
      return "bg-violet-500/20 text-violet-700 dark:text-violet-300";
  }
};

const severityBadge = (severity: string) => {
  switch (severity) {
    case "critical":
      return "bg-red-500/10 text-red-600 border-red-500/30";
    case "high":
      return "bg-amber-500/10 text-amber-600 border-amber-500/30";
    case "medium":
      return "bg-yellow-500/10 text-yellow-600 border-yellow-500/30";
    default:
      return "bg-violet-500/10 text-violet-600 border-violet-500/30";
  }
};

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const BannedWordsBasicChecker = () => {
  const [text, setText] = useState("");
  const [searchWord, setSearchWord] = useState("");
  const [showWordSearch, setShowWordSearch] = useState(false);
  const [wordSearchResult, setWordSearchResult] = useState<any>(null);

  // Live violations (recompute on every change)
  const violations: Violation[] = useMemo(() => {
    if (!text.trim()) return [];
    const found: Violation[] = [];
    const lowerText = text.toLowerCase();
    Object.entries(BANNED_WORDS_DB).forEach(([, category]: [string, any]) => {
      category.words.forEach((entry: any) => {
        const regex = new RegExp(`\\b${escapeRegExp(entry.word)}\\b`, "gi");
        const matches = lowerText.match(regex);
        if (matches) {
          found.push({
            word: entry.word,
            count: matches.length,
            category: category.category,
            severity: category.severity,
            alternatives: entry.alternatives,
          });
        }
      });
    });
    return found;
  }, [text]);

  // Live highlighted preview
  const highlightedNodes = useMemo(() => {
    if (!text) return null;
    if (violations.length === 0) {
      return <span>{text}</span>;
    }
    const sevByWord = new Map<string, string>();
    violations.forEach((v) => sevByWord.set(v.word.toLowerCase(), v.severity));
    const pattern = new RegExp(
      `\\b(${violations.map((v) => escapeRegExp(v.word)).join("|")})\\b`,
      "gi"
    );
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let key = 0;
    while ((match = pattern.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.slice(lastIndex, match.index));
      }
      const sev = sevByWord.get(match[0].toLowerCase()) || "medium";
      parts.push(
        <mark
          key={`m-${key++}`}
          className={`rounded px-1 ${severityToHighlight(sev)}`}
        >
          {match[0]}
        </mark>
      );
      lastIndex = match.index + match[0].length;
    }
    if (lastIndex < text.length) parts.push(text.slice(lastIndex));
    return <>{parts}</>;
  }, [text, violations]);

  const searchForWord = () => {
    const lower = searchWord.toLowerCase().trim();
    let result = null;
    for (const [, category] of Object.entries(BANNED_WORDS_DB)) {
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

  const violationCounts = {
    critical: violations.filter((v) => v.severity === "critical").length,
    high: violations.filter((v) => v.severity === "high").length,
    medium: violations.filter((v) => v.severity === "medium").length,
  };
  const totalViolations = violations.length;

  return (
    <div className="space-y-6">
      {/* Mode tabs */}
      <div className="inline-flex rounded-full border border-border/60 bg-background/80 p-1 backdrop-blur">
        <button
          type="button"
          onClick={() => setShowWordSearch(false)}
          className={`rounded-full px-5 py-2 text-sm font-medium transition ${
            !showWordSearch
              ? "bg-violet-600 text-white shadow-lg shadow-violet-500/25"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Scan text
        </button>
        <button
          type="button"
          onClick={() => setShowWordSearch(true)}
          className={`rounded-full px-5 py-2 text-sm font-medium transition ${
            showWordSearch
              ? "bg-violet-600 text-white shadow-lg shadow-violet-500/25"
              : "text-muted-foreground hover:text-foreground"
          }`}
        >
          Search word
        </button>
      </div>

      {!showWordSearch ? (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Editor + live preview */}
          <div className="lg:col-span-2 space-y-6">
            <ToolPanel
              title="Your text"
              description="Paste a caption or script — we'll flag risky words as you type."
              icon={<FileText className="h-5 w-5" />}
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
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Paste your TikTok caption, script, or description here..."
                className="w-full min-h-[240px] resize-y rounded-2xl border border-border/60 bg-background px-5 py-4 text-base leading-relaxed text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500/40 transition"
              />
            </ToolPanel>

            {text && (
              <ToolPanel
                title="Live preview"
                description="Risky words are highlighted by severity."
                size="compact"
              >
                <div className="rounded-2xl bg-muted/40 p-5 text-base leading-relaxed text-foreground whitespace-pre-wrap break-words">
                  {highlightedNodes}
                </div>
              </ToolPanel>
            )}
          </div>

          {/* Right column: stats + violations */}
          <div className="space-y-6">
            <ToolPanel
              title="Risk summary"
              icon={totalViolations > 0 ? <ShieldAlert className="h-5 w-5" /> : <ShieldCheck className="h-5 w-5" />}
              size="compact"
            >
              {!text.trim() ? (
                <EmptyState
                  icon={<ShieldCheck className="h-5 w-5" />}
                  title="Nothing to scan yet"
                  description="Paste your text on the left to see live results."
                />
              ) : totalViolations === 0 ? (
                <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/30 p-5 text-center">
                  <ShieldCheck className="mx-auto h-8 w-8 text-emerald-600" />
                  <p className="mt-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                    No violations found
                  </p>
                  <p className="mt-1 text-xs text-emerald-600/80">
                    Your content looks safe to post.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  <ResultStat label="Critical" value={violationCounts.critical} tone="warning" />
                  <ResultStat label="High" value={violationCounts.high} tone="warning" />
                  <ResultStat label="Medium" value={violationCounts.medium} tone="default" />
                </div>
              )}
            </ToolPanel>

            {violations.length > 0 && (
              <ToolPanel title="Flagged words" size="compact">
                <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                  {violations.map((v, i) => (
                    <div
                      key={i}
                      className="rounded-2xl border border-border/60 bg-background/80 p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground truncate">"{v.word}"</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{v.category}</p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${severityBadge(v.severity)}`}
                        >
                          {v.severity} · {v.count}
                        </span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {v.alternatives.map((alt, j) => (
                          <span
                            key={j}
                            className="rounded-full border border-border/60 bg-muted/40 px-2.5 py-1 text-xs text-foreground"
                          >
                            {alt}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </ToolPanel>
            )}
          </div>
        </div>
      ) : (
        <ToolPanel
          title="Search a word"
          description="Check whether a single word or phrase is risky."
          icon={<Search className="h-5 w-5" />}
        >
          <div className="flex gap-2">
            <input
              type="text"
              value={searchWord}
              onChange={(e) => setSearchWord(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && searchForWord()}
              placeholder="Enter a word to check..."
              className="flex-1 rounded-2xl border border-border/60 bg-background px-5 py-3 text-base text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500/40 transition"
            />
            <button
              type="button"
              onClick={searchForWord}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 hover:bg-violet-700 transition"
            >
              <Search className="h-4 w-4" />
              Search
            </button>
          </div>

          <div className="mt-5">
            {wordSearchResult ? (
              <div className="rounded-2xl border border-border/60 bg-background/80 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-lg font-semibold text-foreground">"{wordSearchResult.word}"</p>
                    <p className="text-sm text-muted-foreground mt-0.5">{wordSearchResult.category}</p>
                  </div>
                  <span
                    className={`rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wider ${severityBadge(wordSearchResult.severity)}`}
                  >
                    {wordSearchResult.severity}
                  </span>
                </div>
                <div className="mt-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground mb-2">
                    Safe alternatives
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {wordSearchResult.alternatives.map((alt: string, i: number) => (
                      <span
                        key={i}
                        className="rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-sm text-foreground"
                      >
                        {alt}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : searchWord ? (
              <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
                <ShieldCheck className="mx-auto h-6 w-6 text-emerald-600" />
                <p className="mt-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  This word is safe to use
                </p>
              </div>
            ) : (
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="Type a word to check"
                description="We'll tell you if it's flagged and suggest safer alternatives."
              />
            )}
          </div>
        </ToolPanel>
      )}
    </div>
  );
};

export default BannedWordsBasicChecker;
