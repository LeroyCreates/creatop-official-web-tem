/**
 * GA4 Analytics Service — Web version
 * Uses gtag.js (already loaded in index.html with G-KDLTQCRESY)
 * Wraps common events for type-safe, consistent tracking
 */

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
  }
}

function track(eventName: string, params?: Record<string, string | number | boolean>) {
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
}

export const analytics = {
  /** Page view (auto-tracked by gtag, but useful for SPA route changes) */
  pageView: (pagePath: string, pageTitle?: string) =>
    track('page_view', { page_path: pagePath, page_title: pageTitle || '' }),

  /** Tool usage — fired when a user starts using a tool */
  toolUse: (toolName: string, mode?: string) =>
    track('tool_use', { tool_name: toolName, mode: mode || 'default' }),

  /** Video analysis completed */
  analysisComplete: (durationSeconds: number, mode: string, source: 'url' | 'file') =>
    track('analysis_complete', { duration_seconds: durationSeconds, analysis_mode: mode, source }),

  /** Script generated */
  scriptGenerated: (category: string, framework: string, scriptMode: string, durationTarget: number) =>
    track('script_generated', { product_category: category, framework, script_mode: scriptMode, duration_target: durationTarget }),

  /** Banned words check */
  violationCheck: (inputType: 'text' | 'video', platform: string, violationCount: number, complianceScore: number) =>
    track('violation_check', { input_type: inputType, platform, violation_count: violationCount, compliance_score: complianceScore }),

  /** Deep chat message sent */
  deepChatMessage: (hasContext: boolean) =>
    track('deep_chat_message', { has_analysis_context: hasContext }),

  /** Export action (Excel, text, etc.) */
  exportAction: (exportType: string, toolName: string) =>
    track('export_action', { export_type: exportType, tool_name: toolName }),

  /** Payment funnel */
  purchaseInit: (planName: string) =>
    track('begin_checkout', { plan_name: planName }),
  purchaseComplete: (planName: string, value: number) =>
    track('purchase', { plan_name: planName, value, currency: 'USD' }),

  /** Auth events */
  signUp: (method: string) => track('sign_up', { method }),
  login: (method: string) => track('login', { method }),

  /** Video download */
  videoDownload: (source: 'analyzer' | 'downloader', type: 'video' | 'audio') =>
    track('video_download', { source, download_type: type }),

  /** Credit events */
  insufficientCredits: (toolName: string, required: number) =>
    track('insufficient_credits', { tool_name: toolName, credits_required: required }),
};
