import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage, type Language } from "@/contexts/LanguageContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { format } from "date-fns";
import {
  User,
  CreditCard,
  Coins,
  Globe,
  Bell,
  Info,
  LogOut,
  ChevronDown,
  BadgeCheck,
  ExternalLink,
  Loader2
} from "lucide-react";
import { billingService, CreditsTransaction, PayOrder } from "@/services/billingService";

const languageLabels: Record<Language, string> = {
  "zh-CN": "简体中文",
  en: "English",
  id: "Bahasa Indonesia",
  fr: "Français",
  ja: "日本語",
  es: "Español",
  de: "Deutsch",
  pt: "Português",
  ru: "Русский",
  ar: "العربية",
};

const SettingsPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, balance, logout, setShowLoginModal } = useAuth();
  const { language, setLanguage } = useLanguage();
  
  const [notifications, setNotifications] = useState(() => localStorage.getItem("creatop_notif") === "true");
  
  const [chargeOpen, setChargeOpen] = useState(false);
  const [usageOpen, setUsageOpen] = useState(false);
  
  const [orders, setOrders] = useState<PayOrder[]>([]);
  const [credits, setCredits] = useState<CreditsTransaction[]>([]);
  const [loadingData, setLoadingData] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      loadBillingData();
    }
  }, [isAuthenticated]);

  const loadBillingData = async () => {
    setLoadingData(true);
    try {
      const [_orders, _credits] = await Promise.all([
        billingService.getPaymentOrders(),
        billingService.getCreditsHistory()
      ]);
      setOrders(_orders);
      setCredits(_credits);
    } catch (e) {
      console.warn(e);
    } finally {
      setLoadingData(false);
    }
  };

  const toggleNotif = (v: boolean) => {
    setNotifications(v);
    localStorage.setItem("creatop_notif", String(v));
  };

  /* ── Not logged in ── */
  if (!isAuthenticated || !user) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-[80vh] items-center justify-center px-4 pt-24">
          <Card className="w-full max-w-md text-center">
            <CardHeader>
              <CardTitle className="text-xl">Sign in to view settings</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="mb-6 text-sm text-muted-foreground">
                Please sign in with your Google account to access your settings and manage your plan.
              </p>
              <Button className="w-full rounded-full" onClick={() => setShowLoginModal(true)}>
                Sign in with Google
              </Button>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-2xl px-4 pb-20 pt-28 sm:px-6">
        <h1 className="mb-8 text-2xl font-bold text-foreground sm:text-3xl">Settings</h1>

        <div className="flex flex-col gap-5">
          {/* ── 1. Personal Info ── */}
          <Card className="border-border/60 bg-blue-50/40 dark:bg-blue-950/20">
            <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
              <User className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Personal Info</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-3">
                {user.avatar ? (
                  <img src={user.avatar} alt="" className="h-14 w-14 rounded-full ring-2 ring-primary/20" />
                ) : (
                  <div className="flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-xl font-bold text-primary">
                    {(user.userName || user.email || "?")[0].toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-base font-semibold text-foreground">{user.userName}</span>
                    <BadgeCheck className="h-4 w-4 shrink-0 text-primary" />
                  </div>
                  <div className="truncate text-sm text-muted-foreground">{user.email}</div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full shrink-0 rounded-full text-destructive hover:text-destructive sm:w-auto"
                onClick={logout}
              >
                <LogOut className="mr-1.5 h-3.5 w-3.5" />
                Log out
              </Button>
            </CardContent>
          </Card>

          {/* ── 2. Plan Info ── */}
          <Card className="border-border/60 bg-yellow-50/40 dark:bg-yellow-950/20">
            <CardHeader className="flex-row items-center justify-between gap-3 space-y-0 pb-2">
              <div className="flex items-center gap-3">
                <CreditCard className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">Plan Info</CardTitle>
              </div>
              <span className="rounded-full bg-primary/10 px-3 py-0.5 text-xs font-semibold text-primary">
                Starter
              </span>
            </CardHeader>
            <CardContent className="space-y-3">
              <Collapsible open={chargeOpen} onOpenChange={setChargeOpen}>
                <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg bg-background/60 px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted">
                  Charge History
                  {loadingData && chargeOpen ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${chargeOpen ? "rotate-180" : ""}`} />}
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 space-y-2">
                    {orders.length === 0 ? <p className="text-xs text-muted-foreground p-3 text-center">No recent orders</p> : orders.map((o) => (
                      <div key={o.id} className="flex items-center justify-between rounded-lg border border-border/50 bg-background/40 px-3 py-2 text-sm">
                        <div className="flex flex-col">
                           <span className="text-foreground font-medium capitalize">{o.payType || 'Top Up'}</span>
                           <span className="text-[10px] text-muted-foreground">{o.createTime ? format(new Date(o.createTime), 'PP p') : 'Recent'}</span>
                        </div>
                        <span className="font-semibold text-emerald-600">+{o.amount} {o.currencyCode}</span>
                      </div>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </CardContent>
            <div className="border-t border-border/40 bg-background/20 px-6 py-3">
              <Button variant="ghost" className="h-auto w-full justify-between p-0 text-sm font-medium text-primary hover:bg-transparent hover:text-primary-glow" asChild>
                <a href="#pricing">
                  Upgrade Plan <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </Button>
            </div>
          </Card>

          {/* ── 3. Credits Info ── */}
          <Card className="border-border/60 bg-emerald-50/40 dark:bg-emerald-950/20">
            <CardHeader className="flex-row items-center justify-between gap-3 space-y-0 pb-2">
              <div className="flex items-center gap-3">
                <Coins className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">Credits Balance</CardTitle>
              </div>
              <span className="text-2xl font-bold text-foreground">{balance !== null ? balance : '-'}</span>
            </CardHeader>
            <CardContent>
              <Collapsible open={usageOpen} onOpenChange={setUsageOpen}>
                <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg bg-background/60 px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted">
                  Usage Record
                  {loadingData && usageOpen ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${usageOpen ? "rotate-180" : ""}`} />}
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 space-y-2">
                    {credits.length === 0 ? <p className="text-xs text-muted-foreground p-3 text-center">No recent usage</p> : credits.map((r, i) => (
                      <div key={r.id || i} className="flex items-center justify-between rounded-lg border border-border/50 bg-background/40 px-3 py-2 text-sm">
                        <div className="flex flex-col">
                          <span className="text-foreground font-medium capitalize">{r.operationSourceName || r.costType}</span>
                          <span className="text-[10px] text-muted-foreground">{r.createTime ? format(new Date(r.createTime), 'PP p') : 'Recent'}</span>
                        </div>
                        <span className="font-semibold text-destructive">{r.amount}</span>
                      </div>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>
            </CardContent>
          </Card>

          {/* ── 4. Language & Region ── */}
          <Card className="border-border/60 bg-purple-50/40 dark:bg-purple-950/20">
            <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
              <Globe className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Language & Region</CardTitle>
            </CardHeader>
            <CardContent>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
              >
                {(Object.entries(languageLabels) as [Language, string][]).map(([code, label]) => (
                  <option key={code} value={code}>
                    {label}
                  </option>
                ))}
              </select>
            </CardContent>
          </Card>

          {/* ── 5. Notification Settings ── */}
          <Card className="border-border/60 bg-orange-50/40 dark:bg-orange-950/20">
            <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
              <Bell className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">Notifications</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-sm font-medium text-foreground">Plan Updates</div>
                  <div className="text-xs text-muted-foreground">Receive alerts when credits run low</div>
                </div>
                <Switch checked={notifications} onCheckedChange={toggleNotif} />
              </div>
            </CardContent>
          </Card>

          {/* ── 6. About & Help ── */}
          <Card className="border-border/60 bg-muted/40">
            <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
              <Info className="h-5 w-5 text-muted-foreground" />
              <CardTitle className="text-base text-foreground">About</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm text-muted-foreground">
              <div className="flex justify-between rounded-lg p-2 transition hover:bg-muted">
                <span>Version</span>
                <span>1.0.0-beta</span>
              </div>
              <div className="flex justify-between rounded-lg p-2 transition hover:bg-muted">
                <span>Terms of Service</span>
                <ExternalLink className="h-4 w-4" />
              </div>
              <div className="flex justify-between rounded-lg p-2 transition hover:bg-muted">
                <span>Privacy Policy</span>
                <ExternalLink className="h-4 w-4" />
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </>
  );
};

export default SettingsPage;