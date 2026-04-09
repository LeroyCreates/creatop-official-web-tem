import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEOHead";
import { ContentCard } from "@/components/ContentCard";
import { allContent, getCollectionCounts, getFeaturedContent, getRecentContent, getContentByCollection } from "@/content";
import { LocalizedLink } from "@/components/LocalizedLink";
import { useLanguage } from "@/contexts/LanguageContext";

export default function ResourcesPage() {
  const { t } = useLanguage();
  const rc = t.resourcesPage.collections || {} as any;
  const rn = t.resourcesPage.notes || {} as any;

  const collectionCards = [
    { key: "templates" as const, label: rc.templates?.label || "Templates", title: rc.templates?.title || "Start from a reusable structure", description: rc.templates?.description || "Open ready-to-adapt hooks, briefs, script frameworks, and operator checklists instead of starting from zero.", href: "/templates", cta: rc.templates?.cta || "Browse templates" },
    { key: "guides" as const, label: rc.guides?.label || "Guides", title: rc.guides?.title || "Follow a clearer workflow", description: rc.guides?.description || "Use structured playbooks for scripting, briefing, testing, creator ops, and creative system building.", href: "/guides", cta: rc.guides?.cta || "Read guides" },
    { key: "compare" as const, label: rc.compare?.label || "Compare", title: rc.compare?.title || "Evaluate tools and methods", description: rc.compare?.description || "See when Creatop beats generic AI writers, manual workflows, and fragmented research setups — and when it does not.", href: "/compare", cta: rc.compare?.cta || "See comparisons" },
    { key: "examples" as const, label: rc.examples?.label || "Examples", title: rc.examples?.title || "Study scripts and proof patterns", description: rc.examples?.description || "Browse real hooks, script structures, review angles, and product-video examples you can adapt faster.", href: "/examples", cta: rc.examples?.cta || "Open examples" },
    { key: "blog" as const, label: rc.blog?.label || "Blog", title: rc.blog?.title || "Read operator insights", description: rc.blog?.description || "Read strategic takes on TikTok Shop creative systems, AI workflows, creator operations, and conversion logic.", href: "/blog", cta: rc.blog?.cta || "Read articles" },
  ];
  const counts = getCollectionCounts();
  const featured = [
    ...getFeaturedContent("blog", 2),
    ...getFeaturedContent("guides", 1),
    ...getFeaturedContent("templates", 1),
    ...getFeaturedContent("compare", 1),
    ...getFeaturedContent("examples", 1),
  ].slice(0, 6);
  const recent = getRecentContent(6);
  const templates = getContentByCollection("templates").slice(0, 4);
  const guides = getContentByCollection("guides").slice(0, 4);
  const compare = getContentByCollection("compare").slice(0, 4);
  const examples = getContentByCollection("examples").slice(0, 4);
  const blog = getContentByCollection("blog").slice(0, 4);

  const libraryByCollection = [
    { key: "blog", title: rc.blog?.label || "Blog", items: blog, href: "/blog", count: counts.blog, note: rn.blog || "Use editorial pages to capture trend, market, and operator-intent traffic — then route readers into guides, compare pages, and templates." },
    { key: "guides", title: rc.guides?.label || "Guides", items: guides, href: "/guides", count: counts.guides, note: rn.guides || "Guide pages should move visitors from research into action with clearer workflows, mistakes to avoid, and next-step templates." },
    { key: "templates", title: rc.templates?.label || "Templates", items: templates, href: "/templates", count: counts.templates, note: rn.templates || "Templates capture high-intent searches best when they feel immediately usable, specific, and connected to examples and tools." },
    { key: "compare", title: rc.compare?.label || "Compare", items: compare, href: "/compare", count: counts.compare, note: rn.compare || "Compare pages should help buyers make decisions faster and deserve stronger placement because they can win high-commercial-intent traffic." },
    { key: "examples", title: rc.examples?.label || "Examples", items: examples, href: "/examples", count: counts.examples, note: rn.examples || "Example pages reduce creative guesswork by turning abstract advice into reusable proof, hooks, and script patterns." },
  ];

  return (
    <>
      <SEOHead
        title="Resources | Creatop.ai"
        description="Explore Creatop's resource library for TikTok Shop teams: templates, guides, comparisons, examples, and operator-grade insights."
        canonical="https://www.creatop.ai/resources"
        keywords={[
          "TikTok Shop resources",
          "TikTok Shop script templates",
          "TikTok Shop guides",
          "TikTok script examples",
          "Creatop resources",
        ]}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Resources", url: "/resources" },
        ]}
        structuredData={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: "Creatop Resources",
          description:
            "A curated library of TikTok Shop templates, guides, comparisons, examples, and operator insights for creative teams.",
          url: "https://www.creatop.ai/resources",
          about: ["TikTok Shop", "UGC ads", "script templates", "creative operations", "video hooks"],
        }}
      />
      <div className="min-h-screen bg-[linear-gradient(180deg,#ffffff_0%,#f8f8ff_100%)] text-foreground">
        <Navbar />
        <main className="pb-20 pt-28">
          <section className="container mx-auto px-6 lg:px-20">
            <div className="mx-auto max-w-4xl text-center">
              <div className="mb-6 inline-flex rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
                {t.resourcesPage.badge}
              </div>
              <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                {t.resourcesPage.title}
              </h1>
              <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-muted-foreground">
                {t.resourcesPage.subtitle}
              </p>
            </div>

            <div className="mt-10 grid gap-4 md:grid-cols-3 xl:grid-cols-6">
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm text-muted-foreground">{t.resourcesPage.totalResources}</div>
                <div className="mt-2 text-3xl font-semibold">{counts.total}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm text-muted-foreground">{t.resourcesPage.templates}</div>
                <div className="mt-2 text-3xl font-semibold">{counts.templates}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm text-muted-foreground">{t.resourcesPage.guides}</div>
                <div className="mt-2 text-3xl font-semibold">{counts.guides}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm text-muted-foreground">{t.resourcesPage.compare}</div>
                <div className="mt-2 text-3xl font-semibold">{counts.compare}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm text-muted-foreground">{t.resourcesPage.examples}</div>
                <div className="mt-2 text-3xl font-semibold">{counts.examples}</div>
              </div>
              <div className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                <div className="text-sm text-muted-foreground">{t.resourcesPage.blog}</div>
                <div className="mt-2 text-3xl font-semibold">{counts.blog}</div>
              </div>
            </div>
          </section>

          <section className="container mx-auto mt-16 px-6 lg:px-20">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold">{t.resourcesPage.chooseTitle}</h2>
              <p className="mt-2 text-muted-foreground">{t.resourcesPage.chooseDesc}</p>
            </div>
            <div className="grid gap-6 lg:grid-cols-2 xl:grid-cols-3">
              {collectionCards.map((card) => (
                <div key={card.key} className="rounded-3xl border border-border/70 bg-white p-6 shadow-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div className="text-sm font-medium text-primary">{card.label}</div>
                    <div className="rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
                      {counts[card.key]}
                    </div>
                  </div>
                  <h3 className="mt-3 text-xl font-semibold">{card.title}</h3>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">{card.description}</p>
                  <LocalizedLink to={card.href} className="mt-5 inline-flex text-sm font-medium text-primary hover:underline">
                    {card.cta}
                  </LocalizedLink>
                </div>
              ))}
            </div>
          </section>

          <section className="container mx-auto mt-20 px-6 lg:px-20">
            <div className="mb-8 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold">{t.resourcesPage.featured}</h2>
                <p className="mt-2 text-muted-foreground">{t.resourcesPage.featuredDesc}</p>
              </div>
              <LocalizedLink to="/tools" className="text-sm font-medium text-primary hover:underline">{t.resourcesPage.tryTools}</LocalizedLink>
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
              {featured.map((item) => (
                <ContentCard key={item.slug} item={item} />
              ))}
            </div>
          </section>

          <section className="container mx-auto mt-20 px-6 lg:px-20">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold">{t.resourcesPage.browseByType}</h2>
              <p className="mt-2 text-muted-foreground">{t.resourcesPage.browseByTypeDesc}</p>
            </div>
            <div className="space-y-10">
              {libraryByCollection.map((group) => (
                <div key={group.key} className="rounded-[2rem] border border-border/70 bg-white p-6 shadow-sm sm:p-8">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <div className="text-sm font-medium text-primary">{group.title}</div>
                      <h3 className="mt-2 text-2xl font-semibold">{group.count} {t.resourcesPage.pagesIn || "pages in"} {group.title}</h3>
                    </div>
                    <LocalizedLink to={group.href} className="text-sm font-medium text-primary hover:underline">
                      {t.resourcesPage.openCollection || "Open"} {group.title.toLowerCase()}
                    </LocalizedLink>
                  </div>
                  <div className="mt-6 grid gap-6 lg:grid-cols-3">
                    {group.items.length > 0 ? (
                      <>
                        <div className="rounded-3xl border border-dashed border-primary/20 bg-primary/5 p-5 text-sm leading-7 text-muted-foreground lg:col-span-3">
                          {group.note}
                        </div>
                        {group.items.map((item) => <ContentCard key={`${group.key}-${item.slug}`} item={item} />)}
                      </>
                    ) : (
                      <div className="rounded-3xl border border-dashed border-border/70 bg-muted/30 p-6 text-sm leading-7 text-muted-foreground lg:col-span-3">
                        {t.resourcesPage.emptySection || `This section is now structurally supported and ready for expansion. Next step: add stronger ${group.title.toLowerCase()} pages and connect them with guides, templates, and tools.`}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="container mx-auto mt-20 px-6 lg:px-20">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold">{t.resourcesPage.latestAdditions}</h2>
              <p className="mt-2 text-muted-foreground">{t.resourcesPage.latestAdditionsDesc}</p>
            </div>
            <div className="grid gap-6 lg:grid-cols-3">
              {recent.map((item) => (
                <ContentCard key={item.slug} item={item} />
              ))}
            </div>
          </section>

          <section className="container mx-auto mt-20 px-6 lg:px-20">
            <div className="rounded-[2rem] border border-border/70 bg-[linear-gradient(135deg,rgba(124,58,237,0.08),rgba(255,255,255,1))] p-8 shadow-sm lg:p-10">
              <div className="max-w-3xl">
                <div className="text-sm font-medium text-primary">{t.resourcesPage.authorityLayer}</div>
                <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">{t.resourcesPage.authorityLayerDesc}</h2>
                <p className="mt-4 text-base leading-8 text-muted-foreground">
                  {t.resourcesPage.authorityParagraph || "The strongest resource hubs do not just publish more pages. They create clearer page roles, tighter internal links, stronger examples, and reference-worthy insights that other operators actually want to cite."}
                </p>
                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                  <div className="rounded-3xl border border-border/70 bg-white/80 p-5">
                    <div className="text-sm font-medium text-primary">{t.resourcesPage.internalLinks}</div>
                    <p className="mt-2 text-sm leading-7 text-muted-foreground">{t.resourcesPage.internalLinksDesc || "Connect blog → guide → template → example → tool so users and search engines both understand the next best step."}</p>
                  </div>
                  <div className="rounded-3xl border border-border/70 bg-white/80 p-5">
                    <div className="text-sm font-medium text-primary">{t.resourcesPage.externalAuthority}</div>
                    <p className="mt-2 text-sm leading-7 text-muted-foreground">{t.resourcesPage.externalAuthorityDesc || "Add selective citations, publish compare pages worth referencing, and create assets strong enough for newsletters, communities, and workflow roundups to link to."}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="container mx-auto mt-20 px-6 lg:px-20">
            <div className="mb-8">
              <h2 className="text-2xl font-semibold">{t.resourcesPage.everything}</h2>
              <p className="mt-2 text-muted-foreground">{t.resourcesPage.everythingDesc}</p>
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
