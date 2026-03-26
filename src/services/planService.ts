import { fetchBackend } from '@/config/httpClient';

export interface PlanProduct {
  id: number | string;
  planRoleId: number | string;
  planName: string;
  planType: string;
  price: number;
  discountPrice: number;
  planDuration: number;
  basicPrivileges: string;
  advancedPrivileges: string;
  language: string;
  sort: number;
}

export interface PlanProductQuery {
  planType?: string;
  language?: string;
  [key: string]: any;
}

export const PLAN_IDS = {
  free: '1960981454309691394',
  standard: '1968936530378625026',
  professional: '1968936928023810049',
  enterprise: '1968937431281569793'
} as const;

export interface CreditPack {
  id: number | string;
  planRoleId: number | string;
  rechargeAmount: number;
  rewardsAmount: number;
  status: number;
}

export const planService = {
  /**
   * Get available credit recharge packs
   */
  async getCreditPacks(): Promise<CreditPack[]> {
    try {
      const response = await fetchBackend<{ records: CreditPack[] }>(
        '/plan/planCredits/list',
        { method: 'GET' }
      );
      const packs = response?.records || [];
      return packs.filter(p => p.status === 1);
    } catch (error) {
      console.error('[PlanService] Error fetching credit packs:', error);
      return [];
    }
  },

  async getPlans(
    query: PlanProductQuery = {},
    pageQuery: { current?: number; size?: number; ascs?: string; descs?: string } = {}
  ): Promise<PlanProduct[]> {
    try {
      const language = query.language || 'en';
      const current = pageQuery.current || 1;
      const size = pageQuery.size || 10;

      const params = new URLSearchParams();
      params.append('current', String(current));
      params.append('size', String(size));
      if (pageQuery.ascs) params.append('ascs', pageQuery.ascs);
      if (pageQuery.descs) params.append('descs', pageQuery.descs);

      const qs = params.toString();
      
      const response = await fetchBackend<{ records: PlanProduct[] }>(
        `/plan/product/page?${qs}`,
        {
          method: 'POST',
          body: JSON.stringify({ ...query, language }),
        }
      );

      let plans = response?.records || [];
      // Sort plans by sort field
      plans.sort((a, b) => (a.sort || 0) - (b.sort || 0));
      return plans;
    } catch (error) {
      console.error('[PlanService] Error fetching plans:', error);
      return [];
    }
  }
};
