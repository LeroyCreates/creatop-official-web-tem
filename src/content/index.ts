import { contentLibrary } from "@/content/content-library";
import { autoArticles } from "@/content/auto-articles";
import type { ContentCollection, ContentItem } from "@/content/types";

export const allContent = [...contentLibrary, ...autoArticles]
  .filter((item): item is ContentItem => item != null)
  .sort(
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
    title: "TikTok Shop Blog – Scripts, Hooks & Creator Strategy | Creatop",
    description:
      "Operator-grade TikTok Shop strategy articles: hooks, UGC scripts, creator briefs, product positioning, and short-form content systems. Updated weekly for sellers, affiliates & growth teams.",
    eyebrow: "Editorial",
    heroTitle: "TikTok Shop strategy for teams that need output, not theory.",
    heroDescription:
      "Read battle-tested perspectives on hooks, scripts, creative systems, product positioning, and content operations.",
  },
  guides: {
    title: "Free TikTok Shop Guides – Scripting, QA & Creative Playbooks | Creatop",
    description:
      "Step-by-step playbooks for TikTok Shop scripting, QA workflows, creative testing loops, and repeatable operator processes. Free guides for sellers, creators, and affiliates.",
    eyebrow: "Guides",
    heroTitle: "Build repeatable creative systems, not one-off lucky videos.",
    heroDescription:
      "Use structured guides to move faster across scripting, editing, QA, and testing inside your TikTok Shop workflow.",
  },
  templates: {
    title: "Free TikTok Shop Templates – Scripts, Creator Briefs & Hooks | Creatop",
    description:
      "Download free TikTok Shop script templates, creator brief frameworks, hook formulas, review scripts, and promo messaging starters. Copy, adapt, and ship faster.",
    eyebrow: "Templates",
    heroTitle: "Steal the structure. Keep your own voice.",
    heroDescription:
      "Browse templates your team can adapt for creators, affiliates, UGC editors, and growth operators without starting from zero.",
  },
  compare: {
    title: "Creatop Comparisons",
    description:
      "Compare Creatop with generic AI tools, manual workflows, and alternative TikTok Shop scripting approaches.",
    eyebrow: "Compare",
    heroTitle: "Compare the fastest path to better TikTok Shop scripts.",
    heroDescription:
      "See how Creatop stacks up against generic AI writers, manual scripting workflows, and fragmented research setups.",
  },
  examples: {
    title: "Creatop Examples",
    description:
      "Real script examples, hook breakdowns, and reusable TikTok Shop creative patterns you can adapt quickly.",
    eyebrow: "Examples",
    heroTitle: "Examples you can adapt, not just admire.",
    heroDescription:
      "Study real hooks, proof blocks, and script structures you can reuse across products, offers, and categories.",
  },
};

export function getContentByCollection(collection: ContentCollection) {
  return allContent.filter((item) => item.collection === collection);
}

export function getContentBySlug(collection: ContentCollection, slug: string) {
  return allContent.find((item) => item.collection === collection && item.slug === slug);
}

export function getContentBySlugAnyCollection(slug: string) {
  return allContent.find((item) => item.slug === slug);
}

export function getContentByRecommendedUrl(url: string) {
  return allContent.find((item) => item.recommendedUrl === url);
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

  const collectionPathPriority: Record<ContentCollection, ContentCollection[]> = {
    blog: ["guides", "compare", "templates", "examples", "blog"],
    guides: ["templates", "examples", "compare", "blog", "guides"],
    templates: ["examples", "guides", "compare", "blog", "templates"],
    compare: ["guides", "templates", "examples", "blog", "compare"],
    examples: ["templates", "guides", "compare", "blog", "examples"],
  };

  const collectionRank = (candidate: ContentItem) => {
    const order = collectionPathPriority[item.collection];
    const index = order.indexOf(candidate.collection);
    return index === -1 ? 999 : index;
  };

  return allContent
    .filter((candidate) => candidate.slug !== item.slug)
    .sort((a, b) => {
      const tagDiff = sharedTagScore(b) - sharedTagScore(a);
      const collectionDiff = collectionRank(a) - collectionRank(b);
      const sameCollectionDiff = Number(b.collection === item.collection) - Number(a.collection === item.collection);
      const featuredDiff = Number(b.featured) - Number(a.featured);
      const dateDiff = new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
      return tagDiff || collectionDiff || featuredDiff || sameCollectionDiff || dateDiff;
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
