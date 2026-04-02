import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useBilling } from "@/contexts/BillingContext";
import { useLanguage, type Language } from "@/contexts/LanguageContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { format } from "date-fns";
import {
  CreditCard, Globe, Bell, Info, LogOut, ChevronDown, ChevronRight,
  ExternalLink, Loader2, TrendingUp, TrendingDown, Gift, Wallet,
  Crown, Clock, AlertTriangle, Zap, HelpCircle, MessageSquare,
  Shield, Sparkles, CircleHelp,
} from "lucide-react";
import { billingService, type CreditsTransaction, type PayOrder } from "@/services/billingService";
import { planService, type PlanProduct, type CreditPack } from "@/services/planService";
import { paymentService } from "@/services/paymentService";
import { useToast } from "@/hooks/use-toast";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";

/* ── Helpers ── */
function fmtCredits(val: number | null | undefined): string {
  if (val == null) return '0';
  const n = Number(val);
  if (Number.isNaN(n)) return '0';
  return Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function fmtPrice(val: number | string | null | undefined): string {
  if (val == null) return '0.00';
  const n = typeof val === 'string' ? parseFloat(val) : val;
  if (Number.isNaN(n) || n < 0) return 'Custom';
  return n.toFixed(2);
}

function isIncome(tx: CreditsTransaction): boolean {
  const st = tx.settlementType?.toLowerCase();
  if (st === '消费' || st === 'consume' || st === 'deduct') return false;
  if (st === '充值' || st === 'recharge' || st === '退款' || st === 'refund') return true;
  const name = (tx.operationSourceName || '').toLowerCase();
  if (name.includes('赠') || name.includes('gift') || name.includes('充值') || name.includes('recharge') || name.includes('bonus')) return true;
  return false;
}

function isRealPlan(p: PlanProduct): boolean {
  const name = (p.planName || '').toLowerCase();
  return !name.includes('test') && !name.includes('测试');
}

/** Translate plan names and privileges when backend returns Chinese but UI is English */
const PLAN_NAME_MAP: Record<string, string> = {
  '免费套餐': 'Free Plan',
  '标准套餐': 'Standard',
  '专业套餐': 'Professional',
  '企业套餐': 'Enterprise',
};

const PRIVILEGE_TRANSLATIONS: [RegExp, string][] = [
  [/智能视频分析/g, 'Smart Video Analysis'],
  [/次\/月/g, 'times/month'],
  [/视频与音乐下载/g, 'Video & Music Download'],
  [/个素材库存储额度/g, ' Library Storage Slots'],
  [/数据查看与导出/g, 'Data View & Export'],
  [/AI脚本生成/g, 'AI Script Generation'],
  [/违禁词检测/g, 'Banned Words Detection'],
  [/Excel数据导出/g, 'Excel Data Export'],
  [/脚本分享功能/g, 'Script Sharing'],
  [/无限制视频分析/g, 'Unlimited Video Analysis'],
  [/私有化部署选项/g, 'Private Deployment Options'],
  [/专属客服支持/g, 'Dedicated Customer Support'],
];

function translatePlan(p: PlanProduct, lang: Language): PlanProduct {
  if (lang === 'zh-CN') return p;
  const planName = PLAN_NAME_MAP[p.planName] || p.planName;
  let basic = p.basicPrivileges || '';
  let advanced = p.advancedPrivileges || '';
  for (const [regex, replacement] of PRIVILEGE_TRANSLATIONS) {
    basic = basic.replace(regex, replacement);
    advanced = advanced.replace(regex, replacement);
  }
  return { ...p, planName, basicPrivileges: basic, advancedPrivileges: advanced };
}

const LANGUAGES: Record<Language, string> = {
  "zh-CN": "简体中文", en: "English", id: "Bahasa Indonesia",
  fr: "Français", ja: "日本語", es: "Español",
  de: "Deutsch", pt: "Português", ru: "Русский", ar: "العربية",
};

/** Settings page i18n texts */
const SETTINGS_I18N: Record<string, Record<string, string>> = {
  'zh-CN': {
    settings: '设置', settingsDesc: '管理你的账户、计费和偏好',
    account: '账户', billing: '计费', preferences: '偏好设置', support: '支持',
    accountDesc: '个人信息和积分余额', billingDesc: '订阅计划、积分包和支付记录',
    preferencesDesc: '语言、通知和显示设置', supportDesc: '获取帮助或发送反馈',
    logout: '退出登录', creditsBalance: '积分余额', gift: '赠送', purchased: '已购买',
    planExpires: '计划到期', usageRecord: '使用记录', noRecentUsage: '暂无近期使用记录',
    subscriptionPlans: '订阅计划', subscribe: '订阅', currentPlan: '当前计划',
    freeTier: '免费使用', contactSales: '联系销售', cancelSubscription: '取消订阅',
    creditPacks: '积分包', oneTimePurchase: '一次性购买', buy: '购买',
    paymentHistory: '支付记录', noPaymentRecords: '暂无支付记录',
    language: '语言', creditAlerts: '积分提醒', creditAlertsDesc: '积分不足时通知',
    helpCenter: '帮助中心', helpDesc: '指南、教程和常见问题',
    sendFeedback: '发送反馈', feedbackDesc: '报告问题或建议功能',
    privacyPolicy: '隐私政策', privacyDesc: '我们如何处理你的数据',
    version: '版本', cancelTitle: '取消订阅', cancelDesc: '确定要取消吗？你的 {plan} 权益将在当前计费周期结束前保持有效。',
    keepPlan: '保留计划', yesCancel: '确认取消',
    signInTitle: '登录以查看设置', signInDesc: '请使用 Google 账号登录以访问设置。',
    signIn: '使用 Google 登录', active: '当前',
  },
  en: {
    settings: 'Settings', settingsDesc: 'Manage your account, billing, and preferences',
    account: 'Account', billing: 'Billing', preferences: 'Preferences', support: 'Support',
    accountDesc: 'Your profile and credit balance', billingDesc: 'Subscription plans, credit packs, and payment history',
    preferencesDesc: 'Language, notifications, and display settings', supportDesc: 'Get help or send feedback',
    logout: 'Log out', creditsBalance: 'Credits Balance', gift: 'Gift', purchased: 'Purchased',
    planExpires: 'Plan expires', usageRecord: 'Usage Record', noRecentUsage: 'No recent usage',
    subscriptionPlans: 'Subscription Plans', subscribe: 'Subscribe', currentPlan: 'Current Plan',
    freeTier: 'Free Tier', contactSales: 'Contact Sales', cancelSubscription: 'Cancel subscription',
    creditPacks: 'Credit Packs', oneTimePurchase: 'One-time purchase', buy: 'Buy',
    paymentHistory: 'Payment History', noPaymentRecords: 'No payment records',
    language: 'Language', creditAlerts: 'Credit Alerts', creditAlertsDesc: 'Notify when credits run low',
    helpCenter: 'Help Center', helpDesc: 'Guides, tutorials, and FAQs',
    sendFeedback: 'Send Feedback', feedbackDesc: 'Report issues or suggest features',
    privacyPolicy: 'Privacy Policy', privacyDesc: 'How we handle your data',
    version: 'Version', cancelTitle: 'Cancel Subscription', cancelDesc: 'Are you sure? Your {plan} benefits will remain active until the current billing period ends.',
    keepPlan: 'Keep Plan', yesCancel: 'Yes, Cancel',
    signInTitle: 'Sign in to view settings', signInDesc: 'Sign in with your Google account to access settings.',
    signIn: 'Sign in with Google', active: 'ACTIVE',
  },
};

function useSettingsText(language: Language) {
  const isZh = language === 'zh-CN';
  return SETTINGS_I18N[isZh ? 'zh-CN' : 'en'];
}

/* ── Section Header Component ── */
function SectionHeader({ icon: Icon, title, description }: { icon: React.ElementType; title: string; description?: string }) {
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2 mb-0.5">
        <Icon className="h-4 w-4 text-primary" />
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
      </div>
      {description && <p className="text-xs text-muted-foreground ml-6">{description}</p>}
    </div>
  );
}

/* ── Settings Row Component ── */
function SettingsRow({ label, description, children, className = '' }: {
  label: string; description?: string; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={`flex items-center justify-between py-3 ${className}`}>
      <div className="min-w-0 mr-4">
        <div className="text-sm font-medium text-foreground">{label}</div>
        {description && <div className="text-xs text-muted-foreground mt-0.5">{description}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/* ── Main Component ── */
const SettingsPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout, setShowLoginModal } = useAuth();
  const { giftBalance, rechargeBalance, totalBalance, planRoleName, expirationTime } = useBilling();
  const { language, setLanguage } = useLanguage();
  const { toast } = useToast();

  const [notifications, setNotifications] = useState(() => localStorage.getItem("creatop_notif") === "true");
  const [chargeOpen, setChargeOpen] = useState(false);
  const [usageOpen, setUsageOpen] = useState(false);
  const [orders, setOrders] = useState<PayOrder[]>([]);
  const [credits, setCredits] = useState<CreditsTransaction[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [plans, setPlans] = useState<PlanProduct[]>([]);
  const [creditPacks, setCreditPacks] = useState<CreditPack[]>([]);
  const [loadingPay, setLoadingPay] = useState<number | string | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [activeSection, setActiveSection] = useState('account');
  const t = useSettingsText(language);

  // Mobile tab scroll fade
  const tabScrollRef = useRef<HTMLDivElement>(null);
  const [isTabScrollEnd, setIsTabScrollEnd] = useState(false);

  // Plans carousel dot indicator
  const plansScrollRef = useRef<HTMLDivElement>(null);
  const [activePlanDot, setActivePlanDot] = useState(0);

  useEffect(() => {
    if (isAuthenticated) loadBillingData();
  }, [isAuthenticated, language]);

  // Auto-scroll plans carousel to Standard card on mobile
  useEffect(() => {
    const el = plansScrollRef.current;
    if (!el || displayPlans.length === 0) return;
    const standardIdx = displayPlans.findIndex(p =>
      /standard|标准/i.test(p.planName || '')
    );
    const targetIdx = standardIdx >= 0 ? standardIdx : 0;
    if (targetIdx > 0) {
      const cardWidth = el.scrollWidth / displayPlans.length;
      el.scrollLeft = cardWidth * targetIdx;
      setActivePlanDot(targetIdx);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plans]);

  const loadBillingData = async () => {
    setLoadingData(true);
    try {
      const [_orders, _credits, _plans, _packs] = await Promise.all([
        billingService.getPaymentOrders(),
        billingService.getCreditsHistory(),
        planService.getPlans({ language: language === 'zh-CN' ? 'zh' : language }),
        planService.getCreditPacks()
      ]);
      setOrders(_orders);
      setCredits(_credits);
      setPlans(_plans.map(p => translatePlan(p, language)));
      setCreditPacks(_packs);
    } catch (e: any) {
      toast({ title: 'Failed to load billing data', description: e?.message || 'Please try again', variant: 'destructive' });
    } finally { setLoadingData(false); }
  };

  const handleSubscribe = async (planId: number | string) => {
    setLoadingPay(planId);
    try {
      const successUrl = `${window.location.origin}/pay-msg/payment-success?session_id={CHECKOUT_SESSION_ID}`;
      const cancelUrl = `${window.location.origin}/pay-msg/payment-cancel`;
      const sessionUrl = await paymentService.createPaymentOrder({
        requestId: planId, requestType: 'PurchasePlans', successUrl, cancelUrl, paymentEntrance: 'settings'
      });
      paymentService.openStripeCheckout(sessionUrl);
    } catch (err: any) {
      toast({ title: 'Checkout failed', description: err.message, variant: 'destructive' });
    } finally { setLoadingPay(null); }
  };

  const handleCancelSubscription = async () => {
    setCancelling(true);
    try {
      await paymentService.cancelSubscription();
      setCancelDialogOpen(false);
      await loadBillingData();
      toast({ title: 'Subscription cancelled', description: 'Plan active until billing period ends.' });
    } catch (err: any) {
      toast({ title: 'Failed to cancel', description: err.message, variant: 'destructive' });
    } finally { setCancelling(false); }
  };

  const handleBuyCreditPack = async (packId: number | string) => {
    setLoadingPay(packId);
    try {
      const sessionUrl = await paymentService.purchaseCreditPack(packId);
      paymentService.openStripeCheckout(sessionUrl);
    } catch (err: any) {
      toast({ title: 'Purchase failed', description: err.message, variant: 'destructive' });
    } finally { setLoadingPay(null); }
  };

  if (!isAuthenticated || !user) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-[80vh] items-center justify-center px-4 pt-24">
          <Card className="w-full max-w-md text-center">
            <CardHeader><CardTitle className="text-xl">{t.signInTitle}</CardTitle></CardHeader>
            <CardContent>
              <p className="mb-6 text-sm text-muted-foreground">{t.signInDesc}</p>
              <Button className="w-full rounded-full" onClick={() => setShowLoginModal(true)}>{t.signIn}</Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </>
    );
  }

  const displayPlans = plans.filter(p => {
    const price = Number(p.discountPrice ?? p.price);
    return !Number.isNaN(price) && price >= 0 && isRealPlan(p);
  });
  const enterprisePlan = plans.find(p => {
    const price = Number(p.discountPrice ?? p.price);
    return (Number.isNaN(price) || price < 0) && isRealPlan(p);
  });

  const NAV_ITEMS = [
    { id: 'account', label: t.account, icon: Crown },
    { id: 'billing', label: t.billing, icon: CreditCard },
    { id: 'preferences', label: t.preferences, icon: Globe },
    { id: 'support', label: t.support, icon: HelpCircle },
  ];

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    document.getElementById(`settings-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-4xl px-4 pb-20 pt-28 sm:px-6">

        {/* Page Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-foreground">{t.settings}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t.settingsDesc}</p>
        </div>

        {/* ── Mobile Tab Navigation ── */}
        <div className="md:hidden relative overflow-hidden mb-1">
          <div
            ref={tabScrollRef}
            onScroll={() => {
              const el = tabScrollRef.current;
              if (!el) return;
              setIsTabScrollEnd(el.scrollLeft + el.clientWidth >= el.scrollWidth - 4);
            }}
            className="flex gap-1 overflow-x-auto pb-4 -mx-1 px-1 scrollbar-none"
          >
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => scrollToSection(item.id)}
                  className={`flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap transition shrink-0 ${
                    activeSection === item.id
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-muted/60 text-muted-foreground hover:bg-muted hover:text-foreground'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>
          {/* Right fade gradient — hints at more tabs to scroll */}
          <div
            className={`pointer-events-none absolute right-0 top-0 bottom-4 w-12 transition-opacity duration-200 ${isTabScrollEnd ? 'opacity-0' : 'opacity-100'}`}
            style={{ background: 'linear-gradient(to right, transparent, hsl(var(--background)))' }}
          />
        </div>

        <div className="flex gap-8">

          {/* ── Left Sidebar Navigation (desktop) ── */}
          <nav className="hidden md:block w-48 shrink-0 sticky top-28 self-start">
            <div className="space-y-1">
              {NAV_ITEMS.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => scrollToSection(item.id)}
                    className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition ${
                      activeSection === item.id
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 pt-4 border-t border-border/50">
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-muted-foreground hover:text-destructive text-xs h-8"
                onClick={logout}
              >
                <LogOut className="h-3.5 w-3.5 mr-2" />{t.logout}
              </Button>
            </div>
          </nav>

          {/* ── Right Content Area ── */}
          <div className="flex-1 min-w-0 space-y-8">

            {/* ═══════ ACCOUNT SECTION ═══════ */}
            <section id="settings-account">
              <SectionHeader icon={Crown} title={t.account} description={t.accountDesc} />

              {/* Profile Card */}
              <div className="rounded-xl border border-border bg-card p-5 mb-4">
                <div className="flex items-center gap-4">
                  {user.avatar ? (
                    <img src={user.avatar} alt="" className="h-14 w-14 rounded-full ring-2 ring-border shadow-sm" />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5 text-xl font-bold text-primary shadow-sm">
                      {(user.userName || user.email || "?")[0].toUpperCase()}
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold text-foreground truncate">{user.userName}</span>
                      {planRoleName && (
                        <Badge variant="secondary" className="text-[9px] font-semibold shrink-0">
                          <Crown className="h-2.5 w-2.5 mr-0.5" />{planRoleName}
                        </Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground truncate">{user.email}</div>
                    {expirationTime && (
                      <div className="flex items-center gap-1 mt-1 text-[10px] text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {t.planExpires} {format(new Date(expirationTime), 'MMM d, yyyy')}
                      </div>
                    )}
                  </div>
                  {/* Mobile logout */}
                  <Button variant="ghost" size="sm" className="md:hidden text-muted-foreground hover:text-destructive h-8 text-xs shrink-0" onClick={logout}>
                    <LogOut className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Credits Overview */}
              <div className="rounded-xl border border-border bg-card p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-foreground">{t.creditsBalance}</span>
                    <div className="relative group">
                      <CircleHelp className="h-3.5 w-3.5 text-muted-foreground/50 cursor-help" />
                      <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 hidden group-hover:block z-50 pointer-events-none">
                        <div className="rounded-xl bg-popover border border-border shadow-lg px-4 py-3 min-w-[170px]">
                          <div className="flex items-center justify-between gap-4 mb-1.5">
                            <div className="flex items-center gap-1.5">
                              <Gift className="h-3 w-3 text-amber-500" />
                              <span className="text-[10px] text-muted-foreground">{t.gift}</span>
                            </div>
                            <span className="text-sm font-semibold text-foreground tabular-nums">{fmtCredits(giftBalance)}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <div className="flex items-center gap-1.5">
                              <Wallet className="h-3 w-3 text-blue-500" />
                              <span className="text-[10px] text-muted-foreground">{t.purchased}</span>
                            </div>
                            <span className="text-sm font-semibold text-foreground tabular-nums">{fmtCredits(rechargeBalance)}</span>
                          </div>
                          <div className="absolute left-1/2 -translate-x-1/2 top-full w-2 h-2 bg-popover border-r border-b border-border rotate-45 -mt-1" />
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="text-2xl font-black text-foreground tabular-nums">{fmtCredits(totalBalance)}</div>
                </div>

                {/* Usage Record */}
                <Collapsible open={usageOpen} onOpenChange={setUsageOpen}>
                  <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground">
                    <span>{t.usageRecord}</span>
                    <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${usageOpen ? "rotate-180" : ""}`} />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="mt-2 space-y-0.5 max-h-[280px] overflow-y-auto">
                      {credits.length === 0
                        ? <p className="text-xs text-muted-foreground py-6 text-center">{t.noRecentUsage}</p>
                        : credits.map((r, i) => {
                            const income = isIncome(r);
                            const amt = Number(r.amount) || 0;
                            return (
                              <div key={r.id || i} className="flex items-center justify-between px-3 py-2 rounded-md hover:bg-muted/30 transition text-xs">
                                <div className="flex items-center gap-2 min-w-0">
                                  {income
                                    ? <TrendingUp className="h-3 w-3 text-emerald-500 shrink-0" />
                                    : <TrendingDown className="h-3 w-3 text-red-400 shrink-0" />
                                  }
                                  <span className="text-foreground font-medium truncate">{r.operationSourceName || r.costType || 'Transaction'}</span>
                                  {r.createTime && <span className="text-muted-foreground shrink-0">{format(new Date(r.createTime), 'MM/dd HH:mm')}</span>}
                                </div>
                                <span className={`font-semibold tabular-nums shrink-0 ml-3 ${income ? 'text-emerald-600' : 'text-red-500'}`}>
                                  {income ? '+' : '-'}{fmtCredits(Math.abs(amt))}
                                </span>
                              </div>
                            );
                          })
                      }
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            </section>

            {/* ═══════ BILLING SECTION ═══════ */}
            <section id="settings-billing">
              <SectionHeader icon={CreditCard} title={t.billing} description={t.billingDesc} />

              {/* Plans */}
              <div className="rounded-xl border border-border bg-card p-5 mb-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-foreground">{t.subscriptionPlans}</span>
                  {loadingData && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                </div>

                {/* Carousel wrapper: horizontal scroll on mobile, grid on sm+ */}
                <div
                  ref={plansScrollRef}
                  onScroll={() => {
                    const el = plansScrollRef.current;
                    if (!el || displayPlans.length === 0) return;
                    const cardWidth = el.scrollWidth / displayPlans.length;
                    setActivePlanDot(Math.min(displayPlans.length - 1, Math.round(el.scrollLeft / cardWidth)));
                  }}
                  className="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scrollbar-none pb-1 -mx-1 px-1 sm:grid sm:grid-cols-2 sm:overflow-visible sm:snap-none lg:grid-cols-3 sm:gap-3 sm:pb-0 sm:mx-0 sm:px-0"
                >
                  {displayPlans.map((p) => {
                    const price = Number(p.discountPrice ?? p.price) || 0;
                    const origPrice = Number(p.price) || 0;
                    const isFree = price === 0;
                    const isActive = planRoleName?.toLowerCase() === p.planName?.toLowerCase();

                    return (
                      <div key={p.id} className={`relative rounded-xl border-2 p-4 flex flex-col justify-between transition-all min-w-[248px] snap-start shrink-0 sm:min-w-0 sm:snap-align-none sm:shrink ${
                        isActive
                          ? 'border-primary bg-primary/5 shadow-sm'
                          : 'border-border/50 hover:border-primary/30 hover:shadow-sm'
                      }`}>
                        {isActive && (
                          <div className="absolute -top-2.5 right-3">
                            <Badge className="bg-emerald-500 text-white text-[8px] font-bold px-2 py-0 shadow-sm">{t.active}</Badge>
                          </div>
                        )}
                        <div>
                          <h4 className="text-sm font-semibold text-foreground">{p.planName}</h4>
                          <div className="flex items-baseline gap-1 mt-1 mb-2">
                            {isFree ? (
                              <span className="text-xl font-black text-foreground">Free</span>
                            ) : (
                              <>
                                <span className="text-xl font-black text-foreground">${fmtPrice(price)}</span>
                                {origPrice > price && <span className="text-[10px] text-muted-foreground line-through">${fmtPrice(origPrice)}</span>}
                                <span className="text-[9px] text-muted-foreground">/ {p.planDuration} days</span>
                              </>
                            )}
                          </div>
                          <div className="space-y-1 mb-3">
                            {p.basicPrivileges && p.basicPrivileges.split(/(?=\d+\.\s)/).filter(Boolean).map((item, idx) => (
                              <p key={idx} className="text-[10px] text-muted-foreground flex items-start gap-1">
                                <Sparkles className="h-3 w-3 text-primary shrink-0 mt-0.5" />
                                {item.trim()}
                              </p>
                            ))}
                            {p.advancedPrivileges && p.advancedPrivileges.split(/(?=\d+\.\s)/).filter(Boolean).map((item, idx) => (
                              <p key={`adv-${idx}`} className="text-[10px] text-muted-foreground flex items-start gap-1">
                                <Sparkles className="h-3 w-3 text-primary shrink-0 mt-0.5" />
                                {item.trim()}
                              </p>
                            ))}
                          </div>
                        </div>
                        <Button
                          onClick={() => handleSubscribe(p.id)}
                          disabled={loadingPay === p.id || isActive}
                          size="sm"
                          className="w-full h-8 text-xs rounded-lg"
                          variant={isActive ? "outline" : isFree ? "secondary" : "default"}
                        >
                          {loadingPay === p.id ? <Loader2 className="w-3 h-3 animate-spin" />
                            : isActive ? t.currentPlan
                            : isFree ? t.freeTier
                            : t.subscribe}
                        </Button>
                      </div>
                    );
                  })}
                </div>

                {/* Carousel dot indicators — mobile only */}
                {displayPlans.length > 1 && (
                  <div className="flex justify-center gap-1.5 mt-2.5 sm:hidden">
                    {displayPlans.map((_, i) => (
                      <div
                        key={i}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          activePlanDot === i ? 'w-5 bg-primary' : 'w-2 bg-muted-foreground/30'
                        }`}
                      />
                    ))}
                  </div>
                )}

                {/* Enterprise */}
                {enterprisePlan && (
                  <div className="flex items-center justify-between rounded-lg border border-dashed border-primary/20 bg-primary/5 px-4 py-3 mt-3">
                    <div>
                      <span className="text-sm font-semibold text-foreground">{enterprisePlan.planName}</span>
                      <p className="text-[10px] text-muted-foreground">{enterprisePlan.basicPrivileges || 'Custom solutions for teams'}</p>
                    </div>
                    <Button variant="outline" size="sm" className="h-7 text-xs rounded-lg shrink-0">{t.contactSales}</Button>
                  </div>
                )}

                {/* Cancel subscription */}
                {planRoleName && planRoleName.toLowerCase() !== 'free' && (
                  <div className="mt-3 pt-3 border-t border-border/30">
                    <button onClick={() => setCancelDialogOpen(true)} className="text-xs text-muted-foreground hover:text-destructive transition">
                      {t.cancelSubscription}
                    </button>
                  </div>
                )}
              </div>

              {/* Credit Packs */}
              {creditPacks.length > 0 && (
                <div className="rounded-xl border border-border bg-card p-5 mb-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Zap className="h-4 w-4 text-amber-500" />
                    <span className="text-sm font-medium text-foreground">{t.creditPacks}</span>
                    <span className="text-[10px] text-muted-foreground">{t.oneTimePurchase}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {creditPacks.map(pack => (
                      <button
                        key={pack.id}
                        disabled={loadingPay === pack.id}
                        onClick={() => handleBuyCreditPack(pack.id)}
                        className="rounded-xl border border-border p-3 text-center hover:border-primary/40 hover:shadow-sm transition disabled:opacity-50 bg-background"
                      >
                        <div className="text-lg font-bold text-foreground">{pack.rechargeAmount}</div>
                        <div className="text-[9px] text-muted-foreground uppercase">Credits</div>
                        {pack.rewardsAmount > 0 && (
                          <div className="text-[10px] text-emerald-600 font-medium mt-0.5">+{pack.rewardsAmount} bonus</div>
                        )}
                        <div className="text-[10px] text-primary font-semibold mt-1.5">
                          {loadingPay === pack.id ? <Loader2 className="w-3 h-3 animate-spin mx-auto" /> : t.buy}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Payment History */}
              <div className="rounded-xl border border-border bg-card p-5">
                <Collapsible open={chargeOpen} onOpenChange={setChargeOpen}>
                  <CollapsibleTrigger className="flex w-full items-center justify-between text-sm font-medium text-foreground">
                    <span>{t.paymentHistory}</span>
                    <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${chargeOpen ? "rotate-180" : ""}`} />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="mt-3 space-y-0.5 max-h-[300px] overflow-y-auto">
                      {orders.length === 0
                        ? <p className="text-xs text-muted-foreground py-6 text-center">{t.noPaymentRecords}</p>
                        : orders.map((o) => (
                          <div key={o.id} className="flex items-center justify-between rounded-md px-3 py-2.5 text-xs hover:bg-muted/30 transition">
                            <div className="min-w-0">
                              <span className="text-foreground font-medium capitalize">{o.payType || 'Payment'}</span>
                              {o.createTime && <span className="text-muted-foreground ml-2">{format(new Date(o.createTime), 'MMM d, yyyy HH:mm')}</span>}
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-semibold text-foreground tabular-nums">{o.currencyCode} {fmtPrice(o.amount)}</span>
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${
                                o.payStatus?.toLowerCase() === 'paid' || o.payStatus?.toLowerCase() === 'completed'
                                  ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30'
                                  : 'bg-amber-50 text-amber-600 dark:bg-amber-950/30'
                              }`}>
                                {o.payStatus || 'pending'}
                              </span>
                            </div>
                          </div>
                        ))
                      }
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            </section>

            {/* ═══════ PREFERENCES SECTION ═══════ */}
            <section id="settings-preferences">
              <SectionHeader icon={Globe} title={t.preferences} description={t.preferencesDesc} />

              <div className="rounded-xl border border-border bg-card px-5 divide-y divide-border/50">
                <SettingsRow label={t.language} description="">
                  <Select value={language} onValueChange={(v) => setLanguage(v as Language)}>
                    <SelectTrigger className="min-w-[160px] h-9 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.entries(LANGUAGES) as [Language, string][]).map(([code, label]) => (
                        <SelectItem key={code} value={code}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </SettingsRow>

                <SettingsRow label={t.creditAlerts} description={t.creditAlertsDesc}>
                  <Switch
                    checked={notifications}
                    onCheckedChange={(v) => { setNotifications(v); localStorage.setItem("creatop_notif", String(v)); }}
                  />
                </SettingsRow>
              </div>
            </section>

            {/* ═══════ SUPPORT SECTION ═══════ */}
            <section id="settings-support">
              <SectionHeader icon={HelpCircle} title={t.support} description={t.supportDesc} />

              <div className="rounded-xl border border-border bg-card px-5 divide-y divide-border/50">
                <button
                  onClick={() => window.open('https://creatop.ai/guides', '_blank')}
                  className="flex items-center justify-between w-full py-3.5 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10">
                      <HelpCircle className="h-4 w-4 text-blue-500" />
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-medium text-foreground">{t.helpCenter}</div>
                      <div className="text-xs text-muted-foreground">{t.helpDesc}</div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition" />
                </button>

                <button
                  onClick={() => window.open('mailto:support@creatop.ai', '_blank')}
                  className="flex items-center justify-between w-full py-3.5 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
                      <MessageSquare className="h-4 w-4 text-amber-500" />
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-medium text-foreground">{t.sendFeedback}</div>
                      <div className="text-xs text-muted-foreground">{t.feedbackDesc}</div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition" />
                </button>

                <button
                  onClick={() => navigate('/privacy')}
                  className="flex items-center justify-between w-full py-3.5 group"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10">
                      <Shield className="h-4 w-4 text-emerald-500" />
                    </div>
                    <div className="text-left">
                      <div className="text-sm font-medium text-foreground">{t.privacyPolicy}</div>
                      <div className="text-xs text-muted-foreground">{t.privacyDesc}</div>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition" />
                </button>

                <div className="py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-muted">
                      <Info className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <span className="text-sm font-medium text-foreground">{t.version}</span>
                  </div>
                  <span className="text-sm text-muted-foreground">1.2.0</span>
                </div>

                {/* Mobile Log out button — shown only on mobile, desktop uses sidebar */}
                <button
                  onClick={logout}
                  className="md:hidden flex items-center gap-3 w-full py-3.5 text-sm font-medium text-destructive hover:bg-destructive/5 rounded-lg transition-colors -mx-1 px-1 border-t border-border/30"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10">
                    <LogOut className="h-4 w-4 text-destructive" />
                  </div>
                  {t.logout}
                </button>
              </div>
            </section>

          </div>
        </div>
      </main>
      <Footer />

      {/* Cancel Subscription Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              {t.cancelTitle}
            </DialogTitle>
            <DialogDescription className="text-sm">
              {t.cancelDesc.replace('{plan}', planRoleName || '')}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" onClick={() => setCancelDialogOpen(false)}>{t.keepPlan}</Button>
            <Button variant="destructive" size="sm" onClick={handleCancelSubscription} disabled={cancelling}>
              {cancelling && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />}
              {t.yesCancel}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SettingsPage;
