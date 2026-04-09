/**
 * Script Generator Service — Web version (fully aligned with extension)
 * Supports 3 modes: original, reference, custom
 * Quality scoring, scene validation, retry with exponential backoff
 * Integrated with product library and script library
 */
import {
  proxyGeminiGenerate,
  extractGeminiText,
  cleanJsonResponse,
  type GenerateContentRequest,
} from './aiProxyClient';
import { billingService } from '@/services/billingService';
import { resourceLibraryService, type ProductResource, type ScriptResource } from '@/services/resourceLibraryService';
import {
  createScriptRewritePrompt,
  createExclusiveScriptPrompt,
  calculateMasterQualityScore,
  validateScriptScenes,
  SCRIPT_GENERATION_CONFIG,
  CATEGORY_STRATEGIES,
  matchCategoryKey,
  getSupportedCategories,
  getCategoryStrategy,
} from '@/constants/scriptRewritePrompts';

export type ScriptMode = 'original' | 'reference' | 'custom';

export interface ProductInfo {
  name: string;
  features: string;
  audience?: string;
  scene?: string;
  notes?: string;
  category?: string;
  price?: string;
  frameworkType?: string;
  // Mode-specific inputs
  scriptMode?: ScriptMode;
  videoAnalysisResult?: any;    // For 'original' mode
  referenceScript?: string;      // For 'reference' mode
  customFramework?: string;      // For 'custom' mode
  // Product library integration
  brandName?: string;
  sales?: string;
  review?: string;
  productAdvantage?: string;
  productUrl?: string;
  sellingPoints?: string[];
  usageScenarios?: string[];
}

export interface ScriptGenerationResult {
  scriptAnalysis: {
    referenceVideoInsights?: any;
    productIntegration: {
      strategy: string;
      naturalness: number;
      keyMoments: string[];
    };
    adaptationPlan?: any;
  };
  scriptContent: {
    metadata: {
      title: string;
      duration: number;
      framework: string;
      productName: string;
      viralScore: number;
      conversionScore: number;
      qualityScore?: number;
    };
    scenes: Array<{
      timeRange: string;
      startTime: number;
      endTime: number;
      duration: number;
      sceneType: string;
      visualDescription: string;
      characterActions: string;
      originalDialogue: string;
      chineseDialogue: string;
      translatedDialogue?: string;
      subtitleText: string;
      productionNotes: string;
      visualDirection: string;
      productIntegration: string;
      emotionalTone: string;
    }>;
    ctaDesign: {
      primary: string;
      timing: string;
      style: string;
    };
  };
  categoryOptimization: {
    categoryInsights: string;
    targetAudience: string;
    contentStrategy: string;
    competitiveEdge: string;
  };
  executionGuidance: {
    shootingTips: string[];
    editingAdvice: string[];
    publishStrategy: {
      bestTime: string;
      hashtags: string[];
      caption: string;
    };
  };
  performancePrediction: {
    expectedViewRate: string;
    expectedEngagement: string;
    conversionPotential: string;
    abTestSuggestions: string[];
  };
}

const MAX_RETRIES = 2;
const RETRY_DELAYS = [2000, 4000];

function calculateQualityScore(result: ScriptGenerationResult): number {
  const viral = result.scriptContent?.metadata?.viralScore ?? 5;
  const conversion = result.scriptContent?.metadata?.conversionScore ?? 5;
  const sceneCount = result.scriptContent?.scenes?.length ?? 0;
  const hasGuidance = result.executionGuidance?.shootingTips?.length > 0 ? 1 : 0;
  const hasPrediction = result.performancePrediction?.abTestSuggestions?.length > 0 ? 1 : 0;
  const hasCTA = result.scriptContent?.ctaDesign?.primary ? 1 : 0;
  const hasStrategy = result.categoryOptimization?.contentStrategy ? 1 : 0;
  const hasCaption = result.executionGuidance?.publishStrategy?.caption ? 1 : 0;

  const base = (viral * 5) + (conversion * 5);
  const sceneBonus = Math.min(sceneCount * 2, 10);
  const completenessBonus = (hasGuidance + hasPrediction + hasCTA + hasStrategy + hasCaption) * 3;
  return Math.min(100, Math.round(base + sceneBonus + completenessBonus));
}

function validateScenes(scenes: ScriptGenerationResult['scriptContent']['scenes'], targetDuration: number): boolean {
  if (!scenes || scenes.length < 2) return false;
  if (scenes[0].startTime !== 0) return false;
  for (let i = 1; i < scenes.length; i++) {
    if (Math.abs(scenes[i].startTime - scenes[i - 1].endTime) > 1) return false;
  }
  const lastEnd = scenes[scenes.length - 1].endTime;
  return Math.abs(lastEnd - targetDuration) <= 2;
}

/**
 * Convert a ProductResource from the library into ProductInfo for script generation
 */
export function productResourceToInfo(product: ProductResource): Partial<ProductInfo> {
  let features = product.productDescription || '';
  let sellingPoints: string[] = [];
  let usageScenarios: string[] = [];

  try {
    if (product.productFeatures) {
      const parsed = JSON.parse(product.productFeatures);
      if (Array.isArray(parsed)) features = parsed.join(', ');
    }
  } catch {}

  try {
    if ((product as any).sellingPoints) {
      const parsed = JSON.parse((product as any).sellingPoints);
      if (Array.isArray(parsed)) sellingPoints = parsed;
    }
  } catch {}

  try {
    if ((product as any).usageScenarios) {
      const parsed = JSON.parse((product as any).usageScenarios);
      if (Array.isArray(parsed)) usageScenarios = parsed;
    }
  } catch {}

  return {
    name: product.productName || '',
    features: features || product.productAdvantage || '',
    category: product.productCategory || '',
    audience: product.targetAudience || '',
    price: product.price ? `$${product.price}` : product.priceRange || '',
    brandName: product.brandName || '',
    sales: product.sales?.toString() || '',
    review: product.review?.toString() || '',
    productAdvantage: product.productAdvantage || '',
    productUrl: product.productUrl || '',
    sellingPoints,
    usageScenarios,
  };
}

function getTargetLanguage(locale: string): string {
  const map: Record<string, string> = {
    'zh-CN': '中文', 'en-US': 'English', 'id-ID': 'Bahasa Indonesia',
    'fr-FR': 'Français', 'ja-JP': '日本語', 'es-ES': 'Español',
    'de-DE': 'Deutsch', 'pt-BR': 'Português', 'ru-RU': 'Русский', 'ar-SA': 'العربية',
  };
  return map[locale] || 'English';
}

function buildProductSection(productData: ProductInfo): string {
  const lines = [
    `- Product: ${productData.name}`,
    `- Features: ${productData.features}`,
    productData.category ? `- Category: ${productData.category}` : '',
    productData.audience ? `- Target Audience: ${productData.audience}` : '',
    productData.brandName ? `- Brand: ${productData.brandName}` : '',
    productData.price ? `- Price: ${productData.price}` : '',
    productData.sales ? `- Sales Volume: ${productData.sales}` : '',
    productData.review ? `- Rating: ${productData.review}/5` : '',
    productData.productAdvantage ? `- Competitive Advantage: ${productData.productAdvantage}` : '',
    productData.sellingPoints?.length ? `- Selling Points: ${productData.sellingPoints.join('; ')}` : '',
    productData.usageScenarios?.length ? `- Usage Scenarios: ${productData.usageScenarios.join('; ')}` : '',
    productData.notes ? `- Notes: ${productData.notes}` : '',
  ];
  return lines.filter(Boolean).join('\n') + getCategoryStrategy(productData.category);
}

/** Category-specific creative strategies (aligned with extension's optimizedScriptRewritePrompts) */
const CATEGORY_STRATEGIES: Record<string, { hook: string; pacing: string; cta: string; framework: string }> = {
  beauty: {
    hook: 'Start with a dramatic before/after transformation or a relatable skin problem moment',
    pacing: 'Slow close-ups for texture/application, fast cuts for transformation reveal',
    cta: 'Urgency-based — limited stock, seasonal offer, or "link in bio before it sells out"',
    framework: 'Problem-Agitate-Solve',
  },
  fashion: {
    hook: 'Outfit reveal with trending audio, or "get ready with me" format',
    pacing: 'Quick outfit transitions, mirror shots, lifestyle context shots',
    cta: 'Social proof — "2000+ sold this week" or "tap to shop the look"',
    framework: 'Hook-Body-CTA',
  },
  tech: {
    hook: 'Unexpected feature demo or "I can\'t believe this exists" reaction',
    pacing: 'Screen recordings with zoom-ins, side-by-side comparisons, unboxing reveals',
    cta: 'Value-focused — price comparison, feature checklist, or discount code',
    framework: 'AIDA',
  },
  food: {
    hook: 'ASMR cooking sounds, satisfying food prep, or taste reaction',
    pacing: 'Close-up ingredient shots, sizzle moments, final plating reveal',
    cta: 'Recipe link, ingredient list in comments, or "save for later"',
    framework: 'Hook-Body-CTA',
  },
  baby: {
    hook: 'Cute baby moment + parent struggle relatability',
    pacing: 'Warm tones, gentle transitions, emotional storytelling',
    cta: 'Trust-based — safety certifications, parent testimonials, or "as a mom of 3..."',
    framework: 'Before-After-Bridge',
  },
  home: {
    hook: 'Messy-to-clean transformation or space-saving hack reveal',
    pacing: 'Time-lapse cleanup, organized reveal shots, lifestyle staging',
    cta: 'Aspirational — "upgrade your space" or Amazon storefront link',
    framework: 'Before-After-Bridge',
  },
};

function getCategoryStrategy(category?: string): string {
  if (!category) return '';
  const lower = category.toLowerCase();
  // Match category to strategy
  let key = '';
  if (/美妆|护肤|skincare|beauty|cosmetic/i.test(lower)) key = 'beauty';
  else if (/服装|配饰|fashion|clothing|apparel|outfit/i.test(lower)) key = 'fashion';
  else if (/数码|科技|tech|digital|electronic|gadget/i.test(lower)) key = 'tech';
  else if (/食品|饮料|food|drink|beverage|snack|cook/i.test(lower)) key = 'food';
  else if (/母婴|baby|kids|children|parenting|maternity/i.test(lower)) key = 'baby';
  else if (/家居|生活|home|living|furniture|decor|household/i.test(lower)) key = 'home';

  if (!key) return '';
  const s = CATEGORY_STRATEGIES[key];
  return `\n## Category-Specific Strategy (${key})
- Hook Style: ${s.hook}
- Pacing: ${s.pacing}
- CTA Approach: ${s.cta}
- Recommended Framework: ${s.framework}
Apply these category insights to make the script more effective for this product type.\n`;
}

/** Get recommended framework based on product category */
export function getRecommendedFramework(category?: string): string {
  if (!category) return 'Hook-Body-CTA';
  const lower = category.toLowerCase();
  if (/美妆|护肤|skincare|beauty/i.test(lower)) return 'Problem-Agitate-Solve';
  if (/数码|科技|tech|digital/i.test(lower)) return 'AIDA';
  if (/母婴|baby|家居|home/i.test(lower)) return 'Before-After-Bridge';
  return 'Hook-Body-CTA';
}

function getOutputFormatPrompt(productData: ProductInfo, duration: number): string {
  const fw = productData.frameworkType || 'Hook-Body-CTA';
  return `## Output Format (STRICT JSON)

{
  "scriptAnalysis": {
    "productIntegration": {
      "strategy": "Product integration strategy",
      "naturalness": 95,
      "keyMoments": ["8s first appearance", "20s deep display"]
    }
  },
  "scriptContent": {
    "metadata": {
      "title": "Script Title",
      "duration": ${duration},
      "framework": "${fw}",
      "productName": "${productData.name}",
      "viralScore": 8.5,
      "conversionScore": 9.0
    },
    "scenes": [
      {
        "timeRange": "0-3s", "startTime": 0, "endTime": 3, "duration": 3,
        "sceneType": "Opening Hook",
        "visualDescription": "Visual description",
        "characterActions": "Character actions",
        "originalDialogue": "Dialogue",
        "chineseDialogue": "Translation if needed",
        "subtitleText": "Subtitle text",
        "productionNotes": "Production notes",
        "visualDirection": "Visual direction",
        "productIntegration": "Product placement",
        "emotionalTone": "Emotional tone"
      }
    ],
    "ctaDesign": { "primary": "CTA text", "timing": "Timing", "style": "Style" }
  },
  "categoryOptimization": {
    "categoryInsights": "Category insights",
    "targetAudience": "Audience persona",
    "contentStrategy": "Content strategy",
    "competitiveEdge": "Differentiation"
  },
  "executionGuidance": {
    "shootingTips": ["Tip 1", "Tip 2"],
    "editingAdvice": ["Advice 1", "Advice 2"],
    "publishStrategy": { "bestTime": "Best time", "hashtags": ["#tag1"], "caption": "Caption" }
  },
  "performancePrediction": {
    "expectedViewRate": "75-85%",
    "expectedEngagement": "8-12%",
    "conversionPotential": "High",
    "abTestSuggestions": ["Test 1", "Test 2"]
  }
}

## Quality Control
- First scene: startTime=0, Last scene: endTime=${duration}
- Adjacent scenes: SceneA.endTime = SceneB.startTime
- Strict JSON output only.`;
}

function createOriginalModePrompt(productData: ProductInfo, analysisResult: any, duration: number, locale: string): string {
  const targetLanguage = getTargetLanguage(locale);
  return `[CRITICAL: All output MUST be in ${targetLanguage}. JSON keys in English, ALL values in ${targetLanguage}.]

# Script Rewrite from Video Analysis

You are a top-tier TikTok scriptwriter. Using the video analysis below, create a new script that adapts the original video's structure, pacing, and hooks for a different product.

## Video Analysis Reference
${JSON.stringify(analysisResult).slice(0, 4000)}

## Product to Promote
${buildProductSection(productData)}

## Requirements
- Duration: ${duration} seconds
- Framework: ${productData.frameworkType || 'Hook-Body-CTA'}
- Preserve the original video's successful structure and hooks
- Adapt dialogue and visuals for the new product
- Maintain the same emotional arc and pacing

${getOutputFormatPrompt(productData, duration)}`;
}

function createReferenceModePrompt(productData: ProductInfo, referenceScript: string, duration: number, locale: string): string {
  const targetLanguage = getTargetLanguage(locale);
  return `[CRITICAL: All output MUST be in ${targetLanguage}. JSON keys in English, ALL values in ${targetLanguage}.]

# Script Generation from Reference Script

You are a top-tier TikTok scriptwriter. Analyze the reference script's structure, then create a new script for the given product following the same pattern.

## Reference Script
"""
${referenceScript.slice(0, 3000)}
"""

## Product to Promote
${buildProductSection(productData)}

## Requirements
- Duration: ${duration} seconds
- Framework: ${productData.frameworkType || 'Hook-Body-CTA'}
- Analyze and preserve the reference script's structural patterns
- Create original dialogue for the new product

${getOutputFormatPrompt(productData, duration)}`;
}

function createCustomModePrompt(productData: ProductInfo, customFramework: string, duration: number, locale: string): string {
  const targetLanguage = getTargetLanguage(locale);
  return `[CRITICAL: All output MUST be in ${targetLanguage}. JSON keys in English, ALL values in ${targetLanguage}.]

# Script Generation with Custom Framework

You are a top-tier TikTok scriptwriter. Generate a script following the user's custom framework.

## Custom Framework
"""
${customFramework.slice(0, 2000)}
"""

## Product to Promote
${buildProductSection(productData)}

## Requirements
- Duration: ${duration} seconds
- Strictly follow the custom framework above

${getOutputFormatPrompt(productData, duration)}`;
}

function createDefaultPrompt(productData: ProductInfo, duration: number, locale: string): string {
  const targetLanguage = getTargetLanguage(locale);
  const fw = productData.frameworkType || 'Hook-Body-CTA';

  return `[CRITICAL: All output MUST be in ${targetLanguage}. JSON keys in English, ALL values in ${targetLanguage}.]

# TikTok Script Generation Engine

You are a top-tier TikTok content strategy master.

## Product Information
${buildProductSection(productData)}

## Configuration
- Framework: ${fw}
- Duration: ${duration} seconds

${getOutputFormatPrompt(productData, duration)}`;
}

/** Draft management: save/load script drafts */
const DRAFT_KEY = 'creatop_script_draft';

export function saveDraft(productInfo: ProductInfo, scriptMode: ScriptMode, referenceScript?: string, customFramework?: string): void {
  try {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ productInfo, scriptMode, referenceScript, customFramework, savedAt: Date.now() }));
  } catch {}
}

export function loadDraft(): { productInfo: ProductInfo; scriptMode: ScriptMode; referenceScript?: string; customFramework?: string } | null {
  try {
    const stored = localStorage.getItem(DRAFT_KEY);
    if (!stored) return null;
    const draft = JSON.parse(stored);
    // Discard drafts older than 7 days
    if (Date.now() - draft.savedAt > 7 * 24 * 60 * 60 * 1000) {
      localStorage.removeItem(DRAFT_KEY);
      return null;
    }
    return draft;
  } catch {
    return null;
  }
}

export function clearDraft(): void {
  localStorage.removeItem(DRAFT_KEY);
}

export async function generateScript(
  productInfo: ProductInfo,
  duration: number = 30,
  locale: string = 'en-US'
): Promise<ScriptGenerationResult> {
  // Credit check: 20 credits for script generation
  const { sufficient } = await billingService.ensureCredits('SCRIPT_GENERATION');
  if (!sufficient) {
    throw new Error('Insufficient credits for script generation.');
  }

  const mode = productInfo.scriptMode || 'original';
  const framework = productInfo.frameworkType || 'Hook-Body-CTA';

  // Build prompt using master prompt system (from Extension)
  const productData = {
    name: productInfo.name,
    category: productInfo.category,
    features: productInfo.features,
    uniqueValue: productInfo.productAdvantage,
    price: productInfo.price,
  };

  let prompt: string;
  switch (mode) {
    case 'original':
      prompt = createScriptRewritePrompt(
        productData, duration, locale, framework,
        productInfo.videoAnalysisResult, undefined,
      );
      break;
    case 'reference':
      prompt = createScriptRewritePrompt(
        productData, duration, locale, framework,
        productInfo.videoAnalysisResult, productInfo.referenceScript,
      );
      break;
    case 'custom':
      if (productInfo.customFramework) {
        prompt = createExclusiveScriptPrompt(
          productData, productInfo.customFramework, duration, locale,
          productInfo.videoAnalysisResult,
        );
      } else {
        prompt = createScriptRewritePrompt(productData, duration, locale, framework);
      }
      break;
    default:
      prompt = createScriptRewritePrompt(productData, duration, locale, framework);
  }

  const request: GenerateContentRequest = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    systemInstruction: {
      parts: [{
        text: 'You are an elite TikTok content strategist and scriptwriter with deep expertise in viral content creation, product placement, and audience psychology. Output strict structured JSON only.',
      }],
    },
    generationConfig: {
      ...SCRIPT_GENERATION_CONFIG,
      maxOutputTokens: 8192,
    },
  };

  // Retry with exponential backoff
  let lastError: Error | null = null;
  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await proxyGeminiGenerate({ model: 'gemini-3-flash-preview', request, timeoutMs: 120_000 });
      const text = extractGeminiText(response);
      if (!text) throw new Error('AI returned empty response');

      const parsed = JSON.parse(cleanJsonResponse(text)) as ScriptGenerationResult;

      // Scene validation — use master validation from Extension prompts
      const sceneValidation = validateScriptScenes(parsed.scriptContent?.scenes, duration);
      if (!sceneValidation.valid) {
        console.warn('[ScriptGenerator] Scene validation failed:', sceneValidation.issues, 'attempt', attempt);
        if (attempt < MAX_RETRIES) {
          await new Promise(r => setTimeout(r, RETRY_DELAYS[attempt]));
          continue;
        }
      }

      // Calculate quality score using master scoring (Extension-grade)
      parsed.scriptContent.metadata.qualityScore = calculateMasterQualityScore(parsed);

      // Charge credits
      await billingService.charge('SCRIPT_GENERATION');

      // Save to library (non-blocking — don't lose result if save fails)
      try {
        await resourceLibraryService.createScript({
          scriptTitle: parsed.scriptContent.metadata.title || `${productInfo.name} Script`,
          scriptDescription: parsed.categoryOptimization?.contentStrategy || '',
          scriptType: 'tiktok',
          scriptContent: parsed.scriptContent.scenes
            .map(s => `[${s.timeRange}] ${s.visualDescription}\n${s.originalDialogue}`)
            .join('\n\n'),
          wordCount: parsed.scriptContent.scenes.reduce((acc, s) => acc + (s.originalDialogue?.length || 0), 0),
          // estimatedDuration: duration,
          status: 1,
        });
      } catch (saveErr) {
        console.warn('[ScriptGenerator] Library save failed (result still returned):', saveErr);
      }

      return parsed;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.warn(`[ScriptGenerator] Attempt ${attempt} failed:`, lastError.message);

      if (attempt < MAX_RETRIES) {
        await new Promise(r => setTimeout(r, RETRY_DELAYS[attempt]));
      }
    }
  }

  throw lastError || new Error('Script generation failed after retries.');
}

/**
 * Format script result as plain text for download/copy
 */
/** Re-export category utilities from master prompt system */
export { CATEGORY_STRATEGIES, getSupportedCategories, getCategoryStrategy, matchCategoryKey } from '@/constants/scriptRewritePrompts';

export function formatScriptAsText(result: ScriptGenerationResult): string {
  const lines = [
    `# ${result.scriptContent.metadata.title}`,
    `Duration: ${result.scriptContent.metadata.duration}s | Framework: ${result.scriptContent.metadata.framework}`,
    `Product: ${result.scriptContent.metadata.productName}`,
    `Viral Score: ${result.scriptContent.metadata.viralScore}/10 | Conversion: ${result.scriptContent.metadata.conversionScore}/10`,
    '',
    '## Script',
    '',
  ];

  for (const scene of result.scriptContent.scenes) {
    lines.push(`### [${scene.timeRange}] ${scene.sceneType}`);
    lines.push(`Visuals: ${scene.visualDescription}`);
    lines.push(`Actions: ${scene.characterActions}`);
    lines.push(`Dialogue: "${scene.originalDialogue}"`);
    if ((scene.translatedDialogue || scene.chineseDialogue) && (scene.translatedDialogue || scene.chineseDialogue) !== scene.originalDialogue) {
      lines.push(`Translation: ${scene.translatedDialogue || scene.chineseDialogue}`);
    }
    lines.push(`Direction: ${scene.visualDirection}`);
    lines.push(`Product: ${scene.productIntegration}`);
    lines.push(`Tone: ${scene.emotionalTone}`);
    lines.push('');
  }

  lines.push(`## CTA: ${result.scriptContent.ctaDesign.primary} (${result.scriptContent.ctaDesign.timing})`);
  lines.push('');
  lines.push('## Shooting Tips');
  result.executionGuidance.shootingTips.forEach(t => lines.push(`- ${t}`));
  lines.push('');
  lines.push('## Publish Strategy');
  lines.push(`Best Time: ${result.executionGuidance.publishStrategy.bestTime}`);
  lines.push(`Caption: ${result.executionGuidance.publishStrategy.caption}`);
  lines.push(`Hashtags: ${result.executionGuidance.publishStrategy.hashtags.join(' ')}`);

  return lines.join('\n');
}
