import fs from "node:fs";
import path from "node:path";

const repoRoot = process.cwd();
const sourceDirs = [
  "/Users/leroy-admin/Desktop/Company/Projects/Openclaw/content/creatop-blog-drafts/2026-03-10",
  "/Users/leroy-admin/Desktop/Company/Projects/Openclaw/content/creatop-blog-drafts/2026-03-10-batch-2",
];

const outputFile = path.join(repoRoot, "src/content/content-library.ts");
const sitemapFile = path.join(repoRoot, "public/sitemap.xml");
const robotsFile = path.join(repoRoot, "public/robots.txt");

const FEATURED_SLUGS = new Set([
  "how-to-write-tiktok-shop-scripts-that-convert-in-2026",
  "tiktok-shop-script-template-for-sellers-creators-and-ugc-teams",
  "best-tiktok-hooks-for-product-videos-in-2026",
  "ugc-ad-script-framework-for-product-videos-in-2026",
  "the-operator-era-of-tiktok-shop-what-sellers-should-change-in-2026",
  "the-ai-assisted-creative-ops-system-for-tiktok-shop-brands",
  "the-first-three-seconds-framework-for-tiktok-shop-creative-teams",
  "tiktok-shop-creator-brief-template-for-faster-ugc-production",
]);

const COLLECTION_LABELS = {
  blog: "Blog",
  guides: "Guides",
  templates: "Templates",
};

function escapeTsTemplate(value) {
  return value.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${");
}

function stripQuotes(value = "") {
  return value.replace(/^['\"]|['\"]$/g, "").trim();
}

function parseFrontmatter(raw) {
  const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) {
    return { data: {}, body: raw.trim() };
  }

  const [, frontmatter, body] = match;
  const lines = frontmatter.split(/\r?\n/);
  const data = {};
  let currentArrayKey = null;

  for (const line of lines) {
    if (!line.trim()) continue;

    const arrayItem = line.match(/^\s*-\s*(.+)$/);
    if (arrayItem && currentArrayKey) {
      data[currentArrayKey].push(stripQuotes(arrayItem[1]));
      continue;
    }

    const keyValue = line.match(/^([a-zA-Z0-9_]+):\s*(.*)$/);
    if (!keyValue) continue;

    const [, key, rawValue] = keyValue;
    if (!rawValue.trim()) {
      currentArrayKey = key;
      data[key] = [];
      continue;
    }

    currentArrayKey = null;
    data[key] = stripQuotes(rawValue);
  }

  return { data, body: body.trim() };
}

function listMarkdownFiles(dir) {
  return fs
    .readdirSync(dir)
    .filter(
      (file) =>
        file.endsWith(".md") &&
        !["README.md", "PUBLISHING-PLAN.md", "CONTENT-MAP.md"].includes(file)
    )
    .map((file) => path.join(dir, file))
    .sort();
}

function getCollectionFromUrl(url = "") {
  if (url.startsWith("/guides/")) return "guides";
  if (url.startsWith("/templates/")) return "templates";
  return "blog";
}

function normalizeRecommendedUrl(url = "", slug = "") {
  const fallback = `/blog/${slug}`;
  if (!url) return fallback;

  const normalized = url.startsWith("/") ? url : `/${url}`;
  if (normalized.startsWith("/blog/") || normalized.startsWith("/guides/") || normalized.startsWith("/templates/")) {
    return normalized;
  }

  // Keep blog collection URLs route-safe when draft metadata uses custom buckets
  if (normalized.startsWith("/playbooks/") || normalized.startsWith("/checklists/")) {
    return fallback;
  }

  return normalized;
}

function getExcerpt(body) {
  const paragraphs = body
    .split(/\n\s*\n/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .filter((chunk) => !chunk.startsWith("#") && !chunk.startsWith("```") && !chunk.startsWith("- "));

  const excerpt = paragraphs[0] || "";
  return excerpt.replace(/\s+/g, " ").trim();
}

function getReadTime(body) {
  const words = body.replace(/```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length;
  return `${Math.max(4, Math.round(words / 220))} min read`;
}

function getTopicTags(item) {
  const tags = new Set();
  if (item.primaryKeyword) tags.add(item.primaryKeyword);
  for (const keyword of item.secondaryKeywords || []) {
    tags.add(keyword);
  }
  if (item.collection === "blog") tags.add("TikTok Shop");
  if (item.collection === "guides") tags.add("Creative Systems");
  if (item.collection === "templates") tags.add("Templates");
  return Array.from(tags).slice(0, 4);
}

const rawItems = sourceDirs.flatMap((dir) => listMarkdownFiles(dir));
const baseDate = new Date("2026-03-10T08:00:00.000Z");

const items = rawItems.map((filePath, index) => {
  const raw = fs.readFileSync(filePath, "utf8");
  const { data, body } = parseFrontmatter(raw);
  const normalizedBody = body.replace(/^#\s+.+?\n\n/, "").trim();
  const fallbackSlug = data.slug || path.basename(filePath, ".md");
  const recommendedUrl = normalizeRecommendedUrl(data.recommended_url, fallbackSlug);
  const collection = getCollectionFromUrl(recommendedUrl);
  const publishedAt = new Date(baseDate.getTime() - index * 86400000).toISOString();
  const image = collection === "templates"
    ? "/favicon.png"
    : collection === "guides"
      ? "/placeholder.svg"
      : "/favicon.png";

  const fallbackTitle = (data.title || fallbackSlug)
    .replace(/-/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

  const item = {
    title: fallbackTitle,
    slug: fallbackSlug,
    metaTitle: data.meta_title || fallbackTitle,
    metaDescription: data.meta_description || getExcerpt(normalizedBody),
    primaryKeyword: data.primary_keyword || "Creatop.ai",
    secondaryKeywords: Array.isArray(data.secondary_keywords) ? data.secondary_keywords : [],
    recommendedUrl,
    collection,
    collectionLabel: COLLECTION_LABELS[collection],
    excerpt: getExcerpt(normalizedBody),
    body: normalizedBody,
    readTime: getReadTime(normalizedBody),
    publishedAt,
    updatedAt: publishedAt,
    author: "Creatop Editorial",
    featured: FEATURED_SLUGS.has(data.slug),
    image,
  };

  return {
    ...item,
    tags: getTopicTags(item),
  };
});

items.sort((a, b) => Number(b.featured) - Number(a.featured) || a.collection.localeCompare(b.collection) || a.title.localeCompare(b.title));

const content = `import type { ContentItem } from "@/content/types";\n\nexport const contentLibrary: ContentItem[] = [\n${items
  .map(
    (item) => `  {\n    title: ${JSON.stringify(item.title)},\n    slug: ${JSON.stringify(item.slug)},\n    metaTitle: ${JSON.stringify(item.metaTitle)},\n    metaDescription: ${JSON.stringify(item.metaDescription)},\n    primaryKeyword: ${JSON.stringify(item.primaryKeyword)},\n    secondaryKeywords: ${JSON.stringify(item.secondaryKeywords)},\n    recommendedUrl: ${JSON.stringify(item.recommendedUrl)},\n    collection: ${JSON.stringify(item.collection)},\n    collectionLabel: ${JSON.stringify(item.collectionLabel)},\n    excerpt: ${JSON.stringify(item.excerpt)},\n    body: \`${escapeTsTemplate(item.body)}\`,\n    readTime: ${JSON.stringify(item.readTime)},\n    publishedAt: ${JSON.stringify(item.publishedAt)},\n    updatedAt: ${JSON.stringify(item.updatedAt)},\n    author: ${JSON.stringify(item.author)},\n    featured: ${item.featured},\n    image: ${JSON.stringify(item.image)},\n    tags: ${JSON.stringify(item.tags)},\n  },`
  )
  .join("\n")}\n];\n`;

fs.mkdirSync(path.dirname(outputFile), { recursive: true });
fs.writeFileSync(outputFile, content);

const routes = items.map((item) => item.recommendedUrl);
const staticRoutes = ["/", "/blog", "/guides", "/templates", "/resources", "/privacy"];
const allRoutes = [...staticRoutes, ...routes];
const today = "2026-03-10";

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${allRoutes
  .map((route) => `  <url>\n    <loc>https://www.creatop.ai${route}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${route === "/" ? "weekly" : "monthly"}</changefreq>\n    <priority>${route === "/" ? "1.0" : route === "/resources" ? "0.95" : route === "/blog" || route === "/guides" || route === "/templates" ? "0.9" : "0.8"}</priority>\n  </url>`)
  .join("\n")}\n</urlset>\n`;

fs.writeFileSync(sitemapFile, sitemap);
fs.writeFileSync(
  robotsFile,
  `# Creatop.ai\nUser-agent: *\nAllow: /\nDisallow: /pay-msg/payment-success\nDisallow: /pay-msg/payment-cancel\n\nSitemap: https://www.creatop.ai/sitemap.xml\n`
);

console.log(`Generated ${items.length} content items.`);
