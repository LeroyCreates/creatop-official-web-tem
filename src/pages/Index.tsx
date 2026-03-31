import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Link } from "react-router-dom";
import { SEOHead } from "@/components/SEOHead";
import { Features } from "@/components/Features";
import { FAQ } from "@/components/FAQ";
import { FinalCTA } from "@/components/FinalCTA";
import { Pricing } from "@/components/Pricing";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import heroIllustration from "@/assets/hero-illustration.png";
import { Zap, TrendingUp, Target, Star, FileText, Compass, GitCompareArrows, BookOpen, Users, Clock, Award, Wand2, Hash, Image, ArrowRight } from "lucide-react";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { useEffect, useRef, useState } from "react";

const CHROME_STORE_URL = "https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj";

const socialProofStats = [
  { value: 5000, suffix: "+", label: "Scripts generated", icon: FileText },
  { value: 10, suffix: "x", label: "Faster production", icon: Clock },
  { value: 50, suffix: "+", label: "Teams using Creatop", icon: Users },
  { value: 4.9, suffix: "★", label: "Chrome Web Store", icon: Award },
];

const workflow = [
  {
    step: "01",
    title: "Find a winning angle",
    description: "Analyze top-performing videos to extract hooks, proof structures, and offer logic from live market signals.",
    icon: Target,
  },
  {
    step: "02",
    title: "Generate scripts & briefs",
    description: "Convert winning patterns into shoot-ready scripts and creator briefs in under 2 minutes.",
    icon: Zap,
  },
  {
    step: "03",
    title: "Test, learn, repeat",
    description: "Build a library of proven playbooks. Reuse winners and iterate faster every cycle.",
    icon: TrendingUp,
  },
];

/* ── Animated counter hook ── */
function useCountUp(target: number, isVisible: boolean, duration = 1800) {
  const [value, setValue] = useState(0);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    if (!isVisible) return;
    const start = performance.now();
    const animate = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Number((target * eased).toFixed(target % 1 !== 0 ? 1 : 0)));
      if (progress < 1) rafRef.current = requestAnimationFrame(animate);
    };
    rafRef.current = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isVisible, target, duration]);

  return value;
}

function CountUpStat({ stat, isVisible, index }: { stat: typeof socialProofStats[0]; isVisible: boolean; index: number }) {
  const count = useCountUp(stat.value, isVisible);
  const Icon = stat.icon;
  return (
    <div className="relative flex flex-col items-center text-center">
      {/* Vertical divider (not on first item) */}
      {index > 0 && (
        <div className="absolute -left-3 top-1/2 hidden h-8 w-px -translate-y-1/2 bg-border md:block" />
      )}
      <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <div className="text-2xl font-bold text-primary lg:text-3xl">
        {stat.value % 1 !== 0 ? count.toFixed(1) : count}
        {stat.suffix}
      </div>
      <div className="mt-1 text-sm text-muted-foreground">{stat.label}</div>
    </div>
  );
}

export default function Index() {
  const heroReveal = useScrollReveal({ threshold: 0.1 });
  const socialRef = useScrollReveal({ threshold: 0.3 });
  const workflowHeaderReveal = useScrollReveal({ threshold: 0.2 });
  const testimonialsHeaderReveal = useScrollReveal({ threshold: 0.2 });
  const resourcesReveal = useScrollReveal({ threshold: 0.2 });

  // Stagger for workflow cards
  const wf0 = useScrollReveal({ threshold: 0.15, delay: 0 });
  const wf1 = useScrollReveal({ threshold: 0.15, delay: 100 });
  const wf2 = useScrollReveal({ threshold: 0.15, delay: 200 });
  const wfReveals = [wf0, wf1, wf2];

  // Testimonial cards
  const test0 = useScrollReveal({ threshold: 0.15, delay: 0 });
  const test1 = useScrollReveal({ threshold: 0.15, delay: 150 });
  const testReveals = [test0, test1];

  return (
    <>
      <SEOHead
        title="Creatop.ai | AI TikTok Script Generator for TikTok Shop Teams"
        description="Creatop helps TikTok Shop sellers, creators, affiliates, and UGC teams turn winning video patterns into script systems that convert."
        canonical="https://www.creatop.ai/"
        keywords={[
          "AI TikTok script generator",
          "TikTok Shop script tool",
          "creator brief generator",
          "UGC script templates",
          "TikTok Shop growth workflow",
        ]}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "SoftwareApplication",
          name: "Creatop.ai",
          applicationCategory: "BusinessApplication",
          operatingSystem: "Chrome Extension",
          description:
            "AI TikTok script generator and winning-video analyzer for TikTok Shop sellers, creators, affiliates, and UGC teams.",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        }}
      />

      <div className="grain-overlay min-h-screen bg-background text-foreground">
        <Navbar />

        <main>
          {/* ── Hero ── */}
          <section className="relative overflow-hidden">
            {/* Background blobs */}
            <div className="pointer-events-none absolute -top-20 right-0 h-[500px] w-[500px] rounded-full bg-primary/10 blur-[120px] sm:h-[600px] sm:w-[600px]" />
            <div className="pointer-events-none absolute -bottom-20 -left-20 h-[350px] w-[350px] rounded-full bg-accent/8 blur-[100px] sm:h-[450px] sm:w-[450px]" />

            <div
              ref={heroReveal.ref}
              className={`container mx-auto grid gap-10 px-6 pb-14 pt-28 sm:gap-14 lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)] lg:px-20 lg:pb-20 lg:pt-36 ${heroReveal.className}`}
              style={{ transitionDelay: "0.1s" }}
            >
              <div className="max-w-3xl">
                {/* Decorative accent line */}
                <div className="mb-6 h-1 w-12 rounded-full bg-gradient-to-r from-primary to-accent" />

                <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl lg:leading-[1.05]">
                  Turn Content Into Revenue.
                </h1>

                <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
                  Creatop turns winning video patterns into shippable scripts, cleaner briefs, and repeatable execution for high-output growth teams.
                </p>

                <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
                  <Button asChild size="lg" className="btn-shine btn-press animate-pulse-glow h-12 rounded-full px-7 text-base shadow-lg shadow-primary/20">
                    <Link to="/tools">
                      Get started free
                    </Link>
                  </Button>
                </div>
                <p className="mt-3 text-sm text-muted-foreground">
                  Also available as a{" "}
                  <a
                    href={CHROME_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2 transition hover:text-foreground"
                  >
                    Chrome extension →
                  </a>
                  {" · "}
                  <Link
                    to="/free-tools"
                    className="underline underline-offset-2 transition hover:text-foreground"
                  >
                    14 free creator tools →
                  </Link>
                </p>
              </div>

              <div className="relative flex items-center justify-center">
                <img src={heroIllustration} alt="Creatop AI content workflow illustration" className="w-full max-w-lg drop-shadow-2xl" />
              </div>
            </div>
          </section>

          {/* ── Social Proof Bar ── */}
          <section className="border-y border-border/40 bg-muted/30">
            <div
              ref={socialRef.ref}
              className={`container mx-auto px-6 py-10 lg:px-20 ${socialRef.className}`}
            >
              <div className="grid grid-cols-2 gap-8 md:grid-cols-4 md:gap-6">
                {socialProofStats.map((stat, i) => (
                  <CountUpStat key={stat.label} stat={stat} isVisible={socialRef.isVisible} index={i} />
                ))}
              </div>
            </div>
          </section>

          {/* ── Features (alternating layout with demos) ── */}
          <Features />

          {/* ── Execution Loop ── */}
          <section className="py-20 lg:py-28">
            <div className="container mx-auto px-6 lg:px-20">
              <div ref={workflowHeaderReveal.ref} className={`mx-auto mb-14 max-w-3xl text-center ${workflowHeaderReveal.className}`}>
                <div className="text-sm font-medium uppercase tracking-[0.2em] text-primary">How it works</div>
                <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                  From insight to script in 3 steps.
                </h2>
              </div>

              <div className="grid gap-8 md:grid-cols-3">
                {workflow.map((item, index) => {
                  const Icon = item.icon;
                  const reveal = wfReveals[index];
                  return (
                    <div
                      key={item.step}
                      ref={reveal.ref}
                      className={`relative rounded-[2rem] border border-border/60 bg-card p-8 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-md ${reveal.className}`}
                    >
                      {/* Connector line (desktop only) */}
                      {index < 2 && (
                        <div className="pointer-events-none absolute -right-4 top-1/2 hidden h-px w-8 bg-gradient-to-r from-border to-transparent md:block" />
                      )}
                      <div className="mb-4 flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 text-lg font-bold text-primary">
                          {item.step}
                        </span>
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                          <Icon className="h-5 w-5 text-primary" />
                        </div>
                      </div>
                      <h3 className="text-xl font-semibold">{item.title}</h3>
                      <p className="mt-3 text-base leading-7 text-muted-foreground">{item.description}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ── Testimonials ── */}
          <section className="py-20 lg:py-28">
            <div className="container mx-auto px-6 lg:px-20">
              <div ref={testimonialsHeaderReveal.ref} className={`mx-auto mb-14 max-w-3xl text-center ${testimonialsHeaderReveal.className}`}>
                <div className="text-sm font-medium uppercase tracking-[0.2em] text-primary">Testimonials</div>
                <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                  Loved by Creators. Trusted by Sellers.
                </h2>
                <p className="mt-4 text-lg text-muted-foreground">Brands and creators find growth solutions here</p>
              </div>
              <div className="grid gap-6 lg:grid-cols-2 max-w-6xl mx-auto">
                {[
                  {
                    name: "Alex T.",
                    initial: "A",
                    color: "bg-primary",
                    role: "Cross-Border Tech Seller",
                    quote: "Manual analysis took 2+ hours per video. With Creatop, I decode viral logic in minutes. Script output increased 10x.",
                    badges: ["10x Faster Scripts", "80% Cost Reduction"],
                  },
                  {
                    name: "Sarah M.",
                    initial: "S",
                    color: "bg-accent",
                    role: "US Beauty Influencer",
                    quote: "Used to rely on gut feeling. Creatop revealed the golden 3 seconds. One video earned $3000+ in commissions!",
                    badges: ["$3000+ Per Video", "Traffic Breakthrough"],
                  },
                ].map((person, i) => {
                  const reveal = testReveals[i];
                  return (
                    <Card
                      key={person.name}
                      ref={reveal.ref}
                      className={`relative overflow-hidden p-8 bg-gradient-to-br from-card to-muted/30 backdrop-blur-sm border-border/50 hover:border-primary/40 transition-all ${reveal.className}`}
                    >
                      {/* Decorative quote mark */}
                      <div className="absolute -top-2 -left-1 text-7xl font-serif text-primary/8 select-none">"</div>

                      <div className="relative flex items-start justify-between mb-6">
                        <div className="flex items-center gap-4">
                          {/* Branded initial avatar instead of stock photo */}
                          <div className={`flex h-14 w-14 items-center justify-center rounded-full ${person.color} text-lg font-bold text-white shadow-md`}>
                            {person.initial}
                          </div>
                          <div>
                            <h3 className="text-xl font-semibold">{person.name}</h3>
                            <p className="text-muted-foreground text-sm">{person.role}</p>
                          </div>
                        </div>
                        <div className="flex gap-0.5">
                          {[...Array(5)].map((_, i) => <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />)}
                        </div>
                      </div>
                      <p className="relative text-base leading-relaxed mb-6 text-foreground/90">{person.quote}</p>
                      <div className="flex flex-wrap gap-3">
                        {person.badges.map((badge) => (
                          <span key={badge} className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20">
                            {badge}
                          </span>
                        ))}
                      </div>
                    </Card>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ── Pricing ── */}
          <div id="pricing" className="bg-muted/30">
            <Pricing />
          </div>

          {/* ── Free Tools (SEO landing / lead gen) ── */}
          <section className="py-10 lg:py-14 bg-muted/20">
            <div className="container mx-auto px-6 lg:px-20">
              <div className="text-center mb-8">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Free TikTok Creator Tools</h2>
                <p className="mt-2 text-muted-foreground max-w-2xl mx-auto">
                  14 free tools for TikTok creators and TikTok Shop sellers — no signup required. Remove backgrounds, generate hashtags, check banned words, calculate engagement rates, and optimize your posting schedule.
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {[
                  { label: "Background Remover", href: "/free-tools/background-remover", icon: Wand2, desc: "AI-powered one-click background removal for product photos" },
                  { label: "Hashtag Generator", href: "/free-tools/hashtag-generator", icon: Hash, desc: "Find trending TikTok hashtags by niche" },
                  { label: "Engagement Calculator", href: "/free-tools/engagement-calculator", icon: TrendingUp, desc: "Benchmark your TikTok engagement rate" },
                  { label: "Banned Words Checker", href: "/free-tools/banned-words-checker", icon: Zap, desc: "Avoid TikTok shadowbans and content suppression" },
                  { label: "Thumbnail Maker", href: "/free-tools/thumbnail-maker", icon: Image, desc: "Create eye-catching TikTok video covers" },
                  { label: "Best Time to Post", href: "/free-tools/best-time-to-post", icon: Clock, desc: "Optimal TikTok posting schedule by timezone" },
                  { label: "Image Compressor", href: "/free-tools/image-compressor", icon: Wand2, desc: "Compress images up to 90% smaller" },
                  { label: "Video to GIF", href: "/free-tools/video-to-gif", icon: Image, desc: "Convert videos to high-quality GIFs" },
                ].map((tool) => (
                  <Link
                    key={tool.href}
                    to={tool.href}
                    className="group flex flex-col gap-2 rounded-xl border border-border/50 bg-background p-4 transition-all hover:border-primary/30 hover:shadow-md"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <tool.icon className="h-4 w-4" />
                    </div>
                    <div className="text-sm font-semibold group-hover:text-primary transition-colors">{tool.label}</div>
                    <div className="text-xs text-muted-foreground">{tool.desc}</div>
                  </Link>
                ))}
              </div>
              <div className="mt-6 text-center">
                <Link
                  to="/free-tools"
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors"
                >
                  View all 14 free tools <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </section>

          {/* ── Content Resources (soft landing for non-converters) ── */}
          <section className="py-10 lg:py-14">
            <div className="container mx-auto px-6 lg:px-20">
              <div
                ref={resourcesReveal.ref}
                className={`flex flex-col gap-5 rounded-3xl border border-border/60 bg-gradient-to-r from-primary/5 via-background to-accent/5 px-6 py-6 shadow-sm sm:px-8 sm:py-8 md:flex-row md:items-center md:justify-between ${resourcesReveal.className}`}
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <BookOpen className="h-5 w-5 text-primary" />
                  </div>
                  <span className="text-base font-semibold tracking-tight text-foreground sm:text-lg">Content Resources</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                  {[
                    { label: "Templates", href: "/templates", icon: FileText },
                    { label: "Guides", href: "/guides", icon: Compass },
                    { label: "Compare", href: "/compare", icon: GitCompareArrows },
                    { label: "Examples", href: "/examples", icon: BookOpen },
                  ].map((item) => (
                    <Link
                      key={item.href}
                      to={item.href}
                      className="btn-press inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background px-5 py-2.5 text-sm font-medium text-muted-foreground shadow-sm transition hover:border-primary/40 hover:bg-primary/5 hover:text-primary hover:shadow-md"
                    >
                      <item.icon className="h-4 w-4" />
                      {item.label}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* ── FAQ ── */}
          <FAQ />

          {/* ── Final CTA ── */}
          <FinalCTA />
        </main>

        <Footer />
      </div>
    </>
  );
}
