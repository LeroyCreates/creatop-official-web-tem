import { useRef, useState, useCallback } from 'react';
import { Upload, Copy, Shuffle, Palette, Lock, Unlock, Eye, EyeOff, Zap, Check } from 'lucide-react';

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
  const [trendingPaletteSelected, setTrendingPaletteSelected] = useState<number | null>(null);
  const [colorCount, setColorCount] = useState(5);
  const [useKMeansPlusPlus, setUseKMeansPlusPlus] = useState(true);

  // Color conversion utilities
  const hexToRgb = (hex: string): { r: number; g: number; b: number } => {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? {
          r: parseInt(result[1], 16),
          g: parseInt(result[2], 16),
          b: parseInt(result[3], 16),
        }
      : { r: 0, g: 0, b: 0 };
  };

  const rgbToHex = (r: number, g: number, b: number): string => {
    return '#' + [r, g, b].map((x) => {
      const hex = x.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('').toUpperCase();
  };

  const rgbToHsl = (r: number, g: number, b: number): { h: number; s: number; l: number } => {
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
    return { h: h * 360, s: s * 100, l: l * 100 };
  };

  const hslToRgb = (h: number, s: number, l: number): { r: number; g: number; b: number } => {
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
    return { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) };
  };

  const createColor = (hex: string): Color => {
    const rgb = hexToRgb(hex);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    return { hex: hex.toUpperCase(), rgb, hsl };
  };

  // K-means++ clustering for better color extraction
  const kMeansPlusPlus = (pixels: number[][], k: number): Color[] => {
    if (pixels.length === 0) return [];

    // Initialize centroids
    const centroids: number[][] = [];
    centroids.push(pixels[Math.floor(Math.random() * pixels.length)]);

    while (centroids.length < k && centroids.length < pixels.length) {
      const distances = pixels.map((pixel) => {
        let minDistance = Infinity;
        for (const centroid of centroids) {
          const distance =
            Math.pow(pixel[0] - centroid[0], 2) +
            Math.pow(pixel[1] - centroid[1], 2) +
            Math.pow(pixel[2] - centroid[2], 2);
          minDistance = Math.min(minDistance, distance);
        }
        return minDistance;
      });

      const sum = distances.reduce((a, b) => a + b, 0);
      let random = Math.random() * sum;
      for (let i = 0; i < pixels.length; i++) {
        random -= distances[i];
        if (random <= 0) {
          centroids.push(pixels[i]);
          break;
        }
      }
    }

    // K-means iterations
    let clusters: number[][][] = Array.from({ length: k }, () => []);
    let maxIterations = 10;
    let iteration = 0;

    while (iteration < maxIterations) {
      clusters = Array.from({ length: k }, () => []);
      for (const pixel of pixels) {
        let closestCentroid = 0;
        let closestDistance = Infinity;
        for (let i = 0; i < centroids.length; i++) {
          const distance =
            Math.pow(pixel[0] - centroids[i][0], 2) +
            Math.pow(pixel[1] - centroids[i][1], 2) +
            Math.pow(pixel[2] - centroids[i][2], 2);
          if (distance < closestDistance) {
            closestDistance = distance;
            closestCentroid = i;
          }
        }
        clusters[closestCentroid].push(pixel);
      }

      let changed = false;
      for (let i = 0; i < centroids.length; i++) {
        if (clusters[i].length === 0) continue;
        const newCentroid = [
          clusters[i].reduce((sum, p) => sum + p[0], 0) / clusters[i].length,
          clusters[i].reduce((sum, p) => sum + p[1], 0) / clusters[i].length,
          clusters[i].reduce((sum, p) => sum + p[2], 0) / clusters[i].length,
        ];
        if (
          Math.abs(newCentroid[0] - centroids[i][0]) > 1 ||
          Math.abs(newCentroid[1] - centroids[i][1]) > 1 ||
          Math.abs(newCentroid[2] - centroids[i][2]) > 1
        ) {
          changed = true;
        }
        centroids[i] = newCentroid;
      }

      if (!changed) break;
      iteration++;
    }

    return centroids.map((c) => createColor(rgbToHex(Math.round(c[0]), Math.round(c[1]), Math.round(c[2]))));
  };

  const extractColorsFromImage = useCallback(
    (imageData: ImageData, desiredCount: number) => {
      const data = imageData.data;
      const pixels: number[][] = [];

      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] > 128) {
          pixels.push([data[i], data[i + 1], data[i + 2]]);
        }
      }

      // Sample pixels if too many
      if (pixels.length > 5000) {
        const sampled = [];
        const step = Math.floor(pixels.length / 5000);
        for (let i = 0; i < pixels.length; i += step) {
          sampled.push(pixels[i]);
        }
        pixels.length = 0;
        pixels.push(...sampled);
      }

      const k = Math.min(desiredCount, pixels.length);
      const colors = useKMeansPlusPlus ? kMeansPlusPlus(pixels, k) : kMeansPlusPlus(pixels, k);
      return colors;
    },
    [useKMeansPlusPlus]
  );

  const handleImageUpload = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d')!;
          ctx.drawImage(img, 0, 0);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const colors = extractColorsFromImage(imageData, colorCount);
          setExtractedColors(colors.map((c) => ({ ...c, locked: false })));
          setUploadedImageThumb(canvas.toDataURL('image/jpeg', 0.3));
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    },
    [colorCount, extractColorsFromImage]
  );

  const generateComplementaryColor = (color: Color): Color => {
    const hsl = { ...color.hsl };
    hsl.h = (hsl.h + 180) % 360;
    const rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
    return createColor(rgbToHex(rgb.r, rgb.g, rgb.b));
  };

  const generateAnalogousColors = (color: Color, count: number): Color[] => {
    const colors: Color[] = [];
    const angleStep = 360 / count;
    for (let i = 0; i < count; i++) {
      const hsl = { ...color.hsl };
      hsl.h = (hsl.h + angleStep * i) % 360;
      const rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
      colors.push(createColor(rgbToHex(rgb.r, rgb.g, rgb.b)));
    }
    return colors;
  };

  const generateTriadicColors = (color: Color): Color[] => {
    const colors: Color[] = [color];
    for (let i = 1; i < 3; i++) {
      const hsl = { ...color.hsl };
      hsl.h = (hsl.h + (i * 360) / 3) % 360;
      const rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
      colors.push(createColor(rgbToHex(rgb.r, rgb.g, rgb.b)));
    }
    return colors;
  };

  const generateSplitComplementaryColors = (color: Color): Color[] => {
    const colors: Color[] = [color];
    for (let i = 1; i < 3; i++) {
      const hsl = { ...color.hsl };
      hsl.h = (hsl.h + 150 + i * 30) % 360;
      const rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
      colors.push(createColor(rgbToHex(rgb.r, rgb.g, rgb.b)));
    }
    return colors;
  };

  const generateTetricColors = (color: Color): Color[] => {
    const colors: Color[] = [];
    for (let i = 0; i < 4; i++) {
      const hsl = { ...color.hsl };
      hsl.h = (hsl.h + (i * 360) / 4) % 360;
      const rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
      colors.push(createColor(rgbToHex(rgb.r, rgb.g, rgb.b)));
    }
    return colors;
  };

  const generateMonochromaticColors = (color: Color): Color[] => {
    const colors: Color[] = [];
    for (let i = 0; i < 5; i++) {
      const hsl = { ...color.hsl };
      hsl.l = 20 + (i * 60) / 5;
      const rgb = hslToRgb(hsl.h, hsl.s, hsl.l);
      colors.push(createColor(rgbToHex(rgb.r, rgb.g, rgb.b)));
    }
    return colors;
  };

  const generateHarmony = useCallback(() => {
    if (!selectedColor) return;

    let palette: Color[] = [];
    switch (harmonyMode) {
      case 'complementary':
        palette = [selectedColor, generateComplementaryColor(selectedColor)];
        break;
      case 'analogous':
        palette = generateAnalogousColors(selectedColor, 3);
        break;
      case 'triadic':
        palette = generateTriadicColors(selectedColor);
        break;
      case 'split-complementary':
        palette = generateSplitComplementaryColors(selectedColor);
        break;
      case 'tetradic':
        palette = generateTetricColors(selectedColor);
        break;
      case 'monochromatic':
        palette = generateMonochromaticColors(selectedColor);
        break;
    }
    setGeneratedPalette(palette);
  }, [selectedColor, harmonyMode]);

  const copyToClipboard = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex(null), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const toggleColorLock = (index: number) => {
    setExtractedColors((colors) =>
      colors.map((c, i) => (i === index ? { ...c, locked: !c.locked } : c))
    );
  };

  const exportPalette = (format: ExportFormat) => {
    let content = '';
    const colors = generatedPalette.length > 0 ? generatedPalette : extractedColors;

    if (format === 'css') {
      content = ':root {\n';
      colors.forEach((color, index) => {
        content += `  --color-${index}: ${color.hex};\n`;
      });
      content += '}';
    } else if (format === 'tailwind') {
      content = 'module.exports = {\n  theme: {\n    extend: {\n      colors: {\n';
      colors.forEach((color, index) => {
        content += `        color${index}: '${color.hex}',\n`;
      });
      content += '      }\n    }\n  }\n}';
    } else if (format === 'scss') {
      colors.forEach((color, index) => {
        content += `$color-${index}: ${color.hex};\n`;
      });
    }

    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content));
    element.setAttribute('download', `palette.${format === 'scss' ? 'scss' : format === 'tailwind' ? 'js' : 'css'}`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const checkContrast = (hex1: string, hex2: string) => {
    const luminance = (hex: string) => {
      const rgb = hexToRgb(hex);
      const [r, g, b] = [rgb.r, rgb.g, rgb.b].map((x) => {
        x = x / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };

    const lum1 = luminance(hex1);
    const lum2 = luminance(hex2);
    const contrast = (Math.max(lum1, lum2) + 0.05) / (Math.min(lum1, lum2) + 0.05);

    if (contrast > 7) return 'AAA (Enhanced)';
    if (contrast > 4.5) return 'AA (Standard)';
    return 'Fail';
  };

  const simulateColorBlindness = (hex: string, mode: ColorBlindnessMode): string => {
    const rgb = hexToRgb(hex);
    let r = rgb.r / 255;
    let g = rgb.g / 255;
    let b = rgb.b / 255;

    let newR = r,
      newG = g,
      newB = b;

    switch (mode) {
      case 'protanopia':
        newR = 0.567 * r + 0.433 * g;
        newG = 0.558 * r + 0.442 * g;
        newB = 0.242 * b;
        break;
      case 'deuteranopia':
        newR = 0.625 * r + 0.375 * g;
        newG = 0.7 * r + 0.3 * g;
        newB = 0.3 * b;
        break;
      case 'tritanopia':
        newR = 0.95 * r + 0.05 * b;
        newG = 0.433 * g + 0.567 * b;
        newB = 0.475 * g + 0.525 * b;
        break;
    }

    return rgbToHex(
      Math.round(Math.max(0, Math.min(255, newR * 255))),
      Math.round(Math.max(0, Math.min(255, newG * 255))),
      Math.round(Math.max(0, Math.min(255, newB * 255)))
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Palette className="w-8 h-8 text-purple-400" />
            <h1 className="text-4xl font-bold text-white">Color Palette Generator</h1>
          </div>
          <p className="text-gray-300">Extract, generate, and analyze color palettes with AI-powered precision</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Panel - Upload & Extraction */}
          <div className="space-y-6">
            {/* Image Upload */}
            <div className="bg-slate-800 rounded-lg border border-purple-500/30 p-6">
              <h2 className="text-xl font-semibold text-white mb-4">Upload Image</h2>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full border-2 border-dashed border-purple-500 rounded-lg p-6 hover:border-purple-400 transition flex flex-col items-center gap-2 mb-4"
              >
                <Upload className="w-6 h-6 text-purple-400" />
                <span className="text-white">Click to upload or drag & drop</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0])}
                className="hidden"
              />
              <div className="space-y-2">
                <label className="text-sm text-gray-300">Color Count</label>
                <input
                  type="range"
                  min="2"
                  max="10"
                  value={colorCount}
                  onChange={(e) => setColorCount(Number(e.target.value))}
                  className="w-full"
                />
                <div className="text-xs text-gray-400">Selected: {colorCount} colors</div>
              </div>
              <div className="mt-4 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="kmeans"
                  checked={useKMeansPlusPlus}
                  onChange={(e) => setUseKMeansPlusPlus(e.target.checked)}
                  className="rounded"
                />
                <label htmlFor="kmeans" className="text-sm text-gray-300">
                  Use K-means++ Algorithm
                </label>
              </div>
            </div>

            {/* Uploaded Image Thumbnail */}
            {uploadedImageThumb && (
              <div className="bg-slate-800 rounded-lg border border-purple-500/30 p-6">
                <h3 className="text-sm font-semibold text-white mb-2">Preview</h3>
                <img src={uploadedImageThumb} alt="Uploaded" className="w-full rounded" />
              </div>
            )}

            {/* Extracted Colors */}
            {extractedColors.length > 0 && (
              <div className="bg-slate-800 rounded-lg border border-purple-500/30 p-6">
                <h3 className="text-sm font-semibold text-white mb-4">Extracted Colors</h3>
                <div className="space-y-2">
                  {extractedColors.map((color, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-3 p-2 rounded hover:bg-slate-700 cursor-pointer"
                      onClick={() => setSelectedColor(color)}
                    >
                      <div
                        className="w-8 h-8 rounded border border-white/20"
                        style={{ backgroundColor: color.hex }}
                      />
                      <span className="flex-1 text-sm text-gray-300">{color.hex}</span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleColorLock(index);
                        }}
                        className="p-1 hover:bg-slate-600 rounded"
                      >
                        {color.locked ? (
                          <Lock className="w-4 h-4 text-yellow-400" />
                        ) : (
                          <Unlock className="w-4 h-4 text-gray-400" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Trending Palettes */}
            <div className="bg-slate-800 rounded-lg border border-purple-500/30 p-6">
              <h3 className="text-sm font-semibold text-white mb-4">Trending Palettes</h3>
              <div className="space-y-2">
                {TRENDING_PALETTES.map((palette, index) => (
                  <button
                    key={index}
                    onClick={() => {
                      setGeneratedPalette(palette.colors.map((hex) => createColor(hex)));
                      setTrendingPaletteSelected(index);
                    }}
                    className={`w-full p-2 rounded text-left text-sm ${
                      trendingPaletteSelected === index ? 'bg-purple-600' : 'hover:bg-slate-700'
                    }`}
                  >
                    <div className="font-medium text-white mb-1">{palette.name}</div>
                    <div className="flex gap-1">
                      {palette.colors.map((color, i) => (
                        <div
                          key={i}
                          className="w-6 h-6 rounded border border-white/20"
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Middle Panel - Generator */}
          <div className="space-y-6">
            {/* Color Selection & Harmony */}
            <div className="bg-slate-800 rounded-lg border border-purple-500/30 p-6">
              <h2 className="text-xl font-semibold text-white mb-4">Harmony Generator</h2>

              {selectedColor && (
                <div className="mb-4 p-4 rounded bg-slate-700">
                  <div className="flex items-center gap-3 mb-2">
                    <div
                      className="w-12 h-12 rounded border-2 border-white"
                      style={{ backgroundColor: selectedColor.hex }}
                    />
                    <div>
                      <div className="text-sm text-gray-400">Selected Color</div>
                      <div className="text-white font-mono">{selectedColor.hex}</div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs mt-2">
                    <div>
                      <span className="text-gray-400">RGB:</span>
                      <span className="text-white ml-1">
                        {selectedColor.rgb.r}, {selectedColor.rgb.g}, {selectedColor.rgb.b}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400">HSL:</span>
                      <span className="text-white ml-1">
                        {Math.round(selectedColor.hsl.h)}°, {Math.round(selectedColor.hsl.s)}%,
                        {Math.round(selectedColor.hsl.l)}%
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-3 mb-4">
                {(['complementary', 'analogous', 'triadic', 'split-complementary', 'tetradic', 'monochromatic'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => {
                      setHarmonyMode(mode);
                      setSelectedColor(selectedColor);
                      generateHarmony();
                    }}
                    className={`w-full p-2 rounded text-left text-sm capitalize ${
                      harmonyMode === mode
                        ? 'bg-purple-600 text-white'
                        : 'bg-slate-700 text-gray-300 hover:bg-slate-600'
                    }`}
                  >
                    {mode.replace('-', ' ')}
                  </button>
                ))}
              </div>

              <button
                onClick={generateHarmony}
                disabled={!selectedColor}
                className="w-full bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-2"
              >
                <Zap className="w-4 h-4" />
                Generate Palette
              </button>
            </div>

            {/* Generated Palette */}
            {generatedPalette.length > 0 && (
              <div className="bg-slate-800 rounded-lg border border-purple-500/30 p-6">
                <h3 className="text-sm font-semibold text-white mb-4">Generated Palette</h3>
                <div className="grid grid-cols-1 gap-3">
                  {generatedPalette.map((color, index) => (
                    <div key={index} className="flex items-center gap-3 p-2 rounded hover:bg-slate-700">
                      <div
                        className="w-10 h-10 rounded border border-white/20"
                        style={{ backgroundColor: color.hex }}
                      />
                      <div className="flex-1">
                        <div className="text-xs text-gray-400">Color {index + 1}</div>
                        <div className="text-sm text-white font-mono">{color.hex}</div>
                      </div>
                      <button
                        onClick={() => copyToClipboard(color.hex)}
                        className="p-1 hover:bg-slate-600 rounded"
                      >
                        {copiedHex === color.hex ? (
                          <Check className="w-4 h-4 text-green-400" />
                        ) : (
                          <Copy className="w-4 h-4 text-gray-400" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Panel - Tools & Analysis */}
          <div className="space-y-6">
            {/* Export Options */}
            {(generatedPalette.length > 0 || extractedColors.length > 0) && (
              <div className="bg-slate-800 rounded-lg border border-purple-500/30 p-6">
                <h3 className="text-sm font-semibold text-white mb-4">Export Palette</h3>
                <div className="space-y-2">
                  {(['css', 'tailwind', 'scss'] as const).map((format) => (
                    <button
                      key={format}
                      onClick={() => exportPalette(format)}
                      className="w-full bg-slate-700 hover:bg-slate-600 text-white py-2 rounded-lg text-sm capitalize font-medium"
                    >
                      Export as {format.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Contrast Checker */}
            <div className="bg-slate-800 rounded-lg border border-purple-500/30 p-6">
              <h3 className="text-sm font-semibold text-white mb-4">Contrast Checker</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-gray-400 block mb-2">Color 1</label>
                  <input
                    type="color"
                    value={contrastColor1?.hex || '#000000'}
                    onChange={(e) => setContrastColor1(createColor(e.target.value))}
                    className="w-full h-10 rounded cursor-pointer"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400 block mb-2">Color 2</label>
                  <input
                    type="color"
                    value={contrastColor2?.hex || '#FFFFFF'}
                    onChange={(e) => setContrastColor2(createColor(e.target.value))}
                    className="w-full h-10 rounded cursor-pointer"
                  />
                </div>
                {contrastColor1 && contrastColor2 && (
                  <div className="mt-4 p-3 rounded bg-slate-700">
                    <div className="text-xs text-gray-400 mb-2">Contrast Ratio</div>
                    <div className="text-lg font-bold text-white">
                      {checkContrast(contrastColor1.hex, contrastColor2.hex)}
                    </div>
                    <div
                      className="mt-3 h-12 rounded flex items-center justify-center text-white font-bold"
                      style={{
                        backgroundColor: contrastColor1.hex,
                        color: contrastColor2.hex,
                      }}
                    >
                      Sample Text
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Color Blindness Simulator */}
            <div className="bg-slate-800 rounded-lg border border-purple-500/30 p-6">
              <h3 className="text-sm font-semibold text-white mb-4">Color Blindness Simulator</h3>
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-gray-400 block mb-2">Test Color</label>
                  <input
                    type="color"
                    value={selectedColor?.hex || '#FF0000'}
                    onChange={(e) => setSelectedColor(createColor(e.target.value))}
                    className="w-full h-10 rounded cursor-pointer"
                  />
                </div>
                <select
                  value={colorBlindnessMode}
                  onChange={(e) => setColorBlindnessMode(e.target.value as ColorBlindnessMode)}
                  className="w-full bg-slate-700 text-white rounded p-2 text-sm border border-slate-600"
                >
                  <option value="normal">Normal Vision</option>
                  <option value="protanopia">Protanopia (Red-Blind)</option>
                  <option value="deuteranopia">Deuteranopia (Green-Blind)</option>
                  <option value="tritanopia">Tritanopia (Blue-Yellow-Blind)</option>
                </select>
                <div className="flex items-center gap-2 mt-4">
                  <input
                    type="checkbox"
                    id="preview"
                    checked={showColorBlindnessPreview}
                    onChange={(e) => setShowColorBlindnessPreview(e.target.checked)}
                    className="rounded"
                  />
                  <label htmlFor="preview" className="text-sm text-gray-300">
                    Show Preview
                  </label>
                </div>
                {showColorBlindnessPreview && selectedColor && (
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded border border-white/20"
                        style={{ backgroundColor: selectedColor.hex }}
                      />
                      <div className="text-xs">
                        <div className="text-gray-400">Normal</div>
                        <div className="text-white">{selectedColor.hex}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div
                        className="w-12 h-12 rounded border border-white/20"
                        style={{ backgroundColor: simulateColorBlindness(selectedColor.hex, colorBlindnessMode) }}
                      />
                      <div className="text-xs">
                        <div className="text-gray-400">As seen by {colorBlindnessMode}</div>
                        <div className="text-white">{simulateColorBlindness(selectedColor.hex, colorBlindnessMode)}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Gradient Generator */}
            {(generatedPalette.length > 0 || extractedColors.length > 0) && (
              <div className="bg-slate-800 rounded-lg border border-purple-500/30 p-6">
                <h3 className="text-sm font-semibold text-white mb-4">Gradient Preview</h3>
                <div>
                  <label className="text-xs text-gray-400 block mb-2">Angle</label>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    value={gradientAngle}
                    onChange={(e) => setGradientAngle(Number(e.target.value))}
                    className="w-full mb-3"
                  />
                  <div className="text-xs text-gray-400 mb-3">{gradientAngle}°</div>
                  <div
                    className="h-24 rounded border border-white/20"
                    style={{
                      background: `linear-gradient(${gradientAngle}deg, ${(generatedPalette.length > 0 ? generatedPalette : extractedColors).map((c) => c.hex).join(', ')})`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ColorPaletteGenerator;