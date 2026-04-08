import { useRef, useState, useCallback } from 'react';
import { Upload, Copy, Shuffle, Palette, Lock, Unlock, Eye, Zap, Check } from 'lucide-react';
import { ToolPanel, CopyButton, SuccessConfetti } from '@/components/free-tools';

interface Color {
  hex: string;
  rgb: { r: number; g: number; b: number };
  hsl: { h: number; s: number; l: number };
}

interface ColorWithLock extends Color {
  locked?: boolean;
}

type HarmonyMode = 'complementary' | 'analogous' | 'triadic' | 'split-complementary' | 'tetradic' | 'monochromatic';
type ColorBlindnessMode = 'normal' | 'protanopia' | 'deuteranopia' | 'tritanopia';
type ExportFormat = 'css' | 'tailwind' | 'scss';

const TRENDING_PALETTES = [
  { name: 'Ocean Breeze', colors: ['#0A84FF', '#00B4D8', '#48CAE4', '#90E0EF'] },
  { name: 'Sunset Vibes', colors: ['#FF6B35', '#F7931E', '#FDB833', '#FFE156'] },
  { name: 'Forest Green', colors: ['#1B4332', '#2D6A4F', '#40916C', '#52B788'] },
  { name: 'Neon Purple', colors: ['#B537F2', '#833AB4', '#FD1D1D', '#F77737'] },
];

const ColorPaletteGenerator = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [extractedColors, setExtractedColors] = useState<ColorWithLock[]>([]);
  const [selectedColor, setSelectedColor] = useState<Color | null>(null);
  const [harmonyMode, setHarmonyMode] = useState<HarmonyMode>('complementary');
  const [generatedPalette, setGeneratedPalette] = useState<Color[]>([]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [uploadedImageThumb, setUploadedImageThumb] = useState<string | null>(null);
  const [colorBlindnessMode, setColorBlindnessMode] = useState<ColorBlindnessMode>('normal');
  const [showColorBlindnessPreview, setShowColorBlindnessPreview] = useState(false);
  const [contrastColor1, setContrastColor1] = useState<Color | null>(null);
  const [contrastColor2, setContrastColor2] = useState<Color | null>(null);
  const [gradientAngle, setGradientAngle] = useState(45);
  const [gradientType, setGradientType] = useState<'linear' | 'radial'>('linear');
  const [hoveredColorIndex, setHoveredColorIndex] = useState<number | null>(null);
  const [colorCount, setColorCount] = useState<4 | 6 | 8 | 10>(6);
  const [dominantColorIndex, setDominantColorIndex] = useState<number | null>(null);
  const [firstSuccess, setFirstSuccess] = useState(false);

  // K-means++ clustering for better color extraction
  const kMeansClusteringPlusPlus = useCallback((pixels: Uint8ClampedArray, k: number = 6) => {
    const points: Array<[number, number, number]> = [];
    for (let i = 0; i < pixels.length; i += 4) {
      points.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
    }
    if (points.length === 0) return [];

    let centroids: Array<[number, number, number]> = [];
    centroids.push([...points[Math.floor(Math.random() * points.length)]] as [number, number, number]);

    for (let c = 1; c < k; c++) {
      const distances: number[] = new Array(points.length);
      let maxDist = 0;
      for (let i = 0; i < points.length; i++) {
        let minDist = Infinity;
        for (const centroid of centroids) {
          const dx = points[i][0] - centroid[0];
          const dy = points[i][1] - centroid[1];
          const dz = points[i][2] - centroid[2];
          const dist = dx * dx + dy * dy + dz * dz;
          minDist = Math.min(minDist, dist);
        }
        distances[i] = minDist;
        maxDist = Math.max(maxDist, distances[i]);
      }
      const cumulativeProbability: number[] = [];
      let sum = 0;
      for (let i = 0; i < distances.length; i++) {
        sum += distances[i];
        cumulativeProbability.push(sum);
      }
      const random = Math.random() * sum;
      for (let i = 0; i < cumulativeProbability.length; i++) {
        if (random <= cumulativeProbability[i]) {
          centroids.push([...points[i]] as [number, number, number]);
          break;
        }
      }
    }

    for (let iter = 0; iter < 20; iter++) {
      const clusters: Array<Array<[number, number, number]>> = Array.from({ length: k }, () => []);
      for (const point of points) {
        let minDist = Infinity;
        let nearestCluster = 0;
        for (let j = 0; j < centroids.length; j++) {
          const dist =
            Math.pow(point[0] - centroids[j][0], 2) +
            Math.pow(point[1] - centroids[j][1], 2) +
            Math.pow(point[2] - centroids[j][2], 2);
          if (dist < minDist) { minDist = dist; nearestCluster = j; }
        }
        clusters[nearestCluster].push(point);
      }
      for (let j = 0; j < k; j++) {
        if (clusters[j].length > 0) {
          const avg = clusters[j].reduce(
            (acc, p) => [acc[0] + p[0], acc[1] + p[1], acc[2] + p[2]],
            [0, 0, 0]
          );
          centroids[j] = [
            Math.round(avg[0] / clusters[j].length),
            Math.round(avg[1] / clusters[j].length),
            Math.round(avg[2] / clusters[j].length),
          ];
        }
      }
    }

    const clusters: Array<Array<[number, number, number]>> = Array.from({ length: k }, () => []);
    for (const point of points) {
      let minDist = Infinity;
      let nearestCluster = 0;
      for (let j = 0; j < centroids.length; j++) {
        const dist =
          Math.pow(point[0] - centroids[j][0], 2) +
          Math.pow(point[1] - centroids[j][1], 2) +
          Math.pow(point[2] - centroids[j][2], 2);
        if (dist < minDist) { minDist = dist; nearestCluster = j; }
      }
      clusters[nearestCluster].push(point);
    }
    let largestClusterIdx = 0;
    let largestClusterSize = clusters[0].length;
    for (let i = 1; i < clusters.length; i++) {
      if (clusters[i].length > largestClusterSize) {
        largestClusterSize = clusters[i].length;
        largestClusterIdx = i;
      }
    }
    setDominantColorIndex(largestClusterIdx);
    return centroids.map(([r, g, b]) => rgbToHex(r, g, b));
  }, []);

  const rgbToHex = useCallback((r: number, g: number, b: number): string => {
    return ('#' + [r, g, b].map(x => { const h = x.toString(16); return h.length === 1 ? '0' + h : h; }).join('')).toUpperCase();
  }, []);

  const hexToRgb = useCallback((hex: string): { r: number; g: number; b: number } => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) } : { r: 0, g: 0, b: 0 };
  }, []);

  const rgbToHsl = useCallback((r: number, g: number, b: number) => {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }
    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
  }, []);

  const hslToRgb = useCallback((h: number, s: number, l: number) => {
    h = h / 360; s = s / 100; l = l / 100;
    let r, g, b;
    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p: number, q: number, t: number) => {
        if (t < 0) t += 1; if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3); g = hue2rgb(p, q, h); b = hue2rgb(p, q, h - 1 / 3);
    }
    return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
  }, []);

  const hexToColor = useCallback((hex: string): Color => {
    const rgb = hexToRgb(hex);
    return { hex, rgb, hsl: rgbToHsl(rgb.r, rgb.g, rgb.b) };
  }, [hexToRgb, rgbToHsl]);

  const applyColorBlindnessFilter = useCallback((rgb: { r: number; g: number; b: number }, mode: ColorBlindnessMode) => {
    if (mode === 'normal') return rgb;
    const r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
    let newR = r, newG = g, newB = b;
    if (mode === 'protanopia') { newR = 0.567 * r + 0.433 * g; newG = 0.558 * r + 0.442 * g; newB = 0.242 * r + 0.758 * b; }
    else if (mode === 'deuteranopia') { newR = 0.625 * r + 0.375 * g; newG = 0.7 * r + 0.3 * g; newB = 0.3 * g + 0.7 * b; }
    else if (mode === 'tritanopia') { newR = 0.95 * r + 0.05 * b; newG = 0.433 * r + 0.567 * g; newB = 0.475 * g + 0.525 * b; }
    return { r: Math.max(0, Math.min(255, Math.round(newR * 255))), g: Math.max(0, Math.min(255, Math.round(newG * 255))), b: Math.max(0, Math.min(255, Math.round(newB * 255))) };
  }, []);

  const calculateContrast = useCallback((rgb1: { r: number; g: number; b: number }, rgb2: { r: number; g: number; b: number }) => {
    const getLuminance = (rgb: { r: number; g: number; b: number }) => {
      const [r, g, b] = [rgb.r / 255, rgb.g / 255, rgb.b / 255];
      const [rs, gs, bs] = [
        r <= 0.03928 ? r / 12.92 : Math.pow((r + 0.055) / 1.055, 2.4),
        g <= 0.03928 ? g / 12.92 : Math.pow((g + 0.055) / 1.055, 2.4),
        b <= 0.03928 ? b / 12.92 : Math.pow((b + 0.055) / 1.055, 2.4),
      ];
      return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
    };
    const l1 = getLuminance(rgb1), l2 = getLuminance(rgb2);
    const contrast = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    if (contrast >= 7) return { ratio: contrast.toFixed(2), level: 'AAA' };
    if (contrast >= 4.5) return { ratio: contrast.toFixed(2), level: 'AA' };
    return { ratio: contrast.toFixed(2), level: 'Fail' };
  }, []);

  const extractColors = useCallback((img: HTMLImageElement) => {
    const canvas = document.createElement('canvas');
    canvas.width = 200; canvas.height = 200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, 200, 200);
    const imageData = ctx.getImageData(0, 0, 200, 200);
    const hexColors = kMeansClusteringPlusPlus(imageData.data, colorCount);
    const colors: ColorWithLock[] = hexColors.map(hex => hexToColor(hex));
    setExtractedColors(colors);
    if (colors.length > 0) { setSelectedColor(colors[0]); setFirstSuccess(true); }
  }, [kMeansClusteringPlusPlus, colorCount, hexToColor]);

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => { setUploadedImageThumb(e.target?.result as string); extractColors(img); };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, [extractColors]);

  const generatePalette = useCallback(() => {
    if (!selectedColor) return;
    const { h, s, l } = selectedColor.hsl;
    const colors: Color[] = [];
    const modes: Record<HarmonyMode, number[]> = {
      complementary: [0, 180], analogous: [-30, 0, 30], triadic: [0, 120, 240],
      'split-complementary': [0, 150, 210], tetradic: [0, 90, 180, 270], monochromatic: [0],
    };
    const offsets = modes[harmonyMode] || [0];
    offsets.forEach(offset => {
      const newH = (h + offset + 360) % 360;
      const rgb = hslToRgb(newH, s, l);
      colors.push({ hex: rgbToHex(rgb.r, rgb.g, rgb.b), rgb, hsl: { h: newH, s, l } });
    });
    if (harmonyMode === 'monochromatic' && colors.length > 0) {
      const baseColor = colors[0];
      [-20, -10, 10, 20].forEach(lOffset => {
        const newL = Math.max(0, Math.min(100, l + lOffset));
        const rgb = hslToRgb(baseColor.hsl.h, s, newL);
        colors.push({ hex: rgbToHex(rgb.r, rgb.g, rgb.b), rgb, hsl: { h: baseColor.hsl.h, s, l: newL } });
      });
    }
    setGeneratedPalette(colors);
  }, [selectedColor, harmonyMode, hslToRgb, rgbToHex]);

  const generateRandomPalette = useCallback(() => {
    const colors: ColorWithLock[] = [];
    for (let i = 0; i < colorCount; i++) {
      const h = Math.floor(Math.random() * 360);
      const s = Math.floor(Math.random() * 50) + 50;
      const l = Math.floor(Math.random() * 30) + 40;
      const rgb = hslToRgb(h, s, l);
      colors.push({ hex: rgbToHex(rgb.r, rgb.g, rgb.b), rgb, hsl: { h, s, l }, locked: false });
    }
    setExtractedColors(colors);
    setSelectedColor(colors[0]);
    setGeneratedPalette([]);
    setUploadedImageThumb(null);
    setDominantColorIndex(null);
  }, [hslToRgb, rgbToHex, colorCount]);

  const regenerateWithLockedColors = useCallback(() => {
    const newColors: ColorWithLock[] = [];
    for (let i = 0; i < colorCount; i++) {
      if (extractedColors[i]?.locked) {
        newColors.push(extractedColors[i]);
      } else {
        const h = Math.floor(Math.random() * 360);
        const s = Math.floor(Math.random() * 50) + 50;
        const l = Math.floor(Math.random() * 30) + 40;
        const rgb = hslToRgb(h, s, l);
        newColors.push({ hex: rgbToHex(rgb.r, rgb.g, rgb.b), rgb, hsl: { h, s, l }, locked: false });
      }
    }
    setExtractedColors(newColors);
  }, [extractedColors, hslToRgb, rgbToHex, colorCount]);

  const toggleColorLock = useCallback((index: number) => {
    const updated = [...extractedColors];
    updated[index].locked = !updated[index].locked;
    setExtractedColors(updated);
  }, [extractedColors]);

  const copyToClipboard = useCallback((hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 2000);
  }, []);

  const exportAs = useCallback((format: ExportFormat) => {
    const colors = generatedPalette.length > 0 ? generatedPalette : extractedColors;
    if (colors.length === 0) return;
    let output = '';
    if (format === 'css') {
      output = ':root {\n' + colors.map((c, i) => `  --color-${i + 1}: ${c.hex};`).join('\n') + '\n}';
    } else if (format === 'tailwind') {
      output = "module.exports = {\n  theme: {\n    extend: {\n      colors: {\n" +
        colors.map((c, i) => `        'custom-${i + 1}': '${c.hex}',`).join('\n') +
        "\n      }\n    }\n  }\n}";
    } else if (format === 'scss') {
      output = colors.map((c, i) => `$color-${i + 1}: ${c.hex};`).join('\n');
    }
    navigator.clipboard.writeText(output);
    setCopiedHex(format);
    setTimeout(() => setCopiedHex(null), 2000);
  }, [extractedColors, generatedPalette]);

  const generateGradient = useCallback((colors: Color[]): string => {
    if (colors.length === 0) return '';
    const colorStops = colors.map(c => c.hex).join(', ');
    return gradientType === 'linear'
      ? `linear-gradient(${gradientAngle}deg, ${colorStops})`
      : `radial-gradient(circle, ${colorStops})`;
  }, [gradientAngle, gradientType]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); e.stopPropagation(); };
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation();
    const files = e.dataTransfer.files;
    if (files.length > 0) handleImageUpload(files[0]);
  };

  const activeColors = generatedPalette.length > 0 ? generatedPalette : extractedColors;

  return (
    <div className="space-y-6 pb-8">
      <SuccessConfetti trigger={firstSuccess} />

      {/* ── Coolors-style full-width swatch row ── */}
      {activeColors.length > 0 && (
        <div className="rounded-3xl overflow-hidden border border-border/60 shadow-sm">
          <div className="flex h-64 sm:h-80">
            {activeColors.map((color, index) => {
              const displayRgb = showColorBlindnessPreview ? applyColorBlindnessFilter(color.rgb, colorBlindnessMode) : color.rgb;
              const displayHex = rgbToHex(displayRgb.r, displayRgb.g, displayRgb.b);
              const isHovered = hoveredColorIndex === index;
              const textLight = color.hsl.l < 55;
              return (
                <div
                  key={index}
                  className="relative flex-1 flex flex-col items-center justify-end pb-5 transition-all duration-300 cursor-pointer group"
                  style={{ backgroundColor: displayHex, flexGrow: isHovered ? 1.4 : 1 }}
                  onMouseEnter={() => setHoveredColorIndex(index)}
                  onMouseLeave={() => setHoveredColorIndex(null)}
                  onClick={() => copyToClipboard(color.hex)}
                >
                  {/* Lock badge */}
                  {'locked' in color && (
                    <button
                      onClick={e => { e.stopPropagation(); toggleColorLock(index); }}
                      className={[
                        "absolute top-3 right-3 h-7 w-7 rounded-lg flex items-center justify-center transition",
                        (color as ColorWithLock).locked
                          ? "bg-amber-400/90 text-white"
                          : "bg-black/20 hover:bg-black/40 text-white opacity-0 group-hover:opacity-100",
                      ].join(' ')}
                    >
                      {(color as ColorWithLock).locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                    </button>
                  )}

                  {/* Dominant badge */}
                  {dominantColorIndex === index && (
                    <span className="absolute top-3 left-3 rounded-full bg-blue-500 px-2 py-0.5 text-[10px] font-bold text-white">
                      Dominant
                    </span>
                  )}

                  {/* Hex label */}
                  <div className={[
                    "transition-all duration-200",
                    isHovered ? "opacity-100 translate-y-0" : "opacity-70 translate-y-1",
                    textLight ? "text-white" : "text-black/80",
                  ].join(' ')}>
                    <p className="text-xs font-mono font-bold tracking-wider">{color.hex}</p>
                  </div>

                  {/* Copy button on hover */}
                  {isHovered && (
                    <button
                      onClick={e => { e.stopPropagation(); copyToClipboard(color.hex); }}
                      className={[
                        "mt-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition",
                        textLight ? "bg-white/20 hover:bg-white/30 text-white" : "bg-black/10 hover:bg-black/20 text-black/80",
                      ].join(' ')}
                    >
                      {copiedHex === color.hex
                        ? <><Check className="h-3 w-3" /> Copied</>
                        : <><Copy className="h-3 w-3" /> Copy</>}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* ── Left controls ── */}
        <div className="space-y-4">

          {/* Upload */}
          <ToolPanel title="Upload image" icon={<Upload className="h-4 w-4" />} size="compact">
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-2xl border-2 border-dashed border-violet-200/80 dark:border-violet-400/20 bg-gradient-to-b from-violet-50/60 to-background dark:from-violet-950/20 p-6 text-center hover:border-violet-400 transition cursor-pointer"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-950/40 text-violet-600 mb-2">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-xs font-semibold text-foreground">Drag or click to upload</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">PNG, JPG, SVG up to 5 MB</p>
            </div>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={e => e.target.files && handleImageUpload(e.target.files[0])} className="hidden" />
            {uploadedImageThumb && (
              <img src={uploadedImageThumb} alt="Uploaded" className="mt-3 w-full h-24 object-cover rounded-xl border border-border/40" />
            )}
          </ToolPanel>

          {/* Color count */}
          <ToolPanel title="Colors to extract" size="compact">
            <div className="grid grid-cols-4 gap-2">
              {([4, 6, 8, 10] as const).map(count => (
                <button
                  key={count}
                  onClick={() => setColorCount(count)}
                  className={[
                    "rounded-xl py-2 text-xs font-semibold transition",
                    colorCount === count
                      ? "bg-violet-600 text-white shadow-lg shadow-violet-500/25"
                      : "bg-muted text-foreground hover:bg-muted/80 ring-1 ring-border/60",
                  ].join(' ')}
                >
                  {count}
                </button>
              ))}
            </div>
          </ToolPanel>

          {/* Harmony mode */}
          {selectedColor && (
            <ToolPanel title="Harmony mode" size="compact">
              <div className="space-y-2">
                {(['complementary', 'analogous', 'triadic', 'split-complementary', 'tetradic', 'monochromatic'] as const).map(mode => (
                  <button
                    key={mode}
                    onClick={() => { setHarmonyMode(mode); setGeneratedPalette([]); }}
                    className={[
                      "w-full rounded-xl px-3 py-2 text-xs font-semibold transition",
                      harmonyMode === mode
                        ? "bg-violet-600 text-white shadow-lg shadow-violet-500/25"
                        : "bg-muted text-foreground hover:bg-muted/80 ring-1 ring-border/60",
                    ].join(' ')}
                  >
                    {mode.charAt(0).toUpperCase() + mode.slice(1).replace('-', ' ')}
                  </button>
                ))}
              </div>
              <button
                onClick={generatePalette}
                className="mt-3 w-full rounded-xl bg-violet-600 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-violet-500/25 hover:bg-violet-700 transition"
              >
                Generate palette
              </button>
            </ToolPanel>
          )}

          {/* Vision check */}
          <ToolPanel title="Vision check" icon={<Eye className="h-4 w-4" />} size="compact">
            <div className="space-y-2">
              <button
                onClick={() => setShowColorBlindnessPreview(!showColorBlindnessPreview)}
                className={[
                  "w-full rounded-xl px-3 py-2 text-xs font-semibold transition ring-1",
                  showColorBlindnessPreview
                    ? "bg-violet-600 text-white ring-violet-500"
                    : "bg-muted text-foreground hover:bg-muted/80 ring-border/60",
                ].join(' ')}
              >
                {showColorBlindnessPreview ? 'Disable preview' : 'Enable preview'}
              </button>
              {showColorBlindnessPreview && (
                <div className="space-y-2 pt-2 border-t border-border/40">
                  {(['normal', 'protanopia', 'deuteranopia', 'tritanopia'] as const).map(mode => (
                    <button
                      key={mode}
                      onClick={() => setColorBlindnessMode(mode)}
                      className={[
                        "w-full rounded-xl px-3 py-2 text-xs font-semibold transition ring-1",
                        colorBlindnessMode === mode
                          ? "bg-violet-100 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 ring-violet-300 dark:ring-violet-700"
                          : "bg-muted text-foreground hover:bg-muted/80 ring-border/60",
                      ].join(' ')}
                    >
                      {mode === 'normal' ? 'Normal' : mode === 'protanopia' ? 'Red-Blind' : mode === 'deuteranopia' ? 'Green-Blind' : 'Blue-Blind'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </ToolPanel>

          {/* Export */}
          {extractedColors.length > 0 && (
            <ToolPanel title="Export code" size="compact">
              <div className="space-y-2">
                {(['css', 'tailwind', 'scss'] as const).map(format => (
                  <button
                    key={format}
                    onClick={() => exportAs(format)}
                    className={[
                      "w-full rounded-xl px-3 py-2 text-xs font-semibold transition ring-1 flex items-center justify-center gap-1.5",
                      copiedHex === format
                        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-emerald-300 dark:ring-emerald-700"
                        : "bg-muted text-foreground hover:bg-muted/80 ring-border/60",
                    ].join(' ')}
                  >
                    {copiedHex === format ? <><Check className="h-3 w-3" /> Copied!</> : <><Copy className="h-3 w-3" /> {format.toUpperCase()}</>}
                  </button>
                ))}
              </div>
            </ToolPanel>
          )}

          {/* Random / Spacebar */}
          <button
            onClick={generateRandomPalette}
            className="w-full rounded-xl bg-gradient-to-r from-violet-500 to-fuchsia-600 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-violet-500/25 hover:shadow-xl hover:-translate-y-0.5 transition-all flex items-center justify-center gap-2"
          >
            <Shuffle className="h-4 w-4" />
            Random palette
            <span className="ml-auto rounded-lg bg-white/20 px-1.5 py-0.5 text-[10px] font-mono">Space</span>
          </button>
        </div>

        {/* ── Right content ── */}
        <div className="lg:col-span-3 space-y-6">

          {/* Trending palettes empty state */}
          {extractedColors.length === 0 && generatedPalette.length === 0 && (
            <ToolPanel title="Trending palettes" icon={<Zap className="h-4 w-4" />}>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {TRENDING_PALETTES.map((palette, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      const colors = palette.colors.map(hex => hexToColor(hex));
                      setExtractedColors(colors);
                      setSelectedColor(colors[0]);
                    }}
                    className="rounded-2xl border border-border/60 p-4 text-left hover:border-violet-300 hover:shadow-md hover:-translate-y-0.5 transition-all"
                  >
                    <p className="text-xs font-semibold text-foreground mb-3">{palette.name}</p>
                    <div className="flex gap-2 h-10">
                      {palette.colors.map((color, i) => (
                        <div key={i} className="flex-1 rounded-lg border border-border/40" style={{ backgroundColor: color }} />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </ToolPanel>
          )}

          {/* Extracted colors grid */}
          {extractedColors.length > 0 && (
            <ToolPanel
              title="Extracted colors"
              toolbar={
                <span className="rounded-full ring-1 ring-violet-300 dark:ring-violet-700 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 px-3 py-1 text-xs font-semibold">
                  {extractedColors.length} colors
                </span>
              }
            >
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                {extractedColors.map((color, index) => (
                  <div
                    key={index}
                    onClick={() => { setSelectedColor(color); setGeneratedPalette([]); }}
                    className={[
                      "cursor-pointer rounded-2xl overflow-hidden transition-all ring-1",
                      selectedColor?.hex === color.hex
                        ? "ring-violet-500 ring-2 scale-105"
                        : "ring-border/40 hover:ring-violet-300",
                    ].join(' ')}
                  >
                    <div className="relative">
                      <div className="w-full h-20" style={{ backgroundColor: color.hex }} />
                      {dominantColorIndex === index && (
                        <span className="absolute top-1 left-1 rounded-full bg-blue-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
                          DOM
                        </span>
                      )}
                      <button
                        onClick={e => { e.stopPropagation(); toggleColorLock(index); }}
                        className={[
                          "absolute top-1 right-1 h-6 w-6 rounded-lg flex items-center justify-center transition",
                          color.locked ? "bg-amber-400/90 text-white" : "bg-black/30 hover:bg-black/50 text-white",
                        ].join(' ')}
                      >
                        {color.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                      </button>
                    </div>
                    <div className="bg-muted/50 border-t border-border/40 px-2 py-2 text-center">
                      <p className="text-[10px] font-mono font-semibold text-muted-foreground truncate">{color.hex}</p>
                    </div>
                  </div>
                ))}
              </div>
              {extractedColors.some(c => c.locked) && (
                <button
                  onClick={regenerateWithLockedColors}
                  className="mt-4 w-full rounded-xl ring-1 ring-violet-300 dark:ring-violet-700 bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 py-2.5 text-xs font-semibold hover:bg-violet-100 dark:hover:bg-violet-950/60 transition"
                >
                  Regenerate (keep locked)
                </button>
              )}
            </ToolPanel>
          )}

          {/* Generated harmony palette */}
          {generatedPalette.length > 0 && (
            <ToolPanel
              title={`${harmonyMode.charAt(0).toUpperCase() + harmonyMode.slice(1).replace('-', ' ')} harmony`}
              icon={<Palette className="h-4 w-4" />}
            >
              <div className="space-y-6">
                {/* Color grid */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {generatedPalette.map((color, index) => {
                    const isHov = hoveredColorIndex === (index + 1000);
                    return (
                      <div
                        key={index}
                        className="rounded-2xl overflow-hidden shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer group"
                        onMouseEnter={() => setHoveredColorIndex(index + 1000)}
                        onMouseLeave={() => setHoveredColorIndex(null)}
                      >
                        <div className="relative h-32" style={{ backgroundColor: color.hex }} onClick={() => copyToClipboard(color.hex)}>
                          <div className={["absolute inset-0 bg-black/60 flex flex-col items-center justify-center gap-2 transition", isHov ? "opacity-100" : "opacity-0"].join(' ')}>
                            <p className="text-white text-sm font-mono font-bold">{color.hex}</p>
                            <p className="text-white/80 text-xs">RGB ({color.rgb.r}, {color.rgb.g}, {color.rgb.b})</p>
                            <span className="inline-flex items-center gap-1 rounded-lg bg-white/20 px-2 py-1 text-white text-xs">
                              <Copy className="h-3 w-3" /> Copy
                            </span>
                          </div>
                        </div>
                        <div className="bg-card border-t border-border/40 p-3 space-y-1">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-mono font-bold text-foreground">{color.hex}</p>
                            <CopyButton text={color.hex} label="HEX" />
                          </div>
                          <p className="text-[10px] text-muted-foreground">HSL {color.hsl.h}° {color.hsl.s}% {color.hsl.l}%</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Gradient generator */}
                <ToolPanel title="Gradient generator" size="compact">
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      {(['linear', 'radial'] as const).map(t => (
                        <button
                          key={t}
                          onClick={() => setGradientType(t)}
                          className={[
                            "flex-1 rounded-xl py-2 text-xs font-semibold transition",
                            gradientType === t
                              ? "bg-violet-600 text-white shadow-lg shadow-violet-500/25"
                              : "bg-muted text-foreground hover:bg-muted/80 ring-1 ring-border/60",
                          ].join(' ')}
                        >
                          {t.charAt(0).toUpperCase() + t.slice(1)}
                        </button>
                      ))}
                    </div>
                    {gradientType === 'linear' && (
                      <div className="flex items-center gap-3">
                        <label className="text-xs font-medium text-muted-foreground min-w-fit">Angle</label>
                        <input type="range" min="0" max="360" value={gradientAngle} onChange={e => setGradientAngle(Number(e.target.value))} className="flex-1 accent-violet-600" />
                        <span className="text-xs font-mono bg-muted px-2 py-1 rounded-lg min-w-fit">{gradientAngle}°</span>
                      </div>
                    )}
                    <div className="h-28 w-full rounded-2xl border border-border/40" style={{ background: generateGradient(generatedPalette) }} />
                    <div className="flex gap-2">
                      <code className="flex-1 rounded-xl bg-muted px-3 py-2 text-[11px] font-mono text-muted-foreground truncate">
                        {generateGradient(generatedPalette)}
                      </code>
                      <button
                        onClick={() => { navigator.clipboard.writeText(generateGradient(generatedPalette)); setCopiedHex('gradient'); setTimeout(() => setCopiedHex(null), 2000); }}
                        className={[
                          "shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition ring-1 flex items-center gap-1.5",
                          copiedHex === 'gradient'
                            ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-emerald-300"
                            : "bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 ring-violet-300 dark:ring-violet-700",
                        ].join(' ')}
                      >
                        {copiedHex === 'gradient' ? <><Check className="h-3 w-3" /> Copied</> : <><Copy className="h-3 w-3" /> Copy CSS</>}
                      </button>
                    </div>
                  </div>
                </ToolPanel>

                {/* Contrast checker */}
                <ToolPanel title="Contrast checker" size="compact">
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    {([{ label: 'Color 1', setter: setContrastColor1 }, { label: 'Color 2', setter: setContrastColor2 }] as const).map(({ label, setter }) => (
                      <div key={label}>
                        <label className="text-xs font-medium text-muted-foreground block mb-1.5">{label}</label>
                        <select
                          onChange={e => setter(generatedPalette[Number(e.target.value)] ?? null)}
                          className="w-full rounded-xl border border-border/60 bg-background px-3 py-2 text-sm"
                        >
                          <option>Select color</option>
                          {generatedPalette.map((c, i) => <option key={i} value={i}>{c.hex}</option>)}
                        </select>
                      </div>
                    ))}
                  </div>
                  {contrastColor1 && contrastColor2 && (() => {
                    const result = calculateContrast(contrastColor1.rgb, contrastColor2.rgb);
                    return (
                      <div className="space-y-3">
                        <div className="flex h-14 rounded-xl overflow-hidden border border-border/40">
                          <div className="flex-1 transition-all" style={{ backgroundColor: contrastColor1.hex }} />
                          <div className="flex-1 transition-all" style={{ backgroundColor: contrastColor2.hex }} />
                        </div>
                        <div className="flex items-center justify-between">
                          <p className="text-lg font-bold text-foreground">{result.ratio}:1</p>
                          <span className={[
                            "rounded-full px-3 py-1 text-xs font-bold ring-1",
                            result.level === 'AAA' ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 ring-emerald-300 dark:ring-emerald-700" :
                              result.level === 'AA' ? "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 ring-amber-300 dark:ring-amber-700" :
                                "bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-300 ring-red-300 dark:ring-red-700",
                          ].join(' ')}>
                            WCAG {result.level}
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </ToolPanel>
              </div>
            </ToolPanel>
          )}

          {/* Empty state */}
          {extractedColors.length === 0 && generatedPalette.length === 0 && (
            <ToolPanel>
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <div className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-600 text-white shadow-xl shadow-violet-500/30 mb-5">
                  <Palette className="h-8 w-8" />
                </div>
                <p className="text-base font-semibold text-foreground">Upload an image or generate a random palette</p>
                <p className="mt-1 text-sm text-muted-foreground">Your colors will appear here</p>
              </div>
            </ToolPanel>
          )}
        </div>
      </div>
    </div>
  );
};

export default ColorPaletteGenerator;
