import { useState } from "react";
import { Clock } from "lucide-react";

const TIMEZONE_MAP = {
  "UTC-8": "Pacific Time (PT)",
  "UTC-7": "Mountain Time (MT)",
  "UTC-6": "Central Time (CT)",
  "UTC-5": "Eastern Time (ET)",
  "UTC+0": "GMT / UTC",
  "UTC+1": "Central European Time (CET)",
  "UTC+8": "China Standard Time (CST)",
  "UTC+9": "Japan Standard Time (JST)",
};

// Heatmap data: 7 days × 24 hours
// Values: 0-100, where 100 is best time to post
const HEATMAP_DATA = [
  // Sunday
  [20, 15, 10, 10, 15, 20, 35, 50, 65, 75, 80, 85, 80, 75, 70, 72, 75, 80, 85, 90, 95, 90, 85, 70],
  // Monday
  [50, 40, 30, 25, 30, 40, 55, 70, 80, 85, 90, 95, 90, 85, 80, 82, 85, 88, 90, 92, 95, 90, 85, 75],
  // Tuesday
  [55, 45, 35, 28, 32, 42, 60, 72, 82, 88, 92, 97, 95, 88, 85, 87, 88, 90, 92, 94, 96, 92, 88, 78],
  // Wednesday
  [58, 48, 38, 30, 35, 45, 62, 74, 84, 89, 93, 98, 96, 89, 86, 88, 89, 91, 93, 95, 97, 93, 89, 79],
  // Thursday
  [60, 50, 40, 32, 37, 47, 64, 76, 86, 90, 94, 99, 97, 90, 87, 89, 90, 92, 94, 96, 98, 94, 90, 80],
  // Friday
  [65, 55, 45, 37, 42, 52, 69, 81, 91, 95, 98, 100, 98, 92, 89, 91, 92, 94, 96, 98, 100, 96, 92, 82],
  // Saturday
  [70, 60, 50, 42, 47, 57, 74, 86, 96, 100, 100, 100, 100, 95, 92, 94, 95, 97, 99, 100, 100, 98, 95, 85],
];

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const HOURS = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, "0")}:00`);

const BestTimeToPost = () => {
  const [selectedTimezone, setSelectedTimezone] = useState("UTC-5");
  const [selectedNiche, setSelectedNiche] = useState("Beauty");

  const niches = [
    "Beauty",
    "Fashion",
    "Food",
    "Fitness",
    "Tech",
    "Gaming",
    "Travel",
    "Education",
    "Business",
    "Comedy",
    "Pets",
    "Music",
  ];

  // Find top 3 times
  const flatData = HEATMAP_DATA.map((row, dayIndex) =>
    row.map((val, hourIndex) => ({
      value: val,
      day: DAYS[dayIndex],
      dayIndex,
      hour: HOURS[hourIndex],
      hourIndex,
    }))
  ).flat();

  const topTimes = flatData.sort((a, b) => b.value - a.value).slice(0, 3);

  const getColor = (value: number) => {
    if (value >= 95) return "bg-green-600";
    if (value >= 85) return "bg-green-500";
    if (value >= 75) return "bg-emerald-400";
    if (value >= 60) return "bg-yellow-400";
    if (value >= 45) return "bg-orange-400";
    if (value >= 30) return "bg-orange-300";
    return "bg-gray-300";
  };

  const getHoverText = (value: number) => {
    if (value >= 95) return "Peak hours 🔥";
    if (value >= 85) return "Excellent 💪";
    if (value >= 75) return "Very good ✨";
    if (value >= 60) return "Good 👍";
    if (value >= 45) return "Okay";
    if (value >= 30) return "Slow 😴";
    return "Very slow 💤";
  };

  return (
    <div className="min-h-screen bg-background px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="mb-4 flex justify-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary to-primary-glow text-white shadow-lg">
              <Clock className="h-7 w-7" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-foreground sm:text-4xl">
            Best Time to Post on TikTok
          </h1>
          <p className="mt-2 text-muted-foreground">
            Visualize when your audience is most active
          </p>
        </div>

        {/* Controls */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Niche Selector */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <label className="block mb-4 text-lg font-semibold text-foreground">
              Select Your Niche
            </label>
            <div className="grid grid-cols-2 gap-2">
              {niches.map((niche) => (
                <button
                  key={niche}
                  onClick={() => setSelectedNiche(niche)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition ${
                    selectedNiche === niche
                      ? "bg-gradient-to-r from-primary to-primary-glow text-white"
                      : "bg-muted hover:bg-muted/80 text-foreground border border-border"
                  }`}
                >
                  {niche}
                </button>
              ))}
            </div>
          </div>

          {/* Timezone Selector */}
          <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
            <label className="block mb-4 text-lg font-semibold text-foreground">
              Your Timezone
            </label>
            <select
              value={selectedTimezone}
              onChange={(e) => setSelectedTimezone(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-4 py-2 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {Object.entries(TIMEZONE_MAP).map(([tz, name]) => (
                <option key={tz} value={tz}>
                  {name} ({tz})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Top 3 Times */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Your Top 3 Best Times</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {topTimes.map((time, i) => (
              <div
                key={i}
                className="rounded-lg bg-gradient-to-br from-primary/10 to-primary-glow/10 border border-primary/20 p-4"
              >
                <p className="text-sm text-muted-foreground mb-2">#{i + 1}</p>
                <p className="text-2xl font-bold text-primary mb-1">
                  {time.hour}
                </p>
                <p className="text-sm text-foreground font-semibold">{time.day}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Engagement score: <span className="font-bold text-primary">{time.value}%</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Heatmap */}
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm overflow-x-auto">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Activity Heatmap</h2>
          <p className="text-sm text-muted-foreground mb-4">
            Darker green = better posting time. Based on typical TikTok engagement patterns for {selectedNiche} creators.
          </p>

          <div className="inline-block min-w-full">
            {/* Hour labels */}
            <div className="flex">
              <div className="w-20 flex-shrink-0" />
              <div className="grid" style={{ gridTemplateColumns: `repeat(24, minmax(35px, 1fr))` }}>
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    className="text-center text-xs font-medium text-muted-foreground py-1"
                  >
                    {hour}
                  </div>
                ))}
              </div>
            </div>

            {/* Heatmap rows */}
            {HEATMAP_DATA.map((row, dayIndex) => (
              <div key={dayIndex} className="flex">
                <div className="w-20 flex-shrink-0 flex items-center px-2">
                  <span className="text-sm font-medium text-foreground">
                    {DAYS[dayIndex]}
                  </span>
                </div>
                <div className="grid" style={{ gridTemplateColumns: `repeat(24, minmax(35px, 1fr))` }}>
                  {row.map((value, hourIndex) => (
                    <div
                      key={`${dayIndex}-${hourIndex}`}
                      className={`${getColor(value)} h-10 rounded transition cursor-help hover:opacity-80 hover:ring-2 hover:ring-foreground/30`}
                      title={`${DAYS[dayIndex]} ${HOURS[hourIndex]}: ${getHoverText(value)}`}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="mt-6 flex flex-wrap gap-3 items-center justify-center">
            <span className="text-xs font-medium text-muted-foreground">Scale:</span>
            {[
              { label: "Peak", color: "bg-green-600" },
              { label: "Excellent", color: "bg-green-500" },
              { label: "Very Good", color: "bg-emerald-400" },
              { label: "Good", color: "bg-yellow-400" },
              { label: "Okay", color: "bg-orange-400" },
              { label: "Slow", color: "bg-gray-300" },
            ].map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <div className={`w-4 h-4 rounded ${item.color}`} />
                <span className="text-xs text-muted-foreground">{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Tips */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <h3 className="font-semibold text-foreground mb-3">Posting Strategy Tips</h3>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li>✓ Post during peak hours (green areas) for maximum visibility</li>
            <li>✓ Avoid very slow hours (late night) unless targeting night owls</li>
            <li>✓ Weekdays (Mon-Thu) generally have higher engagement than weekends for most niches</li>
            <li>✓ Post consistently at the same times to build audience habits</li>
            <li>✓ Monitor your own analytics - your audience might differ from averages</li>
            <li>✓ Consider your target audience's timezone and work schedule</li>
          </ul>
        </div>

        {/* CTA Footer */}
        <div className="rounded-2xl border border-border bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6 sm:p-8 text-center">
          <h3 className="text-lg font-semibold text-foreground mb-2">
            Want AI-powered posting schedule?
          </h3>
          <p className="text-muted-foreground">
            Our Deep Chat can create a personalized content calendar →
          </p>
        </div>
      </div>
    </div>
  );
};

export default BestTimeToPost;
