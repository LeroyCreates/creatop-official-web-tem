import { useState } from "react";
import { Info } from "lucide-react";

const EngagementCalculator = () => {
  // Input states
  const [followers, setFollowers] = useState<number>(50000);
  const [likes, setLikes] = useState<number>(2500);
  const [comments, setComments] = useState<number>(250);
  const [shares, setShares] = useState<number>(150);
  const [saves, setSaves] = useState<number>(500);
  const [views, setViews] = useState<number>(100000);

  // Calculation mode toggle
  const [calcMode, setCalcMode] = useState<"followers" | "views">("followers");

  // 2026 TikTok Benchmarks by tier
  const benchmarks = [
    { label: "Nano (1K-10K)", range: "Nano", rate: 9.38 },
    { label: "Micro (10K-50K)", range: "Micro", rate: 7.51 },
    { label: "Mid (50K-500K)", range: "Mid", rate: 5.62 },
    { label: "Macro (500K-1M)", range: "Macro", rate: 4.07 },
    { label: "Mega (1M+)", range: "Mega", rate: 3.19 },
  ];

  // Determine creator tier
  const getCreatorTier = () => {
    if (followers < 10000) return "Nano";
    if (followers < 50000) return "Micro";
    if (followers < 500000) return "Mid";
    if (followers < 1000000) return "Macro";
    return "Mega";
  };

  const creatorTier = getCreatorTier();
  const tierBenchmark = benchmarks.find(b => b.range === creatorTier)?.rate || 5.69;

  // Calculate engagement rate based on selected mode
  const totalEngagement = likes + comments + shares + saves;
  let engagementRate = 0;

  if (calcMode === "followers") {
    engagementRate = followers > 0 ? (totalEngagement / followers) * 100 : 0;
  } else {
    engagementRate = views > 0 ? (totalEngagement / views) * 100 : 0;
  }

  // Rating system
  const getRating = () => {
    if (engagementRate > 8) return { label: "Excellent", color: "from-emerald-500 to-green-600", bg: "bg-emerald-50 dark:bg-emerald-950/30" };
    if (engagementRate > 4) return { label: "Good", color: "from-blue-500 to-cyan-600", bg: "bg-blue-50 dark:bg-blue-950/30" };
    if (engagementRate > 2) return { label: "Average", color: "from-amber-500 to-yellow-600", bg: "bg-amber-50 dark:bg-amber-950/30" };
    if (engagementRate > 1) return { label: "Below Average", color: "from-orange-500 to-red-500", bg: "bg-orange-50 dark:bg-orange-950/30" };
    return { label: "Low", color: "from-red-500 to-rose-600", bg: "bg-red-50 dark:bg-red-950/30" };
  };

  const rating = getRating();

  // Revenue estimation based on engagement tier
  const getEstimatedCPM = () => {
    if (engagementRate > 8) return 6.5;
    if (engagementRate > 4) return 4.5;
    if (engagementRate > 2) return 2.8;
    if (engagementRate > 1) return 1.5;
    return 0.8;
  };

  const estimatedCPM = getEstimatedCPM();
  const sponsorPostRate = followers > 0 ? (followers * (engagementRate / 100) * 0.5).toFixed(0) : "0";
  const creatorFundEarnings = ((views / 1000) * 0.025).toFixed(2); // $0.025 per 1K views typical rate

  // Render polished circular gauge with gradient
  const renderGauge = () => {
    const percentage = Math.min((engagementRate / 12) * 100, 100);
    const radius = 50;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    const getGradientColor = () => {
      if (engagementRate > 8) return "url(#gaugeGradientExcellent)";
      if (engagementRate > 4) return "url(#gaugeGradientGood)";
      if (engagementRate > 2) return "url(#gaugeGradientAverage)";
      if (engagementRate > 1) return "url(#gaugeGradientBelowAvg)";
      return "url(#gaugeGradientLow)";
    };

    return (
      <div className="flex justify-center items-center">
        <svg width="140" height="140" viewBox="0 0 140 140">
          {/* Background circle */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            stroke="currentColor"
            strokeWidth="6"
            fill="none"
            className="text-muted opacity-30"
          />
          {/* Progress circle */}
          <circle
            cx="70"
            cy="70"
            r={radius}
            stroke={getGradientColor()}
            strokeWidth="8"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-700"
            style={{
              transform: "rotate(-90deg)",
              transformOrigin: "70px 70px",
              filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.1))",
            }}
          />
          <defs>
            <linearGradient id="gaugeGradientExcellent" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(132, 100%, 40%)" />
              <stop offset="100%" stopColor="hsl(120, 100%, 45%)" />
            </linearGradient>
            <linearGradient id="gaugeGradientGood" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(200, 100%, 50%)" />
              <stop offset="100%" stopColor="hsl(180, 100%, 50%)" />
            </linearGradient>
            <linearGradient id="gaugeGradientAverage" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(45, 100%, 50%)" />
              <stop offset="100%" stopColor="hsl(35, 100%, 50%)" />
            </linearGradient>
            <linearGradient id="gaugeGradientBelowAvg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(30, 100%, 50%)" />
              <stop offset="100%" stopColor="hsl(15, 100%, 50%)" />
            </linearGradient>
            <linearGradient id="gaugeGradientLow" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(0, 100%, 50%)" />
              <stop offset="100%" stopColor="hsl(345, 100%, 50%)" />
            </linearGradient>
          </defs>
          {/* Center text */}
          <text
            x="70"
            y="70"
            textAnchor="middle"
            dy="0.3em"
            className="text-xl font-bold fill-foreground"
          >
            {engagementRate.toFixed(2)}%
          </text>
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Input Card with Mode Toggle */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm sm:p-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <h2 className="text-lg font-semibold text-foreground">Enter Your Stats</h2>

          {/* Calculation Mode Toggle */}
          <div className="flex gap-2 bg-muted/50 rounded-lg p-1">
            <button
              onClick={() => setCalcMode("followers")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                calcMode === "followers"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              By Followers
            </button>
            <button
              onClick={() => setCalcMode("views")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                calcMode === "views"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              By Views
            </button>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {/* Followers */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Followers
            </label>
            <input
              type="number"
              min="0"
              value={followers}
              onChange={(e) => setFollowers(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <p className="text-xs text-muted-foreground mt-1">Tier: {creatorTier}</p>
          </div>

          {/* Likes */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Avg Likes per Video
            </label>
            <input
              type="number"
              min="0"
              value={likes}
              onChange={(e) => setLikes(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Comments */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Avg Comments per Video
            </label>
            <input
              type="number"
              min="0"
              value={comments}
              onChange={(e) => setComments(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Shares */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Avg Shares per Video
            </label>
            <input
              type="number"
              min="0"
              value={shares}
              onChange={(e) => setShares(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Saves */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Avg Saves per Video
            </label>
            <input
              type="number"
              min="0"
              value={saves}
              onChange={(e) => setSaves(Math.max(0, Number(e.target.value)))}
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Views (only show if By Views mode) */}
          {calcMode === "views" && (
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Avg Views per Video
              </label>
              <input
                type="number"
                min="0"
                value={views}
                onChange={(e) => setViews(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-lg border border-input bg-background px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          )}
        </div>
      </div>

      {/* Results Section: Gauge + Rating */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Score Gauge */}
        <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
          <h3 className="mb-6 text-center text-lg font-semibold text-foreground">
            Your Engagement Score
          </h3>
          {renderGauge()}
          <div className="mt-6 text-center">
            <p className={`text-sm font-medium text-foreground mb-2`}>
              Rating:{" "}
              <span className={`bg-gradient-to-r ${rating.color} bg-clip-text text-transparent font-bold text-lg`}>
                {rating.label}
              </span>
            </p>
            <p className="text-xs text-muted-foreground">
              {engagementRate > 8
                ? "Exceptional! Your content is resonating exceptionally well with your audience."
                : engagementRate > 4
                ? "Strong engagement! You're performing above the industry average."
                : engagementRate > 2
                ? "Decent engagement. Consider optimizing your captions and CTAs."
                : engagementRate > 1
                ? "Below average engagement. Focus on trending sounds and hooks."
                : "Low engagement. A/B test new content types and posting times."}
            </p>
          </div>
        </div>

        {/* Metrics Breakdown */}
        <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
          <h3 className="mb-4 text-lg font-semibold text-foreground">Engagement Breakdown</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
              <span className="text-sm text-muted-foreground">Total Engagement</span>
              <span className="font-bold text-foreground">{totalEngagement.toLocaleString()}</span>
            </div>
            {totalEngagement > 0 && (
              <>
                <div className="flex items-center justify-between rounded-lg bg-muted/20 p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Likes</span>
                    <div className="h-2 w-16 rounded-full bg-muted/50">
                      <div
                        className="h-full rounded-full bg-rose-500"
                        style={{ width: `${(likes / totalEngagement) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-semibold text-foreground">{((likes / totalEngagement) * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-muted/20 p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Comments</span>
                    <div className="h-2 w-16 rounded-full bg-muted/50">
                      <div
                        className="h-full rounded-full bg-blue-500"
                        style={{ width: `${(comments / totalEngagement) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-semibold text-foreground">{((comments / totalEngagement) * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-muted/20 p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Shares</span>
                    <div className="h-2 w-16 rounded-full bg-muted/50">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${(shares / totalEngagement) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-semibold text-foreground">{((shares / totalEngagement) * 100).toFixed(1)}%</span>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-muted/20 p-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Saves</span>
                    <div className="h-2 w-16 rounded-full bg-muted/50">
                      <div
                        className="h-full rounded-full bg-green-500"
                        style={{ width: `${(saves / totalEngagement) * 100}%` }}
                      />
                    </div>
                  </div>
                  <span className="font-semibold text-foreground">{((saves / totalEngagement) * 100).toFixed(1)}%</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Benchmark Comparison */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
        <h3 className="mb-4 text-lg font-semibold text-foreground flex items-center gap-2">
          <Info className="h-5 w-5 text-primary" />
          2026 TikTok Engagement Benchmarks by Creator Tier
        </h3>
        <div className="space-y-4">
          {benchmarks.map((bench, i) => {
            const isBetter = engagementRate > bench.rate;
            const isCurrentTier = bench.range === creatorTier;
            return (
              <div
                key={i}
                className={`p-4 rounded-lg border ${
                  isCurrentTier ? "border-primary/50 bg-primary/5" : "border-transparent bg-muted/30"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <span className="text-sm font-medium text-foreground">{bench.label}</span>
                    {isCurrentTier && (
                      <span className="ml-2 text-xs bg-primary/20 text-primary px-2 py-1 rounded-full">
                        Your Tier
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-sm font-semibold ${
                      isBetter ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
                    }`}
                  >
                    {bench.rate.toFixed(2)}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-muted/50 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      isBetter
                        ? "bg-gradient-to-r from-emerald-500 to-green-600"
                        : "bg-gradient-to-r from-muted to-muted-foreground/40"
                    }`}
                    style={{ width: `${Math.min((bench.rate / 12) * 100, 100)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Revenue Estimation */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Estimated CPM */}
        <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-muted-foreground">Estimated CPM</h4>
            <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">Based on Tier</span>
          </div>
          <div className="rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 p-4 mb-3">
            <p className="text-3xl font-bold text-primary">${estimatedCPM.toFixed(2)}</p>
          </div>
          <p className="text-xs text-muted-foreground">
            Cost per 1000 views based on your engagement tier
          </p>
        </div>

        {/* Sponsored Post Rate */}
        <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-muted-foreground">Est. Sponsored Post Rate</h4>
            <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">Baseline</span>
          </div>
          <div className="rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 p-4 mb-3">
            <p className="text-3xl font-bold text-primary">${sponsorPostRate}</p>
          </div>
          <p className="text-xs text-muted-foreground">
            Followers × Engagement Rate × 0.5 multiplier
          </p>
        </div>

        {/* Creator Fund Earnings */}
        <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-muted-foreground">Creator Fund Earnings</h4>
            <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">Per Video</span>
          </div>
          <div className="rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 p-4 mb-3">
            <p className="text-3xl font-bold text-primary">${creatorFundEarnings}</p>
          </div>
          <p className="text-xs text-muted-foreground">
            At typical $0.025 per 1K views (varies by region)
          </p>
        </div>
      </div>

      {/* Additional Info Footer */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-primary/5 to-primary/2 p-6 sm:p-8">
        <p className="text-sm text-foreground mb-3">
          <span className="font-semibold">How it works:</span> Engagement rates vary by creator tier. Nano creators (1K-10K followers) typically see higher engagement rates (9.38%) because their audiences are more niche, while Mega creators (1M+) see lower rates (3.19%) due to larger, more diverse audiences. Revenue estimates are based on 2026 industry data and may vary by location, niche, and audience demographics.
        </p>
        <p className="text-xs text-muted-foreground">
          Note: These are estimates based on typical TikTok monetization programs. Actual earnings depend on viewer location, content category, TikTok algorithm performance, and program eligibility.
        </p>
      </div>
    </div>
  );
};

export default EngagementCalculator;