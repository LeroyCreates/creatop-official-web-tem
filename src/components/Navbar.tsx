import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Menu, ChevronDown, Search, FileText, MessageCircle, ShieldAlert, BookOpen, Compass, LayoutTemplate, LogOut, User, Settings, Library, Moon, Sun } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "next-themes";

const toolItems = [
  {
    label: "Video Analyzer",
    description: "Decode winning patterns from any TikTok video",
    icon: Search,
    slug: "video-analyzer",
  },
  {
    label: "Script Generator",
    description: "Turn insights into shoot-ready scripts in seconds",
    icon: FileText,
    slug: "script-generator",
  },
  {
    label: "Resource Library",
    description: "Manage your videos, scripts, and products",
    icon: Library,
    slug: "library",
    href: "/library",
  },
  {
    label: "Banned Words Checker",
    description: "Keep your content safe from shadow bans",
    icon: ShieldAlert,
    slug: "banned-words",
  },
];

const resourceItems = [
  { label: "Blog", description: "Industry insights & tips", icon: BookOpen, to: "/blog" },
  { label: "Guides", description: "Step-by-step how-tos", icon: Compass, to: "/guides" },
  { label: "Templates", description: "Ready-to-use script templates", icon: LayoutTemplate, to: "/templates" },
  { label: "Compare", description: "See how tools & methods stack up", icon: Search, to: "/compare" },
  { label: "Examples", description: "Real scripts & breakdowns", icon: FileText, to: "/examples" },
];

export const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, user, balance, logout, setShowLoginModal } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { theme, setTheme } = useTheme();

  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Close dropdown on route change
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
    if (location.pathname !== "/") {
      navigate(`/#${id}`);
      setTimeout(() => scrollToSection(id), 120);
      return;
    }
    scrollToSection(id);
  };

  const toggleDropdown = (name: string) => {
    setOpenDropdown((prev) => (prev === name ? null : name));
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    if (!openDropdown) return;
    const handler = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest("[data-navbar-dropdown]")) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener("click", handler);
    return () => document.removeEventListener("click", handler);
  }, [openDropdown]);

  return (
    <nav
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        isScrolled ? "border-b border-border/70 bg-background/90 shadow-sm backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="container mx-auto flex h-20 items-center justify-between gap-6 px-4 lg:px-20">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-3 transition-opacity hover:opacity-85">
          <img src="/logo.png" alt="Creatop.ai" className="h-10 w-10 object-contain" />
          <div className="text-lg font-semibold leading-none text-foreground">Creatop.ai</div>
        </Link>

        {/* Desktop nav */}
        <div className="hidden items-center gap-1 lg:flex">
          {/* Home */}
          <Link
            to="/"
            className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            Home
          </Link>

          {/* Tools dropdown */}
          <div className="relative" data-navbar-dropdown>
            <button
              onClick={() => toggleDropdown("tools")}
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              Tools
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${openDropdown === "tools" ? "rotate-180" : ""}`}
              />
            </button>
            {openDropdown === "tools" && (
              <div className="absolute left-0 top-full mt-2 w-72 animate-fade-in rounded-xl border border-border bg-popover p-2 shadow-lg">
                {toolItems.map((item) => (
                  <Link
                    key={item.slug}
                    to={(item as any).href || `/tools/${item.slug}/use`}
                    className="flex items-start gap-3 rounded-lg p-3 transition hover:bg-muted"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-foreground">{item.label}</div>
                      <div className="text-xs text-muted-foreground">{item.description}</div>
                    </div>
                  </Link>
                ))}
                <div className="mt-1 border-t border-border pt-1">
                  <Link
                    to="/tools"
                    className="block rounded-lg px-3 py-2 text-center text-xs font-medium text-primary transition hover:bg-primary/5"
                  >
                    View all tools →
                  </Link>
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
              Resources
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform duration-200 ${openDropdown === "resources" ? "rotate-180" : ""}`}
              />
            </button>
            {openDropdown === "resources" && (
              <div className="absolute left-0 top-full mt-2 w-64 animate-fade-in rounded-xl border border-border bg-popover p-2 shadow-lg">
                {resourceItems.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="flex items-start gap-3 rounded-lg p-3 transition hover:bg-muted"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-accent/10 text-accent">
                      <item.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-medium text-foreground">{item.label}</div>
                      <div className="text-xs text-muted-foreground">{item.description}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Pricing */}
          <button
            onClick={() => handleAnchorClick("pricing")}
            className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            Pricing
          </button>
        </div>

        {/* Right side buttons */}
        <div className="flex items-center gap-3">
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="hidden md:flex h-9 w-9 items-center justify-center rounded-full border border-border bg-background transition hover:bg-muted"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 text-foreground" /> : <Moon className="h-4 w-4 text-foreground" />}
          </button>
          {isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <div className="hidden cursor-pointer items-center gap-3 md:flex">
                  {balance !== null && (
                    <div className="flex items-center gap-1.5 rounded-full border border-primary/20 bg-gradient-to-r from-primary/10 to-transparent px-3 py-1.5">
                      <span className="text-xs font-bold text-foreground">🪙 {balance}</span>
                      <span className="text-[10px] uppercase text-primary">Credits</span>
                    </div>
                  )}
                  <button className="flex items-center gap-2 rounded-full border border-border bg-background px-3 py-1.5 transition hover:bg-muted">
                    {user.avatar ? (
                      <img src={user.avatar} alt="" className="h-7 w-7 rounded-full" />
                    ) : (
                      <div className="flex h-7 w-7 items-center justify-center rounded-full bg-primary/10 text-xs font-medium text-primary">
                        {(user.userName || user.email || '?')[0].toUpperCase()}
                      </div>
                    )}
                    <span className="max-w-[120px] truncate text-sm font-medium text-foreground">
                      {user.userName || user.email}
                    </span>
                    <ChevronDown className="h-3 w-3 text-muted-foreground" />
                  </button>
                </div>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem disabled className="text-xs text-muted-foreground">
                  {user.email}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/library")}>
                  <FileText className="mr-2 h-4 w-4" />
                  Library
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate("/settings")}>
                  <Settings className="mr-2 h-4 w-4" />
                  Settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button
                variant="outline"
                className="hidden rounded-full md:inline-flex"
                onClick={() => setShowLoginModal(true)}
              >
                Sign in
              </Button>
              <Button asChild className="hidden rounded-full shadow-lg shadow-primary/20 md:inline-flex">
                <Link to="/tools">
                  Get started
                </Link>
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
                <Link
                  to="/"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-4 py-3 text-sm font-medium text-foreground transition hover:bg-muted"
                >
                  Home
                </Link>

                {/* Mobile Tools accordion */}
                <Collapsible>
                  <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg px-4 py-3 text-sm font-medium text-foreground transition hover:bg-muted">
                    Tools
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="ml-4 flex flex-col gap-1 border-l-2 border-border pl-4">
                      {toolItems.map((item) => (
                        <Link
                          key={item.slug}
                          to={`/tools/${item.slug}/use`}
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
                        >
                          <item.icon className="h-4 w-4" />
                          {item.label}
                        </Link>
                      ))}
                      <Link
                        to="/tools"
                        onClick={() => setMobileOpen(false)}
                        className="rounded-lg px-3 py-2 text-xs font-medium text-primary transition hover:bg-primary/5"
                      >
                        View all tools →
                      </Link>
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                {/* Mobile Resources accordion */}
                <Collapsible>
                  <CollapsibleTrigger className="flex w-full items-center justify-between rounded-lg px-4 py-3 text-sm font-medium text-foreground transition hover:bg-muted">
                    Resources
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="ml-4 flex flex-col gap-1 border-l-2 border-border pl-4">
                      {resourceItems.map((item) => (
                        <Link
                          key={item.to}
                          to={item.to}
                          onClick={() => setMobileOpen(false)}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground"
                        >
                          <item.icon className="h-4 w-4" />
                          {item.label}
                        </Link>
                      ))}
                    </div>
                  </CollapsibleContent>
                </Collapsible>

                <button
                  onClick={() => {
                    setMobileOpen(false);
                    handleAnchorClick("pricing");
                  }}
                  className="rounded-lg px-4 py-3 text-left text-sm font-medium text-foreground transition hover:bg-muted"
                >
                  Pricing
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
                      <Button
                        variant="secondary"
                        className="w-full justify-start mt-2"
                        onClick={() => { setMobileOpen(false); navigate("/library"); }}
                      >
                        <FileText className="mr-2 h-4 w-4" />
                        Library
                      </Button>
                      <Button
                        variant="secondary"
                        className="w-full justify-start mt-2"
                        onClick={() => { setMobileOpen(false); navigate("/settings"); }}
                      >
                        <Settings className="mr-2 h-4 w-4" />
                        Settings
                      </Button>
                      <Button
                        variant="outline"
                        className="w-full rounded-full"
                        onClick={() => { setMobileOpen(false); logout(); }}
                      >
                        <LogOut className="mr-2 h-4 w-4" />
                        Log out
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button
                        variant="outline"
                        className="w-full rounded-full"
                        onClick={() => { setMobileOpen(false); setShowLoginModal(true); }}
                      >
                        Sign in
                      </Button>
                      <Button className="w-full rounded-full shadow-lg shadow-primary/20" asChild>
                        <Link to="/tools" onClick={() => setMobileOpen(false)}>
                          Get started
                        </Link>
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
