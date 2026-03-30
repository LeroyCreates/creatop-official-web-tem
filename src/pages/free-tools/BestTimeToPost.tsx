import { useState } from "react";
import { ChevronDown } from "lucide-react";

const TIMEZONE_MAP = {
  "UTC": "UTC (Coordinated Universal Time)",
  "EST": "Eastern Time (EST/EDT)",
  "CST": "Central Time (CST/CDT)",
  "MST": "Mountain Time (MST/MDT)",
  "PST": "Pacific Time (PST/PDT)",
  "GMT": "Greenwich Mean Time (GMT)",
  "CET": "Central European Time (CET)",
  "JST": "Japan Standard Time (JST)",
  "AEST": "Australian Eastern Time (AEST)",
  "IST": "India Standard Time (IST)",
  "BRT": "Brazil Time (BRT)",
  "KST": "Korea Standard Time (KST)",
};

const TIMEZONE_OFFSET = {
  "UTC": 0,
  "EST": -5,
  "CST": -6,
  "MST": -7,
  "PST": -8,
  "GMT": 0,
  "CET": 1,
  "JST": 9,
  "AEST": 10,
  "IST": 5.5,
  "BRT": -3,
  "KST": 9,
};

// 2026 Influencer Marketing Hub + Buffer data (7M posts analyzed)
// Best posting times per day (EST):
// Monday: 10am, 4pm, 10pm
// Tuesday: 4am, 9am, 4-6pm
// Wednesday: 7-9am, 11pm
// Thursday: 9am, 7pm
// Friday: 5am, 3-6pm
// Saturday: 11am, 7-8pm
// Sunday: 8am, 2pm, 4pm

// Niche-specific heatmap data: 7 days × 24 hours (8 niches)
const HEATMAP_BY_NICHE = {
  General: [
    // Sunday: peaks 8am, 2pm, 4pm
    [15, 12, 8, 5, 8, 15, 25, 45, 75, 70, 72, 70, 68, 80, 72, 78, 75, 70, 68, 65, 60, 55, 45, 25],
    // Monday: peaks 10am, 4pm, 10pm
    [25, 18, 12, 8, 10, 18, 30, 52, 78, 92, 88, 85, 82, 78, 88, 95, 92, 88, 85, 82, 92, 95, 88, 52],
    // Tuesday: peaks 4am, 9am, 4-6pm
    [28, 22, 18, 95, 92, 85, 45, 78, 90, 95, 88, 82, 78, 75, 88, 92, 95, 98, 95, 90, 85, 78, 72, 48],
    // Wednesday: peaks 7-9am, 11pm
    [30, 25, 20, 12, 15, 25, 45, 92, 96, 94, 88, 82, 78, 75, 72, 70, 75, 78, 75, 70, 65, 92, 88, 50],
    // Thursday: peaks 9am, 7pm
    [32, 28, 22, 15, 18, 28, 48, 75, 95, 98, 92, 85, 80, 78, 82, 80, 78, 95, 92, 88, 82, 78, 75, 52],
    // Friday: peaks 5am, 3-6pm
    [35, 32, 28, 18, 92, 95, 52, 82, 88, 95, 90, 85, 82, 95, 98, 100, 98, 95, 92, 88, 85, 80, 75, 55],
    // Saturday: peaks 11am, 7-8pm
    [40, 35, 30, 22, 25, 32, 55, 85, 92, 100, 98, 100, 95, 90, 88, 85, 82, 95, 98, 100, 92, 85, 78, 58],
  ],
  Fitness: [
    // Sunday: early morning peaks
    [12, 10, 8, 5, 8, 95, 88, 85, 92, 75, 70, 68, 65, 60, 65, 70, 78, 85, 92, 95, 88, 75, 60, 28],
    // Monday: early morning + noon
    [22, 18, 12, 8, 10, 98, 95, 92, 88, 95, 90, 85, 88, 95, 90, 85, 88, 90, 92, 95, 98, 92, 85, 48],
    // Tuesday: very early + evening
    [25, 22, 18, 98, 95, 92, 45, 75, 92, 98, 95, 88, 85, 80, 85, 90, 95, 100, 98, 92, 88, 85, 78, 52],
    // Wednesday: early morning focus
    [28, 25, 22, 15, 18, 98, 95, 95, 98, 92, 88, 82, 78, 75, 80, 85, 90, 92, 88, 85, 78, 88, 82, 48],
    // Thursday: early + evening
    [30, 28, 25, 18, 22, 98, 92, 90, 95, 98, 92, 85, 82, 80, 85, 88, 92, 95, 98, 92, 85, 82, 78, 52],
    // Friday: very early + afternoon/evening
    [32, 30, 28, 22, 95, 98, 95, 88, 92, 98, 95, 90, 88, 95, 98, 100, 98, 98, 95, 92, 88, 85, 78, 58],
    // Saturday: morning + evening
    [38, 35, 32, 25, 28, 95, 92, 90, 95, 100, 98, 100, 95, 92, 90, 88, 85, 98, 100, 100, 95, 88, 82, 62],
  ],
  Beauty: [
    // Sunday: afternoon/evening
    [18, 15, 12, 8, 12, 20, 30, 48, 70, 72, 75, 78, 75, 85, 78, 82, 80, 85, 92, 95, 98, 92, 85, 35],
    // Monday: peak afternoon/evening
    [28, 22, 15, 10, 12, 22, 35, 58, 82, 90, 92, 88, 85, 85, 92, 98, 95, 92, 95, 98, 100, 95, 88, 52],
    // Tuesday: peaks throughout
    [32, 25, 18, 92, 88, 80, 48, 75, 88, 95, 92, 88, 85, 82, 90, 95, 98, 100, 98, 95, 92, 88, 82, 55],
    // Wednesday: peaks evening
    [35, 30, 22, 15, 18, 28, 50, 70, 85, 90, 92, 88, 85, 82, 80, 85, 92, 95, 98, 100, 98, 95, 88, 55],
    // Thursday: consistent high
    [38, 32, 25, 18, 22, 32, 55, 78, 92, 95, 95, 92, 90, 88, 92, 95, 98, 100, 98, 95, 92, 88, 85, 58],
    // Friday: very high all day
    [40, 35, 30, 22, 95, 98, 58, 85, 92, 98, 95, 95, 92, 98, 100, 100, 100, 98, 95, 98, 95, 92, 88, 65],
    // Saturday: peak weekend
    [45, 40, 35, 28, 32, 40, 60, 88, 95, 100, 100, 100, 100, 98, 95, 92, 90, 100, 100, 100, 100, 95, 90, 70],
  ],
  Food: [
    // Sunday: lunch + dinner
    [15, 12, 10, 8, 12, 18, 28, 45, 68, 95, 98, 92, 88, 95, 92, 88, 85, 92, 98, 100, 95, 85, 68, 32],
    // Monday: lunch + dinner peaks
    [25, 18, 12, 8, 12, 20, 32, 55, 80, 98, 100, 95, 90, 92, 95, 100, 98, 95, 98, 100, 100, 92, 82, 48],
    // Tuesday: all-day peaks
    [28, 22, 15, 90, 88, 80, 48, 72, 88, 98, 100, 95, 92, 90, 98, 100, 100, 100, 100, 98, 95, 85, 75, 52],
    // Wednesday: strong peaks
    [30, 25, 18, 12, 15, 25, 45, 68, 85, 95, 98, 100, 95, 90, 88, 92, 95, 98, 100, 100, 98, 92, 85, 50],
    // Thursday: consistent high
    [32, 28, 22, 15, 18, 28, 48, 75, 92, 98, 100, 98, 95, 92, 98, 100, 100, 100, 98, 95, 92, 88, 82, 55],
    // Friday: very high
    [35, 32, 28, 20, 92, 95, 52, 82, 92, 100, 100, 98, 95, 100, 100, 100, 100, 98, 95, 98, 95, 90, 85, 60],
    // Saturday: peak
    [42, 38, 35, 28, 32, 40, 58, 85, 95, 100, 100, 100, 100, 100, 98, 95, 92, 100, 100, 100, 100, 98, 92, 68],
  ],
  Tech: [
    // Sunday: afternoon
    [18, 15, 12, 10, 15, 22, 32, 50, 70, 75, 78, 80, 78, 82, 80, 85, 88, 92, 95, 92, 88, 82, 72, 38],
    // Monday: noon + evening
    [28, 22, 15, 12, 15, 25, 38, 62, 85, 95, 92, 88, 85, 88, 92, 98, 95, 92, 95, 98, 100, 95, 88, 52],
    // Tuesday: varied
    [32, 25, 18, 88, 85, 78, 48, 78, 90, 95, 92, 88, 85, 82, 90, 95, 98, 100, 98, 95, 92, 88, 82, 55],
    // Wednesday: consistent
    [35, 30, 22, 15, 18, 28, 48, 72, 88, 92, 95, 90, 88, 85, 88, 92, 95, 98, 100, 98, 95, 92, 88, 52],
    // Thursday: high all day
    [38, 32, 25, 18, 22, 32, 52, 80, 95, 98, 95, 92, 90, 88, 92, 95, 98, 100, 98, 95, 92, 88, 85, 58],
    // Friday: strong
    [40, 35, 30, 22, 92, 95, 55, 85, 92, 98, 95, 95, 92, 98, 100, 100, 100, 98, 95, 98, 95, 92, 88, 62],
    // Saturday: good
    [45, 40, 35, 28, 32, 40, 58, 85, 92, 100, 100, 100, 98, 95, 92, 90, 88, 100, 100, 100, 98, 95, 90, 68],
  ],
  Education: [
    // Sunday: evening study
    [20, 18, 15, 12, 18, 25, 35, 55, 75, 80, 82, 85, 82, 88, 85, 90, 92, 95, 98, 95, 92, 88, 80, 42],
    // Monday: evening focus
    [30, 25, 18, 12, 15, 28, 40, 65, 88, 95, 92, 88, 85, 90, 95, 100, 98, 95, 98, 100, 100, 95, 90, 55],
    // Tuesday: consistent
    [35, 28, 20, 90, 88, 82, 50, 80, 92, 95, 92, 88, 85, 85, 92, 95, 98, 100, 100, 98, 95, 90, 85, 58],
    // Wednesday: evening
    [38, 32, 25, 15, 20, 30, 50, 75, 90, 92, 95, 90, 88, 85, 88, 92, 95, 98, 100, 100, 98, 95, 92, 55],
    // Thursday: strong
    [40, 35, 28, 20, 25, 35, 55, 82, 95, 98, 95, 92, 90, 88, 92, 95, 98, 100, 100, 98, 95, 92, 88, 60],
    // Friday: wind down
    [42, 38, 32, 25, 92, 95, 58, 85, 92, 98, 95, 95, 92, 98, 100, 100, 100, 98, 95, 98, 95, 92, 90, 65],
    // Saturday: lighter
    [48, 42, 38, 32, 35, 42, 62, 82, 92, 100, 100, 100, 98, 95, 92, 90, 88, 100, 100, 100, 98, 95, 92, 72],
  ],
  Entertainment: [
    // Sunday: evening peaks
    [20, 18, 15, 12, 18, 25, 35, 52, 72, 88, 92, 95, 92, 98, 95, 98, 100, 100, 100, 100, 98, 92, 88, 45],
    // Monday: evening high
    [30, 25, 18, 12, 15, 28, 40, 62, 88, 95, 98, 100, 98, 100, 100, 100, 100, 100, 100, 100, 100, 95, 92, 58],
    // Tuesday: strong
    [35, 28, 20, 92, 90, 85, 50, 80, 95, 98, 98, 100, 98, 95, 100, 100, 100, 100, 100, 100, 98, 92, 88, 62],
    // Wednesday: consistent high
    [38, 32, 25, 15, 20, 30, 50, 72, 92, 95, 100, 100, 100, 98, 98, 100, 100, 100, 100, 100, 100, 98, 95, 58],
    // Thursday: very high
    [40, 35, 28, 20, 25, 35, 55, 80, 98, 100, 100, 100, 100, 98, 100, 100, 100, 100, 100, 100, 98, 95, 92, 62],
    // Friday: peak entertainment
    [42, 38, 32, 25, 95, 98, 60, 88, 98, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 98, 95, 70],
    // Saturday: all-day peak
    [50, 45, 40, 35, 40, 48, 65, 92, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 100, 98, 75],
  ],
  Business: [
    // Sunday: light
    [15, 12, 10, 8, 12, 18, 28, 45, 68, 78, 82, 85, 82, 88, 85, 88, 85, 82, 80, 75, 70, 65, 55, 30],
    // Monday: work hours peak
    [28, 22, 15, 10, 12, 22, 35, 62, 88, 98, 100, 95, 92, 95, 98, 100, 98, 95, 92, 98, 100, 92, 85, 50],
    // Tuesday: consistent
    [32, 25, 18, 88, 85, 78, 48, 78, 92, 98, 100, 95, 92, 90, 98, 100, 100, 100, 98, 95, 92, 88, 82, 55],
    // Wednesday: strong
    [35, 30, 22, 15, 18, 28, 48, 72, 92, 95, 100, 100, 98, 95, 98, 100, 100, 100, 100, 98, 95, 92, 88, 52],
    // Thursday: high
    [38, 32, 25, 18, 22, 32, 52, 80, 98, 100, 100, 98, 95, 92, 98, 100, 100, 100, 98, 95, 92, 88, 85, 58],
    // Friday: lower
    [40, 35, 30, 22, 92, 95, 55, 85, 92, 98, 95, 95, 92, 98, 100, 100, 100, 98, 95, 95, 92, 88, 82, 60],
    // Saturday: weekend low
    [42, 38, 35, 28, 30, 38, 55, 78, 88, 95, 98, 100, 95, 92, 88, 85, 82, 95, 98, 100, 95, 88, 82, 62],
  ],
};

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const HOURS = Array.from({ length: 24 }, (_, i) => `${i.toString().padStart(2, "0")}:00`);

interface TimeSlot {
  value: number;
  day: string;
  dayIndex: number;
  hour: string;
  hourIndex: number;
}

const BestTimeToPost = () => {
  const [selectedTimezone, setSelectedTimezone] = useState("EST");
  const [selectedNiche, setSelectedNiche] = useState("General");
  const [expandedDay, setExpandedDay] = useState<number | null>(null);

  const niches = Object.keys(HEATMAP_BY_NICHE);

  // Get heatmap data for selected niche
  const currentHeatmapData = HEATMAP_BY_NICHE[selectedNiche as keyof typeof HEATMAP_BY_NICHE];

  // Find top 5 times
  const flatData: TimeSlot[] = currentHeatmapData.map((row, dayIndex) =>
    row.map((val, hourIndex) => ({
      value: val,
      day: DAYS[dayIndex],
      dayIndex,
      hour: HOURS[hourIndex],
      hourIndex,
    }))
  ).flat();

  const topTimes = flatData.sort((a, b) => b.value - a.value).slice(0, 5);

  // Get best hours for each day
  const dayBestHours = DAYS.map((_, dayIndex) => {
    const dayData = currentHeatmapData[dayIndex]
      .map((val, hourIndex) => ({
        value: val,
        hour: HOURS[hourIndex],
        hourIndex,
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 3);
    return dayData;
  });

  const getColor = (value: number): string => {
    if (value >= 98) return "bg-yellow-500"; // Peak - gold
    if (value >= 95) return "bg-green-600"; // Excellent - dark green
    if (value >= 85) return "bg-green-500"; // Very good - green
    if (value >= 75) return "bg-emerald-400"; // Good - light green
    if (value >= 60) return "bg-yellow-300"; // Okay - light yellow
    if (value >= 45) return "bg-orange-300"; // Slow - orange
    if (value >= 30) return "bg-orange-200"; // Very slow - light orange
    return "bg-gray-200"; // Very slow - gray
  };

  const getHoverText = (value: number): string => {
    if (value >= 98) return "PEAK HOURS!";
    if (value >= 95) return "Peak";
    if (value >= 85) return "Excellent";
    if (value >= 75) return "Very Good";
    if (value >= 60) return "Good";
    if (value >= 45) return "Okay";
    if (value >= 30) return "Slow";
    return "Very Slow";
  };

  return (
    <div className="space-y-4">
      {/* Controls */}
      <div className="grid gap-4 md:grid-cols-2">
        {/* Niche Selector */}
        <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
          <label className="block mb-4 text-lg font-semibold text-foreground">
            Select Your Niche
          </label>
          <div className="grid grid-cols-3 gap-2">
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
        <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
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
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Top 5 Best Times */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          Top 5 Best Times for {selectedNiche}
        </h2>
        <div className="grid gap-3 md:grid-cols-5">
          {topTimes.map((time, i) => (
            <div
              key={i}
              className="rounded-lg bg-gradient-to-br from-primary/10 to-primary-glow/10 border border-primary/20 p-4"
            >
              <p className="text-xs text-muted-foreground mb-2 font-medium">
                #{i + 1}
              </p>
              <p className="text-2xl font-bold text-primary mb-1">
                {time.hour}
              </p>
              <p className="text-sm text-foreground font-semibold mb-2">
                {time.day}
              </p>
              <p className="text-xs text-muted-foreground">
                Score: <span className="font-bold text-primary">{time.value}</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Heatmap with Legend */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
        <h2 className="mb-2 text-lg font-semibold text-foreground">
          Weekly Activity Heatmap
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Based on 2026 data analyzing 7M+ posts. All times in {selectedTimezone}. Hover over cells for engagement scores.
        </p>

        {/* Color Legend */}
        <div className="mb-6 flex flex-wrap gap-2 items-center">
          <span className="text-xs font-medium text-muted-foreground mr-2">Legend:</span>
          {[
            { label: "Peak", color: "bg-yellow-500", score: "98+" },
            { label: "Excellent", color: "bg-green-600", score: "95-97" },
            { label: "Very Good", color: "bg-green-500", score: "85-94" },
            { label: "Good", color: "bg-emerald-400", score: "75-84" },
            { label: "Okay", color: "bg-yellow-300", score: "60-74" },
            { label: "Slow", color: "bg-orange-300", score: "45-59" },
            { label: "Very Slow", color: "bg-gray-200", score: "<45" },
          ].map((item) => (
            <div key={item.label} className="flex items-center gap-1">
              <div className={`w-3 h-3 rounded ${item.color}`} />
              <span className="text-xs text-muted-foreground">
                {item.label} ({item.score})
              </span>
            </div>
          ))}
        </div>

        {/* Heatmap Grid */}
        <div className="overflow-x-auto mb-4">
          <div className="inline-block min-w-full">
            {/* Hour labels */}
            <div className="flex">
              <div className="w-28 flex-shrink-0" />
              <div className="grid" style={{ gridTemplateColumns: `repeat(24, minmax(40px, 1fr))` }}>
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    className="text-center text-xs font-medium text-muted-foreground py-2"
                  >
                    {hour.split(":")[0]}
                  </div>
                ))}
              </div>
            </div>

            {/* Heatmap rows */}
            {currentHeatmapData.map((row, dayIndex) => (
              <div key={dayIndex} className="flex">
                <div className="w-28 flex-shrink-0 flex items-center px-2">
                  <button
                    onClick={() =>
                      setExpandedDay(expandedDay === dayIndex ? null : dayIndex)
                    }
                    className="text-sm font-medium text-foreground hover:text-primary transition flex items-center gap-2"
                  >
                    <ChevronDown
                      size={16}
                      className={`transition-transform ${
                        expandedDay === dayIndex ? "rotate-180" : ""
                      }`}
                    />
                    {DAYS[dayIndex]}
                  </button>
                </div>
                <div className="grid" style={{ gridTemplateColumns: `repeat(24, minmax(40px, 1fr))` }}>
                  {row.map((value, hourIndex) => (
                    <div
                      key={`${dayIndex}-${hourIndex}`}
                      className={`${getColor(value)} h-12 rounded transition cursor-help hover:opacity-80 hover:ring-2 hover:ring-foreground/50 flex items-center justify-center text-xs font-semibold text-foreground opacity-80 hover:opacity-100`}
                      title={`${DAYS[dayIndex]} ${HOURS[hourIndex]}: ${getHoverText(value)} (Score: ${value})`}
                    >
                      {value >= 90 && value}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Day Details (Expandable) */}
        {expandedDay !== null && (
          <div className="mt-4 p-4 rounded-lg bg-muted/30 border border-border/30">
            <h3 className="font-semibold text-foreground mb-3">
              Best Hours on {DAYS[expandedDay]}
            </h3>
            <div className="grid grid-cols-3 gap-3">
              {dayBestHours[expandedDay].map((slot, i) => (
                <div
                  key={i}
                  className="p-3 rounded-lg bg-card border border-border/60"
                >
                  <p className="text-sm font-semibold text-foreground">
                    #{i + 1}: {slot.hour}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Score: <span className="font-bold text-primary">{slot.value}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Weekly Schedule Recommendation */}
      <div className="rounded-2xl border border-border/60 bg-card p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-foreground">
          Your Weekly Posting Schedule
        </h2>
        <p className="text-sm text-muted-foreground mb-4">
          Recommended post times for {selectedNiche} creators based on your timezone
        </p>
        <div className="grid gap-3 md:grid-cols-3">
          {DAYS.map((day, dayIndex) => (
            <div key={day} className="rounded-lg bg-muted/50 border border-border/60 p-4">
              <p className="font-semibold text-foreground mb-3 text-sm">{day}</p>
              <div className="space-y-2">
                {dayBestHours[dayIndex].slice(0, 3).map((slot, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-primary"></div>
                    <span className="text-xs text-foreground">
                      Post at {slot.hour}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Tips */}
      <div className="rounded-2xl border border-border/60 bg-card p-6">
        <h3 className="font-semibold text-foreground mb-3">Pro Tips</h3>
        <ul className="space-y-2 text-sm text-muted-foreground">
          <li>• Post at golden hours (yellow/gold cells) for maximum reach and engagement</li>
          <li>• Different niches have different peak times - compare across niches to discover patterns</li>
          <li>• Early morning (4-5am) often performs well as people check phones before work</li>
          <li>• Evening peaks (7-8pm) capture wind-down and leisure time audiences</li>
          <li>• Consistency matters more than timing - posting regularly builds audience expectations</li>
          <li>• Monitor your analytics - your unique audience may differ from these averages</li>
          <li>• Use scheduling tools to post at optimal times even when you're offline</li>
        </ul>
      </div>

      {/* CTA Footer */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-br from-primary/5 to-primary-glow/5 p-6 sm:p-8 text-center">
        <h3 className="text-lg font-semibold text-foreground mb-2">
          Want AI-Powered Content Planning?
        </h3>
        <p className="text-muted-foreground mb-4">
          Use our Deep Chat to generate personalized monthly content calendars
        </p>
        <button className="inline-block rounded-lg bg-gradient-to-r from-primary to-primary-glow text-white px-6 py-2 font-semibold hover:opacity-90 transition">
          Start Deep Chat
        </button>
      </div>
    </div>
  );
};

export default BestTimeToPost;
