import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { getStoredAuth, saveAuth, clearStoredAuth, StoredAuthPayload } from '@/services/authStorage';

export interface AuthUser {
  userName: string;
  email: string;
  avatar?: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: AuthUser | null;
  isLoading: boolean;
  login: (payload: StoredAuthPayload) => void;
  logout: () => void;
  showLoginModal: boolean;
  setShowLoginModal: (show: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    const stored = getStoredAuth();
    if (stored?.accessToken) {
      setUser({
        userName: stored.userName || '',
        email: stored.userEmail || '',
        avatar: stored.avatar,
      });
    }
    setIsLoading(false);
  }, []);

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

export const useAuth = (): AuthContextType => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
