/**
 * Banned Words Checker Service — Web version (fully aligned with extension)
 * 8-category violation detection with confidence scoring, position tracking,
 * Chinese advertising law compliance, and multi-platform rules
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
import {
  buildViolationDetectionPrompt,
  VIOLATION_CATEGORIES,
  type PlatformRuleSet,
} from '@/constants/violationPrompts';

export type ViolationInputType = 'text' | 'video';

export interface ViolationPosition {
  start: number;
  end: number;
}

export interface BannedWordViolation {
  word: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  category: string;
  confidence: number;
  position?: ViolationPosition;
  reason: string;
  suggestion: string;
  replacement: string;
  context?: string;
}

export interface CategoryBreakdown {
  absolute_claims: number;
  medical_health: number;
  explicit_content: number;
  fraud_deception: number;
  hate_discrimination: number;
  superstition: number;
  authority_claims: number;
  time_pressure: number;
}

export interface BannedWordsResult {
  status: 'clean' | 'violations_found';
  violations: BannedWordViolation[];
  summary: {
    totalViolations: number;
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    overallRisk: 'low' | 'medium' | 'high' | 'critical';
    complianceScore: number;
    categoryBreakdown: CategoryBreakdown;
  };
  suggestions: string[];
  /** Original scanned text (for position-based highlighting) */
  scannedText?: string;
}

const EMPTY_RESULT: BannedWordsResult = {
  status: 'clean',
  violations: [],
  summary: {
    totalViolations: 0,
    criticalCount: 0,
    highCount: 0,
    mediumCount: 0,
    lowCount: 0,
    overallRisk: 'low',
    complianceScore: 100,
    categoryBreakdown: {
      absolute_claims: 0,
      medical_health: 0,
      explicit_content: 0,
      fraud_deception: 0,
      hate_discrimination: 0,
      superstition: 0,
      authority_claims: 0,
      time_pressure: 0,
    },
  },
  suggestions: [],
};

/**
 * Normalize and validate the AI response to ensure all fields exist
 */
function normalizeResult(raw: any, scannedText: string): BannedWordsResult {
  const violations: BannedWordViolation[] = (raw.violations || []).map((v: any) => ({
    word: v.word || '',
    severity: (['critical', 'high', 'medium', 'low'].includes(v.severity) ? v.severity : 'medium') as BannedWordViolation['severity'],
    category: v.category || 'unknown',
    confidence: typeof v.confidence === 'number' ? Math.min(1, Math.max(0, v.confidence)) : 0.8,
    position: v.position && typeof v.position.start === 'number' ? { start: v.position.start, end: v.position.end } : undefined,
    reason: v.reason || v.suggestion || '',
    suggestion: v.suggestion || '',
    replacement: v.replacement || v.suggestion || v.word || '',
    context: v.context || '',
  }));

  // Recompute summary from violations for accuracy
  const criticalCount = violations.filter(v => v.severity === 'critical').length;
  const highCount = violations.filter(v => v.severity === 'high').length;
  const mediumCount = violations.filter(v => v.severity === 'medium').length;
  const lowCount = violations.filter(v => v.severity === 'low').length;
  const totalViolations = violations.length;

  // Compute category breakdown
  const categoryBreakdown: CategoryBreakdown = {
    absolute_claims: 0, medical_health: 0, explicit_content: 0,
    fraud_deception: 0, hate_discrimination: 0, superstition: 0,
    authority_claims: 0, time_pressure: 0,
  };
  for (const v of violations) {
    if (v.category in categoryBreakdown) {
      categoryBreakdown[v.category as keyof CategoryBreakdown]++;
    }
  }

  // Compute overall risk
  let overallRisk: BannedWordsResult['summary']['overallRisk'] = 'low';
  if (criticalCount > 0) overallRisk = 'critical';
  else if (highCount > 0) overallRisk = 'high';
  else if (mediumCount > 0) overallRisk = 'medium';

  // Compliance score: start at 100, deduct based on severity
  const deduction = criticalCount * 15 + highCount * 10 + mediumCount * 5 + lowCount * 2;
  const complianceScore = Math.max(0, Math.min(100, 100 - deduction));

  return {
    status: totalViolations > 0 ? 'violations_found' : 'clean',
    violations,
    summary: {
      totalViolations,
      criticalCount,
      highCount,
      mediumCount,
      lowCount,
      overallRisk,
      complianceScore,
      categoryBreakdown,
    },
    suggestions: Array.isArray(raw.suggestions) ? raw.suggestions : [],
    scannedText,
  };
}

async function runComplianceCheck(
  textToScan: string,
  creditEvent: CreditEvent,
  locale: string,
  platform: PlatformRuleSet = 'general'
): Promise<BannedWordsResult> {
  const prompt = buildViolationDetectionPrompt(textToScan, locale, platform);

  const request: GenerateContentRequest = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    systemInstruction: {
      parts: [{
        text: 'You are a professional content compliance expert with deep knowledge of Chinese advertising law (《广告法》), TikTok community guidelines, and platform-specific content policies. Output structured JSON results with precise violation detection, confidence scoring, and position tracking. Be thorough — do not miss any potential violations.',
      }],
    },
    generationConfig: {
      temperature: 0.3,
      topK: 20,
      topP: 0.8,
      maxOutputTokens: 8192,
    },
  };

  const response = await proxyGeminiGenerate({
    model: 'gemini-3-flash-preview',
    request,
  });

  const responseText = extractGeminiText(response);
  if (!responseText) throw new Error('AI returned empty response');

  const parsed = JSON.parse(cleanJsonResponse(responseText));
  const normalized = normalizeResult(parsed, textToScan);

  await billingService.charge(creditEvent);
  return normalized;
}

/**
 * Check text content for banned words (8 credits)
 * @param text - Text content to scan
 * @param locale - UI language
 * @param platform - Target platform for platform-specific rules
 */
export async function checkBannedWords(
  text: string,
  locale: string = 'en-US',
  platform: PlatformRuleSet = 'general'
): Promise<BannedWordsResult> {
  if (!text.trim()) return EMPTY_RESULT;

  const { sufficient } = await billingService.ensureCredits('VIOLATION_TEXT');
  if (!sufficient) {
    throw new Error('Insufficient credits for text violation check.');
  }

  return runComplianceCheck(text, 'VIOLATION_TEXT', locale, platform);
}

/**
 * Check video content for violations by analyzing its metadata (8 credits)
 * @param videoUrl - TikTok video URL
 * @param locale - UI language
 * @param platform - Target platform
 */
export async function checkVideoViolation(
  videoUrl: string,
  locale: string = 'en-US',
  platform: PlatformRuleSet = 'general'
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
        // Also check sticker texts and caption
        detail.sticker_detail?.content || '',
        detail.video?.ai_dynamic_cover_bak?.url_list?.[0] ? '' : '',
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

  return runComplianceCheck(textToScan, 'VIOLATION_VIDEO', locale, platform);
}

/**
 * Apply all suggested replacements to the original text
 * Returns the cleaned text with all violations replaced
 */
export function applyReplacements(result: BannedWordsResult, originalText: string): string {
  if (!result.violations.length || !originalText) return originalText;

  // Sort violations by position (descending) to replace from end to start
  const withPosition = result.violations
    .filter(v => v.position && v.replacement)
    .sort((a, b) => (b.position!.start) - (a.position!.start));

  let cleaned = originalText;
  for (const v of withPosition) {
    const before = cleaned.slice(0, v.position!.start);
    const after = cleaned.slice(v.position!.end);
    cleaned = before + v.replacement + after;
  }

  // Fallback: simple string replacement for violations without position
  const withoutPosition = result.violations.filter(v => !v.position && v.replacement && v.word);
  for (const v of withoutPosition) {
    cleaned = cleaned.split(v.word).join(v.replacement);
  }

  return cleaned;
}

/**
 * Get available violation categories for display
 */
export function getViolationCategories() {
  return VIOLATION_CATEGORIES;
}
