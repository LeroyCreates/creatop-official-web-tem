import { useRef, useState } from 'react';
import { Upload, Copy, Shuffle, Palette } from 'lucide-react';

interface Color {
  hex: string;
  rgb: { r: number; g: number; b: number };
  hsl: { h: number; s: number; l: number };
}

const ColorPaletteGenerator = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [extractedColors, setExtractedColors] = useState<Color[]>([]);
  const [selectedColor, setSelectedColor] = useState<Color | null>(null);
  const [paletteMode, setPaletteMode] = useState<'complementary' | 'analogous' | 'triadic'>(
    'complementary'
  );
  const [generatedPalette, setGeneratedPalette] = useState<Color[]>([]);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [uploadedImageThumb, setUploadedImageThumb] = useState<string | null>(null);

  const handleImageUpload = (file: File) => {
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
  };

  const extractColors = (img: HTMLImageElement) => {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 100;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(img, 0, 0, 100, 100);
    const imageData = ctx.getImageData(0, 0, 100, 100);
    const data = imageData.data;

    const colorMap: { [key: string]: number } = {};

    for (let i = 0; i < data.length; i += 16) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const hex = rgbToHex(r, g, b);
      colorMap[hex] = (colorMap[hex] || 0) + 1;
    }

    const colors = Object.entries(colorMap)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([hex]) => hexToColor(hex));

    setExtractedColors(colors);
    if (colors.length > 0) {
      setSelectedColor(colors[0]);
    }
  };

  const rgbToHex = (r: number, g: number, b: number): string => {
    return (
      '#' +
      [r, g, b]
        .map((x) => {
          const hex = x.toString(16);
          return hex.length === 1 ? '0' + hex : hex;
        })
        .join('')
    ).toUpperCase();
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

  const rgbToHsl = (r: number, g: number, b: number) => {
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
  };

  const hslToRgb = (h: number, s: number, l: number) => {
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
  };

  const hexToColor = (hex: string): Color => {
    const rgb = hexToRgb(hex);
    const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
    return { hex, rgb, hsl };
  };

  const generatePalette = () => {
    if (!selectedColor) return;

    const { h, s, l } = selectedColor.hsl;
    const colors: Color[] = [];

    if (paletteMode === 'complementary') {
      colors.push(selectedColor);
      const compH = (h + 180) % 360;
      const rgb = hslToRgb(compH, s, l);
      colors.push({
        hex: rgbToHex(rgb.r, rgb.g, rgb.b),
        rgb,
        hsl: { h: compH, s, l },
      });
    } else if (paletteMode === 'analogous') {
      [-30, 0, 30].forEach((offset) => {
        const newH = (h + offset + 360) % 360;
        const rgb = hslToRgb(newH, s, l);
        colors.push({
          hex: rgbToHex(rgb.r, rgb.g, rgb.b),
          rgb,
          hsl: { h: newH, s, l },
        });
      });
    } else if (paletteMode === 'triadic') {
      [0, 120, 240].forEach((offset) => {
        const newH = (h + offset) % 360;
        const rgb = hslToRgb(newH, s, l);
        colors.push({
          hex: rgbToHex(rgb.r, rgb.g, rgb.b),
          rgb,
          hsl: { h: newH, s, l },
        });
      });
    }

    setGeneratedPalette(colors);
  };

  const generateRandomPalette = () => {
    const colors: Color[] = [];
    for (let i = 0; i < 5; i++) {
      const h = Math.floor(Math.random() * 360);
      const s = Math.floor(Math.random() * 50) + 50;
      const l = Math.floor(Math.random() * 30) + 40;
      const rgb = hslToRgb(h, s, l);
      colors.push({
        hex: rgbToHex(rgb.r, rgb.g, rgb.b),
        rgb,
        hsl: { h, s, l },
      });
    }
    setExtractedColors(colors);
    setSelectedColor(colors[0]);
    setGeneratedPalette([]);
    setUploadedImageThumb(null);
  };

  const copyToClipboard = (hex: string) => {
    navigator.clipboard.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 2000);
  };

  const exportAsCss = () => {
    if (extractedColors.length === 0) return;
    let css = ':root {\n';
    extractedColors.forEach((color, index) => {
      css += `  --color-${index + 1}: ${color.hex};\n`;
    });
    css += '}';
    navigator.clipboard.writeText(css);
    setCopiedHex('css');
    setTimeout(() => setCopiedHex(null), 2000);
  };

  const ColorSwatch = ({ color }: { color: Color }) => (
    <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
      <div
        className="w-full h-24 rounded-xl mb-3 border-2 border-border cursor-pointer hover:border-primary/50 transition"
        style={{ backgroundColor: color.hex }}
        onClick={() => copyToClipboard(color.hex)}
        title="Click to copy HEX code"
      />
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
      {/* Hero Section */}
      <div className="text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
          <Palette className="h-7 w-7 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-foreground text-center">Color Palette Generator</h2>
        <p className="text-sm text-muted-foreground text-center">
          Extract colors from images and generate harmonious palettes
        </p>
      </div>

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

          {/* Palette Mode */}
          {selectedColor && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Harmony</h3>
              <div className="space-y-2">
                {(['complementary', 'analogous', 'triadic'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => {
                      setPaletteMode(mode);
                      generatePalette();
                    }}
                    className={`w-full px-3 py-2 rounded-xl font-medium transition text-sm ${
                      paletteMode === mode
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-foreground hover:bg-muted/80'
                    }`}
                  >
                    {mode === 'complementary'
                      ? 'Complementary'
                      : mode === 'analogous'
                        ? 'Analogous'
                        : 'Triadic'}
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

          {/* Export CSS Button */}
          {extractedColors.length > 0 && (
            <button
              onClick={exportAsCss}
              className="w-full h-11 rounded-xl border border-border text-sm font-semibold text-foreground hover:bg-muted transition px-4"
            >
              {copiedHex === 'css' ? 'Copied!' : 'Export as CSS'}
            </button>
          )}
        </div>

        {/* Right Content */}
        <div className="lg:col-span-3 space-y-4">
          {/* Extracted Colors */}
          {extractedColors.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
              <h3 className="text-sm font-semibold text-foreground mb-4">Extracted Colors</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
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
                    <div
                      className="w-full h-20 rounded-xl"
                      style={{ backgroundColor: color.hex }}
                    />
                    <p className="text-xs text-muted-foreground mt-2 text-center font-mono">
                      {color.hex}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Generated Palette */}
          {generatedPalette.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
              <h3 className="text-sm font-semibold text-foreground mb-4">
                {paletteMode === 'complementary'
                  ? 'Complementary Palette'
                  : paletteMode === 'analogous'
                    ? 'Analogous Palette'
                    : 'Triadic Palette'}
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {generatedPalette.map((color, index) => (
                  <ColorSwatch key={index} color={color} />
                ))}
              </div>
            </div>
          )}

          {/* Current Color Details */}
          {selectedColor && generatedPalette.length === 0 && extractedColors.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
              <h3 className="text-sm font-semibold text-foreground mb-4">Color Details</h3>
              <ColorSwatch color={selectedColor} />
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
