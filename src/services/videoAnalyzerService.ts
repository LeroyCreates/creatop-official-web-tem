/**
 * Video Analyzer Service — Web version (fully aligned with extension)
 * Supports standard (20 CR) and deep (40 CR) analysis modes
 * Supports URL-based and file-upload-based analysis
 * Configurable analysis dimensions
 */
import {
  proxyGeminiGenerate,
  proxyTikHubVideo,
  proxyUploadVideoFile,
  proxyGenerateWithFile,
  extractGeminiText,
  cleanJsonResponse,
  type GenerateContentRequest,
  type GenerateContentResponse,
  type GeminiPart,
} from './aiProxyClient';
import { billingService, isDevBillingBypass } from '@/services/billingService';
import { resourceLibraryService } from '@/services/resourceLibraryService';
import { extractFrameFromBlob } from '@/services/thumbnailService';
import { type CreditEvent } from '@/config/credits';

export type AnalysisMode = 'standard' | 'deep';
export type AnalysisSource = 'url' | 'file';

/** Configurable analysis dimensions */
export interface AnalysisConfig {
  dimensions: {
    visualDescription: boolean;
    characterActions: boolean;
    originalDialogue: boolean;
    translatedDialogue: boolean;
    subtitleText: boolean;
    productionTips: boolean;
    keyFrame: boolean;
  };
  customPrompt?: string;
}

export const DEFAULT_ANALYSIS_CONFIG: AnalysisConfig = {
  dimensions: {
    visualDescription: true,
    characterActions: true,
    originalDialogue: true,
    translatedDialogue: true,
    subtitleText: true,
    productionTips: true,
    keyFrame: true,
  },
};

export interface VideoAnalysisResult {
  videoOverview: {
    title: string;
    contentTags: string[];
    contentSummary: string;
    contentFormat?: string;
    narrativeFramework?: string;
    coreHotspots: string;
    popularFactors: string;
    hookAnalysis?: string;
    performance?: {
      views: string;
      likes: string;
      comments: string;
      shares: string;
    };
  };
  sceneBreakdown: Array<{
    timeRange: string;
    startTime: number;
    endTime: number;
    duration: number;
    sceneDescription: string;
    characterActions: string;
    originalDialogue?: string;
    /** @deprecated Kept for backward compat with saved results */
    chineseDialogue?: string;
    translatedDialogue?: string;
    subtitleText?: string;
    productionTips?: string;
    keyFrame?: string;
  }>;
  videoSuggestions: {
    strengths: string[];
    productHighlights: string[];
    optimizationAdvice: Array<{
      title: string;
      description: string;
      implementation: string;
    }>;
  };
  deepInsights?: {
    comprehensiveAnalysis: string;
    competitiveAnalysis?: string;
    audiencePsychology?: string;
    creativeMethodology?: string;
  };
  videoPlayUrl?: string;
  videoDuration?: number;
  /** Original TikTok share URL — used to refresh expired CDN links */
  shareUrl?: string;
}

const LANGUAGE_MAP: Record<string, string> = {
  'zh-CN': '中文', 'en': 'English', 'en-US': 'English', 'id': 'Bahasa Indonesia', 'id-ID': 'Bahasa Indonesia',
  'fr': 'Français', 'fr-FR': 'Français', 'ja': '日本語', 'ja-JP': '日本語',
  'es': 'Español', 'es-ES': 'Español', 'de': 'Deutsch', 'de-DE': 'Deutsch',
  'pt': 'Português', 'pt-BR': 'Português', 'ru': 'Русский', 'ru-RU': 'Русский',
  'ar': 'العربية', 'ar-SA': 'العربية',
};

function buildSceneFields(config: AnalysisConfig, isChinese: boolean, targetLanguage: string): string {
  const fields: string[] = [
    `"timeRange": "0:00-0:03"`,
    `"startTime": 0`,
    `"endTime": 3`,
    `"duration": 3`,
  ];

  if (config.dimensions.visualDescription) {
    fields.push(`"sceneDescription": "${isChinese ? '简述画面内容' : 'Brief scene description'}"`);
  }
  if (config.dimensions.characterActions) {
    fields.push(`"characterActions": "${isChinese ? '主要动作' : 'Main actions'}"`);
  }
  if (config.dimensions.originalDialogue) {
    fields.push(`"originalDialogue": "${isChinese ? '原文台词（如适用）' : 'Original dialogue (if applicable)'}"`);
  }
  if (config.dimensions.translatedDialogue) {
    fields.push(`"translatedDialogue": "${isChinese ? `将上述台词逐句翻译为${targetLanguage}；严禁省略` : `Translate the dialogue sentence by sentence into ${targetLanguage}; no omissions allowed`}"`);
  }
  if (config.dimensions.subtitleText) {
    fields.push(`"subtitleText": "${isChinese ? '字幕文字' : 'Subtitle text'}"`);
  }
  if (config.dimensions.productionTips) {
    fields.push(`"productionTips": "${isChinese ? '制作要点' : 'Production tips'}"`);
  }
  if (config.dimensions.keyFrame) {
    fields.push(`"keyFrame": "${isChinese ? '关键帧特征描述' : 'Key frame description'}"`);
  }

  return `{\n      ${fields.join(',\n      ')}\n    }`;
}

function createAnalysisPrompt(
  videoDuration?: number,
  locale: string = 'en-US',
  mode: AnalysisMode = 'standard',
  config: AnalysisConfig = DEFAULT_ANALYSIS_CONFIG
): string {
  const targetLanguage = LANGUAGE_MAP[locale] || 'English';
  const isChinese = targetLanguage === '中文';

  const languageInstruction = `[CRITICAL INSTRUCTION: You MUST respond in ${targetLanguage}. All analysis content including title, descriptions, suggestions, tips, and explanations must be in ${targetLanguage}. Keep JSON field names in English but ALL values must be in ${targetLanguage}.]\n\n`;

  const durationInfo = videoDuration
    ? (isChinese ? `视频总时长：${videoDuration}秒` : `Video Duration: ${videoDuration} seconds`)
    : '';

  const customPromptSection = config.customPrompt
    ? `\n${isChinese ? '## 额外分析要求' : '## Additional Analysis Requirements'}\n${config.customPrompt}\n`
    : '';

  const overviewTemplate = isChinese
    ? `你是专业的TikTok视频分析师。请仔细观察视频内容，按JSON格式输出详细分析。${durationInfo}\n\n{
  "videoOverview": {
    "title": "视频标题",
    "contentTags": ["标签1", "标签2", "标签3"],
    "contentSummary": "内容概述，40-60字简述",
    "contentFormat": "内容形式（如：产品测评、教程、Vlog、剧情、搞笑等，2-4个字）",
    "narrativeFramework": "叙事框架（如：顺序叙事、问题-解决、对比展示、悬念反转等，2-6个字）",
    "coreHotspots": "基于痛点/爽点/共鸣点/稀缺点四维框架，识别核心吸引力要素。直击核心，40字内。",
    "popularFactors": "分析社会认同、情感共振与算法适配性。40字内。",
    "hookAnalysis": "分析前3-5秒Hook类型及原因。40字内。"
  },`
    : `You are a professional TikTok video analyst. Analyze the video content carefully and output detailed analysis in JSON format. ${durationInfo}\n\n{
  "videoOverview": {
    "title": "Video Title",
    "contentTags": ["Tag1", "Tag2", "Tag3"],
    "contentSummary": "Content summary (40-50 words)",
    "contentFormat": "Content format (e.g. Product Review, Tutorial, Vlog, Comedy Skit, etc. 2-4 words)",
    "narrativeFramework": "Narrative framework (e.g. Sequential storytelling, Problem-Solution, Before-After, Suspense-Reveal, etc. 2-6 words)",
    "coreHotspots": "Identify core appeal using pain points, wow moments, relatability, or scarcity. Sharp and concise (within 40 words).",
    "popularFactors": "Analyze social proof, emotional resonance, and algorithm fit. Concise (within 40 words).",
    "hookAnalysis": "Identify hook type in first 3-5 seconds and why it works (within 40 words)."
  },`;

  // Deep mode: enhanced analysis sections
  const deepInsightsSection = mode === 'deep'
    ? `
  "deepInsights": {
    "comprehensiveAnalysis": "${isChinese ? '基于以上所有分析维度撰写200-300字的深度洞察报告。整合受众心理、优化策略与可执行方案。' : 'Write a 200-250 word comprehensive analysis integrating all dimensions above. Cover audience psychology, optimization strategies, and an actionable growth roadmap.'}",
    "competitiveAnalysis": "${isChinese ? '分析该视频在同类内容中的竞争优势和差异化定位，80-120字。' : 'Analyze competitive advantages and differentiation among similar content, 80-120 words.'}",
    "audiencePsychology": "${isChinese ? '分析目标受众心理需求与行为动机，80-120字。' : 'Analyze target audience psychology and behavioral motivations, 80-120 words.'}",
    "creativeMethodology": "${isChinese ? '提炼可复用创作方法论与内容SOP，80-120字。' : 'Extract reusable creative methodology and content SOP, 80-120 words.'}"
  }`
    : `
  "deepInsights": {
    "comprehensiveAnalysis": "${isChinese ? '基于以上所有分析维度，撰写100-150字的深度洞察报告。' : 'Based on all analysis dimensions above, write a 100-150 word in-depth insight report.'}"
  }`;

  const sceneFieldsTemplate = buildSceneFields(config, isChinese, targetLanguage);

  const basePrompt = languageInstruction + customPromptSection + overviewTemplate + `
  "sceneBreakdown": [
    ${sceneFieldsTemplate}
  ],
  "videoSuggestions": {
    "strengths": ["${isChinese ? '优点1' : 'Strength 1'}", "${isChinese ? '优点2' : 'Strength 2'}"],
    "productHighlights": ["${isChinese ? '卖点1' : 'Highlight 1'}", "${isChinese ? '卖点2' : 'Highlight 2'}"],
    "optimizationAdvice": [
      {
        "title": "${isChinese ? '建议标题' : 'Suggestion title'}",
        "description": "${isChinese ? '简述问题' : 'Brief problem description'}",
        "implementation": "${isChinese ? '执行方案' : 'Implementation plan'}"
      }
    ]
  },${deepInsightsSection}
}

${isChinese ? `🚨 **绝对必须遵守的强制要求**：
1. **时间轴必须严格连续**：首段 startTime 固定为0，自第二段起 startTime 必须与上一段的 endTime 完全一致。
2. **公式不可违背**：每段都要满足 duration = endTime - startTime。
3. **覆盖必须完整**：最后一段 endTime 必须等于视频总时长。
4. **台词绝不允许省略**。
5. **标签数量限制**：contentTags 必须严格限制为3个。
6. 严格按JSON格式输出。` : `🚨 **ABSOLUTE MANDATORY REQUIREMENTS**:
1. **Continuous Timeline**: First startTime MUST be 0. Each startTime MUST MATCH previous endTime.
2. **Formula Compliance**: duration = endTime - startTime. NO negative or 0.
3. **Full Coverage**: Final endTime MUST equal total video duration.
4. **No Dialogue Omissions**.
5. **Tag Limit**: EXACTLY 3 tags.
6. Strictly output valid JSON.`}`;

  return basePrompt;
}

/**
 * Convert a Blob/File to raw base64 (no data URL prefix).
 * Used only for ≤20MB files that go via inline_data.
 */
async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      resolve(result.split(',')[1]);
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Download a video URL into a Blob (no base64 conversion).
 * Keeping it as a Blob lets us stream-upload large files directly to Google
 * without holding the 33%-inflated base64 in memory.
 */
async function fetchVideoBlob(
  videoUrl: string,
  timeoutMs = 180_000
): Promise<{ blob: Blob; mimeType: string; sizeBytes: number } | null> {
  const MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    console.log('[VideoAnalyzer] Downloading video from:', videoUrl.slice(0, 80) + '...');
    const res = await fetch(videoUrl, { signal: controller.signal });
    if (!res.ok) {
      console.warn('[VideoAnalyzer] Video download HTTP error:', res.status);
      return null;
    }

    const blob = await res.blob();
    if (blob.size > MAX_VIDEO_SIZE) {
      console.warn('[VideoAnalyzer] Video too large:', (blob.size / 1024 / 1024).toFixed(1), 'MB (limit 100MB)');
      return null;
    }

    const mimeType = blob.type || 'video/mp4';
    console.log('[VideoAnalyzer] Video downloaded:', (blob.size / 1024 / 1024).toFixed(1), 'MB, mimeType:', mimeType);
    return { blob, mimeType, sizeBytes: blob.size };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      console.warn('[VideoAnalyzer] Video download timed out');
    } else {
      console.warn('[VideoAnalyzer] Video download failed (likely CORS):', err);
    }
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** ≤20MB → inline_data; >20MB → upload to Files API then generate-with-file */
const FILE_API_THRESHOLD = 20 * 1024 * 1024;

/** Run analysis using a previously uploaded Files API fileUri (single-prompt contract). */
async function runAnalysisWithUploadedFile(
  blob: Blob,
  mimeType: string,
  displayName: string,
  systemText: string,
  userText: string,
  generationConfig: Record<string, unknown>,
  model: string,
  timeoutMs: number
): Promise<GenerateContentResponse> {
  console.log('[VideoAnalyzer] Uploading to backend Files API:', displayName, (blob.size / 1024 / 1024).toFixed(1), 'MB');
  const uploaded = await proxyUploadVideoFile(blob, displayName, mimeType);
  console.log('[VideoAnalyzer] Upload complete, fileUri:', uploaded.uri, 'state:', uploaded.state);

  // generate-with-file takes a single `prompt` string — collapse system + user text.
  const collapsedPrompt = `${systemText}\n\n${userText}`;

  return proxyGenerateWithFile({
    fileUri: uploaded.uri,
    mimeType: uploaded.mimeType || mimeType,
    prompt: collapsedPrompt,
    model,
    generationConfig,
    timeoutMs,
  });
}

/**
 * Analyze a video by TikTok URL
 */
export async function analyzeVideoByUrl(
  shareUrl: string,
  locale: string = 'en-US',
  mode: AnalysisMode = 'standard',
  config: AnalysisConfig = DEFAULT_ANALYSIS_CONFIG
): Promise<VideoAnalysisResult> {
  const isLocal = isDevBillingBypass();
  const creditEvent: CreditEvent = mode === 'deep' ? 'VIDEO_ANALYSIS_DEEP' : 'VIDEO_ANALYSIS';
  if (!isLocal) {
    const { sufficient } = await billingService.ensureCredits(creditEvent);
    if (!sufficient) {
      throw new Error(`Insufficient credits for ${mode} analysis.`);
    }
  }

  // Step 1: Fetch video metadata via TikHub
  console.log('[VideoAnalyzer] Fetching video data for:', shareUrl, 'mode:', mode);
  let videoMeta: any = {};
  let videoDuration = 0;
  let viewCount = 0, likeCount = 0, commentCount = 0, shareCount = 0, authorName = 'Unknown', authorFollowers = 0;
  let videoPlayUrl = '';
  let thumbnailUrl = '';

  try {
    const tikHubResponse = (await proxyTikHubVideo({ share_url: shareUrl })) as any;
    // TikHub API wraps actual data inside a "data" field: { code: 200, data: { aweme_detail: {...} } }
    // The proxy already unwraps one layer, so we get the TikHub response directly.
    // Support both structures: direct aweme_detail or nested under .data
    videoMeta = tikHubResponse?.data || tikHubResponse;
    if (videoMeta?.aweme_detail) {
      videoDuration = Math.round((videoMeta.aweme_detail.video?.duration || 0) / 1000);
      viewCount = videoMeta.aweme_detail.statistics?.play_count || 0;
      likeCount = videoMeta.aweme_detail.statistics?.digg_count || 0;
      commentCount = videoMeta.aweme_detail.statistics?.comment_count || 0;
      shareCount = videoMeta.aweme_detail.statistics?.share_count || 0;
      authorName = videoMeta.aweme_detail.author?.nickname || 'Unknown';
      authorFollowers = videoMeta.aweme_detail.author?.follower_count || 0;
      videoPlayUrl = videoMeta.aweme_detail.video?.play_addr?.url_list?.[0] || '';
      thumbnailUrl = videoMeta.aweme_detail.video?.origin_cover?.url_list?.[0] || videoMeta.aweme_detail.video?.cover?.url_list?.[0] || '';
    }
    console.log('[VideoAnalyzer] TikHub data received, duration:', videoDuration, 'playUrl:', videoPlayUrl ? videoPlayUrl.slice(0, 80) + '...' : '(empty)', 'keys:', videoMeta?.aweme_detail ? Object.keys(videoMeta.aweme_detail.video || {}).join(',') : 'no detail', 'raw keys:', Object.keys(tikHubResponse || {}));
  } catch (err) {
    console.warn('[VideoAnalyzer] TikHub fetch failed, proceeding with URL only:', err);
  }

  // Step 2: Download actual video for visual analysis
  let videoData: { blob: Blob; mimeType: string; sizeBytes: number } | null = null;
  if (videoPlayUrl) {
    videoData = await fetchVideoBlob(videoPlayUrl);
  }
  if (!videoData) {
    console.warn('[VideoAnalyzer] Could not download video — AI will analyze without visual content');
  }

  const prompt = createAnalysisPrompt(videoDuration > 0 ? videoDuration : undefined, locale, mode, config);

  // Build context text with metadata
  let metaSummary = `Video URL: ${shareUrl}`;
  if (videoMeta?.aweme_detail) {
    const metaParts: string[] = [];
    if (videoDuration > 0) metaParts.push(`Duration ${videoDuration}s`);
    if (authorName !== 'Unknown') metaParts.push(`Author ${authorName}`);
    if (viewCount > 0) metaParts.push(`Views ${viewCount}`);
    if (likeCount > 0) metaParts.push(`Likes ${likeCount}`);
    if (metaParts.length > 0) metaSummary += `\nVideo metadata: ${metaParts.join(', ')}.`;
  }

  const systemText = videoData
    ? (mode === 'deep'
      ? 'You are an elite TikTok video analyst and content strategist with expertise in communication theory, consumer psychology, and platform algorithms. You are analyzing the actual video file provided. Provide extremely detailed, professional, and structured deep analysis in JSON format based on what you see and hear in the video.'
      : 'You are an elite TikTok video analyst. You are analyzing the actual video file provided. Output extremely precise, professional, and structured JSON analysis based on the visual and audio content of the video.')
    : (mode === 'deep'
      ? 'You are an elite TikTok video analyst and content strategist with expertise in communication theory, consumer psychology, and platform algorithms. Provide extremely detailed, professional, and structured deep analysis in JSON format.'
      : 'You are an elite TikTok video analyst. Output extremely precise, professional, and structured JSON analysis.');

  const generationConfig = {
    temperature: mode === 'deep' ? 0.5 : 0.4,
    topK: 40,
    topP: 0.9,
    maxOutputTokens: mode === 'deep' ? 32768 : 16384,
    responseMimeType: 'application/json',
  };
  const model = 'gemini-3-flash-preview';
  const timeoutMs = mode === 'deep' ? 300_000 : 180_000;

  // Branch: >20MB videos must use upload + generate-with-file (Vertex AI + Files API).
  // ≤20MB (or no video) stays on inline_data + /generate.
  // Retry once on JSON parse failure (AI occasionally returns malformed JSON).
  const MAX_ATTEMPTS = 2;
  let lastParseError: unknown = null;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
  let response: GenerateContentResponse;
  if (videoData && videoData.sizeBytes > FILE_API_THRESHOLD) {
    console.log('[VideoAnalyzer] Large video (>20MB), using Files API upload path');
    response = await runAnalysisWithUploadedFile(
      videoData.blob,
      videoData.mimeType,
      'tiktok-video.mp4',
      systemText,
      `${metaSummary}\n\n${prompt}`,
      generationConfig,
      model,
      timeoutMs
    );
  } else {
    const requestParts: GeminiPart[] = [];
    if (videoData) {
      const base64 = await blobToBase64(videoData.blob);
      requestParts.push({ inline_data: { mime_type: videoData.mimeType, data: base64 } });
    }
    requestParts.push({ text: metaSummary });
    requestParts.push({ text: prompt });

    const request: GenerateContentRequest = {
      contents: [{ role: 'user', parts: requestParts }],
      systemInstruction: { parts: [{ text: systemText }] },
      generationConfig,
    };

    console.log('[VideoAnalyzer] Calling AI for', mode, 'analysis...', videoData ? '(inline video)' : '(text-only fallback)');
    response = await proxyGeminiGenerate({ model, request, timeoutMs });
  }

  const rawText = extractGeminiText(response);
  const jsonText = cleanJsonResponse(rawText);

  let parsed: VideoAnalysisResult;
  try {
    parsed = JSON.parse(jsonText) as VideoAnalysisResult;
  } catch (err) {
    lastParseError = err;
    if (attempt < MAX_ATTEMPTS) {
      console.warn(`[VideoAnalyzer] JSON parse failed, retrying (${attempt}/${MAX_ATTEMPTS - 1})...`);
      continue;
    }
    console.error('[VideoAnalyzer] JSON parse failed after all retries. Raw AI Response:\n', rawText);
    throw new Error('Analysis incomplete or AI produced invalid JSON. Please try again.');
  }

    // Inject real performance data
    if (viewCount > 0) {
      if (!parsed.videoOverview.performance) {
        parsed.videoOverview.performance = { views: '0', likes: '0', comments: '0', shares: '0' };
      }
      parsed.videoOverview.performance.views = viewCount.toString();
      parsed.videoOverview.performance.likes = likeCount.toString();
      parsed.videoOverview.performance.comments = commentCount.toString();
      parsed.videoOverview.performance.shares = shareCount.toString();
    }

    parsed.videoPlayUrl = videoPlayUrl;
    parsed.videoDuration = videoDuration;
    parsed.shareUrl = shareUrl;

    // Charge credits (skip on localhost for testing)
    if (!isLocal) await billingService.charge(creditEvent);

    // Save to library (non-blocking — don't lose result if save fails)
    try {
      const saveResult = await resourceLibraryService.createAnalysisReport({
        videoInfo: {
          videoUrl: shareUrl,
          canonicalUrl: shareUrl,
          videoTitle: parsed.videoOverview?.title || 'Video Analysis',
          videoDescription: parsed.videoOverview?.contentSummary || '',
          sourcePlatform: 'tiktok',
          authorName,
          authorFollowers,
          duration: videoDuration,
          viewCount,
          likeCount,
          commentCount,
          shareCount,
          thumbnailUrl,
        },
        contentSummary: parsed.videoOverview?.contentSummary,
        coreExplosivePoint: parsed.videoOverview?.coreHotspots,
        hotFactors: parsed.videoOverview?.popularFactors,
        narrativeFramework: parsed.videoOverview?.narrativeFramework,
        contentTags: parsed.videoOverview?.contentTags?.join(','),
        videoHighlights: JSON.stringify(parsed.videoSuggestions?.strengths),
        productSellingPoints: JSON.stringify(parsed.videoSuggestions?.productHighlights),
        optimizationSuggestions: JSON.stringify(parsed.videoSuggestions?.optimizationAdvice),
        analysisStatus: 'completed',
        sceneBreakdowns: parsed.sceneBreakdown,
      });

      // Extract thumbnail from video blob and upload to backend (non-blocking)
      if (saveResult?.videoId && videoData?.blob) {
        extractFrameFromBlob(videoData.blob, 1)
          .then(thumbBlob => resourceLibraryService.uploadThumbnail(saveResult.videoId, thumbBlob))
          .then(() => console.log('[VideoAnalyzer] Thumbnail uploaded for videoId:', saveResult.videoId))
          .catch(err => console.warn('[VideoAnalyzer] Thumbnail upload failed (non-critical):', err));
      }
    } catch (saveErr) {
      console.warn('[VideoAnalyzer] Analysis report save failed (result still returned):', saveErr);
    }

    return parsed;
  } // end retry loop

  // Should not reach here, but safety fallback
  throw new Error('Analysis incomplete or AI produced invalid JSON. Please try again.');
}

/**
 * Analyze a video from a local file upload (multimodal)
 * Sends the video directly to AI for visual analysis
 */
export async function analyzeVideoByFile(
  file: File,
  locale: string = 'en-US',
  mode: AnalysisMode = 'standard',
  config: AnalysisConfig = DEFAULT_ANALYSIS_CONFIG
): Promise<VideoAnalysisResult> {
  const isLocal = isDevBillingBypass();
  const creditEvent: CreditEvent = mode === 'deep' ? 'VIDEO_ANALYSIS_DEEP' : 'VIDEO_ANALYSIS';
  if (!isLocal) {
    const { sufficient } = await billingService.ensureCredits(creditEvent);
    if (!sufficient) {
      throw new Error(`Insufficient credits for ${mode} analysis.`);
    }
  }

  // Validate file
  const MAX_SIZE = 100 * 1024 * 1024; // 100MB
  const ALLOWED_TYPES = ['video/mp4', 'video/quicktime', 'video/webm', 'video/x-matroska'];
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Unsupported file format. Please upload MP4, MOV, WebM, or MKV.');
  }
  if (file.size > MAX_SIZE) {
    throw new Error('文件太大了，请上传小于 100MB 的视频文件。/ File too large. Please upload a video smaller than 100MB.');
  }

  console.log('[VideoAnalyzer] Processing file upload:', file.name, file.size, file.type);

  // Get video duration from file (approximate via metadata)
  let videoDuration = 0;
  try {
    videoDuration = await getVideoDuration(file);
  } catch {
    console.warn('[VideoAnalyzer] Could not determine video duration from file');
  }

  const prompt = createAnalysisPrompt(videoDuration > 0 ? videoDuration : undefined, locale, mode, config);

  const systemText = mode === 'deep'
    ? 'You are an elite TikTok video analyst and content strategist. You are analyzing a directly uploaded video file. Provide extremely detailed, professional, and structured deep analysis in JSON format based on what you see in the video.'
    : 'You are an elite TikTok video analyst. You are analyzing a directly uploaded video file. Output extremely precise, professional, and structured JSON analysis based on the visual content.';

  const metaLine = `Uploaded video file: ${file.name} (${(file.size / 1024 / 1024).toFixed(1)}MB, ${file.type})${videoDuration > 0 ? `, Duration: ${videoDuration}s` : ''}`;

  const generationConfig = {
    temperature: mode === 'deep' ? 0.5 : 0.4,
    topK: 40,
    topP: 0.9,
    maxOutputTokens: mode === 'deep' ? 32768 : 16384,
    responseMimeType: 'application/json',
  };
  const model = 'gemini-3-flash-preview';
  const timeoutMs = mode === 'deep' ? 300_000 : 180_000;

  const MAX_ATTEMPTS = 2;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
  let response: GenerateContentResponse;
  if (file.size > FILE_API_THRESHOLD) {
    console.log('[VideoAnalyzer] Large file (>20MB), using Files API upload path');
    response = await runAnalysisWithUploadedFile(
      file,
      file.type,
      file.name,
      systemText,
      `${metaLine}\n\n${prompt}`,
      generationConfig,
      model,
      timeoutMs
    );
  } else {
    const base64 = await blobToBase64(file);
    const parts: GeminiPart[] = [
      { inline_data: { mime_type: file.type, data: base64 } },
      { text: metaLine },
      { text: prompt },
    ];
    const request: GenerateContentRequest = {
      contents: [{ role: 'user', parts }],
      systemInstruction: { parts: [{ text: systemText }] },
      generationConfig,
    };
    console.log('[VideoAnalyzer] Calling AI for file-based', mode, 'inline analysis...');
    response = await proxyGeminiGenerate({ model, request, timeoutMs });
  }

  const rawText = extractGeminiText(response);
  const jsonText = cleanJsonResponse(rawText);

  let parsed: VideoAnalysisResult;
  try {
    parsed = JSON.parse(jsonText) as VideoAnalysisResult;
  } catch (err) {
    if (attempt < MAX_ATTEMPTS) {
      console.warn(`[VideoAnalyzer] JSON parse failed, retrying (${attempt}/${MAX_ATTEMPTS - 1})...`);
      continue;
    }
    console.error('[VideoAnalyzer] JSON parse failed after all retries. Raw AI Response:\n', rawText);
    throw new Error('Analysis incomplete or AI produced invalid JSON. Please try again.');
  }

    parsed.videoDuration = videoDuration;

    // Charge credits (skip on localhost for testing)
    if (!isLocal) await billingService.charge(creditEvent);

    // Save to library (non-blocking — don't lose result if save fails)
    try {
      const saveResult = await resourceLibraryService.createAnalysisReport({
        videoInfo: {
          videoUrl: `file://${file.name}`,
          canonicalUrl: `file://${file.name}`,
          videoTitle: parsed.videoOverview?.title || file.name,
          videoDescription: parsed.videoOverview?.contentSummary || '',
          sourcePlatform: 'local',
          authorName: 'Local Upload',
          duration: videoDuration,
          viewCount: 0,
          likeCount: 0,
          commentCount: 0,
          shareCount: 0,
        },
        contentSummary: parsed.videoOverview?.contentSummary,
        coreExplosivePoint: parsed.videoOverview?.coreHotspots,
        hotFactors: parsed.videoOverview?.popularFactors,
        narrativeFramework: parsed.videoOverview?.narrativeFramework,
        contentTags: parsed.videoOverview?.contentTags?.join(','),
        videoHighlights: JSON.stringify(parsed.videoSuggestions?.strengths),
        productSellingPoints: JSON.stringify(parsed.videoSuggestions?.productHighlights),
        optimizationSuggestions: JSON.stringify(parsed.videoSuggestions?.optimizationAdvice),
        analysisStatus: 'completed',
        sceneBreakdowns: parsed.sceneBreakdown,
      });

      // Extract thumbnail from uploaded file and upload to backend (non-blocking)
      if (saveResult?.videoId) {
        extractFrameFromBlob(file, 1)
          .then(thumbBlob => resourceLibraryService.uploadThumbnail(saveResult.videoId, thumbBlob))
          .then(() => console.log('[VideoAnalyzer] Thumbnail uploaded for videoId:', saveResult.videoId))
          .catch(err => console.warn('[VideoAnalyzer] Thumbnail upload failed (non-critical):', err));
      }
    } catch (saveErr) {
      console.warn('[VideoAnalyzer] Analysis report save failed (result still returned):', saveErr);
    }

    return parsed;
  } // end retry loop

  throw new Error('Analysis incomplete or AI produced invalid JSON. Please try again.');
}

/**
 * Get video duration from a File using HTMLVideoElement
 */
function getVideoDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    const url = URL.createObjectURL(file);
    video.src = url;

    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Math.round(video.duration));
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load video metadata'));
    };

    // Timeout fallback
    setTimeout(() => {
      URL.revokeObjectURL(url);
      resolve(0);
    }, 5000);
  });
}

/** Re-export types for convenience */
export type { AnalysisConfig as VideoAnalysisConfig };
