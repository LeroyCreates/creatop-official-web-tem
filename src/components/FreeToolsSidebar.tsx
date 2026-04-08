import {
  Download, Volume2, TrendingUp, ShieldAlert, Compass, BarChart3,
  Users, FileText, Wand2, Trash, Zap, Play, Eye, Lightbulb, Target, Pen,
} from "lucide-react";
import { LocalizedLink } from "@/components/LocalizedLink";
import { useLanguage } from "@/contexts/LanguageContext";

/* Tab key → free-tools route slug (only when they differ) */
const SLUG_MAP: Record<string, string> = {
  "banned-words-basic": "banned-words-checker",
  "color-palette": "color-palette-generator",
};

const toSlug = (key: string) => SLUG_MAP[key] ?? key;

const SECTIONS: { titleKey: string; fallback: string; items: { key: string; labelKey: string; icon: React.FC<React.SVGProps<SVGSVGElement>> }[] }[] = [
  {
    titleKey: "mediaTools",
    fallback: "Media Tools",
    items: [
      { key: "video-download", labelKey: "videoDownload", icon: Download },
      { key: "audio-extract", labelKey: "audioExtract", icon: Volume2 },
    ],
  },
  {
    titleKey: "tiktokTools",
    fallback: "TikTok Tools",
    items: [
      { key: "engagement-calculator", labelKey: "engagementCalc", icon: TrendingUp },
      { key: "banned-words-basic", labelKey: "wordChecker", icon: ShieldAlert },
      { key: "hashtag-generator", labelKey: "hashtagGen", icon: Compass },
      { key: "best-time-to-post", labelKey: "bestTime", icon: BarChart3 },
      { key: "username-generator", labelKey: "usernameGen", icon: Users },
      { key: "character-counter", labelKey: "charCounter", icon: FileText },
    ],
  },
  {
    titleKey: "creatorTools",
    fallback: "Creator Tools",
    items: [
      { key: "background-remover", labelKey: "bgRemover", icon: Wand2 },
      { key: "watermark-remover", labelKey: "watermark", icon: Trash },
      { key: "image-compressor", labelKey: "compressor", icon: Zap },
      { key: "video-to-gif", labelKey: "videoToGif", icon: Play },
      { key: "thumbnail-maker", labelKey: "thumbnail", icon: Eye },
      { key: "color-palette", labelKey: "colors", icon: Lightbulb },
      { key: "utm-builder", labelKey: "utmBuilder", icon: Target },
      { key: "script-timer", labelKey: "scriptTimer", icon: Pen },
    ],
  },
];

export const FreeToolsSidebar = ({ activeSlug }: { activeSlug: string }) => {
  const { t } = useLanguage();
  const wk = (t as any).workspace || {};
  const tabLabels = wk.tabs || {};
  const sidebarSections = wk.sidebarSections || {};

  return (
    <aside className="hidden lg:flex flex-col fixed left-0 top-20 bottom-0 w-52 border-r border-border bg-background z-30 overflow-y-auto">
      <div className="flex flex-col px-3 py-5">
        {SECTIONS.map((section, idx) => (
          <div key={section.titleKey}>
            {idx > 0 && <div className="my-2 border-t border-border/40" />}
            <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
              {sidebarSections[section.titleKey] || section.fallback}
            </p>
            {section.items.map((item) => {
              const slug = toSlug(item.key);
              const isActive = slug === activeSlug;
              return (
                <LocalizedLink
                  key={item.key}
                  to={`/free-tools/${slug}`}
                  className={`flex items-center gap-2.5 w-full rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-left ${
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <item.icon className="h-4 w-4 shrink-0" />
                  {tabLabels[item.labelKey] || item.labelKey}
                </LocalizedLink>
              );
            })}
          </div>
        ))}
      </div>
    </aside>
  );
};
