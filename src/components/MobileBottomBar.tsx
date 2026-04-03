import { useLocation } from "react-router-dom";
import { LocalizedLink } from "@/components/LocalizedLink";
import { Home, Wrench, Star, BookOpen, Settings } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";

// Pages where the bottom bar should be hidden (e.g. full-screen tool workspaces)
const HIDE_ON_PREFIXES = ["/tools/", "/pay-msg/", "/auth/"];

export function MobileBottomBar() {
  const location = useLocation();
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  const BOTTOM_TABS = [
    { label: t.mobileNav.home,      href: "/",            icon: Home     },
    { label: t.mobileNav.freeTools,  href: "/free-tools",   icon: Wrench   },
    { label: t.mobileNav.proTools,   href: "/tools",        icon: Star     },
    { label: t.mobileNav.resources,  href: "/resources",    icon: BookOpen },
    { label: t.mobileNav.settings,   href: "/settings",     icon: Settings },
  ];

  const shouldHide = HIDE_ON_PREFIXES.some((prefix) => location.pathname.startsWith(prefix));
  if (shouldHide) return null;

  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-background/95 backdrop-blur-sm border-t border-border/60"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <div className="flex items-stretch h-[58px]">
        {BOTTOM_TABS.map(({ label, href, icon: Icon }) => {
          // Settings only visible when logged in
          if (href === "/settings" && !isAuthenticated) return null;

          const isActive =
            href === "/"
              ? location.pathname === "/"
              : location.pathname === href ||
                location.pathname.startsWith(href + "/");

          return (
            <LocalizedLink
              key={href}
              to={href}
              className="flex flex-1 flex-col items-center justify-center gap-0.5 transition-colors -webkit-tap-highlight-color-transparent"
              style={{
                color: isActive
                  ? "hsl(var(--primary))"
                  : "hsl(var(--muted-foreground))",
              }}
            >
              <Icon
                className="h-[22px] w-[22px]"
                strokeWidth={isActive ? 2.2 : 1.8}
              />
              <span
                className={`text-[10px] leading-none ${
                  isActive ? "font-semibold" : "font-normal"
                }`}
              >
                {label}
              </span>
            </LocalizedLink>
          );
        })}
      </div>
    </nav>
  );
}
