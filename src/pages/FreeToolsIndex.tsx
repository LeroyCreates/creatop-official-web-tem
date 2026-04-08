import { LocalizedLink } from "@/components/LocalizedLink";
import { SEOHead } from "@/components/SEOHead";
import {
  ArrowRight, Sparkles, Search, Star, Clock, ShieldCheck, Zap,
} from "lucide-react";
import { FREE_TOOLS_SEO, FREE_TOOLS_LIST } from "@/config/freeToolsSEO";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { useLanguage } from "@/contexts/LanguageContext";
import {
  ToolCommandPalette,
  useCommandPalette,
  useToolPrefs,
  getToolIcon,
} from "@/components/free-tools";
import { cn } from "@/lib/utils";
import { useMemo } from "react";

const baseUrl = "https://www.creatop.ai";

const indexSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Free TikTok & Creator Tools",
  description:
    "14 free tools for TikTok creators and TikTok Shop sellers. Image editing, hashtag research, engagement analytics, and more.",
  url: `${baseUrl}/free-tools`,
  publisher: {
    "@type": "Organization",
    name: "Creatop.ai",
    url: baseUrl,
  },
  mainEntity: {
    "@type": "ItemList",
    numberOfItems: FREE_TOOLS_LIST.length,
    itemListElement: FREE_TOOLS_LIST.map((slug, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: FREE_TOOLS_SEO[slug]?.h1,
      url: `${baseUrl}/free-tools/${slug}`,
    })),
  },
};

interface ToolCardProps {
  slug: string;
  isFavorite: boolean;
  onToggleFavorite: (slug: string) => void;
}

const ToolCard = ({ slug, isFavorite, onToggleFavorite }: ToolCardProps) => {
  const tool = FREE_TOOLS_SEO[slug];
  const Icon = getToolIcon(slug);
  if (!tool) return null;

  return (
    <div className="group relative">
      <LocalizedLink
        to={`/free-tools/${slug}`}
        className="relative block h-full rounded-2xl border border-border/60 bg-background/80 backdrop-blur p-6 shadow-sm hover:border-violet-500/50 hover:shadow-lg hover:-translate-y-1 transition-all duration-200"
      >
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-md shadow-violet-500/25 ring-1 ring-white/20 group-hover:scale-105 group-hover:-rotate-3 transition-transform">
          <Icon className="h-5 w-5" strokeWidth={2.25} />
        </div>
        <h3 className="font-bold text-[15px] text-foreground group-hover:text-violet-600 transition-colors leading-snug pr-6">
          {tool.h1}
        </h3>
        <p className="mt-1.5 text-[13px] text-muted-foreground line-clamp-2 leading-relaxed">
          {tool.intro}
        </p>
        <ArrowRight className="absolute bottom-5 right-5 h-4 w-4 text-muted-foreground/30 -translate-x-1 opacity-0 group-hover:opacity-100 group-hover:translate-x-0 group-hover:text-violet-500 transition-all" />
      </LocalizedLink>
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onToggleFavorite(slug);
        }}
        aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
        className={cn(
          "absolute top-4 right-4 p-1.5 rounded-lg transition-all",
          isFavorite
            ? "text-amber-500 opacity-100 bg-amber-50 dark:bg-amber-950/30"
            : "text-muted-foreground/40 opacity-0 group-hover:opacity-100 hover:text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-950/30"
        )}
      >
        <Star className={cn("h-3.5 w-3.5", isFavorite && "fill-amber-400")} />
      </button>
    </div>
  );
};

const FreeToolsIndex = () => {
  const { t } = useLanguage();
  const { open, setOpen } = useCommandPalette();
  const { favorites, recents, toggleFavorite } = useToolPrefs();

  const favoriteTools = useMemo(
    () => favorites.filter((s) => FREE_TOOLS_SEO[s]),
    [favorites]
  );
  const recentTools = useMemo(
    () => recents.filter((s) => FREE_TOOLS_SEO[s]),
    [recents]
  );

  const isCmdMac =
    typeof navigator !== "undefined" && /mac|iphone|ipad/i.test(navigator.platform);

  return (
    <>
      <Navbar />
      <SEOHead
        title="Free TikTok Tools — Image Editing, Hashtags, Analytics & More | Creatop"
        description="14 free tools for TikTok creators and TikTok Shop sellers. AI background remover, image compressor, hashtag generator, engagement calculator, banned words checker, and more. No signup required."
        canonical="/free-tools"
        keywords={[
          "free tiktok tools",
          "tiktok creator tools",
          "tiktok shop tools",
          "free social media tools",
          "image editing tools",
          "hashtag generator",
          "engagement calculator",
          "tiktok banned words",
        ]}
        ogImage={`${baseUrl}/og-image.png`}
        breadcrumbs={[
          { name: "Home", url: "/" },
          { name: "Free Tools", url: "/free-tools" },
        ]}
        structuredData={[indexSchema]}
      />

      <ToolCommandPalette open={open} onOpenChange={setOpen} />

      <div className="min-h-screen bg-gradient-to-b from-violet-50/40 via-background to-background dark:from-violet-950/20 dark:via-background dark:to-background pt-20">
        {/* Soft ambient blobs */}
        <div className="pointer-events-none fixed top-0 right-0 h-[45vh] w-[60vw] rounded-full bg-violet-400/[0.08] blur-3xl -z-10" />
        <div className="pointer-events-none fixed top-[25vh] -left-40 h-[35vh] w-[40vw] rounded-full bg-fuchsia-400/[0.06] blur-3xl -z-10" />

        {/* Breadcrumb */}
        <nav className="max-w-6xl mx-auto px-4 sm:px-6 pt-4" aria-label="Breadcrumb">
          <ol className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
            <li>
              <LocalizedLink to="/" className="hover:text-foreground transition-colors">
                {t.freeToolsPage.home}
              </LocalizedLink>
            </li>
            <li className="text-muted-foreground/40">/</li>
            <li className="text-foreground font-medium">{t.freeToolsPage.freeTools}</li>
          </ol>
        </nav>

        {/* Hero */}
        <header className="relative max-w-6xl mx-auto px-4 sm:px-6 pt-12 sm:pt-16 pb-10 text-center">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-violet-100/70 dark:bg-violet-950/40 px-4 py-1.5 text-sm font-semibold text-violet-700 dark:text-violet-300 ring-1 ring-violet-600/15">
            <Sparkles className="h-3.5 w-3.5" />
            16 tools · 100% free · no signup
          </div>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-5 leading-[1.05]">
            <span className="bg-gradient-to-br from-foreground via-foreground to-violet-600 dark:to-violet-400 bg-clip-text text-transparent">
              {t.freeToolsPage.title}
            </span>
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            {t.freeToolsPage.subtitle}
          </p>

          {/* Trust row */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-[12px] font-medium">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 px-3 py-1 ring-1 ring-emerald-600/10">
              <ShieldCheck className="h-3.5 w-3.5" /> No watermark
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 dark:bg-violet-950/30 text-violet-700 dark:text-violet-400 px-3 py-1 ring-1 ring-violet-600/10">
              <Zap className="h-3.5 w-3.5" /> Unlimited
            </span>
          </div>

          {/* Cmd+K trigger */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="mt-7 inline-flex items-center gap-3 rounded-full border border-border/60 bg-background/80 backdrop-blur px-5 py-2.5 text-sm text-muted-foreground shadow-sm hover:border-violet-500/40 hover:text-foreground hover:shadow-md transition-all"
          >
            <Search className="h-4 w-4" />
            <span>Search 16 tools…</span>
            <kbd className="hidden sm:inline rounded border border-border/60 bg-muted px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
              {isCmdMac ? "⌘" : "Ctrl"} K
            </kbd>
          </button>
        </header>

        {/* Recents — only when populated */}
        {recentTools.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 pt-2 pb-6">
            <h2 className="text-[11px] font-semibold mb-3 text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Clock className="h-3 w-3" /> Recently used
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {recentTools.map((slug) => (
                <ToolCard
                  key={`recent-${slug}`}
                  slug={slug}
                  isFavorite={favorites.includes(slug)}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          </section>
        )}

        {/* Favorites — only when populated */}
        {favoriteTools.length > 0 && (
          <section className="max-w-6xl mx-auto px-4 pb-6">
            <h2 className="text-[11px] font-semibold mb-3 text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Star className="h-3 w-3 fill-amber-400 text-amber-500" /> Your favorites
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {favoriteTools.map((slug) => (
                <ToolCard
                  key={`fav-${slug}`}
                  slug={slug}
                  isFavorite
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          </section>
        )}

        {/* Image & Video Tools */}
        <section className="max-w-6xl mx-auto px-4 pb-8">
          <h2 className="text-[11px] font-semibold mb-3 text-muted-foreground uppercase tracking-wider">
            {t.freeToolsPage.imageVideoTools}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FREE_TOOLS_LIST.slice(0, 6).map((slug) => (
              <ToolCard
                key={slug}
                slug={slug}
                isFavorite={favorites.includes(slug)}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        </section>

        {/* Content & Analytics Tools */}
        <section className="max-w-6xl mx-auto px-4 pb-12">
          <h2 className="text-[11px] font-semibold mb-3 text-muted-foreground uppercase tracking-wider">
            {t.freeToolsPage.contentAnalyticsTools}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {FREE_TOOLS_LIST.slice(6).map((slug) => (
              <ToolCard
                key={slug}
                slug={slug}
                isFavorite={favorites.includes(slug)}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        </section>

        {/* CTA Section */}
        <section className="border-t border-border/40 bg-gradient-to-r from-violet-500/5 via-purple-500/5 to-pink-500/5">
          <div className="max-w-3xl mx-auto px-4 py-12 text-center">
            <Sparkles className="h-8 w-8 mx-auto mb-3 text-violet-500" />
            <h2 className="text-xl font-semibold mb-3">{t.freeToolsPage.superchargeTitle}</h2>
            <p className="text-muted-foreground mb-6">{t.freeToolsPage.superchargeDesc}</p>
            <LocalizedLink
              to="/tools"
              className="inline-flex items-center gap-2 px-6 py-3 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-medium"
            >
              {t.freeToolsPage.exploreAiTools} <ArrowRight className="h-4 w-4" />
            </LocalizedLink>
          </div>
        </section>
      </div>
      <Footer />
    </>
  );
};

export default FreeToolsIndex;
