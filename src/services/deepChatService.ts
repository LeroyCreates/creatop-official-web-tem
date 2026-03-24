/**
 * Deep Chat Service — Web version
 * Contextual AI chat about TikTok content strategy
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

  // Add video context if available
  if (context?.videoTitle) {
    prompt += isZh ? '## 📊 当前视频分析\n' : '## 📊 Current Video Analysis\n';
    prompt += `- ${isZh ? '标题' : 'Title'}: ${context.videoTitle}\n`;
    if (context.videoSummary) {
      prompt += `- ${isZh ? '概述' : 'Summary'}: ${context.videoSummary}\n`;
    }
    if (context.analysisResult) {
      prompt += `- ${isZh ? '分析数据' : 'Analysis'}: ${JSON.stringify(context.analysisResult).slice(0, 2000)}\n`;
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

  // User question
  prompt += isZh
    ? `## 🤔 用户问题\n"${userQuery}"\n\n`
    : `## 🤔 User Question\n"${userQuery}"\n\n`;

  // Response guidelines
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

  const currentBal = await billingService.getCurrentBalance();
  if (currentBal === null || currentBal < 1) {
    throw new Error('Insufficient credits. Please Top Up.');
  }

  const prompt = buildChatPrompt(userQuery, chatHistory, context, locale);

  const request: GenerateContentRequest = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
  };

  const response = await proxyGeminiGenerate({
    model: 'gemini-2.5-flash',
    request,
  });

  const text = extractGeminiText(response);
  if (!text) throw new Error('AI returned empty response');

  await billingService.consumeCredits({ costPriceCode: 'MAIN_DEPTH_CHAT_INQUIRY' });

  return text;
}
