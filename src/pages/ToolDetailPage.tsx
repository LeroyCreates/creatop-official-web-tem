import { useParams } from "react-router-dom";
import { LocalizedLink } from "@/components/LocalizedLink";
import { useEffect } from "react";
import { analytics } from "@/services/analyticsService";
import { useLanguage } from "@/contexts/LanguageContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Search, FileText, MessageCircle, ShieldAlert, ArrowLeft, Chrome, Sparkles } from "lucide-react";
import { useScrollReveal } from "@/hooks/useScrollReveal";

const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj";

const toolData: Record<
  string,
  {
    title: string;
    tagline: string;
    description: string;
    features: string[];
    icon: typeof Search;
    gradient: string;
  }
> = {
  "video-analyzer": {
    title: "Video Analyzer",
    tagline: "Decode what makes TikTok videos go viral",
    description:
      "Paste any TikTok URL and let AI break down the hook, pacing, visual style, audio choice, and engagement triggers. Understand the exact patterns behind top-performing content so you can replicate success.",
    features: [
      "Hook analysis — identify what captures attention in the first 3 seconds",
      "Pacing breakdown — understand rhythm and scene transitions",
      "Engagement triggers — discover CTAs, comments bait, and share hooks",
      "Competitor benchmarking — compare your style against viral creators",
    ],
    icon: Search,
    gradient: "from-primary to-primary-glow",
  },
  "script-generator": {
    title: "Script Generator",
    tagline: "Turn insights into shoot-ready scripts",
    description:
      "Generate complete TikTok scripts with proven hooks, compelling body copy, and effective CTAs — all tailored to your niche and style. Stop staring at a blank page.",
    features: [
      "Niche-specific hooks — optimized for your content category",
      "Multiple script formats — talking head, voiceover, skit, tutorial",
      "Trend integration — weave trending sounds and topics naturally",
      "A/B variations — get multiple options to test what resonates",
    ],
    icon: FileText,
    gradient: "from-accent to-primary",
  },
  "deep-chat": {
    title: "Deep Chat",
    tagline: "Your AI content strategist",
    description:
      "Have in-depth conversations about your TikTok strategy with an AI that understands the platform inside out. Get personalized advice on content calendars, trend timing, audience growth, and monetization.",
    features: [
      "Strategy sessions — plan your content calendar with AI guidance",
      "Trend analysis — understand what's about to blow up",
      "Audience insights — learn what your target viewers want",
      "Growth playbooks — get step-by-step plans for your goals",
    ],
    icon: MessageCircle,
    gradient: "from-primary-glow to-accent",
  },
  "banned-words": {
    title: "Banned Words Checker",
    tagline: "Keep your content safe from shadow bans",
    description:
      "Scan your scripts and captions for words and phrases that could trigger TikTok's content filters or reduce your reach. Stay compliant and maximize your visibility.",
    features: [
      "Real-time script scanning — paste your text and get instant feedback",
      "Up-to-date banned word database — continuously updated with latest TikTok policies",
      "Safe alternative suggestions — get recommended replacements for flagged words",
      "Multi-language support — check content in multiple languages",
    ],
    icon: ShieldAlert,
    gradient: "from-destructive/80 to-primary",
  },
};

const ToolDetailPage = () => {
  const { t } = useLanguage();
  const { slug } = useParams<{ slug: string }>();
  const tool = slug ? toolData[slug] : null;

  useEffect(() => {
    if (slug) analytics.toolDetailView(slug);
  }, [slug]);

  const heroReveal = useScrollReveal({ threshold: 0.1 });
  const featuresReveal = useScrollReveal({ threshold: 0.15 });
  const ctaReveal = useScrollReveal({ threshold: 0.2 });

  if (!tool) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen items-center justify-center pt-20">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground">{t.toolDetailPage.toolNotFound}</h1>
            <Button asChild variant="outline" className="mt-4 rounded-full">
              <LocalizedLink to="/tools">{t.toolDetailPage.backToTools}</LocalizedLink>
            </Button>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  const Icon = tool.icon;

  return (
    <>
      <SEOHead
        title={`${tool.title} — Creatop.ai`}
        description={tool.tagline + ". " + tool.description.slice(0, 120)}
      />
      <Navbar />
      <main className="grain-overlay min-h-screen pt-20">
        {/* Breadcrumb */}
        <div className="container mx-auto px-4 pt-4 sm:pt-6">
          <LocalizedLink to="/tools" className="inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground">
            <ArrowLeft className="h-3.5 w-3.5" />
            {t.toolDetailPage.allTools}
          </LocalizedLink>
        </div>

        {/* Hero */}
        <section className="relative overflow-hidden px-4 py-10 sm:py-16 lg:py-24">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
          <div className="pointer-events-none absolute -top-20 right-0 h-[350px] w-[350px] rounded-full bg-primary/8 blur-[100px]" />

          <div ref={heroReveal.ref} className={`container mx-auto max-w-3xl ${heroReveal.className}`}>
            <div className="flex flex-col items-center text-center">
              <div
                className={`mb-4 sm:mb-6 flex h-14 w-14 sm:h-16 sm:w-16 items-center justify-center rounded-2xl bg-gradient-to-br ${tool.gradient} text-primary-foreground shadow-xl`}
              >
                <Icon className="h-7 w-7 sm:h-8 sm:w-8" />
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-5xl">{tool.title}</h1>
              <p className="mt-2 sm:mt-3 text-base sm:text-lg font-medium text-primary">{tool.tagline}</p>
              <p className="mt-3 sm:mt-4 max-w-xl text-sm sm:text-base text-muted-foreground">{tool.description}</p>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="px-3 sm:px-4 pb-12 sm:pb-16">
          <div ref={featuresReveal.ref} className={`container mx-auto max-w-2xl ${featuresReveal.className}`}>
            <h2 className="mb-5 sm:mb-6 text-center text-lg sm:text-xl font-semibold text-foreground">{t.toolDetailPage.whatYouGet}</h2>
            <div className="grid gap-4 sm:gap-5">
              {tool.features.map((feature, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 sm:p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-sm"
                >
                  <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                    {i + 1}
                  </div>
                  <p className="text-sm text-muted-foreground">{feature}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="relative overflow-hidden border-t border-border px-4 py-14 sm:py-20">
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-muted/30 to-primary/[0.03]" />
          <div ref={ctaReveal.ref} className={`relative container mx-auto max-w-lg text-center ${ctaReveal.className}`}>
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">{t.toolDetailPage.tryNow.replace('{tool}', tool.title)}</h2>
            <p className="mt-2 sm:mt-3 text-sm sm:text-base text-muted-foreground">
              {t.toolDetailPage.tryNowDesc.replace('{tool}', tool.title)}
            </p>
            <div className="mt-6 sm:mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Button asChild size="lg" className="btn-shine btn-press w-full sm:w-auto rounded-full shadow-lg shadow-primary/20">
                <LocalizedLink to={`/tools/${slug}/use`} onClick={() => slug && analytics.toolUseClick(slug)}>
                  {t.toolDetailPage.getStarted} <Sparkles className="ml-2 h-4 w-4" />
                </LocalizedLink>
              </Button>
              <Button asChild variant="outline" size="lg" className="btn-press w-full sm:w-auto rounded-full">
                <LocalizedLink to="/tools">{t.toolDetailPage.viewAllTools}</LocalizedLink>
              </Button>
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              <a
                href={CHROME_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 transition hover:text-foreground"
              >
                <Chrome className="mr-1 inline h-3.5 w-3.5" />
                {t.toolDetailPage.chromeExtLink}
              </a>
            </p>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
};

export default ToolDetailPage;
