/**
 * Script Generator Service — Web version
 */
import {
  proxyGeminiGenerate,
  extractGeminiText,
  cleanJsonResponse,
  type GenerateContentRequest,
} from './aiProxyClient';

export interface ProductInfo {
  name: string;
  features: string;
  audience: string;
  scene?: string;
  notes?: string;
  category?: string;
  price?: string;
}

export interface ScriptGenerationResult {
  scriptTitle: string;
  targetAudience: string;
  estimatedDuration: string;
  keyPoints: string[];
  scenes: Array<{
    timeRange: string;
    sceneDescription: string;
    characterAction: string;
    dialogue: string;
    subtitle: string;
    bgm: string;
    keyTechnique: string;
    note?: string;
  }>;
  productionGuide?: {
    lightingTips: string;
    cameraAngles: string;
    editingTips: string;
    hashtagSuggestions: string[];
  };
}

function createScriptPrompt(
  productInfo: ProductInfo,
  duration: number = 30,
  locale: string = 'en-US'
): string {
  const isZh = locale.startsWith('zh');

  return `${isZh
    ? '你是顶级短视频脚本创作专家，拥有10年以上爆款视频制作经验。'
    : 'You are a top-tier short video script expert with 10+ years of viral video production experience.'}

${isZh ? '## 产品信息' : '## Product Information'}
- ${isZh ? '产品名称' : 'Product Name'}: ${productInfo.name || 'General product'}
- ${isZh ? '核心特点' : 'Core Features'}: ${productInfo.features || 'N/A'}
- ${isZh ? '目标受众' : 'Target Audience'}: ${productInfo.audience || 'General'}
- ${isZh ? '使用场景' : 'Usage Scene'}: ${productInfo.scene || 'N/A'}
- ${isZh ? '品类' : 'Category'}: ${productInfo.category || 'N/A'}
- ${isZh ? '价格' : 'Price'}: ${productInfo.price || 'N/A'}
- ${isZh ? '备注' : 'Notes'}: ${productInfo.notes || 'N/A'}
- ${isZh ? '目标时长' : 'Target Duration'}: ${duration}s

${isZh ? '请严格按以下JSON格式输出：' : 'Output strictly in this JSON format:'}

{
  "scriptTitle": "Script title",
  "targetAudience": "Target audience description",
  "estimatedDuration": "${duration}",
  "keyPoints": ["Key point 1", "Key point 2", "Key point 3"],
  "scenes": [
    {
      "timeRange": "0-3s",
      "sceneDescription": "Visual description",
      "characterAction": "Character action/expression",
      "dialogue": "Dialogue content",
      "subtitle": "Subtitle text",
      "bgm": "BGM suggestion",
      "keyTechnique": "Production key point",
      "note": "Additional notes"
    }
  ],
  "productionGuide": {
    "lightingTips": "Lighting suggestions",
    "cameraAngles": "Camera angle suggestions",
    "editingTips": "Editing tips",
    "hashtagSuggestions": ["#tag1", "#tag2"]
  }
}`;
}

export async function generateScript(
  productInfo: ProductInfo,
  duration: number = 30,
  locale: string = 'en-US'
): Promise<ScriptGenerationResult> {
  const prompt = createScriptPrompt(productInfo, duration, locale);

  const request: GenerateContentRequest = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    systemInstruction: {
      parts: [
        {
          text: 'You are a professional TikTok content strategist. Output structured JSON scripts.',
        },
      ],
    },
    generationConfig: {
      temperature: 0.4,
      topK: 30,
      topP: 0.8,
      maxOutputTokens: 4096,
    },
  };

  const response = await proxyGeminiGenerate({ model: 'gemini-2.5-flash', request });
  const text = extractGeminiText(response);
  if (!text) throw new Error('AI returned empty response');

  return JSON.parse(cleanJsonResponse(text));
}
