import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { LocalizedLink } from "@/components/LocalizedLink";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Menu, ChevronDown, Search, FileText, ShieldAlert, BookOpen, Compass, LayoutTemplate, LogOut, Settings, Library, Download, Volume2, TrendingUp, Hash, Clock, User, Type, Wand2, Eraser, Zap, Film, Image, Palette, Link as LinkIcon, Timer, BarChart3 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { getLocalizedPath } from "@/utils/i18n";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { analytics } from "@/services/analyticsService";

const toolIcons = [Search, FileText, Library, ShieldAlert] as const;
const toolSlugs = ["video-analyzer", "script-generator", "library", "banned-words"] as const;
const toolHrefs = [undefined, undefined, "/library", undefined] as const;

const freeToolMeta = [
  { icon: Download, href: "/free-tools/video-download" },
  { icon: Volume2, href: "/free-tools/audio-extract" },
  { icon: TrendingUp, href: "/free-tools/engagement-calculator" },
  { icon: ShieldAlert, href: "/free-tools/banned-words-checker" },
  { icon: Hash, href: "/free-tools/hashtag-generator" },
  { icon: BarChart3, href: "/free-tools/best-time-to-post" },
  { icon: User, href: "/free-tools/username-generator" },
  { icon: Type, href: "/free-tools/character-counter" },
  { icon: Wand2, href: "/free-tools/background-remover" },
  { icon: Eraser, href: "/free-tools/watermark-remover" },
  { icon: Zap, href: "/free-tools/image-compressor" },
  { icon: Film, href: "/free-tools/video-to-gif" },
  { icon: Image, href: "/free-tools/thumbnail-maker" },
  { icon: Palette, href: "/free-tools/color-palette-generator" },
  { icon: LinkIcon, href: "/free-tools/utm-builder" },
  { icon: Timer, href: "/free-tools/script-timer" },
] as const;

const resourceMeta = [
  { icon: BookOpen, to: "/resources/blog" },
  { icon: Compass, to: "/resources/guides" },
  { icon: LayoutTemplate, to: "/resources/templates" },
  { icon: Search, to: "/resources/compare" },
  { icon: FileText, to: "/resources/examples" },
] as const;

export const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, balance, logout, setShowLoginModal } = useAuth();
  const { t, language } = useLanguage();

  const toolItems = (t.navbar.toolItems || []).map((item: { label: string; description: string }, i: number) => ({
    ...item, icon: toolIcons[i], slug: toolSlugs[i], ...(toolHrefs[i] ? { href: toolHrefs[i] } : {}),
  }));
  const freeToolItems = (t.navbar.freeToolItems || []).map((item: { label: string; description: string }, i: number) => ({
    ...item, ...freeToolMeta[i],
  }));
  const resourceItems = (t.navbar.resourceItems || []).map((item: { label: string; description: string }, i: number) => ({
    ...item, ...resourceMeta[i],
  }));
  const [isScrolled, setIsScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);



  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setOpenDropdown(null);
    setMobileOpen(false);
  }, [location.pathname]);

  const scrollToSection = (id: string) => {
    const element = document.getElementById(id);
    if (!element) return;
    const offset = 96;
    const top = element.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top, behavior: "smooth" });
  };

  const handleAnchorClick = (id: string) => {
    const homePath = getLocalizedPath("/", language);
    if (location.pathname !== "/" && location.pathname !== homePath) {
      navigate(getLocalizedPath(`/#${id}`, language));
      setTimeout(() => scrollToSection(id), 120);
      return;
    }
    scrollToSection(id);
  };

  const toggleDropdown = (name: string) => {
    setOpenDropdown((prev) => {
      if (prev !== name) {
        // Track dropdown open
        const nameMap: Record<string, 'free_tool' | 'featured_tool' | 'resources'> = {
          free: 'free_tool', tools: 'featured_tool', resources: 'resources',
        };
        if (nameMap[name]) analytics.navDropdownOpen(nameMap[name]);
      }
      return prev === name ? null : name;
    });
  };

  useEffect(() => {
    if (!openDropdown) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-navbar-dropdown]")) setOpenDropdown(null);
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [openDropdown]);

  const handleGetStarted = () => {
    if (isAuthenticated) {
      navigate(getLocalizedPath("/tools", language));
    } else {
      setShowLoginModal(true);
    }
  };

  return (
    <nav
      className={`fixed inset-x-0 top-0 z-50 pt-safe transition-all duration-300 ${
        isScrolled ? "border-b border-border/60 bg-background/85 shadow-sm backdrop-blur-2xl backdrop-saturate-150" : "bg-transparent"
      }`}
    >
      <div className="container mx-auto flex h-20 items-center justify-between gap-6 px-4 lg:px-20">
        {/* Logo */}
        <LocalizedLink to="/" className="flex items-center gap-3 transition-opacity hover:opacity-85">
          <img src="/logo.png" alt="Creatop.ai" className="h-10 w-10 object-contain" />
          <div className="text-lg font-semibold leading-none text-foreground">Creatop.ai</div>
        </LocalizedLink>

        {/* Desktop nav */}
        <div className="hidden items-center gap-1 lg:flex">
          <LocalizedLink to="/" className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground">
            {t.navbar.home}
          </LocalizedLink>

          {/* Free Tool dropdown */}
          <div className="relative" data-navbar-dropdown>
            <button
              onClick={() => toggleDropdown("free")}
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              {t.navbar.freeTools}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${openDropdown === "free" ? "rotate-180" : ""}`} />
            </button>
            {openDropdown === "free" && (
              <div className="absolute left-0 top-full mt-2 w-[340px] animate-fade-in rounded-2xl border border-border bg-popover p-2 shadow-xl max-h-[70vh] overflow-y-auto">
                <p className="px-3 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">{t.navbar.tiktokTools || "TikTok Tools"}</p>
                <div className="flex flex-col gap-0.5">
                  {freeToolItems.slice(0, 8).map((item) => (
                    <LocalizedLink
                      key={item.href}
                      to={item.href}
                      onClick={() => analytics.navLinkClick(item.label, item.href, 'free_tool')}
                      className="group flex items-center gap-3 rounded-xl border border-transparent px-3 py-2 transition-all hover:border-border/60 hover:bg-muted"
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                        <item.icon className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <div className="text-[13px] font-semibold text-foreground leading-snug">{item.label}</div>
                        <div className="text-[10px] leading-tight text-muted-foreground">{item.description}</div>
                      </div>
                    </LocalizedLink>
                  ))}
                </div>
                <div className="my-1.5 border-t border-border" />
                <p className="px-3 pt-1 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">{t.navbar.creatorTools || "Creator Tools"}</p>
                <div className="flex flex-col gap-0.5">
                  {freeToolItems.slice(8).map((item) => (
                    <LocalizedLink
                      key={item.href}
                      to={item.href}
                      onClick={() => analytics.navLinkClick(item.label, item.href, 'free_tool')}
                      className="group flex items-center gap-3 rounded-xl border border-transparent px-3 py-2 transition-all hover:border-border/60 hover:bg-muted"
                    >
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                        <item.icon className="h-3.5 w-3.5" />
                      </div>
                      <div>
                        <div className="text-[13px] font-semibold text-foreground leading-snug">{item.label}</div>
                        <div className="text-[10px] leading-tight text-muted-foreground">{item.description}</div>
                      </div>
                    </LocalizedLink>
                  ))}
                </div>
                <div className="my-1.5 border-t border-border" />
                <LocalizedLink
                  to="/free-tools"
                  onClick={() => { setOpenDropdown(null); analytics.navLinkClick("View All Free Tools", "/free-tools", "free_tool"); }}
                  className="flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-[12px] font-semibold text-primary transition-all hover:bg-primary/10"
                >
                  {t.navbar.viewAllFreeTools || "View All Free Tools →"}
                </LocalizedLink>
              </div>
            )}
          </div>

          {/* Pro Tool dropdown */}
          <div className="relative" data-navbar-dropdown>
            <button
              onClick={() => toggleDropdown("tools")}
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              {t.navbar.proTools}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${openDropdown === "tools" ? "rotate-180" : ""}`} />
            </button>
            {openDropdown === "tools" && (
              <div className="absolute left-0 top-full mt-2 w-72 animate-fade-in rounded-2xl border border-border bg-popover p-2 shadow-xl">
                <div className="flex flex-col gap-1">
                  {toolItems.map((item) => (
                    <LocalizedLink
                      key={item.slug}
                      to={(item as any).href || `/tools/${item.slug}/use`}
                      onClick={() => analytics.navLinkClick(item.label, (item as any).href || `/tools/${item.slug}/use`, 'featured_tool')}
                      className="group flex items-center gap-3 rounded-xl border border-transparent px-3 py-2.5 transition-all hover:border-border/60 hover:bg-muted"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                        <item.icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-foreground leading-snug">{item.label}</div>
                        <div className="mt-0.5 text-[11px] leading-tight text-muted-foreground">{item.description}</div>
                      </div>
                    </LocalizedLink>
                  ))}
                </div>
                <div className="mt-1 border-t border-border pt-1">
                  <LocalizedLink to="/tools" className="block rounded-lg px-3 py-2 text-center text-xs font-medium text-primary transition hover:bg-primary/5">
                    {t.navbar.viewAllTools || "View all tools →"}
                  </LocalizedLink>
                </div>
              </div>
            )}
          </div>

          {/* Resources dropdown */}
          <div className="relative" data-navbar-dropdown>
            <button
              onClick={() => toggleDropdown("resources")}
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              {t.navbar.resources}
              <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${openDropdown === "resources" ? "rotate-180" : ""}`} />
            </button>
            {openDropdown === "resources" && (
              <div className="absolute left-0 top-full mt-2 w-64 animate-fade-in rounded-xl border border-border bg-popover p-2 shadow-lg">
                {resourceItems.map((item) => (
                  <LocalizedLink key={item.to} to={item.to} onClick={() => analytics.navLinkClick(item.label, item.to, 'resources')} className="flex items-start gap-3 rounded-lg p-3 transition hover:bg-muted">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-foreground">{item.label}</div>
                      <div className="text-xs text-muted-foreground">{item.description}</div>
                    </div>
                  </LocalizedLink>
                ))}
              </div>
            )}
          </div>

          <button onClick={() => handleAnchorClick("pricing")} className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground">
            {t.navbar.pricing}
          </button>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {isAuthenticated && user ? (
            <>
            <div className="hidden md:flex">
              <LanguageSwitcher />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="hidden items-center justify-center rounded-full border border-border bg-background p-0.5 transition hover:bg-muted md:flex">
                  {user.avatar ? (
                    <img src={user.avatar} alt="" className="h-8 w-8 rounded-full" />
                  ) : (
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                      {(user.userName || user.email || '?')[0].toUpperCase()}
                    </div>
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                  {user.email}
                </DropdownMenuItem>
                {balance !== null && (
                  <DropdownMenuItem disabled className="text-sm font-medium">
                    🪙 {balance} {t.navbar.credits || "Credits"}
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate(getLocalizedPath("/library", language))}>
                  <FileText className="mr-2 h-4 w-4" />
                  {t.navbar.library || "Library"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate(getLocalizedPath("/settings", language))}>
                  <Settings className="mr-2 h-4 w-4" />
                  {t.navbar.settings || "Settings"}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  {t.navbar.logout || "Log out"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            </>
          ) : (
            <>
              <div className="hidden md:flex">
                <LanguageSwitcher />
              </div>
              <Button
                className="btn-shine btn-press hidden rounded-full shadow-lg shadow-primary/20 md:inline-flex"
                onClick={handleGetStarted}
              >
                {t.navbar.getStarted}
              </Button>
            </>
          )}

          {/* Mobile hamburger */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="lg:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 overflow-y-auto">
              <div className="mt-8 flex flex-col gap-2">
                <LocalizedLink to="/" onClick={() => setMobileOpen(false)} className="rounded-lg px-4 py-3.5 text-sm font-medium text-foreground transition hover:bg-muted min-h-[44px] flex items-center">
                  {t.navbar.home}
                </LocalizedLink>

                <Collapsible>
                  <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg px-4 py-3.5 text-sm font-medium text-foreground transition hover:bg-muted min-h-[44px]">
                    {t.navbar.freeTools}
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="ml-4 flex flex-col gap-1 border-l-2 border-border pl-4">
                      {freeToolItems.map((item) => (
                        <LocalizedLink key={item.href} to={item.href} onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground">
                          <item.icon className="h-4 w-4" />
                          {item.label}
                        </LocalizedLink>
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                <Collapsible>
                  <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg px-4 py-3.5 text-sm font-medium text-foreground transition hover:bg-muted min-h-[44px]">
                    {t.navbar.proTool || "Pro Tool"}
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="ml-4 flex flex-col gap-0.5 border-l-2 border-border pl-3">
                      {toolItems.map((item) => (
                        <LocalizedLink
                          key={item.slug}
                          to={(item as any).href || `/tools/${item.slug}/use`}
                          onClick={() => setMobileOpen(false)}
                          className="group flex items-center gap-3 rounded-xl px-3 py-2.5 transition hover:bg-muted"
                        >
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary transition-colors group-hover:bg-primary/15">
                            <item.icon className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-[13px] font-semibold text-foreground leading-snug">{item.label}</div>
                            <div className="text-[10px] leading-tight text-muted-foreground truncate">{item.description}</div>
                          </div>
                        </LocalizedLink>
                      ))}
                      <LocalizedLink to="/tools" onClick={() => setMobileOpen(false)} className="flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-[12px] font-semibold text-primary transition hover:bg-primary/10 mt-0.5">
                        {t.navbar.viewAllTools || "View all tools →"}
                      </LocalizedLink>
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                <Collapsible>
                  <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg px-4 py-3.5 text-sm font-medium text-foreground transition hover:bg-muted min-h-[44px]">
                    {t.navbar.resources}
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="ml-4 flex flex-col gap-1 border-l-2 border-border pl-4">
                      {resourceItems.map((item) => (
                        <LocalizedLink key={item.to} to={item.to} onClick={() => setMobileOpen(false)} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground">
                          <item.icon className="h-4 w-4" />
                          {item.label}
                        </LocalizedLink>
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                <button
                  onClick={() => { setMobileOpen(false); handleAnchorClick("pricing"); }}
                  className="rounded-lg px-4 py-3.5 text-left text-sm font-medium text-foreground transition hover:bg-muted min-h-[44px]"
                >
                  {t.navbar.pricing}
                </button>

                <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                  {isAuthenticated && user ? (
                    <>
                      <div className="flex items-center gap-2 px-4 py-2">
                        {user.avatar ? (
                          <img src={user.avatar} alt="" className="h-8 w-8 rounded-full" />
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                            {(user.userName || user.email || '?')[0].toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-foreground">{user.userName}</div>
                          <div className="truncate text-xs text-muted-foreground">{user.email}</div>
                        </div>
                      </div>
                      {balance !== null && (
                        <div className="mx-4 rounded-lg bg-muted/50 px-3 py-2 text-sm font-medium text-foreground">
                          🪙 {balance} {t.navbar.credits || "Credits"}
                        </div>
                      )}
                      <div className="mt-2 px-2">
                        <LocalizedLink to="/settings" onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted min-h-[44px]">
                          <Settings className="h-4 w-4 text-muted-foreground" />
                          {t.navbar.settings || "Settings"}
                        </LocalizedLink>
                      </div>
                      <Button variant="outline" className="w-full rounded-full mt-2" onClick={() => { setMobileOpen(false); logout(); }}>
                        <LogOut className="mr-2 h-4 w-4" /> {t.navbar.logout || "Log out"}
                      </Button>
                    </>
                  ) : (
                    <>
                      <LanguageSwitcher mobile />
                      <Button className="w-full rounded-full shadow-lg shadow-primary/20 mt-1" onClick={() => { setMobileOpen(false); handleGetStarted(); }}>
                        {t.navbar.getStarted}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </nav>
  );
};