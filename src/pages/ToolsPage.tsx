import { Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import {
  Search,
  FileText,
  MessageCircle,
  ShieldAlert,
  ArrowRight,
  Sparkles,
  Check,
  Chrome,
} from "lucide-react";
import { cn } from "@/lib/utils";

const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj";

const tools = [
  {
    slug: "video-analyzer",
    title: "Video Analyzer",
    tagline: "Decode winning patterns from any TikTok video",
    icon: Search,
    gradient: "from-primary to-primary-glow",
    iconBg: "bg-primary/10",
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
    icon: FileText,
    gradient: "from-accent to-primary",
    iconBg: "bg-accent/10",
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
    icon: MessageCircle,
    gradient: "from-primary-glow to-accent",
    iconBg: "bg-primary-glow/10",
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
    icon: ShieldAlert,
    gradient: "from-destructive/80 to-primary",
    iconBg: "bg-destructive/10",
    highlights: [
      "Real-time script scanning",
      "Up-to-date banned word database",
      "Safe alternative suggestions",
      "Multi-language support",
    ],
  },
];

const ToolsPage = () => {
  return (
    <>
      <SEOHead
        title="AI Tools for TikTok Creators — Creatop.ai"
        description="Powerful AI tools to analyze viral TikTok videos, generate scripts, check banned words, and get expert content strategy advice."
      />
      <Navbar />
      <main className="min-h-screen pt-20">
        {/* Hero */}
        <section className="relative overflow-hidden px-4 py-16 lg:py-24">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
          <div className="container mx-auto max-w-4xl text-center">
            <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              Your AI Toolkit
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
              Tools for TikTok{" "}
              <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                Creators
              </span>
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
              Analyze, create, strategize, and stay safe — everything to grow your TikTok presence.
            </p>
          </div>
        </section>

        {/* Tool cards grid */}
        <section className="px-4 pb-24">
          <div className="container mx-auto max-w-5xl">
            <div className="grid gap-6 sm:grid-cols-2">
              {tools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <div
                    key={tool.slug}
                    className="group relative overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-300 hover:shadow-lg hover:border-primary/30"
                  >
                    <div className="p-6 sm:p-8">
                      {/* Icon */}
                      <div
                        className={cn(
                          "mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-primary-foreground shadow-lg",
                          tool.gradient
                        )}
                      >
                        <Icon className="h-6 w-6" />
                      </div>

                      {/* Title & tagline */}
                      <h2 className="text-xl font-bold text-foreground">{tool.title}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">{tool.tagline}</p>

                      {/* Feature list */}
                      <ul className="mt-5 space-y-2.5">
                        {tool.highlights.map((h, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <span className="text-sm text-foreground/80">{h}</span>
                          </li>
                        ))}
                      </ul>

                      {/* CTA */}
                      <div className="mt-6">
                        <Button
                          asChild
                          variant="outline"
                          className="group/btn rounded-full border-primary/20 text-primary hover:bg-primary hover:text-primary-foreground"
                        >
                          <Link to={`/tools/${tool.slug}`}>
                            Learn more
                            <ArrowRight className="ml-1 h-4 w-4 transition-transform group-hover/btn:translate-x-0.5" />
                          </Link>
                        </Button>
                      </div>
                    </div>

                    {/* Coming soon badge */}
                    <div className="border-t border-border bg-muted/30 px-6 py-3 text-center text-xs font-medium text-muted-foreground">
                      Coming soon to web · Available in Chrome extension
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Chrome extension mention */}
        <section className="border-t border-border bg-muted/30 px-4 py-12">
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
