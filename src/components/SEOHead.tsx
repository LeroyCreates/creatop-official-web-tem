import { Helmet } from "react-helmet-async";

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
  canonical?: string;
  noindex?: boolean;
  ogImage?: string;
  ogType?: string;
  breadcrumbs?: BreadcrumbItem[];
  keywords?: string[];
  article?: ArticleMeta;
  structuredData?: Record<string, unknown>;
}

export const SEOHead = ({
  title,
  description,
  canonical,
  noindex = false,
  ogImage = "https://www.creatop.ai/favicon.png",
  ogType,
  breadcrumbs,
  keywords,
  article,
  structuredData,
}: SEOHeadProps) => {
  const baseUrl = "https://www.creatop.ai";
  const resolvedCanonical = canonical || baseUrl;
  const resolvedOgType = ogType || (article ? "article" : "website");

  const breadcrumbSchema =
    breadcrumbs && breadcrumbs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: breadcrumbs.map((item, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: item.name,
            item: item.url.startsWith("http") ? item.url : `${baseUrl}${item.url}`,
          })),
        }
      : null;

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Creatop.ai",
    url: baseUrl,
    logo: `${baseUrl}/favicon.png`,
    sameAs: ["https://www.creatop.ai"],
  };

  const articleSchema = article
    ? {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: article.title,
        description: article.description,
        author: {
          "@type": "Person",
          name: article.author,
        },
        publisher: {
          "@type": "Organization",
          name: "Creatop.ai",
          logo: {
            "@type": "ImageObject",
            url: `${baseUrl}/favicon.png`,
          },
        },
        image: [ogImage],
        mainEntityOfPage: resolvedCanonical,
        datePublished: article.publishedTime,
        dateModified: article.modifiedTime || article.publishedTime,
        articleSection: article.section,
        keywords: article.tags,
      }
    : null;

  const graph = [organizationSchema, breadcrumbSchema, articleSchema, structuredData].filter(Boolean);

  return (
    <Helmet>
      <html lang="en" />
      <title>{title}</title>
      <meta name="description" content={description} />
      {keywords?.length ? <meta name="keywords" content={keywords.join(", ")} /> : null}
      <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow"} />
      <link rel="canonical" href={resolvedCanonical} />

      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:type" content={resolvedOgType} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:url" content={resolvedCanonical} />
      <meta property="og:site_name" content="Creatop.ai" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {article ? <meta property="article:published_time" content={article.publishedTime} /> : null}
      {article?.modifiedTime ? <meta property="article:modified_time" content={article.modifiedTime} /> : null}
      {article?.section ? <meta property="article:section" content={article.section} /> : null}
      {article?.tags?.map((tag) => (
        <meta key={tag} property="article:tag" content={tag} />
      ))}

      {graph.map((schema, index) => (
        <script key={index} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
};
