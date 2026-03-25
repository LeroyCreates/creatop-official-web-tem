import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { ContentCard } from "@/components/ContentCard";
import { allContent, getCollectionCounts, getFeaturedContent, getRecentContent, getContentByCollection } from "@/content";

export default function ResourcesPage() {
  const counts = getCollectionCounts();
  const featured = getFeaturedContent(undefined, 6);
  const recent = getRecentContent(6);
  const templates = getContentByCollection("templates").slice(0, 4);
  const guides = getContentByCollection("guides").slice(0, 4);
  const compare = getContentByCollection("compare").slice(0, 4);
  const examples = getContentByCollection("examples").slice(0, 4);

  return (
    <>
      <SEOHead
        title="Resources | Creatop.ai"
        description="Browse Creatop's full content library of templates, guides, comparisons, and examples for TikTok Shop sellers, creators, affiliates, and UGC teams."
        canonical="https://www.creatop.ai/resources"
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Resources", url: "/resources" },
        ]}
      />
      <div className="min-h-screen bg-[linear-gradient(180deg,#ffffff_0%,#f8f8ff_100%)] text-foreground">
        <Navbar />
        <main className="pb-20 pt-28">
          <section className="container mx-auto px-6 lg:px-20">
            <div className="mx-auto max-w-4xl text-center">
              <div className="mb-6 inline-flex rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
                Resources Hub
              </div>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                One content layer for your TikTok Shop creative operation.
              </h1>
              <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">
                Start with the exact resource type you need: reusable templates, workflow guides, tool comparisons, or real examples you can adapt.
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-4">
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm text-muted-foreground">Total resources</div>
                <div className="mt-2 text-3xl font-semibold">{counts.total}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm text-muted-foreground">Blog</div>
                <div className="mt-2 text-3xl font-semibold">{counts.blog}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm text-muted-foreground">Guides</div>
                <div className="mt-2 text-3xl font-semibold">{counts.guides}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm text-muted-foreground">Templates</div>
                <div className="mt-2 text-3xl font-semibold">{counts.templates}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm text-muted-foreground">Compare</div>
                <div className="mt-2 text-3xl font-semibold">{counts.compare}</div>
              </div>
            </div>
          </section>

          <section className="container mx-auto mt-16 px-6 lg:px-20">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold">Start with what you need</h2>
              <p className="mt-2 text-muted-foreground">A simpler way to navigate the library by task, not just by content type.</p>
            </div>
            <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm font-medium text-primary">Templates</div>
                <h3 className="mt-3 text-xl font-semibold">Need a ready-to-use structure?</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">Open reusable scripts, hooks, CTAs, and briefs you can adapt fast.</p>
                <div className="mt-4 space-y-2">{templates.map((item) => <ContentCard key={item.slug} item={item} />)}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm font-medium text-primary">Guides</div>
                <h3 className="mt-3 text-xl font-semibold">Need step-by-step workflow help?</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">Learn how to write, analyze, brief, and improve TikTok creatives with a repeatable process.</p>
                <div className="mt-4 space-y-2">{guides.map((item) => <ContentCard key={item.slug} item={item} />)}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm font-medium text-primary">Compare</div>
                <h3 className="mt-3 text-xl font-semibold">Need to compare tools and options?</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">Evaluate Creatop, generic AI writers, manual workflows, and the right research setup for your team.</p>
                <div className="mt-4 space-y-2">{compare.map((item) => <ContentCard key={item.slug} item={item} />)}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm font-medium text-primary">Examples</div>
                <h3 className="mt-3 text-xl font-semibold">Need examples you can adapt?</h3>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">Study real scripts, hooks, CTAs, breakdowns, and category-specific creative patterns.</p>
                <div className="mt-4 space-y-2">{examples.map((item) => <ContentCard key={item.slug} item={item} />)}</div>
              </div>
            </div>
          </section>

          <section className="container mx-auto mt-20 px-6 lg:px-20">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold">Start here</h2>
              <p className="mt-2 text-muted-foreground">The highest-leverage pieces to understand the product and the operating model around it.</p>
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
              {featured.map((item) => (
                <ContentCard key={item.slug} item={item} />
              ))}
            </div>
          </section>

          <section className="container mx-auto mt-20 px-6 lg:px-20">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold">Latest additions</h2>
              <p className="mt-2 text-muted-foreground">Fresh pages ready for internal linking, search discovery, and buyer education.</p>
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
              {recent.map((item) => (
                <ContentCard key={item.slug} item={item} />
              ))}
            </div>
          </section>

          <section className="container mx-auto mt-20 px-6 lg:px-20">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold">Everything in the library</h2>
              <p className="mt-2 text-muted-foreground">A full index of Creatop's current SEO / GEO content footprint.</p>
            </div>
            <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
              {allContent.map((item) => (
                <ContentCard key={`${item.collection}-${item.slug}`} item={item} />
              ))}
            </div>
          </section>
        </main>
        <Footer />
      </div>
    </>
  );
}
