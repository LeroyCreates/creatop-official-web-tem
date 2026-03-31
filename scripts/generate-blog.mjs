import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import https from 'https';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const API_KEY = process.env.OPENAI_API_KEY;
const BLOG_TOPICS_PATH = path.join(__dirname, 'blog-topics.json');
const AUTO_ARTICLES_DIR = path.join(__dirname, '..', 'src', 'content', 'auto-articles');

if (!API_KEY) {
  console.error('Error: OPENAI_API_KEY environment variable is not set');
  process.exit(1);
}

function slugify(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function calculateReadTime(text) {
  const wordsPerMinute = 200;
  const words = text.split(/\s+/).length;
  const minutes = Math.ceil(words / wordsPerMinute);
  return `${minutes} min read`;
}

function getAllPublishedSlugs() {
  if (!fs.existsSync(AUTO_ARTICLES_DIR)) {
    return new Set();
  }

  const files = fs.readdirSync(AUTO_ARTICLES_DIR);
  const slugs = new Set();

  files.forEach(file => {
    if (file.endsWith('.ts') && file !== 'index.ts') {
      const slug = file.replace('.ts', '');
      slugs.add(slug);
    }
  });

  return slugs;
}

function findUnpublishedTopic(topics, publishedSlugs) {
  for (const topic of topics) {
    const slug = slugify(topic.title);
    if (!publishedSlugs.has(slug)) {
      return topic;
    }
  }
  return null;
}

function makeOpenAIRequest(messages) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: 'gpt-4o-mini',
      messages,
      temperature: 0.7,
      max_tokens: 3000,
    });

    const options = {
      hostname: 'api.openai.com',
      port: 443,
      path: '/v1/chat/completions',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
        'Authorization': `Bearer ${API_KEY}`,
      },
    };

    const req = https.request(options, (res) => {
      let data = '';

      res.on('data', (chunk) => {
        data += chunk;
      });

      res.on('end', () => {
        if (res.statusCode !== 200) {
          reject(new Error(`OpenAI API error (${res.statusCode}): ${data}`));
          return;
        }

        try {
          const response = JSON.parse(data);
          if (response.error) {
            reject(new Error(`OpenAI API error: ${response.error.message}`));
          } else {
            resolve(response.choices[0].message.content);
          }
        } catch (e) {
          reject(new Error(`Failed to parse OpenAI response: ${e.message}`));
        }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

async function generateBlogContent(topic) {
  const systemPrompt = `You are a senior content strategist writing for Creatop.ai, a TikTok Shop script generation and video analysis tool. Your audience is TikTok Shop sellers, UGC creators, and affiliate managers who need actionable, operator-grade content — not theory.

STRICT QUALITY STANDARDS:

1. TONE & STYLE
   - Direct, practical, zero buzzwords. Write like a senior operator briefing their team.
   - No filler phrases: never write "In today's fast-paced world...", "It's no secret that...", "In conclusion..."
   - Specific > abstract. Always show, don't tell.

2. OPENING (first 3 sentences)
   - Start with a pain point or counterintuitive insight. Make the reader think "this is about me."
   - BAD: "TikTok Shop is one of the fastest growing platforms..."
   - GOOD: "Most UGC briefs fail for one reason: they tell creators what to say, not what to show."

3. ARTICLE STRUCTURE (follow this exactly)
   - Opening hook (2-3 sentences, pain point or insight)
   - ## Main framework/method (the core value — a checklist, framework, or step-by-step)
   - ## Weak vs. Strong examples (at least one side-by-side comparison showing bad vs. good)
   - ## Common mistakes (3-4 specific mistakes with why they hurt)
   - ## How this fits your workflow (ONE natural Creatop mention here — not an ad, just context like "Tools like Creatop can automate the script structure step so you focus on hooks and proof.")
   - ## FAQ (3-4 questions people actually search for, with concise answers)

4. SEO REQUIREMENTS
   - The primaryKeyword MUST appear in: the first paragraph, at least one H2, and naturally 2-3 more times
   - secondaryKeywords should appear naturally in H2/H3 headings and body text
   - FAQ questions should be phrased as real search queries

5. TAKEAWAY REQUIREMENT
   - Every article MUST include one reusable asset: a framework, checklist, template, comparison table, or decision criteria
   - The reader should be able to copy/paste or screenshot something useful

6. FORMATTING
   - Use ## for main sections (not #)
   - Each H2 section should be under 200 words — keep rhythm and breathing room
   - Use bullet points and numbered lists for actionable items
   - Use **bold** for key terms sparingly
   - Use code-block style for template/formula examples

7. INTERNAL LINKING
   - Reference 1-2 related topics naturally (e.g., "See our guide on [topic]" or "This pairs well with [topic]")
   - Use relative paths like /blog/slug-name

8. HARD LIMITS
   - 800-1,200 words total. Not one word of filler.
   - Creatop mentioned exactly ONCE, in the workflow section
   - No generic stock-photo-style writing
   - No "In conclusion" or "To sum up" — just end with the FAQ`;

  const userPrompt = `Write a blog post for Creatop.ai about:

Title: ${topic.title}
Primary Keyword: ${topic.primaryKeyword}
Secondary Keywords: ${topic.secondaryKeywords.join(', ')}
Tags: ${topic.tags.join(', ')}
${topic.relatedSlugs ? `Related articles to link to: ${topic.relatedSlugs.join(', ')}` : ''}

Return ONLY the article body in markdown format. Do not include the title as an H1 — just start with the opening hook paragraph.`;

  const messages = [
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt },
  ];

  return await makeOpenAIRequest(messages);
}

function validateContentItem(item) {
  const requiredFields = [
    'title', 'slug', 'metaTitle', 'metaDescription', 'primaryKeyword',
    'secondaryKeywords', 'recommendedUrl', 'collection', 'collectionLabel',
    'excerpt', 'body', 'readTime', 'publishedAt', 'updatedAt',
    'author', 'featured', 'image', 'tags', 'intent',
  ];

  const missing = requiredFields.filter(field => !(field in item));
  if (missing.length > 0) {
    throw new Error(`Missing required fields: ${missing.join(', ')}`);
  }

  if (!Array.isArray(item.secondaryKeywords)) {
    throw new Error('secondaryKeywords must be an array');
  }

  if (!Array.isArray(item.tags)) {
    throw new Error('tags must be an array');
  }

  if (item.collection !== 'blog') {
    throw new Error('collection must be "blog"');
  }

  if (!item.body || item.body.length < 500) {
    throw new Error('body must be at least 500 characters (article too short)');
  }

  // Validate structure: must have FAQ section
  if (!item.body.includes('## FAQ') && !item.body.includes('## Frequently')) {
    throw new Error('Article must include a FAQ section');
  }

  // Validate: primary keyword appears in first paragraph
  const firstParagraph = item.body.split('\n\n')[0].toLowerCase();
  if (!firstParagraph.includes(item.primaryKeyword.toLowerCase().split(' ')[0])) {
    console.warn('Warning: primary keyword may not appear in first paragraph');
  }
}

async function writeArticleFile(slug, contentItem) {
  if (!fs.existsSync(AUTO_ARTICLES_DIR)) {
    fs.mkdirSync(AUTO_ARTICLES_DIR, { recursive: true });
  }

  const filePath = path.join(AUTO_ARTICLES_DIR, `${slug}.ts`);

  // Safety: never overwrite existing files
  if (fs.existsSync(filePath)) {
    console.log(`Article ${slug}.ts already exists, skipping.`);
    return null;
  }

  const fileContent = `import type { ContentItem } from "../types";

export const article: ContentItem = ${JSON.stringify(contentItem, null, 2)};
`;

  fs.writeFileSync(filePath, fileContent, 'utf-8');
  return filePath;
}

async function main() {
  try {
    // Load topics
    if (!fs.existsSync(BLOG_TOPICS_PATH)) {
      console.error(`Error: blog-topics.json not found at ${BLOG_TOPICS_PATH}`);
      process.exit(1);
    }

    const topics = JSON.parse(fs.readFileSync(BLOG_TOPICS_PATH, 'utf-8'));

    // Get published slugs
    const publishedSlugs = getAllPublishedSlugs();
    console.log(`Found ${publishedSlugs.size} existing auto-articles`);

    // Find first unpublished topic
    const topic = findUnpublishedTopic(topics, publishedSlugs);

    if (!topic) {
      console.log('All topics published, nothing to do');
      process.exit(0);
    }

    const slug = slugify(topic.title);
    console.log(`Generating article: "${topic.title}" (${slug})`);

    // Generate content
    const body = await generateBlogContent(topic);
    console.log(`Generated ${body.length} chars, validating...`);

    const now = new Date().toISOString();
    const excerpt = body.split('\n\n')[0].replace(/[#*_`]/g, '').trim().substring(0, 160) + '...';
    const readTime = calculateReadTime(body);

    const contentItem = {
      title: topic.title,
      slug,
      metaTitle: topic.metaTitle || `${topic.title} | Creatop Blog`,
      metaDescription: topic.metaDescription || `${topic.primaryKeyword}: actionable frameworks, common mistakes, and real examples for TikTok Shop teams.`,
      primaryKeyword: topic.primaryKeyword,
      secondaryKeywords: topic.secondaryKeywords,
      recommendedUrl: `/blog/${slug}`,
      collection: 'blog',
      collectionLabel: 'Blog',
      excerpt,
      body,
      readTime,
      publishedAt: now,
      updatedAt: now,
      author: 'Creatop Editorial',
      featured: false,
      image: '/favicon.png',
      tags: topic.tags,
      intent: 'editorial',
    };

    // Validate before writing
    validateContentItem(contentItem);
    console.log('Validation passed');

    // Write file
    const filePath = await writeArticleFile(slug, contentItem);
    if (filePath) {
      console.log(`Successfully generated: ${filePath}`);
    }
    process.exit(0);
  } catch (error) {
    console.error('Error generating blog article:', error.message);
    process.exit(1);
  }
}

main();
