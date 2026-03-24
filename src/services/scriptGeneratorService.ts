import {
  proxyGeminiGenerate,
  extractGeminiText,
  cleanJsonResponse,
  type GenerateContentRequest,
} from './aiProxyClient';
import { billingService } from '@/services/billingService';
import { resourceLibraryService } from '@/services/resourceLibraryService';

export interface ProductInfo {
  name: string;
  features: string;
  audience?: string;
  scene?: string;
  notes?: string;
  category?: string;
  price?: string;
  frameworkType?: string; // e.g., 'AIDA', 'PAS', 'Hook-Body-CTA', 'original'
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

function createSuperScriptPrompt(
  productData: ProductInfo,
  duration: number,
  locale: string = 'en-US'
): string {
  const languageMap: Record<string, string> = {
    'zh-CN': '中文',
    'en-US': 'English',
    'id-ID': 'Bahasa Indonesia',
    'fr-FR': 'Français',
    'ja-JP': '日本語',
    'es-ES': 'Español',
    'de-DE': 'Deutsch',
    'pt-BR': 'Português',
    'ru-RU': 'Русский',
    'ar-SA': 'العربية'
  };

  const targetLanguage = languageMap[locale] || 'English';
  const resolvedDuration = duration || 30;
  const resolvedFrameworkType = productData.frameworkType || 'Hook-Body-CTA';
  const resolvedFeatures = productData.features || 'Core features and advantages';
  const resolvedProductName = productData.name || 'Target Product';
  const resolvedCategory = productData.category || 'General';

  const notesBlock = productData.notes
    ? `### 🗒️ Target Audience & Notes\nAudience: ${productData.audience}\nNotes: ${productData.notes}\n`
    : '';

  return `\n[CRITICAL INSTRUCTION: All output MUST be in ${targetLanguage}. This is the highest priority. Keep JSON keys in English, but ALL values in ${targetLanguage}.]\n# 🎬 TikTok Exclusive Script Generation Engine v7.1\n\nYou are a top-tier TikTok content strategy master with a database of 100,000+ viral videos experience.\n\n## 📊 **Input Data Panorama**\n\n### 🛍️ **Target Product Information**\n- Product Name: ${resolvedProductName}\n- Core Features: ${resolvedFeatures}\n- Category: ${resolvedCategory}\n\n${notesBlock}### ⚙️ **Script Framework Configuration**\n- Framework Type: ${resolvedFrameworkType}\n- Target Duration: ${resolvedDuration} seconds\n\n---\n\n## 🧠 **Analysis Engine: 4D Smart Fusion**\n\n### 1️⃣ Core Strategy\n- Core Hook strategy and trigger mechanism\n- Pacing control key nodes\n- Emotional curve\n- Conversion path and CTA logic\n\n### 2️⃣ Product Integration Strategy (Naturalness ≥90%)\n- Match product perfectly with the scene\n- 3D linkage of Emotion/Scene/Sound\n\n### 3️⃣ Script Creation Execution\n- Time continuity: Total duration=${resolvedDuration}s, seamless connection\n- Custom Language: Must use highly native ${targetLanguage} spoken expression\n- Visual Guidance: Camera/Composition/Lighting/Props\n- Output Dialogue: Provide BOTH original dialogue and accurate ${targetLanguage} translation.\n\n### 4️⃣ Quality Prediction\n- Viral potential (1-10)\n- Conversion potential (1-10)\n- Executability and shooting difficulty assessment\n- Recommended A/B test variables\n\n---\n\n## 🎯 **Output Format (STRICT JSON)**\n\n{\n  "scriptAnalysis": {\n    "productIntegration": {\n      "strategy": "Detailed explanation of product integration strategy",\n      "naturalness": 95,\n      "keyMoments": ["8s first appearance", "20s deep display"]\n    }\n  },\n  "scriptContent": {\n    "metadata": {\n      "title": "Script Title (8-12 words, includes core value)",\n      "duration": ${resolvedDuration},\n      "framework": "${resolvedFrameworkType}",\n      "productName": "${resolvedProductName}",\n      "viralScore": 8.5,\n      "conversionScore": 9.0\n    },\n    "scenes": [\n      {\n        "timeRange": "0-3s",\n        "startTime": 0,\n        "endTime": 3,\n        "duration": 3,\n        "sceneType": "Opening Hook",\n        "visualDescription": "Visual description (camera, environment)",\n        "characterActions": "Character actions (expressions, body)",\n        "originalDialogue": "Original spoken dialogue",\n        "chineseDialogue": "Translated dialogue (if necessary, otherwise same)",\n        "subtitleText": "Subtitle text (shortened for screen)",\n        "productionNotes": "Production notes (lighting/props)",\n        "visualDirection": "Detailed visual direction",\n        "productIntegration": "How product appears here (if any)",\n        "emotionalTone": "Emotional tone (anxious/curious/excited)"\n      }\n    ],\n    "ctaDesign": {\n      "primary": "Primary Call to Action",\n      "timing": "CTA timing (seconds)",\n      "style": "CTA style (direct/guide/suspense)"\n    }\n  },\n  "categoryOptimization": {\n    "categoryInsights": "${resolvedCategory} category content characteristics",\n    "targetAudience": "Target audience persona",\n    "contentStrategy": "Content strategy suggestions",\n    "competitiveEdge": "Differentiation advantage"\n  },\n  "executionGuidance": {\n    "shootingTips": [\n      "Shooting tip 1: Camera usage",\n      "Shooting tip 2: Lighting setup"\n    ],\n    "editingAdvice": [\n      "Editing tip 1: Pacing control",\n      "Editing tip 2: Transitions"\n    ],\n    "publishStrategy": {\n      "bestTime": "Best time to publish",\n      "hashtags": ["#tag1", "#tag2"],\n      "caption": "Recommended caption (30-50 words)"\n    }\n  },\n  "performancePrediction": {\n    "expectedViewRate": "Expected View Rate: 75-85%",\n    "expectedEngagement": "Expected Engagement: 8-12%",\n    "conversionPotential": "Conversion Potential: High/Medium/Low",\n    "abTestSuggestions": [\n      "A/B test 1: Test different Hooks",\n      "A/B test 2: Test product appearance timing"\n    ]\n  }\n}\n\n---\n\n## 🏆 **Quality Control Standards**\n\n### ✅ Structural Integrity\n- First scene: startTime=0\n- Last scene: endTime=${resolvedDuration}\n- Adjacent scenes: SceneA.endTime = SceneB.startTime\n- duration = endTime - startTime\n\n### ✅ Content Quality\n- Strict JSON output. No markdown wrappers. No extra text.\n- Must provide high-converting TikTok native dialogue.\n`;
}

export async function generateScript(
  productInfo: ProductInfo,
  duration: number = 30,
  locale: string = 'en-US'
): Promise<ScriptGenerationResult> {
  const currentBal = await billingService.getCurrentBalance();
  if (currentBal === null || currentBal < 1) {
    throw new Error('Insufficient credits. Please Top Up.');
  }

  const prompt = createSuperScriptPrompt(productInfo, duration, locale);

  const request: GenerateContentRequest = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    systemInstruction: {
      parts: [
        {
          text: 'You are an elite TikTok content strategist and scriptwriter. Output strict structured JSON only.',
        },
      ],
    },
    generationConfig: {
      temperature: 0.6,
      topK: 40,
      topP: 0.8,
      maxOutputTokens: 8192,
    },
  };

  const response = await proxyGeminiGenerate({ model: 'gemini-2.5-flash', request, timeoutMs: 120_000 });
  const text = extractGeminiText(response);
  if (!text) throw new Error('AI returned empty response');

  try {
    const parsed = JSON.parse(cleanJsonResponse(text)) as ScriptGenerationResult;
    
    await billingService.consumeCredits({ costPriceCode: 'MAIN_SCRIPT_IMITATION' });
    
    await resourceLibraryService.createScript({
      scriptTitle: parsed.scriptContent.metadata.title || `${productInfo.name} Script`,
      scriptDescription: parsed.categoryOptimization.contentStrategy || '',
      scriptType: 'tiktok',
      scriptContent: parsed.scriptContent.scenes.map(s => `[${s.timeRange}] ${s.visualDescription}\n${s.originalDialogue}`).join('\n\n'),
      wordCount: parsed.scriptContent.scenes.reduce((acc, s) => acc + (s.originalDialogue?.length || 0), 0),
      estimatedDuration: duration,
      status: 1
    });

    return parsed;
  } catch (err) {
    console.error('[ScriptGenerator] Error parsing backend response:', err);
    throw new Error('Script generation completed but returned invalid structure. Please try again.');
  }
}