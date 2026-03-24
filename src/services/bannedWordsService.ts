/**
 * Banned Words Checker Service — Web version (aligned with extension)
 * Supports both text (8 CR) and video URL (8 CR) violation detection
 */
import {
  proxyGeminiGenerate,
  proxyTikHubVideo,
  extractGeminiText,
  cleanJsonResponse,
  type GenerateContentRequest,
} from './aiProxyClient';
import { billingService } from '@/services/billingService';
import { type CreditEvent } from '@/config/credits';

export type ViolationInputType = 'text' | 'video';

export interface BannedWordViolation {
  word: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: string;
  suggestion: string;
  context?: string;
}

export interface BannedWordsResult {
  status: 'clean' | 'violations_found';
  violations: BannedWordViolation[];
  summary: {
    totalViolations: number;
    criticalCount: number;
    riskCount: number;
    overallRisk: 'low' | 'medium' | 'high' | 'critical';
    complianceScore: number;
  };
  suggestions: string[];
}

const EMPTY_RESULT: BannedWordsResult = {
  status: 'clean',
  violations: [],
  summary: {
    totalViolations: 0,
    criticalCount: 0,
    riskCount: 0,
    overallRisk: 'low',
    complianceScore: 100,
  },
  suggestions: [],
};

function createBannedWordsPrompt(text: string, locale: string = 'en-US'): string {
  const isZh = locale.startsWith('zh');

  return `${isZh
    ? '你是TikTok/抖音专业内容合规检测专家。请检测以下文本中的违禁词和敏感内容。'
    : 'You are a TikTok content compliance expert. Scan the following text for banned words and sensitive content.'}

${isZh ? '待检测文本' : 'Text to scan'}:
"""
${text}
"""

${isZh ? '请按以下JSON格式输出检测结果：' : 'Output results in this JSON format:'}

{
  "status": "clean" | "violations_found",
  "violations": [
    {
      "word": "the banned word/phrase",
      "severity": "critical" | "high" | "medium" | "low",
      "category": "category (e.g., violence, drugs, hate speech, sexual, spam)",
      "suggestion": "safe alternative",
      "context": "surrounding text for context"
    }
  ],
  "summary": {
    "totalViolations": 0,
    "criticalCount": 0,
    "riskCount": 0,
    "overallRisk": "low" | "medium" | "high" | "critical",
    "complianceScore": 100
  },
  "suggestions": [
    "General suggestion 1",
    "General suggestion 2"
  ]
}

${isZh
    ? '检测范围：暴力、毒品、仇恨言论、色情、垃圾信息、虚假宣传、版权敏感词。'
    : 'Scan for: violence, drugs, hate speech, sexual content, spam, false claims, copyright-sensitive terms.'}
${isZh ? '如果没有违规内容，status 为 "clean"，violations 为空数组。' : 'If no violations found, set status to "clean" with empty violations array.'}`;
}

async function runComplianceCheck(
  textToScan: string,
  creditEvent: CreditEvent,
  locale: string
): Promise<BannedWordsResult> {
  const prompt = createBannedWordsPrompt(textToScan, locale);

  const request: GenerateContentRequest = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    systemInstruction: {
      parts: [{
        text: 'You are a professional content compliance expert. Output structured JSON results quickly and accurately.',
      }],
    },
    generationConfig: {
      temperature: 0.3,
      topK: 20,
      topP: 0.8,
      maxOutputTokens: 4096,
    },
  };

  const response = await proxyGeminiGenerate({
    model: 'gemini-2.5-flash',
    request,
  });

  const responseText = extractGeminiText(response);
  if (!responseText) throw new Error('AI returned empty response');

  const parsed = JSON.parse(cleanJsonResponse(responseText)) as BannedWordsResult;
  await billingService.charge(creditEvent);
  return parsed;
}

/**
 * Check text content for banned words (8 credits)
 */
export async function checkBannedWords(
  text: string,
  locale: string = 'en-US'
): Promise<BannedWordsResult> {
  if (!text.trim()) return EMPTY_RESULT;

  const { sufficient } = await billingService.ensureCredits('VIOLATION_TEXT');
  if (!sufficient) {
    throw new Error('Insufficient credits for text violation check.');
  }

  return runComplianceCheck(text, 'VIOLATION_TEXT', locale);
}

/**
 * Check video content for violations by analyzing its metadata (8 credits)
 */
export async function checkVideoViolation(
  videoUrl: string,
  locale: string = 'en-US'
): Promise<BannedWordsResult> {
  if (!videoUrl.trim()) return EMPTY_RESULT;

  const { sufficient } = await billingService.ensureCredits('VIOLATION_VIDEO');
  if (!sufficient) {
    throw new Error('Insufficient credits for video violation check.');
  }

  // Fetch video metadata
  let textToScan = '';
  try {
    const meta = (await proxyTikHubVideo({ share_url: videoUrl })) as any;
    const detail = meta?.aweme_detail;
    if (detail) {
      const parts = [
        detail.desc || '',
        detail.author?.nickname || '',
        detail.music?.title || '',
        ...(detail.text_extra?.map((t: any) => t.hashtag_name || '') || []),
        detail.share_info?.share_title || '',
        detail.share_info?.share_desc || '',
      ];
      textToScan = parts.filter(Boolean).join('\n');
    }
  } catch (err) {
    console.warn('[BannedWords] Failed to fetch video metadata:', err);
    throw new Error('Failed to fetch video data. Please check the URL.');
  }

  if (!textToScan.trim()) {
    return EMPTY_RESULT;
  }

  return runComplianceCheck(textToScan, 'VIOLATION_VIDEO', locale);
}
