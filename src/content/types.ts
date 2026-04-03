import type { Language } from "@/contexts/LanguageContext";

export type ContentCollection = "blog" | "guides" | "templates" | "compare" | "examples";

export interface ContentItem {
  title: string;
  slug: string;
  metaTitle: string;
  metaDescription: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  recommendedUrl: string;
  collection: ContentCollection;
  collectionLabel: string;
  excerpt: string;
  body: string;
  readTime: string;
  publishedAt: string;
  updatedAt: string;
  author: string;
  featured: boolean;
  image: string;
  tags: string[];
  intent?: "editorial" | "guide" | "template" | "compare" | "example";
  ctaLabel?: string;
  ctaHref?: string;
  /** Content language. Defaults to "en" if omitted (backward compatible). */
  language?: Language;
}
