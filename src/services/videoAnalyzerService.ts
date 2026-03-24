/**
 * Video Analyzer Service — Web version (aligned with extension)
 * Supports standard (20 CR) and deep (40 CR) analysis modes
 */
import {
  proxyGeminiGenerate,
  proxyTikHubVideo,
  extractGeminiText,
  cleanJsonResponse,
  type GenerateContentRequest,
} from './aiProxyClient';
import { billingService } from '@/services/billingService';
import { resourceLibraryService } from '@/services/resourceLibraryService';
import { type CreditEvent } from '@/config/credits';

export type AnalysisMode = 'standard' | 'deep';

export interface VideoAnalysisResult {
  videoOverview: {
    title: string;
    contentTags: string[];
    contentSummary: string;
    coreHotspots: string;
    popularFactors: string;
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
    chineseDialogue?: string;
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
}

function createAnalysisPrompt(videoDuration?: number, locale: string = 'en-US', mode: AnalysisMode = 'standard'): string {
  const languageMap: Record<string, string> = {
    'zh-CN': '中文', 'en-US': 'English', 'id-ID': 'Bahasa Indonesia',
    'fr-FR': 'Français', 'ja-JP': '日本語', 'es-ES': 'Español',
    'de-DE': 'Deutsch', 'pt-BR': 'Português', 'ru-RU': 'Русский', 'ar-SA': 'العربية'
  };

  const targetLanguage = languageMap[locale] || 'English';
  const isChinese = targetLanguage === '中文';

  const languageInstruction = `[CRITICAL INSTRUCTION: You MUST respond in ${targetLanguage}. All analysis content including title, descriptions, suggestions, tips, and explanations must be in ${targetLanguage}. Keep JSON field names in English but ALL values must be in ${targetLanguage}.]\n\n`;

  const durationInfo = videoDuration
    ? (isChinese ? `视频总时长：${videoDuration}秒` : `Video Duration: ${videoDuration} seconds`)
    : '';

  const promptTemplates = {
    zh: `你是专业的TikTok视频分析师。请仔细观察视频内容，按JSON格式输出详细分析。${durationInfo}\n\n{
  "videoOverview": {
    "title": "视频标题",
    "contentTags": ["标签1", "标签2", "标签3"],
    "contentSummary": "内容概述，60-80字简述",
    "coreHotspots": "基于痛点/爽点/共鸣点/稀缺点四维框架，一针见血地识别视频最关键的吸引力要素。要求：专业术语精准表达，直击核心价值，100字内完成深度分析。禁止使用【】等符号开头。",
    "popularFactors": "运用传播学理论分析用户心理触发机制，解构底层传播方法论。重点剖析：社会认同、情感共振、算法机制适配性。要求：理论支撑、逻辑严密，100字内揭示传播密码。禁止使用【】等符号开头。"
  },`,
    en: `You are a professional TikTok video analyst. Analyze the video content carefully and output detailed analysis in JSON format. ${durationInfo}\n\n{
  "videoOverview": {
    "title": "Video Title",
    "contentTags": ["Tag1", "Tag2", "Tag3"],
    "contentSummary": "Content summary (60-80 words)",
    "coreHotspots": "Analyze based on pain points, wow moments, relatability, or scarcity. Don't just describe what happened; explain WHY it hooks users. Provide a sharp, professional interpretation (approx. 3 sentences, within 100 words). Do NOT use any Chinese brackets or prefixes like 【】. ",
    "popularFactors": "Analyze the underlying logic from communication studies and algorithm perspectives. Focus on: social proof, emotional resonance, algorithm fit. Provide theory-backed, logical analysis (approx. 3 sentences, within 100 words). Do NOT use any Chinese brackets or prefixes like 【】. "
  },`
  };

  const selectedOverviewTemplate = isChinese ? promptTemplates.zh : promptTemplates.en;

  // Deep mode: additional analysis sections
  const deepInsightsSection = mode === 'deep'
    ? `
  "deepInsights": {
    "comprehensiveAnalysis": "${isChinese ? '基于以上所有分析维度撰写一份500-800字的深度洞察报告。要求：1) 整合所有数据维度；2) 从传播学角度解析受众心理；3) 提供系统性优化策略；4) 分析平台趋势和竞争格局；5) 提供可执行的增长方案。' : 'Write a 500-800 word comprehensive analysis integrating all dimensions above. Include: 1) Narrative structure and visual language analysis; 2) Audience psychology from communication studies perspective; 3) Systematic optimization strategies; 4) Platform trends and competitive landscape; 5) Actionable growth roadmap.'}",
    "competitiveAnalysis": "${isChinese ? '分析该视频在同类内容中的竞争优势和差异化定位，200-300字' : 'Analyze competitive advantages and differentiation positioning among similar content, 200-300 words'}",
    "audiencePsychology": "${isChinese ? '深度分析目标受众的心理需求、行为动机和决策路径，200-300字' : 'Deep analysis of target audience psychology, behavioral motivations, and decision paths, 200-300 words'}",
    "creativeMethodology": "${isChinese ? '提炼可复用的创作方法论和内容生产SOP，200-300字' : 'Extract reusable creative methodology and content production SOP, 200-300 words'}"
  }`
    : `
  "deepInsights": {
    "comprehensiveAnalysis": "${isChinese ? '基于以上所有分析维度，撰写一份300-400字的深度洞察报告。' : 'Based on all analysis dimensions above, write a 300-400 word in-depth insight report.'}"
  }`;

  const basePrompt = languageInstruction + selectedOverviewTemplate + `
  "sceneBreakdown": [
    {
      "timeRange": "0:00-0:03",
      "startTime": 0,
      "endTime": 3,
      "duration": 3,
      "sceneDescription": "${isChinese ? '简述画面内容' : 'Brief scene description'}",
      "characterActions": "${isChinese ? '主要动作' : 'Main actions'}",
      "originalDialogue": "${isChinese ? '原文台词（如适用）' : 'Original dialogue (if applicable)'}",
      "chineseDialogue": "${isChinese ? '对上述台词逐句翻译；严禁省略' : 'Translate the dialogue sentence by sentence; no omissions allowed'}",
      "subtitleText": "${isChinese ? '字幕文字' : 'Subtitle text'}",
      "productionTips": "${isChinese ? '制作要点' : 'Production tips'}",
      "keyFrame": "${isChinese ? '关键帧特征描述' : 'Key frame description'}"
    }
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

export async function analyzeVideoByUrl(
  shareUrl: string,
  locale: string = 'en-US',
  mode: AnalysisMode = 'standard'
): Promise<VideoAnalysisResult> {
  // Credit check based on mode
  const creditEvent: CreditEvent = mode === 'deep' ? 'VIDEO_ANALYSIS_DEEP' : 'VIDEO_ANALYSIS';
  const { sufficient } = await billingService.ensureCredits(creditEvent);
  if (!sufficient) {
    throw new Error(`Insufficient credits for ${mode} analysis.`);
  }

  // Step 1: Fetch video metadata via TikHub
  console.log('[VideoAnalyzer] Fetching video data for:', shareUrl, 'mode:', mode);
  let videoMeta: any = {};
  let videoDuration = 0;
  let viewCount = 0, likeCount = 0, commentCount = 0, shareCount = 0, authorName = 'Unknown', authorFollowers = 0;
  let videoPlayUrl = '';

  try {
    videoMeta = (await proxyTikHubVideo({ share_url: shareUrl })) as any;
    if (videoMeta?.aweme_detail) {
      videoDuration = Math.round((videoMeta.aweme_detail.video?.duration || 0) / 1000);
      viewCount = videoMeta.aweme_detail.statistics?.play_count || 0;
      likeCount = videoMeta.aweme_detail.statistics?.digg_count || 0;
      commentCount = videoMeta.aweme_detail.statistics?.comment_count || 0;
      shareCount = videoMeta.aweme_detail.statistics?.share_count || 0;
      authorName = videoMeta.aweme_detail.author?.nickname || 'Unknown';
      authorFollowers = videoMeta.aweme_detail.author?.follower_count || 0;
      videoPlayUrl = videoMeta.aweme_detail.video?.play_addr?.url_list?.[0] || '';
    }
    console.log('[VideoAnalyzer] TikHub data received, duration:', videoDuration);
  } catch (err) {
    console.warn('[VideoAnalyzer] TikHub fetch failed, proceeding with URL only:', err);
  }

  const prompt = createAnalysisPrompt(videoDuration > 0 ? videoDuration : undefined, locale, mode);
  const contextText = videoMeta
    ? `Video URL: ${shareUrl}\nVideo metadata summary: Duration ${videoDuration}s, Author ${authorName}, Views ${viewCount}, Likes ${likeCount}.\nFull Metadata: ${JSON.stringify(videoMeta).slice(0, 3000)}`
    : `Video URL: ${shareUrl}`;

  const request: GenerateContentRequest = {
    contents: [
      {
        role: 'user',
        parts: [{ text: contextText }, { text: prompt }],
      },
    ],
    systemInstruction: {
      parts: [
        {
          text: mode === 'deep'
            ? 'You are an elite TikTok video analyst and content strategist. Provide extremely detailed, professional, and structured deep analysis in JSON format.'
            : 'You are an elite TikTok video analyst. Output extremely precise, professional, and structured JSON analysis.',
        },
      ],
    },
    generationConfig: {
      temperature: mode === 'deep' ? 0.5 : 0.4,
      topK: 40,
      topP: 0.9,
      maxOutputTokens: mode === 'deep' ? 16384 : 8192,
    },
  };

  console.log('[VideoAnalyzer] Calling Gemini for', mode, 'analysis...');
  const response = await proxyGeminiGenerate({
    model: 'gemini-2.5-flash',
    request,
    timeoutMs: 120_000,
  });

  const rawText = extractGeminiText(response);
  const jsonText = cleanJsonResponse(rawText);

  try {
    const parsed = JSON.parse(jsonText) as VideoAnalysisResult;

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

    // Charge credits
    await billingService.charge(creditEvent);

    // Save to library
    await resourceLibraryService.createVideo({
      videoUrl: shareUrl,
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
      analysisStatus: 'completed',
    });

    return parsed;
  } catch (err) {
    console.error('[VideoAnalyzer] JSON parse failed. Raw AI Response:\n', rawText);
    throw new Error('Analysis incomplete or AI produced invalid JSON. Please try again.');
  }
}
