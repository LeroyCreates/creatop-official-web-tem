import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { LocalizedLink } from "@/components/LocalizedLink";
import { useScrollReveal } from "@/hooks/useScrollReveal";
import { analytics } from "@/services/analyticsService";

const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj";

export const FinalCTA = () => {
  const { t } = useLanguage();
  const reveal = useScrollReveal({ threshold: 0.2 });

  return (
    <section className="relative py-20 sm:py-32 overflow-hidden">
      {/* Gradient Background */}
      <div className="absolute inset-0 gradient-primary" />

      {/* Animated subtle light effect */}
      <div className="pointer-events-none absolute -top-40 left-1/4 h-80 w-80 rounded-full bg-white/5 blur-[80px] sm:h-[400px] sm:w-[400px]" />
      <div className="pointer-events-none absolute -bottom-40 right-1/4 h-60 w-60 rounded-full bg-white/5 blur-[60px] sm:h-80 sm:w-80" />

      {/* Content */}
      <div ref={reveal.ref} className={`relative container mx-auto px-6 lg:px-20 text-center ${reveal.className}`}>
        <h2 className="text-3xl lg:text-5xl font-bold text-white mb-8">
          {t.finalCTA.title}
        </h2>

        <Button
          size="lg"
          className="btn-shine btn-press bg-white text-primary hover:bg-white/90 text-lg px-8 py-5 sm:text-xl sm:px-12 sm:py-8 shadow-2xl hover-lift"
          asChild
        >
          <LocalizedLink to="/tools" onClick={() => analytics.ctaClick('explore_tools', 'final_cta', '/tools')}>
            <span className="font-bold">{t.finalCTA.cta}</span>
          </LocalizedLink>
        </Button>

        <p className="mt-4 text-sm text-white/70">
          {t.finalCTA.preferExtension || "Prefer a browser extension?"}{" "}
          <a
            href={CHROME_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 transition hover:text-white"
            onClick={() => analytics.ctaClick('chrome_extension', 'final_cta', 'chrome_store')}
          >
            {t.finalCTA.chromeStore || "Get it on Chrome Web Store →"}
          </a>
        </p>
      </div>
    </section>
  );
};
