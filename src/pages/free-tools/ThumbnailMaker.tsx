import { useState, useRef, useCallback } from 'react';
import { Upload, Download, Image as ImageIcon } from 'lucide-react';

interface TextElement {
  text: string;
  fontSize: number;
  color: string;
  x: number;
  y: number;
  hasStroke: boolean;
}

const ThumbnailMaker = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backgroundImage, setBackgroundImage] = useState<HTMLImageElement | null>(null);
  const [template, setTemplate] = useState<'tiktok' | 'youtube' | 'instagram'>('tiktok');
  const [textElement, setTextElement] = useState<TextElement>({
    text: 'Your Title Here',
    fontSize: 48,
    color: '#FFFFFF',
    x: 50,
    y: 50,
    hasStroke: true,
  });
  const [colorTheme, setColorTheme] = useState(0);

  const templates = {
    tiktok: { width: 1080, height: 1920, name: 'TikTok Cover (1080×1920)' },
    youtube: { width: 1280, height: 720, name: 'YouTube (1280×720)' },
    instagram: { width: 1080, height: 1080, name: 'Instagram (1080×1080)' },
  };

  const colorThemes = [
    { name: 'Blue', bg: '#0066FF', text: '#FFFFFF' },
    { name: 'Red', bg: '#FF0000', text: '#FFFFFF' },
    { name: 'Green', bg: '#00CC00', text: '#000000' },
    { name: 'Purple', bg: '#8B00FF', text: '#FFFFFF' },
    { name: 'Orange', bg: '#FF6600', text: '#FFFFFF' },
    { name: 'Pink', bg: '#FF1493', text: '#FFFFFF' },
  ];

  const handleBackgroundUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setBackgroundImage(img);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const drawThumbnail = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const config = templates[template];
    canvas.width = config.width;
    canvas.height = config.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw background
    if (backgroundImage) {
      const scale = Math.max(
        canvas.width / backgroundImage.width,
        canvas.height / backgroundImage.height
      );
      const x = (canvas.width - backgroundImage.width * scale) / 2;
      const y = (canvas.height - backgroundImage.height * scale) / 2;
      ctx.drawImage(
        backgroundImage,
        x,
        y,
        backgroundImage.width * scale,
        backgroundImage.height * scale
      );
    } else {
      const theme = colorThemes[colorTheme];
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Draw semi-transparent overlay
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw text
    ctx.font = `bold ${textElement.fontSize}px Arial`;
    ctx.fillStyle = textElement.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (textElement.hasStroke) {
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.strokeText(
        textElement.text,
        (textElement.x / 100) * canvas.width,
        (textElement.y / 100) * canvas.height
      );
    }

    ctx.fillText(
      textElement.text,
      (textElement.x / 100) * canvas.width,
      (textElement.y / 100) * canvas.height
    );
  }, [template, textElement, backgroundImage, colorTheme]);

  useState(() => {
    drawThumbnail();
  });

  const downloadThumbnail = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.href = canvasRef.current.toDataURL('image/png');
    link.download = `thumbnail-${template}.png`;
    link.click();
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      handleBackgroundUpload(files[0]);
    }
  };

  return (
    <div className="space-y-4">
      {/* Hero Section */}
      <div className="text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
          <ImageIcon className="h-7 w-7 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-foreground text-center">Thumbnail Maker</h2>
        <p className="text-sm text-muted-foreground text-center">
          Create eye-catching thumbnails for TikTok, YouTube & Instagram
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Control Panel */}
        <div className="space-y-4">
          {/* Template Selection */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Templates</h3>
            <div className="space-y-2">
              {Object.entries(templates).map(([key, config]) => (
                <button
                  key={key}
                  onClick={() => setTemplate(key as any)}
                  className={`w-full px-3 py-2 rounded-xl font-medium transition text-sm ${
                    template === key
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground hover:bg-muted/80'
                  }`}
                >
                  {config.name}
                </button>
              ))}
            </div>
          </div>

          {/* Background Image Upload */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Background Image</h3>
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
              onChange={(e) => e.target.files && handleBackgroundUpload(e.target.files[0])}
              className="hidden"
            />
            {backgroundImage && (
              <button
                onClick={() => setBackgroundImage(null)}
                className="w-full mt-3 px-3 py-2 rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition"
              >
                Remove Background
              </button>
            )}
          </div>

          {/* Color Themes */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Color Themes</h3>
            <div className="grid grid-cols-3 gap-2">
              {colorThemes.map((theme, index) => (
                <button
                  key={index}
                  onClick={() => setColorTheme(index)}
                  className={`aspect-square rounded-xl border-2 transition ${
                    colorTheme === index
                      ? 'border-primary scale-110'
                      : 'border-border hover:border-muted-foreground'
                  }`}
                  style={{ backgroundColor: theme.bg }}
                  title={theme.name}
                />
              ))}
            </div>
          </div>

          {/* Text Settings */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-3">
            <h3 className="text-sm font-semibold text-foreground">Text Settings</h3>

            <div>
              <label className="text-xs font-medium text-muted-foreground">Text</label>
              <input
                type="text"
                value={textElement.text}
                onChange={(e) =>
                  setTextElement({ ...textElement, text: e.target.value })
                }
                className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">Size: {textElement.fontSize}px</label>
              <input
                type="range"
                min="20"
                max="120"
                value={textElement.fontSize}
                onChange={(e) =>
                  setTextElement({
                    ...textElement,
                    fontSize: Number(e.target.value),
                  })
                }
                className="w-full accent-primary"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">Color</label>
              <input
                type="color"
                value={textElement.color}
                onChange={(e) =>
                  setTextElement({ ...textElement, color: e.target.value })
                }
                className="w-full h-10 rounded-xl cursor-pointer border border-border"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">Position X: {textElement.x}%</label>
              <input
                type="range"
                min="0"
                max="100"
                value={textElement.x}
                onChange={(e) =>
                  setTextElement({ ...textElement, x: Number(e.target.value) })
                }
                className="w-full accent-primary"
              />
            </div>

            <div>
              <label className="text-xs font-medium text-muted-foreground">Position Y: {textElement.y}%</label>
              <input
                type="range"
                min="0"
                max="100"
                value={textElement.y}
                onChange={(e) =>
                  setTextElement({ ...textElement, y: Number(e.target.value) })
                }
                className="w-full accent-primary"
              />
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={textElement.hasStroke}
                onChange={(e) =>
                  setTextElement({
                    ...textElement,
                    hasStroke: e.target.checked,
                  })
                }
                className="rounded"
              />
              <span className="text-xs font-medium text-foreground">Add text stroke</span>
            </label>
          </div>

          {/* Download Button */}
          <button
            onClick={downloadThumbnail}
            className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition"
          >
            <Download className="w-4 h-4" />
            Download as PNG
          </button>
        </div>

        {/* Right Preview */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
            <h2 className="text-sm font-semibold text-foreground mb-4">Preview</h2>

            <div className="flex justify-center bg-muted rounded-xl p-4 overflow-auto">
              <canvas
                ref={canvasRef}
                style={{
                  maxWidth: '100%',
                  height: 'auto',
                  borderRadius: '0.75rem',
                  border: `1px solid var(--border)`,
                }}
              />
            </div>

            <div className="mt-6 grid grid-cols-3 gap-4 text-sm">
              <div>
                <p className="font-semibold text-foreground">Width</p>
                <p className="text-muted-foreground">{templates[template].width}px</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Height</p>
                <p className="text-muted-foreground">{templates[template].height}px</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Format</p>
                <p className="text-muted-foreground">{templates[template].name}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center">
        <h3 className="text-base font-bold text-foreground mb-1">Want more templates?</h3>
        <p className="text-sm text-muted-foreground">Upgrade to access premium thumbnail designs →</p>
      </div>
    </div>
  );
};

export default ThumbnailMaker;
