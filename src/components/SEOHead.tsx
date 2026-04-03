import { useEffect } from "react";
import { useLanguage, type Language } from "@/contexts/LanguageContext";
import {
  LANG_TO_HTML,
  LANG_TO_HREFLANG,
  LANG_TO_OG_LOCALE,
  LANG_TO_PREFIX,
  DEFAULT_LANGUAGE,
  isRTL,
} from "@/utils/i18n";

interface BreadcrumbItem {
  name: string;
  url: string;
}

interface ArticleMeta {
  title: string;
  description: string;
  publishedTime: string;
  modifiedTime?: string;
  author: string;
  section?: string;
  tags?: string[];
}

interface SEOHeadProps {
  title: string;
  description: string;
  /** The canonical path WITHOUT language prefix, e.g. "/free-tools/background-remover" */
  canonical?: string;
  noindex?: boolean;
  ogImage?: string;
  ogType?: string;
  breadcrumbs?: BreadcrumbItem[];
  keywords?: string[];
  article?: ArticleMeta;
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

const BASE_URL = "https://www.creatop.ai";
const SEO_TAG_MARKER = "data-seo";

const ALL_LANGUAGES: Language[] = [
  "en", "zh-CN", "id", "fr", "ja", "es", "de", "pt", "ru", "ar",
];

function buildLangUrl(path: string, lang: Language): string {
  // Strip BASE_URL if caller passed a full URL instead of a path
  let p = path.startsWith(BASE_URL) ? path.slice(BASE_URL.length) : path;
  if (!p || p === "/") p = "";
  if (lang === DEFAULT_LANGUAGE) return `${BASE_URL}${p || "/"}`;
  return `${BASE_URL}/${LANG_TO_PREFIX[lang]}${p}`;
}

/** Remove all previously injected SEO tags */
function clearSeoTags() {
  document.querySelectorAll(`[${SEO_TAG_MARKER}]`).forEach((el) => el.remove());
}

function setOrCreateMeta(name: string, content: string, isProperty = false) {
  const attr = isProperty ? "property" : "name";
  let el = document.querySelector(`meta[${attr}="${name}"]`) as HTMLMetaElement | null;
  if (el && !el.hasAttribute(SEO_TAG_MARKER)) {
    // Existing tag from index.html — update content and mark it
    el.content = content;
    el.setAttribute(SEO_TAG_MARKER, "true");
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, name);
    el.setAttribute(SEO_TAG_MARKER, "true");
    document.head.appendChild(el);
  }
  el.content = content;
}

function setOrCreateLink(rel: string, href: string, extraAttrs?: Record<string, string>) {
  // For hreflang links, match by both rel and hreflang
  const hreflang = extraAttrs?.hreflang || extraAttrs?.hrefLang;
  let selector = `link[rel="${rel}"]`;
  if (hreflang) selector += `[hreflang="${hreflang}"]`;

  let el = document.querySelector(selector) as HTMLLinkElement | null;
  if (el && !el.hasAttribute(SEO_TAG_MARKER)) {
    el.href = href;
    el.setAttribute(SEO_TAG_MARKER, "true");
    if (extraAttrs) Object.entries(extraAttrs).forEach(([k, v]) => el!.setAttribute(k, v));
    return;
  }
  if (!el) {
    el = document.createElement("link");
    el.rel = rel;
    el.setAttribute(SEO_TAG_MARKER, "true");
    document.head.appendChild(el);
  }
  el.href = href;
  if (extraAttrs) Object.entries(extraAttrs).forEach(([k, v]) => el!.setAttribute(k, v));
}

function injectJsonLd(id: string, data: Record<string, unknown>) {
  let el = document.getElementById(id) as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement("script");
    el.id = id;
    el.type = "application/ld+json";
    el.setAttribute(SEO_TAG_MARKER, "true");
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

export const SEOHead = ({
  title,
  description,
  canonical,
  noindex = false,
  ogImage = `${BASE_URL}/favicon.png`,
  ogType,
  breadcrumbs,
  keywords,
  article,
  structuredData,
}: SEOHeadProps) => {
  const { language } = useLanguage();

  useEffect(() => {
    const canonicalPath = canonical || "/";
    const resolvedCanonical = buildLangUrl(canonicalPath, language);
    const resolvedOgType = ogType || (article ? "article" : "website");
    const htmlLang = LANG_TO_HTML[language];
    const htmlDir = isRTL(language) ? "rtl" : "ltr";
    const ogLocale = LANG_TO_OG_LOCALE[language];

    // --- HTML attributes ---
    document.documentElement.lang = htmlLang;
    document.documentElement.dir = htmlDir;

    // --- Title ---
    document.title = title;

    // --- Meta tags ---
    setOrCreateMeta("description", description);
    if (keywords?.length) setOrCreateMeta("keywords", keywords.join(", "));
    setOrCreateMeta("robots", noindex ? "noindex, nofollow" : "index, follow");

    // --- Canonical ---
    setOrCreateLink("canonical", resolvedCanonical);

    // --- Hreflang alternate links ---
    // Clear old hreflang tags first
    document.querySelectorAll(`link[rel="alternate"][hreflang][${SEO_TAG_MARKER}]`).forEach(el => el.remove());
    ALL_LANGUAGES.forEach((lang) => {
      setOrCreateLink("alternate", buildLangUrl(canonicalPath, lang), {
        hreflang: LANG_TO_HREFLANG[lang],
      });
    });
    setOrCreateLink("alternate", buildLangUrl(canonicalPath, DEFAULT_LANGUAGE), {
      hreflang: "x-default",
    });

    // --- Open Graph ---
    setOrCreateMeta("og:title", title, true);
    setOrCreateMeta("og:description", description, true);
    setOrCreateMeta("og:type", resolvedOgType, true);
    setOrCreateMeta("og:image", ogImage, true);
    setOrCreateMeta("og:url", resolvedCanonical, true);
    setOrCreateMeta("og:site_name", "Creatop.ai", true);
    setOrCreateMeta("og:locale", ogLocale, true);

    // --- Twitter Card ---
    setOrCreateMeta("twitter:card", "summary_large_image");
    setOrCreateMeta("twitter:title", title);
    setOrCreateMeta("twitter:description", description);
    setOrCreateMeta("twitter:image", ogImage);

    // --- Article meta ---
    if (article) {
      setOrCreateMeta("article:published_time", article.publishedTime, true);
      if (article.modifiedTime) setOrCreateMeta("article:modified_time", article.modifiedTime, true);
      if (article.section) setOrCreateMeta("article:section", article.section, true);
    }

    // --- Structured data ---
    const orgSchema = {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "Creatop.ai",
      url: BASE_URL,
      logo: `${BASE_URL}/favicon.png`,
      sameAs: ["https://www.creatop.ai"],
    };
    injectJsonLd("seo-org-schema", orgSchema);

    if (breadcrumbs?.length) {
      injectJsonLd("seo-breadcrumb-schema", {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbs.map((item, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: item.name,
          item: item.url.startsWith("http") ? item.url : `${BASE_URL}${item.url}`,
        })),
      });
    }

    if (article) {
      injectJsonLd("seo-article-schema", {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: article.title,
        description: article.description,
        inLanguage: htmlLang,
        author: { "@type": "Person", name: article.author },
        publisher: {
          "@type": "Organization",
          name: "Creatop.ai",
          logo: { "@type": "ImageObject", url: `${BASE_URL}/favicon.png` },
        },
        image: [ogImage],
        mainEntityOfPage: resolvedCanonical,
        datePublished: article.publishedTime,
        dateModified: article.modifiedTime || article.publishedTime,
        articleSection: article.section,
        keywords: article.tags,
      });
    }

    // Clear old custom schemas
    document.querySelectorAll(`script[id^="seo-custom-schema"][${SEO_TAG_MARKER}]`).forEach(el => el.remove());
    if (structuredData) {
      const schemas = Array.isArray(structuredData) ? structuredData : [structuredData];
      schemas.forEach((schema, i) => {
        injectJsonLd(`seo-custom-schema-${i}`, schema);
      });
    }
  }, [title, description, canonical, noindex, ogImage, ogType, breadcrumbs, keywords, article, structuredData, language]);

  return null; // No JSX — all side effects via DOM
};
