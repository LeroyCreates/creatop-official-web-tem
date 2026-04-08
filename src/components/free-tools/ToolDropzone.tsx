import { useCallback, useEffect, useState, type ReactNode } from "react";
import { useDropzone, type Accept } from "react-dropzone";
import { Upload } from "lucide-react";
import { cn } from "@/lib/utils";

interface ToolDropzoneProps {
  /** Files accepted, e.g. { "image/*": [".png", ".jpg"] } */
  accept?: Accept;
  /** Multi-file mode */
  multiple?: boolean;
  /** Max file size in bytes */
  maxSize?: number;
  /** Called whenever new files are accepted (drop, click, paste) */
  onFiles: (files: File[]) => void;
  /** Listen for clipboard paste anywhere on the page */
  enablePaste?: boolean;
  /** Custom title (e.g. "Drop your video here") */
  title?: string;
  /** Custom subtitle */
  subtitle?: string;
  /** Right-side hint (e.g. "Up to 50 MB · MP4, MOV") */
  hint?: string;
  /** Inline content rendered inside the dropzone (e.g. preview thumbnails) */
  children?: ReactNode;
  className?: string;
}

/**
 * Unified, accessible dropzone with:
 * - Click to choose
 * - Drag & drop (entire box)
 * - Optional global clipboard paste listener
 * - Mobile-friendly tap target (44px+)
 *
 * Built on react-dropzone (the de-facto standard).
 */
export const ToolDropzone = ({
  accept,
  multiple = false,
  maxSize,
  onFiles,
  enablePaste = true,
  title = "Drop file here, click to upload, or paste",
  subtitle,
  hint,
  children,
  className,
}: ToolDropzoneProps) => {
  const [pasteFlash, setPasteFlash] = useState(false);

  const handleAccepted = useCallback(
    (files: File[]) => {
      if (files.length > 0) onFiles(files);
    },
    [onFiles]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept,
    multiple,
    maxSize,
    onDrop: handleAccepted,
    noKeyboard: false,
  });

  // Paste-from-clipboard listener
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

  return (
    <div
      {...getRootProps()}
      className={cn(
        "group relative flex min-h-[220px] cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-all",
        "border-border/60 bg-muted/20 hover:border-violet-500/50 hover:bg-violet-500/[0.04]",
        isDragActive && "border-violet-500 bg-violet-500/[0.08] scale-[1.01]",
        pasteFlash && "border-emerald-500 bg-emerald-500/[0.08]",
        className
      )}
    >
      <input {...getInputProps()} />

      {children ?? (
        <>
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-violet-500/10 text-violet-600 group-hover:bg-violet-500/15 transition-colors">
            <Upload className="h-5 w-5" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-foreground">{title}</p>
            {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
          </div>
          {hint && (
            <p className="text-[11px] text-muted-foreground/70">{hint}</p>
          )}
        </>
      )}
    </div>
  );
};
