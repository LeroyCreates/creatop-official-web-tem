import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { IntlProvider } from 'react-intl';
import {
  SupportedLocale,
  DEFAULT_LOCALE,
  getLocaleData,
  isRTLLocale,
  detectBrowserLanguage,
  detectLanguageMismatch,
  getAILanguageContext,
  isValidLocale
} from '@/locales';

// 存储key常量
const STORAGE_KEYS = {
  LOCALE: 'creatop-locale',
  MANUAL_SET: 'creatop-locale-manual',
  DONT_ASK_AGAIN: 'creatop-locale-dont-ask-again'
} as const;

// 上下文类型定义
interface IntlContextType {
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale, isManual?: boolean) => void;
  isRTL: boolean;
  isLoading: boolean;
  showLanguagePreference: boolean;
  dismissLanguagePreference: () => void;
  aiLanguageContext: ReturnType<typeof getAILanguageContext>;
}

const IntlContext = createContext<IntlContextType | undefined>(undefined);

// Hook for consuming context
export const useIntlContext = () => {
  const context = useContext(IntlContext);
  if (!context) {
    throw new Error('useIntlContext must be used within IntlContextProvider');
  }
  return context;
};

interface IntlContextProviderProps {
  children: ReactNode;
}

export const IntlContextProvider: React.FC<IntlContextProviderProps> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(true);
  const [showLanguagePreference, setShowLanguagePreference] = useState(false);

  // 初始化语言设置
  const [locale, setLocaleState] = useState<SupportedLocale>(() => {
    // 检查是否有存储的语言偏好
    const storedLocale = localStorage.getItem(STORAGE_KEYS.LOCALE) as SupportedLocale;
    const isManuallySet = localStorage.getItem(STORAGE_KEYS.MANUAL_SET) === 'true';

    // 如果用户已经手动选择过语言，使用存储的语言
    if (storedLocale && isManuallySet && isValidLocale(storedLocale)) {
      return storedLocale;
    }

    // 如果没有手动选择过，尝试使用浏览器检测的语言
    const detectedLocale = detectBrowserLanguage();

    // 存储检测到的语言，但标记为非手动选择
    localStorage.setItem(STORAGE_KEYS.LOCALE, detectedLocale);
    localStorage.removeItem(STORAGE_KEYS.MANUAL_SET);

    return detectedLocale;
  });

  const isRTL = isRTLLocale(locale);
  const aiLanguageContext = getAILanguageContext(locale);

  // 语言切换函数
  const setLocale = (newLocale: SupportedLocale, isManual = true) => {
    setLocaleState(newLocale);
    localStorage.setItem(STORAGE_KEYS.LOCALE, newLocale);

    // 标记是否为用户手动选择
    if (isManual) {
      localStorage.setItem(STORAGE_KEYS.MANUAL_SET, 'true');
    } else {
      localStorage.removeItem(STORAGE_KEYS.MANUAL_SET);
    }

    // 更新HTML属性
    document.documentElement.lang = newLocale;
    document.documentElement.dir = isRTLLocale(newLocale) ? 'rtl' : 'ltr';

    // 通知AI服务语言变更
    notifyAILanguageChange(newLocale);
  };

  // 关闭语言偏好对话框
  const dismissLanguagePreference = () => {
    setShowLanguagePreference(false);
    localStorage.setItem(STORAGE_KEYS.DONT_ASK_AGAIN, 'true');
  };

  // AI语言变更通知
  const notifyAILanguageChange = (newLocale: SupportedLocale) => {
    const languageContext = getAILanguageContext(newLocale);

    // 发送消息给background script
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({
        type: 'LANGUAGE_CHANGED',
        data: languageContext
      }).catch(err => {
        console.warn('[IntlContext] Unable to notify background script of language change:', err);
      });
    }

    // 设置全局变量供AI服务使用
    if (typeof window !== 'undefined') {
      (window as any).__CREATOP_LANGUAGE_CONTEXT__ = languageContext;
    }
  };

  // 组件初始化效果
  useEffect(() => {
    const initializeLanguage = async () => {
      try {
        // 检查是否需要显示语言偏好对话框
        const isManuallySet = localStorage.getItem(STORAGE_KEYS.MANUAL_SET) === 'true';
        const dontAskAgain = localStorage.getItem(STORAGE_KEYS.DONT_ASK_AGAIN) === 'true';

        if (!isManuallySet && !dontAskAgain) {
          const { isMismatch, detectedLocale } = detectLanguageMismatch();

          if (isMismatch) {
            setShowLanguagePreference(true);
          }
        }

        // 设置初始HTML属性
        document.documentElement.lang = locale;
        document.documentElement.dir = isRTL ? 'rtl' : 'ltr';

        // 初始化AI语言上下文
        notifyAILanguageChange(locale);

      } catch (error) {
        console.error('[IntlContext] Language initialization failed:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeLanguage();
  }, []); // 只在组件挂载时执行

  // 监听语言变更
  useEffect(() => {
    // 当locale变更时，更新AI上下文
    notifyAILanguageChange(locale);
  }, [locale]);

  const localeData = getLocaleData(locale);

  return (
    <IntlContext.Provider
      value={{
        locale,
        setLocale,
        isRTL,
        isLoading,
        showLanguagePreference,
        dismissLanguagePreference,
        aiLanguageContext
      }}
    >
      <IntlProvider
        locale={localeData.locale}
        messages={localeData.messages}
        defaultLocale={DEFAULT_LOCALE}
        onError={(error) => {
          // 增强错误处理，区分不同类型的国际化错误
          if (error.message.includes('MISSING_TRANSLATION')) {
            // 缺失翻译键的情况
            if (process.env.NODE_ENV === 'development') {
              console.warn('🔤 [Intl] 翻译缺失:', error);
            }
          } else if (error.message.includes('INVALID_MESSAGE')) {
            // 无效消息格式
            console.error('📝 [Intl] 无效消息格式:', error);
          } else {
            // 其他国际化错误
            console.error('🌐 [Intl] 国际化错误:', error);

            // 在Chrome Extension环境下发送错误报告
            if (typeof chrome !== 'undefined' && chrome.runtime) {
              chrome.runtime.sendMessage({
                type: 'I18N_ERROR',
                error: {
                  message: error.message,
                  locale: localeData.locale,
                  timestamp: new Date().toISOString()
                }
              }).catch(err => {
                console.warn('Unable to send i18n error report:', err);
              });
            }
          }
        }}
      >
        {/* 如果正在加载，显示加载状态，但仍然提供IntlProvider */}
        {isLoading ? (
          <div className="flex items-center justify-center h-screen">
            <div className="text-sm text-muted-foreground">Loading language settings...</div>
          </div>
        ) : (
          children
        )}
      </IntlProvider>
    </IntlContext.Provider>
  );
};

// 导出AI语言上下文获取函数，供外部AI服务使用
export const getCurrentAILanguageContext = () => {
  if (typeof window !== 'undefined') {
    return (window as any).__CREATOP_LANGUAGE_CONTEXT__;
  }
  return getAILanguageContext(DEFAULT_LOCALE);
};

export default IntlContextProvider;