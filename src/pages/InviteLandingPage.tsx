import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Gift, Users, Zap, Star } from 'lucide-react';

/**
 * Landing page for invited users: /invite?ref=CRT-XXXXXX
 * Shows the value proposition and prompts Google login.
 */
export default function InviteLandingPage() {
  const [searchParams] = useSearchParams();
  const refCode = searchParams.get('ref') || '';
  const { setShowLoginModal, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const ip = (t as any).invitePage || {} as any;

  // Store referral code in localStorage so AuthCallback can pick it up
  useEffect(() => {
    if (refCode) {
      localStorage.setItem('creatop_referral_code', refCode);
    }
  }, [refCode]);

  // If already logged in, redirect to referral dashboard
  useEffect(() => {
    if (isAuthenticated) {
      window.location.href = '/referral';
    }
  }, [isAuthenticated]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center px-4">
      <div className="max-w-lg w-full text-center space-y-8">
        {/* Gift Badge */}
        <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-4 py-2 text-sm font-semibold">
          <Gift className="w-4 h-4" />
          {ip.badge || "Your friend invited you!"}
        </div>

        <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
          {ip.title1 || "Get"} <span className="text-primary">{ip.title2 || "300 Free Points"}</span><br />
          {ip.title3 || "+ 1 Featured Tool Use"}
        </h1>

        <p className="text-lg text-muted-foreground max-w-md mx-auto">
          {ip.subtitle || "AI-powered tools for TikTok Shop, Amazon & Shopify sellers. Sign up now and start creating better content instantly."}
        </p>

        {/* Reward Highlights */}
        <div className="grid grid-cols-3 gap-4 max-w-sm mx-auto">
          {[
            { icon: Star, label: ip.points || '300 Points', sub: ip.pointsSub || 'Instant bonus' },
            { icon: Zap, label: ip.freeUse || '1 Free Use', sub: ip.freeUseSub || 'Featured Tool' },
            { icon: Users, label: ip.bothWin || 'Both Win', sub: ip.bothWinSub || 'You & your friend' },
          ].map((item, i) => (
            <div key={i} className="rounded-xl bg-muted/50 p-3 text-center">
              <item.icon className="w-6 h-6 mx-auto mb-1 text-primary" />
              <div className="text-sm font-bold">{item.label}</div>
              <div className="text-xs text-muted-foreground">{item.sub}</div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <Button
          size="lg"
          className="px-10 text-lg h-14"
          onClick={() => setShowLoginModal(true)}
        >
          {ip.signIn || "Sign in with Google — It's Free"}
        </Button>

        <p className="text-xs text-muted-foreground">
          {ip.terms || "By signing in, you agree to our Terms of Service."}
          {refCode && <span className="block mt-1">{ip.inviteCode || "Invite code"}: <code className="font-mono bg-muted px-1 rounded">{refCode}</code></span>}
        </p>
      </div>
    </div>
  );
}