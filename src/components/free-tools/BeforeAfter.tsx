import { ReactCompareSlider, ReactCompareSliderImage } from "react-compare-slider";
import { cn } from "@/lib/utils";

interface BeforeAfterProps {
  beforeSrc: string;
  afterSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  className?: string;
  /** Initial position 0-100 */
  position?: number;
}

/**
 * Squoosh-style before/after image slider, built on react-compare-slider.
 * Used by Image Compressor, Background Remover, Watermark Remover, etc.
 */
export const BeforeAfter = ({
  beforeSrc,
  afterSrc,
  beforeLabel = "Before",
  afterLabel = "After",
  className,
  position = 50,
}: BeforeAfterProps) => (
  <div
    className={cn(
      "relative overflow-hidden rounded-xl border border-border/60 bg-muted/20",
      className
    )}
    style={{
      // checkerboard fallback for transparent PNGs (e.g. background remover)
      backgroundImage:
        "linear-gradient(45deg, rgb(0 0 0 / 0.05) 25%, transparent 25%), linear-gradient(-45deg, rgb(0 0 0 / 0.05) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgb(0 0 0 / 0.05) 75%), linear-gradient(-45deg, transparent 75%, rgb(0 0 0 / 0.05) 75%)",
      backgroundSize: "16px 16px",
      backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
    }}
  >
    <ReactCompareSlider
      position={position}
      itemOne={<ReactCompareSliderImage src={beforeSrc} alt={beforeLabel} />}
      itemTwo={<ReactCompareSliderImage src={afterSrc} alt={afterLabel} />}
      style={{ display: "block", width: "100%", height: "100%" }}
    />
    <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
      {beforeLabel}
    </span>
    <span className="pointer-events-none absolute right-2 top-2 rounded-md bg-violet-600/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
      {afterLabel}
    </span>
  </div>
);
