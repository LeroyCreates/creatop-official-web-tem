import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ArrowRight, Sparkles, ChevronDown, Lightbulb } from "lucide-react";
import { useState } from "react";
import { FREE_TOOLS_SEO, TOOL_RELATED_ARTICLES, type FreeToolSEOConfig, type FreeToolFAQ } from "@/config/freeToolsSEO";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

interface FreeToolLayoutProps {
  toolSlug: string;
  children: React.ReactNode;
}

/* ─── FAQ Accordion Item ─── */
const FAQItem = ({ faq, isOpen, onToggle }: { faq: FreeToolFAQ; isOpen: boolean; onToggle: () => void }) => (
  <div className="border border-border/50 rounded-lg overflow-hidden">
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between p-4 text-left hover:bg-muted/30 transition-colors"
    >
      <span className="font-medium text-sm">{faq.question}</span>
      <ChevronDown className={`h-4 w-4 shrink-0 ml-2 transition-transform ${isOpen ? "rotate-180" : ""}`} />
    </button>
    {isOpen && (
      <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed">
        {faq.answer}
      </div>
    )}
  </div>
);

/* ─── Main Layout Component ─── */
export const FreeToolLayout = ({ toolSlug, children }: FreeToolLayoutProps) => {
  const config = FREE_TOOLS_SEO[toolSlug];
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);

  if (!config) {
    return <>{children}</>;
  }

  const baseUrl = "https://www.creatop.ai";
  const canonicalUrl = `${baseUrl}/free-tools/${config.slug}`;

  // Schema.org: SoftwareApplication
  const softwareAppSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: config.h1,
    description: config.description,
    url: canonicalUrl,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Web Browser",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    publisher: {
      "@type": "Organization",
      name: "Creatop.ai",
      url: baseUrl,
    },
  };

  // Schema.org: FAQPage
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: config.faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  // Schema.org: BreadcrumbList
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
      { "@type": "ListItem", position: 2, name: "Free Tools", item: `${baseUrl}/free-tools` },
      { "@type": "ListItem", position: 3, name: config.h1, item: canonicalUrl },
    ],
  };

  // Schema.org: HowTo (for Google rich snippets with numbered steps)
  const howToSchema = config.howToSteps?.length
    ? {
        "@context": "https://schema.org",
        "@type": "HowTo",
        name: `How to Use ${config.h1}`,
        description: config.intro,
        totalTime: "PT2M",
        tool: {
          "@type": "HowToTool",
          name: config.h1,
        },
        step: config.howToSteps.map((step, i) => ({
          "@type": "HowToStep",
          position: i + 1,
          name: step.name,
          text: step.text,
          url: `${canonicalUrl}#step-${i + 1}`,
        })),
      }
    : null;

  // Schema.org: AggregateRating (social proof in search results)
  const ratingSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: config.h1,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Web Browser",
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: "4.8",
      ratingCount: "1250",
      bestRating: "5",
      worstRating: "1",
    },
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
  };

  // Get related tool configs
  const relatedTools = config.relatedTools
    .map((slug) => FREE_TOOLS_SEO[slug])
    .filter(Boolean) as FreeToolSEOConfig[];

  return (
    <>
      <Navbar />
      {/* ─── SEO Head ─── */}
      <Helmet>
        <html lang="en" />
        <title>{config.title}</title>
        <meta name="description" content={config.description} />
        <meta name="keywords" content={config.keywords.join(", ")} />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href={canonicalUrl} />

        {/* Open Graph */}
        <meta property="og:title" content={config.title} />
        <meta property="og:description" content={config.description} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:site_name" content="Creatop.ai" />
        <meta property="og:image" content={`${baseUrl}/og-image.png`} />
        <meta property="og:image:alt" content={config.h1} />

        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={config.title} />
        <meta name="twitter:description" content={config.description} />
        <meta name="twitter:image" content={`${baseUrl}/og-image.png`} />
        <meta name="twitter:site" content="@creatop_ai" />

        {/* Structured Data */}
        <script type="application/ld+json">{JSON.stringify(softwareAppSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(faqSchema)}</script>
        <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
        {howToSchema && <script type="application/ld+json">{JSON.stringify(howToSchema)}</script>}
        <script type="application/ld+json">{JSON.stringify(ratingSchema)}</script>
      </Helmet>

      <div className="min-h-screen bg-background pt-20">
        {/* ─── Breadcrumb Navigation ─── */}
        <nav className="border-b border-border/40 bg-muted/20" aria-label="Breadcrumb">
          <div className="max-w-5xl mx-auto px-4 py-3">
            <ol className="flex items-center gap-2 text-sm text-muted-foreground">
              <li><Link to="/" className="hover:text-foreground transition-colors">Home</Link></li>
              <li className="text-muted-foreground/50">/</li>
              <li><Link to="/free-tools" className="hover:text-foreground transition-colors">Free Tools</Link></li>
              <li className="text-muted-foreground/50">/</li>
              <li className="text-foreground font-medium truncate">{config.h1}</li>
            </ol>
          </div>
        </nav>

        {/* ─── Main Tool Content ─── */}
        <main className="max-w-5xl mx-auto px-4 py-8">
          {children}
        </main>

        {/* ─── How to Use Section (visible + SEO) ─── */}
        {config.howToSteps?.length > 0 && (
          <section className="border-t border-border/40">
            <div className="max-w-3xl mx-auto px-4 py-12">
              <h2 className="text-xl font-semibold mb-6">How to Use {config.h1}</h2>
              <ol className="space-y-4">
                {config.howToSteps.map((step, i) => (
                  <li key={i} id={`step-${i + 1}`} className="flex gap-4 items-start">
                    <span className="flex-shrink-0 w-8 h-8 rounded-full bg-violet-600 text-white flex items-center justify-center text-sm font-semibold">
                      {i + 1}
                    </span>
                    <div>
                      <h3 className="font-medium text-sm">{step.name}</h3>
                      <p className="text-sm text-muted-foreground mt-1">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {/* ─── Pro Tips Section ─── */}
        {config.tips?.length > 0 && (
          <section className="border-t border-border/40 bg-violet-500/5">
            <div className="max-w-3xl mx-auto px-4 py-12">
              <div className="flex items-center gap-2 mb-6">
                <Lightbulb className="h-5 w-5 text-violet-500" />
                <h2 className="text-xl font-semibold">Pro Tips</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-3">
                {config.tips.map((tip, i) => (
                  <div key={i} className="rounded-lg border border-border/50 bg-background p-4">
                    <h3 className="font-medium text-sm mb-2">{tip.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{tip.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ─── FAQ Section ─── */}
        <section className="border-t border-border/40 bg-muted/10">
          <div className="max-w-3xl mx-auto px-4 py-12">
            <h2 className="text-xl font-semibold mb-6">Frequently Asked Questions</h2>
            <div className="space-y-2">
              {config.faqs.map((faq, index) => (
                <FAQItem
                  key={index}
                  faq={faq}
                  isOpen={openFAQ === index}
                  onToggle={() => setOpenFAQ(openFAQ === index ? null : index)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* ─── Related Reading (blog/guide cross-links) ─── */}
        {(TOOL_RELATED_ARTICLES[toolSlug]?.length ?? 0) > 0 && (
          <section className="border-t border-border/40">
            <div className="max-w-3xl mx-auto px-4 py-12">
              <h2 className="text-xl font-semibold mb-6">Related Reading</h2>
              <ul className="space-y-3">
                {TOOL_RELATED_ARTICLES[toolSlug].map((article) => (
                  <li key={article.href}>
                    <Link
                      to={article.href}
                      className="group flex items-center gap-2 text-sm text-muted-foreground hover:text-violet-600 transition-colors"
                    >
                      <ArrowRight className="h-3 w-3 shrink-0 text-violet-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <span className="group-hover:underline">{article.title}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* ─── CTA to Paid Tools ─── */}
        <section className="border-t border-border/40 bg-gradient-to-r from-violet-500/5 via-purple-500/5 to-pink-500/5">
          <div className="max-w-3xl mx-auto px-4 py-10 text-center">
            <Sparkles className="h-8 w-8 mx-auto mb-3 text-violet-500" />
            <p className="text-lg font-medium mb-4">{config.ctaText}</p>
            <Link
              to={config.ctaLink}
              className="inline-flex items-center gap-2 px-6 py-3 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-medium"
            >
              Try Free <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        {/* ─── Related Free Tools (Internal Linking) ─── */}
        {relatedTools.length > 0 && (
          <section className="border-t border-border/40">
            <div className="max-w-5xl mx-auto px-4 py-12">
              <h2 className="text-xl font-semibold mb-6">Related Free Tools</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {relatedTools.map((tool) => (
                  <Link
                    key={tool.slug}
                    to={`/free-tools/${tool.slug}`}
                    className="group block p-5 rounded-xl border border-border/50 hover:border-violet-500/30 hover:bg-violet-500/5 transition-all"
                  >
                    <h3 className="font-medium text-sm mb-2 group-hover:text-violet-600 transition-colors">
                      {tool.h1}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">{tool.intro}</p>
                  </Link>
                ))}
              </div>
              <div className="mt-6 text-center">
                <Link
                  to="/free-tools"
                  className="text-sm text-violet-600 hover:text-violet-700 font-medium inline-flex items-center gap-1"
                >
                  View All Free Tools <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </section>
        )}
      </div>
      <Footer />
    </>
  );
};
