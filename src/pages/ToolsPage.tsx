import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { analytics } from "@/services/analyticsService";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import {
  Search,
  FileText,
  MessageCircle,
  ShieldAlert,
  Sparkles,
  Check,
  Chrome,
  Link2,
  Cpu,
  Lightbulb,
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
    steps: [
      { icon: Link2, title: "Paste any TikTok URL", description: "Drop a link to any video you want to study" },
      { icon: Cpu, title: "AI breaks down hooks, pacing & style", description: "Our AI dissects every element that makes it work" },
      { icon: Lightbulb, title: "Get actionable insights to replicate", description: "Walk away with a clear playbook for your own content" },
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
    steps: [
      { icon: FileText, title: "Describe your niche & topic", description: "Tell us what you create and who you're speaking to" },
      { icon: Cpu, title: "AI generates hook + body + CTA", description: "Get a complete script structure optimized for engagement" },
      { icon: Lightbulb, title: "Get a shoot-ready script in seconds", description: "Copy, customize, and start filming right away" },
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
    steps: [
      { icon: MessageCircle, title: "Ask any TikTok strategy question", description: "From growth tactics to monetization — ask anything" },
      { icon: Cpu, title: "AI analyzes trends & best practices", description: "Draws from real platform data and creator strategies" },
      { icon: Lightbulb, title: "Get personalized growth advice", description: "Actionable recommendations tailored to your account" },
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
    steps: [
      { icon: FileText, title: "Paste your script or caption", description: "Drop in any text you plan to publish on TikTok" },
      { icon: Cpu, title: "AI scans against banned word database", description: "Checks every word against our constantly updated list" },
      { icon: Lightbulb, title: "Get safe alternatives instantly", description: "Replace risky words without losing your message" },
    ],
  },
];

const ToolsPage = () => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const selected = tools[selectedIndex];
  const navigate = useNavigate();

  const heroReveal = useScrollReveal({ threshold: 0.1 });
  const cardReveal = useScrollReveal({ threshold: 0.1 });
  const stepsReveal = useScrollReveal({ threshold: 0.15 });

  return (
    <>
      <SEOHead
        title="AI Tools for TikTok Creators — Creatop.ai"
        description="Powerful AI tools to analyze viral TikTok videos, generate scripts, check banned words, and get expert content strategy advice."
      />
      <Navbar />
      <main className="grain-overlay min-h-screen pt-20">
        {/* Hero */}
        <section className="relative overflow-hidden px-4 py-10 sm:py-16 lg:py-24">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
          {/* Light blobs */}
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

        {/* Tool selector + preview */}
        <section className="px-3 sm:px-4 pb-10 sm:pb-12">
          <div className="container mx-auto max-w-4xl">
            {/* Tool selector: 2×2 grid on mobile, horizontal on sm+ */}
            <div className="mb-6 sm:mb-8 flex justify-center">
              <div className="w-full sm:w-auto">
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-sm sm:inline-flex sm:flex-wrap sm:justify-center sm:gap-2 sm:p-2">
                  {tools.map((tool, i) => {
                    const Icon = tool.icon;
                    const isActive = i === selectedIndex;
                    return (
                      <button
                        key={tool.slug}
                        onClick={() => { setSelectedIndex(i); analytics.toolCardClick(tool.slug, i); navigate(`/tools/${tool.slug}/use`); }}
                        className={cn(
                          "btn-press group flex flex-col items-center gap-1 sm:gap-1.5 rounded-xl px-3 py-3 sm:px-6 sm:py-3 transition-all duration-200",
                          isActive
                            ? "bg-primary text-primary-foreground shadow-md"
                            : "text-muted-foreground hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <Icon className="h-5 w-5" />
                        <span className="text-[11px] sm:text-xs font-medium leading-none whitespace-nowrap">
                          {tool.title.split(" ").slice(0, 2).join(" ")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Preview card */}
            <div
              ref={cardReveal.ref}
              key={selected.slug}
              className={`animate-fade-in rounded-2xl border border-border bg-card shadow-lg ${cardReveal.className}`}
            >
              <div className="grid gap-0 md:grid-cols-[3fr_2fr]">
                {/* Left — info */}
                <div className="flex flex-col justify-center p-5 sm:p-8 md:p-10">
                  <div
                    className={cn(
                      "mb-3 sm:mb-4 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-xl bg-gradient-to-br text-primary-foreground shadow-lg",
                      selected.gradient
                    )}
                  >
                    <selected.icon className="h-5 w-5 sm:h-6 sm:w-6" />
                  </div>
                  <h2 className="text-xl sm:text-2xl font-bold text-foreground">{selected.title}</h2>
                  <p className="mt-1 text-sm font-medium text-primary">{selected.tagline}</p>
                  <p className="mt-2 sm:mt-3 text-sm leading-relaxed text-muted-foreground">
                    {selected.description}
                  </p>
                  <div className="mt-4 sm:mt-6">
                    <Button asChild className="btn-shine btn-press w-full sm:w-auto rounded-full shadow-lg shadow-primary/20">
                      <Link to={`/tools/${selected.slug}/use`} onClick={() => analytics.toolUseClick(selected.slug)}>
                        Try Now <Sparkles className="ml-1 h-4 w-4" />
                      </Link>
                    </Button>
                  </div>
                </div>

                {/* Right — highlights */}
                <div className="border-t border-border bg-muted/30 p-5 sm:p-8 md:rounded-r-2xl md:border-l md:border-t-0 md:p-10">
                  <h3 className="mb-3 sm:mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Key features
                  </h3>
                  <ul className="space-y-2.5 sm:space-y-3">
                    {selected.highlights.map((h, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span className="text-sm text-foreground">{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Dynamic How it works — timeline layout on mobile */}
        <section className="px-3 sm:px-4 pb-16 sm:pb-24">
          <div ref={stepsReveal.ref} className={`container mx-auto max-w-4xl ${stepsReveal.className}`}>
            <h3 className="mb-6 sm:mb-8 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              How {selected.title} works
            </h3>

            {/* Desktop: horizontal 3-column */}
            <div className="hidden sm:grid animate-fade-in gap-6 sm:grid-cols-3" key={`steps-desktop-${selected.slug}`}>
              {selected.steps.map((step, i) => {
                const StepIcon = step.icon;
                return (
                  <div key={i} className="relative flex flex-col items-center text-center">
                    {/* Connector line */}
                    {i < 2 && (
                      <div className="pointer-events-none absolute left-[calc(50%+2rem)] top-6 hidden h-px w-[calc(100%-4rem)] bg-gradient-to-r from-border to-border/30 sm:block" />
                    )}
                    <div className="relative z-10 mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-card shadow-sm">
                      <StepIcon className="h-5 w-5 text-primary" />
                    </div>
                    <span className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Step {i + 1}
                    </span>
                    <p className="text-sm font-semibold text-foreground">{step.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{step.description}</p>
                  </div>
                );
              })}
            </div>

            {/* Mobile: vertical timeline */}
            <div className="flex sm:hidden animate-fade-in flex-col" key={`steps-mobile-${selected.slug}`}>
              {selected.steps.map((step, i) => {
                const StepIcon = step.icon;
                return (
                  <div key={i} className="relative flex gap-4 pb-8 last:pb-0">
                    {/* Vertical line */}
                    {i < selected.steps.length - 1 && (
                      <div className="pointer-events-none absolute left-5 top-12 h-[calc(100%-2rem)] w-px bg-gradient-to-b from-primary/30 to-border" />
                    )}
                    {/* Icon */}
                    <div className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-card shadow-sm">
                      <StepIcon className="h-4 w-4 text-primary" />
                    </div>
                    {/* Content */}
                    <div className="pt-1">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Step {i + 1}</span>
                      <p className="text-sm font-semibold text-foreground">{step.title}</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground line-clamp-2">{step.description}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Chrome extension mention */}
        <section className="border-t border-border bg-muted/30 px-4 py-10 sm:py-12">
          <div className="container mx-auto max-w-2xl text-center">
            <p className="text-sm text-muted-foreground">
              All tools are available now in our{" "}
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
