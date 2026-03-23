import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Search, FileText, MessageCircle, ArrowRight, Sparkles } from "lucide-react";

const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj";

const tools = [
  {
    slug: "video-analyzer",
    title: "Video Analyzer",
    tagline: "Decode what makes TikTok videos go viral",
    description:
      "Paste any TikTok URL and get an AI-powered breakdown of hooks, pacing, visual style, and engagement triggers. Understand the patterns behind top-performing content.",
    icon: Search,
    status: "coming-soon" as const,
    gradient: "from-primary to-primary-glow",
  },
  {
    slug: "script-generator",
    title: "Script Generator",
    tagline: "Turn insights into shoot-ready scripts",
    description:
      "Generate complete TikTok scripts with hooks, body, and CTAs tailored to your niche. Powered by advanced AI that understands what works on short-form video.",
    icon: FileText,
    status: "coming-soon" as const,
    gradient: "from-accent to-primary",
  },
  {
    slug: "deep-chat",
    title: "Deep Chat",
    tagline: "Your AI content strategist",
    description:
      "Ask anything about TikTok strategy, trends, or content creation. Get expert-level answers backed by real platform data and creator insights.",
    icon: MessageCircle,
    status: "coming-soon" as const,
    gradient: "from-primary-glow to-accent",
  },
];

const ToolsPage = () => (
  <>
    <SEOHead
      title="AI Tools for TikTok Creators — Creatop.ai"
      description="Powerful AI tools to analyze viral TikTok videos, generate scripts, and get expert content strategy advice."
    />
    <Navbar />
    <main className="min-h-screen pt-20">
      {/* Hero */}
      <section className="relative overflow-hidden px-4 py-20 lg:py-28">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="container mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/5 px-4 py-1.5 text-xs font-medium text-primary">
            <Sparkles className="h-3.5 w-3.5" />
            AI-Powered Creator Tools
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Tools that make TikTok{" "}
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              effortless
            </span>
          </h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Analyze competitors, generate scripts, and strategize with AI — all in one place.
          </p>
        </div>
      </section>

      {/* Tool cards */}
      <section className="px-4 pb-24">
        <div className="container mx-auto grid max-w-5xl gap-6 md:grid-cols-3">
          {tools.map((tool) => (
            <Link
              key={tool.slug}
              to={`/tools/${tool.slug}`}
              className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/5"
            >
              <div
                className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${tool.gradient} text-primary-foreground shadow-lg`}
              >
                <tool.icon className="h-6 w-6" />
              </div>
              <div className="mb-1 inline-flex w-fit items-center rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Coming soon
              </div>
              <h2 className="mt-2 text-xl font-semibold text-foreground">{tool.title}</h2>
              <p className="mt-1 text-sm font-medium text-primary">{tool.tagline}</p>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">{tool.description}</p>
              <div className="mt-5 flex items-center gap-1 text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                Learn more <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-border bg-muted/30 px-4 py-16">
        <div className="container mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-foreground">Web versions launching soon</h2>
          <p className="mt-3 text-muted-foreground">
            We're bringing all tools to the web. Stay tuned for updates.
          </p>
          <Button size="lg" className="mt-6 rounded-full shadow-lg shadow-primary/20" disabled>
            Notify me when available
          </Button>
          <p className="mt-4 text-sm text-muted-foreground">
            Already available in our{" "}
            <a
              href={CHROME_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-2 transition hover:text-foreground"
            >
              free Chrome extension →
            </a>
          </p>
        </div>
      </section>
    </main>
    <Footer />
  </>
);

export default ToolsPage;
