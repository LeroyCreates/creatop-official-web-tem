import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useDropzone, type Accept } from "react-dropzone";
import { Upload, ImageIcon, FileVideo, Music, File as FileGeneric } from "lucide-react";
import { cn } from "@/lib/utils";

interface ToolUploadCardProps {
  accept?: Accept;
  multiple?: boolean;
  maxSize?: number;
  onFiles: (files: File[]) => void;
  /** Listen for global clipboard paste */
  enablePaste?: boolean;
  /** Primary CTA label — defaults to Canva-style wording */
  title?: string;
  /** Subtitle below title */
  subtitle?: string;
  /** Small print at bottom (file types, size limits) */
  hint?: string;
  /** Media type drives the illustration */
  mediaType?: "image" | "video" | "audio" | "generic";
  /** Children rendered inside — e.g. uploaded file preview */
  children?: ReactNode;
  /** Hide the illustration (when children replace it) */
  compact?: boolean;
  className?: string;
}

const MEDIA_ICON = {
  image: ImageIcon,
  video: FileVideo,
  audio: Music,
  generic: FileGeneric,
} as const;

/**
 * Canva / TinyPNG style hero upload card.
 * - Takes full width of its container
 * - Huge centered drop area with soft dashed border
 * - Big circular icon + big CTA text
 * - Responsive: tall on desktop, compact on mobile
 * - Drag state: violet tinted + subtle scale
 * - Paste flash: emerald tinted pulse
 *
 * This is the SINGLE upload affordance used by every file-based tool
 * (background remover, compressor, video2gif, audio extract, watermark).
 */
export const ToolUploadCard = ({
  accept,
  multiple = false,
  maxSize,
  onFiles,
  enablePaste = true,
  title = "Drop your file here",
  subtitle = "or click to browse · paste from clipboard",
  hint,
  mediaType = "image",
  children,
  compact = false,
  className,
}: ToolUploadCardProps) => {
  const [pasteFlash, setPasteFlash] = useState(false);

  const handleAccepted = useCallback(
    (files: File[]) => {
      if (files.length > 0) onFiles(files);
    },
    [onFiles]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    accept,
    multiple,
    maxSize,
    onDrop: handleAccepted,
    noClick: false,
    noKeyboard: false,
  });

  useEffect(() => {
    if (!enablePaste) return;

    const onPaste = (e: ClipboardEvent) => {
      if (!e.clipboardData) return;
      const files: File[] = [];
      for (const item of Array.from(e.clipboardData.items)) {
        if (item.kind === "file") {
          const f = item.getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        setPasteFlash(true);
        setTimeout(() => setPasteFlash(false), 600);
        handleAccepted(multiple ? files : [files[0]]);
      }
    };

    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [enablePaste, handleAccepted, multiple]);

  const MediaIcon = MEDIA_ICON[mediaType];

  return (
    <div
      {...getRootProps()}
      className={cn(
        "group relative cursor-pointer rounded-3xl border-2 border-dashed transition-all overflow-hidden",
        // default (idle)
        "border-violet-200/80 dark:border-violet-400/20 bg-gradient-to-b from-violet-50/60 to-background dark:from-violet-950/20 dark:to-background",
        // hover
        "hover:border-violet-400 hover:from-violet-100/60 dark:hover:from-violet-900/30",
        // drag
        isDragActive && "border-violet-500 bg-violet-100/50 dark:bg-violet-900/40 scale-[1.01]",
        // paste
        pasteFlash && "border-emerald-400 bg-emerald-50/70 dark:bg-emerald-950/30",
        // size
        compact ? "min-h-[200px]" : "min-h-[320px] sm:min-h-[360px]",
        className
      )}
    >
      <input {...getInputProps()} />

      {/* Decorative soft blobs (Canva vibe) */}
      <div className="pointer-events-none absolute -top-20 -right-20 h-56 w-56 rounded-full bg-violet-300/20 dark:bg-violet-500/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -left-16 h-56 w-56 rounded-full bg-fuchsia-300/20 dark:bg-fuchsia-500/10 blur-3xl" />

      {children ? (
        <div className="relative p-6 sm:p-8">{children}</div>
      ) : (
        <div className="relative flex flex-col items-center justify-center gap-5 px-6 py-12 text-center">
          {/* Big icon cluster */}
          <div className="relative">
            <div className="inline-flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-xl shadow-violet-500/30 ring-1 ring-white/20 group-hover:scale-105 group-hover:-rotate-3 transition-transform">
              <MediaIcon className="h-9 w-9" strokeWidth={2} />
            </div>
            <div className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-xl bg-background border border-border shadow-md">
              <Upload className="h-4 w-4 text-violet-600" />
            </div>
          </div>

          {/* Copy */}
          <div className="space-y-1.5">
            <p className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {isDragActive ? "Release to upload" : title}
            </p>
            <p className="text-sm text-muted-foreground max-w-md">{subtitle}</p>
          </div>

          {/* Primary button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              open();
            }}
            className="mt-1 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 hover:bg-violet-700 hover:shadow-xl hover:-translate-y-0.5 transition-all"
          >
            <Upload className="h-4 w-4" /> Choose file
          </button>

          {hint && (
            <p className="text-[11px] text-muted-foreground/80 mt-1">{hint}</p>
          )}
        </div>
      )}
    </div>
  );
};
