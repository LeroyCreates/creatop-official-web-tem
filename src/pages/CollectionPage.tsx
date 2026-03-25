import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { ContentCard } from "@/components/ContentCard";
import { collectionMeta, getContentByCollection, getFeaturedContent } from "@/content";
import type { ContentCollection } from "@/content/types";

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

export default function CollectionPage({ collection }: CollectionPageProps) {
  const meta = collectionMeta[collection];
  const allItems = getContentByCollection(collection);
  const featured = getFeaturedContent(collection, 1);
  const heroItem = featured[0];
  const restItems = allItems.filter((item) => item.slug !== heroItem?.slug);

  const breadcrumbs = [
    { name: "Home", url: "/" },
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
        <Navbar />
        <main className="pb-24 pt-28">
          {/* Hero header with subtle gradient */}
          <section className={`relative overflow-hidden`}>
            <div className={`absolute inset-0 bg-gradient-to-b ${collectionAccent[collection]} pointer-events-none`} />
            <div className="relative container mx-auto px-6 pb-14 pt-4 lg:px-20">
              <div className="flex items-center gap-3">
                <div className="h-1.5 w-8 rounded-full bg-primary/60" />
                <span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary/70">
                  {meta.eyebrow}
                </span>
              </div>
              <h1 className="mt-5 max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-4xl lg:text-[2.75rem] lg:leading-[1.15]">
                {meta.heroTitle}
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
                {meta.heroDescription}
              </p>
              <div className="mt-5 flex items-center gap-4 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-primary/50" />
                  {allItems.length} articles
                </span>
              </div>
            </div>
          </section>

          {/* Featured hero card */}
          {heroItem && (
            <section className="container mx-auto px-6 lg:px-20">
              <ContentCard item={heroItem} variant="hero" />
            </section>
          )}

          {/* Divider */}
          <div className="container mx-auto mt-12 px-6 lg:px-20">
            <div className="border-t border-border/60" />
          </div>

          {/* Grid */}
          <section className="container mx-auto mt-1 px-6 lg:px-20">
            <div className="grid gap-x-8 md:grid-cols-2 xl:grid-cols-3">
              {restItems.map((item) => (
                <ContentCard key={item.slug} item={item} />
              ))}
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
