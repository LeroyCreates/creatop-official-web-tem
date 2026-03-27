/**
 * Deep Chat Service — Web version (aligned with extension)
 * 15 credits per message
 */
import {
  proxyGeminiGenerate,
  extractGeminiText,
  type GenerateContentRequest,
} from './aiProxyClient';
import { billingService } from '@/services/billingService';

export interface ChatMessage {
  id: string;
  type: 'user' | 'ai';
  content: string;
  timestamp: number;
}

export interface DeepChatContext {
  videoTitle?: string;
  videoSummary?: string;
  analysisResult?: Record<string, unknown>;
}

/**
 * Safely extract key fields from analysis result instead of brute-force JSON.stringify truncation
 */
function summarizeAnalysisContext(result: Record<string, unknown>): string {
  const overview = result.videoOverview as Record<string, unknown> | undefined;
  if (!overview) return JSON.stringify(result).slice(0, 800);

  const parts: string[] = [];
  if (overview.title) parts.push(`Title: ${overview.title}`);
  if (overview.contentSummary) parts.push(`Summary: ${overview.contentSummary}`);
  if (overview.contentTags && Array.isArray(overview.contentTags)) parts.push(`Tags: ${overview.contentTags.join(', ')}`);
  if (overview.coreHotspots) parts.push(`Hotspots: ${String(overview.coreHotspots).slice(0, 200)}`);
  if (overview.popularFactors) parts.push(`Popular Factors: ${String(overview.popularFactors).slice(0, 200)}`);
  if (overview.performance) parts.push(`Performance: ${JSON.stringify(overview.performance)}`);

  const suggestions = result.videoSuggestions as Record<string, unknown> | undefined;
  if (suggestions?.strengths && Array.isArray(suggestions.strengths)) {
    parts.push(`Strengths: ${suggestions.strengths.slice(0, 3).join('; ')}`);
  }

  const scenes = result.sceneBreakdown as Array<Record<string, unknown>> | undefined;
  if (scenes?.length) {
    parts.push(`Scenes: ${scenes.length} segments, ${scenes.map(s => s.timeRange).join(' → ')}`);
  }

  return parts.join('\n');
}

function buildChatPrompt(
  userQuery: string,
  chatHistory: ChatMessage[],
  context?: DeepChatContext,
  locale: string = 'en-US'
): string {
  const isZh = locale.startsWith('zh');

  let prompt = isZh
    ? '# 🎯 我是专业TikTok运营顾问 - Creatop AI\n\n'
    : '# 🎯 I am a Professional TikTok Operations Consultant - Creatop AI\n\n';

  prompt += isZh
    ? '**专业背景**：5年TikTok深度运营经验，服务500+品牌账号，精通算法机制、内容策略。\n\n'
    : '**Background**: 5 years TikTok operations, 500+ brand accounts, algorithm & content strategy expert.\n\n';

  if (context?.videoTitle) {
    prompt += isZh ? '## 📊 当前视频分析\n' : '## 📊 Current Video Analysis\n';
    prompt += `- ${isZh ? '标题' : 'Title'}: ${context.videoTitle}\n`;
    if (context.videoSummary) {
      prompt += `- ${isZh ? '概述' : 'Summary'}: ${context.videoSummary}\n`;
    }
    if (context.analysisResult) {
      prompt += `- ${isZh ? '分析数据' : 'Analysis'}:\n${summarizeAnalysisContext(context.analysisResult)}\n`;
    }
    prompt += '\n';
  }

  // Chat history (last 6 messages)
  if (chatHistory.length > 0) {
    prompt += isZh ? '### 💬 对话上下文\n' : '### 💬 Chat Context\n';
    chatHistory.slice(-6).forEach((msg) => {
      const label = msg.type === 'user'
        ? (isZh ? '用户' : 'User')
        : (isZh ? '专家' : 'Expert');
      const content = msg.type === 'ai' ? msg.content.slice(0, 150) : msg.content;
      prompt += `**${label}**: ${content}\n`;
    });
    prompt += '\n';
  }

  prompt += isZh
    ? `## 🤔 用户问题\n"${userQuery}"\n\n`
    : `## 🤔 User Question\n"${userQuery}"\n\n`;

  const queryLen = userQuery.replace(/\s+/g, '').length;
  const wordLimit = queryLen <= 15 ? 60 : queryLen <= 40 ? 120 : 500;

  prompt += isZh
    ? `回复要求：专业、精准、可执行，${wordLimit}字以内。\n`
    : `Response: Professional, precise, actionable, within ${wordLimit} words.\n`;

  return prompt;
}

export async function sendDeepChat(
  userQuery: string,
  chatHistory: ChatMessage[] = [],
  context?: DeepChatContext,
  locale: string = 'en-US'
): Promise<string> {
  if (!userQuery.trim()) throw new Error('Please enter a question');

  const { sufficient } = await billingService.ensureCredits('DEEP_CHAT');
  if (!sufficient) {
    throw new Error('Insufficient credits for deep chat.');
  }

  const isZh = locale.startsWith('zh');
  const prompt = buildChatPrompt(userQuery, chatHistory, context, locale);

  const request: GenerateContentRequest = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    systemInstruction: {
      parts: [{
        text: isZh
          ? '你是Creatop AI的专业TikTok运营顾问。基于用户提供的视频分析数据和对话上下文，提供专业、精准、可执行的策略建议。用中文回复。'
          : 'You are Creatop AI\'s professional TikTok operations consultant. Provide professional, precise, and actionable strategic advice based on the video analysis data and chat context provided. Respond in English.',
      }],
    },
    generationConfig: {
      temperature: 0.5,
      topK: 40,
      topP: 0.9,
      maxOutputTokens: 4096,
    },
  };

  const response = await proxyGeminiGenerate({
    model: 'gemini-3-flash-preview',
    request,
  });

  const text = extractGeminiText(response);
  if (!text) throw new Error('AI returned empty response');

  await billingService.charge('DEEP_CHAT');

  return text;
}
