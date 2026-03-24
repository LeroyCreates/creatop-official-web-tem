import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage, type Language } from "@/contexts/LanguageContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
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
} from "lucide-react";

/* ── Mock data (replace with real API later) ── */
const mockPlan = {
  name: "Free",
  validUntil: "—",
  charges: [
    { id: "1", date: "2026-03-10", amount: "$0.00", description: "Free plan activated" },
  ],
};

const mockCredits = {
  balance: 50,
  records: [
    { id: "1", type: "Video Analysis", date: "2026-03-20", cost: -5, color: "bg-blue-500" },
    { id: "2", type: "Script Generation", date: "2026-03-19", cost: -3, color: "bg-emerald-500" },
    { id: "3", type: "Deep Chat", date: "2026-03-18", cost: -2, color: "bg-violet-500" },
    { id: "4", type: "Banned Words Check", date: "2026-03-17", cost: -1, color: "bg-amber-500" },
  ],
};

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
  const { isAuthenticated, user, logout, setShowLoginModal } = useAuth();
  const { language, setLanguage } = useLanguage();
  const [notifications, setNotifications] = useState(() => localStorage.getItem("creatop_notif") === "true");
  const [chargeOpen, setChargeOpen] = useState(false);
  const [usageOpen, setUsageOpen] = useState(false);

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
                {mockPlan.name}
              </span>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Valid until</span>
                <span className="font-medium text-foreground">{mockPlan.validUntil}</span>
              </div>

              <Collapsible open={chargeOpen} onOpenChange={setChargeOpen}>
                <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg bg-background/60 px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted">
                  Charge History
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${chargeOpen ? "rotate-180" : ""}`} />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 space-y-2">
                    {mockPlan.charges.map((c) => (
                      <div key={c.id} className="flex items-center justify-between rounded-lg bg-background/60 px-3 py-2 text-sm">
                        <div>
                          <span className="text-foreground">{c.description}</span>
                          <span className="ml-2 text-xs text-muted-foreground">{c.date}</span>
                        </div>
                        <span className="font-medium text-foreground">{c.amount}</span>
                      </div>
                    ))}
                  </div>
                </CollapsibleContent>
              </Collapsible>

              <Button variant="outline" size="sm" className="w-full rounded-full sm:w-auto">
                Manage Plan
              </Button>
            </CardContent>
          </Card>

          {/* ── 3. Credits Status ── */}
          <Card className="border-border/60 bg-emerald-50/40 dark:bg-emerald-950/20">
            <CardHeader className="flex-row items-center justify-between gap-3 space-y-0 pb-2">
              <div className="flex items-center gap-3">
                <Coins className="h-5 w-5 text-primary" />
                <CardTitle className="text-base">Credits Status</CardTitle>
              </div>
              <span className="text-2xl font-bold text-foreground">{mockCredits.balance}</span>
            </CardHeader>
            <CardContent>
              <Collapsible open={usageOpen} onOpenChange={setUsageOpen}>
                <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg bg-background/60 px-3 py-2 text-sm font-medium text-foreground transition hover:bg-muted">
                  Usage Record
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${usageOpen ? "rotate-180" : ""}`} />
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="mt-2 space-y-2">
                    {mockCredits.records.map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded-lg bg-background/60 px-3 py-2 text-sm">
                        <div className="flex items-center gap-2">
                          <span className={`inline-block h-2 w-2 rounded-full ${r.color}`} />
                          <span className="text-foreground">{r.type}</span>
                          <span className="text-xs text-muted-foreground">{r.date}</span>
                        </div>
                        <span className="font-medium text-destructive">{r.cost}</span>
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
              <CardTitle className="text-base">Notification Settings</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-medium text-foreground">Push Notifications</div>
                  <div className="text-xs text-muted-foreground">Receive updates and tips</div>
                </div>
                <Switch checked={notifications} onCheckedChange={toggleNotif} />
              </div>
            </CardContent>
          </Card>

          {/* ── 6. About App ── */}
          <Card className="border-border/60 bg-muted/40">
            <CardHeader className="flex-row items-center gap-3 space-y-0 pb-2">
              <Info className="h-5 w-5 text-primary" />
              <CardTitle className="text-base">About</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Version</span>
                <span className="font-medium text-foreground">1.0.0</span>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button variant="outline" size="sm" className="w-full rounded-full sm:w-auto" onClick={() => navigate("/privacy")}>
                  Privacy Policy
                  <ExternalLink className="ml-1.5 h-3 w-3" />
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full rounded-full sm:w-auto"
                  onClick={() => window.open("mailto:support@creatop.ai")}
                >
                  Contact Team
                  <ExternalLink className="ml-1.5 h-3 w-3" />
                </Button>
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
