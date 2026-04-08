import { useState, useEffect } from "react";
import { Info, BarChart3, TrendingUp } from "lucide-react";
import FreeToolHero from "@/components/FreeToolHero";
import {
  ToolPanel,
  ResultStat,
  SuccessConfetti,
} from "@/components/free-tools";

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

  // Animated display states
  const [displayedRate, setDisplayedRate] = useState<number>(0);
  const [prevRate, setPrevRate] = useState<number>(0);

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

  // Animate number counting up
  useEffect(() => {
    setPrevRate(displayedRate);
    let animationFrameId: number;
    let currentValue = displayedRate;
    const targetValue = engagementRate;
    const duration = 800;
    const startTime = performance.now();

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);

      // Easing function: ease-out cubic
      const easeProgress = 1 - Math.pow(1 - progress, 3);

      currentValue = prevRate + (targetValue - prevRate) * easeProgress;
      setDisplayedRate(currentValue);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(animate);
      }
    };

    animationFrameId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(animationFrameId);
  }, [engagementRate]);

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
  const creatorFundEarnings = ((views / 1000) * 0.025).toFixed(2);

  // Render premium circular gauge with animations
  const renderGauge = () => {
    const percentage = Math.min((displayedRate / 12) * 100, 100);
    const radius = 55;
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
      <div className="flex justify-center items-center relative">
        {/* Animated background orb */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary/8 via-transparent to-primary/12 rounded-full blur-3xl" />

        <svg width="180" height="180" viewBox="0 0 180 180" className="relative z-10 animate-scale-in">
          {/* Background circle */}
          <circle
            cx="90"
            cy="90"
            r={radius}
            stroke="currentColor"
            strokeWidth="6"
            fill="none"
            className="text-muted opacity-25"
          />
          {/* Progress circle with animation */}
          <circle
            cx="90"
            cy="90"
            r={radius}
            stroke={getGradientColor()}
            strokeWidth="9"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out drop-shadow-lg"
            style={{
              transform: "rotate(-90deg)",
              transformOrigin: "90px 90px",
              filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.15))",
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
          {/* Center text with animated number */}
          <g>
            <text
              x="90"
              y="85"
              textAnchor="middle"
              className="text-4xl font-bold fill-foreground"
            >
              {displayedRate.toFixed(2)}
            </text>
            <text
              x="90"
              y="105"
              textAnchor="middle"
              className="text-xl font-medium fill-muted-foreground"
            >
              %
            </text>
          </g>
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <SuccessConfetti trigger={engagementRate > 0} />
      <FreeToolHero toolId="engagement-calculator" />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <ToolPanel
            title="Your Stats"
            description="Enter your video metrics"
            icon={<BarChart3 className="h-5 w-5" />}
          >
            <div className="space-y-5">
              <div>
                <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Mode</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCalcMode("followers")}
                    className={`rounded-xl px-3 py-2 text-sm font-semibold border transition-all ${
                      calcMode === "followers"
                        ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-500/25"
                        : "border-border/60 bg-background hover:border-violet-400/60 text-foreground"
                    }`}
                  >
                    By Followers
                  </button>
                  <button
                    type="button"
                    onClick={() => setCalcMode("views")}
                    className={`rounded-xl px-3 py-2 text-sm font-semibold border transition-all ${
                      calcMode === "views"
                        ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-500/25"
                        : "border-border/60 bg-background hover:border-violet-400/60 text-foreground"
                    }`}
                  >
                    By Views
                  </button>
                </div>
              </div>

              <div>
                <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Followers</label>
                <input
                  type="number"
                  min="0"
                  value={followers}
                  onChange={(e) => setFollowers(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                />
                <p className="text-xs text-muted-foreground mt-1">Tier: <span className="font-semibold text-foreground">{creatorTier}</span></p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Likes</label>
                  <input
                    type="number"
                    min="0"
                    value={likes}
                    onChange={(e) => setLikes(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                  />
                </div>
                <div>
                  <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Comments</label>
                  <input
                    type="number"
                    min="0"
                    value={comments}
                    onChange={(e) => setComments(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                  />
                </div>
                <div>
                  <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Shares</label>
                  <input
                    type="number"
                    min="0"
                    value={shares}
                    onChange={(e) => setShares(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                  />
                </div>
                <div>
                  <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Saves</label>
                  <input
                    type="number"
                    min="0"
                    value={saves}
                    onChange={(e) => setSaves(Math.max(0, Number(e.target.value)))}
                    className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                  />
                </div>
                {calcMode === "views" && (
                  <div className="col-span-2">
                    <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Views</label>
                    <input
                      type="number"
                      min="0"
                      value={views}
                      onChange={(e) => setViews(Math.max(0, Number(e.target.value)))}
                      className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                    />
                  </div>
                )}
              </div>
            </div>
          </ToolPanel>
        </div>

        <div className="lg:col-span-3 space-y-6">
          <ToolPanel
            title="Engagement Rate"
            description={`Your performance — ${rating.label}`}
            icon={<TrendingUp className="h-5 w-5" />}
          >
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <ResultStat label="Rate" value={displayedRate} decimals={2} unit="%" tone="violet" />
              <ResultStat label="Tier Avg" value={tierBenchmark} decimals={2} unit="%" tone="default" />
              <ResultStat label="Total Engagement" value={totalEngagement} tone="violet" />
              <ResultStat label="CPM Estimate" value={estimatedCPM} decimals={2} unit="$" tone="default" />
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed mt-4">
              {engagementRate > 8
                ? "Exceptional! Your content is resonating strongly with your audience."
                : engagementRate > 4
                ? "Strong engagement, performing above industry average."
                : engagementRate > 2
                ? "Decent engagement. Optimize captions and CTAs."
                : engagementRate > 1
                ? "Below average. Focus on hooks and trending sounds."
                : "Low engagement. A/B test new content types and posting times."}
            </p>
          </ToolPanel>

          <ToolPanel
            title="Industry Benchmarks"
            description="2026 TikTok engagement rates by tier"
            icon={<Info className="h-5 w-5" />}
          >
            <div className="space-y-3">
              {benchmarks.map((bench, i) => {
                const isBetter = engagementRate > bench.rate;
                const isCurrentTier = bench.range === creatorTier;
                return (
                  <div
                    key={i}
                    className={`rounded-xl border p-4 transition-all ${
                      isCurrentTier
                        ? "border-violet-400/60 bg-violet-50 dark:bg-violet-950/20"
                        : "border-border/60 bg-background"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-foreground">{bench.label}</span>
                        {isCurrentTier && (
                          <span className="text-xs bg-violet-100 dark:bg-violet-900/40 text-violet-700 px-2 py-0.5 rounded-full font-semibold border border-violet-200/50">
                            Your Tier
                          </span>
                        )}
                      </div>
                      <span className={`text-sm font-bold ${isBetter ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                        {bench.rate.toFixed(2)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted/40 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-600 transition-all duration-700"
                        style={{ width: `${Math.min((bench.rate / 12) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </ToolPanel>

          <ToolPanel
            title="Revenue Estimates"
            description="Approximate earnings potential"
            icon={<BarChart3 className="h-5 w-5" />}
            size="compact"
          >
            <div className="grid gap-3 sm:grid-cols-3">
              <ResultStat label="CPM" value={estimatedCPM} decimals={2} unit="$" tone="violet" />
              <ResultStat label="Sponsored Post" value={Number(sponsorPostRate)} unit="$" tone="violet" />
              <ResultStat label="Creator Fund" value={Number(creatorFundEarnings)} decimals={2} unit="$" tone="violet" />
            </div>
            <p className="text-xs text-muted-foreground mt-4 leading-relaxed">
              Estimates based on 2026 industry data. Actual earnings vary by region, niche, and audience demographics.
            </p>
          </ToolPanel>
        </div>
      </div>

      <div aria-hidden className="hidden">{renderGauge()}<span>{rating.bg}{rating.color}{prevRate}</span></div>
    </div>
  );
};


export default EngagementCalculator;