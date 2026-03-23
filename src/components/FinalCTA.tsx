import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { Link } from "react-router-dom";

const CHROME_STORE_URL =
  "https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj";

export const FinalCTA = () => {
  const { t } = useLanguage();
  
  return (
    <section className="relative py-32 overflow-hidden">
      {/* Gradient Background */}
      <div className="absolute inset-0 gradient-primary" />
      
      {/* Content */}
      <div className="relative container mx-auto px-6 lg:px-20 text-center">
        <h2 className="text-3xl lg:text-5xl font-bold text-white mb-8">
          {t.finalCTA.title}
        </h2>
        
        <Button 
          size="lg" 
          className="bg-white text-primary hover:bg-white/90 text-xl px-12 py-8 shadow-2xl hover-lift"
          asChild
        >
          <Link to="/tools">
            <span className="font-bold">Explore tools</span>
          </Link>
        </Button>
        
        <p className="mt-4 text-sm text-white/70">
          Prefer a browser extension?{" "}
          <a
            href={CHROME_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 transition hover:text-white"
          >
            Get it on Chrome Web Store →
          </a>
        </p>
      </div>
    </section>
  );
};
