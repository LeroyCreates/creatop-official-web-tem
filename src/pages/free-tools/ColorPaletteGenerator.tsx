import { useRef, useState, useCallback } from 'react';
import { Upload, Copy, Shuffle, Palette, Lock, Unlock, Eye, EyeOff, Zap } from 'lucide-react';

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
  {
    name: 'Ocean Breeze',
    colors: ['#0A84FF', '#00B4D8', '#48CAE4', '#90E0EF'],
  },
  {
    name: 'Sunset Vibes',
    colors: ['#FF6B35', '#F7931E', '#FDB833', '#FFE156'],
  },
  {
    name: 'Forest Green',
    colors: ['#1B4332', '#2D6A4F', '#40916C', '#52B788'],
  },
  {
    name: 'Neon Purple',
    colors: ['#B537F2', '#833AB4', '#FD1D1D', '#F77737'],
  },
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

  // K-means clustering for better color extraction
  const kMeansClustering = useCallback((pixels: Uint8ClampedArray, k: number = 6) => {
    const points: Array<[number, number, number]> = [];
    for (let i = 0; i < pixels.length; i += 4) {
      points.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
    }

    // Initialize centroids randomly
    let centroids: Array<[number, number, number]> = [];
    for (let i = 0; i < k; i++) {
      const randomPoint = points[Math.floor(Math.random() * points.length)];
      centroids.push([...randomPoint] as [number, number, number]);
    }

    // K-means iterations
    for (let iter = 0; iter < 10; iter++) {
      const clusters: Array<Array<[number, number, number]>> = Array.from({ length: k }, () => []);

      // Assign points to nearest centroid
      for (const point of points) {
        let minDist = Infinity;
        let nearestCluster = 0;
        for (let j = 0; j < centroids.length; j++) {
          const dist =
            Math.pow(point[0] - centroids[j][0], 2) +
            Math.pow(point[1] - centroids[j][1], 2) +
            Math.pow(point[2] - centroids[j][2], 2);
          if (dist < minDist) {
            minDist = dist;
            nearestCluster = j;
          }
        }
        clusters[nearestCluster].push(point);
      }

      // Update centroids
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

    return centroids.map(([r, g, b]) => rgbToHex(r, g, b));
  }, []);

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setUploadedImageThumb(e.target?.result as string);
        extractColors(img);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  const extractColors = useCallback((img: HTMLImageElement) => {
    const canvas = document.createElement('canvas');
    canvas.width = 150;
    canvas.height = 150;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0, 150, 150);
    const imageData = ctx.getImageData(0, 0, 150, 150);
    const hexColors = kMeansClustering(imageData.data, 6);

    const colors: ColorWithLock[] = hexColors.map((hex) => hexToColor(hex));
    setExtractedColors(colors);
    if (colors.length > 0) {
      setSelectedColor(colors[0]);
    }
  }, [kMeansClustering]);

  const rgbToHex = useCallback((r: number, g: number, b: number): string => {
    return (
      '#' +
      [r, g, b]
        .map((x) => {
          const hex = x.toString(16);
          return hex.length === 1 ? '0' + hex : hex;
        })
        .join('')
    ).toUpperCase();
  }, []);

  const hexToRgb = useCallback((hex: string): { r: number; g: number; b: number } => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : { r: 0, g: 0, b: 0 };
  }, []);

  const rgbToHsl = useCallback((r: number, g: number, b: number) => {
    r /= 255;
    g /= 255;
    b /= 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0,
      s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r:
          h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
          break;
        case g:
          h = ((b - r) / d + 2) / 6;
          break;
        case b:
          h = ((r - g) / d + 4) / 6;
          break;
      }
    }

    return {
      h: Math.round(h * 360),
      s: Math.round(s * 100),
      l: Math.round(l * 100),
    };
  }, []);

  const hslToRgb = useCallback((h: number, s: number, l: number) => {
    h = h / 360;
    s = s / 100;
    l = l / 100;

    let r, g, b;

    if (s === 0) {
      r = g = b = l;
    } else {
      const hue2rgb = (p: number, q: number, t: number) => {
        if (t < 0) t += 1;
        if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };

      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r = hue2rgb(p, q, h + 1 / 3);
      g = hue2rgb(p, q, h);
      b = hue2rgb(p, q, h - 1 / 3);
    }

    return {
      r: Math.round(r * 255),
      g: Math.round(g * 255),
      b: Math.round(b * 255),
    };
  }, []);

  const hexToColor = useCallback((hex: string): Color => {
    const rgb = hexToRgb(hex);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    return { hex, rgb, hsl };
  }, [hexToRgb, rgbToHsl]);

  const applyColorBlindnessFilter = useCallback((rgb: { r: number; g: number; b: number }, mode: ColorBlindnessMode) => {
    if (mode === 'normal') return rgb;

    const r = rgb.r / 255;
    const g = rgb.g / 255;
    const b = rgb.b / 255;

    let newR = r, newG = g, newB = b;

    if (mode === 'protanopia') {
      // Red-blind
      newR = 0.567 * r + 0.433 * g;
      newG = 0.558 * r + 0.442 * g;
      newB = 0.242 * r + 0.758 * b;
    } else if (mode === 'deuteranopia') {
      // Green-blind
      newR = 0.625 * r + 0.375 * g;
      newG = 0.7 * r + 0.3 * g;
      newB = 0.3 * g + 0.7 * b;
    } else if (mode === 'tritanopia') {
      // Blue-yellow-blind
      newR = 0.95 * r + 0.05 * b;
      newG = 0.433 * r + 0.567 * g;
      newB = 0.475 * g + 0.525 * b;
    }

    return {
      r: Math.max(0, Math.min(255, Math.round(newR * 255))),
      g: Math.max(0, Math.min(255, Math.round(newG * 255))),
      b: Math.max(0, Math.min(255, Math.round(newB * 255))),
    };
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

    const l1 = getLuminance(rgb1);
    const l2 = getLuminance(rgb2);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    const contrast = (lighter + 0.05) / (darker + 0.05);

    if (contrast >= 7) return { ratio: contrast.toFixed(2), level: 'AAA' };
    if (contrast >= 4.5) return { ratio: contrast.toFixed(2), level: 'AA' };
    return { ratio: contrast.toFixed(2), level: 'Fail' };
  }, []);

  const generatePalette = useCallback(() => {
    if (!selectedColor) return;

    const { h, s, l } = selectedColor.hsl;
    const colors: Color[] = [];

    const modes: Record<HarmonyMode, number[]> = {
      complementary: [0, 180],
      analogous: [-30, 0, 30],
      triadic: [0, 120, 240],
      'split-complementary': [0, 150, 210],
      tetradic: [0, 90, 180, 270],
      monochromatic: [0],
    };

    const offsets = modes[harmonyMode] || [0];

    offsets.forEach((offset) => {
      const newH = (h + offset + 360) % 360;
      const newL = harmonyMode === 'monochromatic' ? l : l;
      const rgb = hslToRgb(newH, s, newL);
      colors.push({
        hex: rgbToHex(rgb.r, rgb.g, rgb.b),
        rgb,
        hsl: { h: newH, s, l: newL },
      });
    });

    // Add tints and shades for monochromatic
    if (harmonyMode === 'monochromatic' && colors.length > 0) {
      const baseColor = colors[0];
      const tintShades: Color[] = [];
      [-20, -10, 10, 20].forEach((lOffset) => {
        const newL = Math.max(0, Math.min(100, l + lOffset));
        const rgb = hslToRgb(baseColor.hsl.h, s, newL);
        tintShades.push({
          hex: rgbToHex(rgb.r, rgb.g, rgb.b),
          rgb,
          hsl: { h: baseColor.hsl.h, s, l: newL },
        });
      });
      colors.push(...tintShades);
    }

    setGeneratedPalette(colors);
  }, [selectedColor, harmonyMode, hslToRgb, rgbToHex]);

  const generateRandomPalette = useCallback(() => {
    const colors: ColorWithLock[] = [];
    for (let i = 0; i < 6; i++) {
      const h = Math.floor(Math.random() * 360);
      const s = Math.floor(Math.random() * 50) + 50;
      const l = Math.floor(Math.random() * 30) + 40;
      const rgb = hslToRgb(h, s, l);
      colors.push({
        hex: rgbToHex(rgb.r, rgb.g, rgb.b),
        rgb,
        hsl: { h, s, l },
        locked: false,
      });
    }
    setExtractedColors(colors);
    setSelectedColor(colors[0]);
    setGeneratedPalette([]);
    setUploadedImageThumb(null);
  }, [hslToRgb, rgbToHex]);

  const regenerateWithLockedColors = useCallback(() => {
    const lockedColors = extractedColors.filter((c) => c.locked);
    const unlockedCount = 6 - lockedColors.length;

    const newColors: ColorWithLock[] = [];
    for (let i = 0; i < 6; i++) {
      const locked = extractedColors[i]?.locked;
      if (locked) {
        newColors.push(extractedColors[i]);
      } else {
        const h = Math.floor(Math.random() * 360);
        const s = Math.floor(Math.random() * 50) + 50;
        const l = Math.floor(Math.random() * 30) + 40;
        const rgb = hslToRgb(h, s, l);
        newColors.push({
          hex: rgbToHex(rgb.r, rgb.g, rgb.b),
          rgb,
          hsl: { h, s, l },
          locked: false,
        });
      }
    }
    setExtractedColors(newColors);
  }, [extractedColors, hslToRgb, rgbToHex]);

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
      output = ':root {\n';
      colors.forEach((color, index) => {
        output += `  --color-${index + 1}: ${color.hex};\n`;
      });
      output += '}';
    } else if (format === 'tailwind') {
      output = 'module.exports = {\n  theme: {\n    extend: {\n      colors: {\n';
      colors.forEach((color, index) => {
        output += `        'custom-${index + 1}': '${color.hex}',\n`;
      });
      output += '      }\n    }\n  }\n}';
    } else if (format === 'scss') {
      colors.forEach((color, index) => {
        output += `$color-${index + 1}: ${color.hex};\n`;
      });
    }

    navigator.clipboard.writeText(output);
    setCopiedHex(format);
    setTimeout(() => setCopiedHex(null), 2000);
  }, [extractedColors, generatedPalette]);

  const generateGradient = useCallback((colors: Color[]): string => {
    if (colors.length === 0) return '';
    const colorStops = colors.map((c) => c.hex).join(', ');
    if (gradientType === 'linear') {
      return `linear-gradient(${gradientAngle}deg, ${colorStops})`;
    } else {
      return `radial-gradient(circle, ${colorStops})`;
    }
  }, [gradientAngle, gradientType]);

  const ColorSwatch = ({ color, onLock, isLocked }: { color: Color; onLock?: () => void; isLocked?: boolean }) => {
    const displayColor = showColorBlindnessPreview ? applyColorBlindnessFilter(color.rgb, colorBlindnessMode) : color.rgb;
    const displayHex = rgbToHex(displayColor.r, displayColor.g, displayColor.b);

    return (
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
        <div className="relative">
          <div
            className="w-full h-32 rounded-xl mb-3 border-2 border-border cursor-pointer hover:border-primary/50 transition"
            style={{ backgroundColor: displayHex }}
            onClick={() => copyToClipboard(color.hex)}
            title="Click to copy HEX code"
          />
          {onLock && (
            <button
              onClick={onLock}
              className="absolute top-2 right-2 p-2 rounded-lg bg-black/30 hover:bg-black/50 transition text-white"
              title={isLocked ? 'Unlock color' : 'Lock color'}
            >
              {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </button>
          )}
        </div>
        <div className="space-y-2 text-xs">
          <div>
            <p className="text-xs font-medium text-muted-foreground">HEX</p>
            <p className="text-sm font-semibold text-foreground font-mono">{color.hex}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">RGB</p>
            <p className="text-sm font-semibold text-foreground font-mono">
              ({color.rgb.r}, {color.rgb.g}, {color.rgb.b})
            </p>
          </div>
          <div>
            <p className="text-xs font-medium text-muted-foreground">HSL</p>
            <p className="text-sm font-semibold text-foreground font-mono">
              ({color.hsl.h}°, {color.hsl.s}%, {color.hsl.l}%)
            </p>
          </div>
        </div>
      </div>
    );
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleImageUpload(files[0]);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left Control Panel */}
        <div className="space-y-4">
          {/* Upload Image */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Upload Image</h3>
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border-2 border-dashed border-border/60 p-8 text-center hover:border-primary/40 transition cursor-pointer"
            >
              <Upload className="w-6 h-6 text-muted-foreground mx-auto mb-2" />
              <p className="text-muted-foreground font-medium text-xs">Drag or click to upload</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files && handleImageUpload(e.target.files[0])}
              className="hidden"
            />
          </div>

          {/* Uploaded Image Thumbnail */}
          {uploadedImageThumb && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Preview</h3>
              <img
                src={uploadedImageThumb}
                alt="Uploaded"
                className="w-full h-32 object-cover rounded-xl border border-border"
              />
            </div>
          )}

          {/* Harmony Modes */}
          {selectedColor && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Harmony</h3>
              <div className="space-y-2">
                {(['complementary', 'analogous', 'triadic', 'split-complementary', 'tetradic', 'monochromatic'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => {
                      setHarmonyMode(mode);
                      setGeneratedPalette([]);
                    }}
                    className={`w-full px-3 py-2 rounded-xl font-medium transition text-sm ${
                      harmonyMode === mode
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-foreground hover:bg-muted/80'
                    }`}
                  >
                    {mode.charAt(0).toUpperCase() + mode.slice(1).replace('-', ' ')}
                  </button>
                ))}
              </div>
              <button
                onClick={generatePalette}
                className="w-full mt-3 h-9 rounded-xl bg-primary text-primary-foreground font-semibold text-xs flex items-center justify-center hover:brightness-105 transition"
              >
                Generate
              </button>
            </div>
          )}

          {/* Color Blindness Simulation */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Eye className="w-4 h-4" />
              Blindness Check
            </h3>
            <div className="space-y-2">
              <button
                onClick={() => setShowColorBlindnessPreview(!showColorBlindnessPreview)}
                className={`w-full px-3 py-2 rounded-xl font-medium transition text-sm ${
                  showColorBlindnessPreview
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground hover:bg-muted/80'
                }`}
              >
                {showColorBlindnessPreview ? 'Disable' : 'Enable'} Preview
              </button>
              {showColorBlindnessPreview && (
                <div className="space-y-2">
                  {(['normal', 'protanopia', 'deuteranopia', 'tritanopia'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setColorBlindnessMode(mode)}
                      className={`w-full px-2 py-1 rounded-lg text-xs font-medium transition ${
                        colorBlindnessMode === mode
                          ? 'bg-primary/20 text-primary'
                          : 'bg-muted text-foreground hover:bg-muted/80'
                      }`}
                    >
                      {mode === 'normal' ? 'Normal' : mode === 'protanopia' ? 'Red-Blind' : mode === 'deuteranopia' ? 'Green-Blind' : 'Blue-Blind'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Export Options */}
          {extractedColors.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Export</h3>
              <div className="space-y-2">
                {(['css', 'tailwind', 'scss'] as const).map((format) => (
                  <button
                    key={format}
                    onClick={() => exportAs(format)}
                    className={`w-full px-3 py-2 rounded-xl font-medium transition text-sm ${
                      copiedHex === format
                        ? 'bg-green-500/20 text-green-700'
                        : 'bg-muted text-foreground hover:bg-muted/80'
                    }`}
                  >
                    {copiedHex === format ? '✓ Copied!' : `As ${format.toUpperCase()}`}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Random Palette Button */}
          <button
            onClick={generateRandomPalette}
            className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition"
          >
            <Shuffle className="w-4 h-4" />
            Random Palette
          </button>
        </div>

        {/* Right Content */}
        <div className="lg:col-span-3 space-y-4">
          {/* Trending Palettes */}
          {extractedColors.length === 0 && generatedPalette.length === 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
              <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                <Zap className="w-4 h-4" />
                Trending Palettes
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {TRENDING_PALETTES.map((palette, idx) => (
                  <button
                    key={idx}
                    onClick={() => {
                      const colors = palette.colors.map((hex) => hexToColor(hex));
                      setExtractedColors(colors);
                      setSelectedColor(colors[0]);
                    }}
                    className="rounded-xl border border-border/60 p-4 text-left hover:border-primary/40 transition"
                  >
                    <p className="text-xs font-semibold text-foreground mb-2">{palette.name}</p>
                    <div className="flex gap-2">
                      {palette.colors.map((color, i) => (
                        <div key={i} className="flex-1 h-8 rounded-lg border border-border" style={{ backgroundColor: color }} />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Extracted Colors */}
          {extractedColors.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
              <h3 className="text-sm font-semibold text-foreground mb-4">Extracted Colors</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {extractedColors.map((color, index) => (
                  <div
                    key={index}
                    onClick={() => {
                      setSelectedColor(color);
                      setGeneratedPalette([]);
                    }}
                    className={`cursor-pointer rounded-xl transition transform hover:scale-105 ${
                      selectedColor?.hex === color.hex
                        ? 'ring-2 ring-primary'
                        : 'ring-1 ring-border'
                    }`}
                  >
                    <div className="relative">
                      <div
                        className="w-full h-24 rounded-t-xl"
                        style={{ backgroundColor: color.hex }}
                      />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleColorLock(index);
                        }}
                        className="absolute top-1 right-1 p-1.5 rounded-lg bg-black/30 hover:bg-black/50 transition text-white"
                      >
                        {color.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      </button>
                    </div>
                    <div className="bg-muted/50 rounded-b-xl p-2">
                      <p className="text-xs text-muted-foreground text-center font-mono truncate">
                        {color.hex}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {extractedColors.some((c) => c.locked) && (
                <button
                  onClick={regenerateWithLockedColors}
                  className="w-full mt-3 h-9 rounded-xl bg-primary/20 text-primary font-semibold text-xs hover:bg-primary/30 transition"
                >
                  Regenerate (Keep Locked)
                </button>
              )}
            </div>
          )}

          {/* Generated Palette */}
          {generatedPalette.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
              <h3 className="text-sm font-semibold text-foreground mb-4">
                {harmonyMode.charAt(0).toUpperCase() + harmonyMode.slice(1).replace('-', ' ')} Palette
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-6">
                {generatedPalette.map((color, index) => (
                  <ColorSwatch key={index} color={color} />
                ))}
              </div>

              {/* Gradient Generator */}
              <div className="rounded-xl border border-border/60 bg-muted/30 p-4">
                <h4 className="text-xs font-semibold text-foreground mb-3">Gradient Preview</h4>
                <div className="space-y-2">
                  <div className="flex gap-2 mb-3">
                    <button
                      onClick={() => setGradientType('linear')}
                      className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-medium transition ${
                        gradientType === 'linear'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground hover:bg-muted/80'
                      }`}
                    >
                      Linear
                    </button>
                    <button
                      onClick={() => setGradientType('radial')}
                      className={`flex-1 px-2 py-1.5 rounded-lg text-xs font-medium transition ${
                        gradientType === 'radial'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground hover:bg-muted/80'
                      }`}
                    >
                      Radial
                    </button>
                  </div>
                  {gradientType === 'linear' && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-medium text-muted-foreground min-w-fit">Angle:</label>
                        <input
                          type="range"
                          min="0"
                          max="360"
                          value={gradientAngle}
                          onChange={(e) => setGradientAngle(Number(e.target.value))}
                          className="flex-1"
                        />
                        <span className="text-xs font-mono text-foreground min-w-fit">{gradientAngle}°</span>
                      </div>
                    </div>
                  )}
                  <div
                    className="w-full h-20 rounded-lg border border-border"
                    style={{ background: generateGradient(generatedPalette) }}
                  />
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(generateGradient(generatedPalette));
                      setCopiedHex('gradient');
                      setTimeout(() => setCopiedHex(null), 2000);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition flex items-center justify-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    {copiedHex === 'gradient' ? 'Copied!' : 'Copy CSS'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Contrast Checker */}
          {extractedColors.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
              <h3 className="text-sm font-semibold text-foreground mb-4">Contrast Checker</h3>
              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Color 1</p>
                  <select
                    onChange={(e) => {
                      const color = extractedColors[Number(e.target.value)];
                      setContrastColor1(color);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg border border-border bg-background text-sm"
                  >
                    <option>Select color</option>
                    {extractedColors.map((c, i) => (
                      <option key={i} value={i}>
                        {c.hex}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground mb-2">Color 2</p>
                  <select
                    onChange={(e) => {
                      const color = extractedColors[Number(e.target.value)];
                      setContrastColor2(color);
                    }}
                    className="w-full px-2 py-1.5 rounded-lg border border-border bg-background text-sm"
                  >
                    <option>Select color</option>
                    {extractedColors.map((c, i) => (
                      <option key={i} value={i}>
                        {c.hex}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              {contrastColor1 && contrastColor2 && (
                <div className="space-y-3">
                  <div className="h-16 rounded-lg border border-border overflow-hidden flex">
                    <div className="flex-1" style={{ backgroundColor: contrastColor1.hex }} />
                    <div className="flex-1" style={{ backgroundColor: contrastColor2.hex }} />
                  </div>
                  {(() => {
                    const result = calculateContrast(contrastColor1.rgb, contrastColor2.rgb);
                    return (
                      <div className="space-y-1 text-center">
                        <p className="text-sm font-semibold text-foreground">Ratio: {result.ratio}:1</p>
                        <p
                          className={`text-xs font-medium ${
                            result.level === 'AAA'
                              ? 'text-green-600'
                              : result.level === 'AA'
                                ? 'text-yellow-600'
                                : 'text-red-600'
                          }`}
                        >
                          WCAG {result.level}
                        </p>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}

          {/* Empty State */}
          {extractedColors.length === 0 && generatedPalette.length === 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-12 text-center">
              <Palette className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Upload an image or generate a random palette to get started</p>
            </div>
          )}
        </div>
      </div>

      {/* CTA Section */}
      <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center">
        <h3 className="text-base font-bold text-foreground mb-1">Save your palettes</h3>
        <p className="text-sm text-muted-foreground">Create a library of your favorite colors →</p>
      </div>
    </div>
  );
};

export default ColorPaletteGenerator;
