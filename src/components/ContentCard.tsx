import type { ContentItem } from "@/content/types";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { ArrowRight } from "lucide-react";

interface ContentCardProps {
  item: ContentItem;
  variant?: "default" | "hero";
}

export function ContentCard({ item, variant = "default" }: ContentCardProps) {
  if (variant === "hero") {
    return (
      <Link to={item.recommendedUrl} className="group block">
        <article className="relative grid gap-6 rounded-2xl border border-border/50 bg-gradient-to-br from-muted/60 via-background to-muted/30 p-8 transition-all duration-300 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 sm:grid-cols-[1fr_auto] sm:items-center sm:p-10">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <span className="font-semibold uppercase tracking-[0.15em] text-primary">
                Featured
              </span>
              <span className="text-border">·</span>
              <span className="font-medium uppercase tracking-wider text-muted-foreground/70">
                {item.collectionLabel}
              </span>
              <span className="text-border">·</span>
              <time dateTime={item.publishedAt}>
                {format(new Date(item.publishedAt), "MMM d, yyyy")}
              </time>
            </div>

            <h2 className="mt-4 text-2xl font-bold leading-tight text-foreground transition-colors duration-200 group-hover:text-primary sm:text-3xl">
              {item.title}
            </h2>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              {item.metaDescription}
            </p>
          </div>

          <div className="flex items-center gap-2 text-sm font-medium text-primary transition-all duration-200 group-hover:gap-3 sm:self-end">
            Read article
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </div>
        </article>
      </Link>
    );
  }

  return (
    <Link to={item.recommendedUrl} className="group block">
      <article className="border-b border-border/40 py-7 transition-colors duration-150">
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <span className="font-semibold uppercase tracking-[0.15em] text-primary/70">
            {item.collectionLabel}
          </span>
          <span className="text-border">·</span>
          <time dateTime={item.publishedAt}>
            {format(new Date(item.publishedAt), "MMM d, yyyy")}
          </time>
          <span className="text-border">·</span>
          <span>{item.readTime}</span>
        </div>

        <h3 className="mt-2.5 text-[1.05rem] font-semibold leading-snug text-foreground transition-colors duration-200 group-hover:text-primary">
          {item.title}
        </h3>

        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-muted-foreground/80">
          {item.metaDescription}
        </p>

        <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-primary/0 transition-all duration-200 group-hover:text-primary">
          Read more
          <ArrowRight className="h-3 w-3 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
        </span>
      </article>
    </Link>
  );
}
