/**
 * Referral & Points Service
 * Handles all API calls for the invite/points system.
 * Backend endpoints follow Creatop's Blade API style.
 */

import { fetchBackend } from '@/config/httpClient';

// ==================== TYPES ====================

export interface ReferralCode {
  referralCode: string;
  shareUrl: string;
}

export interface PointsBalance {
  balance: number;
  totalEarned: number;
  totalSpent: number;
  frozen: number;
  featuredToolUses: number;
}

export interface PointsTransaction {
  id: number;
  userId: number;
  type: 'EARN' | 'SPEND' | 'REVOKE';
  amount: number;
  source: string;
  referenceId: string;
  description: string;
  balanceAfter: number;
  createdAt: string;
}

export interface ReferralRecord {
  id: number;
  refereeName: string;
  refereeEmail: string;
  refereeAvatar?: string;
  status: 'PENDING' | 'REGISTERED' | 'ACTIVATED' | 'FRAUD';
  registeredAt: string;
  activatedAt: string | null;
  pointsEarned: number;
}

export interface DashboardSummary {
  totalInvited: number;
  totalActivated: number;
  totalPending: number;
  totalPointsEarned: number;
  currentBalance: number;
  featuredToolUses: number;
}

export interface DashboardData {
  summary: DashboardSummary;
  referrals: ReferralRecord[];
}

// ==================== API CALLS ====================

/** Get or generate the user's referral code + share URL */
export async function getReferralCode(): Promise<ReferralCode> {
  return fetchBackend<ReferralCode>('/referral/code');
}

/** Get points balance summary */
export async function getPointsBalance(): Promise<PointsBalance> {
  return fetchBackend<PointsBalance>('/referral/points/balance');
}

/** Get points transaction history */
export async function getPointsTransactions(page = 1, size = 20): Promise<{
  records: PointsTransaction[];
  total: number;
}> {
  return fetchBackend(`/referral/points/transactions?page=${page}&size=${size}`);
}

/** Get full referral dashboard data */
export async function getReferralDashboard(): Promise<DashboardData> {
  return fetchBackend<DashboardData>('/referral/dashboard');
}

/** Spend points on Featured Tool */
export async function spendPoints(amount: number, source = 'featured_tool'): Promise<{
  transaction: PointsTransaction;
  message: string;
}> {
  return fetchBackend('/referral/points/spend', {
    method: 'POST',
    body: JSON.stringify({ amount, source }),
  });
}

// ==================== SHARE HELPERS ====================

const DEFAULT_SHARE_TEXT = "I found this amazing AI tool for e-commerce! Sign up with my link and we both get free credits:";

export function getWhatsAppShareUrl(shareUrl: string, text?: string): string {
  const msg = encodeURIComponent(`${text || DEFAULT_SHARE_TEXT} ${shareUrl}`);
  return `https://wa.me/?text=${msg}`;
}

export function getTwitterShareUrl(shareUrl: string): string {
  const msg = encodeURIComponent(
    `Just discovered @Creatop_AI - AI tools for TikTok Shop, Amazon & Shopify sellers. Use my link and we both earn credits! ${shareUrl}`
  );
  return `https://twitter.com/intent/tweet?text=${msg}`;
}

export function getTelegramShareUrl(shareUrl: string): string {
  return `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(DEFAULT_SHARE_TEXT)}`;
}

export function getEmailShareUrl(shareUrl: string): string {
  const subject = encodeURIComponent('Try Creatop AI - Free credits for both of us!');
  const body = encodeURIComponent(
    `Hey!\n\nI've been using Creatop for my e-commerce business and it's been great. If you sign up with my link, you'll get 300 points + a free Featured Tool use, and I'll earn points too!\n\n${shareUrl}\n\nCheck it out!`
  );
  return `mailto:?subject=${subject}&body=${body}`;
}