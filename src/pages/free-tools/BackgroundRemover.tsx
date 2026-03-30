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

  const [history, setHistory] = useState<HistoryState[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const addToHistory = useCallback((canvas: HTMLCanvasElement | null, color: { r: number; g: number; b: number } | null) => {
    const newHistory = history.slice(0, historyIndex + 1);
    if (newHistory.length >= 5) {
      newHistory.shift();
    }
    newHistory.push({ canvas: canvas ? canvas.cloneNode() as HTMLCanvasElement : null, selectedColor: color });
    setHistory(newHistory);
    setHistoryIndex(newHistory.length - 1);
  }, [history, historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      const state = history[newIndex];
      setProcessedCanvas(state.canvas);
      setSelectedColor(state.selectedColor);
      setHistoryIndex(newIndex);
    }
  }, [history, historyIndex]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      const state = history[newIndex];
      setProcessedCanvas(state.canvas);
      setSelectedColor(state.selectedColor);
      setHistoryIndex(newIndex);
    }
  }, [history, historyIndex]);

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setImage(img);
        setSelectedColor(null);
        setProcessedCanvas(null);
        setHistory([]);
        setHistoryIndex(-1);
        setZoom(100);
        setImageInfo({
          width: img.width,
          height: img.height,
          size: (file.size / 1024).toFixed(2),
        });
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  const applyFeathering = useCallback((imageData: ImageData, featherPixels: number) => {
    if (featherPixels === 0) return imageData;

    const data = imageData.data;
    const width = imageData.width;
    const height = imageData.height;
    const tempData = new Uint8ClampedArray(data);

    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] === 0) {
        const pixelIndex = i / 4;
        const x = pixelIndex % width;
        const y = Math.floor(pixelIndex / width);

        let minDistance = Infinity;
        for (let dy = -featherPixels; dy <= featherPixels; dy++) {
          for (let dx = -featherPixels; dx <= featherPixels; dx++) {
            const nx = x + dx;
            const ny = y + dy;
            if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
              const nPixelIndex = ny * width + nx;
              const nAlpha = tempData[nPixelIndex * 4 + 3];
              if (nAlpha > 0) {
                const distance = Math.sqrt(dx * dx + dy * dy);
                minDistance = Math.min(minDistance, distance);
              }
            }
          }
        }

        if (minDistance < Infinity && minDistance < featherPixels) {
          const alpha = Math.floor((minDistance / featherPixels) * 255);
          data[i + 3] = Math.max(0, Math.min(255, alpha));
        }
      }
    }

    return imageData;
  }, []);

  const removeBackground = useCallback((color: { r: number; g: number; b: number }) => {
    if (!image || !canvasRef.current) return;

    setIsProcessing(true);
    const canvas = canvasRef.current;
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsProcessing(false);
      return;
    }

    ctx.drawImage(image, 0, 0);
    let imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    if (mode === 'magic') {
      const visited = new Set<number>();
      const queue: number[] = [];
      const startIndex = 0;

      const getPixelIndex = (x: number, y: number) => (y * canvas.width + x) * 4;

      if (startIndex >= 0 && startIndex < data.length) {
        queue.push(startIndex / 4);
        visited.add(startIndex / 4);

        while (queue.length > 0) {
          const pixelIdx = queue.shift()!;
          const x = pixelIdx % canvas.width;
          const y = Math.floor(pixelIdx / canvas.width);
          const i = pixelIdx * 4;

          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const distance = Math.sqrt(
            Math.pow(r - color.r, 2) + Math.pow(g - color.g, 2) + Math.pow(b - color.b, 2)
          );

          if (distance < tolerance) {
            if (!invertSelection) {
              data[i + 3] = 0;
            } else {
              data[i + 3] = 255;
            }

            const neighbors = [
              [x - 1, y],
              [x + 1, y],
              [x, y - 1],
              [x, y + 1],
            ];

            for (const [nx, ny] of neighbors) {
              if (nx >= 0 && nx < canvas.width && ny >= 0 && ny < canvas.height) {
                const nIdx = ny * canvas.width + nx;
                if (!visited.has(nIdx)) {
                  visited.add(nIdx);
                  queue.push(nIdx);
                }
              }
            }
          }
        }
      }
    } else {
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        const distance = Math.sqrt(
          Math.pow(r - color.r, 2) + Math.pow(g - color.g, 2) + Math.pow(b - color.b, 2)
        );

        if (distance < tolerance) {
          if (!invertSelection) {
            data[i + 3] = 0;
          } else {
            data[i + 3] = 255;
          }
        }
      }
    }

    imageData = applyFeathering(imageData, feather);
    ctx.putImageData(imageData, 0, 0);
    setProcessedCanvas(canvas);
    addToHistory(canvas, color);
    setIsProcessing(false);
  }, [image, tolerance, feather, mode, invertSelection, applyFeathering, addToHistory]);

  const handleCanvasClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!image || !canvasRef.current) return;

    const canvas = canvasRef.current;
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(image, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = Math.floor((e.clientX - rect.left) * scaleX);
    const y = Math.floor((e.clientY - rect.top) * scaleY);

    const index = (y * canvas.width + x) * 4;
    const data = imageData.data;
    const color = {
      r: data[index],
      g: data[index + 1],
      b: data[index + 2],
    };

    setSelectedColor(color);
    setPreviewOverlay(true);

    setTimeout(() => {
      removeBackground(color);
      setPreviewOverlay(false);
    }, 300);
  }, [image, removeBackground]);

  const downloadResult = useCallback(() => {
    if (!processedCanvas) return;
    const link = document.createElement('a');
    link.href = processedCanvas.toDataURL('image/png');
    link.download = 'background-removed.png';
    link.click();
  }, [processedCanvas]);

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

  const applyBackgroundReplacement = useCallback((canvas: HTMLCanvasElement) => {
    if (!canvas) return null;

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const result = document.createElement('canvas');
    result.width = canvas.width;
    result.height = canvas.height;
    const resultCtx = result.getContext('2d');
    if (!resultCtx) return null;

    if (backgroundConfig.type === 'solid' && backgroundConfig.solidColor) {
      resultCtx.fillStyle = backgroundConfig.solidColor;
      resultCtx.fillRect(0, 0, result.width, result.height);
    } else if (backgroundConfig.type === 'gradient' && backgroundConfig.gradientStart && backgroundConfig.gradientEnd) {
      const gradient = resultCtx.createLinearGradient(0, 0, 0, result.height);
      gradient.addColorStop(0, backgroundConfig.gradientStart);
      gradient.addColorStop(1, backgroundConfig.gradientEnd);
      resultCtx.fillStyle = gradient;
      resultCtx.fillRect(0, 0, result.width, result.height);
    }

    resultCtx.drawImage(canvas, 0, 0);
    return result;
  }, [backgroundConfig]);

  const getRenderCanvas = useCallback(() => {
    if (!processedCanvas) return null;
    if (backgroundConfig.type === 'transparent') return processedCanvas;
    return applyBackgroundReplacement(processedCanvas);
  }, [processedCanvas, backgroundConfig, applyBackgroundReplacement]);

  const renderCanvas = getRenderCanvas();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Panel */}
        <div className="lg:col-span-1 space-y-4">
          {/* Upload Section */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Upload Image</h3>
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border-2 border-dashed border-border/60 p-8 text-center hover:border-primary/40 transition cursor-pointer"
            >
              <div className="text-muted-foreground mb-2 text-sm">
                <svg className="w-6 h-6 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
              <p className="text-sm font-medium text-foreground">Drag and drop or click to upload</p>
              <p className="text-xs text-muted-foreground mt-1">PNG, JPG, WebP supported</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => e.target.files && handleImageUpload(e.target.files[0])}
              className="hidden"
            />
          </div>

          {/* Image Info */}
          {imageInfo && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Image Info</h3>
              <div className="space-y-2 text-xs text-muted-foreground">
                <p>Width: <span className="text-foreground font-medium">{imageInfo.width}px</span></p>
                <p>Height: <span className="text-foreground font-medium">{imageInfo.height}px</span></p>
                <p>Size: <span className="text-foreground font-medium">{imageInfo.size} KB</span></p>
              </div>
            </div>
          )}

          {/* Mode Selection */}
          {image && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Selection Mode</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setMode('magic')}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    mode === 'magic'
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border/60 text-foreground hover:bg-muted'
                  }`}
                >
                  Magic Wand
                </button>
                <button
                  onClick={() => setMode('colorRange')}
                  className={`flex-1 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    mode === 'colorRange'
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border/60 text-foreground hover:bg-muted'
                  }`}
                >
                  Color Range
                </button>
              </div>
            </div>
          )}

          {/* Tolerance Slider */}
          {image && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Tolerance</h3>
              <input
                type="range"
                min="0"
                max="100"
                value={tolerance}
                onChange={(e) => setTolerance(Number(e.target.value))}
                className="w-full accent-primary"
              />
              <p className="text-xs font-medium text-muted-foreground mt-2 text-center">{tolerance}%</p>
              <p className="text-xs text-muted-foreground mt-3">
                Adjusts color matching sensitivity. Higher values remove more similar colors.
              </p>
            </div>
          )}

          {/* Feather Slider */}
          {image && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Edge Feathering</h3>
              <input
                type="range"
                min="0"
                max="10"
                value={feather}
                onChange={(e) => setFeather(Number(e.target.value))}
                className="w-full accent-primary"
              />
              <p className="text-xs font-medium text-muted-foreground mt-2 text-center">{feather}px</p>
              <p className="text-xs text-muted-foreground mt-3">
                Smooths edges for anti-aliasing. Higher values create softer transitions.
              </p>
            </div>
          )}

          {/* Background Options */}
          {image && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Background</h3>
              <div className="space-y-2">
                <button
                  onClick={() => setBackgroundConfig({ type: 'transparent' })}
                  className={`w-full rounded-lg px-3 py-2 text-xs font-medium transition ${
                    backgroundConfig.type === 'transparent'
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border/60 text-foreground hover:bg-muted'
                  }`}
                >
                  Transparent
                </button>
                <button
                  onClick={() => setBackgroundConfig({ type: 'solid', solidColor: '#ffffff' })}
                  className={`w-full rounded-lg px-3 py-2 text-xs font-medium transition ${
                    backgroundConfig.type === 'solid'
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border/60 text-foreground hover:bg-muted'
                  }`}
                >
                  Solid Color
                </button>
                {backgroundConfig.type === 'solid' && (
                  <input
                    type="color"
                    value={backgroundConfig.solidColor || '#ffffff'}
                    onChange={(e) =>
                      setBackgroundConfig({ type: 'solid', solidColor: e.target.value })
                    }
                    className="w-full h-8 rounded-lg cursor-pointer"
                  />
                )}
                <button
                  onClick={() =>
                    setBackgroundConfig({
                      type: 'gradient',
                      gradientStart: '#ffffff',
                      gradientEnd: '#000000',
                    })
                  }
                  className={`w-full rounded-lg px-3 py-2 text-xs font-medium transition ${
                    backgroundConfig.type === 'gradient'
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-border/60 text-foreground hover:bg-muted'
                  }`}
                >
                  Gradient
                </button>
                {backgroundConfig.type === 'gradient' && (
                  <div className="space-y-2">
                    <div className="flex gap-2 items-center">
                      <span className="text-xs text-muted-foreground">Start:</span>
                      <input
                        type="color"
                        value={backgroundConfig.gradientStart || '#ffffff'}
                        onChange={(e) =>
                          setBackgroundConfig({
                            ...backgroundConfig,
                            gradientStart: e.target.value,
                          })
                        }
                        className="w-12 h-6 rounded-lg cursor-pointer"
                      />
                    </div>
                    <div className="flex gap-2 items-center">
                      <span className="text-xs text-muted-foreground">End:</span>
                      <input
                        type="color"
                        value={backgroundConfig.gradientEnd || '#000000'}
                        onChange={(e) =>
                          setBackgroundConfig({
                            ...backgroundConfig,
                            gradientEnd: e.target.value,
                          })
                        }
                        className="w-12 h-6 rounded-lg cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Quick Presets */}
          {image && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Quick Presets</h3>
              <div className="space-y-2">
                <button
                  onClick={() => {
                    setTolerance(50);
                    removeBackground({ r: 255, g: 255, b: 255 });
                    setSelectedColor({ r: 255, g: 255, b: 255 });
                  }}
                  className="w-full rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition px-4 py-2.5"
                >
                  Remove White BG
                </button>
                <button
                  onClick={() => {
                    setTolerance(50);
                    removeBackground({ r: 0, g: 0, b: 0 });
                    setSelectedColor({ r: 0, g: 0, b: 0 });
                  }}
                  className="w-full rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition px-4 py-2.5"
                >
                  Remove Black BG
                </button>
                <button
                  onClick={() => {
                    setTolerance(60);
                    removeBackground({ r: 0, g: 128, b: 0 });
                    setSelectedColor({ r: 0, g: 128, b: 0 });
                  }}
                  className="w-full rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition px-4 py-2.5"
                >
                  Remove Green Screen
                </button>
              </div>
            </div>
          )}

          {/* Invert Selection */}
          {image && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <button
                onClick={() => setInvertSelection(!invertSelection)}
                className={`w-full rounded-lg px-4 py-2.5 text-sm font-medium transition ${
                  invertSelection
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-border/60 text-foreground hover:bg-muted'
                }`}
              >
                Invert Selection
              </button>
              <p className="text-xs text-muted-foreground mt-2">
                Remove foreground instead of background
              </p>
            </div>
          )}
        </div>

        {/* Right Panel - Preview */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">Preview</h3>
              {image && (
                <div className="flex gap-2">
                  <button
                    onClick={() => setComparisonMode(!comparisonMode)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg transition ${
                      comparisonMode
                        ? 'bg-primary text-primary-foreground'
                        : 'border border-border/60 text-foreground hover:bg-muted'
                    }`}
                  >
                    Compare
                  </button>
                  <button
                    onClick={() => setZoom(Math.min(zoom + 25, 200))}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-border/60 text-foreground hover:bg-muted transition"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setZoom(Math.max(zoom - 25, 25))}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-border/60 text-foreground hover:bg-muted transition"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    onClick={undo}
                    disabled={historyIndex <= 0}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-border/60 text-foreground hover:bg-muted transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                  <button
                    onClick={redo}
                    disabled={historyIndex >= history.length - 1}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-border/60 text-foreground hover:bg-muted transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <RotateCw className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {!image ? (
              <div className="rounded-xl border border-border/40 bg-muted/30 aspect-video flex items-center justify-center">
                <p className="text-sm text-muted-foreground">Upload an image to start</p>
              </div>
            ) : (
              <div className="space-y-4">
                {comparisonMode ? (
                  <div className="relative rounded-2xl border border-border/60 overflow-hidden bg-muted/20" style={{ maxWidth: '100%', aspectRatio: '4/3' }}>
                    <div className="relative w-full h-full flex">
                      <div className="flex-1 relative">
                        <canvas
                          ref={canvasRef}
                          onClick={handleCanvasClick}
                          style={{
                            width: '100%',
                            height: '100%',
                            cursor: 'crosshair',
                            objectFit: 'cover',
                          }}
                          className="rounded-l-xl"
                        />
                        <div className="absolute top-2 left-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                          Original
                        </div>
                      </div>
                      <div className="flex-1 relative bg-white dark:bg-slate-900">
                        {renderCanvas ? (
                          <img
                            src={renderCanvas.toDataURL()}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                            }}
                            alt="Processed"
                            className="rounded-r-xl"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center rounded-r-xl">
                            <p className="text-xs text-muted-foreground text-center">Click on background color to process</p>
                          </div>
                        )}
                        <div className="absolute top-2 right-2 bg-black/50 text-white text-xs px-2 py-1 rounded">
                          Result
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4">
                    {/* Original */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">Original</p>
                      <div
                        style={{
                          transform: `scale(${zoom / 100})`,
                          transformOrigin: 'top left',
                          overflow: 'auto',
                          maxHeight: '400px',
                        }}
                      >
                        <canvas
                          ref={canvasRef}
                          onClick={handleCanvasClick}
                          style={{
                            maxWidth: '100%',
                            height: 'auto',
                            cursor: 'crosshair',
                            borderRadius: '0.75rem',
                            border: '1px solid var(--border)',
                          }}
                          className="border border-border rounded-xl"
                        />
                      </div>
                    </div>

                    {/* Processed */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">Result</p>
                      <div
                        style={{
                          transform: `scale(${zoom / 100})`,
                          transformOrigin: 'top left',
                          overflow: 'auto',
                          maxHeight: '400px',
                        }}
                      >
                        {isProcessing ? (
                          <div className="rounded-xl border border-border/40 bg-muted/30 aspect-square flex items-center justify-center">
                            <Loader className="w-6 h-6 text-primary animate-spin" />
                          </div>
                        ) : renderCanvas ? (
                          <img
                            src={renderCanvas.toDataURL()}
                            style={{
                              maxWidth: '100%',
                              height: 'auto',
                              borderRadius: '0.75rem',
                              border: '1px solid var(--border)',
                              backgroundColor: backgroundConfig.type === 'transparent' ? '#f0f0f0' : 'transparent',
                            }}
                            alt="Processed"
                            className="border border-border rounded-xl"
                          />
                        ) : (
                          <div className="rounded-xl border border-border/40 bg-muted/30 aspect-square flex items-center justify-center">
                            <p className="text-xs text-muted-foreground text-center">Click on background color</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {previewOverlay && selectedColor && (
                  <div className="rounded-xl border border-primary/40 bg-primary/5 p-4 text-center">
                    <p className="text-xs text-foreground font-medium">
                      Previewing removal of: rgb({selectedColor.r}, {selectedColor.g}, {selectedColor.b})
                    </p>
                  </div>
                )}

                {selectedColor && (
                  <div className="rounded-xl border border-border/60 bg-muted/40 p-3 flex items-center gap-3">
                    <div
                      style={{
                        backgroundColor: `rgb(${selectedColor.r}, ${selectedColor.g}, ${selectedColor.b})`,
                        width: '32px',
                        height: '32px',
                        borderRadius: '0.5rem',
                        border: '1px solid var(--border)',
                      }}
                    />
                    <span className="text-xs font-medium text-foreground">
                      rgb({selectedColor.r}, {selectedColor.g}, {selectedColor.b})
                    </span>
                  </div>
                )}

                {renderCanvas && (
                  <button
                    onClick={downloadResult}
                    className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition"
                  >
                    <Download className="w-4 h-4" />
                    Download PNG
                  </button>
                )}
              </div>
            )}
          </div>

          {/* CTA */}
          {image && (
            <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center mt-4">
              <h3 className="text-base font-bold text-foreground mb-1">Need batch processing?</h3>
              <p className="text-sm text-muted-foreground">Try our AI Video Analyzer for more {"→"}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BackgroundRemover;