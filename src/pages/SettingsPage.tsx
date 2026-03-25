import { useState, useEffect } from "react";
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
import { format } from "date-fns";
import {
  User, CreditCard, Coins, Globe, Bell, Info, LogOut,
  ChevronDown, BadgeCheck, ExternalLink, Loader2,
  TrendingUp, TrendingDown, Gift, Wallet, Crown, Clock,
} from "lucide-react";
import { billingService, type CreditsTransaction, type PayOrder } from "@/services/billingService";
import { planService, type PlanProduct, type CreditPack } from "@/services/planService";
import { paymentService } from "@/services/paymentService";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { AlertTriangle, Zap, HelpCircle, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

/** Format credit number: integer if whole, otherwise max 2 decimal places */
function fmtCredits(val: number | null | undefined): string {
  if (val == null) return '0';
  const n = Number(val);
  if (Number.isNaN(n)) return '0';
  return Number.isInteger(n) ? n.toLocaleString() : n.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

/** Format price: always show 2 decimals */
function fmtPrice(val: number | string | null | undefined): string {
  if (val == null) return '0.00';
  const n = typeof val === 'string' ? parseFloat(val) : val;
  if (Number.isNaN(n) || n < 0) return 'Custom';
  return n.toFixed(2);
}

/** Determine if a transaction is income (positive) or expense (negative) */
function isIncome(tx: CreditsTransaction): boolean {
  const st = tx.settlementType?.toLowerCase();
  if (st === '消费' || st === 'consume' || st === 'deduct') return false;
  if (st === '充值' || st === 'recharge' || st === '退款' || st === 'refund') return true;
  // Fallback: if operationSourceName contains gift/赠送/充值 keywords
  const name = (tx.operationSourceName || '').toLowerCase();
  if (name.includes('赠') || name.includes('gift') || name.includes('充值') || name.includes('recharge') || name.includes('bonus')) return true;
  // If amount > 100, likely a recharge
  const amt = Number(tx.amount) || 0;
  if (amt >= 100) return true;
  return false;
}

const languageLabels: Record<Language, string> = {
  "zh-CN": "简体中文", en: "English", id: "Bahasa Indonesia",
  fr: "Français", ja: "日本語", es: "Español",
  de: "Deutsch", pt: "Português", ru: "Русский", ar: "العربية",
};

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
  const [loadingPay, setLoadingPay] = useState<number | null>(null);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (isAuthenticated) loadBillingData();
  }, [isAuthenticated]);

  const loadBillingData = async () => {
    setLoadingData(true);
    try {
      const [_orders, _credits, _plans, _packs] = await Promise.all([
        billingService.getPaymentOrders(),
        billingService.getCreditsHistory(),
        planService.getPlans(),
        planService.getCreditPacks()
      ]);
      setOrders(_orders);
      setCredits(_credits);
      setPlans(_plans);
      setCreditPacks(_packs);
    } catch (e: any) {
      console.warn('[Settings] Failed to load billing data:', e);
      toast({ title: 'Failed to load billing data', description: e?.message || 'Please try again later', variant: 'destructive' });
    } finally { setLoadingData(false); }
  };

  const handleSubscribe = async (planId: number) => {
    setLoadingPay(planId);
    try {
      const successUrl = `${window.location.origin}/pay-msg/payment-success?session_id={CHECKOUT_SESSION_ID}`;
      const cancelUrl = `${window.location.origin}/pay-msg/payment-cancel`;
      const sessionUrl = await paymentService.createPaymentOrder({
        requestId: planId, requestType: 'plan', successUrl, cancelUrl, paymentEntrance: 'settings'
      });
      paymentService.openStripeCheckout(sessionUrl);
    } catch (err: any) {
      alert("Checkout failed: " + err.message);
    } finally { setLoadingPay(null); }
  };

  const toggleNotif = (v: boolean) => {
    setNotifications(v);
    localStorage.setItem("creatop_notif", String(v));
  };

  const handleCancelSubscription = async () => {
    setCancelling(true);
    try {
      await paymentService.cancelSubscription();
      setCancelDialogOpen(false);
      await loadBillingData();
      alert("Subscription cancelled successfully. Your plan will remain active until the end of the billing period.");
    } catch (err: any) {
      alert("Failed to cancel: " + err.message);
    } finally {
      setCancelling(false);
    }
  };

  const handleBuyCreditPack = async (packId: number) => {
    setLoadingPay(packId);
    try {
      const sessionUrl = await paymentService.purchaseCreditPack(packId);
      paymentService.openStripeCheckout(sessionUrl);
    } catch (err: any) {
      alert("Purchase failed: " + err.message);
    } finally {
      setLoadingPay(null);
    }
  };

  if (!isAuthenticated || !user) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-[80vh] items-center justify-center px-4 pt-24">
          <Card className="w-full max-w-md text-center">
            <CardHeader><CardTitle className="text-xl">Sign in to view settings</CardTitle></CardHeader>
            <CardContent>
              <p className="mb-6 text-sm text-muted-foreground">Please sign in with your Google account to access your settings and manage your plan.</p>
              <Button className="w-full rounded-full" onClick={() => setShowLoginModal(true)}>Sign in with Google</Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </>
    );
  }

  // Separate plans for display: filter out negative-priced (enterprise contact-us)
  const displayPlans = plans.filter(p => {
    const price = Number(p.discountPrice ?? p.price);
    return !Number.isNaN(price) && price >= 0;
  });
  const enterprisePlan = plans.find(p => {
    const price = Number(p.discountPrice ?? p.price);
    return Number.isNaN(price) || price < 0;
  });

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 pb-20 pt-28 sm:px-6">
        <h1 className="mb-8 text-2xl font-bold text-foreground sm:text-3xl">Settings</h1>

        <div className="flex flex-col gap-6">

          {/* ── 1. Personal Info ── */}
          <Card className="overflow-hidden border-0 shadow-md">
            <div className="h-1.5 bg-gradient-to-r from-primary via-blue-400 to-primary/60" />
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between p-5">
              <div className="flex items-center gap-4">
                {user.avatar ? (
                  <img src={user.avatar} alt="" className="h-14 w-14 rounded-full ring-2 ring-primary/20 shadow-sm" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/5 text-xl font-bold text-primary shadow-sm">
                    {(user.userName || user.email || "?")[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-base font-semibold text-foreground">{user.userName}</span>
                    <BadgeCheck className="h-4 w-4 shrink-0 text-primary" />
                  </div>
                  <div className="truncate text-sm text-muted-foreground">{user.email}</div>
                  {planRoleName && (
                    <Badge variant="secondary" className="mt-1.5 text-[10px] font-semibold">
                      <Crown className="h-3 w-3 mr-1" />{planRoleName}
                    </Badge>
                  )}
                </div>
              </div>
              <Button variant="outline" size="sm" className="shrink-0 rounded-full text-destructive hover:text-destructive border-destructive/20 hover:bg-destructive/5" onClick={logout}>
                <LogOut className="mr-1.5 h-3.5 w-3.5" />Log out
              </Button>
            </CardContent>
          </Card>

          {/* ── 2. Credits Balance ── */}
          <Card className="overflow-hidden border-0 shadow-md">
            <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500/60" />
            <CardContent className="p-5 space-y-4">
              {/* Total Balance Hero */}
              <div className="text-center py-4">
                <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1">Total Credits</div>
                <div className="text-4xl font-black text-foreground tracking-tight">{fmtCredits(totalBalance)}</div>
                {planRoleName && expirationTime && (
                  <div className="flex items-center justify-center gap-1.5 mt-2 text-xs text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{planRoleName} plan expires {format(new Date(expirationTime), 'MMM d, yyyy')}</span>
                  </div>
                )}
              </div>

              {/* Balance breakdown cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-gradient-to-br from-amber-50 to-orange-50/50 dark:from-amber-950/20 dark:to-orange-950/10 border border-amber-200/30 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="rounded-lg bg-amber-100 dark:bg-amber-900/30 p-1.5"><Gift className="h-3.5 w-3.5 text-amber-600" /></div>
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase">Gift</span>
                  </div>
                  <div className="text-2xl font-bold text-foreground">{fmtCredits(giftBalance)}</div>
                </div>
                <div className="rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50/50 dark:from-blue-950/20 dark:to-indigo-950/10 border border-blue-200/30 p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <div className="rounded-lg bg-blue-100 dark:bg-blue-900/30 p-1.5"><Wallet className="h-3.5 w-3.5 text-blue-600" /></div>
                    <span className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase">Purchased</span>
                  </div>
                  <div className="text-2xl font-bold text-foreground">{fmtCredits(rechargeBalance)}</div>
                </div>
              </div>

              {/* Usage Record */}
              <Collapsible open={usageOpen} onOpenChange={setUsageOpen}>
                <CollapsibleTrigger className="flex w-full items-center justify-between rounded-xl bg-muted/50 px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted">
                  Usage Record
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${usageOpen ? "rotate-180" : ""}`} />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-3 space-y-1.5 max-h-[400px] overflow-y-auto">
                    {credits.length === 0
                      ? <p className="text-xs text-muted-foreground p-4 text-center">No recent usage</p>
                      : credits.map((r, i) => {
                          const income = isIncome(r);
                          const amt = Number(r.amount) || 0;
                          return (
                            <div key={r.id || i} className="flex items-center justify-between rounded-xl border border-border/40 bg-background px-4 py-3 text-sm hover:bg-muted/30 transition">
                              <div className="flex items-center gap-3">
                                <div className={`rounded-lg p-1.5 ${income ? 'bg-emerald-100 dark:bg-emerald-900/30' : 'bg-red-100 dark:bg-red-900/30'}`}>
                                  {income
                                    ? <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                                    : <TrendingDown className="h-3.5 w-3.5 text-red-500" />
                                  }
                                </div>
                                <div className="flex flex-col">
                                  <span className="text-foreground font-medium text-[13px]">{r.operationSourceName || r.costType || 'Transaction'}</span>
                                  <span className="text-[10px] text-muted-foreground">{r.createTime ? format(new Date(r.createTime), 'MMM d, yyyy h:mm a') : 'Recent'}</span>
                                </div>
                              </div>
                              <span className={`font-semibold tabular-nums ${income ? 'text-emerald-600' : 'text-red-500'}`}>
                                {income ? '+' : '-'}{fmtCredits(Math.abs(amt))}
                              </span>
                            </div>
                          );
                        })
                    }
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </CardContent>
          </Card>

          {/* ── 3. Plans & Billing ── */}
          <Card className="overflow-hidden border-0 shadow-md">
            <div className="h-1.5 bg-gradient-to-r from-violet-500 via-purple-400 to-violet-500/60" />
            <CardContent className="p-5 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <CreditCard className="h-5 w-5 text-primary" />
                <h3 className="text-base font-semibold text-foreground">Plans & Billing</h3>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {plans.length === 0 && loadingData && (
                  <div className="col-span-2 py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-muted-foreground" /></div>
                )}
                {displayPlans.map((p) => {
                  const price = Number(p.discountPrice ?? p.price) || 0;
                  const origPrice = Number(p.price) || 0;
                  const isFree = price === 0;
                  const isPopular = p.planType === 'pro' || p.planName?.toLowerCase().includes('标准');
                  const isActive = planRoleName?.toLowerCase() === p.planName?.toLowerCase();

                  return (
                    <div key={p.id} className={`relative flex flex-col justify-between rounded-2xl border-2 transition-all duration-200 hover:shadow-lg ${
                      isActive ? 'border-primary bg-primary/5 shadow-md' : isPopular ? 'border-primary/40 bg-background' : 'border-border/50 bg-background'
                    } p-5`}>
                      {isPopular && !isActive && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                          <Badge className="bg-primary text-white text-[10px] font-bold px-3 py-0.5 shadow-sm">POPULAR</Badge>
                        </div>
                      )}
                      {isActive && (
                        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                          <Badge className="bg-emerald-500 text-white text-[10px] font-bold px-3 py-0.5 shadow-sm">CURRENT</Badge>
                        </div>
                      )}

                      <div>
                        <h4 className="font-semibold text-foreground text-lg mt-1">{p.planName}</h4>
                        <div className="flex items-baseline gap-1.5 mt-1 mb-3">
                          {isFree ? (
                            <span className="text-2xl font-black text-foreground">Free</span>
                          ) : (
                            <>
                              <span className="text-2xl font-black text-foreground">${fmtPrice(price)}</span>
                              {origPrice > price && (
                                <span className="text-xs text-muted-foreground line-through">${fmtPrice(origPrice)}</span>
                              )}
                            </>
                          )}
                          <span className="text-[10px] text-muted-foreground ml-0.5">/ {p.planDuration} days</span>
                        </div>
                        <div className="space-y-1.5 mb-4 text-xs text-muted-foreground">
                          {p.basicPrivileges && (
                            <div className="flex items-start gap-1.5">
                              <BadgeCheck className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                              <span>{p.basicPrivileges}</span>
                            </div>
                          )}
                          {p.advancedPrivileges && (
                            <div className="flex items-start gap-1.5">
                              <BadgeCheck className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                              <span>{p.advancedPrivileges}</span>
                            </div>
                          )}
                        </div>
                      </div>

                      <Button
                        onClick={() => handleSubscribe(p.id)}
                        disabled={loadingPay === p.id || isActive}
                        className={`w-full rounded-xl h-10 font-semibold ${
                          isActive ? 'bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 hover:bg-emerald-500/20'
                          : isPopular ? 'bg-primary shadow-md shadow-primary/20'
                          : 'bg-muted text-foreground hover:bg-muted/80'
                        }`}
                        variant={isActive ? "outline" : isPopular ? "default" : "secondary"}
                      >
                        {loadingPay === p.id ? <Loader2 className="w-4 h-4 animate-spin" />
                          : isActive ? 'Current Plan'
                          : isFree ? 'Get Started'
                          : 'Subscribe'}
                      </Button>
                    </div>
                  );
                })}
              </div>

              {/* Enterprise */}
              {enterprisePlan && (
                <div className="rounded-2xl border border-dashed border-primary/30 bg-primary/5 p-4 flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold text-foreground">{enterprisePlan.planName}</h4>
                    <p className="text-xs text-muted-foreground mt-0.5">{enterprisePlan.basicPrivileges || 'Custom solutions for your team'}</p>
                  </div>
                  <Button variant="outline" size="sm" className="rounded-full shrink-0">Contact Sales</Button>
                </div>
              )}

              {/* Cancel Subscription */}
              {planRoleName && planRoleName.toLowerCase() !== 'free' && (
                <div className="flex items-center justify-between rounded-xl border border-destructive/20 bg-destructive/5 px-4 py-3">
                  <div>
                    <span className="text-sm font-medium text-foreground">Cancel Subscription</span>
                    <p className="text-xs text-muted-foreground">Your plan will remain active until the billing period ends</p>
                  </div>
                  <Button variant="outline" size="sm" className="text-destructive border-destructive/30 hover:bg-destructive/10 shrink-0" onClick={() => setCancelDialogOpen(true)}>
                    Cancel Plan
                  </Button>
                </div>
              )}

              {/* Credit Packs */}
              {creditPacks.length > 0 && (
                <div className="border-t border-border/50 pt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Zap className="h-4 w-4 text-amber-500" />
                    <h4 className="text-sm font-semibold text-foreground">Credit Packs</h4>
                    <span className="text-xs text-muted-foreground">One-time purchase</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {creditPacks.map(pack => (
                      <div key={pack.id} className="rounded-xl border border-border p-3 text-center hover:border-primary/50 hover:shadow-sm transition">
                        <div className="text-lg font-bold text-foreground">{pack.rechargeAmount}</div>
                        <div className="text-[9px] text-muted-foreground uppercase">Credits</div>
                        {pack.rewardsAmount > 0 && (
                          <div className="text-[10px] text-emerald-600 font-medium mt-0.5">+{pack.rewardsAmount} bonus</div>
                        )}
                        <Button
                          size="sm"
                          className="w-full mt-2 h-7 text-xs"
                          disabled={loadingPay === pack.id}
                          onClick={() => handleBuyCreditPack(pack.id)}
                        >
                          {loadingPay === pack.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Buy'}
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Payment History */}
              <Collapsible open={chargeOpen} onOpenChange={setChargeOpen} className="border-t border-border/50 pt-3">
                <CollapsibleTrigger className="flex w-full items-center justify-between rounded-xl bg-muted/50 px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted">
                  Payment History
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform duration-200 ${chargeOpen ? "rotate-180" : ""}`} />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-3 space-y-1.5">
                    {orders.length === 0
                      ? <p className="text-xs text-muted-foreground p-4 text-center">No payment records</p>
                      : orders.map((o) => (
                        <div key={o.id} className="flex items-center justify-between rounded-xl border border-border/40 bg-background px-4 py-3 text-sm">
                          <div className="flex flex-col">
                            <span className="text-foreground font-medium capitalize">{o.payType || 'Payment'}</span>
                            <span className="text-[10px] text-muted-foreground">{o.createTime ? format(new Date(o.createTime), 'MMM d, yyyy h:mm a') : 'Recent'}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-foreground">{o.currencyCode} {fmtPrice(o.amount)}</span>
                            <Badge variant="outline" className={`text-[9px] ${
                              o.payStatus?.toLowerCase() === 'paid' || o.payStatus?.toLowerCase() === 'completed'
                                ? 'border-emerald-500/30 text-emerald-600'
                                : 'border-amber-500/30 text-amber-600'
                            }`}>
                              {o.payStatus || 'pending'}
                            </Badge>
                          </div>
                        </div>
                      ))
                    }
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </CardContent>
          </Card>

          {/* ── 4. Language ── */}
          <Card className="overflow-hidden border-0 shadow-md">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <Globe className="h-5 w-5 text-primary" />
                <h3 className="text-base font-semibold text-foreground">Language & Region</h3>
              </div>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring transition"
              >
                {(Object.entries(languageLabels) as [Language, string][]).map(([code, label]) => (
                  <option key={code} value={code}>{label}</option>
                ))}
              </select>
            </CardContent>
          </Card>

          {/* ── 5. Notifications ── */}
          <Card className="overflow-hidden border-0 shadow-md">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell className="h-5 w-5 text-primary" />
                  <div>
                    <div className="text-sm font-semibold text-foreground">Credit Alerts</div>
                    <div className="text-xs text-muted-foreground">Get notified when credits run low</div>
                  </div>
                </div>
                <Switch checked={notifications} onCheckedChange={toggleNotif} />
              </div>
            </CardContent>
          </Card>

          {/* ── 6. Help & Feedback ── */}
          <Card className="overflow-hidden border-0 shadow-md">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <HelpCircle className="h-5 w-5 text-primary" />
                <h3 className="text-base font-semibold text-foreground">Help & Support</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" className="h-auto py-3 flex flex-col items-center gap-1.5" onClick={() => window.open('https://creatop.ai/guides', '_blank')}>
                  <HelpCircle className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs font-medium">Help Center</span>
                </Button>
                <Button variant="outline" className="h-auto py-3 flex flex-col items-center gap-1.5" onClick={() => window.open('mailto:support@creatop.ai', '_blank')}>
                  <MessageSquare className="h-5 w-5 text-muted-foreground" />
                  <span className="text-xs font-medium">Send Feedback</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* ── 7. About ── */}
          <Card className="overflow-hidden border-0 shadow-md">
            <CardContent className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <Info className="h-5 w-5 text-muted-foreground" />
                <h3 className="text-base font-semibold text-foreground">About</h3>
              </div>
              <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                <div className="flex justify-between rounded-lg p-2.5 transition hover:bg-muted/50">
                  <span>Version</span><span className="text-foreground font-medium">1.2.0</span>
                </div>
                <div className="flex justify-between rounded-lg p-2.5 transition hover:bg-muted/50 cursor-pointer">
                  <span>Terms of Service</span><ExternalLink className="h-4 w-4" />
                </div>
                <div className="flex justify-between rounded-lg p-2.5 transition hover:bg-muted/50 cursor-pointer" onClick={() => navigate('/privacy')}>
                  <span>Privacy Policy</span><ExternalLink className="h-4 w-4" />
                </div>
              </div>
            </CardContent>
          </Card>

        </div>
      </main>
      <Footer />

      {/* Cancel Subscription Dialog */}
      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              Cancel Subscription
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel your {planRoleName} subscription? Your plan benefits will remain active until the end of the current billing period.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>Keep Plan</Button>
            <Button variant="destructive" onClick={handleCancelSubscription} disabled={cancelling}>
              {cancelling ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : null}
              Yes, Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default SettingsPage;
