import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import heroAnimation from "@/assets/hero-animation.png";
import { useLanguage } from "@/contexts/LanguageContext";
import { analytics } from "@/services/analyticsService";

export const Hero = () => {
  const { t } = useLanguage();
  
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
      <div className="absolute top-20 right-10 w-[500px] h-[500px] bg-primary/20 rounded-full blur-[80px] pointer-events-none" />
      
      <div className="container mx-auto px-6 lg:px-20 py-20 lg:py-32">
        <div className="grid lg:grid-cols-[1.2fr,1fr] gap-12 items-center">
          {/* Left: Content */}
          <div className="animate-fade-in space-y-8">
            <h1 className="text-3xl lg:text-5xl font-bold leading-tight whitespace-nowrap">
              {t.hero.title}
            </h1>
            
            <div className="space-y-4">
              <p className="text-xl lg:text-2xl text-muted-foreground">
                {t.hero.subtitle}
              </p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                size="lg" 
                className="text-lg px-8 py-6 shadow-lg hover:shadow-xl transition-all"
                asChild
              >
                <a
                  href="https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => analytics.ctaClick('chrome_extension', 'hero', 'chrome_store')}
                >
                  <Download className="mr-2 h-5 w-5" />
                  {t.hero.cta}
                </a>
              </Button>
            </div>
            
            <div className="space-y-3 pt-4">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-5 h-5 rounded-full bg-success/20 flex items-center justify-center">
                  <span className="text-success text-xs">✓</span>
                </div>
                <span>{t.hero.achievement}</span>
              </div>
            </div>
          </div>
          
          {/* Right: Product Image - SEO Optimized */}
          <div className="relative animate-slide-in-right">
            <img 
              src={heroAnimation} 
              alt={t.hero.imageAlt}
              width={600}
              height={400}
              loading="eager"
              decoding="async"
              className="w-full h-auto rounded-2xl shadow-2xl"
            />
          </div>
        </div>
      </div>
    </section>
  );
};
