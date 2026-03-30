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