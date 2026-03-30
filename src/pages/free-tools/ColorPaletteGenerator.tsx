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
  const [searchQuery, setSearchQuery] = useState('');
  const [showAdvancedOptions, setShowAdvancedOptions] = useState(false);

  // Color harmony generation
  const generateComplementary = (color: Color): Color[] => {
    const hsl = color.hsl;
    return [
      color,
      hslToColor({ h: (hsl.h + 180) % 360, s: hsl.s, l: hsl.l }),
    ];
  };

  const generateAnalogous = (color: Color): Color[] => {
    const hsl = color.hsl;
    return [
      hslToColor({ h: (hsl.h - 30 + 360) % 360, s: hsl.s, l: hsl.l }),
      color,
      hslToColor({ h: (hsl.h + 30) % 360, s: hsl.s, l: hsl.l }),
    ];
  };

  const generateTriadic = (color: Color): Color[] => {
    const hsl = color.hsl;
    return [
      color,
      hslToColor({ h: (hsl.h + 120) % 360, s: hsl.s, l: hsl.l }),
      hslToColor({ h: (hsl.h + 240) % 360, s: hsl.s, l: hsl.l }),
    ];
  };

  const generateSplitComplementary = (color: Color): Color[] => {
    const hsl = color.hsl;
    return [
      color,
      hslToColor({ h: (hsl.h + 150) % 360, s: hsl.s, l: hsl.l }),
      hslToColor({ h: (hsl.h + 210) % 360, s: hsl.s, l: hsl.l }),
    ];
  };

  const generateTetradic = (color: Color): Color[] => {
    const hsl = color.hsl;
    return [
      color,
      hslToColor({ h: (hsl.h + 90) % 360, s: hsl.s, l: hsl.l }),
      hslToColor({ h: (hsl.h + 180) % 360, s: hsl.s, l: hsl.l }),
      hslToColor({ h: (hsl.h + 270) % 360, s: hsl.s, l: hsl.l }),
    ];
  };

  const generateMonochromatic = (color: Color): Color[] => {
    const hsl = color.hsl;
    return [
      hslToColor({ h: hsl.h, s: hsl.s, l: 20 }),
      hslToColor({ h: hsl.h, s: hsl.s, l: 40 }),
      color,
      hslToColor({ h: hsl.h, s: hsl.s, l: 80 }),
      hslToColor({ h: hsl.h, s: hsl.s, l: 95 }),
    ];
  };

  const hslToColor = (hsl: { h: number; s: number; l: number }): Color => {
    const h = hsl.h / 360;
    const s = hsl.s / 100;
    const l = hsl.l / 100;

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
      hex: rgbToHex({ r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) }),
      rgb: { r: Math.round(r * 255), g: Math.round(g * 255), b: Math.round(b * 255) },
      hsl: hsl,
    };
  };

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

  const rgbToHsl = (rgb: { r: number; g: number; b: number }): { h: number; s: number; l: number } => {
    let r = rgb.r / 255;
    let g = rgb.g / 255;
    let b = rgb.b / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0;
    const l = (max + min) / 2;

    if (max === min) {
      h = s = 0;
    } else {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
        case g: h = ((b - r) / d + 2) / 6; break;
        case b: h = ((r - g) / d + 4) / 6; break;
      }
    }

    return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
  };

  const rgbToHex = (rgb: { r: number; g: number; b: number }): string => {
    return '#' + [rgb.r, rgb.g, rgb.b].map(x => {
      const hex = x.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    }).join('').toUpperCase();
  };

  const handleColorBlindnessTransform = (color: { r: number; g: number; b: number }): { r: number; g: number; b: number } => {
    const r = color.r / 255;
    const g = color.g / 255;
    const b = color.b / 255;

    switch (colorBlindnessMode) {
      case 'protanopia':
        return {
          r: Math.round((0.567 * r + 0.433 * g) * 255),
          g: Math.round((0.558 * r + 0.442 * g) * 255),
          b: Math.round((0.242 * b) * 255),
        };
      case 'deuteranopia':
        return {
          r: Math.round((0.625 * r + 0.375 * g) * 255),
          g: Math.round((0.7 * r + 0.3 * g) * 255),
          b: Math.round((0.3 * b) * 255),
        };
      case 'tritanopia':
        return {
          r: Math.round((0.95 * r + 0.05 * b) * 255),
          g: Math.round((0.433 * g + 0.567 * b) * 255),
          b: Math.round((0.475 * r + 0.525 * b) * 255),
        };
      default:
        return color;
    }
  };

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        canvas.width = img.width;
        canvas.height = img.height;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        const colorMap = new Map<string, number>();
        for (let i = 0; i < data.length; i += 4) {
          const rgb = { r: data[i], g: data[i + 1], b: data[i + 2] };
          const hex = rgbToHex(rgb);
          colorMap.set(hex, (colorMap.get(hex) || 0) + 1);
        }

        const sortedColors = Array.from(colorMap.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 12)
          .map(([hex]) => {
            const rgb = hexToRgb(hex);
            return {
              hex,
              rgb,
              hsl: rgbToHsl(rgb),
              locked: false,
            };
          });

        setExtractedColors(sortedColors);
        setUploadedImageThumb(e.target?.result as string);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  const handleGenerateHarmony = useCallback(() => {
    if (!selectedColor) return;

    let palette: Color[] = [];
    switch (harmonyMode) {
      case 'complementary':
        palette = generateComplementary(selectedColor);
        break;
      case 'analogous':
        palette = generateAnalogous(selectedColor);
        break;
      case 'triadic':
        palette = generateTriadic(selectedColor);
        break;
      case 'split-complementary':
        palette = generateSplitComplementary(selectedColor);
        break;
      case 'tetradic':
        palette = generateTetradic(selectedColor);
        break;
      case 'monochromatic':
        palette = generateMonochromatic(selectedColor);
        break;
    }

    setGeneratedPalette(palette);
  }, [selectedColor, harmonyMode]);

  const handleCopyToClipboard = useCallback((hex: string) => {
    navigator.clipboard.writeText(hex).then(() => {
      setCopiedHex(hex);
      setTimeout(() => setCopiedHex(null), 2000);
    });
  }, []);

  const handleExportPalette = useCallback((format: ExportFormat) => {
    let content = '';
    const colors = generatedPalette.length > 0 ? generatedPalette : extractedColors;

    if (format === 'css') {
      content = ':root {\n';
      colors.forEach((color, idx) => {
        content += `  --color-${idx}: ${color.hex};\n`;
      });
      content += '}';
    } else if (format === 'tailwind') {
      content = 'export const colors = {\n';
      colors.forEach((color, idx) => {
        content += `  'color-${idx}': '${color.hex}',\n`;
      });
      content += '};';
    } else if (format === 'scss') {
      colors.forEach((color, idx) => {
        content += `$color-${idx}: ${color.hex};\n`;
      });
    }

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `palette.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }, [generatedPalette, extractedColors]);

  const handleToggleLock = useCallback((index: number) => {
    const newColors = [...extractedColors];
    newColors[index] = { ...newColors[index], locked: !newColors[index].locked };
    setExtractedColors(newColors);
  }, [extractedColors]);

  const handleRotateHue = useCallback(() => {
    const newColors = extractedColors.map(color => {
      const newHsl = { ...color.hsl, h: (color.hsl.h + 30) % 360 };
      return hslToColor(newHsl);
    });
    setExtractedColors(newColors.map((color, idx) => ({ ...color, locked: extractedColors[idx].locked })));
  }, [extractedColors]);

  const handleShuffleColors = useCallback(() => {
    const newColors = extractedColors
      .filter((_, idx) => !extractedColors[idx].locked)
      .map(() => {
        const h = Math.random() * 360;
        const s = 50 + Math.random() * 50;
        const l = 40 + Math.random() * 20;
        return hslToColor({ h, s, l });
      });

    const result = [...extractedColors];
    let newColorIdx = 0;
    for (let i = 0; i < result.length; i++) {
      if (!result[i].locked) {
        result[i] = newColors[newColorIdx++];
      }
    }
    setExtractedColors(result);
  }, [extractedColors]);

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

  const filteredPalettes = TRENDING_PALETTES.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const selectedColorWithBlindness = selectedColor && showColorBlindnessPreview
    ? { ...selectedColor, rgb: handleColorBlindnessTransform(selectedColor.rgb) }
    : selectedColor;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Panel - Upload and Options */}
        <div className="lg:col-span-1 space-y-4">
          {/* Upload Section */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Upload Image</h3>
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => document.getElementById('imageInput')?.click()}
              className="rounded-xl border-2 border-dashed border-border/60 p-8 text-center hover:border-primary/40 transition cursor-pointer"
            >
              <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm font-medium text-foreground">Drag or click to upload</p>
              <p className="text-xs text-muted-foreground mt-1">PNG, JPG, WebP supported</p>
            </div>
            <input
              id="imageInput"
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files && handleImageUpload(e.target.files[0])}
              className="hidden"
            />
          </div>

          {/* Trending Palettes */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Trending Palettes</h3>
            <input
              type="text"
              placeholder="Search palettes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-border bg-muted/50 text-foreground placeholder-muted-foreground text-sm mb-3"
            />
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {filteredPalettes.map((palette, idx) => (
                <button
                  key={idx}
                  onClick={() => setExtractedColors(palette.colors.map(hex => {
                    const rgb = hexToRgb(hex);
                    return { hex, rgb, hsl: rgbToHsl(rgb), locked: false };
                  }))}
                  className="w-full text-left p-2 rounded-lg hover:bg-muted transition"
                >
                  <p className="text-xs font-medium text-foreground mb-1">{palette.name}</p>
                  <div className="flex gap-1">
                    {palette.colors.map((color, cidx) => (
                      <div
                        key={cidx}
                        className="flex-1 h-6 rounded-md"
                        style={{ backgroundColor: color }}
                      />
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Harmony Mode */}
          {selectedColor && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Harmony Mode</h3>
              <select
                value={harmonyMode}
                onChange={(e) => setHarmonyMode(e.target.value as HarmonyMode)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-muted/50 text-foreground text-sm mb-3"
              >
                <option value="complementary">Complementary</option>
                <option value="analogous">Analogous</option>
                <option value="triadic">Triadic</option>
                <option value="split-complementary">Split-Complementary</option>
                <option value="tetradic">Tetradic</option>
                <option value="monochromatic">Monochromatic</option>
              </select>
              <button
                onClick={handleGenerateHarmony}
                className="w-full px-3 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:brightness-110 transition"
              >
                <Zap className="w-4 h-4 inline mr-2" />
                Generate
              </button>
            </div>
          )}

          {/* Color Blindness Simulator */}
          {selectedColor && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Color Blindness</h3>
              <select
                value={colorBlindnessMode}
                onChange={(e) => setColorBlindnessMode(e.target.value as ColorBlindnessMode)}
                className="w-full px-3 py-2 rounded-lg border border-border bg-muted/50 text-foreground text-sm mb-3"
              >
                <option value="normal">Normal Vision</option>
                <option value="protanopia">Protanopia (Red-Blind)</option>
                <option value="deuteranopia">Deuteranopia (Green-Blind)</option>
                <option value="tritanopia">Tritanopia (Blue-Yellow Blind)</option>
              </select>
              <button
                onClick={() => setShowColorBlindnessPreview(!showColorBlindnessPreview)}
                className="w-full px-3 py-2 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-muted transition"
              >
                {showColorBlindnessPreview ? <EyeOff className="w-4 h-4 inline mr-2" /> : <Eye className="w-4 h-4 inline mr-2" />}
                {showColorBlindnessPreview ? 'Hide' : 'Show'} Preview
              </button>
            </div>
          )}

          {/* Actions */}
          {extractedColors.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-2">
              <button
                onClick={handleShuffleColors}
                className="w-full px-3 py-2 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-muted transition"
              >
                <Shuffle className="w-4 h-4 inline mr-2" />
                Shuffle
              </button>
              <button
                onClick={handleRotateHue}
                className="w-full px-3 py-2 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-muted transition"
              >
                <Palette className="w-4 h-4 inline mr-2" />
                Rotate Hue
              </button>
              <button
                onClick={() => setShowAdvancedOptions(!showAdvancedOptions)}
                className="w-full px-3 py-2 rounded-lg border border-border text-foreground text-sm font-medium hover:bg-muted transition"
              >
                Export
              </button>
              {showAdvancedOptions && (
                <div className="pt-2 space-y-2 border-t border-border">
                  <button
                    onClick={() => handleExportPalette('css')}
                    className="w-full px-3 py-2 text-xs bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition"
                  >
                    CSS
                  </button>
                  <button
                    onClick={() => handleExportPalette('tailwind')}
                    className="w-full px-3 py-2 text-xs bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition"
                  >
                    Tailwind
                  </button>
                  <button
                    onClick={() => handleExportPalette('scss')}
                    className="w-full px-3 py-2 text-xs bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition"
                  >
                    SCSS
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Gradient Angle */}
          {extractedColors.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Gradient Angle</h3>
              <input
                type="range"
                min="0"
                max="360"
                value={gradientAngle}
                onChange={(e) => setGradientAngle(Number(e.target.value))}
                className="w-full accent-primary"
              />
              <p className="text-xs text-muted-foreground mt-2 text-center">{gradientAngle}°</p>
            </div>
          )}
        </div>

        {/* Right Panel - Color Display */}
        <div className="lg:col-span-2 space-y-4">
          {uploadedImageThumb && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Uploaded Image</h3>
              <img src={uploadedImageThumb} alt="Uploaded" className="w-full h-48 object-cover rounded-xl" />
            </div>
          )}

          {/* Extracted Colors */}
          {extractedColors.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Extracted Colors</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {extractedColors.map((color, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedColor(color)}
                    className={`rounded-xl border-2 transition p-3 ${
                      selectedColor?.hex === color.hex
                        ? 'border-primary/80 bg-primary/5'
                        : 'border-border/60 hover:border-primary/40'
                    }`}
                  >
                    <div
                      className="w-full aspect-square rounded-lg mb-2"
                      style={{ backgroundColor: color.hex }}
                    />
                    <div className="text-left">
                      <p className="text-xs font-semibold text-foreground truncate">{color.hex}</p>
                      <p className="text-xs text-muted-foreground">RGB({color.rgb.r}, {color.rgb.g}, {color.rgb.b})</p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleLock(idx);
                      }}
                      className="mt-2 w-full text-xs py-1 rounded border border-border/60 hover:bg-muted transition"
                    >
                      {color.locked ? <Lock className="w-3 h-3 inline mr-1" /> : <Unlock className="w-3 h-3 inline mr-1" />}
                      {color.locked ? 'Locked' : 'Unlock'}
                    </button>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Selected Color Info */}
          {selectedColor && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-foreground">Selected Color</h3>
              </div>
              <div
                className="w-full h-24 rounded-xl mb-4"
                style={{ backgroundColor: selectedColorWithBlindness?.hex }}
              />
              <div className="grid grid-cols-2 gap-3 mb-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">HEX</p>
                  <p className="font-mono text-foreground">{selectedColor.hex}</p>
                </div>
                <div>
                  <button
                    onClick={() => handleCopyToClipboard(selectedColor.hex)}
                    className="mt-5 text-xs text-primary hover:underline"
                  >
                    {copiedHex === selectedColor.hex ? <Check className="w-4 h-4 inline" /> : <Copy className="w-4 h-4 inline" />}
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">RGB</p>
                  <p className="font-mono text-foreground">rgb({selectedColorWithBlindness?.rgb.r}, {selectedColorWithBlindness?.rgb.g}, {selectedColorWithBlindness?.rgb.b})</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">HSL</p>
                  <p className="font-mono text-foreground">hsl({selectedColor.hsl.h}°, {selectedColor.hsl.s}%, {selectedColor.hsl.l}%)</p>
                </div>
              </div>
            </div>
          )}

          {/* Generated Palette */}
          {generatedPalette.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Generated Palette ({harmonyMode})</h3>
              <div className="space-y-3">
                {generatedPalette.map((color, idx) => (
                  <div key={idx} className="flex items-center gap-3">
                    <div
                      className="w-12 h-12 rounded-lg"
                      style={{ backgroundColor: color.hex }}
                    />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-foreground">{color.hex}</p>
                      <p className="text-xs text-muted-foreground">rgb({color.rgb.r}, {color.rgb.g}, {color.rgb.b})</p>
                    </div>
                    <button
                      onClick={() => handleCopyToClipboard(color.hex)}
                      className="px-3 py-1 rounded text-xs border border-border hover:bg-muted transition"
                    >
                      {copiedHex === color.hex ? <Check className="w-4 h-4 inline" /> : <Copy className="w-4 h-4 inline" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Gradient Preview */}
          {extractedColors.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Gradient Preview</h3>
              <div
                className="w-full h-24 rounded-xl"
                style={{
                  background: `linear-gradient(${gradientAngle}deg, ${extractedColors.map(c => c.hex).join(', ')})`
                }}
              />
            </div>
          )}

          {/* CTA */}
          {extractedColors.length === 0 && (
            <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center">
              <h3 className="text-base font-bold text-foreground mb-1">Get Started</h3>
              <p className="text-sm text-muted-foreground">Upload an image or browse trending palettes {"→"}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ColorPaletteGenerator;