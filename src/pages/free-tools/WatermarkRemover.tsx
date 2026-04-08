import { useState, useRef, useCallback, useEffect } from 'react';
import { Download, RotateCcw, Undo2, Redo2, Eraser, Sparkles, Image as ImageIcon } from 'lucide-react';
import { ToolUploadCard, ToolPanel, BeforeAfter, SuccessConfetti, EmptyState } from '@/components/free-tools';

interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface BrushPath {
  points: { x: number; y: number }[];
  radius: number;
}

interface HistoryEntry {
  imageData: string;
  rect: Rectangle | null;
  mode: 'rectangle' | 'brush';
}

const WatermarkRemover = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [rect, setRect] = useState<Rectangle | null>(null);
  const [processedImageData, setProcessedImageData] = useState<string | null>(null);
  const [mode, setMode] = useState<'rectangle' | 'brush'>('rectangle');
  const [brushRadius, setBrushRadius] = useState(15);
  const [brushPath, setBrushPath] = useState<BrushPath | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [showPreview, setShowPreview] = useState(false);
  const [originalSrc, setOriginalSrc] = useState<string | null>(null);
  const [confettiTrigger, setConfettiTrigger] = useState(false);
  const hasFiredConfetti = useRef(false);

  useEffect(() => {
    if (processedImageData && !hasFiredConfetti.current) {
      hasFiredConfetti.current = true;
      setConfettiTrigger((v) => !v);
    }
  }, [processedImageData]);

  // Initialize canvas when image changes
  useEffect(() => {
    if (!image || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.drawImage(image, 0, 0);
    setHistory([]);
    setHistoryIndex(-1);
  }, [image]);

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setImage(img);
        setRect(null);
        setBrushPath(null);
        setProcessedImageData(null);
        setOriginalSrc(e.target?.result as string);
        hasFiredConfetti.current = false;
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  const addToHistory = useCallback(() => {
    if (!canvasRef.current) return;
    const newEntry: HistoryEntry = {
      imageData: canvasRef.current.toDataURL(),
      rect: rect,
      mode: mode,
    };
    const newHistory = history.slice(0, historyIndex + 1);
    newHistory.push(newEntry);
    if (newHistory.length > 10) {
      newHistory.shift();
    } else {
      setHistoryIndex(historyIndex + 1);
    }
    setHistory(newHistory);
  }, [history, historyIndex, rect, mode]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const entry = history[newIndex];
      const img = new Image();
      img.onload = () => {
        if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            setRect(entry.rect);
            setMode(entry.mode);
            setProcessedImageData(null);
            setHistoryIndex(newIndex);
          }
        }
      };
      img.src = entry.imageData;
    }
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const entry = history[newIndex];
      const img = new Image();
      img.onload = () => {
        if (canvasRef.current) {
          const ctx = canvasRef.current.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            setRect(entry.rect);
            setMode(entry.mode);
            setProcessedImageData(null);
            setHistoryIndex(newIndex);
          }
        }
      };
      img.src = entry.imageData;
    }
  }, [history, historyIndex]);

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;

    const x = Math.floor((e.clientX - rect.left) * scaleX);
    const y = Math.floor((e.clientY - rect.top) * scaleY);

    if (mode === 'brush') {
      setBrushPath({ points: [{ x, y }], radius: brushRadius });
    } else {
      setStartPos({ x, y });
    }
    setIsDrawing(true);
  }, [mode, brushRadius]);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current || !image) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;

    const currentX = Math.floor((e.clientX - rect.left) * scaleX);
    const currentY = Math.floor((e.clientY - rect.top) * scaleY);

    if (mode === 'brush' && brushPath) {
      const newBrushPath = { ...brushPath, points: [...brushPath.points, { x: currentX, y: currentY }] };
      setBrushPath(newBrushPath);
      redrawCanvasBrush(newBrushPath);
    } else {
      const newRect: Rectangle = {
        x: Math.min(startPos.x, currentX),
        y: Math.min(startPos.y, currentY),
        width: Math.abs(currentX - startPos.x),
        height: Math.abs(currentY - startPos.y),
      };
      setRect(newRect);
      redrawCanvas(newRect, false);
    }
  }, [isDrawing, image, startPos, mode, brushPath]);

  const handleCanvasMouseUp = useCallback(() => {
    setIsDrawing(false);
  }, []);

  const redrawCanvasBrush = useCallback((path: BrushPath) => {
    if (!canvasRef.current || !image) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(image, 0, 0);

    // Draw brush path preview
    ctx.strokeStyle = 'rgba(59, 130, 246, 0.5)';
    ctx.lineWidth = path.radius * 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    if (path.points.length > 0) {
      ctx.moveTo(path.points[0].x, path.points[0].y);
      for (let i = 1; i < path.points.length; i++) {
        ctx.lineTo(path.points[i].x, path.points[i].y);
      }
      ctx.stroke();
    }
  }, [image]);

  const redrawCanvas = useCallback((drawRect: Rectangle | null, applyInpaint: boolean) => {
    if (!canvasRef.current || !image) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(image, 0, 0);

    if (drawRect) {
      if (applyInpaint) {
        inpaintWatermark(ctx, drawRect);
      } else {
        // Draw selection rectangle
        ctx.strokeStyle = 'rgb(59, 130, 246)';
        ctx.lineWidth = 2;
        ctx.strokeRect(drawRect.x, drawRect.y, drawRect.width, drawRect.height);
        ctx.fillStyle = 'rgba(59, 130, 246, 0.1)';
        ctx.fillRect(drawRect.x, drawRect.y, drawRect.width, drawRect.height);
      }
    }
  }, [image]);

  const inpaintBrushArea = useCallback((ctx: CanvasRenderingContext2D, path: BrushPath) => {
    const imgWidth = ctx.canvas.width;
    const imgHeight = ctx.canvas.height;
    const imageData = ctx.getImageData(0, 0, imgWidth, imgHeight);
    const data = imageData.data;
    const orig = new Uint8ClampedArray(data);

    // Mark pixels to inpaint using brush path
    const toInpaint = new Set<number>();
    for (const point of path.points) {
      for (let dy = -path.radius; dy <= path.radius; dy++) {
        for (let dx = -path.radius; dx <= path.radius; dx++) {
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist <= path.radius) {
            const x = point.x + dx;
            const y = point.y + dy;
            if (x >= 0 && x < imgWidth && y >= 0 && y < imgHeight) {
              toInpaint.add((y * imgWidth + x) * 4);
            }
          }
        }
      }
    }

    // Run multi-pass inpainting with increasing radii
    const radiusValues = [6, 12, 18];
    for (const radius of radiusValues) {
      const borderPixels: { r: number; g: number; b: number; dist: number; bx: number; by: number }[] = [];

      // Sample border pixels around inpaint area
      for (const pixelIdx of toInpaint) {
        const y = Math.floor(pixelIdx / 4 / imgWidth);
        const x = Math.floor((pixelIdx / 4) % imgWidth);

        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx < 0 || nx >= imgWidth || ny < 0 || ny >= imgHeight) continue;
            const nIdx = (ny * imgWidth + nx) * 4;
            if (!toInpaint.has(nIdx)) {
              borderPixels.push({ r: orig[nIdx], g: orig[nIdx + 1], b: orig[nIdx + 2], dist: 0, bx: nx, by: ny });
            }
          }
        }
      }

      // Apply weighted average fill
      for (const pixelIdx of toInpaint) {
        const y = Math.floor(pixelIdx / 4 / imgWidth);
        const x = Math.floor((pixelIdx / 4) % imgWidth);

        let sumR = 0, sumG = 0, sumB = 0, totalWeight = 0;

        for (const bp of borderPixels) {
          const dx = x - bp.bx;
          const dy = y - bp.by;
          const d2 = dx * dx + dy * dy;
          if (d2 === 0) continue;
          const w = 1 / d2;
          sumR += bp.r * w;
          sumG += bp.g * w;
          sumB += bp.b * w;
          totalWeight += w;
        }

        if (totalWeight > 0) {
          data[pixelIdx] = Math.round(sumR / totalWeight);
          data[pixelIdx + 1] = Math.round(sumG / totalWeight);
          data[pixelIdx + 2] = Math.round(sumB / totalWeight);
        }
      }
    }

    // Gaussian blur for smoothing
    const blurRadius = 2;
    const result = new Uint8ClampedArray(data);
    for (const pixelIdx of toInpaint) {
      const y = Math.floor(pixelIdx / 4 / imgWidth);
      const x = Math.floor((pixelIdx / 4) % imgWidth);

      let sumR = 0, sumG = 0, sumB = 0, w = 0;
      for (let dy = -blurRadius; dy <= blurRadius; dy++) {
        for (let dx = -blurRadius; dx <= blurRadius; dx++) {
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || nx >= imgWidth || ny < 0 || ny >= imgHeight) continue;
          const gw = Math.exp(-(dx * dx + dy * dy) / (2 * blurRadius * blurRadius));
          const ni = (ny * imgWidth + nx) * 4;
          sumR += data[ni] * gw;
          sumG += data[ni + 1] * gw;
          sumB += data[ni + 2] * gw;
          w += gw;
        }
      }
      result[pixelIdx] = Math.round(sumR / w);
      result[pixelIdx + 1] = Math.round(sumG / w);
      result[pixelIdx + 2] = Math.round(sumB / w);
    }

    for (let i = 0; i < result.length; i++) data[i] = result[i];
    ctx.putImageData(imageData, 0, 0);
    setProcessedImageData(canvasRef.current!.toDataURL());
  }, []);

  const inpaintWatermark = useCallback((ctx: CanvasRenderingContext2D, rect: Rectangle) => {
    const imgWidth = ctx.canvas.width;
    const imgHeight = ctx.canvas.height;
    const imageData = ctx.getImageData(0, 0, imgWidth, imgHeight);
    const data = imageData.data;
    const orig = new Uint8ClampedArray(data);

    // Clamp rect to image bounds
    const rx = Math.max(0, rect.x);
    const ry = Math.max(0, rect.y);
    const rw = Math.min(rect.width, imgWidth - rx);
    const rh = Math.min(rect.height, imgHeight - ry);
    if (rw <= 0 || rh <= 0) return;

    // Multi-pass inpainting with increasing radii
    const radiusValues = [6, 12, 18];
    for (const radius of radiusValues) {
      // Sample border pixels
      const borderPixels: { r: number; g: number; b: number; dist: number; bx: number; by: number }[] = [];
      for (let y = ry - radius; y < ry + rh + radius; y++) {
        for (let x = rx - radius; x < rx + rw + radius; x++) {
          if (x < 0 || x >= imgWidth || y < 0 || y >= imgHeight) continue;
          if (x >= rx && x < rx + rw && y >= ry && y < ry + rh) continue;
          const insideBand = (x >= rx - radius && x < rx + rw + radius && y >= ry - radius && y < ry + rh + radius);
          if (!insideBand) continue;
          const idx = (y * imgWidth + x) * 4;
          borderPixels.push({ r: orig[idx], g: orig[idx + 1], b: orig[idx + 2], dist: 0, bx: x, by: y });
        }
      }

      // Weighted average fill
      for (let y = ry; y < ry + rh; y++) {
        for (let x = rx; x < rx + rw; x++) {
          const idx = (y * imgWidth + x) * 4;
          let sumR = 0, sumG = 0, sumB = 0, totalWeight = 0;

          const dists: { r: number; g: number; b: number; w: number }[] = [];
          for (const bp of borderPixels) {
            const dx = x - bp.bx;
            const dy = y - bp.by;
            const d2 = dx * dx + dy * dy;
            if (d2 === 0) continue;
            dists.push({ r: bp.r, g: bp.g, b: bp.b, w: 1 / d2 });
          }

          for (const d of dists) {
            sumR += d.r * d.w;
            sumG += d.g * d.w;
            sumB += d.b * d.w;
            totalWeight += d.w;
          }

          if (totalWeight > 0) {
            data[idx] = Math.round(sumR / totalWeight);
            data[idx + 1] = Math.round(sumG / totalWeight);
            data[idx + 2] = Math.round(sumB / totalWeight);
          }
        }
      }
    }

    // Gaussian blur
    const blurRadius = 2;
    const result = new Uint8ClampedArray(data);
    for (let y = ry; y < ry + rh; y++) {
      for (let x = rx; x < rx + rw; x++) {
        let sumR = 0, sumG = 0, sumB = 0, w = 0;
        for (let dy = -blurRadius; dy <= blurRadius; dy++) {
          for (let dx = -blurRadius; dx <= blurRadius; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || nx >= imgWidth || ny < 0 || ny >= imgHeight) continue;
            const gw = Math.exp(-(dx * dx + dy * dy) / (2 * blurRadius * blurRadius));
            const ni = (ny * imgWidth + nx) * 4;
            sumR += data[ni] * gw;
            sumG += data[ni + 1] * gw;
            sumB += data[ni + 2] * gw;
            w += gw;
          }
        }
        const idx = (y * imgWidth + x) * 4;
        result[idx] = Math.round(sumR / w);
        result[idx + 1] = Math.round(sumG / w);
        result[idx + 2] = Math.round(sumB / w);
      }
    }

    for (let i = 0; i < result.length; i++) data[i] = result[i];
    ctx.putImageData(imageData, 0, 0);
    setProcessedImageData(canvasRef.current!.toDataURL());
  }, []);

  const handleRemoveWatermark = useCallback(() => {
    if (!canvasRef.current || !image) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;

    addToHistory();

    if (mode === 'brush' && brushPath) {
      inpaintBrushArea(ctx, brushPath);
      setBrushPath(null);
    } else if (mode === 'rectangle' && rect) {
      inpaintWatermark(ctx, rect);
    }
  }, [rect, mode, brushPath, image, addToHistory, inpaintBrushArea, inpaintWatermark]);

  const handleReset = useCallback(() => {
    setRect(null);
    setBrushPath(null);
    setProcessedImageData(null);
    setHistory([]);
    setHistoryIndex(-1);
    if (canvasRef.current && image) {
      const ctx = canvasRef.current.getContext('2d');
      if (ctx) {
        ctx.drawImage(image, 0, 0);
      }
    }
  }, [image]);

  const handleDownload = useCallback(() => {
    if (!processedImageData) return;
    const link = document.createElement('a');
    link.href = processedImageData;
    link.download = 'watermark-removed.png';
    link.click();
  }, [processedImageData]);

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
    <div className="space-y-6">
      <SuccessConfetti trigger={confettiTrigger} />
      <ToolUploadCard
        mediaType="image"
        accept={{ 'image/*': [] }}
        hint="PNG, JPG, WebP · Brushes and rectangles supported"
        title="Drop your image here"
        subtitle="or click to browse · paste from clipboard"
        onFiles={(files) => files[0] && handleImageUpload(files[0])}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => e.target.files && handleImageUpload(e.target.files[0])}
        className="hidden"
      />
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Left Panel */}
        <div className="lg:col-span-1 space-y-4">
          {/* Mode Selection */}
          {image && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Selection Mode</h3>
              <div className="space-y-2">
                <button
                  onClick={() => setMode('rectangle')}
                  className={`w-full px-3 py-2 rounded-xl font-medium transition text-sm ${
                    mode === 'rectangle'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground hover:bg-muted/80'
                  }`}
                >
                  Rectangle
                </button>
                <button
                  onClick={() => setMode('brush')}
                  className={`w-full px-3 py-2 rounded-xl font-medium transition text-sm ${
                    mode === 'brush'
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground hover:bg-muted/80'
                  }`}
                >
                  Brush
                </button>
              </div>
            </div>
          )}

          {/* Brush Size */}
          {image && mode === 'brush' && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Brush Size: {brushRadius}px</h3>
              <input
                type="range"
                min="10"
                max="50"
                value={brushRadius}
                onChange={(e) => setBrushRadius(Number(e.target.value))}
                className="w-full accent-primary"
              />
            </div>
          )}

          {/* Preview Toggle */}
          {image && (rect || brushPath) && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showPreview}
                  onChange={(e) => setShowPreview(e.target.checked)}
                  className="rounded"
                />
                <span className="text-xs font-medium text-foreground">Show selection preview</span>
              </label>
            </div>
          )}

          {/* Instructions */}
          {image && (
            <>
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3">How to use</h3>
                <ol className="text-xs text-muted-foreground space-y-2 list-decimal list-inside">
                  <li>Select rectangle or brush mode</li>
                  <li>Draw over the watermark area</li>
                  <li>Click "Remove Watermark"</li>
                  <li>Download your cleaned image</li>
                </ol>
              </div>

              {/* Actions */}
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-2">
                <button
                  onClick={handleRemoveWatermark}
                  disabled={!rect && !brushPath}
                  className="w-full h-11 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-violet-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Sparkles className="w-4 h-4" /> Remove Watermark
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={undo}
                    disabled={historyIndex <= 0}
                    className="h-10 rounded-xl border border-border bg-muted text-foreground font-medium text-sm flex items-center justify-center gap-1 hover:bg-muted/80 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Undo2 className="w-4 h-4" />
                    Undo
                  </button>
                  <button
                    onClick={redo}
                    disabled={historyIndex >= history.length - 1}
                    className="h-10 rounded-xl border border-border bg-muted text-foreground font-medium text-sm flex items-center justify-center gap-1 hover:bg-muted/80 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Redo2 className="w-4 h-4" />
                    Redo
                  </button>
                </div>

                <button
                  onClick={handleReset}
                  className="w-full rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition px-4 py-2.5 flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset
                </button>
              </div>
            </>
          )}

          {/* Copyright Notice */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-4">
            <p className="text-xs text-muted-foreground">
              Please ensure you have the right to modify these images.
            </p>
          </div>
        </div>

        {/* Right Panel - Preview */}
        <div className="lg:col-span-3">
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Preview</h3>

            {!image ? (
              <div className="rounded-xl border border-border/40 bg-muted/30 aspect-video flex items-center justify-center">
                <p className="text-sm text-muted-foreground">Upload an image to start</p>
              </div>
            ) : processedImageData ? (
              <div className="space-y-4">
                {originalSrc ? (
                  <BeforeAfter
                    beforeSrc={originalSrc}
                    afterSrc={processedImageData}
                    beforeLabel="Original"
                    afterLabel="Cleaned"
                  />
                ) : (
                  <div className="rounded-2xl border border-border/60 overflow-hidden">
                    <img src={processedImageData} alt="Processed" className="w-full h-auto" />
                  </div>
                )}

                <button
                  onClick={handleDownload}
                  className="w-full h-11 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-violet-500/25 transition-all"
                >
                  <Download className="w-4 h-4" />
                  Download cleaned image
                </button>

                <button
                  onClick={handleReset}
                  className="w-full rounded-xl border border-border/60 bg-background hover:bg-muted text-sm font-medium text-foreground transition-colors px-4 py-2.5"
                >
                  Continue editing
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <canvas
                  ref={canvasRef}
                  onMouseDown={handleCanvasMouseDown}
                  onMouseMove={handleCanvasMouseMove}
                  onMouseUp={handleCanvasMouseUp}
                  onMouseLeave={handleCanvasMouseUp}
                  style={{
                    maxWidth: '100%',
                    height: 'auto',
                    cursor: mode === 'brush' ? 'crosshair' : 'crosshair',
                    borderRadius: '0.75rem',
                    display: 'block',
                    border: '1px solid var(--border)',
                  }}
                  className="border border-border rounded-xl"
                />
                <p className="text-sm text-muted-foreground text-center">
                  {mode === 'brush'
                    ? brushPath
                      ? 'Brush path defined — click "Remove Watermark"'
                      : 'Click and drag to draw brush selection'
                    : rect
                    ? 'Selection defined — click "Remove Watermark"'
                    : 'Drag to draw a rectangle over the watermark'}
                </p>
              </div>
            )}
          </div>

          {/* CTA */}
          {image && (
            <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center mt-4">
              <h3 className="text-base font-bold text-foreground mb-1">Need advanced tools?</h3>
              <p className="text-sm text-muted-foreground">Explore our premium features {"->"}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WatermarkRemover;
