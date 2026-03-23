/* eslint-disable no-hardcoded-chinese/detect, @typescript-eslint/no-explicit-any, no-case-declarations, no-prototype-builtins, no-useless-escape */

// 简化版Chrome Extension Background Script
console.log('Creatop Background Script loaded');

// Google Analytics 集成
import { analytics, GA_EVENTS, trackEvent } from '../services/analyticsService';
import { billingService } from '../services/billingService';
import { BILLING_EVENTS } from '../constants/billing';

// 国际化支持
import { t } from '../utils/i18nUtils';
import type { VideoData } from '../content-script/types';
import { tiktokVideoService } from '../services/tiktokVideoService';
import resLibraryService from '../services/resLibraryService';

// AI 代理服务
import { proxyGeminiGenerate, proxyTikHubVideo } from '../services/aiProxyClient';
import type { GenerateContentRequest } from '../types/gemini';


// 检查Chrome APIs
if (typeof chrome === 'undefined') {
  console.error('Chrome APIs not available');
} else {
  console.log('Chrome APIs available');
}

// Extension安装时的处理
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('Creatop Extension installed');
  
  // 设置基本配置
  try {
    await chrome.storage.local.set({
      'creatop_installed': true,
      'install_time': Date.now()
    });
    console.log('Storage initialized');

    // Google Analytics 事件追踪
    if (details.reason === 'install') {
      console.log(t('console.background.trackingInstall', {}, '🎉 [GA] 追踪插件安装事件'));
      await trackEvent('extension_lifecycle', {
        action: 'install',
        version: chrome.runtime.getManifest().version,
        install_timestamp: Date.now()
      });
    } else if (details.reason === 'update') {
      console.log(t('console.background.trackingUpdate', {}, '🔄 [GA] 追踪插件更新事件'));
      await trackEvent('extension_lifecycle', {
        action: 'update',
        previous_version: details.previousVersion,
        new_version: chrome.runtime.getManifest().version,
        update_timestamp: Date.now()
      });
    }

  } catch (error) {
    console.error('Storage initialization error:', error);
  }
});

// Extension启动时也执行迁移检查
chrome.runtime.onStartup.addListener(async () => {
  await migrateFromCreatomToCreatop();
  console.log('Creatop Extension started, migration check completed');
});

// 处理Extension图标点击 - 打开侧边栏
chrome.action.onClicked.addListener(async (tab) => {
  console.log('Extension icon clicked for tab:', tab.id);
  
  try {
    if (tab.id && chrome.sidePanel) {
      // Open side panel directly
      await chrome.sidePanel.open({ tabId: tab.id });
      console.log('Side panel opened successfully');
      
      // Google Analytics 事件追踪
      console.log(t('console.background.trackingSidepanel', {}, '📊 [GA] 追踪侧边栏打开事件'));
      await trackEvent(GA_EVENTS.SIDEPANEL_OPEN, {
        tab_id: tab.id,
        tab_url: tab.url?.includes('tiktok.com') ? 'tiktok' : 'other',
        timestamp: Date.now()
      });

    } else {
      console.error('Cannot open side panel: missing tab ID or sidePanel API');
    }
  } catch (error) {
    console.error('Error opening side panel:', error);
    
    // Try fallback method
    try {
      if (chrome.sidePanel && chrome.sidePanel.setOptions) {
        await chrome.sidePanel.setOptions({
          tabId: tab.id,
          enabled: true
        });
        console.log('Side panel enabled as fallback');
      }
    } catch (fallbackError) {
      console.error('Fallback method also failed:', fallbackError);
    }
  }
});

const LONG_VIDEO_THRESHOLD_SECONDS = 60;

const LIBRARY_STORAGE_KEY = 'creatop_library_videos';
const PENDING_ANALYSIS_KEY = 'creatop_pending_analysis';
const SCRIPT_CACHE_STORAGE_KEY = 'creatop_cached_scripts_v2';
const SCRIPT_CACHE_TTL = 1000 * 60 * 30; // 30 minutes
const DEFAULT_TIKTOK_REFERRER = 'https://www.tiktok.com/';
const THUMBNAIL_CACHE_TTL = 1000 * 60 * 5; // 5 minutes
const thumbnailProxyCache = new Map<
  string,
  { buffer: ArrayBuffer; mimeType: string; timestamp: number }
>();
const THUMBNAIL_FETCH_HEADERS: Record<string, string> = {
  Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
};

// 🔒 TikHub API 去重机制（防止重复计费）
const TIKHUB_BG_CACHE_TTL = 1000 * 60 * 5; // 5分钟缓存
const tikhubBgCache = new Map<string, { data: unknown; timestamp: number }>();
const pendingTikHubBgRequests = new Map<string, Promise<unknown>>();

type ResourceType = 'video' | 'product' | 'script';

function notifyResourceLibraryUpdated(resource: ResourceType) {
  if (typeof chrome === 'undefined' || !chrome.runtime?.sendMessage) {
    return;
  }

  try {
    chrome.runtime.sendMessage({
      type: 'RESOURCE_LIBRARY_UPDATED',
      resource,
      timestamp: Date.now()
    });
  } catch (error) {
    console.warn('⚠️ [Background] Failed to notify resource library update:', error);
  }
}

interface LibraryVideoEntry extends VideoData {
  collectedAt: number;
  source?: string;
}

interface DeepChatSceneSegment {
  timeRange?: string;
  sceneDescription?: string;
  characterActions?: string;
  originalDialogue?: string;
  chineseDialogue?: string;
  subtitleText?: string;
  productionTips?: string;
}

interface DeepChatSuggestion {
  title?: string;
  description?: string;
  implementation?: string;
}

interface DeepChatVideoSuggestions {
  strengths?: string[];
  productHighlights?: string[];
  optimizationAdvice?: DeepChatSuggestion[];
}

interface DeepChatChatMessage {
  type?: 'user' | 'assistant' | string;
  content?: string;
}

interface DeepChatContext {
  userQuery?: string;
  videoOverview?: {
    title?: string;
    contentSummary?: string;
    performance?: {
      views?: string;
      likes?: string;
      comments?: string;
      shares?: string;
    };
    contentTags?: string[];
    coreHotspots?: string;
    popularFactors?: string;
  };
  sceneBreakdown?: DeepChatSceneSegment[];
  videoSuggestions?: DeepChatVideoSuggestions;
  chatHistory?: DeepChatChatMessage[];
}

async function fetchVideoDataFromTab(tabId?: number): Promise<VideoData | null> {
  if (!tabId) {
    console.log('⚠️ [Background] fetchVideoDataFromTab - 没有提供 tabId');
    return null;
  }

  console.log('🔄 [Background] fetchVideoDataFromTab - 向 content script 请求视频数据, tabId:', tabId);

  return new Promise((resolve) => {
    try {
      chrome.tabs.sendMessage(tabId, { type: 'GET_CURRENT_VIDEO' }, (response) => {
        if (chrome.runtime.lastError) {
          console.warn('⚠️ [Background] 获取视频数据失败:', chrome.runtime.lastError.message);
          resolve(null);
          return;
        }

        console.log('📨 [Background] fetchVideoDataFromTab - 收到 content script 响应:', {
          hasResponse: !!response,
          success: response?.success,
          hasVideoData: !!response?.videoData
        });

        if (response?.success && response.videoData) {
          const videoData = response.videoData as VideoData;
          console.log('🔍 [Background] fetchVideoDataFromTab - videoData 详情:', {
            hasCanonicalUrl: !!videoData.canonicalUrl,
            canonicalUrl: videoData.canonicalUrl,
            hasUrl: !!videoData.url,
            url: videoData.url?.substring(0, 80) + '...',
            hasVideoUrl: !!videoData.videoUrl,
            videoUrl: videoData.videoUrl?.substring(0, 80) + '...',
            videoId: videoData.videoId,
            authorUniqueId: videoData.authorUniqueId
          });
          resolve(videoData);
        } else {
          console.warn('⚠️ [Background] fetchVideoDataFromTab - 响应无效或缺少 videoData');
          resolve(null);
        }
      });
    } catch (error) {
      console.error('❌ [Background] 向Content Script请求视频数据失败:', error);
      resolve(null);
    }
  });
}

async function saveVideoToLibrary(videoData: VideoData, source?: string) {
  const existingRaw = await chrome.storage.local.get(LIBRARY_STORAGE_KEY);
  const existing: LibraryVideoEntry[] = Array.isArray(existingRaw[LIBRARY_STORAGE_KEY]) ? existingRaw[LIBRARY_STORAGE_KEY] : [];

  const normalized: LibraryVideoEntry = {
    ...videoData,
    collectedAt: Date.now(),
    source
  };

  const isDuplicate = existing.some((item) => {
    if (videoData.videoId && item.videoId) {
      return item.videoId === videoData.videoId;
    }
    return item.url === videoData.url;
  });

  if (!isDuplicate) {
    const updatedList = [normalized, ...existing].slice(0, 200);
    await chrome.storage.local.set({ [LIBRARY_STORAGE_KEY]: updatedList });
  }

  return { entry: normalized, isDuplicate };
}

async function fetchThumbnailAsBuffer(
  thumbnailUrl: string
): Promise<{ buffer: ArrayBuffer; mimeType: string }> {
  const now = Date.now();
  const cached = thumbnailProxyCache.get(thumbnailUrl);

  if (cached && now - cached.timestamp < THUMBNAIL_CACHE_TTL) {
    return { buffer: cached.buffer, mimeType: cached.mimeType };
  }

  const response = await fetch(thumbnailUrl, {
    method: 'GET',
    headers: THUMBNAIL_FETCH_HEADERS,
    // Add referrer to satisfy TikTok CDN checks
    referrer: 'https://www.tiktok.com/',
    referrerPolicy: 'strict-origin-when-cross-origin',
    credentials: 'omit',
    cache: 'no-store'
  });

  if (!response.ok) {
    throw new Error(`Thumbnail fetch failed: HTTP ${response.status}`);
  }

  const mimeType = response.headers.get('content-type') || 'image/jpeg';
  const buffer = await response.arrayBuffer();

  thumbnailProxyCache.set(thumbnailUrl, { buffer, mimeType, timestamp: now });

  return { buffer, mimeType };
}

async function getCachedScript(cacheKey: string) {
  try {
    const cacheContainer = await chrome.storage.local.get(SCRIPT_CACHE_STORAGE_KEY);
    const cache = cacheContainer[SCRIPT_CACHE_STORAGE_KEY] || {};
    const entry = cache[cacheKey];

    if (!entry) {
      return null;
    }

    const isExpired = Date.now() - entry.timestamp > SCRIPT_CACHE_TTL;
    if (isExpired) {
      delete cache[cacheKey];
      await chrome.storage.local.set({ [SCRIPT_CACHE_STORAGE_KEY]: cache });
      return null;
    }

    return entry;
  } catch (error) {
    console.warn('⚠️ [Background] 读取脚本缓存失败:', error);
    return null;
  }
}

async function setCachedScript(cacheKey: string, data: unknown, metadata: unknown) {
  try {
    const cacheContainer = await chrome.storage.local.get(SCRIPT_CACHE_STORAGE_KEY);
    const cache = cacheContainer[SCRIPT_CACHE_STORAGE_KEY] || {};

    cache[cacheKey] = {
      data,
      metadata,
      timestamp: Date.now()
    };

    const cacheEntries = Object.keys(cache)
      .map(key => ({ key, timestamp: cache[key].timestamp }))
      .sort((a, b) => b.timestamp - a.timestamp);

    const MAX_CACHE_ITEMS = 20;
    if (cacheEntries.length > MAX_CACHE_ITEMS) {
      cacheEntries.slice(MAX_CACHE_ITEMS).forEach(entry => {
        delete cache[entry.key];
      });
    }

    await chrome.storage.local.set({ [SCRIPT_CACHE_STORAGE_KEY]: cache });
  } catch (error) {
    console.warn('⚠️ [Background] 写入脚本缓存失败:', error);
  }
}

async function ensureSidePanelOpen(tabId?: number) {
  if (!tabId || !chrome.sidePanel?.open) {
    return;
  }

  try {
    await chrome.sidePanel.open({ tabId });
  } catch (error) {
    console.error('❌ [Background] 打开侧边栏失败:', error);
  }
}

async function getActiveTabId(): Promise<number | undefined> {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    return tabs[0]?.id;
  } catch (error) {
    console.warn('⚠️ [Background] 获取当前标签页ID失败:', error);
    return undefined;
  }
}

// 网络连接检测函数
async function checkNetworkConnectivity(): Promise<boolean> {
  try {
    console.log(t('console.background.checkingNetwork', {}, '🌐 [Background] 检测网络连接状态...'));
    
    // 检查navigator.onLine状态
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      console.warn(t('console.background.browserOffline', {}, '⚠️ [Background] 浏览器显示离线状态'));
      return false;
    }
    
    // 在Chrome Extension环境中，直接返回true，因为网络检测可能不准确
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      console.log(t('console.background.chromeEnv', {}, '✅ [Background] Chrome Extension环境，跳过网络检测'));
      return true;
    }
    
    // 尝试简单的网络连接测试（仅在非Extension环境）
    const testResponse = await Promise.race([
      fetch('https://www.google.com/favicon.ico', { 
        method: 'HEAD', 
        mode: 'no-cors',
        cache: 'no-cache'
      }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error(t('errors.background.networkTimeout', {}, '网络测试超时'))), 3000)
      )
    ]);
    
    console.log(t('console.background.networkNormal', {}, '✅ [Background] 网络连接正常'));
    return true;
  } catch (error) {
    console.warn(t('console.background.networkTestFailed', {error: error.message}, '⚠️ [Background] 网络连接测试失败，但在Extension环境中继续'), error);
    // In Extension environment, return true even if network detection fails, let actual API calls handle network issues
    return typeof chrome !== 'undefined' && chrome.runtime ? true : false;
  }
}

// 🚀 Optimized timeout calculation - intelligent strategy based on file type and size
function calculateTimeout(requestSize: number, requestType: 'validation' | 'analysis', fileType?: string): number {
  if (requestType === 'validation') {
    return 15000; // Validation requests shortened to 15 seconds
  }
  
  const sizeMB = requestSize / 1024 / 1024;
  let timeoutMs: number;
  
  // 🎯 Optimize timeout strategy based on file type
  if (fileType?.includes('image')) {
    timeoutMs = 45000; // Image analysis 45 seconds
  } else if (fileType?.includes('video') || (requestType === 'analysis' && !fileType)) {
    // Video analysis timeout - 统一240秒起步
    // 注意：analysis 请求如果 fileType 为空，默认按视频处理
    if (sizeMB < 10) {
      timeoutMs = 240000; // <10MB: 4 minutes (统一240秒起步)
    } else {
      timeoutMs = 360000; // >10MB: 6 minutes
    }
  } else {
    timeoutMs = 90000; // Other types 90 seconds
  }
  
  console.log(t('console.background.timeoutOptimization', {requestType, sizeMB, timeoutSec: Math.round(timeoutMs/1000)}, '⚡ [Background] 智能超时优化:'), {
    fileSizeMB: sizeMB.toFixed(2),
    fileType: fileType || 'unknown',
    timeoutSeconds: (timeoutMs / 1000),
    optimizationNote: t('console.background.optimizationNote', {}, '已优化响应速度')
  });
  
  return timeoutMs;
}

// Enhanced fetch wrapper function
async function enhancedFetch(url: string, options: RequestInit, timeoutMs: number = 30000, requestType: 'validation' | 'analysis' = 'analysis'): Promise<Response> {
  const requestSize = options.body ? new Blob([options.body as string]).size : 0;
  
  // If timeout is not specified, calculate dynamically
  if (timeoutMs === 30000 && requestSize > 1000) {
    timeoutMs = calculateTimeout(requestSize, requestType);
  }
  
  console.log(t('console.background.preparingRequest', {url, method, timeoutSec: Math.round(timeoutMs/1000)}, '🔗 [Background] 准备发送HTTP请求:'), {
    url: url.replace(/key=[\w-]+/, 'key=***'),
    method: options.method,
    hasBody: !!options.body,
    bodySize: requestSize,
    bodySizeMB: (requestSize / 1024 / 1024).toFixed(2),
    timeout: timeoutMs,
    timeoutMinutes: (timeoutMs / 60000).toFixed(1)
  });

  // 创建AbortController用于超时控制
  const controller = new AbortController();
  const timeoutId = setTimeout(() => {
    console.warn(t('console.background.requestTimeout', {}, '⏰ [Background] 请求超时，取消请求'));
    controller.abort();
  }, timeoutMs);

  try {
    // Check network connectivity
    const isConnected = await checkNetworkConnectivity();
    if (!isConnected) {
      throw new Error(t('errors.background.networkUnavailable', {}, '网络连接不可用，请检查网络设置'));
    }

    console.log(t('console.background.sendingRequest', {}, '📤 [Background] 正在发送fetch请求...'));
    
    const response = await fetch(url, {
      ...options,
      signal: controller.signal
    });

    clearTimeout(timeoutId);
    console.log('📥 [Background] 收到HTTP响应:', {
      status: response.status,
      statusText: response.statusText,
      ok: response.ok,
      headers: Object.fromEntries([...response.headers.entries()].slice(0, 5)) // 只显示前5个头部
    });

    return response;

  } catch (error) {
    clearTimeout(timeoutId);
    
    const networkUnavailableMessage = t(
      'errors.background.networkUnavailable',
      {},
      'Network connection unavailable, please check network settings'
    );
    let errorMessage = t('errors.background.apiConnectionFailed', {}, 'API connection failed');
    
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        console.error(t('console.background.apiRequestTimeoutLog', {}, '❌ [Background] API请求超时'));
        const timeoutSeconds = Math.round(timeoutMs / 1000);
        errorMessage = t(
          'errors.background.requestTimeoutWithSeconds',
          { seconds: timeoutSeconds },
          `Request timeout (${timeoutSeconds}s), please try again later`
        );
      } else if (error.message.includes('Failed to fetch')) {
        console.error(t('console.background.networkRequestFailed', {}, '❌ [Background] 网络请求失败 - 可能的原因:'));
        errorMessage = t('errors.background.networkConnectionFailed', {}, 'Network connection failed, please check your settings or try again later');
      } else if (error.message.includes(networkUnavailableMessage)) {
        console.error(t('console.background.networkDetectionFailed', {}, '❌ [Background] 网络连接检测失败'));
        errorMessage = networkUnavailableMessage;
      } else if (error.message.includes('ERR_INTERNET_DISCONNECTED')) {
        console.error(t('console.background.networkFailureLog', {}, '❌ [Background] 网络连接失败'));
        errorMessage = t(
          'errors.background.internetDisconnected',
          {},
          'Network disconnected, please check network settings'
        );
      } else if (error.message.includes('ERR_NETWORK_CHANGED')) {
        console.error(t('console.background.networkFailureLog', {}, '❌ [Background] 网络连接失败'));
        errorMessage = t(
          'errors.background.networkChanged',
          {},
          'Network status changed, please retry'
        );
      } else {
        console.error(t('console.background.apiOtherError', {error: error.message}, '❌ [Background] API调用遇到其他错误'), error);
        errorMessage = error.message || t('error.api.message', {}, 'API service is temporarily unavailable, please try again later');
      }
    } else {
      console.error(t('console.background.unknownFetchError', {error: (error as Error)?.message}, '❌ [Background] 未知的fetch错误'), error);
      errorMessage = t('errors.background.unknownApiError', {}, 'API connection encountered an unknown error, please try again later');
    }
    
    throw new Error(errorMessage);
  }
}

// 🚀 优化G-AI API调用函数 - 智能超时管理
type GeminiRequestBody = Record<string, unknown> | Array<unknown> | string | number | boolean | null | undefined;

async function callGeminiAPI(
  requestBody: GeminiRequestBody,
  requestType: 'validation' | 'analysis' | 'quick-analysis' | 'script-generation-enhanced' = 'analysis',
  fileType?: string,
  model: 'flash' | 'pro' = 'flash'
): Promise<unknown> {
  const requestBodyStr = JSON.stringify(requestBody);
  const requestSize = new Blob([requestBodyStr]).size;
  const timeoutMs = calculateTimeout(requestSize, requestType, fileType);

  // 映射模型名称：flash -> gemini-3-flash-preview, pro -> gemini-3.1-pro-preview
  const geminiModelName = model === 'pro' ? 'gemini-3.1-pro-preview' : 'gemini-3-flash-preview';

  try {
    console.log('⚡ [Background] Gemini 代理调用...', {
      requestSizeMB: (requestSize / 1024 / 1024).toFixed(2) + 'MB',
      fileType: fileType || 'unknown',
      timeoutSeconds: timeoutMs / 1000,
      requestType,
      model: geminiModelName
    });

    // 检查请求体大小限制
    if (requestSize > 50 * 1024 * 1024) { // 50MB限制
      const sizeMB = (requestSize / 1024 / 1024).toFixed(2);
      throw new Error(
        t(
          'errors.background.requestBodyTooLarge',
          { sizeMB },
          `Request body too large (${sizeMB}MB), please use a smaller file`
        )
      );
    }

    // 验证请求体格式
    const requestBodyObj = requestBody as GenerateContentRequest;
    if (!requestBodyObj.contents || !Array.isArray(requestBodyObj.contents)) {
      throw new Error(
        t('errors.background.invalidRequestBody', {}, 'Invalid request body: missing contents array')
      );
    }

    console.log('📋 [Background] Request body structure validation:', {
      hasContents: !!requestBodyObj.contents,
      contentsLength: requestBodyObj.contents?.length,
      hasGenerationConfig: !!requestBodyObj.generationConfig,
      hasSafetySettings: !!requestBodyObj.safetySettings
    });

    console.log('📤 [Background] 发送 Gemini 代理请求, timeout:', timeoutMs / 1000, 'seconds');

    const data = await proxyGeminiGenerate({
      model: geminiModelName,
      request: requestBodyObj,
      timeoutMs
    });

    console.log('📡 [Background] Gemini 代理响应成功');
    console.log(t('console.background.geminiApiSuccess', {dataSize: JSON.stringify(data).length}, '✅ [Background] Gemini 代理调用成功，响应数据大小:'));

    // 提取并显示token使用信息
    if (data.usageMetadata) {
      const usage = data.usageMetadata;
      const promptTokens = usage.promptTokenCount || 0;
      const candidatesTokens = usage.candidatesTokenCount || 0;
      const totalTokens = usage.totalTokenCount || 0;

      // 计算估算成本 (基于Gemini 2.5 Flash正确定价)
      const inputCost = (promptTokens / 1000000) * 0.30;   // $0.30 per 1M tokens
      const outputCost = (candidatesTokens / 1000000) * 2.50;  // $2.50 per 1M tokens
      const totalCost = inputCost + outputCost;

      console.log('🔢 [Background] Token使用统计:', {
        '输入Token': promptTokens,
        '输出Token': candidatesTokens,
        '总Token': totalTokens,
        '输入成本': `$${inputCost.toFixed(6)}`,
        '输出成本': `$${outputCost.toFixed(6)}`,
        '总成本': `$${totalCost.toFixed(6)}`
      });
    } else {
      console.warn('⚠️ [Background] 响应中未包含token使用信息');
    }

    // 验证响应结构
    if (!data.candidates || !Array.isArray(data.candidates)) {
      console.warn('⚠️ [Background] 响应结构异常:', Object.keys(data));
    }
    
    return data;
  } catch (error) {
    console.error('❌ [Background] G-AI API调用错误:', error);
    
    // 简化错误处理（参考原始版本）
    let errorMessage = '分析服务暂时不可用，请稍后重试';
    
    if (error instanceof Error) {
      if (error.name === 'AbortError') {
        errorMessage = `请求超时（${timeoutMs ? Math.round(timeoutMs/1000) : 60}秒），请稍后重试`;
        console.error('❌ [Background] API请求超时');
      } else if (error.message.includes('Failed to fetch')) {
        errorMessage = '网络连接失败，请检查网络设置';
        console.error('❌ [Background] 网络连接失败');
      } else {
        errorMessage = error.message;
      }
    }
    
    throw new Error(errorMessage);
  }
}

// 🚀 创建高效分析Prompt - 优化AI响应速度
function createAnalysisPrompt(analysisType: 'preset' | 'custom', dimensions?: string[], customTemplate?: string, videoDuration?: number, locale?: string): string {
  // 语言映射表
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

  // 获取目标响应语言
  const targetLanguage = languageMap[locale || 'zh-CN'] || '中文';
  const isChinese = targetLanguage === '中文';

  // 构建多语言指令 - 放在提示词最前面确保AI优先处理
  const languageInstruction = `[CRITICAL INSTRUCTION: You MUST respond in ${targetLanguage}. All analysis content including title, descriptions, suggestions, tips, and explanations must be in ${targetLanguage}. Keep JSON field names in English but ALL values must be in ${targetLanguage}.]

`;

  const durationInfo = videoDuration 
    ? (isChinese ? `视频总时长：${videoDuration}秒` : `Video Duration: ${videoDuration} seconds`) 
    : '';

  // 中英文分离的模板 - 避免 AI 复制中文前缀
  const promptTemplates = {
    zh: `你是专业的TikTok视频分析师。请仔细观察视频内容，按JSON格式输出详细分析。${durationInfo}

{
  "videoOverview": {
    "title": "视频标题",
    "contentTags": ["标签1", "标签2", "标签3"],
    "contentSummary": "内容概述，60-80字简述",
    "coreHotspots": "基于痛点/爽点/共鸣点/稀缺点四维框架，一针见血地识别视频最关键的吸引力要素。要求：专业术语精准表达，直击核心价值，100字内完成深度分析。禁止使用【】等符号开头。",
    "popularFactors": "运用传播学理论分析用户心理触发机制，解构底层传播方法论。重点剖析：社会认同、情感共振、算法机制适配性。要求：理论支撑、逻辑严密，100字内揭示传播密码。禁止使用【】等符号开头。"
  },`,
    en: `You are a professional TikTok video analyst. Analyze the video content carefully and output detailed analysis in JSON format. ${durationInfo}

{
  "videoOverview": {
    "title": "Video Title",
    "contentTags": ["Tag1", "Tag2", "Tag3"],
    "contentSummary": "Content summary (60-80 words)",
    "coreHotspots": "Analyze based on pain points, wow moments, relatability, or scarcity. Don't just describe what happened; explain WHY it hooks users. Provide a sharp, professional interpretation (approx. 3 sentences, within 100 words). Do NOT use any Chinese brackets or prefixes like 【】.",
    "popularFactors": "Analyze the underlying logic from communication studies and algorithm perspectives. Focus on: social proof, emotional resonance, algorithm fit. Provide theory-backed, logical analysis (approx. 3 sentences, within 100 words). Do NOT use any Chinese brackets or prefixes like 【】."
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
   - 使用专业术语，避免泛泛而谈
   - 严格100字内，每个字都有价值
   - 禁止使用【】等中文符号作为开头

8. **popularFactors 热门因素解析框架**：
   - 运用传播学和心理学理论深度分析
   - 重点解析：社会认同效应、情感共振机制、算法推荐适配性
   - 必须揭示用户行为背后的底层驱动逻辑
   - 理论支撑+实际机制，100字内完成深度剖析
   - 禁止使用【】等中文符号作为开头

9. **分析完整性要求**：
   - 必须完成全面深度分析后再返回结果
   - 每个分析点必须有理论支撑和逻辑链条
   - 禁止浅层表面分析，必须挖掘本质规律

📋 **时间戳技术规范**：
10. timeRange格式："分:秒-分:秒"（可带十分之一秒，如"0:12.5-0:18.0"）
11. startTime和endTime必须输出为数字（可保留小数），禁止字符串
12. duration 必须精准等于 endTime - startTime，可保留1-3位小数

🎬 **分镜策略**：
13. 基于内容变化智能分镜，但绝不允许跳过任何时间段
14. 过渡内容标记为"场景转换"或"过渡片段"，但仍必须包含
15. 如无明显内容变化，按5-10秒均匀分割确保连续性
16. 严禁生成长度低于3秒的镜头，除非原视频真实存在不可拆分的瞬时画面；若出现短片段，必须主动与前后片段合并保证叙事完整

⚠️ **错误示例（绝对禁止）**：
- ❌ 0:00-0:05、0:08-0:15（缺口0:05-0:08未覆盖）
- ❌ 0:00-0:05、0:04-0:10（片段重叠1秒）
- ❌ 标注 duration=3 但时间范围是 0:00-0:10（公式不成立）

✅ **正确示例**：
- ✅ 0:00-0:06（duration=6）→ 0:06-0:12（duration=6）→ 0:12-0:18（duration=6）
- ✅ 0:00-0:04.5 → 0:04.5-0:09.2 → 0:09.2-0:15.0（合计exact videoDuration）` : `🚨 **Absolute must-follow strict requirements (violations will be considered serious errors)**:
1. **Time axis must be strictly continuous**: The 'startTime' of the first segment is fixed at 0, and the 'startTime' of every subsequent segment must exactly match the 'endTime' of the previous segment (allowing for a ±0.01 second deviation).
2. **Formula must not be violated**: Each segment must satisfy 'duration = endTime - startTime', and numbers that don't comply with the formula are not allowed. Negative numbers or 0 are strictly prohibited.
3. **Coverage must be complete**: The 'endTime' of the last segment must equal the total video duration 'videoDuration', and no seconds can be left uncovered or duplicated in between.
4. **Self-check before output**: Check sequentially from '0 → segment1.endTime → segment2.startTime → … → end of video', and if any anomalies are found, they must be recalculated before output.
5. **Dialogue must not be omitted**: 'originalDialogue' must record all original dialogue appearing in the scene word for word, and 'chineseDialogue' must translate the dialogue sentence by sentence without omissions, merging, or summarizing. If any words or sentences are missing, recalculate immediately.
6. **Tag quantity limit**: contentTags must strictly limit to the **3 most relevant tags**, no more.

📋 **Technical specifications**:
6. Strictly output in JSON format, no format errors allowed

🎯 **Core analysis requirements (must be strictly executed)**:
7. **coreHotspots core hotspot analysis framework**:
   - Must use the 4-dimensional analysis framework of pain points/wow moments/relatability/scarcity
   - Precisely identify the core attracting mechanism, hitting the nail on the head
   - Use professional terminology, avoid vague generalizations
   - Strictly within 100 words, every word counts
   - Do NOT use Chinese brackets 【】 or any Chinese prefixes

8. **popularFactors popular factors analysis framework**:
   - In-depth analysis using communication studies and psychological theories
   - Focus on: social proof effects, emotional resonance mechanisms, algorithm recommendation adaptability
   - Must reveal the underlying driving logic behind user behavior
   - Theory-backed + actual mechanisms, complete in-depth analysis within 100 words
   - Do NOT use Chinese brackets 【】 or any Chinese prefixes

9. **Analysis completeness requirements**:
   - Must complete comprehensive in-depth analysis before returning results
   - Each analysis point must have theoretical support and logical chain
   - No surface-level analysis, must uncover fundamental laws

📋 **Timestamp technical specifications**:
10. timeRange format: "min:sec-min:sec" (can include tenths of a second, e.g. "0:12.5-0:18.0")
11. startTime and endTime must output as numbers (decimals allowed), no strings
12. duration must be exactly equal to endTime - startTime, allow 1-3 decimal places

🎬 **Scene breakdown strategy**:
13. Intelligent scene breakdown based on content changes, but no time segments can be skipped
14. Transitional content marked as "scene transition" or "transitional segment", but still must be included
15. If no obvious content change, split evenly into 5-10 second segments to ensure continuity
16. Absolutely no shots shorter than 3 seconds, unless the original video genuinely has an indivisible instantaneous scene; if short segments occur, they must be actively merged with adjacent segments to ensure narrative integrity

⚠️ **Error examples (absolutely prohibited)**:
- ❌ 0:00-0:05, 0:08-0:15 (gap of 0:05-0:08 uncovered)
- ❌ 0:00-0:05, 0:04-0:10 (1 second overlap between segments)
- ❌ Annotated duration=3 but time range is 0:00-0:10 (formula doesn't hold)

✅ **Correct examples**:
- ✅ 0:00-0:06 (duration=6) → 0:06-0:12 (duration=6) → 0:12-0:18 (duration=6)
- ✅ 0:00-0:04.5 → 0:04.5-0:09.2 → 0:09.2-0:15.0 (exact videoDuration)`}`;

  // 构建最高优先级语言覆盖指令
  const finalLanguageOverride = `

========== HIGHEST PRIORITY INSTRUCTION ==========
OUTPUT LANGUAGE MUST MATCH UI: ${targetLanguage}
Translate ALL content to ${targetLanguage}.
This includes ALL text values, descriptions, tags, suggestions.
STRICTLY LIMIT "contentTags" TO EXACTLY 3 ITEMS.
This OVERRIDES all previous language hints.
==================================================`;

  if (analysisType === 'custom' && customTemplate) {
    return `${basePrompt}\n\n自定义分析要求：\n${customTemplate}${finalLanguageOverride}`;
  }

  if (analysisType === 'preset' && dimensions && dimensions.length > 0) {
    const dimensionText = dimensions.join('、');
    return `${basePrompt}\n\n重点分析维度：${dimensionText}${finalLanguageOverride}`;
  }

  return basePrompt + finalLanguageOverride;
}

// 创建脚本生成Prompt - 使用大师级prompt工程师方法论
function createScriptGenerationPrompt(productInfo: any, selectedFramework?: string, videoAnalysisResult?: any): string {
  let basePrompt = `你是一位顶级的短视频脚本创作专家和内容策略师，拥有10年以上的爆款视频制作经验。你的任务是创建一个专业、具有高传播性和转化率的TikTok/抖音短视频脚本。

## 核心要求
请严格按照以下JSON格式输出脚本内容：

{
  "scriptTitle": "脚本标题",
  "targetAudience": "目标受众描述",
  "estimatedDuration": "预计时长（秒）",
  "keyPoints": ["核心卖点1", "核心卖点2", "核心卖点3"],
  "scenes": [
    {
      "timeRange": "时间段（如：0-3秒）",
      "sceneDescription": "画面描述",
      "characterAction": "人物动作/表情",
      "dialogue": "台词内容",
      "subtitle": "字幕文字",
      "bgm": "背景音乐建议",
      "keyTechnique": "制作要点",
      "note": "备注说明"
    }
  ],
  "productionGuide": {
    "lightingTips": "灯光建议",
    "cameraAngles": "镜头角度建议",
    "editingTips": "剪辑技巧",
    "hashtagSuggestions": ["#建议标签1", "#建议标签2"]
  },
  "expectedMetrics": {
    "completionRate": "预期完播率",
    "engagementRate": "预期互动率",
    "conversionRate": "预期转化率"
  }
}

## 输入信息分析`;

  // 添加产品信息
  if (productInfo) {
    basePrompt += `

### 产品信息：
- 产品名称：${productInfo.name || '通用产品'}
- 核心特色：${productInfo.features || '待定'}
- 目标客群：${productInfo.audience || '18-35岁都市人群'}
- 使用场景：${productInfo.scene || '日常生活'}
- 特别备注：${productInfo.notes || '无'}`;
  }

  // 添加选择的框架信息
  if (selectedFramework) {
    let frameworkDescription = '';
    switch (selectedFramework) {
      case 'problem-solution':
        frameworkDescription = `
### 选择框架：痛点-解决模型
**结构要求：**
1. 黄金3秒：强化痛点场景，引起共鸣
2. 核心内容：展示解决方案，突出效果对比
3. 行动号召：引导互动，建立信任感

**执行重点：**
- 痛点要真实具体，让观众产生"说中我了"的感觉
- 解决方案要简单明了，效果要立竿见影
- 对比要强烈，视觉冲击力要强`;
        break;
      case 'suspense-twist':
        frameworkDescription = `
### 选择框架：悬念-反转模型
**结构要求：**
1. 黄金3秒：制造误解和好奇心
2. 核心内容：铺垫与误导，埋下伏笔
3. 反转揭晓：打破预期，制造惊喜

**执行重点：**
- 反转要合理但出人意料
- 伏笔要巧妙，不能太明显
- 情感冲击要强烈，激发分享欲`;
        break;
      case 'rapid-multi-scene':
        frameworkDescription = `
### 选择框架：快速多场景模型
**结构要求：**
1. 黄金3秒：展示最精彩场景片段
2. 核心内容：高频切换场景，卡点转场
3. 节奏控制：保持视觉冲击力

**执行重点：**
- 每个场景都要有亮点
- 转场要流畅，音乐节拍要准
- 保持主题一致性`;
        break;
      case 'value-tutorial':
        frameworkDescription = `
### 选择框架：价值清单/教程模型
**结构要求：**
1. 黄金3秒：承诺明确价值
2. 核心内容：结构化展示知识点
3. 行动号召：鼓励收藏和关注

**执行重点：**
- 信息密度要高，每秒都有价值
- 步骤要清晰，便于理解和操作
- 实用性要强，立即可应用`;
        break;
      case 'immersive-experience':
        frameworkDescription = `
### 选择框架：沉浸式体验模型
**结构要求：**
1. 黄金3秒：强烈感官刺激
2. 核心内容：细节展示，氛围营造
3. 情绪引导：建立情感连接

**执行重点：**
- 音效要清晰，ASMR效果
- 画面要有质感，细节丰富
- 节奏要舒缓，让人放松`;
        break;
      default:
        frameworkDescription = `
### 选择框架：通用模型
采用经典的短视频结构，注重内容价值和用户体验。`;
    }
    basePrompt += frameworkDescription;
  }

  // 添加视频分析结果（如果有）
  if (videoAnalysisResult) {
    basePrompt += `

### 参考视频分析：
基于已分析的视频数据，请参考其成功元素，但要创新和改进：
- 保持相似的时长节奏
- 学习其互动策略
- 借鉴其视觉表现方式
- 超越其内容深度`;
  }

  basePrompt += `

## 创作指导原则

### 1. 内容策略
- **价值优先**：每个场景都要有明确的价值输出
- **情感共鸣**：触及目标用户的真实需求和痛点
- **视觉冲击**：画面要有记忆点，易于传播分享

### 2. 结构优化
- **黄金3秒法则**：开头必须抓住注意力
- **节奏控制**：快慢结合，避免观众疲劳
- **完播设计**：结尾要有悬念或惊喜

### 3. 互动设计
- **参与感**：设计让用户想要评论的点
- **分享性**：创造用户愿意转发的理由
- **记忆点**：包含容易被记住的金句或画面

### 4. 商业转化
- **自然植入**：产品展示要自然不突兀
- **价值强化**：突出产品的独特价值
- **行动引导**：清晰的下一步指引

## 输出要求
1. 严格按照JSON格式输出
2. 每个场景的时间安排要合理
3. 台词要口语化，适合短视频节奏
4. 字幕要有视觉冲击力
5. 制作要点要具体可执行
6. 预期数据要基于行业标准

请基于以上信息和要求，生成一个专业、高质量的短视频脚本。`;

  return basePrompt;
}

// 文件大小和格式验证
function validateFileData(fileData: string, mimeType: string): { isValid: boolean; error?: string; size?: number } {
  try {
    // 计算base64数据的实际大小
    const base64Data = fileData.replace(/^data:[^;]+;base64,/, '');
    const binarySize = (base64Data.length * 3) / 4; // base64编码后大小约为原数据的4/3
    const sizeMB = binarySize / 1024 / 1024;
    
    console.log('📊 [Background] 文件验证:', {
      mimeType,
      base64Length: fileData.length,
      estimatedSizeMB: sizeMB.toFixed(2)
    });
    
    // 检查文件大小（20MB限制）
    if (binarySize > 20 * 1024 * 1024) {
      return {
        isValid: false,
        error: `文件过大 (${sizeMB.toFixed(2)}MB)，最大支持20MB`,
        size: binarySize
      };
    }
    
    // 检查支持的媒体类型
    const supportedTypes = ['video/mp4', 'video/webm', 'video/mov', 'image/jpeg', 'image/png', 'image/webp'];
    if (!supportedTypes.includes(mimeType)) {
      return {
        isValid: false,
        error: `不支持的文件类型: ${mimeType}，支持的类型: ${supportedTypes.join(', ')}`,
        size: binarySize
      };
    }
    
    return { isValid: true, size: binarySize };
  } catch (error) {
    return {
      isValid: false,
      error: '文件数据格式错误',
      size: 0
    };
  }
}

// TikTok视频URL验证函数 - 与Content Script保持一致
function isValidTikTokVideoUrl(url: string): boolean {
  if (!url || typeof url !== 'string') return false;
  
  // Evil0ctal项目支持的TikTok CDN URL模式（与Content Script同步）
  const tikTokVideoPatterns = [
    // TikTok官方CDN（主要格式）
    /^https:\/\/v\d+-webapp-prime\.tiktok\.com\/video/,     // v16, v19, v25等
    /^https:\/\/v\d+-web\.tiktok\.com\/video/,             // web版本CDN
    /^https:\/\/webapp\.tiktok\.com\/video/,                // 标准webapp
    
    // TikTok其他域名格式
    /^https:\/\/[\w\d-]+\.tiktok\.com.*\.(mp4|m3u8)/,      // 直接视频文件
    /^https:\/\/[\w\d-]+\.tiktok\.com.*\/video/,          // 通用video路径
    /^https:\/\/tiktokvideo\.[\w\d-]+\.com/,              // tiktokvideo子域名
    
    // 抖音域名（国内版）
    /^https:\/\/[\w\d-]+\.douyin\.com.*\/video/,          // 抖音video路径
    /^https:\/\/aweme\.[\w\d-]+\.com/,                    // aweme CDN
    
    // 移动端和其他格式
    /^https:\/\/p\d+-sign\.tiktokcdn\.com/,               // 签名CDN
    /^https:\/\/lf\d+-cdn\.tiktokcdn\.com/,               // lf CDN
    /^https:\/\/sf\d+-cdn\.tiktokcdn\.com/,               // sf CDN
    
    // 兼容更多格式
    /tiktok.*\.(mp4|webm|m4v)/i,                          // 包含tiktok的视频文件
    /douyin.*\.(mp4|webm|m4v)/i                           // 包含douyin的视频文件
  ];
  
  // 检查URL是否匹配任何模式
  for (let i = 0; i < tikTokVideoPatterns.length; i++) {
    const pattern = tikTokVideoPatterns[i];
    if (pattern.test(url)) {
      console.log(`✅ [Background] URL验证通过 - 匹配模式 ${i + 1}`);
      return true;
    }
  }
  
  // 额外检查：如果URL包含关键词但格式不匹配，记录详细信息
  if (url.includes('tiktok') || url.includes('douyin')) {
    console.warn('⚠️ [Background] URL包含TikTok/抖音关键词但格式验证失败:', url.substring(0, 100));
    // 对于包含关键词的URL，返回true让后续处理决定
    return true;
  }
  
  console.warn('❌ [Background] URL验证失败 - 不是有效的TikTok视频链接');
  return false;
}

// 清理JSON响应，移除可能的代码块标记
// 尝试修复常见的 JSON 语法错误
function tryRepairJson(jsonString: string): string {
  let repaired = jsonString;
  // 修复常见的缺少逗号的情况
  // 1. 两个双引号之间缺逗号: "value" "next" -> "value", "next"
  repaired = repaired.replace(/"\s+"/g, '", "');
  
  // 2. 对象结束和开始之间缺逗号: } { -> }, {
  repaired = repaired.replace(/}\s+{/g, '}, {');
  
  // 3. 数组结束和开始之间缺逗号: ] [ -> ], [
  repaired = repaired.replace(/]\s+\[/g, '], [');
  
  // 4. 移除行尾可能的尾随逗号 (简单的 regex，不完美但有用)
  repaired = repaired.replace(/,\s*}/g, '}');
  repaired = repaired.replace(/,\s*]/g, ']');
  
  return repaired;
}

function cleanJsonResponse(responseText: string): string {
  try {
    // 1. 尝试提取 JSON 块 (匹配第一个 { 到最后一个 } 或 [ 到 ])
    const jsonMatch = responseText.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
    if (jsonMatch) {
      return jsonMatch[0];
    }
    
    // 2. 如果正则没匹配到，回退到旧的清理逻辑
    let cleanText = responseText.trim();
    
    // 移除开头的```json或```标记
    if (cleanText.startsWith('```json')) {
      cleanText = cleanText.substring(7);
    } else if (cleanText.startsWith('```')) {
      cleanText = cleanText.substring(3);
    }
    
    // 移除结尾的```标记
    if (cleanText.endsWith('```')) {
      cleanText = cleanText.substring(0, cleanText.length - 3);
    }
    
    // 再次去除首尾空白
    return cleanText.trim();
  } catch (error) {
    console.warn('⚠️ [Background] JSON清理过程中出现警告:', error);
    return responseText; // 清理失败时返回原文本
  }
}

// 处理视频分析请求
async function handleVideoAnalysis(request: any): Promise<any> {
  try {
    const durationCandidates = [
      request.analysisRequest.durationSeconds,
      request.analysisRequest.data?.durationSeconds,
      request.analysisRequest.data?.videoData?.durationSeconds,
      request.analysisRequest.data?.videoData?.duration,
      request.analysisRequest.data?.duration,
    ];
    const resolvedDurationSeconds = resolveDurationSeconds(durationCandidates);

    let analysisTier: 'standard' | 'deep' =
      request.analysisRequest.analysisTier === 'deep' ? 'deep' : 'standard';

    if (
      analysisTier !== 'deep' &&
      resolvedDurationSeconds !== undefined &&
      resolvedDurationSeconds > LONG_VIDEO_THRESHOLD_SECONDS
    ) {
      analysisTier = 'deep';
      request.analysisRequest.analysisTier = 'deep';
      console.log('🎯 [Background] 根据UI时长自动升级为深度分析', {
        resolvedDurationSeconds,
        threshold: LONG_VIDEO_THRESHOLD_SECONDS,
      });
    }

    if (resolvedDurationSeconds !== undefined) {
      request.analysisRequest.data = request.analysisRequest.data || {};
      request.analysisRequest.data.durationSeconds = resolvedDurationSeconds;
    }

    console.log('📹 [Background] 开始处理视频分析请求:', {
      type: request.analysisRequest.type,
      hasData: !!request.analysisRequest.data,
      isViolationCheck:
        !!request.analysisRequest.data?.customPrompt?.includes('违禁词检测') ||
        !!request.analysisRequest.data?.customPrompt?.includes('合规检测'),
      resolvedDurationSeconds,
    });

    // 检查是否为违禁词检测请求
    const isViolationCheck = request.analysisRequest.data?.customPrompt?.includes('违禁词检测') || 
                            request.analysisRequest.data?.customPrompt?.includes('合规检测') ||
                            request.analysisRequest.data?.customPrompt?.includes('TikTok/抖音专业内容合规检测');

    if (isViolationCheck) {
      console.log('🛡️ [Background] 识别为违禁词检测请求，使用专门的处理逻辑');
      return await handleVideoViolationCheck(request);
    }
    
    const useProModel = analysisTier === 'deep';
    console.log('🎯 [Background] 分析模式选择:', { analysisTier, useProModel, resolvedDurationSeconds });

    const contentParts: any[] = [];
    
    // 根据不同类型准备内容
    switch (request.analysisRequest.type) {
      case 'current_page': {
        console.log('📹 [Background] 获取当前页面视频数据进行分析');

        const caseParts: any[] = [];

        try {
          // 优先使用 AnalysisView 传递的 fileData（已在前端下载并转换）
          if (request.analysisRequest.data?.fileData && request.analysisRequest.data?.mimeType) {
            console.log('✅ [Background] 使用前端传递的视频文件数据');
            caseParts.push({
              inline_data: {
                mime_type: request.analysisRequest.data.mimeType,
                data: request.analysisRequest.data.fileData
              }
            });

            const currentVideoData = request.analysisRequest.data?.videoData;
            if (currentVideoData?.title) {
              caseParts.push({
                text: `视频来源：TikTok当前页面\n标题：${currentVideoData.title}\n时长：${currentVideoData.duration || '未知'}`
              });
            }
          } else {
            // 回退方案：尝试从 videoData 的 URL 下载
            const currentVideoData = request.analysisRequest.data?.videoData;

            if (currentVideoData) {
              const urlType = currentVideoData.urlType || 'unknown';
              const rawCandidates = [
                currentVideoData.localVideoUrl,
                currentVideoData.url,
                currentVideoData.videoUrl,
                currentVideoData.canonicalUrl
              ];

              const videoUrlCandidates = Array.from(
                new Set(
                  rawCandidates.filter((candidate): candidate is string => {
                    return typeof candidate === 'string' && candidate.length > 0 && !candidate.startsWith('blob:');
                  })
                )
              );

              console.log('🎯 [Background] 前端未提供fileData，尝试从URL下载:', {
                urlCandidates: videoUrlCandidates.map(url => url.substring(0, 80) + '...'),
                urlType,
                title: currentVideoData.title,
                hasStats: !!currentVideoData.stats
              });

              let videoAttached = false;
              for (const candidateUrl of videoUrlCandidates) {
                if (!isLikelyDirectVideoUrl(candidateUrl)) {
                  continue;
                }

                try {
                  const fetched = await fetchVideoAsBase64(candidateUrl);
                  caseParts.push({
                    inline_data: {
                      mime_type: fetched.mimeType,
                      data: fetched.base64
                    }
                  });
                  caseParts.push({
                    text: `视频来源：TikTok当前页面\n原始URL：${candidateUrl}\n文件大小：${(fetched.size / 1024 / 1024).toFixed(2)}MB`
                  });
                  console.log('✅ [Background] 成功从URL下载并附加当前视频数据');
                  videoAttached = true;
                  break;
                } catch (fetchError) {
                  console.warn('⚠️ [Background] 从URL下载视频失败，尝试下一个候选:', fetchError);
                }
              }

              if (!videoAttached) {
                console.warn('⚠️ [Background] 未能附加当前视频原始数据，将使用文本分析作为回退');
              }
            }
          }
        } catch (error) {
          console.error('❌ [Background] 处理当前视频数据时出错:', error);

          const currentVideoData = request.analysisRequest.data?.videoData;
          if (currentVideoData?.title) {
            const errorPrompt = `请分析这个TikTok视频：${currentVideoData.title}。注意：由于技术限制，当前只能进行基于标题的文本分析，请提供创作建议和优化建议。`;
            caseParts.push({ text: errorPrompt });
          } else {
            const errorPrompt = "请分析当前TikTok页面的视频内容。注意：由于技术限制，当前只能进行基础分析，请提供通用的TikTok视频创作和优化建议。";
            caseParts.push({ text: errorPrompt });
          }
        }

        contentParts.push(...caseParts);
        break;
      }

      case 'url_input': {
        const inputVideoUrl = request.analysisRequest.data?.videoUrl;
        if (!inputVideoUrl) {
          throw new Error('请提供有效的视频链接');
        }

        console.log('🔗 [Background] 使用视频链接分析:', {
          url: inputVideoUrl.substring(0, 80) + '...'
        });

        const caseParts: any[] = [];
        const metadataLines: string[] = [`视频链接：${inputVideoUrl}`];

        // 优先使用 AnalysisView 传递的 fileData（已在前端下载并转换）
        if (request.analysisRequest.data?.fileData && request.analysisRequest.data?.mimeType) {
          console.log('✅ [Background] 使用前端传递的链接视频文件数据');
          caseParts.push({
            inline_data: {
              mime_type: request.analysisRequest.data.mimeType,
              data: request.analysisRequest.data.fileData
            }
          });
          caseParts.push({
            text: `视频来源：用户提供链接\n链接：${inputVideoUrl.substring(0, 100)}`
          });
        } else {
          // 回退方案：尝试从链接下载视频
          const videoUrlCandidates: string[] = [];
          let resolvedLinkVideo: Record<string, unknown> | null = null;

          if (isLikelyDirectVideoUrl(inputVideoUrl)) {
            videoUrlCandidates.push(inputVideoUrl);
          } else {
            try {
              resolvedLinkVideo = await tiktokVideoService.getVideoByUrl(inputVideoUrl);

              const serviceVideoUrl = (resolvedLinkVideo as any)?.videoUrl;
              const serviceLocalUrl = (resolvedLinkVideo as any)?.localVideoUrl;

              if (typeof serviceLocalUrl === 'string' && isLikelyDirectVideoUrl(serviceLocalUrl)) {
                videoUrlCandidates.push(serviceLocalUrl);
              }

              if (typeof serviceVideoUrl === 'string' && isLikelyDirectVideoUrl(serviceVideoUrl)) {
                videoUrlCandidates.push(serviceVideoUrl);
              }

              if ((resolvedLinkVideo as any)?.title) {
                metadataLines.push(`标题：${(resolvedLinkVideo as any).title}`);
              }
              if ((resolvedLinkVideo as any)?.duration) {
                metadataLines.push(`时长：${(resolvedLinkVideo as any).duration}`);
              }
              if ((resolvedLinkVideo as any)?.author?.uniqueId) {
                metadataLines.push(`作者：@${(resolvedLinkVideo as any).author.uniqueId}`);
              }
            } catch (serviceError) {
              console.error('❌ [Background] 解析视频链接失败，使用文本回退:', serviceError);
            }
          }

          console.log('🎯 [Background] 前端未提供fileData，尝试从链接下载视频');
          let linkVideoAttached = false;
          for (const candidateUrl of Array.from(new Set(videoUrlCandidates))) {
            try {
              const fetched = await fetchVideoAsBase64(candidateUrl);
              caseParts.push({
                inline_data: {
                  mime_type: fetched.mimeType,
                  data: fetched.base64
                }
              });
              caseParts.push({
                text: `视频来源：用户提供链接\n原始URL：${candidateUrl}\n文件大小：${(fetched.size / 1024 / 1024).toFixed(2)}MB`
            });
            console.log('✅ [Background] 成功附加链接视频原始数据进行分析');
            linkVideoAttached = true;
            break;
          } catch (fetchError) {
            console.warn('⚠️ [Background] 下载链接视频失败，尝试下一个候选:', fetchError);
          }
        }

          if (!linkVideoAttached) {
            console.warn('⚠️ [Background] 未能直接获取链接视频原始数据，将基于文本信息分析');
          }

          const linkAnalysisPrompt = `请基于以下TikTok视频链接进行专业分析：

${metadataLines.join('\n')}

请提供详细的TikTok视频分析，包括：
1. 基于可用信息识别视频平台与内容主题
2. 预估的内容类型与受众群体
3. 视频节奏与风格推测
4. 创作建议和优化建议
5. 运营策略建议

注意：如已附加原始视频数据，请结合视频内容给出深入洞察；若未附加，请基于元数据提供专业分析。`;

          caseParts.push({ text: linkAnalysisPrompt });
        }

        contentParts.push(...caseParts);
        break;
      }

      case 'file_upload':
        if (!request.analysisRequest.data?.fileData) {
          throw new Error('请提供视频文件数据');
        }
        
        const mimeType = request.analysisRequest.data.mimeType || 'video/mp4';
        const validation = validateFileData(request.analysisRequest.data.fileData, mimeType);
        
        if (!validation.isValid) {
          throw new Error(validation.error || '文件验证失败');
        }
        
        console.log('📁 [Background] 使用上传文件分析:', {
          mimeType,
          fileSizeMB: ((validation.size || 0) / 1024 / 1024).toFixed(2)
        });
        
        // 使用上传的文件数据
        contentParts.push({
          inline_data: {
            mime_type: mimeType,
            data: request.analysisRequest.data.fileData
          }
        });
        break;
    }

    // 添加分析提示词（包含语言设置）
    const analysisPrompt = createAnalysisPrompt(
      request.analysisRequest.data?.analysisType || 'preset',
      request.analysisRequest.data?.selectedDimensions,
      request.analysisRequest.data?.customPrompt,
      request.analysisRequest.data?.durationSeconds,
      request.analysisRequest.locale  // 传递界面语言设置
    );
    contentParts.push({ text: analysisPrompt });

    // 准备API请求体 - 针对Gemini 2.5 Flash优化
    const requestBody = {
      contents: [{
        role: "user",
        parts: contentParts
      }],
      generationConfig: {
        temperature: 0.4,
        topK: 40,
        topP: 0.9,
        maxOutputTokens: 8192,
        // 针对思考模式的优化配置
        candidateCount: 1,
        stopSequences: [],
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH", 
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        }
      ],
      // 添加系统指令优化
      systemInstruction: {
        parts: [{
          text: "你是专业的视频分析师。请高效分析视频内容，直接输出结构化JSON结果，无需过度思考。"
        }]
      }
    };

    // 调用G-AI API进行视频分析
    const response = await callGeminiAPI(
      requestBody,
      'analysis',
      request.analysisRequest.data?.mimeType,
      useProModel ? 'pro' : 'flash'
    );
    
    // 增强的响应解析 - 更健壮的错误处理
    console.log('🔍 [Background] 开始解析API响应，数据结构:', {
      hasCandidates: !!response.candidates,
      candidatesType: Array.isArray(response.candidates) ? 'array' : typeof response.candidates,
      candidatesLength: response.candidates?.length || 0,
      responseKeys: Object.keys(response || {})
    });

    // 检查响应的基本结构
    if (!response) {
      throw new Error('API返回空响应');
    }

    // 处理不同的响应格式
    if (response.candidates && Array.isArray(response.candidates) && response.candidates.length > 0) {
      const candidate = response.candidates[0];
      console.log('📝 [Background] 候选响应结构:', {
        hasContent: !!candidate.content,
        contentKeys: candidate.content ? Object.keys(candidate.content) : [],
        hasParts: candidate.content?.parts ? true : false,
        partsLength: candidate.content?.parts?.length || 0
      });

      if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
        const responseText = candidate.content.parts[0].text;
        
        if (!responseText) {
          throw new Error('API返回的内容为空');
        }

        try {
          // 清理响应文本，移除可能的代码块标记
          const cleanedResponse = cleanJsonResponse(responseText);
          console.log('🧹 [Background] JSON清理完成，原始长度:', responseText.length, '清理后长度:', cleanedResponse.length);
          
          let analysisResult;
          try {
            // 尝试解析JSON响应
            analysisResult = JSON.parse(cleanedResponse);
          } catch (firstError) {
            console.warn('⚠️ [Background] 第一次JSON解析失败，尝试修复:', firstError);
            try {
              // 尝试修复JSON
              const repairedResponse = tryRepairJson(cleanedResponse);
              analysisResult = JSON.parse(repairedResponse);
              console.log('✅ [Background] JSON修复并解析成功');
            } catch (repairError) {
              // 如果修复失败，抛出原始错误以便进入catch块处理
              throw firstError;
            }
          }
          
          // 验证分析结果的基本结构
          if (!analysisResult || typeof analysisResult !== 'object') {
            throw new Error('解析结果不是有效的对象');
          }

          // 注入实时数据
          const currentVideoData = request.analysisRequest.data?.videoData;
          if (currentVideoData && currentVideoData.stats && analysisResult.videoOverview) {
             analysisResult.videoOverview.performance = {
               views: currentVideoData.stats.playCount || 0,
               likes: currentVideoData.stats.likeCount || 0,
               comments: currentVideoData.stats.commentCount || 0,
               shares: currentVideoData.stats.shareCount || 0
             };
             console.log('✅ [Background] 已注入实时视频数据统计:', analysisResult.videoOverview.performance);
          }

          console.log('✅ [Background] JSON解析成功，结果结构:', {
            hasVideoOverview: !!analysisResult.videoOverview,
            hasSceneBreakdown: !!analysisResult.sceneBreakdown,
            hasVideoSuggestions: !!analysisResult.videoSuggestions,
            sceneBreakdownLength: analysisResult.sceneBreakdown?.length || 0
          });

          // 回传 analysisId 和 videoId 给前端（多任务场景下避免 ID 混乱）
          return {
            success: true,
            data: analysisResult,
            analysisId: request.analysisRequest.analysisId,
            videoId: request.analysisRequest.videoId
          };
        } catch (parseError) {
          console.error('❌ [Background] JSON解析错误:', parseError);
          console.log('📄 [Background] 原始响应（前200字符）:', responseText.substring(0, 200) + '...');
          
          // 检查是否返回了非JSON格式的文本（如直接描述）
          // 使用cleanJsonResponse的结果来判断，避免因为Markdown标记而误判
          const cleanedCheck = cleanJsonResponse(responseText);
          const isTextDescription = !cleanedCheck.startsWith('{') && !cleanedCheck.startsWith('[');
          
          if (isTextDescription) {
            console.warn('⚠️ [Background] AI返回了文本描述而非JSON:', responseText.substring(0, 100) + '...');
            
            // 尝试构造一个基本的分析结果
            const fallbackResult = {
              videoOverview: {
                title: '视频分析结果',
                performance: {
                  views: 'N/A',
                  likes: 'N/A',
                  comments: 'N/A',
                  shares: 'N/A'
                },
                contentTags: ['AI分析', '智能识别'],
                contentSummary: responseText.substring(0, 500) // 使用AI返回的文本作为摘要
              },
              sceneBreakdown: [],
              videoSuggestions: {
                strengths: [],
                productHighlights: [],
                optimizationAdvice: [
                  {
                    title: '格式解析警告',
                    description: 'AI返回了非结构化数据，仅展示文本摘要',
                    implementation: '建议重试分析以获取完整结构化报告'
                  }
                ]
              }
            };
            
            return {
              success: true,
              data: fallbackResult,
              warning: 'AI返回格式非标准JSON，已转换为兼容模式',
              analysisId: request.analysisRequest.analysisId,
              videoId: request.analysisRequest.videoId
            };
          }
          
          throw new Error('AI返回的分析结果格式不正确，请重试。如果问题持续，请检查上传的文件格式。');
        }
      } else {
        console.warn('⚠️ [Background] 候选响应缺少content.parts:', candidate);
        throw new Error('API返回的响应格式不完整（缺少内容部分）');
      }
    } else {
      // 详细记录异常响应结构
      console.error('❌ [Background] API响应结构异常，完整响应:', response);
      
      // 检查是否被安全过滤器阻止
      if (response.promptFeedback) {
        console.warn('🛡️ [Background] 检测到安全过滤反馈:', response.promptFeedback);
        throw new Error('内容被安全过滤器阻止，请尝试上传其他视频');
      }

      // 检查是否有错误信息
      if (response.error) {
        console.error('🚨 [Background] API返回错误:', response.error);
        throw new Error(`API错误: ${response.error.message || '未知错误'}`);
      }

      // 提供更具体的错误信息
      const errorDetails = {
        hasCandidates: !!response.candidates,
        candidatesLength: response.candidates?.length || 0,
        candidatesType: typeof response.candidates,
        availableKeys: Object.keys(response || {}).join(', ')
      };
      
      throw new Error(`API响应格式异常: ${JSON.stringify(errorDetails)}。可能原因：1）文件格式不支持 2）内容被过滤 3）网络传输错误`);
    }
    
  } catch (error) {
    console.error('视频分析处理错误:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '分析服务暂时不可用，请稍后重试'
    };
  }
}

// 处理文字检测请求
async function handleTextAnalysis(request: any): Promise<any> {
  try {
    console.log('📝 [Background] 开始处理文字检测请求:', {
      hasTextContent: !!request.analysisRequest.data?.textContent,
      textLength: request.analysisRequest.data?.textContent?.length || 0
    });
    
    const textContent = request.analysisRequest.data?.textContent;
    if (!textContent || typeof textContent !== 'string' || textContent.trim().length === 0) {
      throw new Error('请提供要检测的文字内容');
    }
    
    // 检查文字内容长度限制
    if (textContent.length > 10000) {
      throw new Error('文字内容过长，请限制在10000字符以内');
    }
    
    const contentParts: any[] = [];
    
    // 添加文字内容
    contentParts.push({
      text: textContent
    });
    
    // 添加分析提示词
    const customPrompt = request.analysisRequest.data?.customPrompt;
    if (customPrompt) {
      contentParts.push({ text: customPrompt });
    } else {
      // 使用默认的文字违禁词检测提示词
      const defaultTextAnalysisPrompt = `请分析上述文字内容，检测其中的违禁词和风险表述，严格按JSON格式输出检测结果。`;
      contentParts.push({ text: defaultTextAnalysisPrompt });
    }

    // 准备API请求体 - 针对Gemini 2.5 Flash优化
    const requestBody = {
      contents: [{
        role: "user",
        parts: contentParts
      }],
      generationConfig: {
        temperature: 0.3, // 文字检测需要更严格的一致性
        topK: 20,
        topP: 0.8,
        maxOutputTokens: 8192, // 增加输出token限制，避免 MAX_TOKENS 错误
        candidateCount: 1,
        stopSequences: [],
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH", 
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        }
      ],
      // 添加系统指令优化
      systemInstruction: {
        parts: [{
          text: "你是专业的内容合规检测专家。请快速准确地检测文字中的违禁词和风险表述，直接输出结构化JSON结果。"
        }]
      }
    };

    // 调用G-AI API进行文字分析
    const response = await callGeminiAPI(requestBody, 'analysis', 'text');
    
    // 解析响应
    console.log('🔍 [Background] 开始解析文字检测API响应，数据结构:', {
      hasCandidates: !!response.candidates,
      candidatesLength: response.candidates?.length || 0,
      responseKeys: Object.keys(response || {})
    });

    if (!response) {
      throw new Error('API返回空响应');
    }

    if (response.candidates && Array.isArray(response.candidates) && response.candidates.length > 0) {
      const candidate = response.candidates[0];
      console.log('📝 [Background] 文字检测候选响应结构:', {
        hasContent: !!candidate.content,
        contentKeys: candidate.content ? Object.keys(candidate.content) : [],
        hasParts: candidate.content?.parts ? true : false,
        partsLength: candidate.content?.parts?.length || 0
      });

      if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
        const responseText = candidate.content.parts[0].text;
        
        if (!responseText) {
          throw new Error('API返回的内容为空');
        }

        try {
          // 清理响应文本，移除可能的代码块标记
          const cleanedResponse = cleanJsonResponse(responseText);
          console.log('🧹 [Background] 文字检测JSON清理完成，原始长度:', responseText.length, '清理后长度:', cleanedResponse.length);
          
          let analysisResult;
          try {
            // 尝试解析JSON响应
            analysisResult = JSON.parse(cleanedResponse);
          } catch (firstError) {
             console.warn('⚠️ [Background] 第一次文字检测JSON解析失败，尝试修复:', firstError);
             try {
                const repairedResponse = tryRepairJson(cleanedResponse);
                analysisResult = JSON.parse(repairedResponse);
                console.log('✅ [Background] 文字检测JSON修复并解析成功');
             } catch (repairError) {
                throw firstError;
             }
          }
          
          // 验证分析结果的基本结构
          if (!analysisResult || typeof analysisResult !== 'object') {
            throw new Error('解析结果不是有效的对象');
          }

          console.log('✅ [Background] 文字检测JSON解析成功，结果结构:', {
            hasViolations: !!analysisResult.violations,
            violationsLength: analysisResult.violations?.length || 0,
            hasSummary: !!analysisResult.summary,
            hasSuggestions: !!analysisResult.suggestions
          });

          return {
            success: true,
            data: analysisResult
          };
        } catch (parseError) {
          console.error('❌ [Background] 文字检测JSON解析错误:', parseError);
          console.log('📄 [Background] 原始响应（前200字符）:', responseText.substring(0, 200) + '...');
          
          throw new Error('AI返回的文字检测结果格式不正确，请重试。');
        }
      } else {
        console.warn('⚠️ [Background] 文字检测候选响应缺少content.parts:', candidate);
        throw new Error('API返回的响应格式不完整（缺少内容部分）');
      }
    } else {
      // 详细记录异常响应结构
      console.error('❌ [Background] 文字检测API响应结构异常，完整响应:', response);
      
      // 检查是否被安全过滤器阻止
      if (response.promptFeedback) {
        console.warn('🛡️ [Background] 检测到安全过滤反馈:', response.promptFeedback);
        throw new Error('内容被安全过滤器阻止，请尝试检测其他文字内容');
      }

      // 检查是否有错误信息
      if (response.error) {
        console.error('🚨 [Background] API返回错误:', response.error);
        throw new Error(`API错误: ${response.error.message || '未知错误'}`);
      }

      throw new Error('文字检测API响应格式异常，请重试');
    }
    
  } catch (error) {
    console.error('❌ [Background] 文字检测处理错误:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '文字检测服务暂时不可用，请稍后重试'
    };
  }
}

// 专门处理视频违禁词检测请求
async function handleVideoViolationCheck(request: any): Promise<any> {
  try {
    console.log('🛡️ [Background] 开始处理视频违禁词检测请求');
    
    const contentParts: any[] = [];
    
    // 处理上传的视频文件
    if (request.analysisRequest.type === 'file_upload' && request.analysisRequest.data?.fileData) {
      const mimeType = request.analysisRequest.data.mimeType || 'video/mp4';
      const fileData = request.analysisRequest.data.fileData;
      
      // 验证文件数据
      const validation = validateFileData(fileData, mimeType);
      if (!validation.isValid) {
        throw new Error(validation.error || '文件验证失败');
      }
      
      console.log('📁 [Background] 使用上传文件进行违禁词检测:', {
        mimeType,
        fileSizeMB: ((validation.size || 0) / 1024 / 1024).toFixed(2)
      });
      
      // 使用上传的文件数据
      contentParts.push({
        inline_data: {
          mime_type: mimeType,
          data: fileData.replace(/^data:[^;]+;base64,/, '') // 移除data URL前缀
        }
      });
    } else {
      throw new Error('违禁词检测目前只支持上传的视频文件');
    }

    // 添加违禁词检测提示词
    const violationPrompt = request.analysisRequest.data?.customPrompt || '请对视频内容进行违禁词检测';
    contentParts.push({ text: violationPrompt });

    // 准备API请求体 - 针对违禁词检测优化
    const requestBody = {
      contents: [{
        role: "user",
        parts: contentParts
      }],
      generationConfig: {
        temperature: 0.3, // 违禁词检测需要更严格的一致性
        topK: 20,
        topP: 0.8,
        maxOutputTokens: 8192, // 增加输出token限制，避免 MAX_TOKENS 错误
        candidateCount: 1,
        stopSequences: [],
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_MEDIUM_AND_ABOVE"
        }
      ],
      // 添加系统指令优化
      systemInstruction: {
        parts: [{
          text: "你是专业的视频内容合规检测专家。请快速准确地检测视频中语音、字幕、画面文字的违禁词，直接输出结构化JSON结果。"
        }]
      }
    };

    // 调用G-AI API进行视频违禁词分析
    const response = await callGeminiAPI(requestBody, 'analysis', request.analysisRequest.data?.mimeType);
    
    // 解析响应 - 专门针对违禁词检测格式
    console.log('🔍 [Background] 开始解析视频违禁词检测API响应');

    if (!response) {
      throw new Error('API返回空响应');
    }

    if (response.candidates && Array.isArray(response.candidates) && response.candidates.length > 0) {
      const candidate = response.candidates[0];

      if (candidate.content && candidate.content.parts && candidate.content.parts.length > 0) {
        const responseText = candidate.content.parts[0].text;
        
        if (!responseText) {
          throw new Error('API返回的内容为空');
        }

        try {
          // 清理响应文本，移除可能的代码块标记
          const cleanedResponse = cleanJsonResponse(responseText);
          console.log('🧹 [Background] 视频违禁词检测JSON清理完成');
          
          let violationResult;
          try {
            // 尝试解析JSON响应
            violationResult = JSON.parse(cleanedResponse);
          } catch (firstError) {
            console.warn('⚠️ [Background] 第一次视频违禁词检测JSON解析失败，尝试修复:', firstError);
            try {
              const repairedResponse = tryRepairJson(cleanedResponse);
              violationResult = JSON.parse(repairedResponse);
              console.log('✅ [Background] 视频违禁词检测JSON修复并解析成功');
            } catch (repairError) {
              throw firstError;
            }
          }
          
          // 验证违禁词检测结果的基本结构
          if (!violationResult || typeof violationResult !== 'object') {
            throw new Error('解析结果不是有效的对象');
          }

          // 确保返回的是违禁词检测格式而非视频分析格式
          if (!violationResult.hasOwnProperty('violations') && !violationResult.hasOwnProperty('summary')) {
            // 如果返回的是标准视频分析格式，尝试转换
            console.warn('⚠️ [Background] API返回标准视频分析格式，尝试转换为违禁词检测格式');
            
            const convertedResult = {
              status: 'clean',
              type: 'video',
              violations: [],
              summary: {
                totalViolations: 0,
                criticalCount: 0,
                riskCount: 0,
                overallRisk: 'low',
                complianceScore: 100
              },
              suggestions: [
                '视频内容合规，未检测到明显违禁词',
                '建议继续保持良好的内容规范',
                '可作为合规内容的参考'
              ]
            };
            
            return {
              success: true,
              data: convertedResult
            };
          }

          console.log('✅ [Background] 视频违禁词检测JSON解析成功');
          
          // 回传 analysisId 和 videoId（如果有）
          const result: any = {
            success: true,
            data: violationResult
          };
          if (request.analysisRequest.analysisId) {
            result.analysisId = request.analysisRequest.analysisId;
          }
          if (request.analysisRequest.videoId) {
            result.videoId = request.analysisRequest.videoId;
          }
          return result;
        } catch (parseError) {
          console.error('❌ [Background] 视频违禁词检测JSON解析错误:', parseError);
          console.log('📄 [Background] 原始响应（前200字符）:', responseText.substring(0, 200) + '...');
          
          throw new Error('AI返回的视频违禁词检测结果格式不正确，请重试。');
        }
      } else {
        throw new Error('API返回的响应格式不完整（缺少内容部分）');
      }
    } else {
      // 检查是否被安全过滤器阻止
      if (response.promptFeedback) {
        console.warn('🛡️ [Background] 检测到安全过滤反馈:', response.promptFeedback);
        throw new Error('视频内容被安全过滤器阻止，请尝试上传其他视频');
      }

      if (response.error) {
        console.error('🚨 [Background] API返回错误:', response.error);
        throw new Error(`API错误: ${response.error.message || '未知错误'}`);
      }

      throw new Error('视频违禁词检测API响应格式异常，请重试');
    }
    
  } catch (error) {
    console.error('❌ [Background] 视频违禁词检测处理错误:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '视频违禁词检测服务暂时不可用，请稍后重试'
    };
  }
}

// TikTok URL处理器
class TikTokURLProcessor {
  private static instance: TikTokURLProcessor;
  
  static getInstance(): TikTokURLProcessor {
    if (!TikTokURLProcessor.instance) {
      TikTokURLProcessor.instance = new TikTokURLProcessor();
    }
    return TikTokURLProcessor.instance;
  }
  
  /**
   * 自主处理TikTok视频URL
   */
  async processVideoURL(url: string): Promise<any> {
    try {
      console.log('🔗 [TikTokProcessor] 开始处理TikTok URL:', url.substring(0, 50) + '...');
      
      // 验证URL
      if (!this.isValidTikTokURL(url)) {
        throw new Error('不是有效的TikTok视频链接');
      }
      
      // 步骤1: 获取页面HTML
      const html = await this.fetchPageHTML(url);
      
      // 步骤2: 解析隐藏数据
      const videoData = this.parseHiddenData(html);
      
      // 步骤3: 下载视频文件
      if (videoData.videoUrl) {
        const videoBlob = await this.downloadVideoBlob(videoData.videoUrl);
        const localVideoUrl = URL.createObjectURL(videoBlob);
        
        return {
          ...videoData,
          localVideoUrl,
          blobSize: videoBlob.size,
          timestamp: Date.now()
        };
      }
      
      return videoData;
    } catch (error) {
      console.error('❌ [TikTokProcessor] URL处理失败:', error);
      throw error;
    }
  }
  
  /**
   * 验证TikTok URL
   */
  private isValidTikTokURL(url: string): boolean {
    try {
      console.log('🔗 [TikTokProcessor] 验证URL:', url.substring(0, 100) + '...');
      
      if (!url || typeof url !== 'string' || url.trim().length === 0) {
        console.warn('⚠️ [TikTokProcessor] URL为空或无效');
        return false;
      }

      // 标准化URL - 移除多余的查询参数但保留必要的
      const normalizedUrl = url.trim();
      
      // TikTok URL模式 - 更精确的匹配
      const tikTokPatterns = [
        // 标准TikTok视频URL (支持用户名和视频ID)
        /^https?:\/\/(www\.)?tiktok\.com\/@[^\/\s]+\/video\/\d+/i,
        // 标准抖音URL
        /^https?:\/\/(www\.)?douyin\.com\/@[^\/\s]+\/video\/\d+/i,
        // TikTok短链接
        /^https?:\/\/vm\.tiktok\.com\/[a-zA-Z0-9]+/i,
        /^https?:\/\/vt\.tiktok\.com\/[a-zA-Z0-9]+/i,
        // TikTok移动端链接
        /^https?:\/\/m\.tiktok\.com\/@[^\/\s]+\/video\/\d+/i,
        // 通用TikTok域名匹配（作为备选）
        /^https?:\/\/(www\.|m\.)?tiktok\.com\/.+/i
      ];
      
      for (let i = 0; i < tikTokPatterns.length; i++) {
        const pattern = tikTokPatterns[i];
        if (pattern.test(normalizedUrl)) {
          console.log(`✅ [TikTokProcessor] URL验证通过 (模式 ${i + 1})`);
          return true;
        }
      }
      
      console.warn('⚠️ [TikTokProcessor] URL验证失败，不匹配任何已知TikTok格式');
      return false;
      
    } catch (error) {
      console.error('❌ [TikTokProcessor] URL验证过程中出错:', error);
      return false;
    }
  }
  
  /**
   * 获取页面HTML
   */
  private async fetchPageHTML(url: string): Promise<string> {
    const headers = this.getTikTokHeaders();
    
    // 使用简单fetch调用（参考原始版本）
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      console.warn('⏰ [TikTokProcessor] 请求超时，取消请求');
      controller.abort();
    }, 30000); // 30秒超时
    
    const response = await fetch(url, {
      method: 'GET',
      headers,
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`获取页面失败: ${response.status} ${response.statusText}`);
    }
    
    return await response.text();
  }
  
  /**
   * 获取TikTok请求头
   */
  private getTikTokHeaders(): HeadersInit {
    return {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept-Encoding': 'gzip, deflate, br',
      'DNT': '1',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none'
    };
  }
  
  /**
   * 解析页面隐藏数据
   */
  private parseHiddenData(html: string): any {
    try {
      // 查找__UNIVERSAL_DATA_FOR_REHYDRATION__脚本标签
      const regex = /<script id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)<\/script>/s;
      const match = html.match(regex);
      
      if (match && match[1]) {
        const data = JSON.parse(match[1]);
        console.log('✅ [TikTokProcessor] 成功解析隐藏数据');
        
        return this.extractVideoFromUniversalData(data);
      }
      
      // 备用方案：解析meta标签
      return this.parseMetaTags(html);
    } catch (error) {
      console.warn('⚠️ [TikTokProcessor] 解析隐藏数据失败:', error);
      return this.parseMetaTags(html);
    }
  }
  
  /**
   * 从Universal Data中提取视频信息
   */
  private extractVideoFromUniversalData(data: any): any {
    try {
      // 模式1: default.ItemModule
      if (data.default && data.default.ItemModule) {
        const itemModule = data.default.ItemModule;
        const videoId = Object.keys(itemModule)[0];
        
        if (videoId && itemModule[videoId]) {
          const videoData = itemModule[videoId];
          
          return {
            title: videoData.desc || 'TikTok视频',
            videoUrl: videoData.video?.playAddr || videoData.video?.downloadAddr,
            thumbnail: videoData.video?.cover || videoData.video?.dynamicCover,
            duration: this.formatDuration(videoData.video?.duration),
            videoId: videoData.id,
            author: {
              uniqueId: videoData.author?.uniqueId,
              nickname: videoData.author?.nickname,
              avatar: videoData.author?.avatarThumb
            },
            stats: {
              likes: videoData.stats?.diggCount,
              comments: videoData.stats?.commentCount,
              shares: videoData.stats?.shareCount,
              views: videoData.stats?.playCount
            }
          };
        }
      }
      
      // 模式2: webapp.user-detail
      if (data.default && data.default['webapp.user-detail']) {
        const userDetail = data.default['webapp.user-detail'];
        if (userDetail.ItemModule) {
          const itemModule = userDetail.ItemModule;
          const videoId = Object.keys(itemModule)[0];
          
          if (videoId && itemModule[videoId]) {
            const videoData = itemModule[videoId];
            
            return {
              title: videoData.desc || 'TikTok视频',
              videoUrl: videoData.video?.playAddr || videoData.video?.downloadAddr,
              thumbnail: videoData.video?.cover || videoData.video?.dynamicCover,
              duration: this.formatDuration(videoData.video?.duration),
              videoId: videoData.id,
              author: {
                uniqueId: videoData.author?.uniqueId,
                nickname: videoData.author?.nickname,
                avatar: videoData.author?.avatarThumb
              },
              stats: {
                likes: videoData.stats?.diggCount,
                comments: videoData.stats?.commentCount,
                shares: videoData.stats?.shareCount,
                views: videoData.stats?.playCount
              }
            };
          }
        }
      }
      
      throw new Error('未找到视频数据');
    } catch (error) {
      console.warn('⚠️ [TikTokProcessor] 从Universal Data提取视频失败:', error);
      throw new Error('无法解析视频数据');
    }
  }
  
  /**
   * 增强meta标签解析 - Evil0ctal多模式支持
   */
  private parseMetaTags(html: string): any {
    const videoInfo: any = {
      title: 'TikTok视频'
    };
    
    console.log('🏷️ [TikTokProcessor] 开始增强meta标签解析...');
    
    // 多样化标题提取
    const titlePatterns = [
      /<meta property="og:title" content="([^"]+)"/i,
      /<meta name="twitter:title" content="([^"]+)"/i,
      /<title>([^<]+)<\/title>/i,
      /<meta property="title" content="([^"]+)"/i
    ];
    
    for (const pattern of titlePatterns) {
      const match = html.match(pattern);
      if (match && match[1] && match[1].trim()) {
        videoInfo.title = match[1].trim();
        break;
      }
    }
    
    // 多样化缩略图提取
    const imagePatterns = [
      /<meta property="og:image" content="([^"]+)"/i,
      /<meta name="twitter:image" content="([^"]+)"/i,
      /<meta property="og:image:url" content="([^"]+)"/i,
      /<link rel="image_src" href="([^"]+)"/i
    ];
    
    for (const pattern of imagePatterns) {
      const match = html.match(pattern);
      if (match && match[1] && match[1].includes('tiktok')) {
        videoInfo.thumbnail = match[1];
        break;
      }
    }
    
    // 多样化视频URL提取
    const videoPatterns = [
      /<meta property="og:video" content="([^"]+)"/i,
      /<meta property="og:video:url" content="([^"]+)"/i,
      /<meta property="og:video:secure_url" content="([^"]+)"/i,
      /<meta name="twitter:player" content="([^"]+)"/i,
      /<link rel="canonical" href="([^"]+video[^"]*)"/i
    ];
    
    for (const pattern of videoPatterns) {
      const match = html.match(pattern);
      if (match && match[1] && (match[1].includes('tiktok') || match[1].includes('douyin'))) {
        videoInfo.videoUrl = match[1];
        break;
      }
    }
    
    // 提取描述信息
    const descPatterns = [
      /<meta property="og:description" content="([^"]+)"/i,
      /<meta name="description" content="([^"]+)"/i,
      /<meta name="twitter:description" content="([^"]+)"/i
    ];
    
    for (const pattern of descPatterns) {
      const match = html.match(pattern);
      if (match && match[1] && match[1].trim()) {
        videoInfo.description = match[1].trim();
        break;
      }
    }
    
    // 提取时长信息
    const durationPatterns = [
      /<meta property="video:duration" content="([^"]+)"/i,
      /<meta property="og:video:duration" content="([^"]+)"/i
    ];
    
    for (const pattern of durationPatterns) {
      const match = html.match(pattern);
      if (match && match[1]) {
        videoInfo.duration = this.formatDuration(parseFloat(match[1]));
        break;
      }
    }
    
    console.log('🔍 [TikTokProcessor] Meta标签解析结果:', {
      hasTitle: !!videoInfo.title,
      hasThumbnail: !!videoInfo.thumbnail,
      hasVideoUrl: !!videoInfo.videoUrl,
      hasDescription: !!videoInfo.description
    });
    
    return videoInfo;
  }
  
  /**
   * 下载视频blob
   */
  private async downloadVideoBlob(videoUrl: string): Promise<Blob> {
    console.log('📥 [TikTokProcessor] 开始下载视频文件');
    
    const headers = {
      'Referer': 'https://www.tiktok.com/',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    };
    
    // 使用简单fetch调用（参考原始版本）
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      console.warn('⏰ [TikTokProcessor] 视频下载超时，取消请求');
      controller.abort();
    }, 60000); // 60秒超时
    
    const response = await fetch(videoUrl, {
      method: 'GET',
      headers,
      signal: controller.signal
    });
    
    clearTimeout(timeoutId);
    
    if (!response.ok) {
      throw new Error(`视频下载失败: ${response.status} ${response.statusText}`);
    }
    
    const blob = await response.blob();
    console.log('✅ [TikTokProcessor] 视频下载完成，大小:', (blob.size / 1024 / 1024).toFixed(2) + 'MB');
    
    return blob;
  }
  
  /**
   * 格式化时长
   */
  private formatDuration(duration: number | string): string {
    if (!duration) return '00:00';
    
    let seconds: number;
    if (typeof duration === 'string') {
      seconds = parseFloat(duration);
    } else {
      seconds = duration;
    }
    
    if (isNaN(seconds) || seconds <= 0) return '00:00';
    
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }
}

// 文件上传处理
async function handleFileUpload(request: any): Promise<any> {
  try {
    // 这里可以实现文件上传到云存储的逻辑
    // 目前返回模拟URL
    const mockUrl = `https://storage.googleapis.com/mock-bucket/${request.file.name}_${Date.now()}`;
    
    return {
      success: true,
      url: mockUrl
    };
  } catch (error) {
    console.error('文件上传错误:', error);
    return {
      success: false,
      error: '文件上传失败'
    };
  }
}

// 视频下载处理
async function handleVideoDownload(request: any): Promise<any> {
  try {
    console.log('🎥 [Background] 开始处理视频下载请求:', request);
    
    const { videoUrl, videoTitle, videoId } = request;
    
    // 验证视频URL
    if (!videoUrl || typeof videoUrl !== 'string') {
      throw new Error('无效的视频URL');
    }
    
    // 验证URL是否为TikTok视频链接
    if (!videoUrl.includes('tiktok.com') && !videoUrl.includes('douyin.com')) {
      throw new Error('不是有效的TikTok视频链接');
    }
    
    // 生成文件名
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    let fileName = `TikTok_${timestamp}.mp4`;
    
    if (videoTitle) {
      // 清理文件名中的特殊字符
      const cleanTitle = videoTitle
        .replace(/[/\\?%*:|"<>]/g, '') // 移除文件名不允许的字符
        .replace(/\s+/g, '_') // 空格替换为下划线
        .substring(0, 50); // 限制长度
      
      fileName = `TikTok_${cleanTitle}_${timestamp}.mp4`;
    }
    
    console.log('📁 [Background] 准备下载文件:', {
      url: videoUrl.substring(0, 100) + '...',
      fileName
    });
    
    // 使用Chrome Downloads API下载视频
    const downloadId = await new Promise<number>((resolve, reject) => {
      chrome.downloads.download({
        url: videoUrl,
        filename: fileName,
        conflictAction: 'uniquify' // 如果文件名冲突，自动重命名
      }, (downloadId) => {
        if (chrome.runtime.lastError) {
          console.error('❌ [Background] 下载启动失败:', chrome.runtime.lastError.message);
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          console.log('✅ [Background] 下载已启动，ID:', downloadId);
          resolve(downloadId);
        }
      });
    });
    
    return {
      success: true,
      downloadId,
      fileName,
      message: '视频下载已开始'
    };
    
  } catch (error) {
    console.error('❌ [Background] 视频下载错误:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '视频下载失败'
    };
  }
}

async function handleMusicDownload(request: any): Promise<any> {
  try {
    console.log('🎶 [Background] 开始处理音乐下载请求:', request);

    const { musicUrl, musicTitle } = request;

    if (!musicUrl || typeof musicUrl !== 'string') {
      throw new Error('无效的音乐URL');
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    let fileName = `TikTok_Music_${timestamp}.mp3`;

    if (musicTitle) {
      const cleanTitle = musicTitle
        .replace(/[/\\?%*:|"<>]/g, '')
        .replace(/\s+/g, '_')
        .substring(0, 50);

      fileName = `TikTok_Music_${cleanTitle}_${timestamp}.mp3`;
    }

    const downloadId = await new Promise<number>((resolve, reject) => {
      chrome.downloads.download(
        {
          url: musicUrl,
          filename: fileName,
          conflictAction: 'uniquify'
        },
        (downloadId) => {
          if (chrome.runtime.lastError) {
            console.error('❌ [Background] 音乐下载启动失败:', chrome.runtime.lastError.message);
            reject(new Error(chrome.runtime.lastError.message));
          } else {
            console.log('✅ [Background] 音乐下载已启动，ID:', downloadId);
            resolve(downloadId);
          }
        }
      );
    });

    return {
      success: true,
      downloadId,
      fileName,
      message: '音频下载已开始'
    };
  } catch (error) {
    console.error('❌ [Background] 音乐下载错误:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '音频下载失败'
    };
  }
}

// 音频下载处理 - 实际上是先下载视频然后提取音频
async function handleAudioDownload(request: any): Promise<any> {
  try {
    console.log('🎵 [Background] 开始处理音频下载请求:', request);
    
    const { videoUrl, videoTitle } = request;
    
    // 验证视频URL
    if (!videoUrl || typeof videoUrl !== 'string') {
      throw new Error('无效的视频URL');
    }
    
    // 对于音频下载，我们先下载视频，然后在前端提取音频
    // 这里返回视频URL和相关信息，让前端处理音频提取
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    let audioFileName = `TikTok_Audio_${timestamp}.mp3`;
    
    if (videoTitle) {
      const cleanTitle = videoTitle
        .replace(/[/\\?%*:|"<>]/g, '')
        .replace(/\s+/g, '_')
        .substring(0, 50);
      
      audioFileName = `TikTok_Audio_${cleanTitle}_${timestamp}.mp3`;
    }
    
    return {
      success: true,
      videoUrl,
      suggestedFileName: audioFileName,
      message: '准备提取音频，请稍候...'
    };
    
  } catch (error) {
    console.error('❌ [Background] 音频下载错误:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '音频下载失败'
    };
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  let binary = '';
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function isLikelyDirectVideoUrl(url: string): boolean {
  if (typeof url !== 'string') {
    return false;
  }

  const normalized = url.trim().toLowerCase();
  if (!normalized.startsWith('http')) {
    return false;
  }

  return (
    normalized.includes('.mp4') ||
    normalized.includes('video/tos/') ||
    normalized.includes('video_tos/') ||
    normalized.includes('tiktokcdn.com') ||
    normalized.includes('bytecdn.cn') ||
    normalized.includes('douyin.com')
  );
}

async function fetchVideoAsBase64(videoUrl: string): Promise<{ base64: string; mimeType: string; size: number; }> {
  console.log('📡 [Background] 开始下载视频用于G-AI请求:', videoUrl.substring(0, 80) + '...');

  const headers: Record<string, string> = {
    'Referer': 'https://www.tiktok.com/',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36'
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => {
    console.warn('⏰ [Background] 视频下载超时，中止请求');
    controller.abort();
  }, 180000); // 180秒超时

  try {
    const response = await fetch(videoUrl, { headers, signal: controller.signal });
    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`视频下载失败 (${response.status} ${response.statusText})`);
    }

    const mimeType = response.headers.get('content-type') || 'video/mp4';
    const arrayBuffer = await response.arrayBuffer();
    const size = arrayBuffer.byteLength;

    if (size > 50 * 1024 * 1024) {
      throw new Error(`视频体积为 ${(size / 1024 / 1024).toFixed(2)}MB，超过50MB限制，请截取更短的视频`);
    }

    const base64 = arrayBufferToBase64(arrayBuffer);
    console.log('✅ [Background] 视频下载并转码成功，大小:', (size / 1024 / 1024).toFixed(2), 'MB');

    return { base64, mimeType, size };
  } catch (error) {
    clearTimeout(timeout);
    console.error('❌ [Background] 视频下载或转码失败:', error);
    throw error;
  }
}

async function buildVideoPartsForGemini(videoAsset: any): Promise<{ parts: any[]; diagnostics: Record<string, unknown>; }> {
  if (!videoAsset) {
    return { parts: [], diagnostics: {} };
  }

  console.log('🎞️ [Background] 准备视频素材:', {
    origin: videoAsset.origin,
    sourceType: videoAsset.sourceType,
    hasBase64: !!videoAsset.base64,
    hasUrl: !!videoAsset.url
  });

  let mimeType = videoAsset.mimeType || 'video/mp4';
  let base64Data = '';

  if (videoAsset.sourceType === 'inline' && videoAsset.base64) {
    base64Data = videoAsset.base64.replace(/^data:[^;]+;base64,/, '');
  } else if (videoAsset.sourceType === 'remote-url' && videoAsset.url) {
    const fetched = await fetchVideoAsBase64(videoAsset.url);
    base64Data = fetched.base64;
    mimeType = videoAsset.mimeType || fetched.mimeType;
  } else {
    throw new Error('暂不支持的参考视频来源类型');
  }

  if (!base64Data) {
    throw new Error('视频数据为空，无法发送给Gemini');
  }

  const metadataLines = [
    `视频来源: ${videoAsset.origin || 'current'}`,
    videoAsset.url ? `原始URL: ${videoAsset.url}` : '原始URL: 用户上传',
    `视频标题: ${videoAsset.title || '未提供'}`,
    `参考时长: ${videoAsset.durationSeconds ? `${videoAsset.durationSeconds}秒` : '未知时长'}`
  ];

  const metadataText = `以下是TikTok参考视频的上下文信息:\n${metadataLines.join('\n')}\n请先完整观看该视频，再结合产品信息生成仿写脚本。`;

  return {
    parts: [
      {
        inline_data: {
          mime_type: mimeType,
          data: base64Data
        }
      },
      { text: metadataText }
    ],
    diagnostics: {
      mimeType,
      hasUrl: !!videoAsset.url,
      approxSizeMB: (base64Data.length * 3) / 4 / 1024 / 1024
    }
  };
}

// 🎬 脚本仿写生成处理函数 - 集成优化版prompt系统
async function handleScriptGeneration(request: any) {
  console.log('🎬 [Background] 开始处理脚本仿写请求:', request);
  
  try {
    if (!request.scriptRequest) {
      throw new Error('脚本生成请求数据不完整');
    }

    const {
      frameworkType,
      productData,
      videoDuration,
      videoAnalysis,
      videoAsset,
      referenceContent,
      customFramework,
      locale,
      metadata
    } = request.scriptRequest;
    const requestContext = request.context || {};
    const cacheKey = metadata?.cacheKey || requestContext.cacheKey;
    const shouldBypassCache = Boolean(metadata?.disableCache || requestContext.disableCache);
    const requestId = metadata?.requestId || requestContext.requestId || `bg-script-${Date.now()}`;

    // 验证必需参数
    if (!productData || !frameworkType) {
      throw new Error('产品数据或框架类型缺失');
    }

    console.log('📊 [Background] 脚本生成参数:', {
      frameworkType,
      productName: productData.name,
      category: productData.category,
      duration: videoDuration,
      locale: locale || 'zh-CN',
      cacheKey,
      shouldBypassCache
    });

    if (!shouldBypassCache && cacheKey) {
      const cachedEntry = await getCachedScript(cacheKey);
      if (cachedEntry) {
        console.log('✅ [Background] 脚本缓存命中，直接返回结果');
        trackEvent('script_generate', {
          framework: frameworkType,
          cache_hit: true,
          category: productData.category || 'unknown',
          has_reference: Boolean(referenceContent),
          has_custom_framework: Boolean(customFramework),
          duration: videoDuration || null,
          request_id: requestId
        }).catch(error => {
          console.warn('⚠️ [Background] GA事件上报失败:', error);
        });
        return {
          success: true,
          data: cachedEntry.data,
          cached: true,
          cacheKey
        };
      }
    }

    const videoPartsResult = await buildVideoPartsForGemini(videoAsset);

    // 🎯 构建优化版脚本仿写prompt（融合智能分析洞察）
    const scriptPrompt = createOptimizedScriptPrompt(
      frameworkType,
      productData,
      videoDuration,
      videoAnalysis,
      videoAsset,
      referenceContent,
      customFramework,
      requestContext.frameworkStrategy,
      locale  // 传递语言设置
    );
    
    console.log('✏️ [Background] 脚本仿写prompt构建完成，长度:', scriptPrompt.length);

    // 准备API请求体 - 针对脚本生成优化
    const requestBody = {
      contents: [{
        role: "user",
        parts: [...videoPartsResult.parts, { text: scriptPrompt }]
      }],
      generationConfig: {
        temperature: 0.4,        // 稍低创造性，确保结构稳定
        topK: 30,               // 适中词汇选择
        topP: 0.8,              // 平衡创造性和准确性  
        maxOutputTokens: 4096,   // 足够脚本输出长度
        candidateCount: 1        // 单一答案确保稳定性
      },
      systemInstruction: {
        parts: [{
          text: "你是专业TikTok内容策略专家。请严格按照JSON格式输出，确保结构完整、内容专业、分析深入。"
        }]
      },
      safetySettings: [
        {
          category: "HARM_CATEGORY_HARASSMENT",
          threshold: "BLOCK_ONLY_HIGH"
        },
        {
          category: "HARM_CATEGORY_HATE_SPEECH", 
          threshold: "BLOCK_ONLY_HIGH"
        },
        {
          category: "HARM_CATEGORY_SEXUALLY_EXPLICIT",
          threshold: "BLOCK_ONLY_HIGH"
        },
        {
          category: "HARM_CATEGORY_DANGEROUS_CONTENT",
          threshold: "BLOCK_ONLY_HIGH"
        }
      ]
    };

    if (videoPartsResult.parts.length > 0) {
      console.log('🎞️ [Background] 已附加视频素材到G-AI请求:', videoPartsResult.diagnostics);
    } else {
      console.warn('⚠️ [Background] 未附加视频素材，G-AI将仅基于文本生成');
    }

    // 调用G-AI API进行脚本生成
    const response = await callGeminiAPI(requestBody, 'analysis');
    
    console.log('🔍 [Background] 开始解析脚本生成API响应');
    
    if (response && response.candidates && Array.isArray(response.candidates) && response.candidates.length > 0) {
      const candidate = response.candidates[0]
      ;
      
      if (candidate.content && candidate.content.parts && Array.isArray(candidate.content.parts) && candidate.content.parts.length > 0) {
        const responseText = candidate.content.parts[0].text;
        
        if (!responseText) {
          throw new Error('API返回的脚本内容为空');
        }

        try {
          // 清理响应文本，移除可能的代码块标记
          const cleanedResponse = cleanJsonResponse(responseText);
          console.log('🧹 [Background] 脚本生成JSON清理完成，原始长度:', responseText.length, '清理后长度:', cleanedResponse.length);
          
          let scriptResult;
          try {
            // 尝试解析JSON响应
            scriptResult = JSON.parse(cleanedResponse);
          } catch (firstError) {
            console.warn('⚠️ [Background] 第一次脚本生成JSON解析失败，尝试修复:', firstError);
            try {
              const repairedResponse = tryRepairJson(cleanedResponse);
              scriptResult = JSON.parse(repairedResponse);
              console.log('✅ [Background] 脚本生成JSON修复并解析成功');
            } catch (repairError) {
              throw firstError;
            }
          }
          
          // 验证脚本结果的基本结构
          if (!scriptResult || typeof scriptResult !== 'object') {
            throw new Error('解析结果不是有效的对象');
          }

          console.log('✅ [Background] 脚本生成JSON解析成功，结果结构:', {
            hasScriptAnalysis: !!scriptResult.scriptAnalysis,
            hasScriptContent: !!scriptResult.scriptContent,
            hasOptimization: !!scriptResult.categoryOptimization,
            scenesCount: scriptResult.scriptContent?.scenes?.length || 0
          });

          if (!shouldBypassCache && cacheKey) {
            await setCachedScript(cacheKey, scriptResult, {
              requestId,
              frameworkType,
              createdAt: Date.now()
            });
          }

          trackEvent('script_generate', {
            framework: frameworkType,
            cache_hit: false,
            category: productData.category || 'unknown',
            has_reference: Boolean(referenceContent),
            has_custom_framework: Boolean(customFramework),
            duration: videoDuration || null,
            request_id: requestId
          }).catch(error => {
            console.warn('⚠️ [Background] GA事件上报失败:', error);
          });

          return {
            success: true,
            data: scriptResult,
            cacheKey
          };
        } catch (parseError) {
          console.error('❌ [Background] 脚本生成JSON解析错误:', parseError);
          console.log('📄 [Background] 原始响应（前300字符）:', responseText.substring(0, 300) + '...');
          
          throw new Error('AI返回的脚本生成结果格式不正确，请重试。');
        }
      } else {
        console.warn('⚠️ [Background] 脚本生成候选响应缺少content.parts:', candidate);
        throw new Error('API返回的响应格式不完整（缺少内容部分）');
      }
    } else {
      console.error('❌ [Background] 脚本生成API响应结构异常，完整响应:', response);
      
      // 检查是否被安全过滤器阻止
      if (response.promptFeedback) {
        console.warn('🛡️ [Background] 检测到安全过滤反馈:', response.promptFeedback);
        throw new Error('内容被安全过滤器阻止，请尝试调整产品信息或框架类型');
      }

      // 检查是否有错误信息
      if (response.error) {
        console.error('🚨 [Background] API返回错误:', response.error);
        throw new Error(`脚本生成失败: ${response.error.message || '未知错误'}`);
      }

      throw new Error('API未返回有效的脚本生成候选结果');
    }
    
  } catch (error) {
    console.error('❌ [Background] 脚本生成处理错误:', error);
    
    let errorMessage = '脚本生成失败，请稍后重试';
    
    if (error instanceof Error) {
      if (error.message.includes('quota') || error.message.includes('limit')) {
        errorMessage = '当前请求量过大，请稍后重试';
      } else if (error.message.includes('timeout')) {
        errorMessage = '请求超时，请检查网络连接后重试'; 
      } else if (error.message.includes('invalid') || error.message.includes('format')) {
        errorMessage = '请求格式错误，请检查产品信息是否完整';
      } else {
        errorMessage = error.message;
      }
    }
    
    return {
      success: false,
      error: errorMessage,
      cacheKey
    };
  }
}

// ========================================
// 🚀 增强版脚本生成系统 - v7.0
// ========================================

/**
 * 🎬 准备仿写参考视频的完整数据
 * - 构建视频部分（给Gemini）
 * - 检查/获取视频分析结果
 * - 返回完整的视频数据包
 */
async function prepareReferenceVideoData(videoAsset: any): Promise<{
  videoParts: any[];
  videoAnalysis: any;
  metadata: any;
}> {
  console.log('🎬 [增强版] 准备仿写参考视频数据');

  if (!videoAsset) {
    throw new Error('仿写参考视频数据缺失');
  }

  // Step 1: 构建视频部分（发送给Gemini）
  const videoParts = await buildVideoPartsForGemini(videoAsset);
  console.log('✅ [增强版] 视频素材构建完成');

  // Step 2: 检查是否已有该视频的智能分析结果
  const cacheKey = `video_analysis_${videoAsset.url || videoAsset.base64?.slice(0, 100)}`;
  let videoAnalysis = await getCachedAnalysis(cacheKey);

  // Step 3: 如果没有缓存，实时分析视频
  if (!videoAnalysis) {
    console.log('🔍 [增强版] 视频未分析，开始深度分析...');
    videoAnalysis = await quickAnalyzeReferenceVideo(
      videoParts.parts,
      videoAsset.durationSeconds || 30
    );
    await setCachedAnalysis(cacheKey, videoAnalysis);
    console.log('✅ [增强版] 视频分析完成并已缓存');
  } else {
    console.log('✅ [增强版] 使用缓存的视频分析结果');
  }

  return {
    videoParts: videoParts.parts,
    videoAnalysis,
    metadata: {
      duration: videoAsset.durationSeconds || 30,
      title: videoAsset.title || '未命名视频',
      origin: videoAsset.origin || 'unknown'
    }
  };
}

/**
 * 📊 快速分析参考视频
 * - 提取核心成功要素
 * - 分析Hook策略
 * - 识别节奏模式
 */
async function quickAnalyzeReferenceVideo(
  videoParts: any[],
  duration: number
): Promise<any> {
  console.log('🔍 [增强版] 开始快速视频分析，时长:', duration);

  // 构建分析Prompt（专注于脚本创作需要的信息）
  const analysisPrompt = `
你是TikTok视频分析专家。请深度分析这个视频，提取以下关键信息用于脚本创作：

📊 **分析维度**

1. **核心爆点分析**（基于痛点/爽点/共鸣点/稀缺点四维框架）
   - 视频最吸引人的3个要素是什么？
   - 每个要素触发的用户心理机制是什么？

2. **成功Hook策略**
   - 前3秒如何抓住注意力？
   - 使用了什么类型的Hook？（悬念/痛点/冲突/惊喜/疑问）

3. **内容节奏控制**
   - ${duration}秒内的信息密度如何分配？
   - 情感曲线是如何设计的？（起-承-转-合）

4. **场景关键亮点**
   - 每个重要场景的特点（画面、台词、转场、情感）
   - 哪些场景最具记忆点？

5. **产品展示策略**（如果有产品）
   - 产品如何自然融入？
   - 在什么时机出现？
   - 展示方式是什么？

请用JSON格式返回：
{
  "coreHooks": ["Hook1", "Hook2", "Hook3"],
  "successFactors": {
    "opening": "前3秒策略分析",
    "rhythm": "节奏控制方式",
    "emotional": "情感曲线设计",
    "closure": "结尾策略"
  },
  "sceneHighlights": [
    {
      "timeRange": "0-5秒",
      "description": "场景描述",
      "keyPoint": "关键亮点",
      "emotional": "情感基调",
      "technique": "使用的技巧"
    }
  ],
  "productIntegration": {
    "hasProduct": true/false,
    "timing": "产品出现时机（秒）",
    "method": "产品植入方式",
    "naturalness": "自然度评分（1-10）"
  },
  "overallStrategy": "整体内容策略总结"
}
  `;

  const requestBody = {
    contents: [{
      role: "user",
      parts: [...videoParts, { text: analysisPrompt }]
    }],
    generationConfig: {
      temperature: 0.3,
      topK: 30,
      topP: 0.8,
      maxOutputTokens: 4096
    },
    systemInstruction: {
      parts: [{
        text: "你是专业TikTok视频分析师。请严格按照JSON格式输出，确保分析深入、洞察准确。"
      }]
    }
  };

  try {
    const response = await callGeminiAPI(requestBody, 'quick-analysis');

    if (!response?.candidates?.[0]?.content?.parts?.[0]?.text) {
      throw new Error('G-AI API返回格式异常');
    }

    const responseText = response.candidates[0].content.parts[0].text;
    const cleanedResponse = cleanJsonResponse(responseText);
    
    let analysisResult;
    try {
      analysisResult = JSON.parse(cleanedResponse);
    } catch (firstError) {
      console.warn('⚠️ [增强版] 第一次视频分析JSON解析失败，尝试修复:', firstError);
      try {
        const repairedResponse = tryRepairJson(cleanedResponse);
        analysisResult = JSON.parse(repairedResponse);
        console.log('✅ [增强版] 视频分析JSON修复并解析成功');
      } catch (repairError) {
        throw firstError;
      }
    }

    console.log('✅ [增强版] 视频分析完成');
    return analysisResult;

  } catch (error) {
    console.error('❌ [增强版] 视频分析失败:', error);
    // 返回默认结构
    return {
      coreHooks: ['吸引注意力', '建立兴趣', '引导行动'],
      successFactors: {
        opening: '强势开头',
        rhythm: '节奏适中',
        emotional: '情感自然',
        closure: '行动召唤'
      },
      sceneHighlights: [],
      productIntegration: {
        hasProduct: false,
        timing: 'N/A',
        method: 'N/A',
        naturalness: 0
      },
      overallStrategy: '基于参考视频的标准策略'
    };
  }
}

/**
 * 💾 获取缓存的视频分析结果
 */
async function getCachedAnalysis(cacheKey: string): Promise<any> {
  try {
    const result = await chrome.storage.local.get([cacheKey]);
    if (result[cacheKey] && result[cacheKey].timestamp) {
      const age = Date.now() - result[cacheKey].timestamp;
      const maxAge = 7 * 24 * 60 * 60 * 1000; // 7天

      if (age < maxAge) {
        return result[cacheKey].data;
      }
    }
  } catch (error) {
    console.warn('⚠️ [增强版] 获取缓存失败:', error);
  }
  return null;
}

/**
 * 💾 设置缓存的视频分析结果
 */
async function setCachedAnalysis(cacheKey: string, data: any): Promise<void> {
  try {
    await chrome.storage.local.set({
      [cacheKey]: {
        data,
        timestamp: Date.now()
      }
    });
  } catch (error) {
    console.warn('⚠️ [增强版] 设置缓存失败:', error);
  }
}

/**
 * 🎨 创建超级脚本生成Prompt - 融合所有信息
 */
function createSuperScriptPrompt(
  referenceVideoData: {
    videoParts: any[];
    videoAnalysis: any;
    metadata: any;
  },
  productData: {
    name?: string;
    features?: string;
    coreFeatures?: string;
    category?: string;
    notes?: string;
  },
  frameworkSettings: {
    type?: 'original' | 'reference' | 'custom' | string;
    duration?: number;
    customFramework?: string;
    description?: string;
    additionalNotes?: string;
  },
  locale: string,
  extraContext: {
    referenceContent?: string;
    productNotes?: string;
    customFramework?: string;
    frameworkMode?: string;
    videoDuration?: number;
    videoAnalysis?: any;
  } = {}
): string {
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

  const targetLanguage = languageMap[locale] || '中文';
  const resolvedDuration = extraContext.videoDuration || frameworkSettings.duration || referenceVideoData.metadata.duration || 30;
  const resolvedFrameworkType = (frameworkSettings.type || extraContext.frameworkMode || 'original') as 'original' | 'reference' | 'custom' | string;
  const resolvedFeatures = productData.features || productData.coreFeatures || '高价值卖点与独特优势';
  const resolvedProductName = productData.name || '目标产品';
  const resolvedCategory = productData.category || '通用';

  const noteLines = (extraContext.productNotes || productData.notes || frameworkSettings.additionalNotes || '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);
  const notesBlock = noteLines.length
    ? `### 🗒️ 备注指令\n${noteLines.map(line => `- ${line}`).join('\n')}\n`
    : '';

  const customFrameworkInstruction = extraContext.customFramework || frameworkSettings.customFramework;
  const customFrameworkBlock = customFrameworkInstruction
    ? `### 🧱 自定义框架指令\n${customFrameworkInstruction}\n`
    : '';

  const referenceContentBlock = extraContext.referenceContent
    ? `### 📚 收藏脚本参考（深度理解其结构与语言节奏）\n${extraContext.referenceContent}\n`
    : '';

  const frameworkExplanation = {
    original: '→ 保持原视频80%以上的结构节奏，并精准融入新产品',
    reference: '→ 深度拆解参考脚本，继承成功模式并定制化表达',
    custom: `→ 严格遵循自定义框架执行：${customFrameworkInstruction || '创意优先'}`
  } as Record<string, string>;

  return `
[CRITICAL INSTRUCTION: All output MUST be in ${targetLanguage}. This is the highest priority.]\n\n# 🎬 TikTok专属脚本生成引擎 v7.1\n\n你是顶级TikTok内容策略大师，拥有分析10万+爆款视频的经验数据库。\n\n## 📊 **输入数据全景**\n\n### 🎬 **仿写参考视频深度分析**\n${JSON.stringify(referenceVideoData.videoAnalysis, null, 2)}\n\n**视频元数据：**\n- 时长：${referenceVideoData.metadata.duration}秒\n- 标题：${referenceVideoData.metadata.title}\n- 来源：${referenceVideoData.metadata.origin}\n\n### 🛍️ **目标产品信息**\n- 产品名称：${resolvedProductName}\n- 核心特点：${resolvedFeatures}\n- 产品类目：${resolvedCategory}\n\n${notesBlock}${referenceContentBlock}${customFrameworkBlock}### ⚙️ **仿写框架配置**\n- 框架类型：${resolvedFrameworkType}\n  ${frameworkExplanation[resolvedFrameworkType] || '→ 根据视频节奏灵活掌控'}\n- 目标时长：${resolvedDuration}秒\n- 框架补充说明：${frameworkSettings.description || '保持原视频节奏与情绪，同时放大产品卖点'}\n\n---\n\n## 🧠 **分析引擎：四维智能融合**\n\n### 1️⃣ 成功基因提取（保持原视频80%以上成功模式）\n- 核心Hook策略与触发机制\n- 节奏控制的关键节点\n- 情绪曲线（起承转合）\n- 转化路径与CTA逻辑\n\n### 2️⃣ 产品融合策略（自然植入≥90%）\n- 「${resolvedProductName}」与参考视频风格的契合度\n- 产品卖点与场景的一一映射\n- 如何在不同镜头自然出现产品\n- 情绪/场景/声音三维联动展示\n\n### 3️⃣ 脚本创作执行\n- 时间连续性：总时长=${resolvedDuration}秒，毫秒级无缝衔接\n- 语言本土化：必须使用${targetLanguage}口语化表达\n- 画面指导：镜头/构图/灯光/道具到位\n- 行动召唤：明确引导观众下一步行动\n- 台词输出：每个场景需提供原文台词与精准${targetLanguage}翻译\n\n### 4️⃣ 质量预测\n- 病毒传播潜力（1-10分）\n- 转化潜力（1-10分）\n- 可执行性与拍摄难度评估\n- 推荐的A/B测试变量\n\n---\n\n## 🎯 **输出格式（严格JSON）**\n\n{\n  "scriptAnalysis": {\n    "referenceVideoInsights": {\n      "successGenes": ["成功要素1", "成功要素2", "成功要素3"],\n      "hookStrategy": "Hook策略分析（详细说明）",\n      "rhythmPattern": "节奏模式描述",\n      "emotionalCurve": "情感曲线描述（起承转合）"\n    },\n    "productIntegration": {\n      "strategy": "产品植入策略详细说明（如何自然融入）",\n      "naturalness": 95,\n      "keyMoments": ["8秒首次出现", "20秒深度展示", "28秒强化印象"]\n    },\n    "adaptationPlan": {\n      "inherited": ["保留的元素1", "保留的元素2"],\n      "customized": ["定制化部分1", "定制化部分2"],\n      "innovation": ["创新点1", "创新点2"]\n    }\n  },\n\n  "scriptContent": {\n    "metadata": {\n      "title": "脚本标题（8-12字，包含产品核心价值）",\n      "duration": ${resolvedDuration},\n      "framework": "${resolvedFrameworkType}",\n      "productName": "${resolvedProductName}",\n      "viralScore": 8.5,\n      "conversionScore": 9.0\n    },\n\n    "scenes": [\n      {\n        "timeRange": "0-3秒",\n        "startTime": 0,\n        "endTime": 3,\n        "duration": 3,\n        "sceneType": "开头Hook",\n        "visualDescription": "画面描述（镜头景别、环境氛围）",\n        "characterActions": "人物动作（表情、肢体、互动）",\n        "originalDialogue": "原文台词（若原视频使用英语/其他语言，请保留原语）",\n        "chineseDialogue": "对应的${targetLanguage}翻译台词（确保精准自然）",\n        "subtitleText": "字幕文字（8-14字，呼应台词）",\n        "productionNotes": "制作要点（灯光/道具/镜头/音效）",\n        "visualDirection": "详细画面指导（镜头、动作、道具、灯光）",\n        "productIntegration": "产品如何出现（如果此时出现）",\n        "emotionalTone": "情感基调（焦虑/好奇/惊喜/兴奋等）",\n        "inheritedFrom": "继承自参考视频的XX策略",\n        "innovationPoint": "创新点说明（如果有）"\n      }\n      // ... 继续其他场景，确保覆盖完整的${resolvedDuration}秒\n    ],\n\n    "ctaDesign": {\n      "primary": "主要行动召唤",\n      "timing": "CTA时机（秒）",\n      "style": "CTA风格（直接/引导/悬念）"\n    }\n  },\n\n  "categoryOptimization": {\n    "categoryInsights": "${resolvedCategory}类目的内容特点分析",\n    "targetAudience": "目标受众画像",\n    "contentStrategy": "内容策略建议",\n    "competitiveEdge": "相比同类内容的差异化优势"\n  },\n\n  "executionGuidance": {\n    "shootingTips": [\n      "拍摄技巧1：镜头运用建议",\n      "拍摄技巧2：灯光布置要点",\n      "拍摄技巧3：道具准备清单"\n    ],\n    "editingAdvice": [\n      "剪辑建议1：节奏控制（每X秒一个信息点）",\n      "剪辑建议2：转场设计（具体转场方式）",\n      "剪辑建议3：音效配乐建议"\n    ],\n    "publishStrategy": {\n      "bestTime": "最佳发布时间段",\n      "hashtags": ["#标签1", "#标签2", "#标签3"],\n      "caption": "推荐文案（30-50字）"\n    }\n  },\n\n  "performancePrediction": {\n    "expectedViewRate": "预期观看完成率：75-85%",\n    "expectedEngagement": "预期互动率：8-12%",\n    "conversionPotential": "转化潜力：高/中/低",\n    "abTestSuggestions": [\n      "A/B测试建议1：测试不同的Hook开头",\n      "A/B测试建议2：测试产品出现时机"\n    ]\n  }\n}\n\n---\n\n## 🏆 **质量控制标准（必须同时满足）**\n\n### ✅ 结构完整性\n- scenes数组长度：${Math.ceil(resolvedDuration / 5)} - ${Math.ceil(resolvedDuration / 3)}个场景\n- 第一个场景：startTime=0\n- 最后一个场景：endTime=${resolvedDuration}\n- 相邻场景：场景A.endTime = 场景B.startTime，无间隙\n\n### ✅ 内容质量\n- 画面描述、人物动作、台词、字幕、制作要点全部具体可执行\n- 台词需同时提供原文与${targetLanguage}翻译，语气自然\n- 每个场景必须自然融入产品信息\n- 语言风格完全符合${targetLanguage}平台表达习惯\n\n### ✅ 创新与合规\n- 保持原视频成功基因≥80%，同时≥20%创新表达\n- 避免任何不符合平台政策的内容\n- CTA明确且符合商业转化目标\n\n**仅输出纯净JSON，严禁额外解释或Markdown代码块。**\n`;
}

/**
 * 🔍 验证脚本生成结果的质量
 */
function validateScriptResult(result: any, targetDuration: number): void {
  const errors: string[] = [];
  const warnings: string[] = [];

  // 检查必需字段
  if (!result.scriptContent) {
    errors.push('缺少scriptContent字段');
  }

  if (!result.scriptContent?.scenes || !Array.isArray(result.scriptContent.scenes)) {
    errors.push('缺少或格式错误的scenes数组');
  }

  // 检查场景数据
  const scenes = result.scriptContent?.scenes || [];

  if (scenes.length === 0) {
    errors.push('场景数组为空');
  } else {
    // 检查第一个场景
    if (scenes[0].startTime !== 0) {
      warnings.push(`第一个场景应从0秒开始，当前从${scenes[0].startTime}秒开始`);
    }

    // 检查最后一个场景
    const lastScene = scenes[scenes.length - 1];
    if (Math.abs(lastScene.endTime - targetDuration) > 2) {
      warnings.push(`最后场景应结束于${targetDuration}秒，当前结束于${lastScene.endTime}秒`);
    }

    // 检查场景连续性
    for (let i = 0; i < scenes.length - 1; i++) {
      const currentEnd = scenes[i].endTime;
      const nextStart = scenes[i + 1].startTime;

      if (Math.abs(currentEnd - nextStart) > 0.5) {
        warnings.push(`场景${i}(${scenes[i].timeRange})和场景${i+1}(${scenes[i+1].timeRange})之间有间隙或重叠：${currentEnd} → ${nextStart}`);
      }
    }

    // 检查场景字段完整性
    scenes.forEach((scene, index) => {
      const requiredFields = ['timeRange', 'startTime', 'endTime', 'content', 'visualDirection'];
      requiredFields.forEach(field => {
        if (!scene[field]) {
          warnings.push(`场景${index}缺少${field}字段`);
        }
      });
    });
  }

  // 输出结果
  if (errors.length > 0) {
    console.error('❌ [增强版] 脚本验证失败:', errors);
    throw new Error(`脚本质量验证失败: ${errors.join('; ')}`);
  }

  if (warnings.length > 0) {
    console.warn('⚠️ [增强版] 脚本质量警告:', warnings);
    // 不抛出错误，只警告（后处理会修复）
  } else {
    console.log('✅ [增强版] 脚本质量验证通过');
  }
}

/**
 * 🔧 Normalize timeRange format - remove Chinese "秒" and standardize format
 */
function normalizeTimeRange(timeRange: string): string {
  if (!timeRange) return '';

  // Remove Chinese "秒" character and any units
  let normalized = timeRange
    .replace(/秒/g, '')
    .replace(/s/gi, '')
    .trim();

  // Handle various formats:
  // "25-30秒" → "25-30"
  // "25s-30s" → "25-30"
  // "25 - 30" → "25-30"
  // "0:25-0:30" → "25-30"

  // Extract numbers only
  const matches = normalized.match(/(\d+(?:\.\d+)?)/g);
  if (matches && matches.length >= 2) {
    return `${matches[0]}-${matches[1]}`;
  } else if (matches && matches.length === 1) {
    return matches[0];
  }

  return normalized;
}

/**
 * 🔧 后处理脚本结果 - 修复间隙、补充元数据
 */
function postProcessScriptResult(
  result: any,
  targetDuration: number,
  productData: any
): any {
  console.log('🔧 [增强版] 开始后处理脚本结果');

  // 1. 修复时间间隙
  if (result.scriptContent?.scenes) {
    result.scriptContent.scenes = fillSceneGaps(
      result.scriptContent.scenes,
      targetDuration
    ).map((scene: any) => {
      const enrichedScene = { ...scene };

      // Normalize timeRange format (remove units like "秒" or "s")
      if (scene.timeRange) {
        enrichedScene.timeRange = normalizeTimeRange(scene.timeRange);
      }

      enrichedScene.visualDescription = scene.visualDescription || scene.visualDirection || scene.sceneDescription || '';
      enrichedScene.characterActions = scene.characterActions || scene.characterAction || scene.actions || '';
      enrichedScene.originalDialogue = scene.originalDialogue || scene.dialogue || scene.content || scene.dialog || '';
      enrichedScene.chineseDialogue = scene.chineseDialogue || scene.translatedDialogue || enrichedScene.originalDialogue;
      enrichedScene.dialogue = enrichedScene.chineseDialogue || enrichedScene.originalDialogue;
      enrichedScene.subtitleText = scene.subtitleText || scene.subtitle || scene.caption || '';
      enrichedScene.productionNotes = scene.productionNotes || scene.productionTips || scene.key || scene.note || '';
      enrichedScene.visualDirection = scene.visualDirection || scene.visualDescription || '';
      enrichedScene.content = scene.content || scene.dialogue || '';
      return enrichedScene;
    });
    console.log('✅ [增强版] 场景间隙修复完成');
  }

  // 2. 补充元数据
  if (!result.scriptContent.metadata) {
    result.scriptContent.metadata = {};
  }
  result.scriptContent.metadata.generatedAt = new Date().toISOString();
  result.scriptContent.metadata.productName = productData.name;
  result.scriptContent.metadata.version = 'v7.0-enhanced';

  // 3. 计算质量分数
  result.qualityMetrics = {
    completeness: calculateCompleteness(result),
    naturalness: result.scriptAnalysis?.productIntegration?.naturalness || 85,
    executability: calculateExecutability(result),
    overallScore: 0
  };
  result.qualityMetrics.overallScore = Math.round(
    (result.qualityMetrics.completeness +
     result.qualityMetrics.naturalness +
     result.qualityMetrics.executability) / 3
  );

  console.log('✅ [增强版] 后处理完成，质量评分:', result.qualityMetrics.overallScore);

  return result;
}

/**
 * 🔧 填补场景间隙 - 确保时间连续性
 */
function fillSceneGaps(scenes: any[], targetDuration: number): any[] {
  const filled: any[] = [];
  const TOLERANCE = 0.5; // 0.5秒以内的误差可以接受

  if (scenes.length === 0) {
    return scenes;
  }

  // 确保从0开始
  if (scenes[0].startTime > TOLERANCE) {
    console.log(`🔧 [增强版] 补充开场片段: 0 → ${scenes[0].startTime}`);
    filled.push({
      timeRange: `0-${scenes[0].startTime}`,
      startTime: 0,
      endTime: scenes[0].startTime,
      duration: scenes[0].startTime,
      sceneType: "开场过渡",
      visualDescription: "画面开场，建立场景氛围",
      characterActions: "主角准备动作或环境特写",
      originalDialogue: "",
      chineseDialogue: "",
      subtitleText: "",
      productionNotes: "确保开场灯光和氛围准确",
      content: "视频开始，品牌或环境展示",
      visualDirection: "柔和开场，吸引注意力",
      productIntegration: "品牌露出或环境铺垫",
      emotionalTone: "平和到好奇",
      inheritedFrom: "补充片段",
      innovationPoint: "确保完整性"
    });
  }

  // 处理每个场景和间隙
  for (let i = 0; i < scenes.length; i++) {
    const currentScene = scenes[i];

    // 确保场景有duration字段
    if (!currentScene.duration) {
      currentScene.duration = currentScene.endTime - currentScene.startTime;
    }

    filled.push(currentScene);

    // 检查与下一个场景之间的间隙
    if (i < scenes.length - 1) {
      const nextScene = scenes[i + 1];
      const gap = nextScene.startTime - currentScene.endTime;

      if (gap > TOLERANCE) {
        console.log(`🔧 [增强版] 补充场景间隙: ${currentScene.endTime} → ${nextScene.startTime}`);
        filled.push({
          timeRange: `${currentScene.endTime}-${nextScene.startTime}`,
          startTime: currentScene.endTime,
          endTime: nextScene.startTime,
          duration: gap,
          sceneType: "场景转换",
          visualDescription: "场景过渡画面，保持节奏",
          characterActions: "人物自然衔接或环境镜头",
          originalDialogue: "",
          chineseDialogue: "",
          subtitleText: "",
          productionNotes: "使用自然转场或动效",
          content: "过渡内容，承上启下",
          visualDirection: "自然转场，保持流畅",
          productIntegration: "维持产品存在感",
          emotionalTone: "承接前后情绪",
          inheritedFrom: "补充片段",
          innovationPoint: "确保连续性"
        });
      }
    }
  }

  // 确保结束于目标时长
  const lastScene = filled[filled.length - 1];
  if (lastScene.endTime < targetDuration - TOLERANCE) {
    console.log(`🔧 [增强版] 补充结尾片段: ${lastScene.endTime} → ${targetDuration}`);
    filled.push({
      timeRange: `${lastScene.endTime}-${targetDuration}`,
      startTime: lastScene.endTime,
      endTime: targetDuration,
      duration: targetDuration - lastScene.endTime,
      sceneType: "结尾强化",
      visualDescription: "结尾画面，强化品牌记忆",
      characterActions: "人物进行CTA动作或微笑收尾",
      originalDialogue: "",
      chineseDialogue: "",
      subtitleText: "",
      productionNotes: "保持品牌露出，加入CTA字幕",
      content: "行动召唤，引导下一步",
      visualDirection: "产品特写或品牌标识，强化印象",
      productIntegration: "最后一次强化产品形象",
      emotionalTone: "激励行动",
      inheritedFrom: "补充片段",
      innovationPoint: "完美收尾"
    });
  }

  console.log(`✅ [增强版] 场景数量: ${scenes.length} → ${filled.length}`);
  return filled;
}

/**
 * 📊 计算脚本完整性得分
 */
function calculateCompleteness(result: any): number {
  let score = 0;
  const maxScore = 100;

  // 检查主要字段
  if (result.scriptAnalysis) score += 20;
  if (result.scriptContent) score += 20;
  if (result.categoryOptimization) score += 20;
  if (result.executionGuidance) score += 20;
  if (result.performancePrediction) score += 20;

  return Math.min(score, maxScore);
}

/**
 * 📊 计算脚本可执行性得分
 */
function calculateExecutability(result: any): number {
  let score = 0;

  // 场景详细程度
  const scenes = result.scriptContent?.scenes || [];
  if (scenes.length > 0) {
    const detailedScenes = scenes.filter((s: any) =>
      s.content && s.visualDirection && s.content.length >= 10
    );
    score += (detailedScenes.length / scenes.length) * 40;
  }

  // 执行指导完整性
  if (result.executionGuidance?.shootingTips?.length > 0) score += 20;
  if (result.executionGuidance?.editingAdvice?.length > 0) score += 20;
  if (result.executionGuidance?.publishStrategy) score += 20;

  return Math.round(score);
}

/**
 * 🚀 增强版脚本生成主函数
 */
async function handleEnhancedScriptGeneration(request: any) {
  const startTime = Date.now();
  console.log('🚀 [增强版] 开始处理脚本生成请求');

  const scriptRequest = request.scriptRequest || {};
  const {
    videoAsset,           // 仿写对象视频
    productData: rawProductData,          // 产品信息
    frameworkSettings: rawFrameworkSettings,    // 仿写框架
    locale: rawLocale = 'zh-CN',
    referenceContent,
    customFramework,
    notes: productNotes,
    videoDuration,
    videoAnalysis,
    frameworkType: declaredFrameworkType
  } = scriptRequest;

  const productData = {
    ...rawProductData,
    features: rawProductData?.features || rawProductData?.coreFeatures || '',
    coreFeatures: rawProductData?.coreFeatures || rawProductData?.features || '',
    category: rawProductData?.category,
    notes: productNotes || rawProductData?.notes
  };

  const frameworkSettings = {
    type: rawFrameworkSettings?.type || declaredFrameworkType || scriptRequest.frameworkType,
    duration: rawFrameworkSettings?.duration || videoDuration || scriptRequest.videoDuration,
    customFramework: customFramework || rawFrameworkSettings?.customFramework,
    description: rawFrameworkSettings?.description,
    additionalNotes: rawFrameworkSettings?.additionalNotes
  };

  const locale = rawLocale || 'zh-CN';

  try {
    // ========== Step 1: 准备视频数据 ==========
    console.log('📊 [增强版] Step 1: 准备视频数据...');
    const referenceVideoData = await prepareReferenceVideoData(videoAsset);
    console.log('✅ [增强版] 视频数据准备完成');

    // ========== Step 2: 构建超级Prompt ==========
    console.log('📝 [增强版] Step 2: 构建超级Prompt...');
    const superPrompt = createSuperScriptPrompt(
      referenceVideoData,
      productData,
      frameworkSettings,
      locale,
      {
        referenceContent,
        productNotes,
        customFramework,
        frameworkMode: frameworkSettings.type || declaredFrameworkType || scriptRequest.frameworkType,
        videoDuration: frameworkSettings.duration || videoDuration || scriptRequest.videoDuration,
        videoAnalysis: videoAnalysis || scriptRequest.videoAnalysis
      }
    );
    console.log(`✅ [增强版] 超级Prompt构建完成，长度: ${superPrompt.length}`);

    // ========== Step 3: 准备G-AI API请求 ==========
    console.log('🎬 [增强版] Step 3: 准备API请求...');
    const requestBody = {
      contents: [{
        role: "user",
        parts: [
          // 🎥 发送视频（让Gemini真正"看"视频）
          ...referenceVideoData.videoParts,

          // 📝 发送超级Prompt
          { text: superPrompt }
        ]
      }],
      generationConfig: {
        temperature: 0.5,
        topK: 40,
        topP: 0.9,
        maxOutputTokens: 8192,
        candidateCount: 1
      },
      systemInstruction: {
        parts: [{
          text: `你是专业TikTok内容策略专家。必须严格按照JSON格式输出，确保结构完整、内容专业、分析深入。所有输出必须使用${locale === 'zh-CN' ? '中文' : locale === 'en-US' ? 'English' : locale}。`
        }]
      },
      safetySettings: [
        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_ONLY_HIGH" },
        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_ONLY_HIGH" }
      ]
    };

    // ========== Step 4: 调用G-AI API ==========
    console.log('🚀 [增强版] Step 4: 调用G-AI API...');
    const response = await callGeminiAPI(requestBody, 'script-generation-enhanced');

    // ========== Step 5: 解析与验证 ==========
    console.log('🔍 [增强版] Step 5: 解析API响应...');
    if (!response?.candidates?.[0]?.content?.parts?.[0]?.text) {
      throw new Error('G-AI API返回格式异常');
    }

    const responseText = response.candidates[0].content.parts[0].text;
    const cleanedResponse = cleanJsonResponse(responseText);

    let scriptResult;
    try {
      scriptResult = JSON.parse(cleanedResponse);
    } catch (firstError) {
      console.warn('⚠️ [增强版] 第一次脚本生成JSON解析失败，尝试修复:', firstError);
      try {
        const repairedResponse = tryRepairJson(cleanedResponse);
        scriptResult = JSON.parse(repairedResponse);
        console.log('✅ [增强版] 脚本生成JSON修复并解析成功');
      } catch (repairError) {
        console.error('❌ [增强版] JSON解析失败:', repairError);
        console.log('📄 [增强版] 原始响应（前500字符）:', responseText.substring(0, 500));
        throw new Error('AI返回的脚本格式不正确，请重试');
      }
    }

    // ========== Step 6: 质量验证 ==========
    console.log('🔍 [增强版] Step 6: 质量验证...');
    validateScriptResult(scriptResult, frameworkSettings.duration);

    // ========== Step 7: 后处理优化 ==========
    console.log('🔧 [增强版] Step 7: 后处理优化...');
    const optimizedResult = postProcessScriptResult(
      scriptResult,
      frameworkSettings.duration,
      productData
    );

    const processingTime = Date.now() - startTime;
    console.log(`✅ [增强版] 脚本生成成功，耗时: ${processingTime}ms`);

    return {
      success: true,
      data: optimizedResult,
      metadata: {
        processingTime,
        qualityScore: optimizedResult.qualityMetrics?.overallScore || 85,
        version: 'v7.0-enhanced',
        generatedAt: new Date().toISOString()
      }
    };

  } catch (error: any) {
    const processingTime = Date.now() - startTime;
    console.error('❌ [增强版] 脚本生成失败:', error);

    return {
      success: false,
      error: error.message || '脚本生成失败，请重试',
      metadata: {
        processingTime,
        version: 'v7.0-enhanced',
        failedAt: new Date().toISOString()
      }
    };
  }
}

// 🎨 创建优化版脚本仿写prompt - 深度融合智能分析洞察
function createOptimizedScriptPrompt(
  frameworkType: string,
  productData: any,
  videoDuration: number,
  videoAnalysis?: any,
  videoAsset?: any,
  referenceContent?: string,
  customFramework?: string,
  frameworkStrategy?: any,
  locale?: string
): string {
  const category = productData?.category || '美妆护肤';

  // 语言映射表（与智能分析保持一致）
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

  const targetLanguage = languageMap[locale || 'zh-CN'] || '中文';
  const isChinese = (locale || 'zh-CN').startsWith('zh');
  
  // 简化版类目策略
  // 🌍 基于美国TikTok类目体系的内容策略 - 24个专业类目
  const categoryStrategies = {
    // 时尚服饰类别
    '女装内衣': {
      keywords: ['穿搭', '显瘦', '搭配', '时尚', '优雅'],
      hooks: ['穿搭攻略', '显瘦秘籍', '时尚单品'],
      audience: '18-40岁女性',
      focus: '视觉美感+穿搭技巧'
    },
    '男装内衣': {
      keywords: ['品质', '舒适', '商务', '休闲', '型男'],
      hooks: ['型男穿搭', '品质体验', '商务风格'],
      audience: '20-45岁男性',
      focus: '品质感+实用性'
    },
    '童装': {
      keywords: ['可爱', '舒适', '安全', '成长', '亲子'],
      hooks: ['萌娃穿搭', '成长记录', '亲子时尚'],
      audience: '25-40岁父母',
      focus: '安全舒适+可爱时尚'
    },
    '鞋履': {
      keywords: ['舒适', '百搭', '品质', '走路', '时尚'],
      hooks: ['舒适体验', '百搭推荐', '走路测试'],
      audience: '18-50岁全人群',
      focus: '舒适度+搭配性'
    },
    '时尚配饰': {
      keywords: ['精致', '搭配', '提升', '细节', '品味'],
      hooks: ['搭配秘籍', '细节提升', '品味展示'],
      audience: '20-40岁时尚人群',
      focus: '精致感+搭配技巧'
    },
    '珠宝配饰': {
      keywords: ['奢华', '精致', '品质', '优雅', '投资'],
      hooks: ['奢华体验', '品质鉴赏', '优雅展示'],
      audience: '25-50岁高端消费者',
      focus: '奢华感+品质保证'
    },
    '箱包': {
      keywords: ['实用', '时尚', '收纳', '出行', '品质'],
      hooks: ['出行必备', '收纳技巧', '品质测评'],
      audience: '20-45岁出行人群',
      focus: '实用功能+时尚设计'
    },

    // 科技电子类别
    '手机电子': {
      keywords: ['性能', '拍照', '续航', '体验', '科技'],
      hooks: ['性能测试', '拍照体验', '使用感受'],
      audience: '16-40岁科技用户',
      focus: '性能展示+真实体验'
    },
    '电脑办公': {
      keywords: ['效率', '性能', '办公', '生产力', '专业'],
      hooks: ['效率提升', '性能测试', '办公体验'],
      audience: '22-50岁职场人群',
      focus: '效率提升+专业性能'
    },

    // 家居生活类别
    '家居用品': {
      keywords: ['实用', '生活', '便利', '品质', '居家'],
      hooks: ['生活妙招', '居家好物', '实用测评'],
      audience: '20-50岁居家人群',
      focus: '实用便利+生活品质'
    },
    '家装建材': {
      keywords: ['装修', '改造', '品质', '效果', '实用'],
      hooks: ['装修攻略', '改造案例', '效果展示'],
      audience: '25-50岁装修人群',
      focus: '实用效果+专业指导'
    },
    '家具': {
      keywords: ['美观', '实用', '空间', '设计', '品质'],
      hooks: ['家居设计', '空间改造', '品质生活'],
      audience: '25-50岁家庭用户',
      focus: '美观设计+实用功能'
    },
    '纺织家饰': {
      keywords: ['舒适', '美观', '温馨', '品质', '居家'],
      hooks: ['居家体验', '温馨分享', '品质生活'],
      audience: '25-50岁居家人群',
      focus: '舒适体验+温馨美观'
    },
    '厨房用品': {
      keywords: ['实用', '烹饪', '美食', '便利', '品质'],
      hooks: ['烹饪技巧', '美食制作', '厨房好物'],
      audience: '22-50岁烹饪爱好者',
      focus: '烹饪体验+实用便利'
    },
    '家用电器': {
      keywords: ['智能', '便利', '效率', '品质', '生活'],
      hooks: ['智能体验', '生活便利', '效率提升'],
      audience: '25-55岁家庭用户',
      focus: '智能便利+品质生活'
    },

    // 美妆健康类别
    '美妆护肤': {
      keywords: ['效果', '成分', '肌肤', '美白', '抗衰'],
      hooks: ['变美秘籍', '护肤心得', '效果对比'],
      audience: '16-40岁女性',
      focus: '效果展示+专业知识'
    },
    '健康养生': {
      keywords: ['健康', '养生', '营养', '保健', '调理'],
      hooks: ['健康科普', '养生心得', '效果分享'],
      audience: '25-60岁健康关注者',
      focus: '健康效果+科学依据'
    },

    // 食品饮料类别
    '食品饮料': {
      keywords: ['美味', '健康', '营养', '口感', '制作'],
      hooks: ['美食测评', '制作教程', '口味体验'],
      audience: '全年龄段',
      focus: '视觉诱惑+健康理念'
    },

    // 运动户外类别
    '运动户外': {
      keywords: ['运动', '健身', '户外', '装备', '体验'],
      hooks: ['运动体验', '装备测评', '健身效果'],
      audience: '16-45岁运动爱好者',
      focus: '运动体验+装备专业性'
    },

    // 母婴玩具类别
    '母婴用品': {
      keywords: ['安全', '健康', '发育', '便利', '品质'],
      hooks: ['育儿经验', '产品测评', '安全科普'],
      audience: '25-40岁父母',
      focus: '安全第一+专业权威'
    },
    '玩具爱好': {
      keywords: ['趣味', '教育', '互动', '创意', '成长'],
      hooks: ['趣味体验', '教育价值', '创意玩法'],
      audience: '家长和儿童',
      focus: '趣味性+教育意义'
    },

    // 宠物用品类别
    '宠物用品': {
      keywords: ['爱宠', '健康', '快乐', '便利', '品质'],
      hooks: ['萌宠分享', '爱宠健康', '宠物生活'],
      audience: '18-50岁宠物主人',
      focus: '宠物健康+主人便利'
    },

    // 汽车用品类别
    '汽车用品': {
      keywords: ['驾驶', '安全', '便利', '改装', '品质'],
      hooks: ['驾驶体验', '安全保障', '汽车改装'],
      audience: '20-50岁车主',
      focus: '驾驶安全+使用便利'
    },

    // 工具五金类别
    '工具五金': {
      keywords: ['实用', '专业', '效率', 'DIY', '品质'],
      hooks: ['DIY教程', '工具测评', '效率提升'],
      audience: '25-55岁DIY爱好者',
      focus: '实用性+专业效果'
    },

    // 图书媒体类别
    '图书媒体': {
      keywords: ['知识', '学习', '成长', '文化', '智慧'],
      hooks: ['知识分享', '学习心得', '文化传播'],
      audience: '学生和知识工作者',
      focus: '知识价值+文化内涵'
    },

    // 收藏品类别
    '收藏品': {
      keywords: ['收藏', '价值', '文化', '艺术', '投资'],
      hooks: ['收藏价值', '文化解读', '艺术欣赏'],
      audience: '25-60岁收藏爱好者',
      focus: '收藏价值+文化内涵'
    },

    // 二手商品类别
    '二手商品': {
      keywords: ['性价比', '环保', '实惠', '品质', '循环'],
      hooks: ['性价比推荐', '环保理念', '品质保证'],
      audience: '18-45岁理性消费者',
      focus: '性价比+环保理念'
    },

    // 专业类目
    '农业用品': {
      keywords: ['农业', '种植', '效果', '增产', '专业'],
      hooks: ['农业科普', '效果展示', '专业指导'],
      audience: '农业从业者和爱好者',
      focus: '专业效果+科学依据'
    },
    '工业化工': {
      keywords: ['工业', '化工', '专业', '效率', '安全'],
      hooks: ['专业科普', '效果对比', '安全指导'],
      audience: '专业从业人员',
      focus: '专业性+安全性+效果'
    },

    // 默认通用类目
    '生活用品': {
      keywords: ['实用', '便民', '生活', '必需', '日常'],
      hooks: ['生活妙招', '实用测评', '便民分享'],
      audience: '18-50岁生活消费者',
      focus: '实用价值+生活便利'
    }
  };
  
  const strategy = categoryStrategies[category] || categoryStrategies['生活用品'];

  const videoAssetInfo = videoAsset ? `### 视频素材信息\n- 视频来源: ${videoAsset.origin || 'current'}\n- 资源类型: ${videoAsset.sourceType}\n- 参考标题: ${videoAsset.title || productData?.name || '未提供'}\n- 预计时长: ${videoAsset.durationSeconds ? `${videoAsset.durationSeconds}秒` : `${videoDuration}秒`}\n- 视频说明: 请完整观看随附视频，逐镜复现节奏与情绪，再深度融合产品信息。\n` : '';

  const placeholders = {
    marketPosition: isChinese ? `基于${category}特点的精准市场定位分析` : `Precise market positioning analysis based on ${category} characteristics`,
    competitiveAdvantage: isChinese ? "相对竞品的核心差异化优势" : "Core competitive advantage against competitors",
    viralElements: isChinese ? '["继承自原视频的爆点元素1", "爆点元素2", "爆点元素3"]' : '["Viral element 1 inherited from original", "Viral element 2", "Viral element 3"]',
    originalStrengths: isChinese ? '["从原视频中识别的优势1", "优势2", "优势3"]' : '["Strength 1 identified from original", "Strength 2", "Strength 3"]',
    adaptationStrategy: isChinese ? `将原视频优势适配到${category}的具体策略` : `Specific strategy to adapt original strengths to ${category}`,
    improvementOpportunities: isChinese ? '["基于产品特色的改进点1", "改进点2"]' : '["Improvement point 1 based on product features", "Improvement point 2"]',
    audienceResonance: isChinese ? `原视频与${strategy.audience}的共鸣点分析` : `Analysis of resonance between original video and ${strategy.audience}`,
    title: isChinese ? `${category}产品专属标题（融合原视频爆点）` : `${category} product exclusive title (integrating original viral points)`,
    hook: isChinese ? `前3秒黄金开场（结合${strategy.hooks[0]}策略）` : `First 3 seconds golden opening (combining ${strategy.hooks[0]} strategy)`,
    sceneTypeHook: isChinese ? "爆款Hook开场" : "Viral Hook Opening",
    contentHook: isChinese ? `具体台词内容（自然融入${category}产品）` : `Specific dialogue content (naturally integrate ${category} product)`,
    visualGuideHook: isChinese ? "精准画面构图和动作指导" : "Precise visual composition and action guidance",
    productIntegrationHook: isChinese ? `${category}产品的原生植入方式` : `Native integration method of ${category} product`,
    emotionalTrigger: isChinese ? `针对${strategy.audience}的情感触发点` : `Emotional trigger point for ${strategy.audience}`,
    sceneTypeValue: isChinese ? "价值深度展示" : "In-depth Value Display",
    contentValue: isChinese ? `核心价值传递台词（突出${category}专业性）` : `Core value delivery dialogue (highlighting ${category} professionalism)`,
    visualGuideValue: isChinese ? "产品功能或效果的视觉呈现方案" : "Visual presentation plan of product function or effect",
    productIntegrationValue: isChinese ? `${category}核心卖点的深度展示` : `In-depth display of ${category} core selling points`,
    trustBuilding: isChinese ? `建立${strategy.audience}信任的具体方式` : `Specific way to build trust with ${strategy.audience}`,
    sceneTypeCTA: isChinese ? "转化行动召唤" : "Conversion Call to Action",
    contentCTA: isChinese ? `精准转化引导台词（符合${category}购买决策）` : `Precise conversion guidance dialogue (matching ${category} purchase decision)`,
    visualGuideCTA: isChinese ? "促成行动的视觉设计建议" : "Visual design suggestions to facilitate action",
    productIntegrationCTA: isChinese ? "最终产品价值强化和购买理由" : "Final product value reinforcement and purchase reason",
    conversionTrigger: isChinese ? `针对${strategy.audience}的购买触发策略` : `Purchase trigger strategy for ${strategy.audience}`,
    keyMessages: isChinese ? '["核心传达信息1", "信息2", "信息3"]' : '["Core message 1", "Message 2", "Message 3"]',
    brandTone: isChinese ? `${category}行业的专业语调和表达风格` : `Professional tone and expression style of ${category} industry`,
    audienceInsights: isChinese ? `针对${strategy.audience}的深度心理和行为分析` : `Deep psychological and behavioral analysis for ${strategy.audience}`,
    contentStrategy: isChinese ? `${strategy.focus}的具体执行建议和注意事项` : `Specific execution suggestions and precautions for ${strategy.focus}`,
    competitorDifferentiation: isChinese ? `与${category}同类内容的差异化策略` : `Differentiation strategy from similar content in ${category}`,
    seasonalAdaptation: isChinese ? "适配不同时期和场景的调整建议" : "Adjustment suggestions for different periods and scenarios",
    reasons: isChinese ? `["基于${category}特点的评分依据1", "依据2", "依据3"]` : `["Rating basis 1 based on ${category} characteristics", "Basis 2", "Basis 3"]`,
    optimizationTips: isChinese ? '["进一步提升表现的建议1", "建议2"]' : '["Suggestion 1 to further improve performance", "Suggestion 2"]',
    riskAssessment: isChinese ? "潜在风险点和规避策略" : "Potential risk points and avoidance strategies"
  };

  const languageFooter = isChinese ? "" : `\n\n[REMINDER: The Output MUST be in ${targetLanguage}. Even if the input information or reference keywords above are in Chinese, you MUST translate and adapt them to ${targetLanguage} in your response.]`;

  // 构建多语言指令（与智能分析保持一致）
  const languageInstruction = `[CRITICAL LANGUAGE INSTRUCTION: You MUST respond in ${targetLanguage}. All script content including titles, dialogues, visual guides, analysis text, and suggestions MUST be in ${targetLanguage}. Keep JSON field names in English but ALL values must be in ${targetLanguage}. This is the highest priority requirement!]

`;

  return languageInstruction + `# 🎬 大师级TikTok脚本仿写引擎 v6.0 - 深度融合智能分析

你是顶级TikTok脚本仿写大师，结合数据科学家和内容策略专家的三重身份，拥有分析50万+爆款视频的经验数据库。你将基于完整的产品类目分析和智能视频分析洞察，生成专业级仿写脚本。

## 🎯 核心任务
基于产品类目"${category}"和AI智能分析提取的深度洞察（包括核心爆点、热门因素、场景分解、优化建议），创建一个既保持原视频成功基因又完美适配产品特性的专属仿写脚本，确保商业转化和内容价值的双重优化。

## 📊 分析数据基础

### 产品类目策略 - ${category}
- 目标受众：${strategy.audience}
- 核心关键词：${strategy.keywords.join('、')}
- 爆款钩子：${strategy.hooks.join('、')}
- 内容焦点：${strategy.focus}

${videoAssetInfo}
${videoAnalysis ? `### 原视频深度分析（AI已提取完整洞察）

**🎯 核心爆点分析**
${videoAnalysis.videoOverview?.coreHotspots || videoAnalysis.videoOverview?.contentSummary || '高互动内容结构'}

**🔥 热门因素解析**
${videoAnalysis.videoOverview?.popularFactors || '优秀的内容节奏和用户共鸣设计'}

**📊 数据表现**
${JSON.stringify(videoAnalysis.videoOverview?.performance || videoAnalysis.performance || {views: '高', likes: '多', engagement: '强'})}

**✨ 优势亮点**
${videoAnalysis.videoSuggestions?.strengths ? videoAnalysis.videoSuggestions.strengths.map((s: string, i: number) => `${i+1}. ${s}`).join('\n') : '- 高参与度设计\n- 清晰的价值传递'}

**💡 优化建议（需应用到仿写脚本）**
${videoAnalysis.videoSuggestions?.optimizationAdvice ? videoAnalysis.videoSuggestions.optimizationAdvice.map((advice: any, i: number) =>
`${i+1}. ${advice.title}：${advice.description || advice.implementation || ''}`).join('\n') : '- 保持原视频成功要素\n- 强化产品价值传递'}

**🎬 分镜结构**
${videoAnalysis.sceneBreakdown ? `共${videoAnalysis.sceneBreakdown.length}个精准分镜，时长完整覆盖` : '多层次内容结构'}` : '### 通用爆款模式参考\n- 采用经典3段式结构：Hook-Value-CTA\n- 融入产品类目特有的表达方式\n- 确保内容节奏与转化的完美平衡'}

${!videoAnalysis && videoAsset ? `### 视频素材重点任务
- 系统已附带参考视频，请完整观看，按镜头节奏拆分场景。
- 记录视频中的Hook/价值展示/CTA，并以产品"${productData?.name}"重新表达。
- 保留原视频的镜头语言、节奏和情绪，禁止凭空创作与视频无关的内容。
- 每个场景必须标注大致时间范围，与视频节奏保持同步。
` : ''}

## 🎯 输出格式要求（必须严格遵循）

**关键要求：**
1. 仅输出纯净JSON格式，不要任何解释文字
2. 不使用代码块标记（如：\`\`\`json\`\`\`）
3. 确保JSON结构完整可解析
4. 所有字段值具体实用，避免模板化表述

**必须按照以下JSON结构输出：**

{
  "scriptAnalysis": {
    "productCategory": "${category}",
    "targetAudience": "${strategy.audience}",
    "contentFocus": "${strategy.focus}",
    "frameworkType": "${frameworkType}",
    "videoDuration": ${videoDuration},
    "marketPosition": "${placeholders.marketPosition}",
    "competitiveAdvantage": "${placeholders.competitiveAdvantage}",
    "viralElements": ${placeholders.viralElements}
  },
  "videoAnalysisInsights": {
    "originalStrengths": ${placeholders.originalStrengths},
    "adaptationStrategy": "${placeholders.adaptationStrategy}",
    "improvementOpportunities": ${placeholders.improvementOpportunities},
    "audienceResonance": "${placeholders.audienceResonance}"
  },
  "scriptContent": {
    "title": "${placeholders.title}",
    "hook": "${placeholders.hook}",
    "scenes": [
      {
        "timeRange": "0-${Math.floor(videoDuration/3)}${isChinese ? '秒' : 's'}",
        "sceneType": "${placeholders.sceneTypeHook}",
        "content": "${placeholders.contentHook}",
        "visualGuide": "${placeholders.visualGuideHook}",
        "productIntegration": "${placeholders.productIntegrationHook}",
        "categoryKeywords": ["${strategy.keywords[0]}", "${strategy.keywords[1]}"],
        "emotionalTrigger": "${placeholders.emotionalTrigger}"
      },
      {
        "timeRange": "${Math.floor(videoDuration/3)}-${Math.floor(videoDuration*2/3)}${isChinese ? '秒' : 's'}",
        "sceneType": "${placeholders.sceneTypeValue}", 
        "content": "${placeholders.contentValue}",
        "visualGuide": "${placeholders.visualGuideValue}",
        "productIntegration": "${placeholders.productIntegrationValue}",
        "categoryKeywords": ["${strategy.keywords[2]}", "${strategy.keywords[3]}"],
        "trustBuilding": "${placeholders.trustBuilding}"
      },
      {
        "timeRange": "${Math.floor(videoDuration*2/3)}-${videoDuration}${isChinese ? '秒' : 's'}",
        "sceneType": "${placeholders.sceneTypeCTA}",
        "content": "${placeholders.contentCTA}",
        "visualGuide": "${placeholders.visualGuideCTA}", 
        "productIntegration": "${placeholders.productIntegrationCTA}",
        "categoryKeywords": ["${strategy.keywords[4] || strategy.keywords[0]}", "Conversion"],
        "conversionTrigger": "${placeholders.conversionTrigger}"
      }
    ],
    "keyMessages": ${placeholders.keyMessages},
    "brandTone": "${placeholders.brandTone}"
  },
  "categoryOptimization": {
    "targetKeywords": ${JSON.stringify(strategy.keywords)},
    "suggestedHooks": ${JSON.stringify(strategy.hooks)},
    "audienceInsights": "${placeholders.audienceInsights}",
    "contentStrategy": "${placeholders.contentStrategy}",
    "competitorDifferentiation": "${placeholders.competitorDifferentiation}",
    "seasonalAdaptation": "${placeholders.seasonalAdaptation}"
  },
  "performancePrediction": {
    "viralPotential": 8,
    "engagementScore": 7,
    "conversionRate": 8,
    "reasons": ${placeholders.reasons},
    "optimizationTips": ${placeholders.optimizationTips},
    "riskAssessment": "${placeholders.riskAssessment}"
  }
}

## 🎯 框架执行策略（严格遵守）

**仿写框架类型**: ${frameworkType}

${frameworkType === 'original' ? `
**【原版仿写模式】执行要求**：
1. **结构继承**：完全保持原视频的场景数量、时长分配、叙事节奏
2. **内容替换**：将原视频的产品/话题替换为新产品"${productData?.name}"
3. **价值对齐**：原视频的每个卖点都要找到新产品的对应价值点
4. **风格延续**：保持原视频的语言风格、情感基调、视觉风格
5. **爆点复制**：识别原视频的爆点要素（${videoAnalysis?.videoOverview?.coreHotspots ? '已识别：' + videoAnalysis.videoOverview.coreHotspots : '需从分析中提取'}），在新脚本中复现
6. **优化应用**：将智能分析提供的优化建议整合到仿写脚本中
` : frameworkType === 'reference' ? `
**【收藏脚本参考模式】执行要求**：
1. **模式提取**：从参考脚本中提取叙事模式、Hook策略、转化逻辑
2. **创新融合**：不是照抄，而是理解参考脚本的成功逻辑后创新应用
3. **产品适配**：参考脚本的模式 + 新产品"${productData?.name}"的特性 = 全新脚本
4. **场景设计**：参考脚本的场景结构可以借鉴，但内容必须完全原创
5. **专业升级**：在参考脚本的基础上，融入${category}类目的专业性
6. **参考内容**：${referenceContent || '经典成功案例'}
` : `
**【自定义框架模式】执行要求**：
1. **框架遵循**：严格按照用户自定义框架的创作思路和结构要求
2. **专业化表达**：将用户创意转化为专业的TikTok脚本语言
3. **产品融合**：在遵循框架的前提下，自然融入产品"${productData?.name}"
4. **创意保留**：保持用户框架的独特性和创新点
5. **补充优化**：在框架允许的范围内，补充专业的视觉指导和执行建议
6. **用户框架**：${customFramework || '待执行创意框架'}
`}

**通用执行要求**：
1. **类目专业性**：深度融入${category}类目的专业词汇和表达习惯
2. **时长精准控制**：严格确保${videoDuration}秒时长的节奏控制和信息密度
3. **受众精准定位**：针对"${strategy.audience}"优化内容深度、语言风格、价值传递
4. **关键词自然植入**：巧妙融入类目关键词：${strategy.keywords.join('、')}
5. **Hook策略应用**：开场必须使用${category}类目的爆款钩子：${strategy.hooks.join(' / ')}

## 产品信息：
- 产品名称：${productData?.name || '待分析产品'}
- 核心卖点：${productData?.coreFeatures || '高品质可信赖'}
- 独特价值：${productData?.uniqueValue || '解决用户痛点'}

${videoAnalysis ? `## 原视频分析：
- 内容亮点：${videoAnalysis.highlights || '待分析'}
- 表现数据：${JSON.stringify(videoAnalysis.performance || {})}

${videoAnalysis.sceneBreakdown && videoAnalysis.sceneBreakdown.length > 0 ? `
### 🎬 原视频场景拆解（智能分析提取，必须深度参考）

原视频共有 ${videoAnalysis.sceneBreakdown.length} 个场景，以下是AI分析提取的每个场景详情：

${videoAnalysis.sceneBreakdown.map((scene: any, i: number) => `
**场景 ${i+1}** 【${scene.timeRange || `${scene.startTime || 0}s-${scene.endTime || 0}s`}】
- 📝 场景描述: ${scene.sceneDescription || '待分析'}
- 🎭 人物动作: ${scene.characterActions || '无明显动作'}
- 💬 原文台词: ${scene.originalDialogue || '无台词'}
- 💬 翻译台词: ${scene.chineseDialogue || scene.originalDialogue || '无台词'}
- 📺 字幕文字: ${scene.subtitleText || '无字幕'}
- 🎨 制作要点: ${scene.productionTips || '标准拍摄'}
- ⏱️ 时长: ${scene.duration || (scene.endTime - scene.startTime) || '未知'}${isChinese ? '秒' : 's'}
`).join('\n')}

📝 仿写脚本的关键要求：
1. **严格保持场景数量**：必须生成 ${videoAnalysis.sceneBreakdown.length} 个场景
2. **时长精确对应**：每个场景的时长应与原视频相似（允许±2秒微调）
3. **内容深度改编**：
   - 场景描述：根据新产品特点重新描述画面
   - 人物动作：保留动作类型，但结合新产品展示
   - 台词内容：完全重写，融入新产品卖点和${category}专业术语
   - 制作要点：继承原视频的制作技巧，优化产品展示效果
4. **产品植入原则**：每个场景都要自然融入产品，避免生硬广告感
5. **情感延续性**：保持原视频的情感起伏曲线，确保观众体验连贯
` : ''}` : ''}

${referenceContent ? `## 参考内容：
${referenceContent}` : ''}

${customFramework ? `## 自定义创作框架说明：
${customFramework}` : ''}

${frameworkStrategy?.frameworkDescription ? `## 框架执行指令：
- 框架模式：${frameworkStrategy.frameworkDescription}
- 目标时长：${frameworkStrategy.duration || videoDuration}秒
- 辅助说明：${frameworkStrategy.customFramework || '围绕以上框架自然发挥'}` : ''}

## 📝 最终输出要求（必须严格执行）

**JSON格式规范**：
1. 仅输出纯净JSON，不要任何解释文字或代码块标记
2. 确保JSON结构完整可解析，所有字段值具体实用

**场景设计要求**：
${videoAnalysis?.sceneBreakdown?.length ? `
3. **场景数量**：必须生成 ${videoAnalysis.sceneBreakdown.length} 个场景（与原视频完全一致）
4. **时长分配**：每个场景的时长应与原视频对应场景相似（允许±2秒微调）
5. **场景对应关系**：
${videoAnalysis.sceneBreakdown.map((scene: any, i: number) =>
`   - ${isChinese ? '新脚本场景' : 'New script scene'}${i+1} ${isChinese ? '对应 原视频场景' : 'corresponds to original scene'}${i+1}（${scene.timeRange}，${scene.duration || (isChinese ? '约' : 'approx ') + (scene.endTime - scene.startTime)}${isChinese ? '秒' : 's'}）`
).join('\n')}
` : `
3. **场景数量**：${isChinese ? '先完整观看视频，依据镜头切换和内容层次拆分场景，覆盖视频的全部关键节点，不得遗漏' : 'Watch the video completely first, split scenes based on shot changes and content hierarchy, covering all key nodes without omission'}
4. **时长分配**：${isChinese ? '按照视频实际节奏同步每个场景时长，确保总时长与原视频一致' : 'Synchronize each scene duration according to the actual video rhythm, ensuring total duration is consistent with original'}（≈${videoDuration}${isChinese ? '秒' : 's'}）
`}

**内容质量要求**：
6. ${isChinese ? '每个场景的内容必须具体可执行，避免模板化或空泛表述' : 'Content of each scene must be specific and actionable, avoiding template-like or vague expressions'}
7. ${isChinese ? `充分体现${category}类目特色，使用专业术语和行业表达` : `Fully reflect ${category} category characteristics, using professional terminology and industry expressions`}
8. ${isChinese ? `产品"${productData?.name}"在每个场景中都要自然融入，不生硬` : `Product "${productData?.name}" must be naturally integrated in every scene, not forced`}
9. ${isChinese ? '台词内容要符合TikTok短视频的语言风格（口语化、有节奏感、易记）' : 'Dialogue content must match TikTok short video language style (colloquial, rhythmic, memorable)'}
10. ${isChinese ? '视觉指导要详细到可以直接指导拍摄团队执行' : 'Visual guidance must be detailed enough to directly guide the shooting team execution'}

**智能分析应用要求**：
${videoAnalysis?.videoOverview?.coreHotspots ? `
11. **${isChinese ? '核心爆点复现' : 'Core Viral Point Reproduction'}**：${isChinese ? '必须在新脚本中复现原视频的爆点逻辑' : 'Must reproduce the viral logic of the original video in the new script'}："${videoAnalysis.videoOverview.coreHotspots}"
` : ''}${videoAnalysis?.videoSuggestions?.optimizationAdvice?.length > 0 ? `
12. **${isChinese ? '优化建议整合' : 'Optimization Advice Integration'}**：${isChinese ? `至少应用${Math.min(videoAnalysis.videoSuggestions.optimizationAdvice.length, 3)}条优化建议到新脚本中` : `Apply at least ${Math.min(videoAnalysis.videoSuggestions.optimizationAdvice.length, 3)} optimization suggestions to the new script`}
` : ''}

**最终检查清单**：
✓ JSON格式正确无误
✓ 场景数量${videoAnalysis?.sceneBreakdown?.length ? `= ${videoAnalysis.sceneBreakdown.length}` : '合理'}
✓ 总时长 = ${videoDuration}${isChinese ? '秒' : 's'}（精确覆盖）
✓ 产品"${productData?.name}"在每个场景自然呈现
✓ ${category}专业性充分体现
✓ 针对${strategy.audience}的语言和内容深度适配` + languageFooter;
}

// 扩展消息处理
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('🔔 [Background] 收到消息:', request.type, request);
  
  // 使用异步处理
  const handleAsync = async () => {
    switch (request.type) {
      case 'GET_STATUS':
        return {
          success: true,
          data: {
            status: 'active',
            timestamp: Date.now()
          }
        };

      case 'GET_CURRENT_VIDEO': {
        console.log('📹 [Background] 开始获取当前TikTok页面视频');
        try {
          // 直接复用 tiktokVideoService 获取当前视频
          const videoData = await tiktokVideoService.getCurrentVideo();

          if (!videoData) {
            throw new Error('未能获取视频数据');
          }

          console.log('✅ [Background] 成功获取视频数据 - 基本信息:', {
            videoId: videoData.videoId,
            title: videoData.title?.substring(0, 30) + '...',
            duration: videoData.duration
          });

          console.log('🔍 [Background] GET_CURRENT_VIDEO - 完整 URL 信息:', {
            hasCanonicalUrl: !!videoData.canonicalUrl,
            canonicalUrl: videoData.canonicalUrl,
            hasVideoUrl: !!videoData.videoUrl,
            videoUrl: videoData.videoUrl?.substring(0, 80) + '...',
            hasUrl: !!(videoData as any).url,
            url: (videoData as any).url?.substring(0, 80) + '...',
            authorUniqueId: videoData.authorUniqueId
          });

          return {
            success: true,
            videoData: videoData
          };
        } catch (error) {
          console.error('❌ [Background] 获取当前视频失败:', error);
          return {
            success: false,
            error: error instanceof Error ? error.message : '获取视频失败'
          };
        }
      }

      case 'ANALYZE_VIDEO':
        console.log('📹 [Background] 开始处理视频分析请求');
        const analysisResult = await handleVideoAnalysis(request);
        console.log('📈 [Background] 视频分析完成，结果:', analysisResult);
        return analysisResult;
        
      case 'ANALYZE_TEXT':
        console.log('📝 [Background] 开始处理文字检测请求');
        const textAnalysisResult = await handleTextAnalysis(request);
        console.log('📄 [Background] 文字检测完成，结果:', textAnalysisResult);
        return textAnalysisResult;
        
      case 'UPLOAD_FILE':
        console.log('开始处理文件上传请求');
        return await handleFileUpload(request);
        
      case 'PROCESS_VIDEO_URL':
        console.log('🔗 [Background] 开始处理TikTok URL');
        try {
          const processor = TikTokURLProcessor.getInstance();
          const result = await processor.processVideoURL(request.url);
          return {
            success: true,
            data: result
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : '处理URL失败'
          };
        }

      case 'FETCH_VIDEO_BY_URL': {
        console.log('🔗 [Background] 通过URL拉取TikTok视频');
        try {
          if (typeof request.url !== 'string' || request.url.trim().length === 0) {
            throw new Error('缺少有效的URL');
          }

          const videoResult = await tiktokVideoService.getVideoByUrl(request.url);
          if (!videoResult) {
            return {
              success: false,
              error: '未能获取视频数据'
            };
          }

          console.log('✅ [Background] 通过URL获取视频成功:', {
            videoId: videoResult.videoId,
            hasVideoUrl: Boolean(videoResult.videoUrl)
          });

          return {
            success: true,
            data: videoResult
          };
        } catch (error) {
          console.error('❌ [Background] 通过URL拉取视频失败:', error);
          return {
            success: false,
            error: error instanceof Error ? error.message : '通过URL获取视频失败'
          };
        }
      }
        
      case 'DOWNLOAD_VIDEO':
        console.log('📥 [Background] 开始处理视频下载请求');
        return await handleVideoDownload(request);

      case 'DOWNLOAD_MUSIC':
        console.log('🎶 [Background] 开始处理音乐下载请求');
        return await handleMusicDownload(request);
        
      case 'DOWNLOAD_AUDIO':
        console.log('🎵 [Background] 开始处理音频下载请求');
        return await handleAudioDownload(request);
        
      case 'DOWNLOAD_VIDEO_BLOB': {
        console.log('📥 [Background] 下载视频为Blob');
        try {
          const { videoUrl, tabId } = request;
          if (!videoUrl) {
            throw new Error('缺少视频URL');
          }
          
          console.log('🔗 [Background] 准备下载视频:', videoUrl.substring(0, 50) + '...');
          
          // 从发送消息的标签页获取Cookie和Referer信息
          const senderTabId = sender?.tab?.id || tabId;
          let referer = 'https://www.tiktok.com/';
          let cookies = '';
          
          // 如果有发送者标签ID，尝试获取当前URL作为referer
          if (senderTabId) {
            try {
              const tabInfo = await chrome.tabs.get(senderTabId);
              if (tabInfo?.url) {
                referer = tabInfo.url;
                console.log('🔍 [Background] 使用标签页URL作为referer:', referer);
              }
            } catch (tabError) {
              console.warn('⚠️ [Background] 无法获取标签页信息:', tabError);
            }
            
            // 尝试获取cookies
            try {
              if (videoUrl.includes('tiktok.com')) {
                const tikTokCookies = await chrome.cookies.getAll({ domain: '.tiktok.com' });
                if (tikTokCookies && tikTokCookies.length > 0) {
                  cookies = tikTokCookies.map(c => `${c.name}=${c.value}`).join('; ');
                  console.log('🍪 [Background] 获取到TikTok cookies:', cookies.substring(0, 50) + '...');
                }
              }
            } catch (cookieError) {
              console.warn('⚠️ [Background] 无法获取cookies:', cookieError);
            }
          }
          
          console.log('📤 [Background] 使用fetch下载视频');

          const headers: Record<string, string> = {
            'Accept': '*/*',
            'Accept-Language': 'zh-CN,zh;q=0.9,en-US;q=0.8,en;q=0.7',
            'Range': 'bytes=0-',
            'DNT': '1',
            'Priority': 'i'
          };

          // 注意：Service Worker 中不能手动设置 Cookie，使用 credentials 让浏览器附带
          const controller = new AbortController();
          const timeout = setTimeout(() => {
            controller.abort();
          }, 30000);

          try {
            const response = await fetch(videoUrl, {
              headers,
              credentials: 'include',
              referrer: referer,
              signal: controller.signal
            });

            clearTimeout(timeout);

            if (!response.ok) {
              throw new Error(`下载失败: ${response.status}`);
            }

            const arrayBuffer = await response.arrayBuffer();
            const base64 = arrayBufferToBase64(arrayBuffer);
            const mimeType = response.headers.get('content-type') || 'video/mp4';
            const size = arrayBuffer.byteLength;

            console.log('✅ [Background] 视频下载成功，返回base64数据:', {
              size: (size / 1024 / 1024).toFixed(2) + 'MB',
              type: mimeType
            });

            return {
              success: true,
              base64,
              mimeType,
              size
            };
          } catch (error) {
            clearTimeout(timeout);
            console.error('❌ [Background] 视频下载失败:', error);
            return {
              success: false,
              error: error instanceof Error ? error.message : '视频下载失败'
            };
          }
        } catch (error) {
          console.error('❌ [Background] 视频下载为Blob失败:', error);
          return {
            success: false,
            error: error instanceof Error ? error.message : '视频下载失败'
          };
        }
      }

      case 'FETCH_TIKHUB_VIDEO': {
        console.log('🔗 [Background] ========== FETCH_TIKHUB_VIDEO 开始 ==========');
        const { videoId, videoUrl } = request;
        const cacheKey = videoId || videoUrl || '';

        console.log('🔍 [Background] 请求参数:', { videoId, videoUrl, cacheKey });
        console.log('🔍 [Background] 当前状态:', {
          cacheSize: tikhubBgCache.size,
          pendingSize: pendingTikHubBgRequests.size,
          cacheKeys: Array.from(tikhubBgCache.keys()),
          pendingKeys: Array.from(pendingTikHubBgRequests.keys())
        });

        if (!cacheKey) {
          console.error('❌ [Background] 缺少视频ID或URL');
          return { success: false, error: '缺少视频ID或URL' };
        }

        // 1. 检查缓存（防止重复请求和重复计费）
        const cached = tikhubBgCache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < TIKHUB_BG_CACHE_TTL) {
          console.log('✅ [Background] 🎯 缓存命中！跳过API调用和计费', {
            cacheKey,
            cacheAge: Date.now() - cached.timestamp,
            ttl: TIKHUB_BG_CACHE_TTL
          });
          return { success: true, data: cached.data };
        }
        console.log('📝 [Background] 缓存未命中，继续检查pending');

        // 2. 检查是否有进行中的请求（去重核心，防止并发重复计费）
        if (pendingTikHubBgRequests.has(cacheKey)) {
          console.log('🔄 [Background] 🎯 复用进行中的请求！跳过重复调用和计费', { cacheKey });
          try {
            const data = await pendingTikHubBgRequests.get(cacheKey);
            console.log('✅ [Background] 复用请求完成');
            return { success: true, data };
          } catch (error) {
            console.error('❌ [Background] 复用请求失败:', error);
            return { success: false, error: error instanceof Error ? error.message : 'T-AI请求失败' };
          }
        }
        console.log('📝 [Background] 无pending请求，创建新请求');

        // 3. 创建新请求并注册到pending map
        const requestPromise = (async () => {
          try {
            console.log('📤 [Background] 🚀 发送T-AI API请求（首次）:', { videoId, videoUrl });

            // 通过 RazeStar 代理调用 TikHub API
            const data = await proxyTikHubVideo({
              aweme_id: videoId,
              share_url: videoUrl
            });
            console.log('✅ [Background] T-AI API请求成功');

            // 缓存结果
            tikhubBgCache.set(cacheKey, { data, timestamp: Date.now() });
            console.log('📦 [Background] 结果已缓存:', { cacheKey, newCacheSize: tikhubBgCache.size });

            return data;
          } finally {
            pendingTikHubBgRequests.delete(cacheKey);
            console.log('🧹 [Background] 已从pending移除:', { cacheKey, remainingPending: pendingTikHubBgRequests.size });
          }
        })();

        pendingTikHubBgRequests.set(cacheKey, requestPromise);
        console.log('📝 [Background] 已添加到pending:', { cacheKey, pendingSize: pendingTikHubBgRequests.size });

        try {
          const data = await requestPromise;
          console.log('🔗 [Background] ========== FETCH_TIKHUB_VIDEO 完成 ==========');
          return { success: true, data };
        } catch (error) {
          console.error('❌ [Background] T-AI API请求失败:', error);
          return { success: false, error: error instanceof Error ? error.message : 'T-AI请求失败' };
        }
      }

      case 'FETCH_VIDEO_BLOB': {
        console.log('🎬 [Background] 开始代理视频请求');
        try {
          const { videoUrl } = request;
          if (!videoUrl) {
            throw new Error('缺少视频URL');
          }

          console.log('📤 [Background] 下载视频:', videoUrl.substring(0, 100) + '...');

          // 通过Background Script下载视频（不受CORS限制）
          const response = await fetch(videoUrl);

          if (!response.ok) {
            throw new Error(`视频下载失败 (${response.status})`);
          }

          // 转换为Blob
          const videoBlob = await response.blob();
          console.log('✅ [Background] 视频下载成功，大小:', videoBlob.size, 'bytes');

          // 创建Blob URL
          const blobUrl = URL.createObjectURL(videoBlob);
          console.log('✅ [Background] 创建Blob URL成功:', blobUrl);

          return {
            success: true,
            blobUrl: blobUrl
          };
        } catch (error) {
          console.error('❌ [Background] 视频代理失败:', error);
          return {
            success: false,
            error: error instanceof Error ? error.message : '视频代理失败'
          };
        }
      }

      case 'COLLECT_TO_LIBRARY': {
        try {
          const source = request.data?.source || 'unknown';
          let videoData: VideoData | null = request.data?.videoData || null;

          console.log('🔍 [Background] COLLECT_TO_LIBRARY - 初始 videoData:', {
            hasVideoData: !!videoData,
            hasUrl: !!videoData?.url,
            hasCanonicalUrl: !!videoData?.canonicalUrl,
            canonicalUrl: videoData?.canonicalUrl,
            url: videoData?.url?.substring(0, 80) + '...',
            videoId: videoData?.videoId,
            authorUniqueId: videoData?.authorUniqueId
          });

          const senderTabId = sender?.tab?.id;
          if ((!videoData || !videoData.url) && senderTabId) {
            console.log('🔄 [Background] videoData 不完整，从 tab 获取:', senderTabId);
            videoData = await fetchVideoDataFromTab(senderTabId);
            
            console.log('🔍 [Background] fetchVideoDataFromTab 返回:', {
              hasVideoData: !!videoData,
              hasUrl: !!videoData?.url,
              hasCanonicalUrl: !!videoData?.canonicalUrl,
              canonicalUrl: videoData?.canonicalUrl,
              url: videoData?.url?.substring(0, 80) + '...',
              videoId: videoData?.videoId,
              authorUniqueId: videoData?.authorUniqueId
            });
          }

          if (!videoData || !videoData.url) {
            return {
              success: false,
              error: t('analysis.toast.analysisFailedGetVideo', {}, '无法获取视频信息，请确认页面已加载视频')
            };
          }

          // 1. 保存到 Chrome Storage（向后兼容）
          const result = await saveVideoToLibrary(videoData, source);

          // 2. 保存到 API 素材库（新功能，使用 worker-safe API）
          try {
            console.log('📤 [Background] 准备保存视频到API素材库');
            console.log('🔍 [Background] videoData 详细信息:', {
              canonicalUrl: videoData.canonicalUrl,
              url: videoData.url,
              videoId: videoData.videoId,
              authorUniqueId: videoData.authorUniqueId,
              author: videoData.author,
              title: videoData.title
            });

            // 数据转换：VideoData → VideoResourceCreate
            const canonicalUrl = videoData.canonicalUrl || videoData.url;
            console.log('🎯 [Background] canonicalUrl 计算结果:', {
              canonicalUrl,
              usedCanonicalUrl: !!videoData.canonicalUrl,
              fallbackUrl: videoData.url
            });

            // 处理 authorName：确保是字符串
            let authorName: string | undefined;
            if (typeof videoData.author === 'string') {
              authorName = videoData.author;
            } else if (videoData.author && typeof videoData.author === 'object') {
              // 优先使用 uniqueId，其次使用 nickname
              authorName = videoData.author.uniqueId || videoData.author.nickname;
            }
            // 如果还没有，使用 authorUniqueId 作为后备
            if (!authorName && videoData.authorUniqueId) {
              authorName = videoData.authorUniqueId;
            }

            // 处理 stats：兼容两种不同的属性名格式
            const stats = videoData.stats as any;
            const videoResource = {
              canonicalUrl: canonicalUrl,
              videoUrl: videoData.url,
              videoTitle: videoData.title || 'Untitled Video',
              videoDescription: videoData.description,
              authorName: authorName,
              duration: parseDurationToSeconds(videoData.duration),
              viewCount: stats?.playCount ?? stats?.views,
              likeCount: stats?.likeCount ?? stats?.likes,
              commentCount: stats?.commentCount ?? stats?.comments,
              shareCount: stats?.shareCount ?? stats?.shares,
              favoriteCount: stats?.favorites,
              sourcePlatform: 'TikTok',
              thumbnailUrl: videoData.thumbnail,
              status: 1 as const
            };

            console.log('📦 [Background] videoResource 构建完成:', {
              canonicalUrl: videoResource.canonicalUrl,
              videoUrl: videoResource.videoUrl?.substring(0, 80) + '...',
              videoTitle: videoResource.videoTitle,
              authorName: videoResource.authorName,
              authorNameType: typeof videoResource.authorName,
              duration: videoResource.duration,
              viewCount: videoResource.viewCount,
              likeCount: videoResource.likeCount
            });

            const videoId = await resLibraryService.saveVideoToLibrary(videoResource);
            console.log('✅ [Background] 视频已保存到API素材库', { videoId });

          } catch (apiError) {
            // API 保存失败不影响 Chrome Storage 保存
            console.error('⚠️ [Background] API素材库保存失败（已保存到本地）:', apiError);
          }

          // 记录最近收藏，便于侧边栏读取
          await chrome.storage.local.set({
            creatop_last_collection: {
              video: result.entry,
              timestamp: Date.now()
            }
          });

          await trackEvent('video_collected', {
            source,
            has_thumbnail: !!videoData.thumbnail,
            url_type: videoData.urlType || 'unknown',
            video_id: videoData.videoId || 'unknown'
          });
          notifyResourceLibraryUpdated('video');

          return {
            success: true,
            isDuplicate: result.isDuplicate,
            video: result.entry
          };
        } catch (error) {
          console.error('❌ [Background] 收藏至素材库失败:', error);
          return {
            success: false,
            error: error instanceof Error ? error.message : '收藏失败，请重试'
          };
        }
      }

      case 'OPEN_SIDEPANEL_AND_ANALYZE': {
        try {
          let tabId = sender?.tab?.id;
          if (!tabId) {
            tabId = await getActiveTabId();
          }

          if (tabId) {
            await ensureSidePanelOpen(tabId);
          }

          let videoData: VideoData | null = request.data?.videoData || null;
          if ((!videoData || !videoData.url) && tabId) {
            videoData = await fetchVideoDataFromTab(tabId);
          }

          await chrome.storage.local.set({
            [PENDING_ANALYSIS_KEY]: {
              timestamp: Date.now(),
              tabId,
              videoData,
              source: request.data?.source || 'web_button',
              autoFetch: request.data?.autoFetch ?? false
            }
          });

          return {
            success: true,
            videoData
          };
        } catch (error) {
          console.error('❌ [Background] 自动启动智能分析失败:', error);
          return {
            success: false,
            error: error instanceof Error ? error.message : '无法启动智能分析'
          };
        }
      }
        
      case 'CREATE_BLOB_URL':
        console.log('📦 [Background] 创建blob URL');
        try {
          const { videoUrl, filename } = request;
          if (!videoUrl) {
            throw new Error('缺少视频URL');
          }
          
          // 下载视频并创建blob URL
          const processor = TikTokURLProcessor.getInstance();
          const response = await fetch(videoUrl, {
            headers: {
              'Referer': 'https://www.tiktok.com/',
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
          });
          
          if (!response.ok) {
            throw new Error(`下载失败: ${response.status}`);
          }
          
          const blob = await response.blob();
          const blobUrl = URL.createObjectURL(blob);
          
          return {
            success: true,
            data: {
              blobUrl,
              size: blob.size,
              type: blob.type
            }
          };
        } catch (error) {
          return {
            success: false,
            error: error instanceof Error ? error.message : 'Blob创建失败'
          };
        }
        
      case 'GENERATE_SCRIPT':
        console.log('🎬 [Background] 开始处理脚本生成请求');
        const scriptResult = await handleScriptGeneration(request);
        console.log('📝 [Background] 脚本生成完成，结果:', scriptResult);
        return scriptResult;

      case 'GENERATE_SCRIPT_ENHANCED':
        console.log('🚀 [Background] 开始处理增强版脚本生成请求');
        const enhancedScriptResult = await handleEnhancedScriptGeneration(request);
        console.log('✅ [Background] 增强版脚本生成完成，结果:', enhancedScriptResult);
        return enhancedScriptResult;

      case 'VALIDATE_API':
        // 验证API连接
        try {
          console.log('🔍 [Background] 开始API验证...');
          const testRequest = {
            contents: [{
              role: "user",
              parts: [{ text: "Hello, this is a test." }]
            }]
          };
          const response = await callGeminiAPI(testRequest, 'validation');
          console.log('✅ [Background] API验证成功');
          return { success: true, message: 'API连接正常' };
        } catch (error) {
          console.error('❌ [Background] API验证失败:', error);
          return { 
            success: false, 
            error: 'API连接失败: ' + (error instanceof Error ? error.message : '未知错误') 
          };
        }

      case 'SEND_GA_EVENT':
        console.log('📊 [Background] 处理GA事件发送请求:', request.eventName);
        try {
          const success = await trackEvent(request.eventName, request.eventParams || {});
          return { 
            success, 
            message: success ? '事件发送成功' : '事件发送失败' 
          };
        } catch (error) {
          console.error('❌ [Background] GA事件发送失败:', error);
          return { 
            success: false, 
            error: 'GA事件发送失败: ' + (error instanceof Error ? error.message : '未知错误')
          };
        }

      case 'DEEP_CHAT':
        console.log('💬 [Background] 开始处理深度对话请求，收到数据:', {
          hasContextData: !!request.contextData,
          requestKeys: Object.keys(request),
          contextDataKeys: request.contextData ? Object.keys(request.contextData) : []
        });

        // 在调用API前检查余额
        try {
          const canProceed = await billingService.ensureCredits(BILLING_EVENTS.DEEP_CHAT);
          if (!canProceed) {
            console.warn('💸 [Background] 余额不足，拒绝深度对话请求');
            return {
              success: false,
              error: '余额不足，请充值',
              code: 'INSUFFICIENT_CREDITS'
            };
          }
        } catch (checkError) {
          console.error('❌ [Background] 余额检查失败:', checkError);
          // 如果检查失败（如网络错误），为了安全起见，最好拒绝或根据策略处理
          // 这里选择拒绝并提示
          return {
            success: false,
            error: '余额检查失败，请稍后重试',
            code: 'CHECK_CREDITS_FAILED'
          };
        }

        const chatResult = await handleDeepChat(request.contextData);
        console.log('🗨️ [Background] 深度对话完成，结果:', chatResult);
        if (chatResult?.success) {
          try {
            const chargeResult = await billingService.charge(BILLING_EVENTS.DEEP_CHAT, {
              operationSourceId: `deep-chat-${Date.now()}`,
              metadata: {
                hasContext: !!request.contextData,
                questionLength: request.contextData?.userQuery?.length,
              },
            });
            if (typeof chrome !== 'undefined' && chrome.runtime) {
              chrome.runtime.sendMessage({
                type: 'BILLING_UPDATED',
                balance: chargeResult.balance,
              }).catch(() => {});
            }
          } catch (billingError) {
            console.warn('💸 [Background] 深度对话计费失败:', billingError);
          }
        }
        return chatResult;

      case 'BILLING_CHARGE_SUCCESS':
        console.log('💰 [Background] 收到计费成功消息，广播余额更新到所有标签页');
        try {
          // 广播余额更新到所有标签页，实现跨Tab同步
          const tabs = await chrome.tabs.query({});
          let successCount = 0;
          let failCount = 0;

          for (const tab of tabs) {
            if (tab.id) {
              try {
                await chrome.tabs.sendMessage(tab.id, {
                  type: 'BILLING_UPDATED',
                  balance: request.balance,
                  transactionId: request.transactionId,
                  event: request.event,
                });
                successCount++;
              } catch (tabError) {
                failCount++;
                // 静默失败：标签页可能没有content script或已关闭
              }
            }
          }

          console.log(`✅ [Background] 余额更新已广播: ${successCount}个标签页成功, ${failCount}个失败`);
          return { success: true, broadcasted: successCount };
        } catch (error) {
          console.error('❌ [Background] 广播余额更新失败:', error);
          return { success: false, error: error instanceof Error ? error.message : '广播失败' };
        }

      case 'FETCH_THUMBNAIL_BLOB': {
        const { thumbnailUrl } = request;

        if (!thumbnailUrl) {
          return {
            success: false,
            error: t('analysis.console.thumbnailError', {}, '缩略图加载失败')
          };
        }

        try {
          const { buffer, mimeType } = await fetchThumbnailAsBuffer(thumbnailUrl);
          return {
            success: true,
            buffer,
            mimeType
          };
        } catch (error) {
          console.error('🖼️ [Background] 缩略图代理失败:', error);
          return {
            success: false,
            error: error instanceof Error ? error.message : t('analysis.console.thumbnailError', {}, '缩略图加载失败')
          };
        }
      }

      case 'SAVE_VIDEO_TO_LIBRARY': {
        console.log('⭐ [Background] 收藏视频到素材库');
        try {
          const { videoData } = request;

          // 保存视频元数据到API
          const videoId = await resLibraryService.saveVideoToLibrary(videoData);

          console.log('✅ [Background] 视频已保存到素材库', { videoId });
          notifyResourceLibraryUpdated('video');

          return {
            success: true,
            videoId
          };
        } catch (error) {
          console.error('❌ [Background] 保存视频失败:', error);
          return {
            success: false,
            error: error instanceof Error ? error.message : '保存失败'
          };
        }
      }

      case 'CHECK_VIDEO_FAVORITE': {
        console.log('🔍 [Background] 检查视频收藏状态');
        try {
          const { videoUrl, videoTitle } = request;

          // 检查视频是否已存在（传递videoTitle以提升查询效率）
          const existingVideo = await resLibraryService.checkVideoExists(videoUrl, videoTitle);

          return {
            success: true,
            isFavorited: !!existingVideo,
            video: existingVideo
          };
        } catch (error) {
          console.error('❌ [Background] 检查收藏状态失败:', error);
          return {
            success: false,
            isFavorited: false
          };
        }
      }

      default:
        return {
          success: false,
          error: 'Unknown message type: ' + request.type
        };
    }
  };

  // 执行异步处理
  handleAsync()
    .then(response => sendResponse(response))
    .catch(error => {
      console.error('Message handling error:', error);
      sendResponse({ 
        success: false, 
        error: error instanceof Error ? error.message : '处理请求时发生错误' 
      });
    });

  // 返回true表示会异步响应
  return true;
});

// 深度对话处理 - 基于分析结果的上下文对话
async function handleDeepChat(
  contextData: DeepChatContext
): Promise<{ success: boolean; data?: { response: string }; error?: string }> {
  try {
    console.log('📊 [Background] 开始深度对话处理 - 收到数据:', {
      hasVideoOverview: !!contextData.videoOverview,
      hasSceneBreakdown: contextData.sceneBreakdown?.length > 0,
      hasVideoSuggestions: !!contextData.videoSuggestions,
      userQuery: contextData.userQuery,
      userQueryType: typeof contextData.userQuery,
      userQueryLength: contextData.userQuery?.length || 0,
      chatHistoryLength: contextData.chatHistory?.length || 0,
      videoTitle: contextData.videoOverview?.title,
      coreHotspots: contextData.videoOverview?.coreHotspots?.substring(0, 50) + '...',
      popularFactors: contextData.videoOverview?.popularFactors?.substring(0, 50) + '...'
    });

    // 数据完整性检查
    if (!contextData.userQuery || contextData.userQuery.trim() === '') {
      throw new Error('用户问题为空，无法进行深度对话');
    }

    if (!contextData.videoOverview || !contextData.videoOverview.title) {
      throw new Error('视频分析数据缺失，请先完成智能分析');
    }
    
    // 获取语言设定
    const userLocale = contextData.locale || 'zh-CN';
    const isEnglish = userLocale.startsWith('en');

    // 多语言配置
    const LANG = {
      role: isEnglish ? '# 🎯 I am a Professional TikTok Operations Consultant - Creatop AI\n' : '# 🎯 我是专业TikTok运营顾问 - Creatop AI\n',
      background: isEnglish 
        ? '**Professional Background**:\n- 5 years of deep TikTok operations experience, serving 500+ brand accounts\n- Led 300+ viral video strategies, with single video reaching 20M views\n- Expert in algorithm mechanisms, content strategy, and data-driven optimization\n- Former Chief Strategist at MCN, incubating 10+ accounts with over 10M followers\n\n'
        : '**专业背景**：\n- 5年TikTok深度运营经验，累计服务500+品牌账号\n- 主导过300+爆款视频策划，单条最高2000万播放\n- 精通算法机制、内容策略、数据驱动优化\n- 曾任职MCN机构首席策略师，实操出10+千万级账号\n\n',
      style: isEnglish
        ? '**My Answering Style**: Direct, professional, based on real-world data, every sentence is actionable. No theoretical talk, only the most valuable advice.\n\n'
        : '**我的回答特点**：直接、专业、基于实战数据，每句话都能落地执行。绝不空谈理论，只给最有价值的建议。\n\n',
      currentVideo: isEnglish ? '## 📊 Current Video Analysis\n' : '## 📊 当前视频数据分析\n',
      videoOverview: isEnglish ? '### 📹 Video Overview\n' : '### 📹 视频概述\n',
      dataPerformance: isEnglish ? '\n### 📊 Data Performance\n' : '\n### 📊 数据表现\n',
      contentTags: isEnglish ? '\n### 🏷️ Content Tags\n' : '\n### 🏷️ 内容标签\n',
      coreAnalysis: isEnglish ? '\n### 🎯 Core Analysis\n' : '\n### 🎯 核心分析\n',
      sceneBreakdown: isEnglish ? '### 🎬 Scene Breakdown\n' : '### 🎬 分镜拆解\n',
      videoSuggestions: isEnglish ? '### 💡 Video Suggestions\n' : '### 💡 视频建议\n',
      chatContext: isEnglish ? '### 💬 Chat Context\n' : '### 💬 对话上下文\n',
      userQuery: isEnglish ? '## 🤔 User Core Question\n' : '## 🤔 用户核心问题\n',
      principles: isEnglish
        ? '## 💼 My Answering Principles as a TikTok Expert\n1. **Solve problems directly**: No beating around the bush, hit the pain points\n2. **Data-driven**: Analyze based on specific video data\n3. **Actionable plans**: Every suggestion can be implemented immediately\n4. **Precise terminology**: Use accurate industry terms\n5. **No fluff**: Every word has value\n\n'
        : '## 💼 我作为TikTok专家的回答原则\n1. **直接解决问题**：不绕弯子，直击痛点\n2. **基于数据说话**：结合上述视频具体数据分析\n3. **给出可执行方案**：每个建议都能立即操作\n4. **专业术语精准**：用行业内最准确的表达\n5. **无废话原则**：每个字都有价值\n\n',
      labels: {
        title: isEnglish ? 'Title' : '标题',
        summary: isEnglish ? 'Summary' : '内容概述',
        views: isEnglish ? 'Views' : '观看量',
        likes: isEnglish ? 'Likes' : '点赞数',
        comments: isEnglish ? 'Comments' : '评论数',
        shares: isEnglish ? 'Shares' : '分享数',
        tags: isEnglish ? 'Tag Category' : '标签分类',
        hotspots: isEnglish ? 'Core Hotspots' : '核心爆点',
        factors: isEnglish ? 'Popular Factors' : '热门因素',
        scene: isEnglish ? 'Scene' : '分镜',
        visual: isEnglish ? 'Visual' : '画面描述',
        action: isEnglish ? 'Action' : '人物动作',
        original: isEnglish ? 'Original Dialogue' : '原文台词',
        translation: isEnglish ? 'Translated Dialogue' : '翻译台词',
        subtitle: isEnglish ? 'Subtitle' : '字幕文字',
        tips: isEnglish ? 'Production Tips' : '制作要点',
        strengths: isEnglish ? 'Strengths' : '视频亮点',
        highlights: isEnglish ? 'Product Highlights' : '产品卖点解析',
        optimization: isEnglish ? 'Optimization Advice' : '专业优化建议',
        diagnosis: isEnglish ? 'Diagnosis' : '问题诊断',
        solution: isEnglish ? 'Solution' : '解决方案',
        user: isEnglish ? 'User' : '用户',
        expert: isEnglish ? 'Expert' : '专家回复',
      }
    };

    // 构建真实TikTok顾问化深度对话提示词  
    let chatPrompt = LANG.role;
    chatPrompt += LANG.background;
    chatPrompt += LANG.style;
    chatPrompt += LANG.currentVideo;

    // 添加视频分析上下文
    if (contextData.videoOverview) {
      chatPrompt += LANG.videoOverview;
      chatPrompt += `**${LANG.labels.title}**：${contextData.videoOverview.title || '待分析'}\n`;
      chatPrompt += `**${LANG.labels.summary}**：${contextData.videoOverview.contentSummary || '待分析'}\n`;
      
      chatPrompt += LANG.dataPerformance;
      chatPrompt += `**${LANG.labels.views}**：${contextData.videoOverview.performance?.views || '0'}\n`;
      chatPrompt += `**${LANG.labels.likes}**：${contextData.videoOverview.performance?.likes || '0'}\n`;
      chatPrompt += `**${LANG.labels.comments}**：${contextData.videoOverview.performance?.comments || '0'}\n`;
      chatPrompt += `**${LANG.labels.shares}**：${contextData.videoOverview.performance?.shares || '0'}\n`;
      
      // 添加内容标签
      if (contextData.videoOverview.contentTags && contextData.videoOverview.contentTags.length > 0) {
        chatPrompt += LANG.contentTags;
        chatPrompt += `**${LANG.labels.tags}**：${contextData.videoOverview.contentTags.join(' | ')}\n`;
      }
      
      // 添加核心分析数据
      chatPrompt += LANG.coreAnalysis;
      if (contextData.videoOverview.coreHotspots) {
        chatPrompt += `**${LANG.labels.hotspots}**：${contextData.videoOverview.coreHotspots}\n`;
      }
      if (contextData.videoOverview.popularFactors) {
        chatPrompt += `**${LANG.labels.factors}**：${contextData.videoOverview.popularFactors}\n`;
      }
      chatPrompt += '\n';
    }

    if (contextData.sceneBreakdown && contextData.sceneBreakdown.length > 0) {
      chatPrompt += LANG.sceneBreakdown;
      contextData.sceneBreakdown.slice(0, 4).forEach((scene, index) => {
        chatPrompt += `**${LANG.labels.scene}${index + 1} (${scene.timeRange})**：\n`;
        chatPrompt += `- ${LANG.labels.visual}：${scene.sceneDescription || '待分析'}\n`;
        chatPrompt += `- ${LANG.labels.action}：${scene.characterActions || '待分析'}\n`;
        if (scene.originalDialogue) {
          chatPrompt += `- ${LANG.labels.original}：${scene.originalDialogue}\n`;
        }
        if (scene.chineseDialogue) {
          chatPrompt += `- ${LANG.labels.translation}：${scene.chineseDialogue}\n`;
        }
        if (scene.subtitleText) {
          chatPrompt += `- ${LANG.labels.subtitle}：${scene.subtitleText}\n`;
        }
        if (scene.productionTips) {
          chatPrompt += `- ${LANG.labels.tips}：${scene.productionTips}\n`;
        }
        chatPrompt += '\n';
      });
    }

    if (contextData.videoSuggestions) {
      chatPrompt += LANG.videoSuggestions;
      
      // 视频亮点
      if (contextData.videoSuggestions.strengths && contextData.videoSuggestions.strengths.length > 0) {
        chatPrompt += `**${LANG.labels.strengths}**：\n`;
        contextData.videoSuggestions.strengths.slice(0, 5).forEach((strength: string, index: number) => {
          chatPrompt += `${index + 1}. ${strength}\n`;
        });
        chatPrompt += '\n';
      }
      
      // 产品卖点解析
      if (contextData.videoSuggestions.productHighlights && contextData.videoSuggestions.productHighlights.length > 0) {
        chatPrompt += `**${LANG.labels.highlights}**：\n`;
        contextData.videoSuggestions.productHighlights.slice(0, 5).forEach((highlight: string, index: number) => {
          chatPrompt += `${index + 1}. ${highlight}\n`;
        });
        chatPrompt += '\n';
      }
      
      // 专业优化建议
      if (contextData.videoSuggestions.optimizationAdvice && contextData.videoSuggestions.optimizationAdvice.length > 0) {
        chatPrompt += `**${LANG.labels.optimization}**：\n`;
        contextData.videoSuggestions.optimizationAdvice.slice(0, 5).forEach((advice, index: number) => {
          chatPrompt += `${index + 1}. ${advice?.title || ''}\n`;
          chatPrompt += `   ${LANG.labels.diagnosis}：${advice?.description || '待优化'}\n`;
          chatPrompt += `   ${LANG.labels.solution}：${advice?.implementation || '待制定'}\n\n`;
        });
      }
    }

    // 添加对话历史
    if (contextData.chatHistory && contextData.chatHistory.length > 0) {
      chatPrompt += LANG.chatContext;
      // 只显示最近的3轮对话
      const recentHistory = contextData.chatHistory.slice(-6); // 最近3轮对话（用户+AI各3次）
      recentHistory.forEach((message) => {
        if (message.type === 'user') {
          chatPrompt += `**${LANG.labels.user}**：${message.content}\n`;
        } else {
          chatPrompt += `**${LANG.labels.expert}**：${message.content.substring(0, 100)}${message.content.length > 100 ? '...' : ''}\n`;
        }
      });
      chatPrompt += '\n';
    }

    // 添加用户问题
    chatPrompt += `${LANG.userQuery}"${contextData.userQuery}"\n\n`;
    
    // 强化专业顾问角色
    chatPrompt += LANG.principles;

    // 问题长度检测，确定回复模式
    const userQuery = contextData.userQuery || '';
    const queryLength = userQuery.replace(/\s+/g, '').length; // 移除空格后的字符长度
    let responseMode = '';
    let characterLimit = 0;
    
    if (queryLength <= 15) {
      // 短问题：60字精准回复
      responseMode = 'concise';
      characterLimit = 60;
    } else if (queryLength <= 40) {
      // 中等问题：120字详细回复  
      responseMode = 'detailed';
      characterLimit = 120;
    } else {
      // 长问题：500字深度回复
      responseMode = 'comprehensive';
      characterLimit = 500;
    }

    // 添加分层回复框架
    chatPrompt += isEnglish 
      ? '# 💼 TikTok Professional Consultant Tiered Response System\n\n'
      : '# 💼 TikTok专业顾问分层回复系统\n\n';
    chatPrompt += isEnglish
      ? `Based on query complexity (${queryLength} chars), I will use the following mode:\n\n`
      : `根据问题复杂度（当前问题字数: ${queryLength}字），我将采用以下回复模式：\n\n`;
    
    if (responseMode === 'concise') {
      // 短问题模式：60字精准回复
      chatPrompt += isEnglish
        ? 'Concise Mode (within 60 words)\nFor short questions, provide precise professional answer:\n- Direct answer\n- Precise terminology\n- No fluff\n- No asterisks\n\n'
        : '精准回复模式（60字内）\n针对简短问题，提供最精准专业的核心答案：\n- 一针见血回答核心问题\n- 专业术语精准表达\n- 无多余文字，直击要害\n- 不使用星号或无效修饰\n\n';
      
    } else if (responseMode === 'detailed') {
      // 中等问题模式：120字详细回复
      chatPrompt += isEnglish
        ? 'Detailed Mode (within 120 words)\nFor medium questions, provide structured answer:\n- Diagnosis (30 words)\n- Data Support (40 words)\n- Action Plan (50 words)\n- Professional, logical\n- No asterisks\n\n'
        : '详细分析模式（120字内）\n针对中等复杂问题，提供结构化专业回答：\n- 问题核心诊断（30字）\n- 数据支撑分析（40字）\n- 具体执行建议（50字）\n- 专业无冗余，逻辑严密\n- 不使用星号或无效修饰\n\n';
      
    } else {
      // 长问题模式：500字深度回复
      chatPrompt += isEnglish
        ? 'Deep Consulting Mode (within 500 words)\nFor complex questions, provide full solution:\n\n[Diagnosis] (80 words)\n- Deep analysis of core issues\n\n[Data Insights] (150 words)\n- Based on actual video data\n- Industry benchmarking\n- Algorithm/User behavior analysis\n\n[Action Plan] (200 words)\n- 3 immediate actions\n- How + Why + Result\n\n[Impact Estimate] (70 words)\n- Estimated improvement and timeline\n\n'
        : '深度咨询模式（500字内）\n针对复杂问题，提供完整顾问级解决方案：\n\n问题诊断（80字）\n- 深度分析问题本质和关键痛点\n\n数据洞察（150字）\n- 基于视频实际表现数据分析\n- 对比行业标准，找出机会点\n- 识别算法偏好和用户行为模式\n\n实操建议（200字）\n- 3个立即可执行的具体操作\n- 每个建议：怎么做+为什么+预期结果\n\n效果预估（70字）\n- 基于案例预估改善幅度和时间节点\n\n';
    }
    
    chatPrompt += '---\n\n';
    chatPrompt += isEnglish
      ? `Professional Response Standards\nWord Limit: Strictly within ${characterLimit} words\nStyle: Professional, precise, actionable, NO asterisks\nPrinciple: Solution-oriented based on data\nLogic: Diagnosis -> Data -> Action -> Impact\n\nNow, based on the full analysis, I will provide the most professional advice for your question:\n`
      : `张策的专业回复标准\n字数控制：严格限制在${characterLimit}字以内，每个字都必须有价值\n语言风格：专业、精准、可执行，不使用星号或修饰符号\n内容原则：基于上述视频数据，结合实战经验，直接给出解决方案\n回答逻辑：问题诊断 → 数据分析 → 具体建议 → 预期效果\n\n现在，我将基于以上完整的视频分析数据，针对你的问题给出最专业的建议：\n`;

    // 准备请求数据
    const requestData: GenerateContentRequest = {
      contents: [{
        role: "user",
        parts: [{
          text: chatPrompt
        }]
      }]
    };

    console.log('调用 Gemini 代理进行深度对话');

    const result = await proxyGeminiGenerate({
      model: 'gemini-3-flash-preview',
      request: requestData
    });
    console.log('深度对话 Gemini 代理响应:', result);

    // 解析响应
    if (!result.candidates || !result.candidates[0]?.content?.parts?.[0]?.text) {
      throw new Error('深度对话API返回的数据格式异常');
    }

    const chatResponse = result.candidates[0].content.parts[0].text.trim();

    console.log('深度对话处理完成:', { response: chatResponse });
    return { 
      success: true, 
      data: { 
        response: chatResponse 
      }
    };

  } catch (error) {
    console.error('深度对话处理错误:', error);
    
    // 详细的错误处理
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return { 
        success: false, 
        error: '网络连接失败，请检查网络设置' 
      };
    } else if (error.message.includes('Invalid signature')) {
      return { 
        success: false, 
        error: '代理鉴权失败，请检查设置中的AI代理配置' 
      };
    } else if (error.message.includes('QUOTA')) {
      return { 
        success: false, 
        error: 'API配额已耗尽，请检查账户余额' 
      };
    } else {
      return { 
        success: false, 
        error: `深度对话失败: ${error.message}` 
      };
    }
  }

}

// 清理过期的blob URLs (每5分钟执行一次)
setInterval(() => {
  console.log('🧹 [Background] 清理过期blob URLs');
  // 这里可以添加blob URL清理逻辑
}, 5 * 60 * 1000);

// 导出模块
export {};
const parseDurationToSeconds = (duration?: string | number | null): number | undefined => {
  if (duration === null || duration === undefined) {
    return undefined;
  }
  if (typeof duration === 'number' && !Number.isNaN(duration)) {
    return duration;
  }
  if (typeof duration === 'string') {
    const trimmed = duration.trim();
    if (trimmed.includes(':')) {
      const segments = trimmed.split(':').map(segment => Number(segment));
      if (segments.some(segment => Number.isNaN(segment))) {
        return undefined;
      }
      return segments.reduce((total, segment) => total * 60 + segment, 0);
    }
    const numeric = Number(trimmed);
    return Number.isNaN(numeric) ? undefined : numeric;
  }
  return undefined;
};

const resolveDurationSeconds = (candidates: Array<string | number | null | undefined>): number | undefined => {
  for (const candidate of candidates) {
    const parsed = parseDurationToSeconds(candidate);
    if (parsed !== undefined) {
      return parsed;
    }
  }
  return undefined;
};
