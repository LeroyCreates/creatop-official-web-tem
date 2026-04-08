import { useState, useEffect } from "react";
import { Info } from "lucide-react";
import FreeToolHero from "@/components/FreeToolHero";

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
    <div className="space-y-6">
      <style>{`
        @keyframes fadeInUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes scaleIn { from { opacity: 0; transform: scale(0.9); } to { opacity: 1; transform: scale(1); } }
        @keyframes slideInRight { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes slideInLeft { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes slideInDown { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes shimmer { 0% { background-position: -1000px 0; } 100% { background-position: 1000px 0; } }
        @keyframes pulse-glow { 0%, 100% { box-shadow: 0 0 20px rgba(99, 102, 241, 0.3); } 50% { box-shadow: 0 0 30px rgba(99, 102, 241, 0.5); } }

        .animate-fade-in-up { animation: fadeInUp 0.6s ease-out forwards; }
        .animate-scale-in { animation: scaleIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards; }
        .animate-slide-right { animation: slideInRight 0.6s ease-out forwards; }
        .animate-slide-left { animation: slideInLeft 0.6s ease-out forwards; }
        .animate-slide-down { animation: slideInDown 0.4s ease-out forwards; }

        .stagger-1 { animation-delay: 0.05s; opacity: 0; }
        .stagger-2 { animation-delay: 0.1s; opacity: 0; }
        .stagger-3 { animation-delay: 0.15s; opacity: 0; }
        .stagger-4 { animation-delay: 0.2s; opacity: 0; }
        .stagger-5 { animation-delay: 0.25s; opacity: 0; }
        .stagger-6 { animation-delay: 0.3s; opacity: 0; }

        .pulse-glow { animation: pulse-glow 3s ease-in-out infinite; }

        .mode-toggle-active {
          position: relative;
          background: linear-gradient(135deg, #6366f1, #8b5cf6);
          box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3);
        }

        .input-field:focus {
          box-shadow: 0 0 0 3px rgba(99, 102, 241, 0.1), inset 0 0 0 1px rgba(99, 102, 241, 0.3);
        }

        .revenue-card {
          border-left: 3px solid transparent;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.05), rgba(255, 255, 255, 0.02));
        }

        .revenue-card:nth-child(1) { border-left-color: #10b981; }
        .revenue-card:nth-child(2) { border-left-color: #f59e0b; }
        .revenue-card:nth-child(3) { border-left-color: #3b82f6; }
      `}</style>

      <FreeToolHero toolId="engagement-calculator" />
      {/* Input Card with Mode Toggle - Premium Design */}
      <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 p-6 sm:p-8 shadow-sm hover:shadow-md hover:border-border/60 transition-all duration-300 animate-fade-in-up stagger-1">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 mb-8">
          <div className="animate-slide-left">
            <h2 className="text-xs uppercase tracking-wider text-muted-foreground/70 mb-2">Input Metrics</h2>
            <h1 className="text-2xl font-bold text-foreground">Enter Your Stats</h1>
          </div>

          {/* Premium Calculation Mode Toggle */}
          <div className="animate-slide-down">
            <div className="relative inline-flex gap-1 bg-muted/40 rounded-xl p-1 border border-border/30">
              <button
                onClick={() => setCalcMode("followers")}
                className={`relative px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                  calcMode === "followers"
                    ? "text-white mode-toggle-active"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                By Followers
              </button>
              <button
                onClick={() => setCalcMode("views")}
                className={`relative px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-300 ${
                  calcMode === "views"
                    ? "text-white mode-toggle-active"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                By Views
              </button>
            </div>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {/* Input Fields with Staggered Animation */}
          <div className="animate-fade-in-up stagger-2">
            <label className="block text-xs uppercase tracking-wider text-muted-foreground/70 mb-3 font-semibold">
              Followers
            </label>
            <input
              type="number"
              min="0"
              value={followers}
              onChange={(e) => setFollowers(Math.max(0, Number(e.target.value)))}
              className="w-full input-field rounded-xl border border-border/50 bg-background/50 px-4 py-3 text-sm font-medium text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all duration-200"
            />
            <p className="text-xs text-muted-foreground mt-2.5 font-medium">Creator Tier: <span className="text-foreground font-bold">{creatorTier}</span></p>
          </div>

          <div className="animate-fade-in-up stagger-3">
            <label className="block text-xs uppercase tracking-wider text-muted-foreground/70 mb-3 font-semibold">
              Avg Likes
            </label>
            <input
              type="number"
              min="0"
              value={likes}
              onChange={(e) => setLikes(Math.max(0, Number(e.target.value)))}
              className="w-full input-field rounded-xl border border-border/50 bg-background/50 px-4 py-3 text-sm font-medium text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all duration-200"
            />
            <p className="text-xs text-muted-foreground mt-2.5">per video</p>
          </div>

          <div className="animate-fade-in-up stagger-4">
            <label className="block text-xs uppercase tracking-wider text-muted-foreground/70 mb-3 font-semibold">
              Avg Comments
            </label>
            <input
              type="number"
              min="0"
              value={comments}
              onChange={(e) => setComments(Math.max(0, Number(e.target.value)))}
              className="w-full input-field rounded-xl border border-border/50 bg-background/50 px-4 py-3 text-sm font-medium text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all duration-200"
            />
            <p className="text-xs text-muted-foreground mt-2.5">per video</p>
          </div>

          <div className="animate-fade-in-up stagger-5">
            <label className="block text-xs uppercase tracking-wider text-muted-foreground/70 mb-3 font-semibold">
              Avg Shares
            </label>
            <input
              type="number"
              min="0"
              value={shares}
              onChange={(e) => setShares(Math.max(0, Number(e.target.value)))}
              className="w-full input-field rounded-xl border border-border/50 bg-background/50 px-4 py-3 text-sm font-medium text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all duration-200"
            />
            <p className="text-xs text-muted-foreground mt-2.5">per video</p>
          </div>

          <div className="animate-fade-in-up stagger-6">
            <label className="block text-xs uppercase tracking-wider text-muted-foreground/70 mb-3 font-semibold">
              Avg Saves
            </label>
            <input
              type="number"
              min="0"
              value={saves}
              onChange={(e) => setSaves(Math.max(0, Number(e.target.value)))}
              className="w-full input-field rounded-xl border border-border/50 bg-background/50 px-4 py-3 text-sm font-medium text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all duration-200"
            />
            <p className="text-xs text-muted-foreground mt-2.5">per video</p>
          </div>

          {calcMode === "views" && (
            <div className="animate-fade-in-up stagger-6">
              <label className="block text-xs uppercase tracking-wider text-muted-foreground/70 mb-3 font-semibold">
                Avg Views
              </label>
              <input
                type="number"
                min="0"
                value={views}
                onChange={(e) => setViews(Math.max(0, Number(e.target.value)))}
                className="w-full input-field rounded-xl border border-border/50 bg-background/50 px-4 py-3 text-sm font-medium text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary/50 transition-all duration-200"
              />
              <p className="text-xs text-muted-foreground mt-2.5">per video</p>
            </div>
          )}
        </div>
      </div>

      {/* Gradient Divider */}
      <div className="h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent animate-fade-in-up stagger-3" />

      {/* Results Section: Gauge + Rating (Two Column) */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Score Gauge - Premium Card */}
        <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 p-8 shadow-sm hover:shadow-md hover:border-border/60 transition-all duration-300 animate-fade-in-up stagger-4">
          <div className="mb-8">
            <h3 className="text-xs uppercase tracking-wider text-muted-foreground/70 font-semibold mb-1">
              Engagement Score
            </h3>
            <p className="text-2xl font-bold text-foreground">Your Performance</p>
          </div>

          <div className="mb-8">
            {renderGauge()}
          </div>

          <div className="pt-6 border-t border-border/20">
            <div className="text-center space-y-2">
              <p className="text-xs uppercase tracking-wider text-muted-foreground/60 font-semibold">Rating</p>
              <p className={`text-4xl font-bold bg-gradient-to-r ${rating.color} bg-clip-text text-transparent`}>
                {rating.label}
              </p>
              <p className="text-sm text-muted-foreground leading-relaxed pt-3">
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
        </div>

        {/* Metrics Breakdown - Premium Card */}
        <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 p-8 shadow-sm hover:shadow-md hover:border-border/60 transition-all duration-300 animate-fade-in-up stagger-5">
          <div className="mb-8">
            <h3 className="text-xs uppercase tracking-wider text-muted-foreground/70 font-semibold mb-1">
              Engagement Breakdown
            </h3>
            <p className="text-2xl font-bold text-foreground">Interaction Mix</p>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-muted/30 p-4 border border-border/20">
              <span className="text-sm font-semibold text-foreground">Total Engagement</span>
              <span className="text-2xl font-bold bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent">
                {totalEngagement.toLocaleString()}
              </span>
            </div>

            {totalEngagement > 0 && (
              <div className="space-y-3 pt-2">
                {[
                  { label: "Likes", value: likes, color: "from-rose-500 to-pink-600", bg: "bg-rose-500/20" },
                  { label: "Comments", value: comments, color: "from-blue-500 to-cyan-600", bg: "bg-blue-500/20" },
                  { label: "Shares", value: shares, color: "from-amber-500 to-orange-600", bg: "bg-amber-500/20" },
                  { label: "Saves", value: saves, color: "from-green-500 to-emerald-600", bg: "bg-green-500/20" },
                ].map((item, idx) => (
                  <div key={idx} className="group">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-foreground">{item.label}</span>
                      <span className="text-sm font-bold text-muted-foreground">
                        {((item.value / totalEngagement) * 100).toFixed(1)}%
                      </span>
                    </div>
                    <div className="h-2.5 rounded-full bg-muted/40 overflow-hidden border border-border/20">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${item.color} transition-all duration-700 ease-out group-hover:shadow-lg`}
                        style={{ width: `${(item.value / totalEngagement) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Benchmark Comparison - Premium Card */}
      <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 p-8 shadow-sm hover:shadow-md hover:border-border/60 transition-all duration-300 animate-fade-in-up stagger-6">
        <div className="flex items-start gap-3 mb-8">
          <div className="p-2 rounded-lg bg-primary/10">
            <Info className="h-5 w-5 text-primary" />
          </div>
          <div>
            <h3 className="text-xs uppercase tracking-wider text-muted-foreground/70 font-semibold mb-1">
              Industry Benchmarks
            </h3>
            <p className="text-2xl font-bold text-foreground">2026 TikTok Engagement Rates</p>
          </div>
        </div>

        <div className="space-y-3">
          {benchmarks.map((bench, i) => {
            const isBetter = engagementRate > bench.rate;
            const isCurrentTier = bench.range === creatorTier;
            return (
              <div
                key={i}
                className={`group p-4 rounded-xl border transition-all duration-300 ${
                  isCurrentTier
                    ? "border-primary/40 bg-primary/8 shadow-sm"
                    : "border-border/30 bg-muted/20 hover:border-border/50 hover:bg-muted/30"
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-foreground">{bench.label}</span>
                    {isCurrentTier && (
                      <span className="text-xs bg-primary/20 text-primary px-2.5 py-1 rounded-full font-semibold animate-scale-in">
                        Your Tier
                      </span>
                    )}
                  </div>
                  <span
                    className={`text-sm font-bold ${
                      isBetter
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-muted-foreground"
                    }`}
                  >
                    {bench.rate.toFixed(2)}%
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-muted/40 overflow-hidden border border-border/20">
                  <div
                    className={`h-full rounded-full transition-all duration-700 ease-out ${
                      isBetter
                        ? "bg-gradient-to-r from-emerald-500 via-green-500 to-emerald-600 shadow-lg shadow-emerald-500/30"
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

      {/* Revenue Estimation - Three Premium Cards */}
      <div className="grid gap-6 lg:grid-cols-3">
        {[
          {
            title: "Estimated CPM",
            subtitle: "Based on Tier",
            value: `$${estimatedCPM.toFixed(2)}`,
            description: "Cost per 1000 views based on your engagement tier",
            delay: 3,
          },
          {
            title: "Sponsored Post Rate",
            subtitle: "Baseline Rate",
            value: `$${sponsorPostRate}`,
            description: "Followers × Engagement Rate × 0.5 multiplier",
            delay: 4,
          },
          {
            title: "Creator Fund Earnings",
            subtitle: "Per Video",
            value: `$${creatorFundEarnings}`,
            description: "At typical $0.025 per 1K views (varies by region)",
            delay: 5,
          },
        ].map((card, idx) => (
          <div
            key={idx}
            className={`revenue-card rounded-2xl border border-border/40 bg-gradient-to-br from-card/60 to-card/40 p-6 shadow-sm hover:shadow-md hover:border-border/60 transition-all duration-300 animate-fade-in-up stagger-${card.delay + idx}`}
          >
            <div className="mb-5">
              <h4 className="text-xs uppercase tracking-wider text-muted-foreground/70 font-semibold mb-1">
                {card.subtitle}
              </h4>
              <p className="text-lg font-bold text-foreground">{card.title}</p>
            </div>

            <div className="rounded-xl bg-gradient-to-br from-primary/12 via-primary/8 to-primary/5 p-5 mb-4 border border-primary/20">
              <p className="text-4xl font-bold text-foreground">
                {card.value}
              </p>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              {card.description}
            </p>
          </div>
        ))}
      </div>

      {/* Additional Info Footer - Premium Style */}
      <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/8 via-primary/5 to-primary/3 p-8 backdrop-blur-sm animate-fade-in-up stagger-6">
        <div className="space-y-4">
          <div>
            <p className="text-sm leading-relaxed text-foreground">
              <span className="font-bold text-primary">How It Works:</span> Engagement rates vary significantly by creator tier. Nano creators (1K-10K followers) typically see higher engagement rates (9.38%) because their audiences are more niche and invested, while Mega creators (1M+) see lower rates (3.19%) due to larger, more diverse audiences.
            </p>
          </div>
          <div className="pt-4 border-t border-primary/20">
            <p className="text-xs text-muted-foreground/80 leading-relaxed">
              Revenue estimates are based on 2026 industry data and may vary by location, niche, content category, and audience demographics. Actual earnings depend on viewer location, TikTok algorithm performance, and program eligibility.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default EngagementCalculator;