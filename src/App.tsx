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
import { analytics } from "@/services/analyticsService";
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

const queryClient = new QueryClient();

const RouteLoader = () => (
  <div className="flex min-h-[40vh] items-center justify-center text-sm text-muted-foreground">Loading…</div>
);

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
                    <Route path="/" element={<Index />} />
                    <Route path="/auth/callback" element={<AuthCallback />} />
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
                    <Route path="/tools" element={<ToolsPage />} />
                    <Route path="/tools/:slug" element={<ToolDetailPage />} />
                    <Route path="/tools/:slug/use" element={<ToolWorkspacePage />} />
                    <Route path="/library" element={<LibraryPage />} />
                    <Route path="/settings" element={<SettingsPage />} />
                    <Route path="/privacy" element={<Privacy />} />
                    <Route path="/pay-msg/payment-success" element={<PaymentSuccess />} />
                    <Route path="/pay-msg/payment-cancel" element={<PaymentCancel />} />
                    <Route path="*" element={<NotFound />} />
                  </Routes>
                </Suspense>
              </BrowserRouter>
            </TooltipProvider>
          </BillingProvider>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  </HelmetProvider>
);

export default App;
