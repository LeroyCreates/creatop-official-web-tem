import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import {
  getReferralCode,
  getPointsBalance,
  getReferralDashboard,
  getPointsTransactions,
  spendPoints,
  getWhatsAppShareUrl,
  getTwitterShareUrl,
  getTelegramShareUrl,
  getEmailShareUrl,
  type ReferralCode,
  type PointsBalance,
  type DashboardData,
  type PointsTransaction,
} from '@/services/referralService';
import {
  Gift, Copy, Check, Users, UserCheck, Clock, Zap, ArrowRight,
  Send, Mail, Share2, Star, TrendingUp, Coins, ExternalLink
} from 'lucide-react';
import { useLanguage } from '@/contexts/LanguageContext';

export default function ReferralPage() {
  const { isAuthenticated, user, setShowLoginModal } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const rp = (t as any).referralPage || {} as any;

  const [referralCode, setReferralCode] = useState<ReferralCode | null>(null);
  const [balance, setBalance] = useState<PointsBalance | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [transactions, setTransactions] = useState<PointsTransaction[]>([]);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!isAuthenticated) { setLoading(false); return; }
    try {
      const [codeRes, balRes, dashRes, txRes] = await Promise.all([
        getReferralCode(),
        getPointsBalance(),
        getReferralDashboard(),
        getPointsTransactions(),
      ]);
      setReferralCode(codeRes);
      setBalance(balRes);
      setDashboard(dashRes);
      setTransactions(txRes?.records || []);
    } catch (e) {
      console.error('Failed to load referral data:', e);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleCopy = async () => {
    if (!referralCode) return;
    try {
      await navigator.clipboard.writeText(referralCode.shareUrl);
      setCopied(true);
      toast({ title: rp.linkCopied || 'Link copied!', description: rp.linkCopiedDesc || 'Share it with your friends to earn points.' });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: rp.copyFailed || 'Copy failed', description: rp.copyFailedDesc || 'Please copy the link manually.', variant: 'destructive' });
    }
  };

  const handleUseFeaturedTool = async () => {
    if (!balance || balance.balance < 150) {
      toast({ title: rp.notEnoughPoints || 'Not enough points', description: rp.notEnoughPointsDesc || 'Invite a friend to earn more!', variant: 'destructive' });
      return;
    }
    try {
      await spendPoints(150);
      toast({ title: rp.featuredToolActivated || '🎉 Featured Tool Activated!', description: rp.featuredToolActivatedDesc || 'You spent 150 points. Enjoy!' });
      loadData();
    } catch {
      toast({ title: 'Error', description: rp.useFeaturedToolError || 'Failed to use Featured Tool.', variant: 'destructive' });
    }
  };

  // ---- NOT LOGGED IN ----
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container mx-auto max-w-4xl px-4 py-20 text-center">
          <div className="text-6xl mb-6">🎁</div>
          <h1 className="text-4xl font-bold mb-4">{rp.title || "Invite Friends, Earn Points"}</h1>
          <p className="text-lg text-muted-foreground mb-8 max-w-md mx-auto">
            {rp.subtitle || "Share Creatop with friends. You both get rewarded — they get more!"}
          </p>
          <Button size="lg" onClick={() => setShowLoginModal(true)} className="px-8">
            {rp.signInToGet || "Sign in to Get Your Invite Link"}
          </Button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">{rp.loading || "Loading..."}</p>
      </div>
    );
  }

  const d = dashboard?.summary;
  const shareUrl = referralCode?.shareUrl || '';

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto max-w-5xl px-4 py-8 space-y-8">

        {/* ===== HERO ===== */}
        <div className="rounded-2xl bg-gradient-to-br from-primary to-primary/80 p-8 text-primary-foreground">
          <h1 className="text-2xl md:text-3xl font-bold mb-2">{rp.title || "Invite Friends, Earn Points"} 🎁</h1>
          <p className="opacity-90 mb-6">{rp.subtitle || "Share Creatop with friends. You both get rewarded — they get more!"}</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {[
              { num: balance?.balance ?? 0, label: rp.pointsBalance || 'Points Balance', icon: Coins },
              { num: d?.totalInvited ?? 0, label: rp.friendsInvited || 'Friends Invited', icon: Users },
              { num: d?.totalActivated ?? 0, label: rp.activated || 'Activated', icon: UserCheck },
              { num: balance?.featuredToolUses ?? 0, label: rp.toolUses || 'Tool Uses', icon: Zap },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <s.icon className="w-5 h-5 mx-auto mb-1 opacity-80" />
                <div className="text-3xl font-extrabold">{s.num}</div>
                <div className="text-xs opacity-80 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ===== SHARE SECTION ===== */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Share2 className="w-5 h-5" /> {rp.shareTitle || "Share Your Invite Link"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">
              {rp.friendGets || <>Your friend gets <strong className="text-primary">300 points + 1 free Featured Tool</strong>!</>}
            </p>
            <div className="flex gap-2">
              <input
                readOnly
                value={shareUrl}
                className="flex-1 rounded-lg border bg-muted px-4 py-2.5 text-sm font-mono select-all"
              />
              <Button onClick={handleCopy} variant={copied ? 'default' : 'outline'} className="gap-2 shrink-0">
                {copied ? <><Check className="w-4 h-4" /> {rp.copied || "Copied!"}</> : <><Copy className="w-4 h-4" /> {rp.copyLink || "Copy Link"}</>}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {[
                { label: 'WhatsApp', href: getWhatsAppShareUrl(shareUrl), color: 'hover:bg-green-50 hover:text-green-600 hover:border-green-300' },
                { label: 'Twitter / X', href: getTwitterShareUrl(shareUrl), color: 'hover:bg-blue-50 hover:text-blue-500 hover:border-blue-300' },
                { label: 'Telegram', href: getTelegramShareUrl(shareUrl), color: 'hover:bg-sky-50 hover:text-sky-600 hover:border-sky-300' },
                { label: 'Email', href: getEmailShareUrl(shareUrl), color: 'hover:bg-red-50 hover:text-red-500 hover:border-red-300' },
              ].map((ch) => (
                <a
                  key={ch.label}
                  href={ch.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${ch.color}`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {ch.label}
                </a>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ===== HOW IT WORKS ===== */}
        <Card>
          <CardHeader>
            <CardTitle>{rp.howItWorks || "How It Works"}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {[
                { icon: '📤', title: rp.step1Title || 'You Share', desc: rp.step1Desc || 'Send your invite link', reward: '' },
                { icon: '✅', title: rp.step2Title || 'Friend Registers', desc: rp.step2Desc || 'via Google login', reward: rp.step2Reward || 'You +100 · Friend +300' },
                { icon: '⚡', title: rp.step3Title || 'Friend Uses AI Tool', desc: rp.step3Desc || 'First tool activation', reward: rp.step3Reward || 'You +150 · Friend: Free Tool!' },
                { icon: '🎯', title: rp.step4Title || 'Use Featured Tool', desc: rp.step4Desc || '150 pts = 1 use', reward: rp.step4Reward || 'Auto-deducted' },
              ].map((step, i) => (
                <div key={i} className="flex flex-col items-center text-center p-4 rounded-xl bg-muted/50">
                  <span className="text-3xl mb-2">{step.icon}</span>
                  <h4 className="font-semibold text-sm">{step.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1">{step.desc}</p>
                  {step.reward && (
                    <p className="text-xs font-bold text-primary mt-2">{step.reward}</p>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* ===== POINTS + STATS GRID ===== */}
        <div className="grid md:grid-cols-2 gap-6">
          {/* Points Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><Coins className="w-5 h-5" /> {rp.myPoints || "My Points"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <span className="text-5xl font-extrabold text-primary">{balance?.balance ?? 0}</span>
                <span className="text-muted-foreground ml-2">{rp.points || "points"}</span>
              </div>
              <p className="text-sm text-muted-foreground">
                {rp.availableFor || "Available for"} <strong className="text-green-600">{balance?.featuredToolUses ?? 0} {(balance?.featuredToolUses ?? 0) !== 1 ? (rp.featuredToolUses || "Featured Tool uses") : (rp.featuredToolUse || "Featured Tool use")}</strong> {rp.ptsEach || "(150 pts each)"}
              </p>
              <Button
                className="w-full"
                size="lg"
                disabled={!balance || balance.balance < 150}
                onClick={handleUseFeaturedTool}
              >
                {balance && balance.balance >= 150
                  ? <><Zap className="w-4 h-4 mr-2" /> {rp.useFeaturedTool || "Use Featured Tool (150 pts)"}</>
                  : <><Gift className="w-4 h-4 mr-2" /> {rp.inviteToEarn || "Invite a friend to earn points!"}</>
                }
              </Button>
              <div className="flex justify-between text-xs text-muted-foreground pt-2 border-t">
                <span>{rp.totalEarned || "Total Earned"}: <strong className="text-green-600">{balance?.totalEarned ?? 0}</strong></span>
                <span>{rp.totalSpent || "Total Spent"}: <strong className="text-destructive">{balance?.totalSpent ?? 0}</strong></span>
              </div>
            </CardContent>
          </Card>

          {/* Stats Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><TrendingUp className="w-5 h-5" /> {rp.inviteStats || "Invite Stats"}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                {[
                  { num: d?.totalInvited ?? 0, label: rp.invited || 'Invited', color: 'text-primary' },
                  { num: d?.totalActivated ?? 0, label: rp.activated || 'Activated', color: 'text-green-600' },
                  { num: d?.totalPending ?? 0, label: rp.pending || 'Pending', color: 'text-amber-500' },
                ].map((s, i) => (
                  <div key={i} className="rounded-xl bg-muted/50 p-4 text-center">
                    <div className={`text-2xl font-extrabold ${s.color}`}>{s.num}</div>
                    <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-primary/5 p-4 text-sm text-primary">
                <strong>💡 {rp.tip || "Each activated friend earns you 250 points — enough for 1 Featured Tool use + change!"}</strong>
              </div>
              <div className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                <strong>{rp.totalPointsFromInvites || "Total points from invites"}:</strong> {d?.totalPointsEarned ?? 0} pts
              </div>
            </CardContent>
          </Card>
        </div>

        {/* ===== REFERRAL LIST ===== */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Users className="w-5 h-5" /> {rp.invitedFriends || "Invited Friends"}</CardTitle>
          </CardHeader>
          <CardContent>
            {(!dashboard?.referrals || dashboard.referrals.length === 0) ? (
              <div className="text-center py-12 text-muted-foreground">
                <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>{rp.noInvitesYet || "No invites yet. Share your link to get started!"}</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-muted-foreground">
                      <th className="text-left py-3 px-2 font-medium">{rp.friend || "Friend"}</th>
                      <th className="text-left py-3 px-2 font-medium">{rp.status || "Status"}</th>
                      <th className="text-left py-3 px-2 font-medium">{rp.pointsEarned || "Points Earned"}</th>
                      <th className="text-left py-3 px-2 font-medium">{rp.joined || "Joined"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.referrals.map((r) => (
                      <tr key={r.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-2">
                          <div className="font-medium">{r.refereeName}</div>
                          <div className="text-xs text-muted-foreground">{r.refereeEmail}</div>
                        </td>
                        <td className="py-3 px-2">
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            r.status === 'ACTIVATED'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${r.status === 'ACTIVATED' ? 'bg-green-500' : 'bg-amber-500'}`} />
                            {r.status === 'ACTIVATED' ? (rp.activated || 'Activated') : (rp.registered || 'Registered')}
                          </span>
                        </td>
                        <td className="py-3 px-2 font-semibold text-green-600">+{r.pointsEarned} pts</td>
                        <td className="py-3 px-2 text-muted-foreground">{new Date(r.registeredAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ===== TRANSACTION HISTORY ===== */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><Star className="w-5 h-5" /> {rp.pointsHistory || "Points History"}</CardTitle>
          </CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Coins className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>{rp.noTransactions || "No transactions yet."}</p>
              </div>
            ) : (
              <div className="space-y-1">
                {transactions.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between py-3 border-b last:border-0">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${
                        tx.type === 'EARN' ? 'bg-green-100' : 'bg-red-100'
                      }`}>
                        {tx.type === 'EARN' ? '📥' : '📤'}
                      </div>
                      <div>
                        <div className="text-sm font-medium">{tx.description || tx.source}</div>
                        <div className="text-xs text-muted-foreground">{new Date(tx.createdAt).toLocaleString()}</div>
                      </div>
                    </div>
                    <span className={`font-bold ${tx.type === 'EARN' ? 'text-green-600' : 'text-destructive'}`}>
                      {tx.type === 'EARN' ? '+' : '-'}{tx.amount} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}