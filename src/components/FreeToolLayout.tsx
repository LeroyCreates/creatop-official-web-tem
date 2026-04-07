import { LocalizedLink } from "@/components/LocalizedLink";
import { SEOHead } from "@/components/SEOHead";
import { ArrowRight, Sparkles, ChevronDown, Lightbulb } from "lucide-react";
import { useState } from "react";
import { FREE_TOOLS_SEO, TOOL_RELATED_ARTICLES, type FreeToolSEOConfig, type FreeToolFAQ } from "@/config/freeToolsSEO";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useLanguage } from "@/contexts/LanguageContext";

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
  const { t } = useLanguage();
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
      <SEOHead
        title={config.title}
        description={config.description}
        canonical={`/free-tools/${config.slug}`}
        keywords={config.keywords}
        ogImage={`${baseUrl}/og-image.png`}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Free Tools", url: "/free-tools" },
          { name: config.h1, url: `/free-tools/${config.slug}` },
        ]}
        structuredData={[
          softwareAppSchema,
          faqSchema,
          ...(howToSchema ? [howToSchema] : []),
          ratingSchema,
        ]}
      />

      <div className="min-h-screen bg-background pt-20">
        {/* ─── Breadcrumb Navigation ─── */}
        <nav className="border-b border-border/40 bg-muted/20" aria-label="Breadcrumb">
          <div className="max-w-5xl mx-auto px-4 py-3">
            <ol className="flex items-center gap-2 text-sm text-muted-foreground">
              <li><LocalizedLink to="/" className="hover:text-foreground transition-colors">{t.freeToolLayout.home}</LocalizedLink></li>
              <li className="text-muted-foreground/50">/</li>
              <li><LocalizedLink to="/free-tools" className="hover:text-foreground transition-colors">{t.freeToolLayout.freeTools}</LocalizedLink></li>
              <li className="text-muted-foreground/50">/</li>
              <li className="text-foreground font-medium truncate">{config.h1}</li>
            </ol>
          </div>
        </nav>

        {/* ─── Page Hero Header ─── */}
        <div className="relative overflow-hidden border-b border-border/40 bg-gradient-to-br from-violet-500/[0.07] via-background to-background">
          {/* Decorative glow blobs */}
          <div className="pointer-events-none absolute -top-16 right-0 h-72 w-[480px] rounded-full bg-violet-400/[0.13] blur-3xl" />
          <div className="pointer-events-none absolute -bottom-8 -left-16 h-48 w-64 rounded-full bg-purple-400/[0.09] blur-3xl" />

          <div className="relative max-w-5xl mx-auto px-4 pt-5 pb-5">
            {/* Badge */}
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-violet-500/25 bg-violet-500/10 px-3 py-1 text-xs font-semibold text-violet-600">
              <Sparkles className="h-3 w-3" />
              Free Tool
            </span>

            {/* H1 — visible to users and search engines */}
            <h1 className="mt-2 text-[1.75rem] font-extrabold leading-tight tracking-tight text-foreground sm:text-[2.25rem]">
              {config.h1}
            </h1>

            {/* Intro — crawlable description */}
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-muted-foreground">
              {config.intro}
            </p>
          </div>
        </div>

        {/* ─── Main Tool Content ─── */}
        <main className="max-w-5xl mx-auto px-4 py-8">
          {children}
        </main>

        {/* ─── How to Use Section ─── */}
        {config.howToSteps?.length > 0 && (
          <section className="border-t border-border/40 bg-muted/[0.03]">
            <div className="max-w-3xl mx-auto px-4 py-12">
              <h2 className="text-xl font-bold mb-8">{t.freeToolLayout.howToUse} {config.h1}</h2>
              <ol className="space-y-5">
                {config.howToSteps.map((step, i) => (
                  <li key={i} id={`step-${i + 1}`} className="flex gap-4 items-start group">
                    {/* Step bubble with gradient */}
                    <span className="flex-shrink-0 w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-violet-700 text-white flex items-center justify-center text-sm font-bold shadow-md shadow-violet-500/20">
                      {i + 1}
                    </span>
                    <div className="flex-1 pt-1">
                      <h3 className="font-semibold text-sm text-foreground">{step.name}</h3>
                      <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {/* ─── Pro Tips Section ─── */}
        {config.tips?.length > 0 && (
          <section className="border-t border-border/40 bg-gradient-to-br from-violet-500/5 to-background">
            <div className="max-w-3xl mx-auto px-4 py-12">
              <div className="flex items-center gap-2 mb-8">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-500/15">
                  <Lightbulb className="h-4 w-4 text-violet-600" />
                </div>
                <h2 className="text-xl font-bold">{t.freeToolLayout.proTips}</h2>
              </div>
              <div className="grid gap-4 sm:grid-cols-1 lg:grid-cols-3">
                {config.tips.map((tip, i) => (
                  <div key={i} className="group rounded-xl border border-border/50 bg-background p-5 shadow-sm hover:border-violet-500/30 hover:shadow-md transition-all">
                    <div className="mb-1.5 flex items-center gap-2">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-violet-500/10 text-[10px] font-bold text-violet-600">
                        {i + 1}
                      </span>
                      <h3 className="font-semibold text-sm text-foreground">{tip.title}</h3>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed pl-7">{tip.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ─── FAQ Section ─── */}
        <section className="border-t border-border/40 bg-muted/10">
          <div className="max-w-3xl mx-auto px-4 py-12">
            <h2 className="text-xl font-semibold mb-6">{t.freeToolLayout.faq}</h2>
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
              <h2 className="text-xl font-semibold mb-6">{t.freeToolLayout.relatedReading}</h2>
              <ul className="space-y-3">
                {TOOL_RELATED_ARTICLES[toolSlug].map((article) => (
                  <li key={article.href}>
                    <LocalizedLink
                      to={article.href}
                      className="group flex items-center gap-2 text-sm text-muted-foreground hover:text-violet-600 transition-colors"
                    >
                      <ArrowRight className="h-3 w-3 shrink-0 text-violet-500 opacity-0 group-hover:opacity-100 transition-opacity" />
                      <span className="group-hover:underline">{article.title}</span>
                    </LocalizedLink>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* ─── CTA to Paid Tools ─── */}
        <section className="border-t border-border/40 overflow-hidden relative">
          <div className="absolute inset-0 bg-gradient-to-br from-violet-600/10 via-purple-500/5 to-pink-500/5 pointer-events-none" />
          <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-64 h-32 rounded-full bg-violet-400/10 blur-2xl pointer-events-none" />
          <div className="relative max-w-3xl mx-auto px-4 py-12 text-center">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-violet-700 shadow-lg shadow-violet-500/30">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <p className="text-lg font-bold text-foreground mb-2">{config.ctaText}</p>
            <p className="text-sm text-muted-foreground mb-6">Join thousands of TikTok creators scaling with AI.</p>
            <LocalizedLink
              to={config.ctaLink}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-violet-700 px-7 py-3 font-semibold text-white shadow-lg shadow-violet-500/25 hover:shadow-violet-500/40 transition-all hover:-translate-y-0.5"
            >
              {t.freeToolLayout.tryFree} <ArrowRight className="h-4 w-4" />
            </LocalizedLink>
            <p className="mt-3 text-xs text-muted-foreground">Free plan · No credit card required</p>
          </div>
        </section>

        {/* ─── Related Free Tools (Internal Linking) ─── */}
        {relatedTools.length > 0 && (
          <section className="border-t border-border/40 bg-muted/[0.03]">
            <div className="max-w-5xl mx-auto px-4 py-12">
              <h2 className="text-xl font-bold mb-6">{t.freeToolLayout.relatedFreeTools}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {relatedTools.map((tool) => (
                  <LocalizedLink
                    key={tool.slug}
                    to={`/free-tools/${tool.slug}`}
                    className="group block rounded-xl border border-border/50 bg-background p-5 shadow-sm hover:border-violet-500/40 hover:shadow-md hover:-translate-y-0.5 transition-all"
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h3 className="font-semibold text-sm text-foreground group-hover:text-violet-600 transition-colors leading-snug">
                        {tool.h1}
                      </h3>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-muted-foreground/40 group-hover:text-violet-500 group-hover:translate-x-0.5 transition-all mt-0.5" />
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">{tool.intro}</p>
                  </LocalizedLink>
                ))}
              </div>
              <div className="mt-8 text-center">
                <LocalizedLink
                  to="/free-tools"
                  className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-background px-4 py-2 text-sm font-medium text-muted-foreground hover:text-violet-600 hover:border-violet-500/40 transition-colors shadow-sm"
                >
                  {t.freeToolLayout.viewAllFreeTools} <ArrowRight className="h-3.5 w-3.5" />
                </LocalizedLink>
              </div>
            </div>
          </section>
        )}
      </div>
      <Footer />
    </>
  );
};
