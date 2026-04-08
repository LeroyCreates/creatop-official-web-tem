import {
  Image as ImageIcon,
  FileType,
  Eraser,
  PaintBucket,
  Palette,
  Film,
  Hash,
  AtSign,
  Clock,
  Calculator,
  Timer,
  LinkIcon,
  ShieldAlert,
  Download,
  Music,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

/**
 * Centralized icon map for the 16 free tools.
 * Imported by FreeToolsIndex, FreeToolLayout, FreeToolsSidebar, and the
 * command palette so the same glyph is used everywhere.
 */
export const TOOL_ICONS: Record<string, LucideIcon> = {
  "background-remover": ImageIcon,
  "image-compressor": FileType,
  "watermark-remover": Eraser,
  "thumbnail-maker": PaintBucket,
  "color-palette-generator": Palette,
  "video-to-gif": Film,
  "character-counter": Hash,
  "hashtag-generator": Hash,
  "username-generator": AtSign,
  "best-time-to-post": Clock,
  "engagement-calculator": Calculator,
  "script-timer": Timer,
  "utm-builder": LinkIcon,
  "banned-words-checker": ShieldAlert,
  "video-download": Download,
  "audio-extract": Music,
};

export const getToolIcon = (slug: string): LucideIcon => TOOL_ICONS[slug] ?? Sparkles;
