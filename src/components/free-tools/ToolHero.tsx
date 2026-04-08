import { type ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ToolHeroProps {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  badges?: ReactNode;
  className?: string;
}

/**
 * Unified hero header for free tool pages.
 * Renders a gradient background, dot pattern, optional icon badge,
 * H1 + intro, and an optional row of badges/CTAs.
 *
 * Drop-in replacement that keeps the existing H1/intro SEO contract.
 */
export const ToolHero = ({ icon, title, subtitle, badges, className }: ToolHeroProps) => (
  <div
    className={cn(
      "relative overflow-hidden border-b border-border/40 bg-gradient-to-br from-violet-500/[0.07] via-background to-background",
      className
    )}
  >
    {/* Decorative glow blobs */}
    <div className="pointer-events-none absolute -top-16 right-0 h-72 w-[480px] rounded-full bg-violet-400/[0.13] blur-3xl" />
    <div className="pointer-events-none absolute -bottom-8 -left-16 h-48 w-64 rounded-full bg-purple-400/[0.09] blur-3xl" />

    {/* Subtle dot pattern (CSS-only, no extra deps) */}
    <div
      className="pointer-events-none absolute inset-0 opacity-[0.18]"
      style={{
        backgroundImage:
          "radial-gradient(circle, currentColor 1px, transparent 1px)",
        backgroundSize: "22px 22px",
        color: "rgb(139 92 246 / 0.22)",
        maskImage:
          "radial-gradient(ellipse 80% 60% at 50% 50%, black 30%, transparent 100%)",
        WebkitMaskImage:
          "radial-gradient(ellipse 80% 60% at 50% 50%, black 30%, transparent 100%)",
      }}
    />

    <div className="relative w-full max-w-5xl mx-auto px-4 py-4 sm:py-5">
      <div className="flex items-start gap-3">
        {icon && (
          <div className="shrink-0 mt-0.5 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-violet-700 text-white shadow-lg shadow-violet-500/20">
            {icon}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-extrabold leading-tight tracking-tight text-foreground sm:text-[2rem] lg:text-[2.25rem]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-2 text-sm sm:text-[14px] leading-relaxed text-muted-foreground">
              {subtitle}
            </p>
          )}
          {badges && <div className="mt-3 flex flex-wrap gap-2">{badges}</div>}
        </div>
      </div>
    </div>
  </div>
);
