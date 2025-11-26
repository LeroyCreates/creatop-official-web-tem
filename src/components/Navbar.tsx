import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useNavigate, useLocation, Link } from "react-router-dom";
import logo from "@/assets/logo-transparent.png";

export const Navbar = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      const offset = 80;
      const elementPosition = element.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - offset;

      window.scrollTo({
        top: offsetPosition,
        behavior: "smooth",
      });
    }
  };

  const handleNavClick = (sectionId: string) => {
    if (location.pathname !== '/') {
      // 如果不在首页，先跳转到首页
      navigate('/');
      // 等待页面加载后滚动
      setTimeout(() => {
        scrollToSection(sectionId);
      }, 100);
    } else {
      // 如果在首页，直接滚动
      scrollToSection(sectionId);
    }
  };

  return (
    <nav
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-background/80 backdrop-blur-lg shadow-sm"
          : "bg-transparent"
      }`}
    >
      <div className="container mx-auto px-6 lg:px-20">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 cursor-pointer hover:opacity-80 transition-opacity">
            <img src={logo} alt="Creatop.AI" className="w-10 h-10 object-contain" />
            <span className="text-xl font-bold">Creatop.AI</span>
          </Link>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center gap-8">
            <button
              onClick={() => handleNavClick("features")}
              className="text-foreground/80 hover:text-foreground transition-colors cursor-pointer"
            >
              {t.navbar.features}
            </button>
            <button
              onClick={() => handleNavClick("testimonials")}
              className="text-foreground/80 hover:text-foreground transition-colors cursor-pointer"
            >
              {t.navbar.testimonials}
            </button>
            <button
              onClick={() => handleNavClick("pricing")}
              className="text-foreground/80 hover:text-foreground transition-colors cursor-pointer"
            >
              {t.navbar.pricing}
            </button>
          </div>

          {/* Language Switcher & CTA */}
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
            <Button className="shadow-lg hover:shadow-xl transition-all">
              {t.navbar.cta}
            </Button>
          </div>
        </div>
      </div>
    </nav>
  );
};
