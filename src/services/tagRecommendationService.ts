/**
 * Smart Tag Recommendation Service
 * Uses AI to suggest relevant tags for resource library items
 * Cost: 2 credits (T_AI_FETCH)
 */
import {
  proxyGeminiGenerate,
  extractGeminiText,
  type GenerateContentRequest,
} from './aiProxyClient';
import { billingService } from './billingService';

export async function recommendTags(content: {
  title: string;
  description: string;
  type: 'video' | 'script';
}): Promise<string[]> {
  const { sufficient } = await billingService.ensureCredits('T_AI_FETCH');
  if (!sufficient) {
    throw new Error('Insufficient credits for tag recommendation.');
  }

  const prompt = `Analyze this ${content.type} and suggest 5-8 relevant tags for categorization and search.

Title: ${content.title}
Description: ${content.description.slice(0, 500)}

Return ONLY a JSON array of tag strings (e.g., ["tag1", "tag2", ...]). No explanation.`;

  const request: GenerateContentRequest = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 256,
    },
  };

  const response = await proxyGeminiGenerate({
    model: 'gemini-3-flash-preview',
    request,
  });

  const text = extractGeminiText(response);
  if (!text) return [];

  try {
    const cleaned = text.replace(/```json\n?|\n?```/g, '').trim();
    const tags = JSON.parse(cleaned);
    if (Array.isArray(tags)) {
      await billingService.charge('T_AI_FETCH');
      return tags.map(String).slice(0, 8);
    }
    return [];
  } catch {
    return [];
  }
}
