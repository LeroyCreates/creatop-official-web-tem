import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { getStoredAuth, saveAuth, clearStoredAuth, StoredAuthPayload } from '@/services/authStorage';
import { billingService } from '@/services/billingService';
import { InsufficientCreditsDialog } from '@/components/InsufficientCreditsDialog';

export interface AuthUser {
  userName: string;
  email: string;
  avatar?: string;
}

interface AuthContextType {
  isAuthenticated: boolean;
  user: AuthUser | null;
  isLoading: boolean;
  balance: number | null;
  login: (payload: StoredAuthPayload) => void;
  logout: () => void;
  refreshBalance: () => Promise<void>;
  showLoginModal: boolean;
  setShowLoginModal: (show: boolean) => void;
  requireCredits: (amount: number) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [balance, setBalance] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showLoginModal, setShowLoginModal] = useState(false);

  // Insufficient credits dialog state
  const [insufficientCreditsOpen, setInsufficientCreditsOpen] = useState(false);
  const [requiredCredits, setRequiredCredits] = useState(1);

  const fetchInitialData = useCallback(async () => {
    const stored = getStoredAuth();
    if (stored?.accessToken) {
      setUser({
        userName: stored.userName || '',
        email: stored.userEmail || '',
        avatar: stored.avatar,
      });
      const bal = await billingService.getCurrentBalance();
      setBalance(bal);
    } else {
      setUser(null);
      setBalance(null);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  const login = useCallback(async (payload: StoredAuthPayload) => {
    saveAuth(payload);
    setUser({
      userName: payload.userName || '',
      email: payload.userEmail || '',
      avatar: payload.avatar,
    });
    const bal = await billingService.getCurrentBalance();
    setBalance(bal);
    setShowLoginModal(false);
  }, []);

  const logout = useCallback(() => {
    clearStoredAuth();
    setUser(null);
    setBalance(null);
  }, []);

  const refreshBalance = useCallback(async () => {
    if (user) {
      const bal = await billingService.getCurrentBalance();
      setBalance(bal);
    }
  }, [user]);

  const requireCredits = useCallback((amount: number): boolean => {
    if (balance === null || balance < amount) {
      setRequiredCredits(amount);
      setInsufficientCreditsOpen(true);
      return false; // Tells the caller to abort
    }
    return true; // sufficient
  }, [balance]);

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: !!user,
        user,
        isLoading,
        balance,
        login,
        logout,
        refreshBalance,
        showLoginModal,
        setShowLoginModal,
        requireCredits,
      }}
    >
      {children}
      <InsufficientCreditsDialog 
        open={insufficientCreditsOpen} 
        onClose={() => setInsufficientCreditsOpen(false)}
        required={requiredCredits}
        balance={balance || 0}
      />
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
