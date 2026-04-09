import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import { billingService, isDevBillingBypass, type BalanceInfo } from '@/services/billingService';
import { type CreditEvent, CREDITS_MAP, CREDIT_EVENT_LABELS } from '@/config/credits';
import { useAuth } from './AuthContext';
import { InsufficientCreditsDialog } from '@/components/InsufficientCreditsDialog';

interface InsufficientState {
  open: boolean;
  required: number;
  event: CreditEvent | null;
  eventLabel: string;
}

interface BillingContextType {
  giftBalance: number | null;
  rechargeBalance: number | null;
  totalBalance: number | null;
  planRoleName: string | null;
  expirationTime: string | null;
  isLoading: boolean;
  refreshBalance: (force?: boolean) => Promise<void>;
  ensureCredits: (event: CreditEvent) => boolean;
  charge: (event: CreditEvent, payload?: { operationSourceName?: string }) => Promise<boolean>;
  insufficientState: InsufficientState;
  closeInsufficientDialog: () => void;
}

const BillingContext = createContext<BillingContextType | undefined>(undefined);

export const BillingProvider = ({ children }: { children: ReactNode }) => {
  const { isAuthenticated } = useAuth();
  const [balanceInfo, setBalanceInfo] = useState<BalanceInfo | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [insufficientState, setInsufficientState] = useState<InsufficientState>({
    open: false,
    required: 0,
    event: null,
    eventLabel: '',
  });

  const refreshBalance = useCallback(async (force = false) => {
    if (!isAuthenticated) return;
    setIsLoading(true);
    try {
      const info = await billingService.getCurrentBalance(force);
      if (info) setBalanceInfo(info);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated]);

  // Fetch balance on auth change
  useEffect(() => {
    if (isAuthenticated) {
      refreshBalance(true);
    } else {
      setBalanceInfo(null);
    }
  }, [isAuthenticated, refreshBalance]);

  const ensureCredits = useCallback((event: CreditEvent): boolean => {
    // Whitelisted test accounts on localhost bypass the credit pre-check entirely.
    if (isDevBillingBypass()) return true;

    const cost = CREDITS_MAP[event];
    const total = balanceInfo?.totalBalance ?? 0;

    if (total < cost) {
      setInsufficientState({
        open: true,
        required: cost,
        event,
        eventLabel: CREDIT_EVENT_LABELS[event],
      });
      return false;
    }
    return true;
  }, [balanceInfo]);

  const charge = useCallback(async (event: CreditEvent, payload?: { operationSourceName?: string }): Promise<boolean> => {
    const success = await billingService.charge(event, payload);
    if (success) {
      // Refresh balance after charge
      await refreshBalance(true);
    }
    return success;
  }, [refreshBalance]);

  const closeInsufficientDialog = useCallback(() => {
    setInsufficientState(prev => ({ ...prev, open: false }));
  }, []);

  return (
    <BillingContext.Provider
      value={{
        giftBalance: balanceInfo?.giftBalance ?? null,
        rechargeBalance: balanceInfo?.rechargeBalance ?? null,
        totalBalance: balanceInfo?.totalBalance ?? null,
        planRoleName: balanceInfo?.planRoleName ?? null,
        expirationTime: balanceInfo?.expirationTime ?? null,
        isLoading,
        refreshBalance,
        ensureCredits,
        charge,
        insufficientState,
        closeInsufficientDialog,
      }}
    >
      {children}
      <InsufficientCreditsDialog
        open={insufficientState.open}
        onClose={closeInsufficientDialog}
        required={insufficientState.required}
        balance={balanceInfo?.totalBalance ?? 0}
        event={insufficientState.event}
        eventLabel={insufficientState.eventLabel}
        giftBalance={balanceInfo?.giftBalance ?? 0}
        rechargeBalance={balanceInfo?.rechargeBalance ?? 0}
      />
    </BillingContext.Provider>
  );
};

export const useBilling = () => {
  const context = useContext(BillingContext);
  if (context === undefined) {
    throw new Error('useBilling must be used within a BillingProvider');
  }
  return context;
};
