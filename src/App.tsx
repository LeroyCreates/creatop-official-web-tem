import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { BillingProvider } from "@/contexts/BillingContext";
import { HelmetProvider } from "react-helmet-async";
import { Suspense, lazy, useEffect } from "react";
import { LoginModal } from "@/components/LoginModal";
import { ResourcesLayout } from "@/components/ResourcesLayout";
import { FreeToolLayout } from "@/components/FreeToolLayout";
import { MobileBottomBar } from "@/components/MobileBottomBar";
import { LangSync } from "@/components/LangSync";
import { analytics } from "@/services/analyticsService";
import { SUPPORTED_PREFIXES } from "@/utils/i18n";
import Index from "./pages/Index";

/** Fires analytics.pageView on every SPA route change */
const RouteTracker = () => {
  const location = useLocation();
  useEffect(() => {
    analytics.pageView(location.pathname + location.search);
  }, [location.pathname, location.search]);
  return null;
};

const Privacy = lazy(() => import("./pages/Privacy"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const PaymentCancel = lazy(() => import("./pages/PaymentCancel"));
const CollectionPage = lazy(() => import("./pages/CollectionPage"));
const ToolsPage = lazy(() => import("./pages/ToolsPage"));
const ToolDetailPage = lazy(() => import("./pages/ToolDetailPage"));
const ToolWorkspacePage = lazy(() => import("./pages/ToolWorkspacePage"));
const ContentArticlePage = lazy(() => import("./pages/ContentArticlePage"));
const AuthCallback = lazy(() => import("./pages/AuthCallback"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const LibraryPage = lazy(() => import("./pages/LibraryPage").then(m => ({ default: m.LibraryPage })));
const ResourcesPage = lazy(() => import("./pages/ResourcesPage"));

// Referral & Invite system
const ReferralPage = lazy(() => import("./pages/ReferralPage"));
const InviteLandingPage = lazy(() => import("./pages/InviteLandingPage"));

// Free tools
const FreeToolsIndex = lazy(() => import("./pages/FreeToolsIndex"));
const FT_BackgroundRemover = lazy(() => import("./pages/free-tools/BackgroundRemover"));
const FT_ImageCompressor = lazy(() => import("./pages/free-tools/ImageCompressor"));
const FT_WatermarkRemover = lazy(() => import("./pages/free-tools/WatermarkRemover"));
const FT_ThumbnailMaker = lazy(() => import("./pages/free-tools/ThumbnailMaker"));
const FT_ColorPaletteGenerator = lazy(() => import("./pages/free-tools/ColorPaletteGenerator"));
const FT_VideoToGif = lazy(() => import("./pages/free-tools/VideoToGif"));
const FT_CharacterCounter = lazy(() => import("./pages/free-tools/CharacterCounter"));
const FT_HashtagGenerator = lazy(() => import("./pages/free-tools/HashtagGenerator"));
const FT_UsernameGenerator = lazy(() => import("./pages/free-tools/UsernameGenerator"));
const FT_BestTimeToPost = lazy(() => import("./pages/free-tools/BestTimeToPost"));
const FT_EngagementCalculator = lazy(() => import("./pages/free-tools/EngagementCalculator"));
const FT_ScriptTimer = lazy(() => import("./pages/free-tools/ScriptTimer"));
const FT_UtmBuilder = lazy(() => import("./pages/free-tools/UtmBuilder"));
const FT_BannedWordsChecker = lazy(() => import("./pages/free-tools/BannedWordsBasicChecker"));
const FT_VideoDownload = lazy(() => import("./pages/free-tools/VideoDownload"));
const FT_AudioExtract = lazy(() => import("./pages/free-tools/AudioExtract"));
const TikTokScriptGeneratorChatGPT = lazy(() => import("./pages/TikTokScriptGeneratorChatGPT"));

const queryClient = new QueryClient();

const RouteLoader = () => (
  <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">Loading…</div>
);

/** All application routes (shared between default and language-prefixed paths) */
const AppRoutes = () => (
  <Routes>
    <Route path="/" element={<Index />} />
    <Route path="/auth/callback" element={<AuthCallback />} />
    {/* Referral & Invite system */}
    <Route path="/referral" element={<ReferralPage />} />
    <Route path="/invite" element={<InviteLandingPage />} />
    {/* Legacy redirects kept for backwards compat */}
    <Route path="/blog" element={<ResourcesLayout><CollectionPage collection="blog" /></ResourcesLayout>} />
    <Route path="/blog/:slug" element={<ResourcesLayout><ContentArticlePage collection="blog" /></ResourcesLayout>} />
    <Route path="/guides" element={<ResourcesLayout><CollectionPage collection="guides" /></ResourcesLayout>} />
    <Route path="/guides/:slug" element={<ResourcesLayout><ContentArticlePage collection="guides" /></ResourcesLayout>} />
    {/* Canonical /resources/* routes */}
    <Route path="/resources" element={<ResourcesPage />} />
    <Route path="/resources/blog" element={<ResourcesLayout><CollectionPage collection="blog" /></ResourcesLayout>} />
    <Route path="/resources/blog/:slug" element={<ResourcesLayout><ContentArticlePage collection="blog" /></ResourcesLayout>} />
    <Route path="/resources/guides" element={<ResourcesLayout><CollectionPage collection="guides" /></ResourcesLayout>} />
    <Route path="/resources/guides/:slug" element={<ResourcesLayout><ContentArticlePage collection="guides" /></ResourcesLayout>} />
    <Route path="/resources/templates" element={<ResourcesLayout><CollectionPage collection="templates" /></ResourcesLayout>} />
    <Route path="/resources/templates/:slug" element={<ResourcesLayout><ContentArticlePage collection="templates" /></ResourcesLayout>} />
    <Route path="/resources/compare" element={<ResourcesLayout><CollectionPage collection="compare" /></ResourcesLayout>} />
    <Route path="/resources/compare/:slug" element={<ResourcesLayout><ContentArticlePage collection="compare" /></ResourcesLayout>} />
    <Route path="/resources/examples" element={<ResourcesLayout><CollectionPage collection="examples" /></ResourcesLayout>} />
    <Route path="/resources/examples/:slug" element={<ResourcesLayout><ContentArticlePage collection="examples" /></ResourcesLayout>} />
    {/* Old flat routes still work (sidebar added) */}
    <Route path="/templates" element={<ResourcesLayout><CollectionPage collection="templates" /></ResourcesLayout>} />
    <Route path="/templates/:slug" element={<ResourcesLayout><ContentArticlePage collection="templates" /></ResourcesLayout>} />
    <Route path="/compare" element={<ResourcesLayout><CollectionPage collection="compare" /></ResourcesLayout>} />
    <Route path="/compare/:slug" element={<ResourcesLayout><ContentArticlePage collection="compare" /></ResourcesLayout>} />
    <Route path="/examples" element={<ResourcesLayout><CollectionPage collection="examples" /></ResourcesLayout>} />
    <Route path="/examples/:slug" element={<ResourcesLayout><ContentArticlePage collection="examples" /></ResourcesLayout>} />
    {/* Free tools */}
    <Route path="/free-tools" element={<FreeToolsIndex />} />
    <Route path="/free-tools/background-remover" element={<FreeToolLayout toolSlug="background-remover"><FT_BackgroundRemover /></FreeToolLayout>} />
    <Route path="/free-tools/image-compressor" element={<FreeToolLayout toolSlug="image-compressor"><FT_ImageCompressor /></FreeToolLayout>} />
    <Route path="/free-tools/watermark-remover" element={<FreeToolLayout toolSlug="watermark-remover"><FT_WatermarkRemover /></FreeToolLayout>} />
    <Route path="/free-tools/thumbnail-maker" element={<FreeToolLayout toolSlug="thumbnail-maker"><FT_ThumbnailMaker /></FreeToolLayout>} />
    <Route path="/free-tools/color-palette-generator" element={<FreeToolLayout toolSlug="color-palette-generator"><FT_ColorPaletteGenerator /></FreeToolLayout>} />
    <Route path="/free-tools/video-to-gif" element={<FreeToolLayout toolSlug="video-to-gif"><FT_VideoToGif /></FreeToolLayout>} />
    <Route path="/free-tools/character-counter" element={<FreeToolLayout toolSlug="character-counter"><FT_CharacterCounter /></FreeToolLayout>} />
    <Route path="/free-tools/hashtag-generator" element={<FreeToolLayout toolSlug="hashtag-generator"><FT_HashtagGenerator /></FreeToolLayout>} />
    <Route path="/free-tools/username-generator" element={<FreeToolLayout toolSlug="username-generator"><FT_UsernameGenerator /></FreeToolLayout>} />
    <Route path="/free-tools/best-time-to-post" element={<FreeToolLayout toolSlug="best-time-to-post"><FT_BestTimeToPost /></FreeToolLayout>} />
    <Route path="/free-tools/engagement-calculator" element={<FreeToolLayout toolSlug="engagement-calculator"><FT_EngagementCalculator /></FreeToolLayout>} />
    <Route path="/free-tools/script-timer" element={<FreeToolLayout toolSlug="script-timer"><FT_ScriptTimer /></FreeToolLayout>} />
    <Route path="/free-tools/utm-builder" element={<FreeToolLayout toolSlug="utm-builder"><FT_UtmBuilder /></FreeToolLayout>} />
    <Route path="/free-tools/banned-words-checker" element={<FreeToolLayout toolSlug="banned-words-checker"><FT_BannedWordsChecker /></FreeToolLayout>} />
    <Route path="/free-tools/video-download" element={<FreeToolLayout toolSlug="video-download"><FT_VideoDownload /></FreeToolLayout>} />
    <Route path="/free-tools/audio-extract" element={<FreeToolLayout toolSlug="audio-extract"><FT_AudioExtract /></FreeToolLayout>} />

    <Route path="/tools" element={<ToolsPage />} />
    <Route path="/tools/:slug" element={<ToolDetailPage />} />
    <Route path="/tools/:slug/use" element={<ToolWorkspacePage />} />
    <Route path="/library" element={<LibraryPage />} />
    <Route path="/settings" element={<SettingsPage />} />
    <Route path="/privacy" element={<Privacy />} />
    <Route path="/pay-msg/payment-success" element={<PaymentSuccess />} />
    <Route path="/pay-msg/payment-cancel" element={<PaymentCancel />} />
    {/* Brand keyword comparison pages */}
    <Route path="/tiktok-script-generator-chatgpt" element={<TikTokScriptGeneratorChatGPT />} />
    <Route path="*" element={<NotFound />} />
  </Routes>
);

/** Wrapper that reads language from URL pathname and syncs with context */
const LangAwareRoutes = () => {
  const location = useLocation();
  // Extract the first path segment to check if it's a language prefix
  const firstSegment = location.pathname.split("/").filter(Boolean)[0];
  const isLangRoute = firstSegment && SUPPORTED_PREFIXES.includes(firstSegment) && firstSegment !== "en";
  return (
    <>
      <LangSync urlLang={isLangRoute ? firstSegment : undefined} />
      <AppRoutes />
    </>
  );
};

const App = () => (
  <HelmetProvider>
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <BillingProvider>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <LoginModal />
              <BrowserRouter>
                <RouteTracker />
                <Suspense fallback={<RouteLoader />}>
                  <Routes>
                    {/* Language-prefixed routes: /zh/*, /ja/*, /fr/*, etc. */}
                    {SUPPORTED_PREFIXES.filter(p => p !== "en").map(prefix => (
                      <Route key={prefix} path={`/${prefix}/*`} element={<LangAwareRoutes />} />
                    ))}
                    {/* Default routes (English, no prefix) */}
                    <Route path="/*" element={<LangAwareRoutes />} />
                  </Routes>
                </Suspense>
                <MobileBottomBar />
              </BrowserRouter>
            </TooltipProvider>
          </BillingProvider>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
