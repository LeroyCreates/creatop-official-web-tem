/**
 * TikTok深度对话服务
 * 提供标准化的深度对话API调用和数据处理
 */
import { t } from '@/utils/i18nUtils';

// 深度对话上下文数据接口
export interface DeepChatContextData {
  videoOverview: {
    title: string;
    contentSummary: string;
    contentTags: string[];
    performance: {
      views: string;
      likes: string;
      comments: string;
      shares: string;
    };
    coreHotspots: string;
    popularFactors: string;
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
  userQuery: string;
  chatHistory: Array<{
    id: string;
    type: 'user' | 'ai';
    content: string;
    timestamp: number;
  }>;
  locale?: string;
}

// 深度对话响应接口
export interface DeepChatResponse {
  success: boolean;
  data?: {
    response: string;
  };
  error?: string;
}

/**
 * 深度对话服务类
 */
export class ChatService {
  /**
   * 验证上下文数据完整性
   */
  private static validateContextData(contextData: DeepChatContextData): void {
    console.log('🔍 [ChatService] 验证上下文数据:', {
      hasVideoOverview: !!contextData.videoOverview,
      hasUserQuery: !!contextData.userQuery && contextData.userQuery.trim().length > 0,
      hasSceneBreakdown: contextData.sceneBreakdown && contextData.sceneBreakdown.length > 0,
      hasVideoSuggestions: !!contextData.videoSuggestions,
      videoTitle: contextData.videoOverview?.title,
      userQueryLength: contextData.userQuery?.length || 0
    });

    if (!contextData.userQuery || contextData.userQuery.trim() === '') {
      throw new Error(t('errors.chat.inputRequired'));
    }

    if (!contextData.videoOverview || !contextData.videoOverview.title || contextData.videoOverview.title === t('common.unknownVideo')) {
      throw new Error(t('errors.chat.analysisRequired'));
    }

    if (!contextData.videoOverview.coreHotspots && !contextData.videoOverview.popularFactors) {
      throw new Error(t('errors.chat.dataIncomplete'));
    }
  }

  /**
   * 构建完整的上下文数据
   */
  static buildContextData(
    analysisResult: any,
    userQuery: string,
    chatHistory: any[],
    locale: string = 'zh-CN'
  ): DeepChatContextData {
    console.log('🔨 [ChatService] 构建上下文数据:', {
      hasAnalysisResult: !!analysisResult,
      userQuery: userQuery,
      chatHistoryLength: chatHistory?.length || 0,
      locale
    });

    const contextData: DeepChatContextData = {
      videoOverview: {
        title: analysisResult?.videoOverview?.title || t('common.unknownVideo'),
        contentSummary: analysisResult?.videoOverview?.contentSummary || '',
        contentTags: analysisResult?.videoOverview?.contentTags || [],
        performance: {
          views: analysisResult?.videoOverview?.performance?.views || '0',
          likes: analysisResult?.videoOverview?.performance?.likes || '0',
          comments: analysisResult?.videoOverview?.performance?.comments || '0',
          shares: analysisResult?.videoOverview?.performance?.shares || '0'
        },
        coreHotspots: analysisResult?.videoOverview?.coreHotspots || '',
        popularFactors: analysisResult?.videoOverview?.popularFactors || ''
      },
      sceneBreakdown: analysisResult?.sceneBreakdown || [],
      videoSuggestions: {
        strengths: analysisResult?.videoSuggestions?.strengths || [],
        productHighlights: analysisResult?.videoSuggestions?.productHighlights || [],
        optimizationAdvice: analysisResult?.videoSuggestions?.optimizationAdvice || []
      },
      userQuery: userQuery.trim(),
      chatHistory: chatHistory || [],
      locale
    };

    // 验证数据完整性
    this.validateContextData(contextData);

    return contextData;
  }

  /**
   * 发送深度对话请求
   */
  static async sendChatMessage(contextData: DeepChatContextData): Promise<DeepChatResponse> {
    console.log('🚀 [ChatService] 发送深度对话请求');

    return new Promise<DeepChatResponse>((resolve, reject) => {
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage({
          type: 'DEEP_CHAT',
          contextData
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('❌ [ChatService] Chrome runtime错误:', chrome.runtime.lastError);
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }

          console.log('✅ [ChatService] 收到响应:', response);
          
          if (response && response.success) {
            resolve(response);
          } else {
            reject(new Error(response?.error || t('errors.chat.serviceError')));
          }
        });
      } else {
        // 开发环境模拟
        console.log('🔧 [ChatService] 开发环境模拟响应');
        setTimeout(() => {
          resolve({
            success: true,
            data: {
              response: `Regarding your question "${contextData.userQuery}", based on the in-depth analysis of this video, I think this video has the following highlights in content creation...`
            }
          });
        }, 2000);
      }
    });
  }

  /**
   * 完整的深度对话流程
   */
  static async performDeepChat(
    analysisResult: any,
    userQuery: string,
    chatHistory: any[],
    locale: string = 'zh-CN'
  ): Promise<string> {
    try {
      // 构建上下文数据
      const contextData = this.buildContextData(analysisResult, userQuery, chatHistory, locale);
      
      // 发送请求
      const response = await this.sendChatMessage(contextData);
      
      if (!response.success || !response.data?.response) {
        throw new Error(t('errors.chat.serviceError'));
      }

      return response.data.response;
    } catch (error) {
      console.error('❌ [ChatService] 深度对话失败:', error);
      throw error;
    }
  }
}

export default ChatService;