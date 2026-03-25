import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { BillingProvider } from "@/contexts/BillingContext";
import { HelmetProvider } from "react-helmet-async";
import { Suspense, lazy } from "react";
import { LoginModal } from "@/components/LoginModal";
import Index from "./pages/Index";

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
                <Suspense fallback={<RouteLoader />}>
                  <Routes>
                    <Route path="/" element={<Index />} />
                    <Route path="/auth/callback" element={<AuthCallback />} />
                    <Route path="/blog" element={<CollectionPage collection="blog" />} />
                    <Route path="/blog/:slug" element={<ContentArticlePage collection="blog" />} />
                    <Route path="/guides" element={<CollectionPage collection="guides" />} />
                    <Route path="/guides/:slug" element={<ContentArticlePage collection="guides" />} />
                    <Route path="/templates" element={<CollectionPage collection="templates" />} />
                    <Route path="/templates/:slug" element={<ContentArticlePage collection="templates" />} />
                    <Route path="/compare" element={<CollectionPage collection="compare" />} />
                    <Route path="/compare/:slug" element={<ContentArticlePage collection="compare" />} />
                    <Route path="/examples" element={<CollectionPage collection="examples" />} />
                    <Route path="/examples/:slug" element={<ContentArticlePage collection="examples" />} />
                    <Route path="/resources" element={<ResourcesPage />} />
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
