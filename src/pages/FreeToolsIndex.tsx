import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import {
  Image, FileType, Eraser, PaintBucket, Palette, Film,
  Hash, AtSign, Clock, Calculator, Timer, LinkIcon, ShieldAlert, ArrowRight, Sparkles,
} from "lucide-react";
import { FREE_TOOLS_SEO, FREE_TOOLS_LIST } from "@/config/freeToolsSEO";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

const TOOL_ICONS: Record<string, React.ReactNode> = {
  "background-remover": <Image className="h-6 w-6" />,
  "image-compressor": <FileType className="h-6 w-6" />,
  "watermark-remover": <Eraser className="h-6 w-6" />,
  "thumbnail-maker": <PaintBucket className="h-6 w-6" />,
  "color-palette-generator": <Palette className="h-6 w-6" />,
  "video-to-gif": <Film className="h-6 w-6" />,
  "character-counter": <Hash className="h-6 w-6" />,
  "hashtag-generator": <Hash className="h-6 w-6" />,
  "username-generator": <AtSign className="h-6 w-6" />,
  "best-time-to-post": <Clock className="h-6 w-6" />,
  "engagement-calculator": <Calculator className="h-6 w-6" />,
  "script-timer": <Timer className="h-6 w-6" />,
  "utm-builder": <LinkIcon className="h-6 w-6" />,
  "banned-words-checker": <ShieldAlert className="h-6 w-6" />,
};

const baseUrl = "https://www.creatop.ai";

const indexSchema = {
  "@context": "https://schema.org",
  "@type": "CollectionPage",
  name: "Free TikTok & Creator Tools",
  description: "14 free tools for TikTok creators and TikTok Shop sellers. Image editing, hashtag research, engagement analytics, and more.",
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

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: baseUrl },
    { "@type": "ListItem", position: 2, name: "Free Tools", item: `${baseUrl}/free-tools` },
  ],
};

const FreeToolsIndex = () => (
  <>
    <Navbar />
    <Helmet>
      <html lang="en" />
      <title>Free TikTok Tools — Image Editing, Hashtags, Analytics & More | Creatop</title>
      <meta
        name="description"
        content="14 free tools for TikTok creators and TikTok Shop sellers. AI background remover, image compressor, hashtag generator, engagement calculator, banned words checker, and more. No signup required."
      />
      <meta
        name="keywords"
        content="free tiktok tools, tiktok creator tools, tiktok shop tools, free social media tools, image editing tools, hashtag generator, engagement calculator, tiktok banned words"
      />
      <meta name="robots" content="index, follow" />
      <link rel="canonical" href={`${baseUrl}/free-tools`} />

      <meta property="og:title" content="Free TikTok Tools — Image Editing, Hashtags, Analytics & More" />
      <meta property="og:description" content="14 free tools for TikTok creators. AI image editing, hashtag research, analytics, and more. No signup." />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={`${baseUrl}/free-tools`} />
      <meta property="og:site_name" content="Creatop.ai" />
      <meta property="og:image" content={`${baseUrl}/og-image.png`} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content="Free TikTok Tools — Image Editing, Hashtags, Analytics & More" />
      <meta name="twitter:description" content="14 free tools for TikTok creators. AI image editing, hashtag research, analytics, and more." />
      <meta name="twitter:image" content={`${baseUrl}/og-image.png`} />

      <script type="application/ld+json">{JSON.stringify(indexSchema)}</script>
      <script type="application/ld+json">{JSON.stringify(breadcrumbSchema)}</script>
    </Helmet>

    <div className="min-h-screen bg-background pt-20">
      {/* Breadcrumb */}
      <nav className="border-b border-border/40 bg-muted/20" aria-label="Breadcrumb">
        <div className="max-w-6xl mx-auto px-4 py-3">
          <ol className="flex items-center gap-2 text-sm text-muted-foreground">
            <li><Link to="/" className="hover:text-foreground transition-colors">Home</Link></li>
            <li className="text-muted-foreground/50">/</li>
            <li className="text-foreground font-medium">Free Tools</li>
          </ol>
        </div>
      </nav>

      {/* Hero */}
      <header className="max-w-6xl mx-auto px-4 pt-12 pb-8 text-center">
        <h1 className="text-3xl sm:text-4xl font-bold mb-4">
          Free TikTok & Creator Tools
        </h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Everything you need to create, optimize, and analyze your TikTok content — all free, no signup required.
          Built by the team behind Creatop's AI-powered TikTok tools.
        </p>
      </header>

      {/* Image & Video Tools */}
      <section className="max-w-6xl mx-auto px-4 pb-8">
        <h2 className="text-lg font-semibold mb-4 text-muted-foreground uppercase tracking-wide text-xs">
          Image & Video Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FREE_TOOLS_LIST.slice(0, 6).map((slug) => {
            const tool = FREE_TOOLS_SEO[slug];
            if (!tool) return null;
            return (
              <Link
                key={slug}
                to={`/free-tools/${slug}`}
                className="group flex items-start gap-4 p-5 rounded-xl border border-border/50 hover:border-violet-500/30 hover:bg-violet-500/5 transition-all"
              >
                <div className="shrink-0 p-2 rounded-lg bg-violet-500/10 text-violet-600 group-hover:bg-violet-500/20 transition-colors">
                  {TOOL_ICONS[slug]}
                </div>
                <div className="min-w-0">
                  <h3 className="font-medium text-sm mb-1 group-hover:text-violet-600 transition-colors">{tool.h1}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">{tool.intro}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Content & Analytics Tools */}
      <section className="max-w-6xl mx-auto px-4 pb-12">
        <h2 className="text-lg font-semibold mb-4 text-muted-foreground uppercase tracking-wide text-xs">
          Content & Analytics Tools
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {FREE_TOOLS_LIST.slice(6).map((slug) => {
            const tool = FREE_TOOLS_SEO[slug];
            if (!tool) return null;
            return (
              <Link
                key={slug}
                to={`/free-tools/${slug}`}
                className="group flex items-start gap-4 p-5 rounded-xl border border-border/50 hover:border-violet-500/30 hover:bg-violet-500/5 transition-all"
              >
                <div className="shrink-0 p-2 rounded-lg bg-violet-500/10 text-violet-600 group-hover:bg-violet-500/20 transition-colors">
                  {TOOL_ICONS[slug]}
                </div>
                <div className="min-w-0">
                  <h3 className="font-medium text-sm mb-1 group-hover:text-violet-600 transition-colors">{tool.h1}</h3>
                  <p className="text-xs text-muted-foreground line-clamp-2">{tool.intro}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-border/40 bg-gradient-to-r from-violet-500/5 via-purple-500/5 to-pink-500/5">
        <div className="max-w-3xl mx-auto px-4 py-12 text-center">
          <Sparkles className="h-8 w-8 mx-auto mb-3 text-violet-500" />
          <h2 className="text-xl font-semibold mb-3">Ready to supercharge your TikTok content?</h2>
          <p className="text-muted-foreground mb-6">
            Creatop's AI tools generate viral scripts, analyze top-performing videos, and help TikTok Shop teams create content 10x faster.
          </p>
          <Link
            to="/tools"
            className="inline-flex items-center gap-2 px-6 py-3 bg-violet-600 text-white rounded-lg hover:bg-violet-700 transition-colors font-medium"
          >
            Explore AI Tools <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
    <Footer />
  </>
);

export default FreeToolsIndex;
