import { Footer } from "@/components/Footer";
import { MarkdownContent } from "@/components/MarkdownContent";
import { SEOHead } from "@/components/SEOHead";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getContentBySlug, getRelatedContent } from "@/content";
import type { ContentCollection } from "@/content/types";
import { format } from "date-fns";
import { ArrowRight, CalendarDays, Clock3, ExternalLink, Link2 } from "lucide-react";
import { Navigate, useParams } from "react-router-dom";
import { LocalizedLink } from "@/components/LocalizedLink";
import { useEffect, useRef } from "react";
import { analytics } from "@/services/analyticsService";
import { useLanguage } from "@/contexts/LanguageContext";

interface ContentArticlePageProps {
  collection: ContentCollection;
}

const collectionPlaybooks: Record<
  ContentCollection,
  {
    label: string;
    summary: string;
    bullets: string[];
    ctaLabel: string;
    ctaHref: string;
  }
> = {
  blog: {
    label: "Editorial",
    summary: "Use blog content to understand market shifts, operator logic, and how TikTok Shop teams should think about scripts and systems.",
    bullets: [
      "Best for trend reading and strategic framing",
      "Use next with a guide or template",
      "Good entry point for external citations and thought leadership",
    ],
    ctaLabel: "Browse guides next",
    ctaHref: "/guides",
  },
  guides: {
    label: "Guide",
    summary: "Guide pages work best when you need a step-by-step workflow for scripting, briefing, testing, or creative operations.",
    bullets: [
      "Best for repeatable operator workflows",
      "Should lead into templates and examples",
      "Strongest format for informational search intent",
    ],
    ctaLabel: "Open templates",
    ctaHref: "/templates",
  },
  templates: {
    label: "Template",
    summary: "Template pages should help users move faster with reusable structures, variable-driven frameworks, and proven script building blocks.",
    bullets: [
      "Best for high-intent users who want something actionable now",
      "Should include examples and mistakes to avoid",
      "Strongest bridge from SEO traffic into product usage",
    ],
    ctaLabel: "See examples",
    ctaHref: "/examples",
  },
  compare: {
    label: "Compare",
    summary: "Comparison pages should reduce decision friction by showing which tool, workflow, or approach fits which team and why.",
    bullets: [
      "Best for commercial investigation intent",
      "Should end with a clear recommendation",
      "Good place to win third-party citations and backlinks",
    ],
    ctaLabel: "Compare more options",
    ctaHref: "/compare",
  },
  examples: {
    label: "Examples",
    summary: "Example pages should show concrete hooks, proof blocks, and script structures that readers can adapt by category and offer type.",
    bullets: [
      "Best for pattern recognition and adaptation",
      "Should link back to templates and guides",
      "Ideal format for turning inspiration into execution",
    ],
    ctaLabel: "Browse templates",
    ctaHref: "/templates",
  },
};

const authoritySources = [
  {
    label: "TikTok Shop seller center",
    href: "https://seller-us.tiktok.com/",
  },
  {
    label: "TikTok for Business",
    href: "https://ads.tiktok.com/business/en",
  },
  {
    label: "Think with Google",
    href: "https://www.thinkwithgoogle.com/",
  },
];

export default function ContentArticlePage({ collection }: ContentArticlePageProps) {
  const { t } = useLanguage();
  const { slug } = useParams();
  const item = slug ? getContentBySlug(collection, slug) : undefined;

  // Track article view on mount + scroll depth milestones
  const firedDepths = useRef(new Set<number>());
  useEffect(() => {
    if (!item) return;
    const readTime = parseInt(item.readTime || '0', 10) || 0;
    analytics.articleView(item.slug, item.collection, item.title, readTime);
    firedDepths.current = new Set();

    const handleScroll = () => {
      const scrolled = window.scrollY + window.innerHeight;
      const total = document.documentElement.scrollHeight;
      const pct = Math.round((scrolled / total) * 100);
      ([25, 50, 75, 100] as const).forEach(milestone => {
        if (pct >= milestone && !firedDepths.current.has(milestone)) {
          firedDepths.current.add(milestone);
          analytics.articleScrollDepth(item.slug, item.collection, milestone);
        }
      });
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [item?.slug]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!item) {
    return <Navigate to={`/${collection}`} replace />;
  }

  const related = getRelatedContent(item, 4);
  const playbook = collectionPlaybooks[item.collection];
  const breadcrumbs = [
    { name: t.articlePage.home, url: "/" },
    { name: item.collectionLabel, url: `/${item.collection}` },
    { name: item.title, url: item.recommendedUrl },
  ];

  return (
    <>
      <SEOHead
        title={`${item.metaTitle} | Creatop.ai`}
        description={item.metaDescription}
        canonical={`https://www.creatop.ai${item.recommendedUrl}`}
        breadcrumbs={breadcrumbs}
        keywords={[item.primaryKeyword, ...item.secondaryKeywords]}
        article={{
          title: item.title,
          description: item.metaDescription,
          publishedTime: item.publishedAt,
          modifiedTime: item.updatedAt,
          author: item.author,
          section: item.collectionLabel,
          tags: item.tags,
        }}
      />
      <div className="min-h-screen bg-white text-foreground">
        <main className="pb-20">
          <section className="container mx-auto px-6 lg:px-20">
            <div className="mx-auto max-w-4xl">
              <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <LocalizedLink to={`/${item.collection}`} className="rounded-full bg-primary/10 px-3 py-1 font-medium text-primary">
                  {item.collectionLabel}
                </LocalizedLink>
                <span className="inline-flex items-center gap-1">
                  <CalendarDays className="h-4 w-4" />
                  {format(new Date(item.publishedAt), "MMMM d, yyyy")}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-4 w-4" />
                  {item.readTime}
                </span>
              </div>

              <h1 className="mt-6 text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                {item.title}
              </h1>
              <p className="mt-6 text-lg leading-8 text-muted-foreground">{item.metaDescription}</p>

              <div className="mt-8 flex flex-wrap gap-2">
                {item.tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </section>

          <section className="container mx-auto mt-12 grid gap-10 px-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:px-20">
            <article className="min-w-0 space-y-8">
              <Card className="rounded-[2rem] border border-border/70 p-8 shadow-sm sm:p-12">
                <MarkdownContent markdown={item.body} />
              </Card>

              {(item.collection === "templates" || item.collection === "compare" || item.collection === "examples") && (
                <Card className="rounded-[2rem] border border-primary/20 bg-primary/5 p-6 shadow-sm sm:p-8">
                  <div className="flex items-center gap-2 text-sm font-medium text-primary">
                    <LocalizedLink2 className="h-4 w-4" />
                    {t.articlePage.nextBestStep}
                  </div>
                  <h2 className="mt-3 text-2xl font-semibold">Do not stop at this page. Use the next asset in the workflow.</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {item.collection === "templates" && (
                      <>
                        <LocalizedLink to="/examples" className="rounded-2xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                          <div className="text-sm font-medium text-primary">See working examples</div>
                          <p className="mt-2 text-sm leading-7 text-muted-foreground">Open example pages to see how this template should sound in real scripts, proof blocks, and category-specific use cases.</p>
                        </LocalizedLink>
                        <LocalizedLink to="/tools" className="rounded-2xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                          <div className="text-sm font-medium text-primary">Turn it into output</div>
                          <p className="mt-2 text-sm leading-7 text-muted-foreground">Use Creatop tools to move from framework to actual script drafts, creator briefs, and faster production loops.</p>
                        </LocalizedLink>
                      </>
                    )}
                    {item.collection === "compare" && (
                      <>
                        <LocalizedLink to="/templates" className="rounded-2xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                          <div className="text-sm font-medium text-primary">Use a reusable template</div>
                          <p className="mt-2 text-sm leading-7 text-muted-foreground">Once the decision is clearer, move into templates so the team can actually execute instead of staying at evaluation level.</p>
                        </LocalizedLink>
                        <LocalizedLink to="/tools" className="rounded-2xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                          <div className="text-sm font-medium text-primary">Try the product workflow</div>
                          <p className="mt-2 text-sm leading-7 text-muted-foreground">The strongest compare pages should end with action. Test the workflow directly inside Creatop after reading the comparison.</p>
                        </LocalizedLink>
                      </>
                    )}
                    {item.collection === "examples" && (
                      <>
                        <LocalizedLink to="/templates" className="rounded-2xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                          <div className="text-sm font-medium text-primary">Steal the structure</div>
                          <p className="mt-2 text-sm leading-7 text-muted-foreground">Move from inspiration to execution by opening templates that turn these patterns into reusable frameworks.</p>
                        </LocalizedLink>
                        <LocalizedLink to="/guides" className="rounded-2xl border border-border/70 bg-white p-5 transition hover:border-primary/40 hover:bg-primary/5">
                          <div className="text-sm font-medium text-primary">Learn the workflow</div>
                          <p className="mt-2 text-sm leading-7 text-muted-foreground">If you need the process behind the example, jump into guides for scripting, briefing, QA, and creative operations.</p>
                        </LocalizedLink>
                      </>
                    )}
                  </div>
                </Card>
              )}

              <Card className="rounded-[2rem] border border-border/70 bg-[linear-gradient(135deg,rgba(124,58,237,0.08),rgba(255,255,255,1))] p-6 shadow-sm sm:p-8">
                <div className="text-sm font-medium text-primary">How to use this page type</div>
                <h2 className="mt-3 text-2xl font-semibold">{playbook.label} pages should help you do a specific job.</h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{playbook.summary}</p>
                <ul className="mt-5 space-y-3 text-sm leading-7 text-muted-foreground">
                  {playbook.bullets.map((bullet) => (
                    <li key={bullet} className="flex gap-3">
                      <span className="mt-2 h-1.5 w-1.5 rounded-full bg-primary/60" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-6">
                  <Button asChild variant="outline">
                    <LocalizedLink to={playbook.ctaHref} onClick={() => analytics.articleCtaClick(item.slug, item.collection, playbook.ctaLabel)}>{playbook.ctaLabel}</LocalizedLink>
                  </Button>
                </div>
              </Card>
            </article>

            <aside className="space-y-6">
              <Card className="rounded-[2rem] border border-border/70 bg-[linear-gradient(135deg,rgba(124,58,237,0.08),rgba(255,255,255,1))] p-6 shadow-sm">
                <div className="text-sm font-medium text-primary">{t.articlePage.buildFaster}</div>
                <h2 className="mt-3 text-2xl font-semibold">{t.articlePage.buildFasterDesc}</h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  Analyze viral videos, generate product scripts, structure creator briefs, and move from research to posting faster.
                </p>
                <div className="mt-6 flex flex-col gap-3">
                  <Button asChild size="lg">
                    <a
                      href="https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t.articlePage.addToChrome}
                    </a>
                  </Button>
                  <Button asChild variant="outline" size="lg">
                    <LocalizedLink to="/resources">{t.articlePage.browseLibrary}</LocalizedLink>
                  </Button>
                </div>
              </Card>

              <Card className="rounded-[2rem] border border-border/70 p-6 shadow-sm">
                <div className="text-sm font-medium text-primary">{t.articlePage.authoritySources}</div>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  Use selective external references to make guides, comparisons, and editorial pages more cite-worthy — not more bloated.
                </p>
                <div className="mt-4 space-y-3">
                  {authoritySources.map((source) => (
                    <a
                      key={source.href}
                      href={source.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-2xl border border-border/70 px-4 py-3 text-sm transition hover:border-primary/40 hover:bg-primary/5"
                    >
                      <span>{source.label}</span>
                      <ExternalLink className="h-4 w-4 text-muted-foreground" />
                    </a>
                  ))}
                </div>
              </Card>

              <Card className="rounded-[2rem] border border-border/70 p-6 shadow-sm">
                <div className="text-sm font-medium text-primary">{t.articlePage.relatedReading}</div>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">Move through the library in a clearer path: trend → workflow → template → example → decision.</p>
                <div className="mt-4 space-y-4">
                  {related.map((entry) => (
                    <LocalizedLink key={entry.slug} to={entry.recommendedUrl} className="group block rounded-2xl border border-border/70 p-4 transition hover:border-primary/40 hover:bg-primary/5">
                      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{entry.collectionLabel}</div>
                      <div className="mt-2 text-base font-semibold text-foreground group-hover:text-primary">{entry.title}</div>
                      <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{entry.readTime}</span>
                        <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1 group-hover:text-primary" />
                      </div>
                    </LocalizedLink>
                  ))}
                </div>
              </Card>
            </aside>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
