import { fetchBackend } from '@/config/httpClient';
import { type CreditEvent, CREDITS_MAP, CREDIT_CODE_MAP } from '@/config/credits';

// ─── Types (aligned with real API schemas) ───

/** Single credits account (Recharge or Bonus) */
export interface TCreditsAccount {
  id: number;
  accountType: 'Recharge' | 'Bonus';
  balance: number;
}

/** Response from GET /plan/credits/account/detail */
export interface TCreditsAccountVO {
  creditsAccounts: TCreditsAccount[];
  planRoleName: 'Free' | 'Standard' | 'Professional' | 'Enterprise';
  expirationTime: string | null;
}

/** Parsed balance info for UI consumption */
export interface BalanceInfo {
  giftBalance: number;       // Bonus account
  rechargeBalance: number;   // Recharge account
  totalBalance: number;      // Sum
  planRoleName: string;
  expirationTime: string | null;
}

/** Response from GET /plan/credits/cost/detail-by-code */
export interface TCreditsUnitCost {
  id: number;
  costCode: string;
  costName: string;
  costType: string;
  price: number;
  costQuantity: number;
  costUnit: string;
  discountPrice: number;
  firstPrice: number;
  firstDiscountPrice: number;
}

/** Transaction record */
export interface CreditsTransaction {
  id: number;
  accountId?: number;
  operationSourceId?: number;
  operationSourceName?: string;
  costSourceId?: number;
  costId?: number;
  costType?: string;
  amount: number;
  balance: number;
  currentPlanRoleId?: number;
  payType?: string;
  payOrderId?: number;
  settlementType?: string;
  createTime?: string;
}

/** Payment order record */
export interface PayOrder {
  id: number;
  payType: string;
  amount: number;
  currencyCode: string;
  payStatus: string;
  createTime?: string;
}

export interface EnsureCreditsResult {
  sufficient: boolean;
  cost: number;
  balance: BalanceInfo;
}

// ─── Dev Billing Bypass ───
// Bypass credit charging ONLY when:
//   - running on localhost (test environment), AND
//   - logged in with a whitelisted internal test account email.
// Any other environment (including production) always charges credits normally.
const BILLING_BYPASS_EMAILS = new Set<string>([
  'leroyoverstep@gmail.com',
]);

function getLoggedInEmail(): string | null {
  try {
    const raw = localStorage.getItem('creatopAuth');
    if (!raw) return null;
    const auth = JSON.parse(raw);
    const email = typeof auth?.userEmail === 'string' ? auth.userEmail.trim().toLowerCase() : '';
    return email || null;
  } catch {
    return null;
  }
}

export function isDevBillingBypass(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    if (window.location.hostname !== 'localhost') return false;

    const email = getLoggedInEmail();
    return !!email && BILLING_BYPASS_EMAILS.has(email);
  } catch {
    return false;
  }
}

// ─── Cache & Rate Limiting ───

const BALANCE_CACHE_TTL_MS = 15_000;
const RATE_LIMIT_WINDOW_MS = 2 * 60 * 1000;
const RATE_LIMIT_MAX = 3;
const DEBOUNCE_MS = 1_000;

let cachedBalance: BalanceInfo | null = null;
let cacheTimestamp = 0;
let requestTimestamps: number[] = [];
let debounceTimer: ReturnType<typeof setTimeout> | null = null;

function isCacheValid(): boolean {
  return cachedBalance !== null && Date.now() - cacheTimestamp < BALANCE_CACHE_TTL_MS;
}

function isRateLimited(): boolean {
  const now = Date.now();
  requestTimestamps = requestTimestamps.filter(t => now - t < RATE_LIMIT_WINDOW_MS);
  return requestTimestamps.length >= RATE_LIMIT_MAX;
}

function recordRequest(): void {
  requestTimestamps.push(Date.now());
}

/**
 * Parse the real API response (TCreditsAccountVO) into BalanceInfo.
 * The API returns creditsAccounts array with accountType: "Recharge" | "Bonus"
 */
/** Safely convert API value (could be string or number) to number */
function toNum(val: unknown): number {
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const n = parseFloat(val);
    return Number.isNaN(n) ? 0 : n;
  }
  return 0;
}

function parseBalanceResponse(data: TCreditsAccountVO): BalanceInfo {
  let giftBalance = 0;
  let rechargeBalance = 0;

  if (data.creditsAccounts && Array.isArray(data.creditsAccounts)) {
    for (const account of data.creditsAccounts) {
      const bal = toNum(account.balance);
      if (account.accountType === 'Bonus') {
        giftBalance += bal;
      } else if (account.accountType === 'Recharge') {
        rechargeBalance += bal;
      }
    }
  }

  return {
    giftBalance,
    rechargeBalance,
    totalBalance: giftBalance + rechargeBalance,
    planRoleName: data.planRoleName || 'Free',
    expirationTime: data.expirationTime || null,
  };
}

// ─── Service ───

export const billingService = {
  /**
   * Get current balance with caching and rate limiting.
   * Calls GET /plan/credits/account/detail
   */
  async getCurrentBalance(force = false): Promise<BalanceInfo | null> {
    if (!force && isCacheValid()) return cachedBalance;
    if (!force && isRateLimited()) {
      console.warn('[BillingService] Rate limited, returning cached balance');
      return cachedBalance;
    }

    try {
      recordRequest();
      const data = await fetchBackend<TCreditsAccountVO>('/plan/credits/account/detail');
      if (!data) return cachedBalance;

      cachedBalance = parseBalanceResponse(data);
      cacheTimestamp = Date.now();
      return cachedBalance;
    } catch (e) {
      console.error('[BillingService] Failed to get balance:', e);
      return cachedBalance;
    }
  },

  /** Get total balance as a simple number (backward compat) */
  async getBalance(force = false): Promise<number | null> {
    const info = await this.getCurrentBalance(force);
    return info?.totalBalance ?? null;
  },

  /** Debounced balance refresh */
  refreshBalanceDebounced(): Promise<BalanceInfo | null> {
    return new Promise((resolve) => {
      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(async () => {
        const result = await this.getCurrentBalance(true);
        resolve(result);
      }, DEBOUNCE_MS);
    });
  },

  /**
   * Check if user has sufficient credits for an operation.
   * Uses local CREDITS_MAP as fallback, tries backend /plan/credits/cost/detail-by-code first.
   */
  async ensureCredits(event: CreditEvent, requiredOverride?: number): Promise<EnsureCreditsResult> {
    const cost = requiredOverride ?? CREDITS_MAP[event];
    const balance = await this.getCurrentBalance();
    const fallbackBalance: BalanceInfo = balance ?? {
      giftBalance: 0, rechargeBalance: 0, totalBalance: 0,
      planRoleName: 'Free', expirationTime: null,
    };

    return {
      sufficient: fallbackBalance.totalBalance >= cost,
      cost,
      balance: fallbackBalance,
    };
  },

  /**
   * Charge credits for an operation.
   * POST /user/credits/transaction/addConsume with CreditsConsumeDTO
   */
  async charge(event: CreditEvent, payload?: {
    operationSourceName?: string;
    operationSourceId?: number;
    costSourceId?: number;
  }): Promise<boolean> {
    const costPriceCode = CREDIT_CODE_MAP[event];
    try {
      await fetchBackend('/user/credits/transaction/addConsume', {
        method: 'POST',
        body: JSON.stringify({
          consumeType: 'consume',
          calcQuantity: 1,
          calcCount: 1,
          costPriceCode,
          operationSourceName: payload?.operationSourceName || 'Web Workspace',
          operationSourceId: payload?.operationSourceId || 0,
          costSourceId: payload?.costSourceId || 0,
        }),
      });
      // Invalidate cache after charge
      cacheTimestamp = 0;
      return true;
    } catch (e) {
      console.error('[BillingService] Failed to charge credits:', e);
      return false;
    }
  },

  /**
   * Fetch dynamic credit cost from backend.
   * GET /plan/credits/cost/detail-by-code?code=XXX
   * Falls back to local CREDITS_MAP.
   */
  async getCreditCost(event: CreditEvent): Promise<number> {
    const costCode = CREDIT_CODE_MAP[event];
    try {
      const data = await fetchBackend<TCreditsUnitCost>(
        `/plan/credits/cost/detail-by-code?code=${costCode}`
      );
      if (data?.price != null) {
        return data.discountPrice ?? data.price;
      }
      return CREDITS_MAP[event];
    } catch {
      return CREDITS_MAP[event];
    }
  },

  /** Legacy consume with explicit params */
  async consumeCredits(payload: {
    costPriceCode: string;
    operationSourceName?: string;
    calcQuantity?: number;
    calcCount?: number;
  }): Promise<boolean> {
    try {
      await fetchBackend('/user/credits/transaction/addConsume', {
        method: 'POST',
        body: JSON.stringify({
          consumeType: 'consume',
          calcQuantity: payload.calcQuantity || 1,
          calcCount: payload.calcCount || 1,
          costPriceCode: payload.costPriceCode,
          operationSourceName: payload.operationSourceName || 'Web Workspace',
          operationSourceId: 0,
          costSourceId: 0,
        }),
      });
      cacheTimestamp = 0;
      return true;
    } catch (e) {
      console.error('[BillingService] Failed to consume credits:', e);
      return false;
    }
  },

  /** GET /user/credits/transaction/page */
  async getCreditsHistory(current = 1, size = 20): Promise<CreditsTransaction[]> {
    try {
      const data = await fetchBackend<{ records: CreditsTransaction[] }>(
        `/user/credits/transaction/page?current=${current}&size=${size}`
      );
      return data?.records || [];
    } catch (e) {
      console.warn('[BillingService] Failed to fetch credit history:', e);
      return [];
    }
  },

  /** GET /user/pay/order/page */
  async getPaymentOrders(current = 1, size = 20): Promise<PayOrder[]> {
    try {
      const data = await fetchBackend<{ records: PayOrder[] }>(
        `/user/pay/order/page?current=${current}&size=${size}`
      );
      return data?.records || [];
    } catch (e) {
      console.warn('[BillingService] Failed to fetch payment orders:', e);
      return [];
    }
  },

  /** Synchronous cached balance access */
  getCachedBalance(): BalanceInfo | null {
    return cachedBalance;
  },

  /** Invalidate cache */
  invalidateCache(): void {
    cacheTimestamp = 0;
    cachedBalance = null;
  },
};
