import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

export const FinalCTA = () => {
  const { t } = useLanguage();
  
  return (
    <section className="relative py-32 overflow-hidden">
      {/* Gradient Background */}
      <div className="absolute inset-0 gradient-primary" />
      
      {/* Content */}
      <div className="relative container mx-auto px-6 lg:px-20 text-center">
        <h2 className="text-4xl lg:text-6xl font-bold text-white mb-8">
          {t.finalCTA.title}
        </h2>
        
        <Button 
          size="lg" 
          className="bg-white text-primary hover:bg-white/90 text-xl px-12 py-8 shadow-2xl hover-lift"
        >
          <Download className="mr-3 h-6 w-6" />
          <div className="font-bold">{t.finalCTA.cta}</div>
        </Button>
      </div>
    </section>
  );
};
