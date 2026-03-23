import React, { useState, useEffect } from 'react';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Sidebar } from '@/components/Sidebar';
import { AuthProvider } from '@/contexts/AuthContext';
import { BillingProvider } from '@/contexts/BillingContext';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { LanguagePreferenceDialog } from '@/components/LanguagePreferenceDialog';
import { useIntl } from '@/hooks/useIntl';
import { useAutoFetchCurrentVideo } from '@/hooks/useAutoFetchCurrentVideo';
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { AuthView } from "@/components/AuthView";
import { InsufficientCreditsDialog } from "@/components/InsufficientCreditsDialog";
import { useAuth } from "@/contexts/AuthContext";
import { useBillingContext } from "@/contexts/BillingContext";

// 为Chrome Extension环境优化的QueryClient配置
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // 适当的重试次数，避免在Extension环境中过度重试
      retry: (failureCount, error) => {
        // 网络错误或超时重试最多2次
        if (failureCount < 2) {
          return true;
        }
        return false;
      },
      // 减少不必要的后台更新
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
      // 适当的stale时间
      staleTime: 5 * 60 * 1000, // 5分钟
      // 错误边界处理
      onError: (error) => {
        console.error('🔥 [QueryClient] Query错误:', error);

        // 发送错误到background script
        if (typeof chrome !== 'undefined' && chrome.runtime) {
          chrome.runtime.sendMessage({
            type: 'QUERY_ERROR',
            error: {
              message: error instanceof Error ? error.message : String(error),
              timestamp: new Date().toISOString()
            }
          }).catch(err => {
            console.warn('无法发送Query错误报告:', err);
          });
        }
      }
    },
    mutations: {
      // Mutation错误处理
      onError: (error) => {
        console.error('🔥 [QueryClient] Mutation错误:', error);
      }
    }
  }
});

// 应用状态管理接口
interface AppState {
  currentTab: string;
  isAnalyzing: boolean;
  analysisResult: unknown;
  selectedVideoId: number | string | null;
  selectedAnalysisId: number | string | null;
  analysisVideoUrl: string | null;
  analysisSourcePlatform: string | undefined;
  selectedScriptId: number | string | null;
  refreshKey: number;
  subAction?: string;
}

// 全局弹窗组件
const GlobalDialogs = ({ onNavigateTo }: { onNavigateTo: (tab: string, subAction?: string) => void }) => {
  const { insufficientState, setInsufficientState, balance } = useBillingContext();
  const { showLoginModal, setShowLoginModal } = useAuth();

  return (
    <>
      <InsufficientCreditsDialog 
        open={insufficientState.show}
        onClose={() => setInsufficientState({ ...insufficientState, show: false })}
        required={insufficientState.required}
        balance={balance || 0}
        event={insufficientState.event}
        onUpgrade={() => {
           setInsufficientState({ ...insufficientState, show: false });
           onNavigateTo('settings', 'billing');
        }}
      />

      <Dialog open={showLoginModal} onOpenChange={setShowLoginModal}>
        <DialogContent className="p-0 border-none bg-transparent shadow-none w-[448px] h-auto top-[50%] translate-y-[-50%]">
           <div className="w-full flex flex-col justify-center">
             <AuthView isDialog={true} onLoginSuccess={() => setShowLoginModal(false)} />
           </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

const App = () => {
  // 集中状态管理 - 替代React Router
  const [appState, setAppState] = useState<AppState>({
    currentTab: 'analysis',
    isAnalyzing: false,
    analysisResult: null, // 移除硬编码的模拟数据，让AnalysisView自己管理
    selectedVideoId: null,
    selectedAnalysisId: null,
    analysisVideoUrl: null,
    analysisSourcePlatform: undefined,
    selectedScriptId: null,
    refreshKey: 0
  });

  const [isAppReady, setIsAppReady] = useState(false);

  // 国际化支持
  const { showLanguagePreference, t } = useIntl();
  useAutoFetchCurrentVideo(appState.currentTab);

  const updateAppState = (updates: Partial<AppState>) => {
    setAppState(prev => ({ ...prev, ...updates }));
  };

  // 处理标签切换
  const handleTabChange = (tab: string, subAction?: string) => {
    // 每次点击顶部导航按钮，都重置所有选中状态并强制刷新视图，确保进入该Tab的初始操作页面
    updateAppState({
      currentTab: tab,
      selectedVideoId: null,
      selectedAnalysisId: null,
      selectedScriptId: null,
      refreshKey: appState.refreshKey + 1,
      // Pass subAction via a temporary state or just rely on the tab change if the component handles it
      // For now, we'll assume the component can read a global state or we pass it via props.
      // But Sidebar renders components. We can pass `subAction` to Sidebar.
    });
    
    // Store subAction in a way Sidebar can use it
    if (subAction) {
      // We can add a `subAction` field to AppState
      setAppState(prev => ({ ...prev, subAction }));
    }
  };

  // 查看视频报告（通过分析记录 ID）
  const handleViewVideoReport = (analysisId: number | string) => {
    updateAppState({
      selectedAnalysisId: analysisId,
      selectedVideoId: null,
      analysisVideoUrl: null,
      selectedScriptId: null,
      currentTab: 'analysis'
    });
  };

  // 去分析指定视频（新建分析）
  const handleGoAnalyze = (videoId: number | string, videoUrl: string, sourcePlatform?: string) => {
    updateAppState({
      selectedVideoId: videoId,
      selectedAnalysisId: null,
      analysisVideoUrl: videoUrl,
      analysisSourcePlatform: sourcePlatform,
      selectedScriptId: null,
      currentTab: 'analysis'
    });
  };

  // 查看脚本
  const handleViewScript = (scriptId: number | string) => {
    updateAppState({
      selectedVideoId: null,
      analysisVideoUrl: null,
      selectedScriptId: scriptId,
      currentTab: 'script'
    });
  };

  // 全局认证失效监听器
  useEffect(() => {
    const handleAuthExpired = (event: Event) => {
      const customEvent = event as CustomEvent;
      console.warn('🔒 [App] 检测到认证失效事件:', customEvent.detail);

      // 强制切换到设置页面（登录入口）
      updateAppState({ currentTab: 'settings' });

      // 可以在这里添加 Toast 提示
      // toast({ title: '登录已过期', description: '请重新登录', variant: 'destructive' });
    };

    window.addEventListener('auth:expired', handleAuthExpired);

    return () => {
      window.removeEventListener('auth:expired', handleAuthExpired);
    };
  }, []);

  // App初始化
  useEffect(() => {
    const initializeApp = async () => {
      try {
        console.log('🚀 [App] 应用初始化开始');

        // 检查Chrome Extension环境
        if (typeof chrome !== 'undefined' && chrome.runtime) {
          console.log('✅ [App] Chrome Extension环境就绪');
        } else {
          console.warn('⚠️ [App] 非Chrome Extension环境');
        }

        // 模拟初始化延迟，确保所有Context都已准备好
        await new Promise(resolve => setTimeout(resolve, 100));

        setIsAppReady(true);
        console.log('✅ [App] 应用初始化完成');

      } catch (error) {
        console.error('❌ [App] 应用初始化失败:', error);
        setIsAppReady(true); // 即使失败也要显示界面
      }
    };

    initializeApp();
  }, []);

  // 如果应用还没准备好，显示加载状态
  if (!isAppReady) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h1 className="text-xl font-bold text-gray-800 mb-2">Creatop</h1>
          <p className="text-gray-600">{t('app.initialization.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <ErrorBoundary>
        <AuthProvider>
          <BillingProvider>
            <ErrorBoundary>
              <TooltipProvider>
                <Toaster />
                <Sonner />

              {/* 语言偏好对话框 */}
              <LanguagePreferenceDialog open={showLanguagePreference} />

              {/* 全屏布局 - 去除多余层级 */}
              <div className="h-screen overflow-hidden chrome-extension-container">
                <ErrorBoundary
                  fallback={
                    <div className="h-screen flex items-center justify-center p-4">
                      <div className="text-center">
                        <h2 className="text-xl font-semibold text-gray-900 mb-2">
                          {t('app.error.loadFailed')}
                        </h2>
                        <p className="text-gray-600 mb-4">
                          {t('app.error.retryMessage')}
                        </p>
                        <button
                          onClick={() => window.location.reload()}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                        >
                          {t('common.refresh')}
                        </button>
                      </div>
                    </div>
                  }
                >
                  <Sidebar
                    currentTab={appState.currentTab}
                    setCurrentTab={handleTabChange}
                    isAnalyzing={appState.isAnalyzing}
                    analysisResult={appState.analysisResult}
                    selectedVideoId={appState.selectedVideoId}
                    selectedAnalysisId={appState.selectedAnalysisId}
                    analysisVideoUrl={appState.analysisVideoUrl}
                    analysisSourcePlatform={appState.analysisSourcePlatform}
                    selectedScriptId={appState.selectedScriptId}
                    onViewVideoReport={handleViewVideoReport}
                    onGoAnalyze={handleGoAnalyze}
                    onViewScript={handleViewScript}
                    refreshKey={appState.refreshKey}
                    subAction={appState.subAction}
                  />
                  <GlobalDialogs onNavigateTo={handleTabChange} />
                </ErrorBoundary>
              </div>
              </TooltipProvider>
            </ErrorBoundary>
          </BillingProvider>
        </AuthProvider>
      </ErrorBoundary>
    </QueryClientProvider>
  );
};

export default App;
