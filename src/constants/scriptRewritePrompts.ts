/**
 * 优化版 TikTok 脚本仿写 Prompt 系统 — 移植自 Extension
 * 针对 Gemini 2.5 Flash 优化，token 更省，结构更稳
 * 支持 10 种语言，6 大品类策略
 */

const LANGUAGE_MAP: Record<string, string> = {
  'zh-CN': '中文', 'en-US': 'English', 'id-ID': 'Bahasa Indonesia',
  'fr-FR': 'Français', 'ja-JP': '日本語', 'es-ES': 'Español',
  'de-DE': 'Deutsch', 'pt-BR': 'Português', 'ru-RU': 'Русский', 'ar-SA': 'العربية',
};

function createLanguageInstruction(locale: string): string {
  const targetLanguage = LANGUAGE_MAP[locale] || 'English';
  return `[CRITICAL INSTRUCTION: You MUST respond in ${targetLanguage}. All script content including scene descriptions, dialogue, actions, and tips must be in ${targetLanguage}. Keep JSON field names in English but ALL values must be in ${targetLanguage}.]\n\n`;
}

/** 6 大品类策略 — 移植自 Extension optimizedScriptRewritePrompts */
export const CATEGORY_STRATEGIES: Record<string, {
  keywords: string[];
  hooks: string[];
  audience: string;
  focus: string;
}> = {
  beauty: {
    keywords: ['effect', 'ingredients', 'skin', 'glow', 'anti-aging'],
    hooks: ['Beauty secrets', 'Skincare routine', 'Before/After'],
    audience: '18-35 women',
    focus: 'Effect showcase + professional knowledge',
  },
  fashion: {
    keywords: ['outfit', 'slimming', 'style', 'trend', 'OOTD'],
    hooks: ['Outfit hack', 'Slimming tips', 'Style guide'],
    audience: '20-40 fashion enthusiasts',
    focus: 'Visual impact + practical tips',
  },
  tech: {
    keywords: ['performance', 'specs', 'review', 'comparison', 'unboxing'],
    hooks: ['Honest review', 'Feature comparison', 'Real experience'],
    audience: '18-35 tech enthusiasts',
    focus: 'Data-driven + real-world demo',
  },
  food: {
    keywords: ['delicious', 'healthy', 'nutrition', 'recipe', 'taste'],
    hooks: ['Food review', 'Recipe tutorial', 'Taste test'],
    audience: 'All ages',
    focus: 'Visual temptation + health angle',
  },
  baby: {
    keywords: ['safe', 'healthy', 'development', 'convenient', 'quality'],
    hooks: ['Parenting tips', 'Product review', 'Safety guide'],
    audience: '25-40 parents',
    focus: 'Safety first + expert authority',
  },
  home: {
    keywords: ['practical', 'aesthetic', 'convenient', 'quality', 'creative'],
    hooks: ['Life hack', 'Décor inspo', 'Quality upgrade'],
    audience: '22-45 homeowners',
    focus: 'Lifestyle aesthetic + practical value',
  },
};

/** Map user-facing category strings to strategy keys */
export function matchCategoryKey(category?: string): string | null {
  if (!category) return null;
  const lower = category.toLowerCase();
  if (/美妆|护肤|skincare|beauty|cosmetic/i.test(lower)) return 'beauty';
  if (/服装|配饰|fashion|clothing|apparel|outfit/i.test(lower)) return 'fashion';
  if (/数码|科技|tech|digital|electronic|gadget/i.test(lower)) return 'tech';
  if (/食品|饮料|food|drink|beverage|snack|cook/i.test(lower)) return 'food';
  if (/母婴|baby|kids|children|parenting|maternity/i.test(lower)) return 'baby';
  if (/家居|生活|home|living|furniture|decor|household/i.test(lower)) return 'home';
  return null;
}

export function getCategoryStrategy(category?: string) {
  const key = matchCategoryKey(category);
  return key ? CATEGORY_STRATEGIES[key] : null;
}

export function getSupportedCategories(): string[] {
  return Object.keys(CATEGORY_STRATEGIES);
}

/**
 * Create the master script rewrite prompt — used for original / reference modes
 */
export function createScriptRewritePrompt(
  productData: {
    name: string;
    category?: string;
    features?: string;
    uniqueValue?: string;
    price?: string;
  },
  duration: number,
  locale: string,
  frameworkType: string,
  videoAnalysis?: any,
  referenceContent?: string,
): string {
  const languageInstruction = createLanguageInstruction(locale);
  const isChinese = locale === 'zh-CN';
  const catKey = matchCategoryKey(productData.category);
  const strategy = catKey ? CATEGORY_STRATEGIES[catKey] : null;

  const promptIntro = isChinese
    ? `你是专业TikTok脚本仿写师。基于产品类目和视频分析进行脚本仿写，直接输出JSON（不要解释过程）：`
    : `You are a professional TikTok script rewriter. Generate script based on product category and video analysis. Output JSON directly (no explanation):`;

  const strategySection = strategy
    ? `\n## Category Strategy (${catKey})
- Keywords: ${strategy.keywords.join(', ')}
- Hook Types: ${strategy.hooks.join(', ')}
- Target Audience: ${strategy.audience}
- Content Focus: ${strategy.focus}\n`
    : '';

  const analysisSection = videoAnalysis
    ? `\n## Video Analysis Reference
${JSON.stringify(videoAnalysis).slice(0, 4000)}\n`
    : '';

  const referenceSection = referenceContent
    ? `\n## Reference Script
"""
${referenceContent.slice(0, 3000)}
"""\n`
    : '';

  const sceneCount = Math.max(3, Math.min(8, Math.ceil(duration / 10)));

  return `${languageInstruction}${promptIntro}
${strategySection}
## Product Information
- Name: ${productData.name}
- Category: ${productData.category || 'General'}
- Features: ${productData.features || 'High quality'}
${productData.uniqueValue ? `- Unique Value: ${productData.uniqueValue}` : ''}
${productData.price ? `- Price: ${productData.price}` : ''}
${analysisSection}${referenceSection}
## Requirements
- Framework: ${frameworkType}
- Duration: ${duration} seconds
- Generate ${sceneCount} scenes (minimum 3, maximum 8)
- First scene startTime=0, last scene endTime=${duration}
- Adjacent scenes: SceneA.endTime = SceneB.startTime
- duration = endTime - startTime for each scene
${frameworkType === 'original' ? '- Preserve original video structure, adapt for new product' :
  frameworkType === 'reference' ? '- Follow reference script pattern, create original content' :
  '- Follow the custom framework provided'}

## Output Format (STRICT JSON)
{
  "scriptAnalysis": {
    "referenceVideoInsights": ${videoAnalysis ? '"Analysis of original video strengths and patterns"' : 'null'},
    "productIntegration": {
      "strategy": "Product integration strategy",
      "naturalness": 95,
      "keyMoments": ["moment1", "moment2"]
    },
    "adaptationPlan": "How the original is adapted for this product"
  },
  "scriptContent": {
    "metadata": {
      "title": "Script Title",
      "duration": ${duration},
      "framework": "${frameworkType}",
      "productName": "${productData.name}",
      "viralScore": 8.5,
      "conversionScore": 9.0
    },
    "scenes": [
      {
        "timeRange": "0-Xs",
        "startTime": 0,
        "endTime": X,
        "duration": X,
        "sceneType": "Opening Hook",
        "visualDescription": "...",
        "characterActions": "...",
        "originalDialogue": "...",
        "chineseDialogue": "...",
        "subtitleText": "...",
        "productionNotes": "...",
        "visualDirection": "...",
        "productIntegration": "...",
        "emotionalTone": "..."
      }
    ],
    "ctaDesign": { "primary": "CTA text", "timing": "When", "style": "Style" }
  },
  "categoryOptimization": {
    "categoryInsights": "Category-specific insights",
    "targetAudience": "Detailed audience persona",
    "contentStrategy": "Content strategy for this category",
    "competitiveEdge": "What makes this stand out"
  },
  "executionGuidance": {
    "shootingTips": ["Tip 1", "Tip 2", "Tip 3"],
    "editingAdvice": ["Advice 1", "Advice 2"],
    "publishStrategy": { "bestTime": "Best time", "hashtags": ["#tag1", "#tag2"], "caption": "Suggested caption" }
  },
  "performancePrediction": {
    "expectedViewRate": "75-85%",
    "expectedEngagement": "8-12%",
    "conversionPotential": "High",
    "abTestSuggestions": ["Test variation 1", "Test variation 2"]
  }
}

Output ONLY valid JSON. No explanation or markdown.`;
}

/**
 * Create exclusive/custom script prompt — for custom framework mode
 */
export function createExclusiveScriptPrompt(
  productData: {
    name: string;
    category?: string;
    features?: string;
    uniqueValue?: string;
    price?: string;
  },
  customFramework: string,
  duration: number,
  locale: string,
  videoAnalysis?: any,
): string {
  const languageInstruction = createLanguageInstruction(locale);
  const isChinese = locale === 'zh-CN';
  const catKey = matchCategoryKey(productData.category);
  const strategy = catKey ? CATEGORY_STRATEGIES[catKey] : null;

  const promptIntro = isChinese
    ? `你是专业TikTok内容策略师。基于用户自定义框架生成专属脚本，直接输出JSON（不要解释过程）：`
    : `You are a professional TikTok content strategist. Generate exclusive script based on custom framework. Output JSON directly (no explanation):`;

  const strategySection = strategy
    ? `\n## Category Strategy (${catKey})
- Keywords: ${strategy.keywords.join(', ')}
- Audience: ${strategy.audience}
- Focus: ${strategy.focus}\n`
    : '';

  return `${languageInstruction}${promptIntro}
${strategySection}
## Custom Framework
"""
${customFramework.slice(0, 2000)}
"""

## Product Information
- Name: ${productData.name}
- Category: ${productData.category || 'General'}
- Features: ${productData.features || 'High quality'}
${productData.uniqueValue ? `- Unique Value: ${productData.uniqueValue}` : ''}
${productData.price ? `- Price: ${productData.price}` : ''}

${videoAnalysis ? `## Video Analysis Reference\n${JSON.stringify(videoAnalysis).slice(0, 3000)}\n` : ''}

## Requirements
- Duration: ${duration} seconds
- Strictly follow the custom framework above
- Generate 3-8 scenes covering the full duration
- First scene startTime=0, last scene endTime=${duration}

## Output Format (STRICT JSON)
Same structure as standard script generation with:
- scriptAnalysis (productIntegration)
- scriptContent (metadata, scenes[], ctaDesign)
- categoryOptimization
- executionGuidance (shootingTips, editingAdvice, publishStrategy)
- performancePrediction

Output ONLY valid JSON. No explanation or markdown.`;
}

/** Gemini config optimized for script generation */
export const SCRIPT_GENERATION_CONFIG = {
  temperature: 0.4,
  topK: 30,
  topP: 0.8,
  maxOutputTokens: 8192,
};

/**
 * Calculate quality score for a generated script (0-100)
 * Scoring: Content (40pts) + Analysis (30pts) + Optimization (20pts) + Execution (10pts)
 */
export function calculateMasterQualityScore(result: any): number {
  let score = 0;

  // Content completeness (40pts)
  const scenes = result?.scriptContent?.scenes || [];
  const sceneCount = scenes.length;
  if (sceneCount >= 3 && sceneCount <= 8) score += 15;
  else if (sceneCount >= 2) score += 8;

  const viral = result?.scriptContent?.metadata?.viralScore ?? 0;
  const conversion = result?.scriptContent?.metadata?.conversionScore ?? 0;
  score += Math.min(15, Math.round((viral + conversion) / 2 * 1.5));

  if (result?.scriptContent?.ctaDesign?.primary) score += 5;
  if (scenes.every((s: any) => s.originalDialogue?.length > 10)) score += 5;

  // Analysis depth (30pts)
  if (result?.scriptAnalysis?.productIntegration?.strategy) score += 10;
  if (result?.scriptAnalysis?.referenceVideoInsights) score += 10;
  if (result?.scriptAnalysis?.adaptationPlan) score += 10;

  // Category optimization (20pts)
  if (result?.categoryOptimization?.categoryInsights) score += 5;
  if (result?.categoryOptimization?.targetAudience) score += 5;
  if (result?.categoryOptimization?.contentStrategy) score += 5;
  if (result?.categoryOptimization?.competitiveEdge) score += 5;

  // Execution guidance (10pts)
  if (result?.executionGuidance?.shootingTips?.length > 0) score += 3;
  if (result?.executionGuidance?.editingAdvice?.length > 0) score += 3;
  if (result?.executionGuidance?.publishStrategy?.caption) score += 4;

  return Math.min(100, score);
}

/**
 * Validate script scenes meet quality bar
 */
export function validateScriptScenes(
  scenes: any[],
  targetDuration: number,
): { valid: boolean; issues: string[] } {
  const issues: string[] = [];

  if (!scenes || scenes.length < 3) issues.push('Minimum 3 scenes required');
  if (scenes && scenes.length > 8) issues.push('Maximum 8 scenes allowed');

  if (scenes?.length >= 2) {
    if (scenes[0].startTime !== 0) issues.push('First scene must start at 0');
    const lastEnd = scenes[scenes.length - 1].endTime;
    if (Math.abs(lastEnd - targetDuration) > 2) issues.push(`Last scene should end at ${targetDuration}s`);

    for (let i = 1; i < scenes.length; i++) {
      if (Math.abs(scenes[i].startTime - scenes[i - 1].endTime) > 1) {
        issues.push(`Gap between scene ${i} and ${i + 1}`);
      }
    }

    for (const scene of scenes) {
      if (!scene.originalDialogue || scene.originalDialogue.length < 5) {
        issues.push('Scene dialogue too short');
        break;
      }
    }
  }

  return { valid: issues.length === 0, issues };
}
