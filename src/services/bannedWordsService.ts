/**
 * Banned Words Checker Service — Web version
 * Scans text for TikTok banned/restricted words using Gemini
 */
import {
  proxyGeminiGenerate,
  extractGeminiText,
  cleanJsonResponse,
  type GenerateContentRequest,
} from './aiProxyClient';
import { billingService } from '@/services/billingService';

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

export async function checkBannedWords(
  text: string,
  locale: string = 'en-US'
): Promise<BannedWordsResult> {
  if (!text.trim()) {
    return {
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
  }

  const currentBal = await billingService.getCurrentBalance();
  if (currentBal === null || currentBal < 1) {
    throw new Error('Insufficient credits. Please Top Up.');
  }

  const prompt = createBannedWordsPrompt(text, locale);

  const request: GenerateContentRequest = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    systemInstruction: {
      parts: [
        {
          text: 'You are a professional content compliance expert. Output structured JSON results quickly and accurately.',
        },
      ],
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
  await billingService.consumeCredits({ costPriceCode: 'PROHIBITED_WORDS_INSPECT' });
  return parsed;
}
