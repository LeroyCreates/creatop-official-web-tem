import { useState } from "react";
import { TrendingUp, Info } from "lucide-react";

const EngagementCalculator = () => {
  const [followers, setFollowers] = useState<number>(10000);
  const [likes, setLikes] = useState<number>(500);
  const [comments, setComments] = useState<number>(50);
  const [shares, setShares] = useState<number>(30);
  const [saves, setSaves] = useState<number>(100);

  const totalEngagement = likes + comments + shares + saves;
  const engagementRate = followers > 0 ? (totalEngagement / followers) * 100 : 0;

  // Color coded rating
  const getRating = () => {
    if (engagementRate > 8) return { label: "Excellent", color: "from-green-500 to-emerald-600" };
    if (engagementRate > 4) return { label: "Good", color: "from-blue-500 to-cyan-600" };
    if (engagementRate > 2) return { label: "Average", color: "from-yellow-500 to-amber-600" };
    return { label: "Low", color: "from-orange-500 to-red-600" };
  };

  const rating = getRating();
  const estimatedCPM = engagementRate > 0 ? (engagementRate * 5 + 2) : 0;
  const estimatedEarnings = (followers / 1000) * estimatedCPM;

  // Industry benchmarks
  const benchmarks = [
    { label: "TikTok Average", rate: 5.5 },
    { label: "Top 10% Creators", rate: 12 },
  ];

  const renderGauge = () => {
    const percentage = Math.min((engagementRate / 15) * 100, 100);
    const radius = 45;
    const circumference = 2 * Math.PI * radius;
    const offset = circumference - (percentage / 100) * circumference;

    return (
      <div className="flex justify-center items-center">
        <svg width="120" height="120" viewBox="0 0 120 120">
          {/* Background circle */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            stroke="currentColor"
            strokeWidth="8"
            fill="none"
            className="text-muted"
          />
          {/* Progress circle */}
          <circle
            cx="60"
            cy="60"
            r={radius}
            stroke="url(#gaugeGradient)"
            strokeWidth="8"
            fill="none"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            className="transition-all duration-500"
            style={{
              transform: "rotate(-90deg)",
              transformOrigin: "60px 60px",
            }}
          />
          <defs>
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="hsl(265, 60%, 48%)" />
              <stop offset="100%" stopColor="hsl(265, 55%, 58%)" />
            </linearGradient>
          </defs>
          {/* Center text */}
          <text
            x="60"
            y="60"
            textAnchor="middle"
            dy="0.3em"
            className="text-base font-bold fill-foreground"
          >
            {engagementRate.toFixed(2)}%
          </text>
        </svg>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-glow text-white shadow-lg">
              <TrendingUp className="h-7 w-7" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
            Engagement Rate Calculator
          </h1>
          <p className="mt-2 text-muted-foreground">
            Measure your TikTok engagement and compare against industry benchmarks
          </p>
        </div>

        {/* Input Card */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <h2 className="mb-6 text-lg font-semibold text-foreground">Enter Your Stats</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {/* Followers */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Followers
              </label>
              <input
                type="number"
                value={followers}
                onChange={(e) => setFollowers(Math.max(1, Number(e.target.value)))}
                className="w-full rounded-lg border border-input bg-background px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Likes */}
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">
                Avg Likes per Video
              </label>
              <input
                type="number"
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
                value={saves}
                onChange={(e) => setSaves(Math.max(0, Number(e.target.value)))}
                className="w-full rounded-lg border border-input bg-background px-4 py-2 text-sm text-foreground placeholder-muted-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </div>

        {/* Results Section */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Score Gauge */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-6 text-center text-lg font-semibold text-foreground">
              Your Engagement Score
            </h3>
            {renderGauge()}
            <div className="mt-6 text-center">
              <p className={`text-sm font-medium text-foreground mb-1`}>
                Rating: <span className={`bg-gradient-to-r ${rating.color} bg-clip-text text-transparent font-bold`}>{rating.label}</span>
              </p>
              <p className="text-xs text-muted-foreground">
                {engagementRate > 8
                  ? "Exceptional! Your engagement is performing at the top tier."
                  : engagementRate > 4
                  ? "Strong engagement! You're above average."
                  : engagementRate > 2
                  ? "Decent engagement. Room for improvement."
                  : "Focus on improving engagement with better CTAs."}
              </p>
            </div>
          </div>

          {/* Metrics Breakdown */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-foreground">Metrics Breakdown</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                <span className="text-sm text-muted-foreground">Total Engagement</span>
                <span className="font-bold text-foreground">{totalEngagement.toLocaleString()}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                <span className="text-sm text-muted-foreground">Likes</span>
                <span className="font-semibold text-foreground">{((likes / totalEngagement) * 100).toFixed(1)}%</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                <span className="text-sm text-muted-foreground">Comments</span>
                <span className="font-semibold text-foreground">{((comments / totalEngagement) * 100).toFixed(1)}%</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                <span className="text-sm text-muted-foreground">Shares</span>
                <span className="font-semibold text-foreground">{((shares / totalEngagement) * 100).toFixed(1)}%</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/30 p-3">
                <span className="text-sm text-muted-foreground">Saves</span>
                <span className="font-semibold text-foreground">{((saves / totalEngagement) * 100).toFixed(1)}%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Benchmarks & Earnings */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Industry Benchmarks */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-foreground flex items-center gap-2">
              <Info className="h-5 w-5 text-primary" />
              Industry Benchmarks
            </h3>
            <div className="space-y-4">
              {benchmarks.map((bench, i) => {
                const isBetter = engagementRate > bench.rate;
                return (
                  <div key={i}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">{bench.label}</span>
                      <span className={`text-sm font-semibold ${isBetter ? "text-green-600" : "text-amber-600"}`}>
                        {bench.rate.toFixed(2)}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${isBetter ? "bg-green-500" : "bg-amber-500"}`}
                        style={{ width: `${Math.min((bench.rate / 15) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Estimated Earnings */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <h3 className="mb-4 text-lg font-semibold text-foreground">Estimated TikTok Shop Earnings</h3>
            <div className="space-y-3">
              <div className="rounded-lg bg-gradient-to-br from-primary/10 to-primary-glow/10 p-4">
                <p className="text-xs text-muted-foreground mb-1">Estimated CPM</p>
                <p className="text-2xl font-bold text-primary">${estimatedCPM.toFixed(2)}</p>
              </div>
              <div className="rounded-lg bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground mb-1">Est. Monthly Earnings (per 1000 views)</p>
                <p className="text-2xl font-bold text-foreground">${estimatedEarnings.toFixed(2)}</p>
              </div>
              <p className="text-xs text-muted-foreground">
                Note: Earnings vary based on viewer location, content category, and TikTok Shop program terms. This is an estimation only.
              </p>
            </div>
          </div>
        </div>

        {/* CTA Footer */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6 sm:p-8 text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Want deeper TikTok insights?
          </h3>
          <p className="text-muted-foreground mb-4">
            Use our AI Video Analyzer to decode what makes viral videos work →
          </p>
        </div>
      </div>
    </div>
  );
};

export default EngagementCalculator;
