/**
 * Google Analytics 4 集成服务
 * 使用 Measurement Protocol 为 Chrome 插件提供分析功能
 *
 * @author Creatop Team
 * @version 1.0.0
 */

import { t } from '@/utils/i18nUtils';

// GA4 配置凭证
const MEASUREMENT_ID = 'G-7FZKTHYNJR';
const API_SECRET = 'ZNWUx8gzQd-qw7V2gHvgSA';
const GA_COLLECT_URL = 'https://www.google-analytics.com/mp/collect';

// TypeScript 接口定义
export interface GAEventParams {
  [key: string]: string | number | boolean;
}

export interface GAEvent {
  name: string;
  params?: GAEventParams;
}

export interface GAUser {
  client_id: string;
  user_id?: string;
  user_properties?: Record<string, { value: string | number | boolean }>;
}

export interface GARequest {
  client_id: string;
  user_id?: string;
  timestamp_micros?: number;
  user_properties?: Record<string, { value: string | number | boolean }>;
  non_personalized_ads?: boolean;
  events: GAEvent[];
}

/**
 * Google Analytics 服务类
 */
export class AnalyticsService {
  private static instance: AnalyticsService;
  private clientId: string | null = null;
  private sessionId: string | null = null;
  private isEnabled: boolean = true;
  private eventQueue: GAEvent[] = [];
  private isOnline: boolean = true;

  private constructor() {
    this.init();
  }

  /**
   * 获取单例实例
   */
  public static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  /**
   * 初始化服务
   */
  private async init(): Promise<void> {
    try {
      await this.getOrCreateClientId();
      await this.getOrCreateSessionId();
      console.log(t('console.analytics.initSuccess'), {
        clientId: this.clientId?.substring(0, 8) + '...',
        sessionId: this.sessionId?.substring(0, 8) + '...'
      });
    } catch (error) {
      console.error(t('console.analytics.initFailed'), error);
      this.isEnabled = false;
    }
  }

  /**
   * 获取或创建客户端ID
   */
  private async getOrCreateClientId(): Promise<string> {
    if (this.clientId) {
      return this.clientId;
    }

    try {
      const result = await chrome.storage.local.get('ga_client_id');
      let clientId = result.ga_client_id;

      if (!clientId) {
        // 生成新的客户端ID (UUID格式)
        clientId = self.crypto.randomUUID();
        await chrome.storage.local.set({ ga_client_id: clientId });
        console.log(t('console.analytics.newClientId'));
      }

      this.clientId = clientId;
      return clientId;
    } catch (error) {
      console.error(t('console.analytics.clientIdFailed'), error);
      // 生成临时ID作为降级方案
      this.clientId = 'temp-' + Date.now();
      return this.clientId;
    }
  }

  /**
   * 获取或创建会话ID
   */
  private async getOrCreateSessionId(): Promise<string> {
    if (this.sessionId) {
      return this.sessionId;
    }

    try {
      const now = Date.now();
      const result = await chrome.storage.local.get(['ga_session_id', 'ga_session_timestamp']);
      
      let sessionId = result.ga_session_id;
      const lastTimestamp = result.ga_session_timestamp || 0;
      
      // 会话超时时间：30分钟
      const SESSION_TIMEOUT = 30 * 60 * 1000;
      
      if (!sessionId || (now - lastTimestamp) > SESSION_TIMEOUT) {
        // 创建新会话
        sessionId = now.toString();
        await chrome.storage.local.set({
          ga_session_id: sessionId,
          ga_session_timestamp: now
        });
        console.log(t('console.analytics.newSession'));
      } else {
        // 更新会话时间戳
        await chrome.storage.local.set({ ga_session_timestamp: now });
      }

      this.sessionId = sessionId;
      return sessionId;
    } catch (error) {
      console.error(t('console.analytics.sessionIdFailed'), error);
      this.sessionId = Date.now().toString();
      return this.sessionId;
    }
  }

  /**
   * 设置用户属性
   */
  public async setUserProperties(properties: Record<string, string | number | boolean>): Promise<void> {
    try {
      await chrome.storage.local.set({ ga_user_properties: properties });
      console.log(t('console.analytics.userPropsSet'), properties);
    } catch (error) {
      console.error(t('console.analytics.userPropsFailed'), error);
    }
  }

  /**
   * 获取用户属性
   */
  private async getUserProperties(): Promise<Record<string, { value: string | number | boolean }> | undefined> {
    try {
      const result = await chrome.storage.local.get('ga_user_properties');
      const properties = result.ga_user_properties;
      
      if (properties) {
        // 转换为GA4需要的格式
        const gaProperties: Record<string, { value: string | number | boolean }> = {};
        for (const [key, value] of Object.entries(properties)) {
          gaProperties[key] = { value };
        }
        return gaProperties;
      }
    } catch (error) {
      console.error(t('console.analytics.userPropsGetFailed'), error);
    }
    return undefined;
  }

  /**
   * 发送单个事件
   */
  public async sendEvent(eventName: string, params: GAEventParams = {}): Promise<boolean> {
    if (!this.isEnabled) {
      console.warn(t('console.analytics.serviceDisabled'), eventName);
      return false;
    }

    try {
      const clientId = await this.getOrCreateClientId();
      const sessionId = await this.getOrCreateSessionId();
      const userProperties = await this.getUserProperties();

      // 添加默认参数
      const eventParams: GAEventParams = {
        session_id: sessionId,
        engagement_time_msec: '100',
        page_location: 'chrome-extension://creatop',
        page_title: 'Creatop Extension',
        ...params
      };

      // 构建GA4请求
      const gaRequest: GARequest = {
        client_id: clientId,
        timestamp_micros: Date.now() * 1000,
        non_personalized_ads: true, // 保护用户隐私
        user_properties: userProperties,
        events: [{
          name: eventName,
          params: eventParams
        }]
      };

      console.log(t('console.analytics.sendingEvent', { eventName }), {
        params: eventParams,
        clientId: clientId.substring(0, 8) + '...'
      });

      // 发送请求到GA4
      const response = await fetch(
        `${GA_COLLECT_URL}?measurement_id=${MEASUREMENT_ID}&api_secret=${API_SECRET}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(gaRequest)
        }
      );

      if (!response.ok) {
        console.error(t('console.analytics.eventFailed'), {
          status: response.status,
          statusText: response.statusText,
          eventName
        });
        
        // 如果网络错误，加入队列稍后重试
        if (response.status >= 500) {
          this.queueEvent(eventName, params);
        }
        
        return false;
      }

      console.log(t('console.analytics.eventSuccess', { eventName }));
      return true;

    } catch (error) {
      console.error(t('console.analytics.eventError', { eventName }), error);
      
      // 网络错误时加入队列
      this.queueEvent(eventName, params);
      return false;
    }
  }

  /**
   * 批量发送事件
   */
  public async sendEvents(events: GAEvent[]): Promise<boolean> {
    if (!this.isEnabled || events.length === 0) {
      return false;
    }

    try {
      const clientId = await this.getOrCreateClientId();
      const sessionId = await this.getOrCreateSessionId();
      const userProperties = await this.getUserProperties();

      // 为所有事件添加默认参数
      const processedEvents = events.map(event => ({
        name: event.name,
        params: {
          session_id: sessionId,
          engagement_time_msec: '100',
          page_location: 'chrome-extension://creatop',
          page_title: 'Creatop Extension',
          ...event.params
        }
      }));

      const gaRequest: GARequest = {
        client_id: clientId,
        timestamp_micros: Date.now() * 1000,
        non_personalized_ads: true,
        user_properties: userProperties,
        events: processedEvents
      };

      console.log(t('console.analytics.batchSending', { count: events.length }), events.map(e => e.name));

      const response = await fetch(
        `${GA_COLLECT_URL}?measurement_id=${MEASUREMENT_ID}&api_secret=${API_SECRET}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(gaRequest)
        }
      );

      if (!response.ok) {
        console.error(t('console.analytics.batchFailed'), response.status);
        return false;
      }

      console.log(t('console.analytics.batchSuccess'));
      return true;

    } catch (error) {
      console.error(t('console.analytics.batchError'), error);
      return false;
    }
  }

  /**
   * 队列事件（用于离线或失败重试）
   */
  private queueEvent(eventName: string, params: GAEventParams): void {
    this.eventQueue.push({ name: eventName, params });
    
    // 限制队列大小
    if (this.eventQueue.length > 50) {
      this.eventQueue.shift();
    }

    console.log(t('console.analytics.queuedEvent', { eventName, size: this.eventQueue.length }));
  }

  /**
   * 处理队列中的事件
   */
  public async processEventQueue(): Promise<void> {
    if (this.eventQueue.length === 0) {
      return;
    }

    console.log(t('console.analytics.processingQueue', { count: this.eventQueue.length }));
    
    const eventsToProcess = [...this.eventQueue];
    this.eventQueue = [];

    const success = await this.sendEvents(eventsToProcess);
    
    if (!success) {
      // 如果仍然失败，重新加入队列（但限制重试次数）
      eventsToProcess.forEach(event => {
        const retryCount = (event.params?.retry_count as number) || 0;
        if (retryCount < 3) {
          this.eventQueue.push({
            ...event,
            params: { ...event.params, retry_count: retryCount + 1 }
          });
        }
      });
    }
  }

  /**
   * 启用/禁用分析
   */
  public setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
    console.log(t('console.analytics.serviceToggled', { status: enabled ? 'enabled' : 'disabled' }));

    // 保存用户偏好
    chrome.storage.local.set({ ga_enabled: enabled });
  }

  /**
   * 检查是否启用
   */
  public async isAnalyticsEnabled(): Promise<boolean> {
    try {
      const result = await chrome.storage.local.get('ga_enabled');
      return result.ga_enabled !== false; // 默认启用
    } catch (error) {
      return true; // 默认启用
    }
  }

  /**
   * 设置调试模式
   */
  public setDebugMode(debug: boolean): void {
    if (debug) {
      console.log(t('console.analytics.debugEnabled'));
    }
    chrome.storage.local.set({ ga_debug_mode: debug });
  }

  /**
   * 获取调试模式状态
   */
  public async isDebugMode(): Promise<boolean> {
    try {
      const result = await chrome.storage.local.get('ga_debug_mode');
      return result.ga_debug_mode === true;
    } catch (error) {
      return false;
    }
  }
}

// 导出默认实例
export const analytics = AnalyticsService.getInstance();

// 预定义的事件名称常量（避免拼写错误）
export const GA_EVENTS = {
  // 插件生命周期
  EXTENSION_INSTALL: 'extension_install',
  EXTENSION_UPDATE: 'extension_update',
  SIDEPANEL_OPEN: 'sidepanel_open',
  SIDEPANEL_CLOSE: 'sidepanel_close',

  // 核心功能
  VIDEO_ANALYSIS_START: 'video_analysis_start',
  VIDEO_ANALYSIS_COMPLETE: 'video_analysis_complete',
  VIDEO_ANALYSIS_ERROR: 'video_analysis_error',
  DEEP_CHAT_MESSAGE: 'deep_chat_message',
  VIDEO_DOWNLOAD: 'video_download',
  DATA_EXPORT: 'data_export',

  // 用户交互
  BUTTON_CLICK: 'button_click',
  FEATURE_SWITCH: 'feature_switch',
  SETTINGS_CHANGE: 'settings_change',
  TAB_SWITCH: 'tab_switch',

  // 错误追踪
  ERROR_OCCURRED: 'error_occurred',
  API_ERROR: 'api_error',
  NETWORK_ERROR: 'network_error'
} as const;

export type GAEventName = typeof GA_EVENTS[keyof typeof GA_EVENTS];

// 便捷函数
export const trackEvent = (eventName: GAEventName | string, params?: GAEventParams): Promise<boolean> => {
  return analytics.sendEvent(eventName, params);
};

export const trackPageView = (pageName: string, additionalParams?: GAEventParams): Promise<boolean> => {
  return analytics.sendEvent('page_view', {
    page_title: pageName,
    page_location: `chrome-extension://creatop/${pageName}`,
    ...additionalParams
  });
};

export const trackUserAction = (action: string, target?: string, value?: number): Promise<boolean> => {
  return analytics.sendEvent('user_action', {
    action,
    target: target || 'unknown',
    value: value || 1
  });
};

export default AnalyticsService;