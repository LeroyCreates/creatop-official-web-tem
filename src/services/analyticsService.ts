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
  // ─── Page ────────────────────────────────────────────────────────────────────
  /** SPA route change — fired on every pathname change via RouteTracker */
  pageView: (pagePath: string, pageTitle?: string) =>
    track('page_view', { page_path: pagePath, page_title: pageTitle || document.title }),

  // ─── Navigation ──────────────────────────────────────────────────────────────
  /** Navbar dropdown opened */
  navDropdownOpen: (dropdownName: 'free_tool' | 'featured_tool' | 'resources') =>
    track('nav_dropdown_open', { dropdown: dropdownName }),

  /** Click on a link inside a navbar dropdown */
  navLinkClick: (label: string, href: string, dropdown: string) =>
    track('nav_link_click', { label, href, dropdown }),

  // ─── CTAs ─────────────────────────────────────────────────────────────────────
  /** Any prominent call-to-action button */
  ctaClick: (label: string, location: string, destination?: string) =>
    track('cta_click', { label, cta_location: location, destination: destination || '' }),

  // ─── Content / Resources ─────────────────────────────────────────────────────
  /** Article card clicked on a collection listing page */
  articleCardClick: (slug: string, collection: string, position: number) =>
    track('article_card_click', { slug, collection, card_position: position }),

  /** Article page fully loaded and viewed */
  articleView: (slug: string, collection: string, title: string, readTimeMin: number) =>
    track('article_view', { slug, collection, title, read_time_min: readTimeMin }),

  /** Scroll depth milestones (25 / 50 / 75 / 100) */
  articleScrollDepth: (slug: string, collection: string, depthPct: 25 | 50 | 75 | 100) =>
    track('article_scroll_depth', { slug, collection, depth_pct: depthPct }),

  /** CTA inside an article clicked (e.g. "Try the tool") */
  articleCtaClick: (slug: string, collection: string, ctaLabel: string) =>
    track('article_cta_click', { slug, collection, cta_label: ctaLabel }),

  // ─── Tools ────────────────────────────────────────────────────────────────────
  /** Tool card clicked on /tools listing page */
  toolCardClick: (toolSlug: string, position: number) =>
    track('tool_card_click', { tool_slug: toolSlug, card_position: position }),

  /** /tools/:slug detail page viewed */
  toolDetailView: (toolSlug: string) =>
    track('tool_detail_view', { tool_slug: toolSlug }),

  /** "Use this tool" button on detail page clicked */
  toolUseClick: (toolSlug: string) =>
    track('tool_use_click', { tool_slug: toolSlug }),

  /** Tool usage — fired when user switches to a tool tab */
  toolUse: (toolName: string, mode?: string) =>
    track('tool_use', { tool_name: toolName, mode: mode || 'default' }),

  // ─── Free Tool actions ────────────────────────────────────────────────────────
  /** A free tool produced a result */
  freeToolAction: (toolSlug: string, action: string, extraParams?: Record<string, string | number>) =>
    track('free_tool_action', { tool_slug: toolSlug, action, ...(extraParams || {}) }),

  // ─── AI Tool results ──────────────────────────────────────────────────────────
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

  // ─── Pricing ──────────────────────────────────────────────────────────────────
  /** Pricing section scrolled into view */
  pricingView: () => track('pricing_section_view'),

  /** Payment funnel */
  purchaseInit: (planName: string) =>
    track('begin_checkout', { plan_name: planName }),
  purchaseComplete: (planName: string, value: number) =>
    track('purchase', { plan_name: planName, value, currency: 'USD' }),

  // ─── Auth ─────────────────────────────────────────────────────────────────────
  /** Login modal opened */
  loginModalOpen: (trigger: string) =>
    track('login_modal_open', { trigger }),
  signUp: (method: string) => track('sign_up', { method }),
  login: (method: string) => track('login', { method }),

  // ─── Downloads ────────────────────────────────────────────────────────────────
  /** Video / audio download */
  videoDownload: (source: 'analyzer' | 'downloader' | 'free-tools', type: 'video' | 'audio') =>
    track('video_download', { source, download_type: type }),

  /** Credit events */
  insufficientCredits: (toolName: string, required: number) =>
    track('insufficient_credits', { tool_name: toolName, credits_required: required }),
};
