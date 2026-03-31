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
      max_tokens: 2000,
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
  const prompt = `You are an expert SEO content writer specializing in TikTok Shop, UGC (User-Generated Content), and creator economy topics. Write a professional, SEO-optimized blog post about the following topic.

Topic Title: ${topic.title}
Primary Keyword: ${topic.primaryKeyword}
Secondary Keywords: ${topic.secondaryKeywords.join(', ')}
Tags: ${topic.tags.join(', ')}

Requirements:
1. Write in professional, engaging English suitable for creators and brands
2. Structure the content with clear ## markdown headings
3. Include actionable tips and practical advice
4. Aim for 800-1200 words
5. Incorporate the primary keyword naturally 2-3 times
6. Incorporate secondary keywords naturally throughout
7. Start with a compelling introduction that hooks the reader
8. End with a clear conclusion and call-to-action
9. Use markdown formatting with **bold** for important terms
10. Include bullet points or numbered lists where appropriate

Return ONLY the article body in markdown format. Do not include a title, introduction header, or meta information.`;

  const messages = [
    {
      role: 'user',
      content: prompt,
    },
  ];

  return await makeOpenAIRequest(messages);
}

function validateContentItem(item) {
  const requiredFields = [
    'title',
    'slug',
    'metaTitle',
    'metaDescription',
    'primaryKeyword',
    'secondaryKeywords',
    'recommendedUrl',
    'collection',
    'collectionLabel',
    'excerpt',
    'body',
    'readTime',
    'publishedAt',
    'updatedAt',
    'author',
    'featured',
    'image',
    'tags',
    'intent',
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

  if (!item.body || item.body.length < 100) {
    throw new Error('body must be at least 100 characters');
  }
}

async function writeArticleFile(slug, contentItem) {
  if (!fs.existsSync(AUTO_ARTICLES_DIR)) {
    fs.mkdirSync(AUTO_ARTICLES_DIR, { recursive: true });
  }

  const filePath = path.join(AUTO_ARTICLES_DIR, `${slug}.ts`);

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

    // Find first unpublished topic
    const topic = findUnpublishedTopic(topics, publishedSlugs);

    if (!topic) {
      console.log('All topics published, nothing to do');
      process.exit(0);
    }

    console.log(`Generating article for: ${topic.title}`);

    // Generate content
    const body = await generateBlogContent(topic);

    const slug = slugify(topic.title);
    const now = new Date().toISOString();
    const excerpt = body.substring(0, 160).replace(/[#*_`]/g, '').trim() + '...';
    const readTime = calculateReadTime(body);

    const contentItem = {
      title: topic.title,
      slug,
      metaTitle: `${topic.title} | Creatop Blog`,
      metaDescription: `${topic.title}. Learn everything about ${topic.primaryKeyword} from Creatop's creator economy experts.`,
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

    // Write file
    const filePath = await writeArticleFile(slug, contentItem);
    console.log(`Successfully generated: ${filePath}`);
    process.exit(0);
  } catch (error) {
    console.error('Error generating blog article:', error.message);
    process.exit(1);
  }
}

main();
