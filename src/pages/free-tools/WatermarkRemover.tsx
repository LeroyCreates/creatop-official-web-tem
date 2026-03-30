import { useState, useRef, useCallback } from 'react';
import { Eraser, Download, RotateCcw } from 'lucide-react';

interface Rectangle {
  x: number;
  y: number;
  width: number;
  height: number;
}

const WatermarkRemover = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [rect, setRect] = useState<Rectangle | null>(null);
  const [processedImageData, setProcessedImageData] = useState<string | null>(null);

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setImage(img);
        setRect(null);
        setProcessedImageData(null);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  const handleCanvasMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;

    setStartPos({
      x: Math.floor((e.clientX - rect.left) * scaleX),
      y: Math.floor((e.clientY - rect.top) * scaleY),
    });
    setIsDrawing(true);
  }, []);

  const handleCanvasMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !canvasRef.current || !image) return;

    const rect = canvasRef.current.getBoundingClientRect();
    const scaleX = canvasRef.current.width / rect.width;
    const scaleY = canvasRef.current.height / rect.height;

    const currentX = Math.floor((e.clientX - rect.left) * scaleX);
    const currentY = Math.floor((e.clientY - rect.top) * scaleY);

    const newRect: Rectangle = {
      x: Math.min(startPos.x, currentX),
      y: Math.min(startPos.y, currentY),
      width: Math.abs(currentX - startPos.x),
      height: Math.abs(currentY - startPos.y),
    };

    setRect(newRect);
    redrawCanvas(newRect, false);
  }, [isDrawing, image, startPos]);

  const handleCanvasMouseUp = useCallback(() => {
    setIsDrawing(false);
  }, []);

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

  const inpaintWatermark = useCallback((ctx: CanvasRenderingContext2D, rect: Rectangle) => {
    const imageData = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
    const data = imageData.data;
    const width = ctx.canvas.width;

    for (let y = rect.y; y < rect.y + rect.height; y++) {
      for (let x = rect.x; x < rect.x + rect.width; x++) {
        const index = (y * width + x) * 4;

        let sumR = 0,
          sumG = 0,
          sumB = 0,
          count = 0;

        // Sample surrounding pixels
        for (let dy = -3; dy <= 3; dy++) {
          for (let dx = -3; dx <= 3; dx++) {
            if (dx === 0 && dy === 0) continue;

            const nx = x + dx;
            const ny = y + dy;

            if (nx >= 0 && nx < width && ny >= 0 && ny < ctx.canvas.height) {
              const nIndex = (ny * width + nx) * 4;
              sumR += data[nIndex];
              sumG += data[nIndex + 1];
              sumB += data[nIndex + 2];
              count++;
            }
          }
        }

        if (count > 0) {
          data[index] = Math.round(sumR / count);
          data[index + 1] = Math.round(sumG / count);
          data[index + 2] = Math.round(sumB / count);
        }
      }
    }

    ctx.putImageData(imageData, 0, 0);
    setProcessedImageData(canvasRef.current!.toDataURL());
  }, []);

  const handleRemoveWatermark = useCallback(() => {
    if (!rect) return;
    redrawCanvas(rect, true);
  }, [rect, redrawCanvas]);

  const handleReset = useCallback(() => {
    setRect(null);
    setProcessedImageData(null);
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
    <div className="min-h-screen bg-background p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Hero Section */}
        <div className="text-center mb-6">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <Eraser className="h-7 w-7 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground text-center">Image Watermark Remover</h2>
          <p className="text-sm text-muted-foreground text-center mt-2">Remove watermarks from images with smart pixel repair</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Left Panel */}
          <div className="lg:col-span-1 space-y-4">
            {/* Upload Section */}
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Upload Image</h3>
              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-xl border-2 border-dashed border-border/60 p-6 text-center hover:border-primary/40 transition cursor-pointer"
              >
                <div className="text-muted-foreground mb-2 text-sm">
                  <svg className="w-6 h-6 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-foreground">Drag and drop or click</p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => e.target.files && handleImageUpload(e.target.files[0])}
                className="hidden"
              />
            </div>

            {/* Instructions */}
            {image && (
              <>
                <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                  <h3 className="text-sm font-semibold text-foreground mb-3">How to use</h3>
                  <ol className="text-xs text-muted-foreground space-y-2 list-decimal list-inside">
                    <li>Drag to draw rectangle over watermark</li>
                    <li>Click "Remove Watermark"</li>
                    <li>Download your cleaned image</li>
                  </ol>
                </div>

                {/* Actions */}
                <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-2">
                  <button
                    onClick={handleRemoveWatermark}
                    disabled={!rect}
                    className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Remove Watermark
                  </button>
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
                  <div className="rounded-xl border border-border/60 overflow-hidden">
                    <img
                      src={processedImageData}
                      alt="Processed"
                      className="w-full h-auto"
                    />
                  </div>

                  <button
                    onClick={handleDownload}
                    className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition"
                  >
                    <Download className="w-4 h-4" />
                    Download Cleaned Image
                  </button>

                  <button
                    onClick={handleReset}
                    className="w-full rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition px-4 py-2.5"
                  >
                    Continue Editing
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
                      cursor: 'crosshair',
                      borderRadius: '0.75rem',
                      display: 'block',
                      border: '1px solid var(--border)',
                    }}
                    className="border border-border rounded-xl"
                  />
                  <p className="text-sm text-muted-foreground text-center">
                    {rect ? 'Selection defined — click "Remove Watermark"' : 'Drag to draw a rectangle over the watermark'}
                  </p>
                </div>
              )}
            </div>

            {/* CTA */}
            {image && (
              <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center mt-4">
                <h3 className="text-base font-bold text-foreground mb-1">Need advanced tools?</h3>
                <p className="text-sm text-muted-foreground">Explore our premium features →</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default WatermarkRemover;
