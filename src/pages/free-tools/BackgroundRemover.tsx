import { useState, useRef, useCallback } from 'react';
import { Wand2, Download } from 'lucide-react';

const BackgroundRemover = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [processedCanvas, setProcessedCanvas] = useState<HTMLCanvasElement | null>(null);
  const [tolerance, setTolerance] = useState(30);
  const [selectedColor, setSelectedColor] = useState<{ r: number; g: number; b: number } | null>(null);

  const handleImageUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setImage(img);
        setSelectedColor(null);
        setProcessedCanvas(null);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  const removeBackground = useCallback((color: { r: number; g: number; b: number }) => {
    if (!image || !canvasRef.current) return;

    const canvas = canvasRef.current;
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(image, 0, 0);
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];

      const distance = Math.sqrt(
        Math.pow(r - color.r, 2) + Math.pow(g - color.g, 2) + Math.pow(b - color.b, 2)
      );

      if (distance < tolerance) {
        data[i + 3] = 0;
      }
    }

    ctx.putImageData(imageData, 0, 0);
    setProcessedCanvas(canvas);
  }, [image, tolerance]);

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
    removeBackground(color);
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

  return (
    <div className="min-h-screen bg-background p-6 md:p-8">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Hero Section */}
        <div className="text-center mb-6">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <Wand2 className="h-7 w-7 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground text-center">Image Background Remover</h2>
          <p className="text-sm text-muted-foreground text-center mt-2">Remove backgrounds from images — perfect for TikTok Shop product photos</p>
        </div>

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
              </div>
            )}

            {/* Quick Presets */}
            {image && (
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3">Quick Presets</h3>
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      removeBackground({ r: 255, g: 255, b: 255 });
                      setSelectedColor({ r: 255, g: 255, b: 255 });
                    }}
                    className="w-full rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition px-4 py-2.5"
                  >
                    White Background
                  </button>
                  <button
                    onClick={() => {
                      removeBackground({ r: 0, g: 0, b: 0 });
                      setSelectedColor({ r: 0, g: 0, b: 0 });
                    }}
                    className="w-full rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition px-4 py-2.5"
                  >
                    Transparent
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Panel - Preview */}
          <div className="lg:col-span-2">
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Preview</h3>

              {!image ? (
                <div className="rounded-xl border border-border/40 bg-muted/30 aspect-video flex items-center justify-center">
                  <p className="text-sm text-muted-foreground">Upload an image to start</p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    {/* Original */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">Original</p>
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

                    {/* Processed */}
                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-2">Result</p>
                      {processedCanvas ? (
                        <img
                          src={processedCanvas.toDataURL()}
                          style={{
                            maxWidth: '100%',
                            height: 'auto',
                            borderRadius: '0.75rem',
                            border: '1px solid var(--border)',
                            backgroundColor: '#f0f0f0',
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

                  {processedCanvas && (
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
                <p className="text-sm text-muted-foreground">Try our AI Video Analyzer for more →</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BackgroundRemover;
