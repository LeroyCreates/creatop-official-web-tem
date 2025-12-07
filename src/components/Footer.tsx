import { useLanguage } from "@/contexts/LanguageContext";
import { Link } from "react-router-dom";

export const Footer = () => {
  const { t } = useLanguage();
  
  const handlePrivacyClick = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: "smooth" });
    }
  };
  
  return (
    <footer className="bg-secondary text-secondary-foreground">
      <div className="container mx-auto px-6 lg:px-20 py-16">
        
        {/* Internal Links Section */}
        <div className="pb-8 flex flex-wrap justify-center gap-6 text-sm">
          <button 
            onClick={() => scrollToSection('features')}
            className="hover:text-primary transition-colors cursor-pointer"
          >
            {t.nav?.features || 'Features'}
          </button>
          <button 
            onClick={() => scrollToSection('pricing')}
            className="hover:text-primary transition-colors cursor-pointer"
          >
            {t.nav?.pricing || 'Pricing'}
          </button>
          <button 
            onClick={() => scrollToSection('faq')}
            className="hover:text-primary transition-colors cursor-pointer"
          >
            {t.nav?.faq || 'FAQ'}
          </button>
        </div>
        
        {/* Bottom */}
        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm opacity-80">
          <div>{t.footer.copyright}</div>
          <div className="flex gap-6">
            <Link 
              to="/privacy" 
              onClick={handlePrivacyClick}
              className="hover:text-primary transition-colors"
            >
              {t.footer.privacy}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
