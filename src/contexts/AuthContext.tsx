import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { getStoredAuth, saveAuth, clearStoredAuth, StoredAuthPayload } from '@/services/authStorage';

export interface AuthUser {
  userName: string;
  email: string;
  avatar?: string;
}

export interface AuthContextType {
  isAuthenticated: boolean;
  user: AuthUser | null;
  balance: number | null;
  isLoading: boolean;
  login: (payload: StoredAuthPayload) => void;
  logout: () => void;
  showLoginModal: boolean;
  setShowLoginModal: (show: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const fetchInitialData = useCallback(async () => {
    const stored = getStoredAuth();
    if (stored?.accessToken) {
      setUser({
        userName: stored.userName || '',
        email: stored.userEmail || '',
        avatar: stored.avatar,
      });
    } else {
      setUser(null);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const login = useCallback((payload: StoredAuthPayload) => {
    saveAuth(payload);
    setUser({
      userName: payload.userName || '',
      email: payload.userEmail || '',
      avatar: payload.avatar,
    });
    setShowLoginModal(false);
  }, []);

  const logout = useCallback(() => {
    clearStoredAuth();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!user,
        user,
        balance: null,
        isLoading,
        login,
        logout,
        showLoginModal,
        setShowLoginModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
