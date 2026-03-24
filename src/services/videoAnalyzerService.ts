/**
 * Video Analyzer Service — Web version
 * Fetches TikTok video data via TikHub proxy + AI analysis via Gemini proxy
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
  };
}

function createAnalysisPrompt(videoDuration?: number, locale: string = 'en-US'): string {
  const languageMap: Record<string, string> = {
    'zh-CN': '中文',
    'en-US': 'English',
    'id-ID': 'Bahasa Indonesia',
    'fr-FR': 'Français',
    'ja-JP': '日本語',
    'es-ES': 'Español',
    'de-DE': 'Deutsch',
    'pt-BR': 'Português',
    'ru-RU': 'Русский',
    'ar-SA': 'العربية'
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
  },
  "deepInsights": {
    "comprehensiveAnalysis": "${isChinese ? '基于以上所有分析维度（视频表现数据、内容特征、核心爆点、热门因素、分镜细节、优化建议），撰写一份300-400字的深度洞察报告。要求：1) 整合所有数据维度，分析内容的叙事结构、视觉语言、节奏设计；2) 从传播学角度解析受众心理需求和行为驱动逻辑；3) 提供系统性的优化策略和执行路径；4) 分析当前平台趋势和竞争格局；5) 使用专业术语，深度有见地，避免泛泛而谈。必须达到300-400字的深度分析。' : 'Based on all the analysis dimensions above (video performance data, content characteristics, core hotspots, popular factors, scene breakdown details, optimization advice), write a comprehensive in-depth insight report of 300-400 words. Requirements: 1) Integrate all data dimensions to analyze narrative structure, visual language, and pacing design; 2) Analyze audience psychological needs and behavioral driving logic from a communication studies perspective; 3) Provide systematic optimization strategies and execution paths; 4) Analyze current platform trends and competitive landscape; 5) Use professional terminology, provide deep insights, avoid superficial generalizations. MUST reach 300-400 words of in-depth analysis.'}"
  }
}

${isChinese ? `🚨 **绝对必须遵守的强制要求（违反将视为严重错误）**：
1. **时间轴必须严格连续**：首段 'startTime' 固定为0，自第二段起 'startTime' 必须与上一段的 'endTime' 完全一致（允许±0.01秒浮动）。
2. **公式不可违背**：每段都要满足 'duration = endTime - startTime'，禁止填写与公式不符的数字，严禁出现负数或0。
3. **覆盖必须完整**：最后一段 'endTime' 必须等于视频总时长 'videoDuration'，中间严禁出现任何未覆盖或重复的秒数。
4. **输出前需自检**：按照顺序核对 '0 → 片段1.endTime → 片段2.startTime → … → 视频结尾'，发现异常必须重算后再输出。
5. **台词绝不允许省略**：'originalDialogue' 必须逐字记录画面中出现的全部原文台词，'chineseDialogue' 必须对上述台词逐句翻译且不能删减、合并或概述，发现少字、漏句立即重算。
6. **标签数量限制**：contentTags 必须严格限制为 **3个** 最相关的标签，多一个都不行。

📋 **技术规范**：
6. 严格按JSON格式输出，不允许任何格式错误

🎯 **核心分析要求（必须严格执行）**：
7. **coreHotspots 核心爆点分析框架**：
   - 必须运用痛点/爽点/共鸣点/稀缺点四维分析法
   - 精准识别最核心的吸引力机制，一针见血
8. **popularFactors 热门因素分析框架**：
   - 必须从社会认同、情感共振、算法匹配三个维度剖析底层逻辑` : `🚨 **ABSOLUTE MANDATORY REQUIREMENTS (Violations are critical errors)**:
1. **Continuous Timeline**: The first 'startTime' MUST be 0. For all subsequent scenes, 'startTime' MUST EXACTLY MATCH the previous scene's 'endTime'.
2. **Formula Compliance**: Each scene MUST satisfy 'duration = endTime - startTime'. NO negative numbers or 0.
3. **Full Coverage**: The final 'endTime' MUST equal the total video duration. NO gaps or overlapping seconds allowed.
4. **Self-Check Before Output**: Sequentially verify '0 → Scene1.endTime → Scene2.startTime → ... → Video End'. Recalculate if anomalies are found.
5. **No Dialogue Omissions**: 'originalDialogue' MUST capture ALL spoken words verbatim. 'chineseDialogue' (if applicable) MUST translate sentence-by-sentence with zero omissions or summarizations. Recalculate if any words are missing.
6. **Tag Limit**: 'contentTags' MUST be limited to EXACTLY 3 tags.

📋 **Technical Specifications**:
6. Strictly output in valid JSON format.

🎯 **Core Analysis Requirements**:
7. **coreHotspots Framework**: Must analyze based on pain points, wow moments, relatability, and scarcity. Be extremely precise.
8. **popularFactors Framework**: Must analyze underlying logical factors: social proof, emotional resonance, and algorithmic fit.`}`;

  return basePrompt;
}

export async function analyzeVideoByUrl(
  shareUrl: string,
  locale: string = 'en-US'
): Promise<VideoAnalysisResult> {
  const currentBal = await billingService.getCurrentBalance();
  if (currentBal === null || currentBal < 1) {
    throw new Error('Insufficient credits. Please Top Up.');
  }

  // Step 1: Fetch video metadata via TikHub
  console.log('[VideoAnalyzer] Fetching video data for:', shareUrl);
  let videoMeta: any = {};
  let videoDuration = 0;
  let viewCount = 0, likeCount = 0, commentCount = 0, shareCount = 0, authorName = 'Unknown', authorFollowers = 0;
  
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
    }
    console.log('[VideoAnalyzer] TikHub data received, duration:', videoDuration);
  } catch (err) {
    console.warn('[VideoAnalyzer] TikHub fetch failed, proceeding with URL only:', err);
  }

  const prompt = createAnalysisPrompt(videoDuration > 0 ? videoDuration : undefined, locale);
  const contextText = videoMeta
    ? `Video URL: ${shareUrl}\nVideo metadata summary: Duration ${videoDuration}s, Author ${authorName}, Views ${viewCount}, Likes ${likeCount}.\nFull Metadata: ${JSON.stringify(videoMeta).slice(0, 3000)}`
    : `Video URL: ${shareUrl}`;

  const request: GenerateContentRequest = {
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: contextText
          },
          {
            text: prompt
          },
        ],
      },
    ],
    systemInstruction: {
      parts: [
        {
          text: 'You are an elite TikTok video analyst. Output extremely precise, professional, and structured JSON analysis.',
        },
      ],
    },
    generationConfig: {
      temperature: 0.4,
      topK: 40,
      topP: 0.9,
      maxOutputTokens: 8192,
    },
  };

  console.log('[VideoAnalyzer] Calling Gemini for analysis...');
  const response = await proxyGeminiGenerate({
    model: 'gemini-2.5-flash',
    request,
    timeoutMs: 120_000,
  });

  const rawText = extractGeminiText(response);
  const jsonText = cleanJsonResponse(rawText);

  try {
    const parsed = JSON.parse(jsonText) as VideoAnalysisResult;
    
    // Inject real performance data if available
    if (viewCount > 0) {
      if (!parsed.videoOverview.performance) parsed.videoOverview.performance = { views: '0', likes: '0', comments: '0', shares: '0' };
      parsed.videoOverview.performance.views = viewCount.toString();
      parsed.videoOverview.performance.likes = likeCount.toString();
      parsed.videoOverview.performance.comments = commentCount.toString();
      parsed.videoOverview.performance.shares = shareCount.toString();
    }

    // Consume credits & Save to library
    await billingService.consumeCredits({ costPriceCode: 'MAIN_VIDEO_ANALYSIS' });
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
      analysisStatus: 'completed'
    });
    return parsed;
  } catch (err) {
    console.error('[VideoAnalyzer] JSON parse failed. Raw AI Response:\n', rawText);
    throw new Error('Analysis incomplete or AI produced invalid JSON. Please try again.');
  }
}