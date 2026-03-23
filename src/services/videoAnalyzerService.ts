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
    sceneDescription: string;
    characterActions: string;
    originalDialogue?: string;
    chineseDialogue?: string;
    subtitleText?: string;
    productionTips?: string;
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

function createAnalysisPrompt(locale: string = 'en-US'): string {
  const isZh = locale.startsWith('zh');

  return `${isZh ? '你是专业的TikTok视频分析师。' : 'You are a professional TikTok video analyst.'}

${isZh ? '请按以下JSON格式输出分析结果：' : 'Output your analysis in the following JSON format:'}

{
  "videoOverview": {
    "title": "Video Title",
    "contentTags": ["Tag1", "Tag2", "Tag3"],
    "contentSummary": "60-80 word summary",
    "coreHotspots": "Core attraction analysis (within 100 words)",
    "popularFactors": "Why it went viral (within 100 words)"
  },
  "sceneBreakdown": [
    {
      "timeRange": "0:00-0:03",
      "sceneDescription": "Scene description",
      "characterActions": "Actions",
      "originalDialogue": "Original dialogue",
      "chineseDialogue": "Chinese translation",
      "subtitleText": "Subtitle text",
      "productionTips": "Production tips"
    }
  ],
  "videoSuggestions": {
    "strengths": ["Strength 1", "Strength 2"],
    "productHighlights": ["Highlight 1"],
    "optimizationAdvice": [
      {
        "title": "Suggestion title",
        "description": "Problem description",
        "implementation": "How to fix"
      }
    ]
  },
  "deepInsights": {
    "comprehensiveAnalysis": "300-400 word in-depth analysis"
  }
}

${isZh
    ? '严格按JSON格式输出，contentTags限3个。'
    : 'Strictly output valid JSON. Limit contentTags to exactly 3.'}`;
}

export async function analyzeVideoByUrl(
  shareUrl: string,
  locale: string = 'en-US'
): Promise<VideoAnalysisResult> {
  // Step 1: Fetch video metadata via TikHub
  console.log('[VideoAnalyzer] Fetching video data for:', shareUrl);
  let videoMeta: Record<string, unknown> = {};
  try {
    videoMeta = (await proxyTikHubVideo({ share_url: shareUrl })) as Record<string, unknown>;
    console.log('[VideoAnalyzer] TikHub data received');
  } catch (err) {
    console.warn('[VideoAnalyzer] TikHub fetch failed, proceeding with URL only:', err);
  }

  // Step 2: Build Gemini request with video context
  const prompt = createAnalysisPrompt(locale);
  const contextText = videoMeta
    ? `Video URL: ${shareUrl}\nVideo metadata: ${JSON.stringify(videoMeta).slice(0, 3000)}`
    : `Video URL: ${shareUrl}`;

  const request: GenerateContentRequest = {
    contents: [
      {
        role: 'user',
        parts: [
          { text: contextText },
          { text: prompt },
        ],
      },
    ],
    systemInstruction: {
      parts: [
        {
          text: 'You are a professional video analyst. Output structured JSON analysis efficiently.',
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

  // Step 3: Call Gemini
  console.log('[VideoAnalyzer] Calling Gemini for analysis...');
  const response = await proxyGeminiGenerate({
    model: 'gemini-2.5-flash',
    request,
    timeoutMs: 120_000,
  });

  const text = extractGeminiText(response);
  if (!text) throw new Error('AI returned empty response');

  const cleaned = cleanJsonResponse(text);
  const result: VideoAnalysisResult = JSON.parse(cleaned);

  // Inject live stats if available
  const stats = (videoMeta as any)?.statistics;
  if (stats && result.videoOverview) {
    result.videoOverview.performance = {
      views: String(stats.play_count ?? stats.playCount ?? '0'),
      likes: String(stats.digg_count ?? stats.likeCount ?? '0'),
      comments: String(stats.comment_count ?? stats.commentCount ?? '0'),
      shares: String(stats.share_count ?? stats.shareCount ?? '0'),
    };
  }

  return result;
}
