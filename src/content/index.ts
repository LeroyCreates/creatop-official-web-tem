import { contentLibrary } from "@/content/content-library";
import type { ContentCollection, ContentItem } from "@/content/types";

export const allContent = [...contentLibrary].sort(
  (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
);

export const collectionMeta: Record<
  ContentCollection,
  {
    title: string;
    description: string;
    eyebrow: string;
    heroTitle: string;
    heroDescription: string;
  }
> = {
  blog: {
    title: "Creatop Blog",
    description:
      "Operator-grade TikTok Shop, UGC, and short-form strategy articles for sellers, creators, affiliates, and growth teams.",
    eyebrow: "Editorial",
    heroTitle: "TikTok Shop strategy for teams that need output, not theory.",
    heroDescription:
      "Read battle-tested perspectives on hooks, scripts, creative systems, product positioning, and content operations.",
  },
  guides: {
    title: "Creatop Guides",
    description:
      "Practical playbooks for building repeatable TikTok Shop creative systems, QA workflows, testing loops, and operator processes.",
    eyebrow: "Guides",
    heroTitle: "Build repeatable creative systems, not one-off lucky videos.",
    heroDescription:
      "Use structured guides to move faster across scripting, editing, QA, and testing inside your TikTok Shop workflow.",
  },
  templates: {
    title: "Creatop Templates",
    description:
      "Templates, frameworks, and reusable starting points for TikTok Shop scripts, creator briefs, hooks, reviews, and promo messaging.",
    eyebrow: "Templates",
    heroTitle: "Steal the structure. Keep your own voice.",
    heroDescription:
      "Browse templates your team can adapt for creators, affiliates, UGC editors, and growth operators without starting from zero.",
  },
  compare: {
    title: "Creatop Comparisons",
    description: "Side-by-side comparisons of tools, workflows, and approaches for TikTok Shop content operations.",
    eyebrow: "Compare",
    heroTitle: "Know exactly which tool or workflow fits your team.",
    heroDescription: "Evaluate options with structured breakdowns so you pick the right stack without guessing.",
  },
  examples: {
    title: "Creatop Examples",
    description: "Real-world scripts, hooks, CTAs, and creative breakdowns you can study and adapt for your own TikTok Shop content.",
    eyebrow: "Examples",
    heroTitle: "See what works — then make it yours.",
    heroDescription: "Browse real creative examples across categories, hooks, and formats to shortcut your next winning video.",
  },
};

export function getContentByCollection(collection: ContentCollection) {
  return allContent.filter((item) => item.collection === collection);
}

export function getContentBySlug(collection: ContentCollection, slug: string) {
  return allContent.find((item) => item.collection === collection && item.slug === slug);
}

export function getFeaturedContent(collection?: ContentCollection, limit = 6) {
  const source = collection ? getContentByCollection(collection) : allContent;
  return source.filter((item) => item.featured).slice(0, limit);
}

export function getRecentContent(limit = 6) {
  return allContent.slice(0, limit);
}

export function getRelatedContent(item: ContentItem, limit = 3) {
  const sharedTagScore = (candidate: ContentItem) =>
    candidate.tags.filter((tag) => item.tags.includes(tag)).length;

  return allContent
    .filter((candidate) => candidate.slug !== item.slug)
    .sort((a, b) => {
      const sameCollection = Number(b.collection === item.collection) - Number(a.collection === item.collection);
      const tagDiff = sharedTagScore(b) - sharedTagScore(a);
      const dateDiff = new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      return sameCollection || tagDiff || dateDiff;
    })
    .slice(0, limit);
}

export function getCollectionCounts() {
  return {
    blog: getContentByCollection("blog").length,
    guides: getContentByCollection("guides").length,
    templates: getContentByCollection("templates").length,
    compare: getContentByCollection("compare").length,
    examples: getContentByCollection("examples").length,
    total: allContent.length,
  };
}
