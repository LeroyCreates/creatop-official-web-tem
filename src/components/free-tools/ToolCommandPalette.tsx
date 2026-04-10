import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Command } from "cmdk";
import { Search, Sparkles, Star, Clock } from "lucide-react";
import { FREE_TOOLS_SEO, FREE_TOOLS_LIST } from "@/config/freeToolsSEO";
import { useLanguage } from "@/contexts/LanguageContext";
import { getLocalizedPath } from "@/utils/i18n";
import { useToolPrefs } from "./useToolPrefs";

interface ToolCommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Cmd+K (Ctrl+K) command palette for jumping between free tools.
 * Built on `cmdk` (already in deps), so zero new bundle weight.
 *
 * Sections: Recents → Favorites → All tools.
 * Fuzzy match runs against tool h1 + intro + keywords.
 */
export const ToolCommandPalette = ({ open, onOpenChange }: ToolCommandPaletteProps) => {
  const navigate = useNavigate();
  const { language, t } = useLanguage();
  const tcp = (t as any).toolCommandPalette || {} as any;
  const { favorites, recents, trackRecent } = useToolPrefs();
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const go = (slug: string) => {
    trackRecent(slug);
    onOpenChange(false);
    navigate(getLocalizedPath(`/free-tools/${slug}`, language));
  };

  // Build the list once per render
  const allTools = FREE_TOOLS_LIST.map((slug) => ({
    slug,
    config: FREE_TOOLS_SEO[slug],
  })).filter((t) => t.config);

  const recentTools = recents
    .map((slug) => allTools.find((t) => t.slug === slug))
    .filter((t): t is { slug: string; config: typeof FREE_TOOLS_SEO[string] } => Boolean(t));

  const favoriteTools = favorites
    .map((slug) => allTools.find((t) => t.slug === slug))
    .filter((t): t is { slug: string; config: typeof FREE_TOOLS_SEO[string] } => Boolean(t));

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center bg-black/50 backdrop-blur-sm pt-[15vh] px-4 animate-in fade-in duration-150"
      onClick={() => onOpenChange(false)}
    >
      <Command
        shouldFilter
        loop
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-border/60 px-4">
          <Search className="h-4 w-4 text-muted-foreground" />
          <Command.Input
            value={query}
            onValueChange={setQuery}
            placeholder={tcp.searchPlaceholder || "Search 16 free tools…"}
            className="flex h-12 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="hidden rounded border border-border/60 bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground sm:inline">
            Esc
          </kbd>
        </div>

        <Command.List className="max-h-[60vh] overflow-y-auto p-2">
          <Command.Empty className="py-8 text-center text-sm text-muted-foreground">
            {(tcp.noResults || 'No tools matched “{query}”.').replace('{query}', query)}
          </Command.Empty>

          {!query && recentTools.length > 0 && (
            <Command.Group
              heading={
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <Clock className="h-3 w-3" /> {tcp.recent || "Recent"}
                </span>
              }
            >
              {recentTools.map(({ slug, config }) => (
                <Command.Item
                  key={`recent-${slug}`}
                  value={`recent ${config.h1} ${config.intro}`}
                  onSelect={() => go(slug)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm aria-selected:bg-violet-500/10 aria-selected:text-violet-700"
                >
                  <Clock className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{config.h1}</span>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          {!query && favoriteTools.length > 0 && (
            <Command.Group
              heading={
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  <Star className="h-3 w-3" /> {tcp.favorites || "Favorites"}
                </span>
              }
            >
              {favoriteTools.map(({ slug, config }) => (
                <Command.Item
                  key={`fav-${slug}`}
                  value={`favorite ${config.h1} ${config.intro}`}
                  onSelect={() => go(slug)}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm aria-selected:bg-violet-500/10 aria-selected:text-violet-700"
                >
                  <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-500" />
                  <span className="truncate">{config.h1}</span>
                </Command.Item>
              ))}
            </Command.Group>
          )}

          <Command.Group
            heading={
              <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Sparkles className="h-3 w-3" /> {tcp.allTools || "All Tools"}
              </span>
            }
          >
            {allTools.map(({ slug, config }) => (
              <Command.Item
                key={slug}
                value={`${config.h1} ${config.intro} ${(config.keywords ?? []).join(" ")}`}
                onSelect={() => go(slug)}
                className="flex cursor-pointer items-start gap-2 rounded-lg px-3 py-2 text-sm aria-selected:bg-violet-500/10 aria-selected:text-violet-700"
              >
                <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-500" />
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{config.h1}</div>
                  <div className="truncate text-[11px] text-muted-foreground">{config.intro}</div>
                </div>
              </Command.Item>
            ))}
          </Command.Group>
        </Command.List>
      </Command>
    </div>
  );
};

/**
 * Hook: registers global Cmd+K / Ctrl+K shortcut and returns palette state.
 * Drop into any page that wants the palette.
 */
export const useCommandPalette = () => {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return { open, setOpen };
};
