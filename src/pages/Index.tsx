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
import { ShoppingBag, Users, Video, Zap, TrendingUp, Target, Star, FileText, Compass, GitCompareArrows, BookOpen } from "lucide-react";

const CHROME_STORE_URL = "https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj";

const socialProofStats = [
  { value: "5,000+", label: "Scripts generated" },
  { value: "10x", label: "Faster production" },
  { value: "50+", label: "Teams using Creatop" },
  { value: "4.9★", label: "Chrome Web Store" },
];

const useCases = [
  {
    icon: ShoppingBag,
    title: "TikTok Shop sellers",
    description: "Launch faster with better scripts and clearer creator direction. Stop guessing what works.",
    color: "bg-primary/10 text-primary",
  },
  {
    icon: Video,
    title: "Creators & affiliates",
    description: "Use stronger hooks and proof moments without sounding forced. Earn more per video.",
    color: "bg-accent/10 text-accent",
  },
  {
    icon: Users,
    title: "UGC & growth teams",
    description: "Standardize output quality across products, creators, and campaigns at scale.",
    color: "bg-blue-100 text-blue-600",
  },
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

export default function Index() {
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

      <div className="min-h-screen bg-background text-foreground">
        <Navbar />

        <main>
          {/* ── Hero ── */}
          <section className="container mx-auto grid gap-14 px-6 pb-14 pt-28 lg:grid-cols-[minmax(0,1.05fr)_minmax(420px,0.95fr)] lg:px-20 lg:pb-20 lg:pt-36">
            <div className="max-w-3xl">
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl lg:leading-[1.05]">
                Turn Content Into Revenue.
              </h1>

              <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
                Creatop turns winning video patterns into shippable scripts, cleaner briefs, and repeatable execution for high-output growth teams.
              </p>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center">
                <Button asChild size="lg" className="h-12 rounded-full px-7 text-base shadow-lg shadow-primary/20">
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
              </p>
            </div>

            <div className="relative flex items-center justify-center">
              <img src={heroIllustration} alt="Creatop AI content workflow illustration" className="w-full max-w-lg drop-shadow-2xl" />
            </div>
          </section>

          {/* ── Quick Resource Nav ── */}
          <section className="container mx-auto px-6 pb-10 lg:px-20 lg:pb-14">
            <div className="flex flex-col items-center gap-4 rounded-2xl border border-border/70 bg-muted/30 px-6 py-6 sm:flex-row sm:justify-between">
              <div className="flex items-center gap-2 text-base font-medium text-foreground">
                <BookOpen className="h-5 w-5 text-primary" />
                Start with what you need
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {[
                  { label: "Templates", href: "/templates", icon: FileText },
                  { label: "Guides", href: "/guides", icon: Compass },
                  { label: "Compare", href: "/compare", icon: GitCompareArrows },
                  { label: "Examples", href: "/examples", icon: BookOpen },
                ].map((item) => (
                  <Link
                    key={item.href}
                    to={item.href}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background px-4 py-2 text-sm font-medium text-muted-foreground transition hover:border-primary/40 hover:bg-primary/5 hover:text-primary"
                  >
                    <item.icon className="h-3.5 w-3.5" />
                    {item.label}
                  </Link>
                ))}
                <Link
                  to="/resources"
                  className="inline-flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium text-primary transition hover:bg-primary/5"
                >
                  Browse all →
                </Link>
              </div>
            </div>
          </section>
                <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">A clearer way to move from search intent to the right next step.</h2>
                <p className="mt-3 text-base leading-7 text-muted-foreground">Keep the product story intact, but give visitors faster paths into templates, guides, comparisons, and real examples.</p>
              </div>
              <div className="mt-8 grid gap-5 lg:grid-cols-4">
                {resourceEntrypoints.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a key={item.href} href={item.href} className="group rounded-3xl border border-border/70 bg-muted/30 p-5 transition hover:-translate-y-1 hover:border-primary/40 hover:bg-primary/5">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10">
                        <Icon className="h-5 w-5 text-primary" />
                      </div>
                      <h3 className="mt-4 text-lg font-semibold group-hover:text-primary">{item.title}</h3>
                      <p className="mt-2 text-sm leading-7 text-muted-foreground">{item.description}</p>
                    </a>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ── Popular resources ── */}
          <section className="container mx-auto px-6 pb-12 lg:px-20 lg:pb-16">
            <div className="rounded-[2rem] border border-border/70 bg-gradient-to-br from-white to-primary/5 p-8 shadow-sm">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div className="max-w-3xl">
                  <div className="text-sm font-medium uppercase tracking-[0.2em] text-primary">Popular resources</div>
                  <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Start with the pages most likely to help you ship faster.</h2>
                  <p className="mt-3 text-base leading-7 text-muted-foreground">These are the clearest entry points for operators who want better TikTok scripts, stronger hooks, and a more repeatable creative workflow.</p>
                </div>
                <a href="/resources" className="text-sm font-medium text-primary hover:underline">Open all resources</a>
              </div>
              <div className="mt-8 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                <a href="/templates/tiktok-shop-script-template-for-product-videos-that-convert" className="rounded-3xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                  <div className="text-xs font-medium uppercase tracking-wide text-primary">Templates</div>
                  <div className="mt-2 text-lg font-semibold">TikTok Shop Script Template</div>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">A reusable structure for product videos that need hooks, proof, context, and conversion.</p>
                </a>
                <a href="/templates/ugc-hook-template-30-hook-lines-for-product-ads" className="rounded-3xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                  <div className="text-xs font-medium uppercase tracking-wide text-primary">Templates</div>
                  <div className="mt-2 text-lg font-semibold">UGC Hook Template</div>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">Use category-aware hook lines that create self-recognition instead of random curiosity.</p>
                </a>
                <a href="/guides/how-to-write-a-tiktok-shop-script-that-converts" className="rounded-3xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                  <div className="text-xs font-medium uppercase tracking-wide text-primary">Guides</div>
                  <div className="mt-2 text-lg font-semibold">How to Write a TikTok Shop Script</div>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">A practical workflow for building hooks, proof blocks, and CTA timing that feel native but still sell.</p>
                </a>
                <a href="/compare/creatop-vs-chatgpt-for-tiktok-scripts" className="rounded-3xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                  <div className="text-xs font-medium uppercase tracking-wide text-primary">Compare</div>
                  <div className="mt-2 text-lg font-semibold">Creatop vs ChatGPT</div>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">See the difference between general AI writing and a tighter TikTok Shop creative workflow.</p>
                </a>
                <a href="/guides/creatop-chrome-extension-research-tiktok-videos-faster" className="rounded-3xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                  <div className="text-xs font-medium uppercase tracking-wide text-primary">Guides</div>
                  <div className="mt-2 text-lg font-semibold">Creatop Chrome Extension</div>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">Research videos faster and reduce friction between inspiration, analysis, and script drafting.</p>
                </a>
                <a href="/examples/10-tiktok-shop-script-examples-that-convert" className="rounded-3xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                  <div className="text-xs font-medium uppercase tracking-wide text-primary">Examples</div>
                  <div className="mt-2 text-lg font-semibold">10 TikTok Shop Script Examples</div>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">Study script examples that show how hooks, proof, and CTA blocks actually work together.</p>
                </a>
              </div>
            </div>
          </section>

          {/* ── Social Proof Bar ── */}
          <section className="border-y border-border/50 bg-muted/40">
            <div className="container mx-auto px-6 py-8 lg:px-20">
              <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
                {socialProofStats.map((stat) => (
                  <div key={stat.label} className="text-center">
                    <div className="text-3xl font-bold text-primary lg:text-4xl">{stat.value}</div>
                    <div className="mt-1 text-sm text-muted-foreground">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* ── Features (alternating layout with demos) ── */}
          <Features />

          {/* ── Use Cases ── */}
          <section id="use-cases" className="bg-gradient-to-b from-muted/30 to-background py-20 lg:py-28">
            <div className="container mx-auto px-6 lg:px-20">
              <div className="mx-auto mb-14 max-w-3xl text-center">
                <div className="text-sm font-medium uppercase tracking-[0.2em] text-primary">Who it's for</div>
                <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                  Built for teams shipping weekly content.
                </h2>
              </div>

              <div className="grid gap-8 md:grid-cols-3">
                {useCases.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Card
                      key={item.title}
                      className="group rounded-[2rem] border border-border/70 bg-card p-8 shadow-sm transition-all hover:-translate-y-1 hover:border-primary/40 hover:shadow-xl"
                    >
                      <div className={`flex h-14 w-14 items-center justify-center rounded-2xl ${item.color}`}>
                        <Icon className="h-7 w-7" />
                      </div>
                      <h3 className="mt-6 text-2xl font-semibold">{item.title}</h3>
                      <p className="mt-3 text-base leading-7 text-muted-foreground">{item.description}</p>
                    </Card>
                  );
                })}
              </div>
            </div>
          </section>

          {/* ── Execution Loop ── */}
          <section className="py-20 lg:py-28">
            <div className="container mx-auto px-6 lg:px-20">
              <div className="mx-auto mb-14 max-w-3xl text-center">
                <div className="text-sm font-medium uppercase tracking-[0.2em] text-primary">How it works</div>
                <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                  From insight to script in 3 steps.
                </h2>
              </div>

              <div className="grid gap-8 md:grid-cols-3">
                {workflow.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className="relative rounded-[2rem] border border-border/60 bg-card p-8 shadow-sm"
                    >
                      <div className="mb-4 flex items-center gap-3">
                        <span className="text-4xl font-bold text-primary/20">{item.step}</span>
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
              <div className="mx-auto mb-14 max-w-3xl text-center">
                <div className="text-sm font-medium uppercase tracking-[0.2em] text-primary">Testimonials</div>
                <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">
                  Loved by Creators. Trusted by Sellers.
                </h2>
                <p className="mt-4 text-lg text-muted-foreground">Brands and creators find growth solutions here</p>
              </div>
              <div className="grid lg:grid-cols-2 gap-6 max-w-6xl mx-auto">
                <Card className="p-8 bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <img src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=faces" alt="Alex" className="w-16 h-16 rounded-full object-cover" />
                      <div>
                        <h3 className="text-xl font-semibold">Alex</h3>
                        <p className="text-muted-foreground text-sm">Cross-Border Tech Seller</p>
                      </div>
                    </div>
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />)}
                    </div>
                  </div>
                  <p className="text-base leading-relaxed mb-6 text-foreground/90">Manual analysis took 2+ hours per video. With Creatop, I decode viral logic in minutes. Script output increased 10x.</p>
                  <div className="flex flex-wrap gap-3">
                    <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20">10x Faster Scripts</span>
                    <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20">80% Cost Reduction</span>
                  </div>
                </Card>
                <Card className="p-8 bg-card/50 backdrop-blur-sm border-border/50 hover:border-primary/50 transition-all">
                  <div className="flex items-start justify-between mb-6">
                    <div className="flex items-center gap-4">
                      <img src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=faces" alt="Sarah" className="w-16 h-16 rounded-full object-cover" />
                      <div>
                        <h3 className="text-xl font-semibold">Sarah</h3>
                        <p className="text-muted-foreground text-sm">US Beauty Influencer</p>
                      </div>
                    </div>
                    <div className="flex gap-0.5">
                      {[...Array(5)].map((_, i) => <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />)}
                    </div>
                  </div>
                  <p className="text-base leading-relaxed mb-6 text-foreground/90">Used to rely on gut feeling. Creatop revealed the golden 3 seconds. One video earned $3000+ in commissions!</p>
                  <div className="flex flex-wrap gap-3">
                    <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20">$3000+ Per Video</span>
                    <span className="px-4 py-2 rounded-full bg-primary/10 text-primary text-sm font-medium border border-primary/20">Traffic Breakthrough</span>
                  </div>
                </Card>
              </div>
            </div>
          </section>

          {/* ── Pricing ── */}
          <div id="pricing" className="bg-muted/30">
            <Pricing />
          </div>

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
