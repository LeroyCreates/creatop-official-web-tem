#!/usr/bin/env node
/**
 * IndexNow URL Submission Script
 *
 * Submits all important URLs to Bing, Yandex, and other IndexNow-compatible
 * search engines for instant indexing. Run after every deployment.
 *
 * Usage:
 *   node scripts/indexnow-submit.js              # submit all URLs
 *   node scripts/indexnow-submit.js --free-tools  # submit only free tool URLs
 *   node scripts/indexnow-submit.js --changed URL1 URL2  # submit specific URLs
 *
 * IndexNow API docs: https://www.indexnow.org/documentation
 */

const https = require("https");

const HOST = "www.creatop.ai";
const KEY = "77e2715695c3409ba6a26866d840ce92";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;

// ── All indexable URLs ──────────────────────────────────────────────

const CORE_URLS = [
  "/",
  "/tools",
  "/resources",
  "/blog",
  "/guides",
  "/templates",
  "/compare",
  "/examples",
  "/privacy",
];

const FREE_TOOL_URLS = [
  "/free-tools",
  "/free-tools/background-remover",
  "/free-tools/image-compressor",
  "/free-tools/watermark-remover",
  "/free-tools/thumbnail-maker",
  "/free-tools/color-palette-generator",
  "/free-tools/video-to-gif",
  "/free-tools/character-counter",
  "/free-tools/hashtag-generator",
  "/free-tools/username-generator",
  "/free-tools/best-time-to-post",
  "/free-tools/engagement-calculator",
  "/free-tools/script-timer",
  "/free-tools/utm-builder",
  "/free-tools/banned-words-checker",
];

// ── Parse CLI args ──────────────────────────────────────────────────

function getUrlsToSubmit() {
  const args = process.argv.slice(2);

  if (args[0] === "--free-tools") {
    return FREE_TOOL_URLS;
  }

  if (args[0] === "--changed") {
    // Submit specific paths passed as arguments
    return args.slice(1).map((u) => (u.startsWith("/") ? u : `/${u}`));
  }

  // Default: submit everything
  return [...CORE_URLS, ...FREE_TOOL_URLS];
}

// ── IndexNow submission ─────────────────────────────────────────────

/**
 * Submit URLs to a single IndexNow endpoint.
 * The API accepts up to 10,000 URLs per request.
 */
function submitToEndpoint(endpoint, urlList) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify({
      host: HOST,
      key: KEY,
      keyLocation: KEY_LOCATION,
      urlList: urlList.map((path) => `https://${HOST}${path}`),
    });

    const url = new URL(endpoint);
    const options = {
      hostname: url.hostname,
      port: 443,
      path: url.pathname,
      method: "POST",
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Length": Buffer.byteLength(payload),
      },
      timeout: 10000,
    };

    const req = https.request(options, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => {
        resolve({
          endpoint: url.hostname,
          status: res.statusCode,
          body: body || "(empty)",
        });
      });
    });

    req.on("error", (err) => {
      resolve({
        endpoint: url.hostname,
        status: "ERROR",
        body: err.message,
      });
    });

    req.on("timeout", () => {
      req.destroy();
      resolve({
        endpoint: url.hostname,
        status: "TIMEOUT",
        body: "Request timed out after 10s",
      });
    });

    req.write(payload);
    req.end();
  });
}

// IndexNow-compatible endpoints (Bing, Yandex, Seznam, Naver)
const ENDPOINTS = [
  "https://api.indexnow.org/indexnow",
  "https://www.bing.com/indexnow",
  "https://yandex.com/indexnow",
];

async function main() {
  const urls = getUrlsToSubmit();

  if (urls.length === 0) {
    console.log("No URLs to submit.");
    process.exit(0);
  }

  console.log(`\n  IndexNow URL Submission`);
  console.log(`  Host: ${HOST}`);
  console.log(`  Key:  ${KEY}`);
  console.log(`  URLs: ${urls.length}\n`);

  urls.forEach((u) => console.log(`    ${u}`));
  console.log("");

  // Submit to all endpoints in parallel
  const results = await Promise.all(
    ENDPOINTS.map((ep) => submitToEndpoint(ep, urls))
  );

  console.log("  Results:");
  results.forEach((r) => {
    const icon =
      r.status === 200 || r.status === 202
        ? "\u2705"
        : r.status === "ERROR" || r.status === "TIMEOUT"
        ? "\u274c"
        : "\u26a0\ufe0f";
    console.log(`    ${icon} ${r.endpoint}: ${r.status} ${r.body}`);
  });

  const success = results.filter(
    (r) => r.status === 200 || r.status === 202
  ).length;
  console.log(
    `\n  ${success}/${results.length} endpoints accepted the submission.\n`
  );

  // Exit with error if no endpoint accepted
  if (success === 0) {
    process.exit(1);
  }
}

main();
