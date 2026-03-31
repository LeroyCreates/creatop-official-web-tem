import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const AUTO_ARTICLES_DIR = path.join(__dirname, '..', 'src', 'content', 'auto-articles');
const INDEX_FILE_PATH = path.join(AUTO_ARTICLES_DIR, 'index.ts');

function buildIndexFile() {
  // Get all .ts files except index.ts
  const files = fs.readdirSync(AUTO_ARTICLES_DIR).filter(
    file => file.endsWith('.ts') && file !== 'index.ts'
  );

  if (files.length === 0) {
    // Create empty index if no articles
    const emptyIndex = `import type { ContentItem } from "../types";

export const autoArticles: ContentItem[] = [];
`;
    fs.writeFileSync(INDEX_FILE_PATH, emptyIndex, 'utf-8');
    console.log(`Created empty index at ${INDEX_FILE_PATH}`);
    return;
  }

  // Sort files for consistent ordering
  files.sort();

  // Build imports
  const imports = files.map((file, index) => {
    const slug = file.replace('.ts', '');
    return `import { article as article_${index} } from "./${slug}";`;
  });

  // Build array exports
  const arrayExports = files.map((_, index) => `  article_${index},`);

  const indexContent = `import type { ContentItem } from "../types";
${imports.join('\n')}

export const autoArticles: ContentItem[] = [
${arrayExports.join('\n')}
];
`;

  fs.writeFileSync(INDEX_FILE_PATH, indexContent, 'utf-8');
  console.log(`Generated index.ts with ${files.length} article(s)`);
}

try {
  if (!fs.existsSync(AUTO_ARTICLES_DIR)) {
    console.error(`Error: auto-articles directory not found at ${AUTO_ARTICLES_DIR}`);
    process.exit(1);
  }

  buildIndexFile();
  process.exit(0);
} catch (error) {
  console.error('Error building content index:', error.message);
  process.exit(1);
}
