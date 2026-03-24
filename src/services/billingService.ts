import { fetchBackend } from '@/config/httpClient';

export interface CreditsAccount {
  id: number;
  accountType: string;
  balance: number;
}

export interface CreditsTransaction {
  id: number;
  operationSourceName?: string;
  costType?: string;
  amount: number;
  balance: number;
  createTime?: string; // or whichever date field backend uses
}

export interface PayOrder {
  id: number;
  payType: string;
  amount: number;
  currencyCode: string;
  payStatus: string;
  createTime?: string;
}

export const billingService = {
  async getCurrentBalance(): Promise<number | null> {
    try {
      const data = await fetchBackend<CreditsAccount>('/plan/credits/account/detail');
      return data?.balance ?? null;
    } catch (e) {
      console.error('Failed to get balance:', e);
      return null;
    }
  },

  async consumeCredits(payload: {
    costPriceCode: 'MAIN_VIDEO_ANALYSIS' | 'MAIN_SCRIPT_IMITATION' | 'MAIN_DEPTH_CHAT_INQUIRY' | 'PROHIBITED_WORDS_INSPECT';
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
          costSourceId: 0
        }),
      });
      return true;
    } catch (e) {
      console.error('Failed to consume credits:', e);
      return false;
    }
  },

  async getCreditsHistory(current = 1, size = 20): Promise<CreditsTransaction[]> {
    try {
      const data = await fetchBackend<{records: CreditsTransaction[]}>(`/user/credits/transaction/page?current=${current}&size=${size}`);
      return data?.records || [];
    } catch (e) {
      console.warn('Failed to fetch credit history:', e);
      return [];
    }
  },

  async getPaymentOrders(current = 1, size = 20): Promise<PayOrder[]> {
    try {
      const data = await fetchBackend<{records: PayOrder[]}>(`/user/pay/order/page?current=${current}&size=${size}`);
      return data?.records || [];
    } catch (e) {
      console.warn('Failed to fetch payment orders:', e);
      return [];
    }
  }
};