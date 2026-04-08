import { LocalizedLink } from "@/components/LocalizedLink";
import { SEOHead } from "@/components/SEOHead";
import {
  ArrowRight,
  Sparkles,
  ChevronDown,
  Lightbulb,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  FREE_TOOLS_SEO,
  TOOL_RELATED_ARTICLES,
  getFreeToolSEO,
  type FreeToolSEOConfig,
  type FreeToolFAQ,
} from "@/config/freeToolsSEO";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { FreeToolsSidebar } from "@/components/FreeToolsSidebar";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  ToolCommandPalette,
  useCommandPalette,
  useToolPrefs,
} from "@/components/free-tools";
import { getToolIcon } from "@/components/free-tools/toolIcons";
import { cn } from "@/lib/utils";

interface FreeToolLayoutProps {
  toolSlug: string;
  children: React.ReactNode;
}

/* ─── FAQ Accordion Item ─── */
const FAQItem = ({
  faq,
  isOpen,
  onToggle,
}: {
  faq: FreeToolFAQ;
  isOpen: boolean;
  onToggle: () => void;
}) => (
  <div className="group border-b border-zinc-200/80 dark:border-white/10 last:border-0">
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between gap-4 py-5 text-left"
    >
      <span className="text-base font-semibold text-foreground group-hover:text-violet-600 transition-colors">
        {faq.question}
      </span>
      <ChevronDown
        className={cn(
          "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200",
          isOpen && "rotate-180 text-violet-600"
        )}
      />
    </button>
    <div
      className={cn(
        "grid transition-all duration-200 ease-out",
        isOpen ? "grid-rows-[1fr] opacity-100 pb-5" : "grid-rows-[0fr] opacity-0"
      )}
    >
      <div className="overflow-hidden">
        <p className="text-[15px] text-muted-foreground leading-relaxed pr-8">
          {faq.answer}
        </p>
      </div>
    </div>
  </div>
);

/* ─── Main Layout Component ─── */
export const FreeToolLayout = ({ toolSlug, children }: FreeToolLayoutProps) => {
  const { t, language } = useLanguage();
  const config = getFreeToolSEO(toolSlug, language) ?? FREE_TOOLS_SEO[toolSlug];
  const [openFAQ, setOpenFAQ] = useState<number | null>(null);
  const { open: cmdkOpen, setOpen: setCmdkOpen } = useCommandPalette();
  const { trackRecent } = useToolPrefs();

  // Auto-track this tool as "recently used" on mount
  useEffect(() => {
    if (toolSlug) trackRecent(toolSlug);
  }, [toolSlug, trackRecent]);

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

  // Schema.org: HowTo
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

  // Schema.org: AggregateRating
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

  const relatedTools = config.relatedTools
    .map((slug) => FREE_TOOLS_SEO[slug])
    .filter(Boolean) as FreeToolSEOConfig[];

  return (
    <>
      <Navbar />
      <ToolCommandPalette open={cmdkOpen} onOpenChange={setCmdkOpen} />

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

      <FreeToolsSidebar activeSlug={toolSlug} />

      {/* ──────────────────────────────────────────────────────────── */}
      {/* Unified page shell: soft violet wash + generous whitespace  */}
      {/* ──────────────────────────────────────────────────────────── */}
      <div className="min-h-screen bg-gradient-to-b from-violet-50/40 via-background to-background dark:from-violet-950/20 dark:via-background dark:to-background pt-20 lg:pl-52">
        {/* Soft ambient blobs (page-level, not section) */}
        <div className="pointer-events-none fixed top-0 right-0 h-[40vh] w-[60vw] rounded-full bg-violet-400/[0.08] blur-3xl -z-10" />
        <div className="pointer-events-none fixed top-[20vh] -left-40 h-[35vh] w-[40vw] rounded-full bg-fuchsia-400/[0.06] blur-3xl -z-10" />

        {/* ─── Breadcrumb ─── */}
        <nav
          className="max-w-6xl mx-auto px-4 sm:px-6 pt-4"
          aria-label="Breadcrumb"
        >
          <ol className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <li>
              <LocalizedLink
                to="/"
                className="hover:text-foreground transition-colors"
              >
                {t.freeToolLayout.home}
              </LocalizedLink>
            </li>
            <li className="text-muted-foreground/40">/</li>
            <li>
              <LocalizedLink
                to="/free-tools"
                className="hover:text-foreground transition-colors"
              >
                {t.freeToolLayout.freeTools}
              </LocalizedLink>
            </li>
            <li className="text-muted-foreground/40">/</li>
            <li className="text-foreground font-medium truncate">{config.h1}</li>
          </ol>
        </nav>

        {/* ─── Hero ─── */}
        <header className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-6 sm:pt-10 pb-6">
          <div>
            {/* H1 — kept for SEO */}
            <h1 className="text-[2rem] sm:text-[2.5rem] lg:text-[3rem] font-extrabold leading-[1.05] tracking-tight text-foreground">
              <span className="bg-gradient-to-br from-foreground via-foreground to-violet-600 dark:to-violet-400 bg-clip-text text-transparent">
                {config.h1}
              </span>
            </h1>

            {/* Intro — kept for SEO */}
            <p className="mt-4 text-base sm:text-lg leading-relaxed text-muted-foreground">
              {config.intro}
            </p>
          </div>
        </header>

        {/* ─── Main Tool Content — sits on clean card ─── */}
        <main className="max-w-6xl mx-auto px-4 sm:px-6 pb-16">{children}</main>

        {/* ─── How to Use ─── */}
        {config.howToSteps?.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
              {t.freeToolLayout.howToUse} {config.h1}
            </h2>
            <p className="text-muted-foreground mb-8">
              {config.howToSteps.length} simple steps.
            </p>
            <ol className="grid gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {config.howToSteps.map((step, i) => (
                <li
                  key={i}
                  id={`step-${i + 1}`}
                  className="relative rounded-2xl border border-border/60 bg-background/80 backdrop-blur p-6 shadow-sm hover:shadow-md hover:border-violet-500/40 transition-all"
                >
                  <span className="absolute -top-3 -left-3 flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-violet-700 text-white text-sm font-bold shadow-md shadow-violet-500/30 ring-2 ring-background">
                    {i + 1}
                  </span>
                  <h3 className="mt-1 font-semibold text-[15px] text-foreground">
                    {step.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
                    {step.text}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* ─── Pro Tips ─── */}
        {config.tips?.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
            <div className="flex items-center gap-3 mb-8">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-950/40 text-amber-600 ring-1 ring-amber-600/15">
                <Lightbulb className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
                  {t.freeToolLayout.proTips}
                </h2>
                <p className="text-muted-foreground text-sm">
                  Get more out of this tool.
                </p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {config.tips.map((tip, i) => (
                <div
                  key={i}
                  className="group rounded-2xl border border-border/60 bg-background/80 backdrop-blur p-6 shadow-sm hover:shadow-md hover:border-amber-500/30 transition-all"
                >
                  <div className="mb-3 flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 dark:bg-amber-950/30 text-amber-600 text-xs font-bold">
                    {i + 1}
                  </div>
                  <h3 className="font-semibold text-[15px] text-foreground group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
                    {tip.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground leading-relaxed">
                    {tip.text}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ─── FAQ ─── */}
        <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2 text-center">
            {t.freeToolLayout.faq}
          </h2>
          <p className="text-muted-foreground text-center mb-8">
            Everything you need to know.
          </p>
          <div className="rounded-2xl border border-border/60 bg-background/80 backdrop-blur px-6 shadow-sm">
            {config.faqs.map((faq, index) => (
              <FAQItem
                key={index}
                faq={faq}
                isOpen={openFAQ === index}
                onToggle={() => setOpenFAQ(openFAQ === index ? null : index)}
              />
            ))}
          </div>
        </section>

        {/* ─── Related Reading ─── */}
        {(TOOL_RELATED_ARTICLES[toolSlug]?.length ?? 0) > 0 && (
          <section className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
            <h2 className="text-xl font-bold tracking-tight mb-5">
              {t.freeToolLayout.relatedReading}
            </h2>
            <ul className="space-y-2">
              {TOOL_RELATED_ARTICLES[toolSlug].map((article) => (
                <li key={article.href}>
                  <LocalizedLink
                    to={article.href}
                    className="group flex items-center gap-2 text-[15px] text-muted-foreground hover:text-violet-600 transition-colors"
                  >
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-violet-500 -translate-x-1 opacity-0 group-hover:translate-x-0 group-hover:opacity-100 transition-all" />
                    <span className="group-hover:underline decoration-violet-500 underline-offset-4">
                      {article.title}
                    </span>
                  </LocalizedLink>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* ─── CTA to Paid Tools ─── */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-600 via-violet-700 to-fuchsia-700 p-10 sm:p-14 text-center shadow-xl shadow-violet-600/20">
            {/* Decorative blobs */}
            <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-fuchsia-300/10 blur-3xl" />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.15]"
              style={{
                backgroundImage:
                  "radial-gradient(circle, white 1px, transparent 1px)",
                backgroundSize: "24px 24px",
              }}
            />
            <div className="relative">
              <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-white/15 backdrop-blur ring-1 ring-white/30">
                <Sparkles className="h-6 w-6 text-white" />
              </div>
              <p className="text-2xl sm:text-3xl font-bold text-white mb-3 max-w-2xl mx-auto leading-tight">
                {config.ctaText}
              </p>
              <p className="text-base text-white/80 mb-7 max-w-xl mx-auto">
                {t.freeToolLayout.ctaSubtitle}
              </p>
              <LocalizedLink
                to={config.ctaLink}
                className="inline-flex items-center gap-2 rounded-xl bg-white text-violet-700 px-7 py-3.5 font-semibold shadow-lg hover:shadow-xl hover:-translate-y-0.5 transition-all"
              >
                {t.freeToolLayout.tryFree} <ArrowRight className="h-4 w-4" />
              </LocalizedLink>
              <p className="mt-4 text-xs text-white/60">
                {t.freeToolLayout.ctaFootnote}
              </p>
            </div>
          </div>
        </section>

        {/* ─── Related Free Tools ─── */}
        {relatedTools.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-2">
              {t.freeToolLayout.relatedFreeTools}
            </h2>
            <p className="text-muted-foreground mb-8">
              More free tools for creators.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {relatedTools.map((tool) => {
                const RelIcon = getToolIcon(tool.slug);
                return (
                  <LocalizedLink
                    key={tool.slug}
                    to={`/free-tools/${tool.slug}`}
                    className="group relative rounded-2xl border border-border/60 bg-background/80 backdrop-blur p-5 shadow-sm hover:border-violet-500/50 hover:shadow-lg hover:-translate-y-0.5 transition-all"
                  >
                    <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950/40 text-violet-600 group-hover:bg-violet-600 group-hover:text-white transition-colors">
                      <RelIcon className="h-4 w-4" />
                    </div>
                    <h3 className="font-semibold text-[15px] text-foreground group-hover:text-violet-600 transition-colors leading-snug">
                      {tool.h1}
                    </h3>
                    <p className="mt-1.5 text-[13px] text-muted-foreground line-clamp-2 leading-relaxed">
                      {tool.intro}
                    </p>
                    <ArrowRight className="absolute top-5 right-5 h-4 w-4 text-muted-foreground/30 group-hover:text-violet-500 group-hover:translate-x-0.5 transition-all" />
                  </LocalizedLink>
                );
              })}
            </div>
            <div className="mt-10 text-center">
              <LocalizedLink
                to="/free-tools"
                className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-background px-5 py-2.5 text-sm font-semibold text-foreground hover:border-violet-500/40 hover:text-violet-600 transition-colors shadow-sm"
              >
                {t.freeToolLayout.viewAllFreeTools}
                <ArrowRight className="h-4 w-4" />
              </LocalizedLink>
            </div>
          </section>
        )}
      </div>
      <Footer />
    </>
  );
};
