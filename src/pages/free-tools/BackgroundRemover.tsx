import { useState, useRef, useCallback } from 'react';
import { Download, RotateCcw, RotateCw, ZoomIn, ZoomOut, Loader } from 'lucide-react';

interface HistoryState {
  canvas: HTMLCanvasElement | null;
  selectedColor: { r: number; g: number; b: number } | null;
}

interface BackgroundConfig {
  type: 'transparent' | 'solid' | 'gradient';
  solidColor?: string;
  gradientStart?: string;
  gradientEnd?: string;
}

const BackgroundRemover = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [processedCanvas, setProcessedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [tolerance, setTolerance] = useState(30);
  const [feather, setFeather] = useState(0);
  const [selectedColor, setSelectedColor] = useState<{ r: number; g: number; b: number } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [mode, setMode] = useState<'magic' | 'colorRange'>('magic');
  const [comparisonMode, setComparisonMode] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [previewOverlay, setPreviewOverlay] = useState(false);
  const [backgroundConfig, setBackgroundConfig] = useState<BackgroundConfig>({ type: 'transparent' });
  const [invertSelection, setInvertSelection] = useState(false);
  const [imageInfo, setImageInfo] = useState<{ width: number; height: number; size: string } | null>(null);