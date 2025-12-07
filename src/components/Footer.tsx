import { useLanguage } from "@/contexts/LanguageContext";
import { Link } from "react-router-dom";

export const Footer = () => {
  const { t } = useLanguage();
  
  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  
  return (
    <footer className="bg-secondary text-secondary-foreground">
      <div className="container mx-auto px-6 lg:px-20 py-16">
        
        {/* Internal Links */}
        <div className="flex flex-wrap justify-center gap-6 mb-8 text-sm">
          <a href="/#features" className="hover:text-primary transition-colors">
            {t.nav?.features || 'Features'}
          </a>
          <a href="/#pricing" className="hover:text-primary transition-colors">
            {t.nav?.pricing || 'Pricing'}
          </a>
          <a href="/#faq" className="hover:text-primary transition-colors">
            {t.nav?.faq || 'FAQ'}
          </a>
        </div>
        
        {/* Bottom */}
        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4 text-sm opacity-80">
          <div>{t.footer.copyright}</div>
          <div className="flex gap-6">
            <Link 
              to="/privacy" 
              onClick={handleScrollToTop}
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
