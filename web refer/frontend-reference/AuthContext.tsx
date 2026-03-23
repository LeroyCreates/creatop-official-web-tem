import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { GoogleUserInfo } from '@/services/googleAuthService';
import { AuthService } from '@/services/authService';
import { billingService } from '@/services/billingService';

// 认证状态接口
export interface AuthState {
  isAuthenticated: boolean;
  user: GoogleUserInfo | null;
  isLoading: boolean;
  balance: number | null;
}

// 认证上下文接口
interface AuthContextType extends AuthState {
  login: (userInfo: GoogleUserInfo) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;
  updateBalance: (balance: number | null) => void;
  refreshUser: () => Promise<void>;
  showLoginModal: boolean;
  setShowLoginModal: (show: boolean) => void;
}

// 创建认证上下文
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// AuthProvider组件属性
interface AuthProviderProps {
  children: ReactNode;
}

// AuthProvider组件
export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>({
    isAuthenticated: false,
    user: null,
    isLoading: true, // 初始时设为loading，等待检查认证状态
    balance: null,
  });

  const [showLoginModal, setShowLoginModal] = useState(false);

  // 初始化时检查认证状态
  useEffect(() => {
    const checkInitialAuth = async () => {
      try {
        const { isAuthenticated, user } = await AuthService.checkAuth();
        let balance: number | null = null;
        if (isAuthenticated) {
          try {
            balance = await billingService.getCurrentBalance(true);
          } catch (error) {
            console.warn('初始余额获取失败:', error);
            balance = null;
          }
        }
        setAuthState({
          isAuthenticated,
          user,
          isLoading: false,
          balance,
        });
      } catch (error) {
        console.error('初始认证检查失败:', error);
        setAuthState({
          isAuthenticated: false,
          user: null,
          isLoading: false,
          balance: null,
        });
      }
    };

    checkInitialAuth();
  }, []);

  const login = (userInfo: GoogleUserInfo) => {
    setAuthState((prev) => ({
      isAuthenticated: true,
      user: userInfo,
      isLoading: true,
      balance: prev.balance,
    }));

    void billingService
      .getCurrentBalance(true)
      .then((balance) => {
        setAuthState({
          isAuthenticated: true,
          user: userInfo,
          isLoading: false,
          balance,
        });
      })
      .catch(() => {
        setAuthState({
          isAuthenticated: true,
          user: userInfo,
          isLoading: false,
          balance: null,
        });
      });
  };

  const logout = async () => {
    try {
      await AuthService.logout();
      setAuthState({
        isAuthenticated: false,
        user: null,
        isLoading: false,
        balance: null,
      });
    } catch (error) {
      console.error('退出登录错误:', error);
      // 即使退出失败，也清除本地状态
      setAuthState({
        isAuthenticated: false,
        user: null,
        isLoading: false,
        balance: null,
      });
    }
  };

  const setLoading = (loading: boolean) => {
    setAuthState((prev) => ({
      ...prev,
      isLoading: loading,
    }));
  };

  const updateBalance = (balance: number | null) => {
    setAuthState((prev) => ({
      ...prev,
      balance,
    }));
  };

  const refreshUser = async () => {
    try {
      console.log('[AuthContext] 🔄 刷新用户信息');
      const updatedUser = await AuthService.refreshUserInfo();
      if (updatedUser) {
        setAuthState((prev) => ({
          ...prev,
          user: updatedUser,
        }));
        console.log('[AuthContext] ✅ 用户信息已更新');
      }
    } catch (error) {
      console.error('[AuthContext] ❌ 刷新用户信息失败:', error);
      // 失败时不更新状态，不影响其他功能
    }
  };

  const contextValue: AuthContextType = {
    ...authState,
    login,
    logout,
    setLoading,
    updateBalance,
    refreshUser,
    showLoginModal,
    setShowLoginModal,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
};

// 使用认证上下文的hook
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};

// 导出默认的AuthContext
export default AuthContext;
