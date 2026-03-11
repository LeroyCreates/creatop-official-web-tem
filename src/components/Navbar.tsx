import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";

const homeAnchors = [
  { label: "Product", id: "product" },
];

const contentLinks = [
  { label: "Blog", to: "/blog" },
  { label: "Guides", to: "/guides" },
  { label: "Templates", to: "/templates" },
];

export const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    const offset = 96;
    const top = element.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: "smooth" });
  };

  const handleAnchorClick = (id: string) => {
    if (location.pathname !== "/") {
      navigate(`/#${id}`);
      setTimeout(() => scrollToSection(id), 120);
      return;
    }

    scrollToSection(id);
  };

  return (
    <nav
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        isScrolled ? "border-b border-border/70 bg-white/90 shadow-sm backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="container mx-auto flex h-20 items-center justify-between gap-6 px-4 lg:px-20">
        <Link to="/" className="flex items-center gap-3 transition-opacity hover:opacity-85">
          <img src="/logo.png" alt="Creatop.ai" className="h-10 w-10 object-contain" />
          <div className="text-lg font-semibold leading-none">Creatop.ai</div>
        </Link>

        <div className="hidden items-center gap-7 lg:flex">
          {homeAnchors.map((item) => (
            <button
              key={item.id}
              onClick={() => handleAnchorClick(item.id)}
              className="text-sm font-medium text-muted-foreground transition hover:text-foreground"
            >
              {item.label}
            </button>
          ))}
          {contentLinks.map((item) => (
            <Link key={item.to} to={item.to} className="text-sm font-medium text-muted-foreground transition hover:text-foreground">
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="hidden rounded-full md:inline-flex"
            onClick={() => handleAnchorClick("pricing")}
          >
            View pricing
          </Button>
          <Button asChild className="rounded-full shadow-lg shadow-primary/20">
            <a
              href="https://chromewebstore.google.com/detail/creatop-free-tiktok-video/delhbcobkiagflejjaipegpoeoghpelj"
              target="_blank"
              rel="noopener noreferrer"
            >
              Start free
            </a>
          </Button>
        </div>
      </div>
    </nav>
  );
};
