import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

interface CopyButtonProps {
  value: string;
  label?: string;
  size?: "sm" | "default" | "icon";
  variant?: "default" | "outline" | "ghost" | "secondary";
  className?: string;
  onCopied?: () => void;
}

/**
 * Reusable copy-to-clipboard button.
 * - Morphs Copy → Check icon for ~1.5s on success
 * - Mobile haptic feedback via navigator.vibrate
 */
export const CopyButton = ({
  value,
  label = "Copy",
  size = "sm",
  variant = "outline",
  className,
  onCopied,
}: CopyButtonProps) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) {
        try { navigator.vibrate(10); } catch { /* no-op */ }
      }
      onCopied?.();
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard API blocked — silently fail */
    }
  };

  const Icon = copied ? Check : Copy;

  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      onClick={handleCopy}
      className={cn(
        "gap-1.5 transition-all",
        copied && "border-emerald-500/40 text-emerald-600 hover:text-emerald-600",
        className
      )}
      aria-label={copied ? "Copied" : label}
    >
      <Icon className={cn("h-3.5 w-3.5 transition-transform", copied && "scale-110")} />
      {size !== "icon" && (
        <span className="text-xs font-medium">{copied ? "Copied" : label}</span>
      )}
    </Button>
  );
};
