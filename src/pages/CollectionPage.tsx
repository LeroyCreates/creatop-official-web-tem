import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { ContentCard } from "@/components/ContentCard";
import { collectionMeta, getContentByCollection, getFeaturedContent } from "@/content";
import type { ContentCollection } from "@/content/types";
import { LocalizedLink } from "@/components/LocalizedLink";
import { useLanguage } from "@/contexts/LanguageContext";

interface CollectionPageProps {
  collection: ContentCollection;
}

const collectionAccent: Record<ContentCollection, string> = {
  blog: "from-primary/10 via-accent/5 to-transparent",
  guides: "from-primary/8 via-primary/3 to-transparent",
  templates: "from-accent/10 via-primary/5 to-transparent",
  compare: "from-primary/10 via-accent/8 to-transparent",
  examples: "from-accent/8 via-primary/5 to-transparent",
};

const collectionSummaries: Record<
  ContentCollection,
  {
    searchIntent: string;
    bestFor: string;
    layoutNote: string;
    nextHref: string;
    nextLabel: string;
  }
> = {
  blog: {
    searchIntent: "Editorial / informational",
    bestFor: "Trend reading, positioning, and operator perspective",
    layoutNote: "Blog pages should feel opinionated, reference-worthy, and strongly linked into guides and templates.",
    nextHref: "/guides",
    nextLabel: "Open guides",
  },
  guides: {
    searchIntent: "Informational / workflow",
    bestFor: "Step-by-step scripting, briefing, QA, and testing flows",
    layoutNote: "Guide pages should make the next action obvious: use a template, inspect an example, or try the tool.",
    nextHref: "/templates",
    nextLabel: "Browse templates",
  },
  templates: {
    searchIntent: "Actionable / high intent",
    bestFor: "Reusable hook lines, checklists, structures, and briefs",
    layoutNote: "Template pages should move quickly from problem → framework → usage examples → CTA.",
    nextHref: "/examples",
    nextLabel: "See examples",
  },
  compare: {
    searchIntent: "Commercial investigation",
    bestFor: "Deciding between Creatop, manual workflows, and generic AI tools",
    layoutNote: "Compare pages should reduce ambiguity and end with a clear recommendation.",
    nextHref: "/tools",
    nextLabel: "Try the product",
  },
  examples: {
    searchIntent: "Example-led / adaptation",
    bestFor: "Pattern recognition, script inspiration, and proof structures",
    layoutNote: "Example pages should help readers adapt what works, not just admire it.",
    nextHref: "/templates",
    nextLabel: "Use a template",
  },
};

export default function CollectionPage({ collection }: CollectionPageProps) {
  const { t } = useLanguage();
  const meta = collectionMeta[collection];
  const summary = collectionSummaries[collection];
  const allItems = getContentByCollection(collection);
  const featured = getFeaturedContent(collection, 1);
  const heroItem = featured[0];
  const restItems = allItems.filter((item) => item.slug !== heroItem?.slug);

  const breadcrumbs = [
    { name: t.collectionPage.home, url: "/" },
    { name: meta.title, url: `/${collection}` },
  ];

  return (
    <>
      <SEOHead
        title={`${meta.title} | Creatop.ai`}
        description={meta.description}
        canonical={`https://www.creatop.ai/${collection}`}
        breadcrumbs={breadcrumbs}
      />
      <div className="min-h-screen bg-background text-foreground">
        <main className="pb-24">
          <section className="relative overflow-hidden">
            <div className={`absolute inset-0 bg-gradient-to-b ${collectionAccent[collection]} pointer-events-none`} />
            <div className="relative container mx-auto px-6 pb-14 pt-4 lg:px-20">
              <div className="flex items-center gap-3">
                <div className="h-1.5 w-8 rounded-full bg-primary/60" />
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary/70">{meta.eyebrow}</span>
              </div>
              <h1 className="mt-5 max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
                {meta.heroTitle}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">{meta.heroDescription}</p>
              <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary/50" />
                  {allItems.length} {t.collectionPage.pages}
                </span>
                <span>{summary.searchIntent}</span>
              </div>
            </div>
          </section>

          <section className="container mx-auto px-6 lg:px-20">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div>{heroItem ? <ContentCard item={heroItem} variant="hero" /> : null}</div>
              <div className="rounded-[2rem] border border-border/70 bg-card p-6 shadow-sm">
                <div className="text-sm font-medium text-primary">{t.collectionPage.collectionRole}</div>
                <h2 className="mt-3 text-2xl font-semibold">{summary.bestFor}</h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{summary.layoutNote}</p>
                <div className="mt-6">
                  <LocalizedLink to={summary.nextHref} className="text-sm font-medium text-primary hover:underline">
                    {summary.nextLabel}
                  </LocalizedLink>
                </div>
              </div>
            </div>
          </section>

          <div className="container mx-auto mt-12 px-6 lg:px-20">
            <div className="border-t border-border/60" />
          </div>

          <section className="container mx-auto mt-8 px-6 lg:px-20">
            <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <div className="text-sm font-medium text-primary">{t.collectionPage.moreIn} {meta.title}</div>
                <h2 className="mt-2 text-2xl font-semibold">Explore the rest of this collection</h2>
              </div>
              <LocalizedLink to="/resources" className="text-sm font-medium text-primary hover:underline">
                {t.collectionPage.backToResources}
              </LocalizedLink>
            </div>
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {restItems.map((item) => (
                <ContentCard key={item.slug} item={item} variant="collection" />
              ))}
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
