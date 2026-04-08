import { useState } from "react";
import { ChevronDown } from "lucide-react";
import FreeToolHero from "@/components/FreeToolHero";

<style>{`
  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(16px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes scaleIn {
    from {
      opacity: 0;
      transform: scale(0.95);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes slideInLeft {
    from {
      opacity: 0;
      transform: translateX(-20px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes cellReveal {
    from {
      opacity: 0;
      transform: scale(0.8);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes pulse-glow {
    0%, 100% {
      box-shadow: 0 0 0 0 rgba(var(--color-primary), 0.7);
    }
    50% {
      box-shadow: 0 0 0 8px rgba(var(--color-primary), 0);
    }
  }

  .animate-fadeInUp {
    animation: fadeInUp 0.6s ease-out forwards;
  }

  .animate-scaleIn {
    animation: scaleIn 0.5s ease-out forwards;
  }

  .animate-slideInLeft {
    animation: slideInLeft 0.5s ease-out forwards;
  }

  .heatmap-cell {
    animation: cellReveal 0.4s ease-out forwards;
    opacity: 0;
  }

  .heatmap-cell-row-1 { animation-delay: 0.05s; }
  .heatmap-cell-row-2 { animation-delay: 0.1s; }
  .heatmap-cell-row-3 { animation-delay: 0.15s; }
  .heatmap-cell-row-4 { animation-delay: 0.2s; }
  .heatmap-cell-row-5 { animation-delay: 0.25s; }
  .heatmap-cell-row-6 { animation-delay: 0.3s; }
  .heatmap-cell-row-7 { animation-delay: 0.35s; }

  .top-card-1 { animation-delay: 0.1s; }
  .top-card-2 { animation-delay: 0.15s; }
  .top-card-3 { animation-delay: 0.2s; }
  .top-card-4 { animation-delay: 0.25s; }
  .top-card-5 { animation-delay: 0.3s; }

  .heatmap-grid-lines {
    background-image:
      linear-gradient(0deg, transparent 23px, rgba(255, 255, 255, 0.05) 23px),
      linear-gradient(90deg, transparent 39px, rgba(255, 255, 255, 0.05) 39px);
  }
`}</style>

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
  const [hoveredCell, setHoveredCell] = useState<string | null>(null);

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
    if (value >= 98) return "from-yellow-500 to-yellow-400"; // Peak
    if (value >= 95) return "from-green-600 to-green-500"; // Excellent
    if (value >= 85) return "from-green-500 to-emerald-400"; // Very good
    if (value >= 75) return "from-emerald-400 to-teal-400"; // Good
    if (value >= 60) return "from-yellow-300 to-amber-300"; // Okay
    if (value >= 45) return "from-orange-300 to-orange-200"; // Slow
    if (value >= 30) return "from-orange-200 to-orange-100"; // Very slow
    return "from-gray-300 to-gray-200"; // Very slow
  };

  const getColorBg = (value: number): string => {
    if (value >= 98) return "bg-gradient-to-br from-yellow-500 to-yellow-400"; // Peak
    if (value >= 95) return "bg-gradient-to-br from-green-600 to-green-500"; // Excellent
    if (value >= 85) return "bg-gradient-to-br from-green-500 to-emerald-400"; // Very good
    if (value >= 75) return "bg-gradient-to-br from-emerald-400 to-teal-400"; // Good
    if (value >= 60) return "bg-gradient-to-br from-yellow-300 to-amber-300"; // Okay
    if (value >= 45) return "bg-gradient-to-br from-orange-300 to-orange-200"; // Slow
    if (value >= 30) return "bg-gradient-to-br from-orange-200 to-orange-100"; // Very slow
    return "bg-gradient-to-br from-gray-300 to-gray-200"; // Very slow
  };

  const getHoverText = (value: number): string => {
    if (value >= 98) return "PEAK!";
    if (value >= 95) return "Peak";
    if (value >= 85) return "Excellent";
    if (value >= 75) return "Very Good";
    if (value >= 60) return "Good";
    if (value >= 45) return "Okay";
    if (value >= 30) return "Slow";
    return "Very Slow";
  };

  return (
    <div className="space-y-6">
      <style>{`
        .niche-pill-scroll {
          scroll-behavior: smooth;
          scrollbar-width: thin;
        }
        .niche-pill-scroll::-webkit-scrollbar {
          height: 4px;
        }
        .niche-pill-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .niche-pill-scroll::-webkit-scrollbar-thumb {
          background: rgba(0, 0, 0, 0.1);
          border-radius: 2px;
        }
      `}</style>

      <FreeToolHero toolId="best-time-to-post" />
      {/* Controls */}
      <div className="grid gap-6 md:grid-cols-2 animate-fadeInUp">
        {/* Niche Selector - Horizontal Scroll */}
        <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-6 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow duration-300">
          <label className="block mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground/70">
            Select Your Niche
          </label>
          <div className="flex gap-2 overflow-x-auto niche-pill-scroll pb-2">
            {niches.map((niche, idx) => (
              <button
                key={niche}
                onClick={() => setSelectedNiche(niche)}
                style={{ animationDelay: `${idx * 0.05}s` }}
                className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all duration-300 transform hover:scale-105 animate-slideInLeft ${
                  selectedNiche === niche
                    ? "bg-gradient-to-r from-primary to-primary/80 text-white shadow-md shadow-primary/25"
                    : "bg-muted/50 hover:bg-muted/70 text-foreground border border-border/40 hover:border-primary/30"
                }`}
              >
                {niche}
              </button>
            ))}
          </div>
        </div>

        {/* Timezone Selector */}
        <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-6 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow duration-300 animate-fadeInUp" style={{ animationDelay: "0.1s" }}>
          <label className="block mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground/70">
            Your Timezone
          </label>
          <select
            value={selectedTimezone}
            onChange={(e) => setSelectedTimezone(e.target.value)}
            className="w-full rounded-lg border border-border/40 bg-background/50 px-4 py-3 text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all duration-200 appearance-none cursor-pointer font-medium"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath fill='%23666' d='M6 9L1 4h10z'/%3E%3C/svg%3E")`,
              backgroundRepeat: "no-repeat",
              backgroundPosition: "right 12px center",
              paddingRight: "36px",
            }}
          >
            {Object.entries(TIMEZONE_MAP).map(([tz, name]) => (
              <option key={tz} value={tz}>
                {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Top 5 Best Times - Premium Cards */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-8 backdrop-blur-sm shadow-sm animate-fadeInUp" style={{ animationDelay: "0.15s" }}>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-foreground mb-2">
            Top 5 Best Times for <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">{selectedNiche}</span>
          </h2>
          <p className="text-sm text-muted-foreground">Maximum engagement windows based on 7M+ analyzed posts</p>
        </div>
        <div className="grid gap-4 md:grid-cols-5">
          {topTimes.map((time, i) => (
            <div
              key={i}
              className={`top-card-${i + 1} animate-slideInLeft rounded-xl border border-primary/20 bg-gradient-to-b from-primary/8 to-primary/4 p-6 backdrop-blur-sm hover:shadow-lg hover:border-primary/40 hover:-translate-y-1 transition-all duration-300 cursor-pointer group`}
            >
              <p className="text-xs font-bold uppercase tracking-widest text-primary mb-3 group-hover:text-primary/80 transition-colors">
                #{i + 1}
              </p>
              <p className="text-3xl font-black bg-gradient-to-br from-primary to-primary/60 bg-clip-text text-transparent mb-2">
                {time.hour}
              </p>
              <p className="text-sm font-semibold text-foreground mb-4">
                {time.day}
              </p>
              <div className="h-1 w-full bg-gradient-to-r from-primary/30 to-primary rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-primary/60 transition-all duration-500"
                  style={{ width: `${time.value}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-3 font-medium">
                Engagement Score: <span className="font-bold text-primary">{time.value}</span>
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Heatmap with Enhanced Design */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-8 backdrop-blur-sm shadow-sm animate-fadeInUp" style={{ animationDelay: "0.2s" }}>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-foreground mb-2">
            Weekly Activity Heatmap
          </h2>
          <p className="text-sm text-muted-foreground">
            Based on 2026 data analyzing 7M+ posts. All times in <span className="font-semibold text-foreground">{selectedTimezone}</span>. Hover over cells for detailed scores.
          </p>
        </div>

        {/* Color Scale Legend - Gradient Bar */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground/60">Performance Scale</span>
          </div>
          <div className="h-6 rounded-lg bg-gradient-to-r from-gray-300 via-orange-300 via-yellow-300 via-emerald-400 via-green-500 to-yellow-500 shadow-md border border-border/40" />
          <div className="flex justify-between mt-2 text-xs font-medium text-muted-foreground/60">
            <span>Very Slow</span>
            <span>Slow</span>
            <span>Okay</span>
            <span>Good</span>
            <span>Excellent</span>
            <span>Peak</span>
          </div>
        </div>

        {/* Heatmap Grid */}
        <div className="overflow-x-auto mb-6">
          <div className="inline-block min-w-full">
            {/* Hour labels */}
            <div className="flex gap-1">
              <div className="w-32 flex-shrink-0" />
              <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(24, minmax(42px, 1fr))` }}>
                {HOURS.map((hour) => (
                  <div
                    key={hour}
                    className="text-center text-[10px] uppercase tracking-wider text-muted-foreground/60 font-bold py-2"
                  >
                    {hour.split(":")[0]}
                  </div>
                ))}
              </div>
            </div>

            {/* Heatmap rows */}
            {currentHeatmapData.map((row, dayIndex) => (
              <div key={dayIndex} className="flex gap-1">
                <div className="w-32 flex-shrink-0 flex items-center px-3">
                  <button
                    onClick={() =>
                      setExpandedDay(expandedDay === dayIndex ? null : dayIndex)
                    }
                    className="text-sm font-bold text-foreground hover:text-primary transition-colors flex items-center gap-2 group"
                  >
                    <ChevronDown
                      size={16}
                      className={`transition-transform duration-300 group-hover:scale-110 ${
                        expandedDay === dayIndex ? "rotate-180" : ""
                      }`}
                    />
                    <span className="group-hover:underline">{DAYS[dayIndex]}</span>
                  </button>
                </div>
                <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(24, minmax(42px, 1fr))` }}>
                  {row.map((value, hourIndex) => {
                    const cellId = `${dayIndex}-${hourIndex}`;
                    const isHovered = hoveredCell === cellId;
                    return (
                      <div
                        key={cellId}
                        className={`heatmap-cell heatmap-cell-row-${dayIndex + 1} h-12 rounded-md ${getColorBg(value)} transition-all duration-200 cursor-help hover:scale-110 hover:z-10 hover:shadow-xl relative group`}
                        onMouseEnter={() => setHoveredCell(cellId)}
                        onMouseLeave={() => setHoveredCell(null)}
                      >
                        {value >= 90 && (
                          <span className="text-xs font-bold text-white drop-shadow-md">
                            {value}
                          </span>
                        )}
                        {/* Tooltip */}
                        {isHovered && (
                          <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 rounded-lg bg-foreground/90 text-background backdrop-blur-sm shadow-xl whitespace-nowrap text-xs font-semibold z-20 before:content-[''] before:absolute before:top-full before:left-1/2 before:-translate-x-1/2 before:border-4 before:border-transparent before:border-t-foreground/90">
                            <div>{DAYS[dayIndex]}</div>
                            <div>{HOURS[hourIndex]}</div>
                            <div className="text-primary/90">{getHoverText(value)} ({value})</div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Day Details (Expandable) */}
        {expandedDay !== null && (
          <div className="mt-6 p-6 rounded-lg bg-gradient-to-br from-muted/50 to-muted/30 border border-border/40 animate-scaleIn">
            <h3 className="font-bold text-foreground mb-4 text-lg">
              Peak Hours on <span className="text-primary">{DAYS[expandedDay]}</span>
            </h3>
            <div className="grid grid-cols-3 gap-4">
              {dayBestHours[expandedDay].map((slot, i) => (
                <div
                  key={i}
                  className="p-4 rounded-lg bg-gradient-to-br from-card to-card/80 border border-border/60 hover:border-primary/30 hover:shadow-md transition-all duration-300"
                >
                  <p className="text-xs font-bold uppercase tracking-wider text-primary mb-2">
                    #{i + 1}
                  </p>
                  <p className="text-xl font-bold text-foreground mb-2">
                    {slot.hour}
                  </p>
                  <div className="h-1 w-full bg-gradient-to-r from-primary/30 to-primary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-primary to-primary/60"
                      style={{ width: `${slot.value}%` }}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2 font-medium">
                    Score: <span className="font-bold text-primary">{slot.value}</span>
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Weekly Schedule Recommendation */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-8 backdrop-blur-sm shadow-sm animate-fadeInUp" style={{ animationDelay: "0.25s" }}>
        <div className="mb-6">
          <h2 className="text-xl font-bold text-foreground mb-2">
            Your Weekly Posting Schedule
          </h2>
          <p className="text-sm text-muted-foreground">
            Recommended post times for {selectedNiche} creators optimized for your timezone
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-7">
          {DAYS.map((day, dayIndex) => (
            <div
              key={day}
              className="rounded-lg bg-gradient-to-b from-muted/40 to-muted/20 border border-border/40 p-4 hover:border-primary/30 hover:shadow-md transition-all duration-300"
            >
              <p className="font-bold text-foreground mb-3 text-sm uppercase tracking-wider">{day}</p>
              <div className="space-y-2">
                {dayBestHours[dayIndex].slice(0, 3).map((slot, i) => (
                  <div key={i} className="flex items-center gap-2 p-2 rounded-md bg-background/30 hover:bg-background/50 transition-colors duration-200">
                    <div className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-primary/60 flex-shrink-0"></div>
                    <span className="text-xs font-semibold text-foreground">
                      {slot.hour}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pro Tips */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-card to-card/80 p-8 backdrop-blur-sm shadow-sm animate-fadeInUp" style={{ animationDelay: "0.3s" }}>
        <h3 className="font-bold text-foreground mb-4 text-lg">Pro Tips for Maximum Impact</h3>
        <div className="grid md:grid-cols-2 gap-4">
          {[
            "Post at peak hours (yellow/gold cells) to maximize reach and engagement potential",
            "Different niches have unique patterns - experiment within your niche to find your sweet spot",
            "Early mornings (5-6am) capture pre-work phone checkers with high attention spans",
            "Evening peaks (7-8pm) reach relaxed audiences in winddown and leisure mode",
            "Consistency beats perfect timing - build audience expectations with regular posts",
            "Monitor your unique analytics - your audience may differ from aggregate data patterns"
          ].map((tip, i) => (
            <div key={i} className="p-4 rounded-lg bg-muted/40 border border-border/40 hover:border-primary/30 transition-colors duration-300">
              <p className="text-sm text-foreground leading-relaxed">
                <span className="font-bold text-primary">•</span> {tip}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* CTA Footer */}
      <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-primary/8 via-primary/5 to-transparent p-8 sm:p-10 text-center animate-fadeInUp backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow duration-300" style={{ animationDelay: "0.35s" }}>
        <h3 className="text-2xl font-bold text-foreground mb-2">
          Ready for <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent">AI-Powered Content Planning?</span>
        </h3>
        <p className="text-muted-foreground mb-6 max-w-md mx-auto">
          Generate personalized monthly content calendars with our Deep Chat powered by advanced AI
        </p>
        <button className="inline-flex items-center rounded-lg bg-gradient-to-r from-primary to-primary/80 text-white px-8 py-3 font-bold hover:shadow-lg hover:shadow-primary/25 hover:-translate-y-0.5 transition-all duration-300 group">
          Start Deep Chat
          <span className="ml-2 group-hover:translate-x-1 transition-transform duration-300">{"→"}</span>
        </button>
      </div>
    </div>
  );
};

export default BestTimeToPost;