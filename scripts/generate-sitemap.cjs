/**
 * Multi-language sitemap generator for Creatop.ai
 *
 * Generates sitemap.xml with hreflang alternate links for all supported languages.
 * Run: node scripts/generate-sitemap.cjs
 * Integrated into build: "build" script in package.json
 */

const fs = require("fs");
const path = require("path");

const BASE_URL = "https://www.creatop.ai";
const TODAY = new Date().toISOString().split("T")[0];

// Language prefixes (en = default, no prefix)
const LANGUAGES = [
  { code: "en", prefix: "", hreflang: "en" },
  { code: "zh-CN", prefix: "/zh", hreflang: "zh-Hans" },
  { code: "id", prefix: "/id", hreflang: "id" },
  { code: "fr", prefix: "/fr", hreflang: "fr" },
  { code: "ja", prefix: "/ja", hreflang: "ja" },
  { code: "es", prefix: "/es", hreflang: "es" },
  { code: "de", prefix: "/de", hreflang: "de" },
  { code: "pt", prefix: "/pt", hreflang: "pt" },
  { code: "ru", prefix: "/ru", hreflang: "ru" },
  { code: "ar", prefix: "/ar", hreflang: "ar" },
];

// Static routes with priority and changefreq
const STATIC_ROUTES = [
  { path: "/", priority: "1.0", changefreq: "weekly" },
  { path: "/tools", priority: "0.9", changefreq: "monthly" },
  { path: "/free-tools", priority: "0.95", changefreq: "weekly" },
  { path: "/free-tools/background-remover", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/image-compressor", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/watermark-remover", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/thumbnail-maker", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/color-palette-generator", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/video-to-gif", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/character-counter", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/hashtag-generator", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/username-generator", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/best-time-to-post", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/engagement-calculator", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/script-timer", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/utm-builder", priority: "0.85", changefreq: "monthly" },
  { path: "/free-tools/banned-words-checker", priority: "0.85", changefreq: "monthly" },
  { path: "/resources", priority: "0.9", changefreq: "weekly" },
  { path: "/resources/blog", priority: "0.9", changefreq: "weekly" },
  { path: "/resources/guides", priority: "0.9", changefreq: "weekly" },
  { path: "/resources/templates", priority: "0.85", changefreq: "weekly" },
  { path: "/resources/compare", priority: "0.8", changefreq: "monthly" },
  { path: "/resources/examples", priority: "0.8", changefreq: "monthly" },
  { path: "/referral", priority: "0.6", changefreq: "monthly" },
  { path: "/privacy", priority: "0.3", changefreq: "yearly" },
];

/**
 * Try to read content slugs from the content library for dynamic routes.
 * Falls back to empty array if the file can't be parsed.
 */
function getContentSlugs() {
  const slugs = [];
  try {
    const contentDir = path.join(__dirname, "..", "src", "content");
    const libraryFile = path.join(contentDir, "content-library.ts");
    if (fs.existsSync(libraryFile)) {
      const content = fs.readFileSync(libraryFile, "utf-8");
      // Extract slug values from TypeScript objects
      const slugRegex = /slug:\s*["']([^"']+)["']/g;
      const collectionRegex = /collection:\s*["']([^"']+)["']/g;
      const allSlugs = [];
      const allCollections = [];
      let match;
      while ((match = slugRegex.exec(content)) !== null) allSlugs.push(match[1]);
      while ((match = collectionRegex.exec(content)) !== null) allCollections.push(match[1]);
      for (let i = 0; i < allSlugs.length; i++) {
        const collection = allCollections[i] || "blog";
        slugs.push({ path: `/resources/${collection}/${allSlugs[i]}`, priority: "0.8", changefreq: "monthly" });
      }
    }

    // Also check auto-articles directory
    const autoDir = path.join(contentDir, "auto-articles");
    if (fs.existsSync(autoDir)) {
      const files = fs.readdirSync(autoDir).filter(f => f.endsWith(".ts") && f !== "index.ts");
      for (const file of files) {
        const fileContent = fs.readFileSync(path.join(autoDir, file), "utf-8");
        const slugMatch = fileContent.match(/slug:\s*["']([^"']+)["']/);
        const collMatch = fileContent.match(/collection:\s*["']([^"']+)["']/);
        if (slugMatch) {
          const collection = collMatch ? collMatch[1] : "blog";
          slugs.push({ path: `/resources/${collection}/${slugMatch[1]}`, priority: "0.8", changefreq: "monthly" });
        }
      }
    }
  } catch (e) {
    console.warn("Warning: Could not parse content slugs:", e.message);
  }
  return slugs;
}

function buildHreflangLinks(routePath) {
  return LANGUAGES.map((lang) => {
    const url = routePath === "/"
      ? `${BASE_URL}${lang.prefix || "/"}`
      : `${BASE_URL}${lang.prefix}${routePath}`;
    return `      <xhtml:link rel="alternate" hreflang="${lang.hreflang}" href="${url}" />`;
  }).concat([
    `      <xhtml:link rel="alternate" hreflang="x-default" href="${BASE_URL}${routePath === "/" ? "/" : routePath}" />`,
  ]).join("\n");
}

function buildUrlEntry(lang, route) {
  const fullPath = route.path === "/"
    ? `${BASE_URL}${lang.prefix || "/"}`
    : `${BASE_URL}${lang.prefix}${route.path}`;

  return `  <url>
    <loc>${fullPath}</loc>
    <lastmod>${TODAY}</lastmod>
    <changefreq>${route.changefreq}</changefreq>
    <priority>${route.priority}</priority>
${buildHreflangLinks(route.path)}
  </url>`;
}

function generate() {
  const contentRoutes = getContentSlugs();
  const allRoutes = [...STATIC_ROUTES, ...contentRoutes];

  // Deduplicate by path
  const seen = new Set();
  const uniqueRoutes = allRoutes.filter(r => {
    if (seen.has(r.path)) return false;
    seen.add(r.path);
    return true;
  });

  const entries = [];
  for (const lang of LANGUAGES) {
    for (const route of uniqueRoutes) {
      entries.push(buildUrlEntry(lang, route));
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
  xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join("\n")}
</urlset>
`;

  const outPath = path.join(__dirname, "..", "public", "sitemap.xml");
  fs.writeFileSync(outPath, xml, "utf-8");
  console.log(`Sitemap generated: ${uniqueRoutes.length} routes × ${LANGUAGES.length} languages = ${entries.length} URLs`);
  console.log(`Written to: ${outPath}`);
}

generate();
