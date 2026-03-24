import { fetchBackend } from '@/config/httpClient';

export interface CreatePaymentOrderRequest {
  requestId: string | number;
  requestType: 'plan';
  successUrl: string;
  cancelUrl: string;
  paymentEntrance?: string;
  [key: string]: any;
}

export interface PaymentOrder {
  id: number;
  payType: string;
  payId: string;
  subscribeId: string;
  currencyCode: string;
  amount: number;
  payStatus: string;
  billingCountry: string;
  billingState: string;
  paymentCountry: string;
}

export const paymentService = {
  async getPaymentOrderDetail(orderId: string): Promise<PaymentOrder> {
    try {
      console.log(`[PaymentService] Fetching payment order detail: ${orderId}`);
      return await fetchBackend<PaymentOrder>(`/user/pay/order/detail?id=${orderId}`);
    } catch (error) {
      console.error('[PaymentService] Error fetching payment order:', error);
      throw error;
    }
  },

  async createPaymentOrder(request: CreatePaymentOrderRequest): Promise<string> {
    try {
      console.log('[PaymentService] Creating payment order:', request);

      let requestIdValue: number | string;
      const requestIdStr = String(request.requestId);
      if (!/^\d+$/.test(requestIdStr)) {
        throw new Error(`Invalid requestId format: ${request.requestId}`);
      }
      
      const requestIdNum = Number(requestIdStr);
      const MAX_SAFE_INTEGER = 9007199254740991; // 2^53 - 1
      
      if (requestIdNum <= MAX_SAFE_INTEGER && Number.isSafeInteger(requestIdNum)) {
        requestIdValue = requestIdNum;
      } else {
        requestIdValue = requestIdStr;
      }

      const requestBody = {
        requestId: requestIdValue,
        requestType: request.requestType,
        successUrl: request.successUrl,
        cancelUrl: request.cancelUrl,
        paymentEntrance: request.paymentEntrance || 'web',
      };

      const sessionUrl = await fetchBackend<string>('/user/pay/order/stripe/create-subscribe', {
        method: 'POST',
        body: JSON.stringify(requestBody),
      });

      if (!sessionUrl || typeof sessionUrl !== 'string') {
        throw new Error('Invalid session URL in response');
      }

      console.log('[PaymentService] Payment order created successfully, sessionUrl:', sessionUrl);
      return sessionUrl;
    } catch (error) {
      console.error('[PaymentService] Error creating payment order:', error);
      throw error;
    }
  },

  openStripeCheckout(sessionUrl: string): void {
    try {
      window.location.href = sessionUrl;
    } catch (error) {
      console.error('[PaymentService] Error opening Stripe checkout:', error);
      throw error;
    }
  },

  /**
   * Poll payment order status until completed, failed, or timeout.
   * Matches extension's paymentMonitor behavior.
   */
  async pollPaymentStatus(
    orderId: string,
    intervalMs = 3000,
    timeoutMs = 300000
  ): Promise<{ status: 'completed' | 'failed' | 'cancelled' | 'timeout' }> {
    const start = Date.now();

    while (Date.now() - start < timeoutMs) {
      try {
        const order = await this.getPaymentOrderDetail(orderId);
        const status = order?.payStatus?.toLowerCase();

        if (['completed', 'paid', 'succeeded', 'success'].includes(status)) {
          console.log('[PaymentService] Payment confirmed:', orderId);
          return { status: 'completed' };
        }

        if (['failed', 'cancelled', 'expired', 'refunded'].includes(status)) {
          console.log('[PaymentService] Payment failed/cancelled:', orderId, status);
          return { status: status === 'cancelled' ? 'cancelled' : 'failed' };
        }
      } catch (error) {
        console.warn('[PaymentService] Poll error (will retry):', error);
      }

      await new Promise(r => setTimeout(r, intervalMs));
    }

    console.warn('[PaymentService] Payment polling timed out:', orderId);
    return { status: 'timeout' };
  },
};