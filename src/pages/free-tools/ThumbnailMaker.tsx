import { useState, useRef, useCallback, useEffect } from 'react';
import { Upload, Download, Copy, Check } from 'lucide-react';
import FreeToolHero from '@/components/FreeToolHero';

interface TextLayer {
  id: string;
  text: string;
  fontSize: number;
  color: string;
  x: number;
  y: number;
  fontWeight: 'normal' | 'bold' | 'extrabold';
  shadowBlur: number;
  shadowEnabled: boolean;
  shadowOffsetX: number;
  shadowOffsetY: number;
  shadowColor: string;
  strokeWidth: number;
  strokeColor: string;
  strokeEnabled: boolean;
}

interface CanvasConfig {
  width: number;
  height: number;
  name: string;
}

type TemplateKey = 'tiktok-cover' | 'youtube' | 'instagram-post' | 'instagram-story' | 'facebook-cover' | 'twitter-header';
type GradientType = 'none' | 'dark-bottom' | 'dark-full' | 'vignette';

const ThumbnailMaker = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [backgroundImage, setBackgroundImage] = useState<HTMLImageElement | null>(null);
  const [template, setTemplate] = useState<TemplateKey>('tiktok-cover');
  const [textLayers, setTextLayers] = useState<TextLayer[]>([
    {
      id: '1',
      text: 'Your Title Here',
      fontSize: 48,
      color: '#FFFFFF',
      x: 50,
      y: 40,
      fontWeight: 'bold',
      shadowBlur: 4,
      shadowEnabled: true,
      shadowOffsetX: 2,
      shadowOffsetY: 2,
      shadowColor: '#000000',
      strokeWidth: 0,
      strokeColor: '#000000',
      strokeEnabled: false,
    },
    {
      id: '2',
      text: 'Your Subtitle Here',
      fontSize: 28,
      color: '#FFFFFF',
      x: 50,
      y: 60,
      fontWeight: 'normal',
      shadowBlur: 2,
      shadowEnabled: false,
      shadowOffsetX: 1,
      shadowOffsetY: 1,
      shadowColor: '#000000',
      strokeWidth: 0,
      strokeColor: '#000000',
      strokeEnabled: false,
    },
  ]);
  const [colorTheme, setColorTheme] = useState(0);
  const [gradientType, setGradientType] = useState<GradientType>('dark-bottom');
  const [selectedLayerId, setSelectedLayerId] = useState('1');
  const [copied, setCopied] = useState(false);
  const [aspectRatioLocked, setAspectRatioLocked] = useState(true);
  const [backgroundBrightness, setBackgroundBrightness] = useState(100);
  const [backgroundContrast, setBackgroundContrast] = useState(100);
  const [backgroundBlur, setBackgroundBlur] = useState(0);

  const templates: Record<TemplateKey, CanvasConfig> = {
    'tiktok-cover': { width: 1080, height: 1920, name: 'TikTok Cover (1080×1920)' },
    'youtube': { width: 1280, height: 720, name: 'YouTube (1280×720)' },
    'instagram-post': { width: 1080, height: 1080, name: 'Instagram Post (1080×1080)' },
    'instagram-story': { width: 1080, height: 1920, name: 'Instagram Story (1080×1920)' },
    'facebook-cover': { width: 820, height: 312, name: 'Facebook Cover (820×312)' },
    'twitter-header': { width: 1500, height: 500, name: 'Twitter Header (1500×500)' },
  };

  const colorThemes = [
    { name: 'Blue', bg: '#0066FF', text: '#FFFFFF' },
    { name: 'Red', bg: '#FF0000', text: '#FFFFFF' },
    { name: 'Green', bg: '#00CC00', text: '#000000' },
    { name: 'Purple', bg: '#8B00FF', text: '#FFFFFF' },
    { name: 'Orange', bg: '#FF6600', text: '#FFFFFF' },
    { name: 'Pink', bg: '#FF1493', text: '#FFFFFF' },
    { name: 'Teal', bg: '#00CED1', text: '#000000' },
    { name: 'Gold', bg: '#FFD700', text: '#000000' },
  ];

  const gradientOptions: { type: GradientType; label: string }[] = [
    { type: 'none', label: 'None' },
    { type: 'dark-bottom', label: 'Dark Bottom' },
    { type: 'dark-full', label: 'Full Dark' },
    { type: 'vignette', label: 'Vignette' },
  ];

  const handleBackgroundUpload = useCallback((file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setBackgroundImage(img);
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  const getSelectedLayer = useCallback(() => {
    return textLayers.find((l) => l.id === selectedLayerId);
  }, [textLayers, selectedLayerId]);

  const updateSelectedLayer = useCallback(
    (updates: Partial<TextLayer>) => {
      setTextLayers((layers) =>
        layers.map((layer) =>
          layer.id === selectedLayerId ? { ...layer, ...updates } : layer
        )
      );
    },
    [selectedLayerId]
  );

  const addTextLayer = useCallback(() => {
    if (textLayers.length >= 3) return;
    const newId = String(Math.max(...textLayers.map((l) => parseInt(l.id))) + 1);
    const newLayer: TextLayer = {
      id: newId,
      text: 'New Text',
      fontSize: 32,
      color: '#FFFFFF',
      x: 50,
      y: 70 + textLayers.length * 15,
      fontWeight: 'normal',
      shadowBlur: 2,
      shadowEnabled: true,
      shadowOffsetX: 1,
      shadowOffsetY: 1,
      shadowColor: '#000000',
      strokeWidth: 0,
      strokeColor: '#000000',
      strokeEnabled: false,
    };
    setTextLayers([...textLayers, newLayer]);
    setSelectedLayerId(newId);
  }, [textLayers]);

  const removeTextLayer = useCallback(
    (id: string) => {
      if (textLayers.length <= 1) return;
      const filtered = textLayers.filter((l) => l.id !== id);
      setTextLayers(filtered);
      if (selectedLayerId === id && filtered.length > 0) {
        setSelectedLayerId(filtered[0].id);
      }
    },
    [textLayers, selectedLayerId]
  );

  const calculateFileSizeEstimate = useCallback(() => {
    const config = templates[template];
    const pixelCount = config.width * config.height;
    const sizeKB = Math.round((pixelCount * 4) / 1024 / 1.5);
    return sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
  }, [template, templates]);

  const drawGradientOverlay = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      if (gradientType === 'none') return;

      if (gradientType === 'dark-bottom') {
        const grad = ctx.createLinearGradient(0, height * 0.5, 0, height);
        grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else if (gradientType === 'dark-full') {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.fillRect(0, 0, width, height);
      } else if (gradientType === 'vignette') {
        const grad = ctx.createRadialGradient(
          width / 2,
          height / 2,
          0,
          width / 2,
          height / 2,
          Math.max(width, height) / 1.5
        );
        grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
    },
    [gradientType]
  );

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

      // Apply filters
      if (backgroundBlur > 0 || backgroundBrightness !== 100 || backgroundContrast !== 100) {
        const filterParts: string[] = [];
        if (backgroundBlur > 0) {
          filterParts.push(`blur(${backgroundBlur}px)`);
        }
        if (backgroundBrightness !== 100) {
          filterParts.push(`brightness(${backgroundBrightness}%)`);
        }
        if (backgroundContrast !== 100) {
          filterParts.push(`contrast(${backgroundContrast}%)`);
        }
        ctx.filter = filterParts.join(' ');
      }

      ctx.drawImage(
        backgroundImage,
        x,
        y,
        backgroundImage.width * scale,
        backgroundImage.height * scale
      );

      ctx.filter = 'none';
    } else {
      const theme = colorThemes[colorTheme];
      ctx.fillStyle = theme.bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    // Draw gradient overlay
    drawGradientOverlay(ctx, canvas.width, canvas.height);

    // Draw text layers
    textLayers.forEach((layer) => {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const fontWeightMap = {
        normal: '400',
        bold: '700',
        extrabold: '900',
      };

      ctx.font = `${fontWeightMap[layer.fontWeight]} ${layer.fontSize}px Arial`;

      const x = (layer.x / 100) * canvas.width;
      const y = (layer.y / 100) * canvas.height;

      // Draw text stroke if enabled
      if (layer.strokeEnabled && layer.strokeWidth > 0) {
        ctx.strokeStyle = layer.strokeColor;
        ctx.lineWidth = layer.strokeWidth;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeText(layer.text, x, y);
      }

      // Draw shadow if enabled
      if (layer.shadowEnabled && layer.shadowBlur > 0) {
        ctx.shadowColor = layer.shadowColor;
        ctx.shadowBlur = layer.shadowBlur;
        ctx.shadowOffsetX = layer.shadowOffsetX;
        ctx.shadowOffsetY = layer.shadowOffsetY;
      }

      ctx.fillStyle = layer.color;
      ctx.fillText(layer.text, x, y);

      // Reset shadow
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    });
  }, [
    template,
    textLayers,
    backgroundImage,
    colorTheme,
    gradientType,
    drawGradientOverlay,
    templates,
    colorThemes,
    backgroundBlur,
    backgroundBrightness,
    backgroundContrast,
  ]);

  useEffect(() => {
    drawThumbnail();
  }, [drawThumbnail]);

  const downloadThumbnail = useCallback(() => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.href = canvasRef.current.toDataURL('image/png');
    link.download = `thumbnail-${template}.png`;
    link.click();
  }, [template]);

  const copyToClipboard = useCallback(async () => {
    if (!canvasRef.current) return;
    try {
      const blob = await new Promise<Blob>((resolve) => {
        canvasRef.current!.toBlob((b) => resolve(b!), 'image/png');
      });
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        handleBackgroundUpload(files[0]);
      }
    },
    [handleBackgroundUpload]
  );

  const handleTemplateChange = useCallback(
    (newTemplate: TemplateKey) => {
      setTemplate(newTemplate);
    },
    []
  );

  const selectedLayer = getSelectedLayer();

  return (
    <div className="space-y-4">
      <FreeToolHero toolId="thumbnail-maker" />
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
                  onClick={() => handleTemplateChange(key as TemplateKey)}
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

          {/* Background Adjustments */}
          {backgroundImage && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Background Adjustments</h3>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Brightness: {backgroundBrightness}%</label>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={backgroundBrightness}
                  onChange={(e) => setBackgroundBrightness(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Contrast: {backgroundContrast}%</label>
                <input
                  type="range"
                  min="0"
                  max="200"
                  value={backgroundContrast}
                  onChange={(e) => setBackgroundContrast(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Blur: {backgroundBlur}px</label>
                <input
                  type="range"
                  min="0"
                  max="20"
                  value={backgroundBlur}
                  onChange={(e) => setBackgroundBlur(Number(e.target.value))}
                  className="w-full accent-primary"
                />
              </div>
            </div>
          )}

          {/* Gradient Overlay */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Overlay</h3>
            <div className="space-y-2">
              {gradientOptions.map((option) => (
                <button
                  key={option.type}
                  onClick={() => setGradientType(option.type)}
                  className={`w-full px-3 py-2 rounded-xl font-medium transition text-sm ${
                    gradientType === option.type
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground hover:bg-muted/80'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {/* Color Themes */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Color Themes</h3>
            <div className="grid grid-cols-4 gap-2">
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

          {/* Text Layers */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Text Layers</h3>
              <button
                onClick={addTextLayer}
                disabled={textLayers.length >= 3}
                className="text-xs px-2 py-1 rounded-lg bg-primary/10 text-primary font-medium hover:bg-primary/20 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                + Add
              </button>
            </div>

            <div className="space-y-2">
              {textLayers.map((layer) => (
                <button
                  key={layer.id}
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg border transition text-sm ${
                    selectedLayerId === layer.id
                      ? 'border-primary bg-primary/10'
                      : 'border-border/60 bg-background hover:border-border'
                  }`}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex-1 truncate">
                      <p className="font-medium text-foreground truncate">{layer.text || 'Untitled'}</p>
                      <p className="text-xs text-muted-foreground">{layer.fontSize}px</p>
                    </div>
                    {textLayers.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          removeTextLayer(layer.id);
                        }}
                        className="text-xs px-2 py-1 rounded bg-red-500/20 text-red-600 hover:bg-red-500/30"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Text Settings */}
          {selectedLayer && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Text Settings</h3>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Text</label>
                <input
                  type="text"
                  value={selectedLayer.text}
                  onChange={(e) => updateSelectedLayer({ text: e.target.value })}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Size: {selectedLayer.fontSize}px</label>
                <input
                  type="range"
                  min="12"
                  max="200"
                  value={selectedLayer.fontSize}
                  onChange={(e) => updateSelectedLayer({ fontSize: Number(e.target.value) })}
                  className="w-full accent-primary"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Font Weight</label>
                <div className="grid grid-cols-3 gap-2">
                  {['normal', 'bold', 'extrabold'].map((weight) => (
                    <button
                      key={weight}
                      onClick={() => updateSelectedLayer({ fontWeight: weight as any })}
                      className={`px-3 py-2 rounded-lg font-medium text-xs transition ${
                        selectedLayer.fontWeight === weight
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-foreground hover:bg-muted/80'
                      }`}
                      style={{ fontWeight: weight === 'normal' ? '400' : weight === 'bold' ? '700' : '900' }}
                    >
                      {weight === 'extrabold' ? 'Extra' : weight.charAt(0).toUpperCase() + weight.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Text Color</label>
                <input
                  type="color"
                  value={selectedLayer.color}
                  onChange={(e) => updateSelectedLayer({ color: e.target.value })}
                  className="w-full h-10 rounded-xl cursor-pointer border border-border"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Position X: {selectedLayer.x}%</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={selectedLayer.x}
                  onChange={(e) => updateSelectedLayer({ x: Number(e.target.value) })}
                  className="w-full accent-primary"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-muted-foreground">Position Y: {selectedLayer.y}%</label>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={selectedLayer.y}
                  onChange={(e) => updateSelectedLayer({ y: Number(e.target.value) })}
                  className="w-full accent-primary"
                />
              </div>

              {/* Stroke Settings */}
              <div className="border-t border-border/40 pt-3 mt-3">
                <h4 className="text-xs font-semibold text-foreground mb-2">Stroke/Outline</h4>
                <label className="flex items-center gap-2 cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={selectedLayer.strokeEnabled}
                    onChange={(e) => updateSelectedLayer({ strokeEnabled: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-xs font-medium text-foreground">Enable stroke</span>
                </label>

                {selectedLayer.strokeEnabled && (
                  <>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Stroke Width: {selectedLayer.strokeWidth}px</label>
                      <input
                        type="range"
                        min="0"
                        max="10"
                        value={selectedLayer.strokeWidth}
                        onChange={(e) => updateSelectedLayer({ strokeWidth: Number(e.target.value) })}
                        className="w-full accent-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Stroke Color</label>
                      <input
                        type="color"
                        value={selectedLayer.strokeColor}
                        onChange={(e) => updateSelectedLayer({ strokeColor: e.target.value })}
                        className="w-full h-10 rounded-xl cursor-pointer border border-border mt-1"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Shadow Settings */}
              <div className="border-t border-border/40 pt-3 mt-3">
                <h4 className="text-xs font-semibold text-foreground mb-2">Shadow</h4>
                <label className="flex items-center gap-2 cursor-pointer mb-2">
                  <input
                    type="checkbox"
                    checked={selectedLayer.shadowEnabled}
                    onChange={(e) => updateSelectedLayer({ shadowEnabled: e.target.checked })}
                    className="rounded"
                  />
                  <span className="text-xs font-medium text-foreground">Enable shadow</span>
                </label>

                {selectedLayer.shadowEnabled && (
                  <>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Blur: {selectedLayer.shadowBlur}</label>
                      <input
                        type="range"
                        min="0"
                        max="20"
                        value={selectedLayer.shadowBlur}
                        onChange={(e) => updateSelectedLayer({ shadowBlur: Number(e.target.value) })}
                        className="w-full accent-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Offset X: {selectedLayer.shadowOffsetX}</label>
                      <input
                        type="range"
                        min="-10"
                        max="10"
                        value={selectedLayer.shadowOffsetX}
                        onChange={(e) => updateSelectedLayer({ shadowOffsetX: Number(e.target.value) })}
                        className="w-full accent-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Offset Y: {selectedLayer.shadowOffsetY}</label>
                      <input
                        type="range"
                        min="-10"
                        max="10"
                        value={selectedLayer.shadowOffsetY}
                        onChange={(e) => updateSelectedLayer({ shadowOffsetY: Number(e.target.value) })}
                        className="w-full accent-primary"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-muted-foreground">Shadow Color</label>
                      <input
                        type="color"
                        value={selectedLayer.shadowColor}
                        onChange={(e) => updateSelectedLayer({ shadowColor: e.target.value })}
                        className="w-full h-10 rounded-xl cursor-pointer border border-border mt-1"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-2">
            <button
              onClick={downloadThumbnail}
              className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition"
            >
              <Download className="w-4 h-4" />
              Download PNG
            </button>
            <button
              onClick={copyToClipboard}
              className="w-full h-11 rounded-xl border border-border/60 bg-card text-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:bg-muted transition"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copy to Clipboard
                </>
              )}
            </button>
          </div>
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

            <div className="mt-6 grid grid-cols-4 gap-4 text-sm">
              <div>
                <p className="font-semibold text-foreground">Width</p>
                <p className="text-muted-foreground">{templates[template].width}px</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Height</p>
                <p className="text-muted-foreground">{templates[template].height}px</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Size</p>
                <p className="text-muted-foreground">{calculateFileSizeEstimate()}</p>
              </div>
              <div>
                <p className="font-semibold text-foreground">Format</p>
                <p className="text-muted-foreground">PNG</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center">
        <h3 className="text-base font-bold text-foreground mb-1">Want more templates?</h3>
        <p className="text-sm text-muted-foreground">Upgrade to access premium thumbnail designs {"->"}</p>
      </div>
    </div>
  );
};

export default ThumbnailMaker;