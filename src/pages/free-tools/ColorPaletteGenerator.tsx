import { useRef, useState, useCallback } from 'react';
import { Upload, Copy, Shuffle, Palette, Lock, Unlock, Eye, EyeOff, Zap, Check } from 'lucide-react';
import FreeToolHero from '@/components/FreeToolHero';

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
  const [hoveredColorIndex, setHoveredColorIndex] = useState<number | null>(null);
  const [colorCount, setColorCount] = useState<4 | 6 | 8 | 10>(6);
  const [dominantColorIndex, setDominantColorIndex] = useState<number | null>(null);

  // K-means++ clustering for better color extraction
  const kMeansClusteringPlusPlus = useCallback((pixels: Uint8ClampedArray, k: number = 6) => {
    const points: Array<[number, number, number]> = [];
    for (let i = 0; i < pixels.length; i += 4) {
      points.push([pixels[i], pixels[i + 1], pixels[i + 2]]);
    }

    if (points.length === 0) return [];

    // K-means++ initialization: choose first centroid randomly, then others with probability proportional to distance
    let centroids: Array<[number, number, number]> = [];

    // Choose first centroid randomly
    centroids.push([...points[Math.floor(Math.random() * points.length)]] as [number, number, number]);

    // Choose remaining k-1 centroids
    for (let c = 1; c < k; c++) {
      const distances: number[] = new Array(points.length);
      let maxDist = 0;

      // Calculate squared distance from each point to nearest centroid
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

      // Choose next centroid with probability proportional to squared distance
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

    // K-means iterations (increased from 10 to 20)
    for (let iter = 0; iter < 20; iter++) {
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

    // Find dominant color (largest cluster)
    const clusters: Array<Array<[number, number, number]>> = Array.from({ length: k }, () => []);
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
    // Increased canvas size from 150x150 to 200x200 for better color capture
    const canvas = document.createElement('canvas');
    canvas.width = 200;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0, 200, 200);
    const imageData = ctx.getImageData(0, 0, 200, 200);
    const hexColors = kMeansClusteringPlusPlus(imageData.data, colorCount);

    const colors: ColorWithLock[] = hexColors.map((hex) => hexToColor(hex));
    setExtractedColors(colors);
    if (colors.length > 0) {
      setSelectedColor(colors[0]);
    }
  }, [kMeansClusteringPlusPlus, colorCount]);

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
      newR = 0.567 * r + 0.433 * g;
      newG = 0.558 * r + 0.442 * g;
      newB = 0.242 * r + 0.758 * b;
    } else if (mode === 'deuteranopia') {
      newR = 0.625 * r + 0.375 * g;
      newG = 0.7 * r + 0.3 * g;
      newB = 0.3 * g + 0.7 * b;
    } else if (mode === 'tritanopia') {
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
    for (let i = 0; i < colorCount; i++) {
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
    setDominantColorIndex(null);
  }, [hslToRgb, rgbToHex, colorCount]);

  const regenerateWithLockedColors = useCallback(() => {
    const lockedColors = extractedColors.filter((c) => c.locked);
    const unlockedCount = colorCount - lockedColors.length;

    const newColors: ColorWithLock[] = [];
    for (let i = 0; i < colorCount; i++) {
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

  const ColorSwatch = ({ color, onLock, isLocked, index }: { color: Color; onLock?: () => void; isLocked?: boolean; index?: number }) => {
    const displayColor = showColorBlindnessPreview ? applyColorBlindnessFilter(color.rgb, colorBlindnessMode) : color.rgb;
    const displayHex = rgbToHex(displayColor.r, displayColor.g, displayColor.b);
    const isHovered = index !== undefined && hoveredColorIndex === index;

    return (
      <div
        className="rounded-2xl overflow-hidden shadow-lg hover:shadow-2xl transition-all duration-300 cursor-pointer group"
        onMouseEnter={() => index !== undefined && setHoveredColorIndex(index)}
        onMouseLeave={() => setHoveredColorIndex(null)}
        style={{
          animation: `fadeInUp 0.5s ease-out ${(index || 0) * 0.08}s both`
        }}
      >
        {/* Main Color Swatch */}
        <div className="relative overflow-hidden">
          <div
            className="w-full h-32 transition-all duration-300 cursor-pointer"
            style={{ backgroundColor: displayHex }}
            onClick={() => copyToClipboard(color.hex)}
            title="Click to copy HEX code"
          />

          {/* Hover Overlay with Info */}
          <div className={`absolute inset-0 bg-black/60 backdrop-blur-sm flex flex-col items-center justify-center transition-all duration-300 ${
            isHovered ? 'opacity-100' : 'opacity-0'
          }`}>
            <div className="text-white text-center space-y-2">
              <p className="text-sm font-mono font-bold">{color.hex}</p>
              <p className="text-xs opacity-80">RGB: ({color.rgb.r}, {color.rgb.g}, {color.rgb.b})</p>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  copyToClipboard(color.hex);
                }}
                className="mt-2 inline-flex items-center gap-1 px-2 py-1 bg-white/20 hover:bg-white/30 rounded-lg text-xs transition"
              >
                <Copy className="w-3 h-3" />
                Copy
              </button>
            </div>
          </div>

          {/* Lock Button */}
          {onLock && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onLock();
              }}
              className="absolute top-3 right-3 p-2 rounded-lg bg-white/90 hover:bg-white text-foreground shadow-lg transition-all duration-200 z-10"
              title={isLocked ? 'Unlock color' : 'Lock color'}
            >
              {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Color Info Section */}
        <div className="bg-card border-t border-border p-4 space-y-2">
          <div className="space-y-1">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">HEX</p>
            <p className="text-sm font-mono font-bold text-foreground">{color.hex}</p>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">RGB</p>
              <p className="text-xs font-mono text-foreground">
                {color.rgb.r}, {color.rgb.g}, {color.rgb.b}
              </p>
            </div>
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">HSL</p>
              <p className="text-xs font-mono text-foreground">
                {color.hsl.h}°, {color.hsl.s}%, {color.hsl.l}%
              </p>
            </div>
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
    <div className="space-y-6 pb-8">
      <FreeToolHero toolId="color-palette" />
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes colorReveal {
          from {
            opacity: 0;
            transform: scale(0.8) rotate(-5deg);
          }
          to {
            opacity: 1;
            transform: scale(1) rotate(0deg);
          }
        }

        @keyframes copyCheck {
          0% {
            transform: scale(0);
          }
          60% {
            transform: scale(1.2);
          }
          100% {
            transform: scale(1);
          }
        }

        @keyframes shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }

        @keyframes slideInUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes pulse {
          0%, 100% {
            opacity: 1;
          }
          50% {
            opacity: 0.5;
          }
        }

        @keyframes dominantPulse {
          0% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.4);
          }
          70% {
            box-shadow: 0 0 0 8px rgba(59, 130, 246, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
          }
        }
      `}</style>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Control Panel */}
        <div className="space-y-6">
          {/* Upload Image */}
          <div className="rounded-2xl border border-border/40 bg-card shadow-lg p-6 hover:border-border/60 transition-all duration-300" style={{ animation: 'fadeInUp 0.5s ease-out 0s both' }}>
            <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider">Upload Image</h3>
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border-2 border-dashed border-border/60 p-8 text-center hover:border-primary/60 hover:bg-primary/5 transition-all duration-300 cursor-pointer group"
            >
              <div className="mb-3 inline-block p-3 rounded-lg bg-primary/10 group-hover:bg-primary/20 transition-all duration-300">
                <Upload className="w-6 h-6 text-primary group-hover:scale-110 transition-transform" />
              </div>
              <p className="text-muted-foreground font-semibold text-xs mb-1">Drag or click</p>
              <p className="text-muted-foreground/70 text-xs">PNG, JPG, SVG up to 5MB</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files && handleImageUpload(e.target.files[0])}
              className="hidden"
            />
          </div>

          {/* Color Count Selector */}
          <div className="rounded-2xl border border-border/40 bg-card shadow-lg p-6" style={{ animation: 'fadeInUp 0.5s ease-out 0.05s both' }}>
            <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider">Colors to Extract</h3>
            <div className="space-y-2">
              {[4, 6, 8, 10].map((count) => (
                <button
                  key={count}
                  onClick={() => setColorCount(count as 4 | 6 | 8 | 10)}
                  className={`w-full px-4 py-3 rounded-lg font-semibold transition-all duration-200 text-xs uppercase tracking-wider ${
                    colorCount === count
                      ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30 scale-100'
                      : 'bg-muted text-foreground hover:bg-muted/80 border border-border/40'
                  }`}
                >
                  {count} Colors
                </button>
              ))}
            </div>
          </div>

          {/* Uploaded Image Thumbnail */}
          {uploadedImageThumb && (
            <div className="rounded-2xl border border-border/40 bg-card shadow-lg p-6" style={{ animation: 'fadeInUp 0.5s ease-out 0.1s both' }}>
              <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider">Preview</h3>
              <img
                src={uploadedImageThumb}
                alt="Uploaded"
                className="w-full h-32 object-cover rounded-lg border border-border/40 shadow-sm"
              />
            </div>
          )}

          {/* Harmony Modes */}
          {selectedColor && (
            <div className="rounded-2xl border border-border/40 bg-card shadow-lg p-6" style={{ animation: 'fadeInUp 0.5s ease-out 0.15s both' }}>
              <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider">Harmony Mode</h3>
              <div className="space-y-2">
                {(['complementary', 'analogous', 'triadic', 'split-complementary', 'tetradic', 'monochromatic'] as const).map((mode, idx) => (
                  <button
                    key={mode}
                    onClick={() => {
                      setHarmonyMode(mode);
                      setGeneratedPalette([]);
                    }}
                    className={`w-full px-4 py-3 rounded-lg font-semibold transition-all duration-200 text-xs uppercase tracking-wider ${
                      harmonyMode === mode
                        ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30 scale-100'
                        : 'bg-muted text-foreground hover:bg-muted/80 border border-border/40'
                    }`}
                    style={{
                      animation: harmonyMode === mode ? 'scaleIn 0.3s ease-out both' : 'none'
                    }}
                  >
                    {mode.charAt(0).toUpperCase() + mode.slice(1).replace('-', ' ')}
                  </button>
                ))}
              </div>
              <button
                onClick={generatePalette}
                className="w-full mt-4 h-11 rounded-lg bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center hover:shadow-lg hover:shadow-primary/30 hover:brightness-105 transition-all duration-300 uppercase tracking-wider"
              >
                Generate Palette
              </button>
            </div>
          )}

          {/* Color Blindness Simulation */}
          <div className="rounded-2xl border border-border/40 bg-card shadow-lg p-6" style={{ animation: 'fadeInUp 0.5s ease-out 0.2s both' }}>
            <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider flex items-center gap-2">
              <Eye className="w-4 h-4" />
              Vision Check
            </h3>
            <div className="space-y-2">
              <button
                onClick={() => setShowColorBlindnessPreview(!showColorBlindnessPreview)}
                className={`w-full px-4 py-3 rounded-lg font-semibold transition-all duration-200 text-xs uppercase tracking-wider ${
                  showColorBlindnessPreview
                    ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                    : 'bg-muted text-foreground hover:bg-muted/80 border border-border/40'
                }`}
              >
                {showColorBlindnessPreview ? 'Disable Preview' : 'Enable Preview'}
              </button>
              {showColorBlindnessPreview && (
                <div className="space-y-2 pt-2 border-t border-border/40" style={{ animation: 'slideInUp 0.3s ease-out both' }}>
                  {(['normal', 'protanopia', 'deuteranopia', 'tritanopia'] as const).map((mode) => (
                    <button
                      key={mode}
                      onClick={() => setColorBlindnessMode(mode)}
                      className={`w-full px-3 py-2 rounded-lg text-xs font-semibold transition-all duration-200 ${
                        colorBlindnessMode === mode
                          ? 'bg-primary/20 text-primary border border-primary/40'
                          : 'bg-muted text-foreground hover:bg-muted/80 border border-border/40'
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
            <div className="rounded-2xl border border-border/40 bg-card shadow-lg p-6" style={{ animation: 'fadeInUp 0.5s ease-out 0.25s both' }}>
              <h3 className="text-sm font-bold text-foreground mb-4 uppercase tracking-wider">Export Code</h3>
              <div className="space-y-2">
                {(['css', 'tailwind', 'scss'] as const).map((format) => (
                  <button
                    key={format}
                    onClick={() => exportAs(format)}
                    className={`w-full px-4 py-3 rounded-lg font-semibold transition-all duration-300 text-xs uppercase tracking-wider flex items-center justify-center gap-2 ${
                      copiedHex === format
                        ? 'bg-green-500/20 text-green-700 border border-green-500/40'
                        : 'bg-muted text-foreground hover:bg-muted/80 border border-border/40'
                    }`}
                  >
                    {copiedHex === format ? (
                      <>
                        <Check className="w-4 h-4 animate-pulse" style={{ animation: 'copyCheck 0.5s ease-out' }} />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        {format.toUpperCase()}
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Random Palette Button */}
          <button
            onClick={generateRandomPalette}
            className="w-full h-12 rounded-lg bg-primary text-primary-foreground font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-primary/30 hover:brightness-105 transition-all duration-300 uppercase tracking-wider group"
            style={{ animation: 'fadeInUp 0.5s ease-out 0.3s both' }}
          >
            <Shuffle className="w-5 h-5 group-hover:rotate-180 transition-transform duration-500" />
            Random Palette
          </button>
        </div>

        {/* Right Content */}
        <div className="lg:col-span-3 space-y-6">
          {/* Trending Palettes */}
          {extractedColors.length === 0 && generatedPalette.length === 0 && (
            <div className="rounded-2xl border border-border/40 bg-card shadow-lg p-6" style={{ animation: 'fadeInUp 0.5s ease-out 0.1s both' }}>
              <h3 className="text-sm font-bold text-foreground mb-6 flex items-center gap-2 uppercase tracking-wider">
                <Zap className="w-4 h-4 text-yellow-500" />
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
                    className="rounded-xl border border-border/40 p-4 text-left hover:border-primary/40 hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 group"
                    style={{ animation: `fadeInUp 0.5s ease-out ${0.15 + idx * 0.05}s both` }}
                  >
                    <p className="text-xs font-bold text-foreground mb-3 uppercase tracking-wider">{palette.name}</p>
                    <div className="flex gap-2">
                      {palette.colors.map((color, i) => (
                        <div
                          key={i}
                          className="flex-1 h-10 rounded-lg border border-border/40 shadow-sm hover:shadow-md transition-all duration-200 group-hover:scale-105"
                          style={{ backgroundColor: color, animation: `colorReveal 0.5s ease-out ${i * 0.1}s both` }}
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Extracted Colors */}
          {extractedColors.length > 0 && (
            <div className="rounded-2xl border border-border/40 bg-card shadow-lg p-6" style={{ animation: 'fadeInUp 0.5s ease-out 0.1s both' }}>
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">Extracted Colors</h3>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-primary/10 text-primary">
                  {extractedColors.length} colors
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                {extractedColors.map((color, index) => (
                  <div
                    key={index}
                    onClick={() => {
                      setSelectedColor(color);
                      setGeneratedPalette([]);
                    }}
                    className={`cursor-pointer rounded-lg transition-all duration-300 overflow-hidden ${
                      selectedColor?.hex === color.hex
                        ? 'ring-2 ring-primary ring-offset-2'
                        : 'ring-1 ring-border/40 hover:ring-primary/60'
                    }`}
                    style={{
                      animation: `colorReveal 0.5s ease-out ${index * 0.08}s both`,
                      boxShadow: dominantColorIndex === index ? '0 0 0 0 rgba(59, 130, 246, 0.4)' : 'none'
                    }}
                  >
                    <div className="relative">
                      <div
                        className="w-full h-20 transition-all duration-300"
                        style={{ backgroundColor: color.hex }}
                      />
                      {dominantColorIndex === index && (
                        <div
                          className="absolute top-1 left-1 px-2 py-0.5 bg-blue-500 text-white text-xs font-bold rounded-full"
                          style={{ animation: 'dominantPulse 2s infinite' }}
                        >
                          Dominant
                        </div>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleColorLock(index);
                        }}
                        className={`absolute top-1 right-1 p-1.5 rounded-lg transition-all duration-200 ${
                          color.locked
                            ? 'bg-yellow-500/90 text-white'
                            : 'bg-black/30 hover:bg-black/50 text-white'
                        }`}
                      >
                        {color.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      </button>
                    </div>
                    <div className="bg-muted/50 p-2 text-center border-t border-border/40">
                      <p className="text-xs text-muted-foreground text-center font-mono font-semibold truncate">
                        {color.hex}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
              {extractedColors.some((c) => c.locked) && (
                <button
                  onClick={regenerateWithLockedColors}
                  className="w-full mt-4 h-10 rounded-lg bg-primary/20 text-primary font-bold text-xs hover:bg-primary/30 transition-all duration-300 uppercase tracking-wider border border-primary/40"
                  style={{ animation: 'slideInUp 0.3s ease-out both' }}
                >
                  Regenerate (Keep Locked)
                </button>
              )}
            </div>
          )}

          {/* Generated Palette */}
          {generatedPalette.length > 0 && (
            <div className="rounded-2xl border border-border/40 bg-card shadow-lg p-6 space-y-6" style={{ animation: 'fadeInUp 0.5s ease-out 0.15s both' }}>
              <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">
                {harmonyMode.charAt(0).toUpperCase() + harmonyMode.slice(1).replace('-', ' ')} Harmony
              </h3>

              {/* Color Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {generatedPalette.map((color, index) => (
                  <ColorSwatch key={index} color={color} index={index} />
                ))}
              </div>

              {/* Gradient Generator */}
              <div className="rounded-xl border border-border/40 bg-muted/30 p-6">
                <h4 className="text-xs font-bold text-foreground mb-4 uppercase tracking-wider">Gradient Generator</h4>
                <div className="space-y-4">
                  {/* Type Toggle */}
                  <div className="flex gap-2">
                    <button
                      onClick={() => setGradientType('linear')}
                      className={`flex-1 px-4 py-2.5 rounded-lg text-xs font-bold transition-all duration-200 uppercase tracking-wider ${
                        gradientType === 'linear'
                          ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                          : 'bg-muted text-foreground hover:bg-muted/80 border border-border/40'
                      }`}
                    >
                      Linear
                    </button>
                    <button
                      onClick={() => setGradientType('radial')}
                      className={`flex-1 px-4 py-2.5 rounded-lg text-xs font-bold transition-all duration-200 uppercase tracking-wider ${
                        gradientType === 'radial'
                          ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/30'
                          : 'bg-muted text-foreground hover:bg-muted/80 border border-border/40'
                      }`}
                    >
                      Radial
                    </button>
                  </div>

                  {/* Angle Control */}
                  {gradientType === 'linear' && (
                    <div className="space-y-3">
                      <div className="flex items-center gap-3">
                        <label className="text-xs font-bold text-muted-foreground min-w-fit uppercase tracking-wider">Angle</label>
                        <input
                          type="range"
                          min="0"
                          max="360"
                          value={gradientAngle}
                          onChange={(e) => setGradientAngle(Number(e.target.value))}
                          className="flex-1 h-2 rounded-full bg-border/40 appearance-none cursor-pointer accent-primary"
                        />
                        <span className="text-xs font-mono font-bold text-foreground min-w-fit bg-muted px-2 py-1 rounded">{gradientAngle}°</span>
                      </div>
                    </div>
                  )}

                  {/* Gradient Preview */}
                  <div
                    className="w-full h-32 rounded-lg border-2 border-border/40 shadow-lg transition-all duration-500"
                    style={{ background: generateGradient(generatedPalette) }}
                  />

                  {/* Copy Button */}
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(generateGradient(generatedPalette));
                      setCopiedHex('gradient');
                      setTimeout(() => setCopiedHex(null), 2000);
                    }}
                    className={`w-full px-4 py-3 rounded-lg text-xs font-bold flex items-center justify-center gap-2 transition-all duration-300 uppercase tracking-wider ${
                      copiedHex === 'gradient'
                        ? 'bg-green-500/20 text-green-700 border border-green-500/40'
                        : 'bg-primary/20 text-primary hover:bg-primary/30 border border-primary/40'
                    }`}
                  >
                    {copiedHex === 'gradient' ? (
                      <>
                        <Check className="w-4 h-4" style={{ animation: 'copyCheck 0.5s ease-out' }} />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        Copy CSS
                      </>
                    )}
                  </button>

                  {/* CSS Code Display */}
                  <div className="relative rounded-lg bg-foreground/5 border border-border/40 p-3 font-mono text-xs overflow-x-auto">
                    <code className="text-foreground/70">
                      {generateGradient(generatedPalette)}
                    </code>
                  </div>
                </div>
              </div>

              {/* Contrast Checker */}
              <div className="rounded-xl border border-border/40 bg-muted/30 p-6">
                <h4 className="text-xs font-bold text-foreground mb-4 uppercase tracking-wider">Contrast Checker</h4>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="text-xs font-bold text-muted-foreground mb-2 block uppercase tracking-wider">Color 1</label>
                    <select
                      onChange={(e) => {
                        const color = generatedPalette[Number(e.target.value)];
                        setContrastColor1(color);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-border/40 bg-background text-sm text-foreground font-semibold"
                    >
                      <option>Select color</option>
                      {generatedPalette.map((c, i) => (
                        <option key={i} value={i}>
                          {c.hex}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-muted-foreground mb-2 block uppercase tracking-wider">Color 2</label>
                    <select
                      onChange={(e) => {
                        const color = generatedPalette[Number(e.target.value)];
                        setContrastColor2(color);
                      }}
                      className="w-full px-3 py-2 rounded-lg border border-border/40 bg-background text-sm text-foreground font-semibold"
                    >
                      <option>Select color</option>
                      {generatedPalette.map((c, i) => (
                        <option key={i} value={i}>
                          {c.hex}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                {contrastColor1 && contrastColor2 && (
                  <div className="space-y-4" style={{ animation: 'slideInUp 0.3s ease-out both' }}>
                    <div className="grid grid-cols-2 gap-3 h-16 rounded-lg overflow-hidden border border-border/40 shadow-md">
                      <div style={{ backgroundColor: contrastColor1.hex }} className="transition-all duration-300" />
                      <div style={{ backgroundColor: contrastColor2.hex }} className="transition-all duration-300" />
                    </div>
                    {(() => {
                      const result = calculateContrast(contrastColor1.rgb, contrastColor2.rgb);
                      return (
                        <div className="space-y-2 text-center bg-muted/50 p-4 rounded-lg">
                          <p className="text-lg font-bold text-foreground">{result.ratio}:1</p>
                          <div className={`inline-block rounded-full px-4 py-2 text-xs font-bold uppercase tracking-wider ${
                            result.level === 'AAA'
                              ? 'bg-green-500/20 text-green-700 border border-green-500/40'
                              : result.level === 'AA'
                                ? 'bg-yellow-500/20 text-yellow-700 border border-yellow-500/40'
                                : 'bg-red-500/20 text-red-700 border border-red-500/40'
                          }`}>
                            WCAG {result.level}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Empty State */}
          {extractedColors.length === 0 && generatedPalette.length === 0 && (
            <div className="rounded-2xl border border-border/40 bg-card shadow-lg p-16 text-center" style={{ animation: 'fadeInUp 0.5s ease-out 0.2s both' }}>
              <div className="inline-block p-4 rounded-2xl bg-primary/10 mb-4">
                <Palette className="w-12 h-12 text-primary" />
              </div>
              <p className="text-muted-foreground font-semibold">Upload an image or generate a random palette to get started</p>
            </div>
          )}
        </div>
      </div>

      {/* CTA Section */}
      <div className="rounded-2xl bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 border border-primary/30 p-8 text-center" style={{ animation: 'fadeInUp 0.5s ease-out 0.35s both' }}>
        <h3 className="text-lg font-bold text-foreground mb-2 uppercase tracking-wider">Save Your Palettes</h3>
        <p className="text-sm text-muted-foreground">Create a library of your favorite colors for future projects {"->"}</p>
      </div>
    </div>
  );
};

export default ColorPaletteGenerator;
