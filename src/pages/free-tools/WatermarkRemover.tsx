import { useState, useRef, useCallback, useEffect } from 'react';
import { Download, RotateCcw } from 'lucide-react';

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

  // Initialize canvas when image changes
  useEffect(() => {
    if (!image || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    if (ctx) ctx.drawImage(image, 0, 0);
  }, [image]);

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
    const imgWidth = ctx.canvas.width;
    const imgHeight = ctx.canvas.height;
    const imageData = ctx.getImageData(0, 0, imgWidth, imgHeight);
    const data = imageData.data;
    // Create a copy of original data for stable reads
    const orig = new Uint8ClampedArray(data);

    // Clamp rect to image bounds
    const rx = Math.max(0, rect.x);
    const ry = Math.max(0, rect.y);
    const rw = Math.min(rect.width, imgWidth - rx);
    const rh = Math.min(rect.height, imgHeight - ry);
    if (rw <= 0 || rh <= 0) return;

    // Sample a band of pixels around the selection border (6px wide)
    const band = 6;
    const borderPixels: { r: number; g: number; b: number; dist: number; bx: number; by: number }[] = [];
    for (let y = ry - band; y < ry + rh + band; y++) {
      for (let x = rx - band; x < rx + rw + band; x++) {
        if (x < 0 || x >= imgWidth || y < 0 || y >= imgHeight) continue;
        // Skip pixels inside the rect
        if (x >= rx && x < rx + rw && y >= ry && y < ry + rh) continue;
        // Only include pixels in the border band
        const insideBand = (
          (x >= rx - band && x < rx + rw + band && y >= ry - band && y < ry + rh + band)
        );
        if (!insideBand) continue;
        const idx = (y * imgWidth + x) * 4;
        borderPixels.push({ r: orig[idx], g: orig[idx + 1], b: orig[idx + 2], dist: 0, bx: x, by: y });
      }
    }

    // For each pixel inside the rect, compute weighted average from border pixels
    // Weight = 1 / (distance^2) — closer border pixels have more influence
    for (let y = ry; y < ry + rh; y++) {
      for (let x = rx; x < rx + rw; x++) {
        const idx = (y * imgWidth + x) * 4;
        let sumR = 0, sumG = 0, sumB = 0, totalWeight = 0;

        // For performance, only sample up to 200 nearest border pixels
        // Sort by distance (precompute)
        const dists: { r: number; g: number; b: number; w: number }[] = [];
        for (const bp of borderPixels) {
          const dx = x - bp.bx;
          const dy = y - bp.by;
          const d2 = dx * dx + dy * dy;
          if (d2 === 0) continue;
          dists.push({ r: bp.r, g: bp.g, b: bp.b, w: 1 / d2 });
        }

        // Use all border pixels (already filtered to band)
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

    // Second pass: Gaussian blur the inpainted region for smoother blending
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

    // Write back
    for (let i = 0; i < result.length; i++) data[i] = result[i];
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
    <div className="space-y-4">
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
                    {rect ? 'Selection defined {"→"} click "Remove Watermark"' : 'Drag to draw a rectangle over the watermark'}
                  </p>
                </div>
              )}
            </div>

            {/* CTA */}
            {image && (
              <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center mt-4">
                <h3 className="text-base font-bold text-foreground mb-1">Need advanced tools?</h3>
                <p className="text-sm text-muted-foreground">Explore our premium features {"→"}</p>
              </div>
            )}
          </div>
        </div>
      </div>
  );
};

export default WatermarkRemover;