import {
  Sparkles,
  ShieldAlert,
  Clock,
  Type,
  Palette,
  TrendingUp,
  Hash,
  ImageDown,
  Timer,
  ImagePlay,
  AtSign,
  Link2,
  Film,
  Eraser,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/contexts/LanguageContext";

/** All supported free-tool ids — must match keys in translations.workspace.bannerMap */
export type FreeToolId =
  | "background-remover"
  | "banned-words-basic"
  | "best-time-to-post"
  | "character-counter"
  | "color-palette"
  | "engagement-calculator"
  | "hashtag-generator"
  | "image-compressor"
  | "script-timer"
  | "thumbnail-maker"
  | "username-generator"
  | "utm-builder"
  | "video-to-gif"
  | "watermark-remover";

const ICON_MAP: Record<FreeToolId, LucideIcon> = {
  "background-remover": Sparkles,
  "banned-words-basic": ShieldAlert,
  "best-time-to-post": Clock,
  "character-counter": Type,
  "color-palette": Palette,
  "engagement-calculator": TrendingUp,
  "hashtag-generator": Hash,
  "image-compressor": ImageDown,
  "script-timer": Timer,
  "thumbnail-maker": ImagePlay,
  "username-generator": AtSign,
  "utm-builder": Link2,
  "video-to-gif": Film,
  "watermark-remover": Eraser,
};

interface FreeToolHeroProps {
  toolId: FreeToolId;
}

/**
 * Unified hero header for all free-tool pages.
 * Reads localized title/subtitle from translations.workspace.bannerMap[toolId].
 * Icon badge + gradient h1 + subtitle.
 */
const FreeToolHero = ({ toolId }: FreeToolHeroProps) => {
  const { t } = useLanguage();
  const Icon = ICON_MAP[toolId];
  const entry = (t as unknown as {
    workspace: { bannerMap: Record<string, { title: string; body: string }> };
  }).workspace.bannerMap[toolId];

  const title = entry?.title ?? "";
  const subtitle = entry?.body ?? "";

  // Visually hidden but crawlable — SEO content only.
  // The visible H1/intro lives in FreeToolLayout's hero header.
  return (
    <div className="sr-only" aria-hidden="true">
      <Icon />
      <h2>{title}</h2>
      <p>{subtitle}</p>
    </div>
  );
};

export default FreeToolHero;
