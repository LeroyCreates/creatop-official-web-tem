import { LocalizedLink } from "@/components/LocalizedLink";
import { analytics } from "@/services/analyticsService";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import {
  Search,
  FileText,
  MessageCircle,
  ShieldAlert,
  Sparkles,
  Check,
  Chrome,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useScrollReveal } from "@/hooks/useScrollReveal";

const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj";

const tools = [
  {
    slug: "video-analyzer",
    title: "Video Analyzer",
    tagline: "Decode winning patterns from any TikTok video",
    description:
      "Paste any TikTok URL and get an AI-powered breakdown of hooks, pacing, visual style, and engagement triggers.",
    icon: Search,
    gradient: "from-primary to-primary-glow",
    highlights: [
      "Hook & opening analysis in seconds",
      "Pacing and transition breakdown",
      "Engagement trigger detection",
      "Competitor style comparison",
    ],
  },
  {
    slug: "script-generator",
    title: "Script Generator",
    tagline: "Turn insights into shoot-ready scripts",
    description:
      "Generate complete TikTok scripts with proven hooks, compelling body copy, and effective CTAs tailored to your niche.",
    icon: FileText,
    gradient: "from-accent to-primary",
    highlights: [
      "Niche-specific hook generation",
      "Multiple format support",
      "Trend-aware content creation",
      "A/B script variations",
    ],
  },
  {
    slug: "deep-chat",
    title: "Deep Chat",
    tagline: "Your AI content strategist",
    description:
      "Have in-depth conversations about TikTok strategy with an AI that understands the platform inside out.",
    icon: MessageCircle,
    gradient: "from-primary-glow to-accent",
    highlights: [
      "Personalized strategy sessions",
      "Trend timing predictions",
      "Audience growth advice",
      "Monetization playbooks",
    ],
  },
  {
    slug: "banned-words",
    title: "Banned Words Checker",
    tagline: "Keep your content safe from shadow bans",
    description:
      "Scan your scripts and captions for words and phrases that could trigger TikTok's content filters or reduce your reach.",
    icon: ShieldAlert,
    gradient: "from-destructive/80 to-primary",
    highlights: [
      "Real-time script scanning",
      "Up-to-date banned word database",
      "Safe alternative suggestions",
      "Multi-language support",
    ],
  },
];

const ToolsPage = () => {
  const heroReveal = useScrollReveal({ threshold: 0.1 });
  const listReveal = useScrollReveal({ threshold: 0.05 });

  return (
    <>
      <SEOHead
        title="AI Tools for TikTok Creators — Creatop.ai"
        description="Powerful AI tools to analyze viral TikTok videos, generate scripts, check banned words, and get expert content strategy advice."
      />
      <Navbar />
      <main className="grain-overlay min-h-screen pt-20">

        {/* ── Hero ── */}
        <section className="relative overflow-hidden px-4 py-10 sm:py-16 lg:py-20">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
          <div className="pointer-events-none absolute -top-20 right-10 h-[300px] w-[300px] rounded-full bg-primary/8 blur-[100px] sm:h-[400px] sm:w-[400px]" />
          <div className="pointer-events-none absolute bottom-0 left-10 h-[200px] w-[200px] rounded-full bg-accent/6 blur-[80px]" />

          <div ref={heroReveal.ref} className={`container mx-auto max-w-4xl text-center ${heroReveal.className}`}>
            <div className="mb-3 sm:mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-3 py-1 sm:px-4 sm:py-1.5 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Your TikTok Creator Workspace
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">
              All the AI tools you need,{" "}
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                in one place
              </span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm sm:text-lg text-muted-foreground">
              Analyze, create, strategize, and stay safe — everything to grow your TikTok presence.
            </p>
          </div>
        </section>

        {/* ── Tool Cards ── */}
        <section className="px-3 sm:px-4 pb-6 sm:pb-10">
          <div
            ref={listReveal.ref}
            className={`container mx-auto max-w-4xl grid gap-2.5 sm:gap-3 sm:grid-cols-2 ${listReveal.className}`}
          >
            {tools.map((tool, i) => {
              const Icon = tool.icon;
              return (
                <LocalizedLink
                  key={tool.slug}
                  to={`/tools/${tool.slug}/use`}
                  onClick={() => analytics.toolCardClick(tool.slug, i)}
                  className="group relative overflow-hidden rounded-xl border border-border bg-card p-3.5 sm:p-4 shadow-sm transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
                >
                  {/* Ambient glow */}
                  <div
                    className={cn(
                      "pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full opacity-[0.07] blur-2xl bg-gradient-to-br",
                      tool.gradient
                    )}
                  />

                  <div className="flex items-start gap-3">
                    {/* Gradient icon badge */}
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-md",
                        tool.gradient
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </div>

                    {/* Text content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-foreground">{tool.title}</h3>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40 transition-all duration-200 group-hover:translate-x-0.5 group-hover:text-primary" />
                      </div>
                      <p className="text-[11px] font-semibold text-primary leading-snug">{tool.tagline}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground line-clamp-1">
                        {tool.description}
                      </p>

                      {/* Feature chips */}
                      <div className="mt-2 flex flex-wrap gap-1">
                        {tool.highlights.slice(0, 2).map((h, j) => (
                          <span
                            key={j}
                            className="inline-flex items-center gap-0.5 rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground"
                          >
                            <Check className="h-2 w-2 shrink-0 text-primary" />
                            {h.length > 20 ? h.substring(0, 20) + "…" : h}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </LocalizedLink>
              );
            })}
          </div>
        </section>

        {/* ── Chrome extension ── */}
        <section className="border-t border-border bg-muted/30 px-4 py-10 sm:py-12">
          <div className="container mx-auto max-w-2xl text-center">
            <p className="text-sm text-muted-foreground">
              All tools are also available in our{" "}
              <a
                href={CHROME_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-2 transition hover:text-foreground"
              >
                <Chrome className="h-3.5 w-3.5" />
                free Chrome extension →
              </a>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default ToolsPage;
