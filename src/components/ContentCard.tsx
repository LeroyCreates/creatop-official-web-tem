import type { ContentItem } from "@/content/types";
import { LocalizedLink } from "@/components/LocalizedLink";
import { format } from "date-fns";
import { ArrowRight } from "lucide-react";

interface ContentCardProps {
  item: ContentItem;
  variant?: "default" | "hero" | "collection";
}

const collectionTone: Record<ContentItem["collection"], { chip: string; badge: string; cta: string }> = {
  blog: {
    chip: "bg-primary/10 text-primary",
    badge: "Editorial",
    cta: "Read insight",
  },
  guides: {
    chip: "bg-blue-500/10 text-blue-700",
    badge: "Workflow guide",
    cta: "Open guide",
  },
  templates: {
    chip: "bg-emerald-500/10 text-emerald-700",
    badge: "Reusable template",
    cta: "Use template",
  },
  compare: {
    chip: "bg-amber-500/10 text-amber-700",
    badge: "Decision page",
    cta: "See comparison",
  },
  examples: {
    chip: "bg-fuchsia-500/10 text-fuchsia-700",
    badge: "Real example",
    cta: "Study example",
  },
};

export function ContentCard({ item, variant = "default" }: ContentCardProps) {
  const tone = collectionTone[item.collection];

  if (variant === "hero") {
    return (
      <LocalizedLink to={item.recommendedUrl} className="group block">
        <article className="relative grid gap-6 rounded-2xl border border-border/50 bg-gradient-to-br from-muted/60 via-background to-muted/30 p-8 transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-10">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold uppercase tracking-[0.15em] text-primary">Featured</span>
              <span className="text-border">·</span>
              <span className={`rounded-full px-2.5 py-1 font-semibold ${tone.chip}`}>{tone.badge}</span>
              <span className="text-border">·</span>
              <time dateTime={item.publishedAt}>{format(new Date(item.publishedAt), "MMM d, yyyy")}</time>
            </div>

            <h2 className="mt-4 text-2xl font-bold leading-tight text-foreground transition-colors duration-200 group-hover:text-primary sm:text-3xl">
              {item.title}
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">{item.metaDescription}</p>
          </div>

          <div className="flex items-center gap-2 text-sm font-medium text-primary transition-all duration-200 group-hover:gap-3 sm:self-end">
            {tone.cta}
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </div>
        </article>
      </LocalizedLink>
    );
  }

  if (variant === "collection") {
    return (
      <LocalizedLink to={item.recommendedUrl} className="group block h-full">
        <article className="flex h-full flex-col rounded-3xl border border-border/70 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-primary/40 hover:bg-primary/5">
          <div className="flex items-center justify-between gap-3">
            <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide ${tone.chip}`}>
              {tone.badge}
            </span>
            <span className="text-xs text-muted-foreground">{item.readTime}</span>
          </div>
          <h3 className="mt-4 text-lg font-semibold leading-snug text-foreground group-hover:text-primary">{item.title}</h3>
          <p className="mt-3 line-clamp-3 text-sm leading-7 text-muted-foreground">{item.metaDescription}</p>
          <div className="mt-auto pt-5 text-sm font-medium text-primary inline-flex items-center gap-2">
            {tone.cta}
            <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
          </div>
        </article>
      </LocalizedLink>
    );
  }

  return (
    <LocalizedLink to={item.recommendedUrl} className="group block">
      <article className="border-b border-border/40 py-7 transition-colors duration-150">
        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          <span className={`rounded-full px-2.5 py-1 font-semibold uppercase tracking-[0.15em] ${tone.chip}`}>
            {item.collectionLabel}
          </span>
          <span className="text-border">·</span>
          <time dateTime={item.publishedAt}>{format(new Date(item.publishedAt), "MMM d, yyyy")}</time>
          <span className="text-border">·</span>
          <span>{item.readTime}</span>
        </div>

        <h3 className="mt-2.5 text-[1.05rem] font-semibold leading-snug text-foreground transition-colors duration-200 group-hover:text-primary">
          {item.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground/80">{item.metaDescription}</p>

        <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary/0 transition-all duration-200 group-hover:text-primary">
          {tone.cta}
          <ArrowRight className="h-3 w-3 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
        </span>
      </article>
    </LocalizedLink>
  );
}
