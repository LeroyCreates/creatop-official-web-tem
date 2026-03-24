/**
 * Credit system constants — aligned with extension version.
 * Central source of truth for credit costs and backend cost codes.
 */

export type CreditEvent =
  | 'T_AI_FETCH'
  | 'VIDEO_ANALYSIS'
  | 'VIDEO_ANALYSIS_DEEP'
  | 'SCRIPT_GENERATION'
  | 'VIOLATION_TEXT'
  | 'VIOLATION_VIDEO'
  | 'DEEP_CHAT';

/** Credits consumed per operation */
export const CREDITS_MAP: Record<CreditEvent, number> = {
  T_AI_FETCH: 2,
  VIDEO_ANALYSIS: 20,
  VIDEO_ANALYSIS_DEEP: 40,
  SCRIPT_GENERATION: 20,
  VIOLATION_TEXT: 8,
  VIOLATION_VIDEO: 8,
  DEEP_CHAT: 15,
};

/** Maps frontend event to backend costPriceCode */
export const CREDIT_CODE_MAP: Record<CreditEvent, string> = {
  T_AI_FETCH: 'VIDEO_SPECIAL_GET',
  VIDEO_ANALYSIS: 'MAIN_VIDEO_ANALYSIS',
  VIDEO_ANALYSIS_DEEP: 'DEEP_VIDEO_ANALYSIS',
  SCRIPT_GENERATION: 'MAIN_SCRIPT_IMITATION',
  VIOLATION_TEXT: 'PROHIBITED_WORDS_INSPECT',
  VIOLATION_VIDEO: 'PROHIBITED_WORDS_INSPECT',
  DEEP_CHAT: 'MAIN_DEPTH_CHAT_INQUIRY',
};

/** Human-readable labels for credit events */
export const CREDIT_EVENT_LABELS: Record<CreditEvent, string> = {
  T_AI_FETCH: 'AI Fetch',
  VIDEO_ANALYSIS: 'Video Analysis',
  VIDEO_ANALYSIS_DEEP: 'Deep Video Analysis',
  SCRIPT_GENERATION: 'Script Generation',
  VIOLATION_TEXT: 'Text Violation Check',
  VIOLATION_VIDEO: 'Video Violation Check',
  DEEP_CHAT: 'Deep Chat',
};
