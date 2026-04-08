import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ToolPanelProps {
  title?: string;
  description?: string;
  icon?: ReactNode;
  toolbar?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Remove default padding (useful when child is a canvas or full-bleed media) */
  flush?: boolean;
  /** Card size — "default" | "compact" */
  size?: "default" | "compact";
}

/**
 * Canva-style content card used as the primary container inside every tool.
 * - Soft rounded-3xl corners
 * - Subtle shadow + faint border
 * - Frosted background (backdrop-blur) so the page gradient shows through
 * - Works for both light and dark mode with identical structure
 */
export const ToolPanel = ({
  title,
  description,
  icon,
  toolbar,
  children,
  className,
  flush = false,
  size = "default",
}: ToolPanelProps) => (
  <section
    className={cn(
      "relative rounded-3xl border border-border/60 bg-background/80 backdrop-blur shadow-sm",
      "hover:shadow-md transition-shadow",
      className
    )}
  >
    {(title || toolbar) && (
      <header
        className={cn(
          "flex items-start justify-between gap-4 border-b border-border/50",
          size === "compact" ? "px-5 py-4" : "px-6 sm:px-8 py-5 sm:py-6"
        )}
      >
        <div className="flex items-start gap-3 min-w-0 flex-1">
          {icon && (
            <div className="shrink-0 mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950/40 text-violet-600">
              {icon}
            </div>
          )}
          <div className="min-w-0">
            {title && (
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-foreground">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>
        </div>
        {toolbar && <div className="shrink-0">{toolbar}</div>}
      </header>
    )}
    <div
      className={cn(
        !flush && (size === "compact" ? "p-5" : "p-6 sm:p-8")
      )}
    >
      {children}
    </div>
  </section>
);
