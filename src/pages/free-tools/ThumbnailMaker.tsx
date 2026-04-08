import { useState, useRef, useCallback, useEffect } from 'react';
import { Download, Copy, Check, ImageIcon, Monitor, Square, Smartphone, Layout } from 'lucide-react';
import { ToolUploadCard, ToolPanel, ResultStat, SuccessConfetti } from '@/components/free-tools';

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
  icon: React.ReactNode;
}

type TemplateKey = 'tiktok-cover' | 'youtube' | 'instagram-post' | 'instagram-story' | 'facebook-cover' | 'twitter-header';
type GradientType = 'none' | 'dark-bottom' | 'dark-full' | 'vignette';

const ThumbnailMaker = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [backgroundImage, setBackgroundImage] = useState<HTMLImageElement | null>(null);
  const [template, setTemplate] = useState<TemplateKey>('tiktok-cover');
  const [textLayers, setTextLayers] = useState<TextLayer[]>([
    {
      id: '1', text: 'Your Title Here', fontSize: 48, color: '#FFFFFF',
      x: 50, y: 40, fontWeight: 'bold', shadowBlur: 4, shadowEnabled: true,
      shadowOffsetX: 2, shadowOffsetY: 2, shadowColor: '#000000',
      strokeWidth: 0, strokeColor: '#000000', strokeEnabled: false,
    },
    {
      id: '2', text: 'Your Subtitle Here', fontSize: 28, color: '#FFFFFF',
      x: 50, y: 60, fontWeight: 'normal', shadowBlur: 2, shadowEnabled: false,
      shadowOffsetX: 1, shadowOffsetY: 1, shadowColor: '#000000',
      strokeWidth: 0, strokeColor: '#000000', strokeEnabled: false,
    },
  ]);
  const [colorTheme, setColorTheme] = useState(0);
  const [gradientType, setGradientType] = useState<GradientType>('dark-bottom');
  const [selectedLayerId, setSelectedLayerId] = useState('1');
  const [copied, setCopied] = useState(false);
  const [backgroundBrightness, setBackgroundBrightness] = useState(100);
  const [backgroundContrast, setBackgroundContrast] = useState(100);
  const [backgroundBlur, setBackgroundBlur] = useState(0);
  const [firstSuccess, setFirstSuccess] = useState(false);

  const templates: Record<TemplateKey, CanvasConfig> = {
    'tiktok-cover':     { width: 1080, height: 1920, name: 'TikTok Cover',       icon: <Smartphone className="h-4 w-4" /> },
    'youtube':          { width: 1280, height: 720,  name: 'YouTube',             icon: <Monitor className="h-4 w-4" /> },
    'instagram-post':   { width: 1080, height: 1080, name: 'Instagram Post',      icon: <Square className="h-4 w-4" /> },
    'instagram-story':  { width: 1080, height: 1920, name: 'Instagram Story',     icon: <Smartphone className="h-4 w-4" /> },
    'facebook-cover':   { width: 820,  height: 312,  name: 'Facebook Cover',      icon: <Layout className="h-4 w-4" /> },
    'twitter-header':   { width: 1500, height: 500,  name: 'Twitter Header',      icon: <Layout className="h-4 w-4" /> },
  };

  const colorThemes = [
    { name: 'Blue',   bg: '#0066FF', text: '#FFFFFF' },
    { name: 'Red',    bg: '#FF0000', text: '#FFFFFF' },
    { name: 'Green',  bg: '#00CC00', text: '#000000' },
    { name: 'Purple', bg: '#8B00FF', text: '#FFFFFF' },
    { name: 'Orange', bg: '#FF6600', text: '#FFFFFF' },
    { name: 'Pink',   bg: '#FF1493', text: '#FFFFFF' },
    { name: 'Teal',   bg: '#00CED1', text: '#000000' },
    { name: 'Gold',   bg: '#FFD700', text: '#000000' },
  ];

  const gradientOptions: { type: GradientType; label: string }[] = [
    { type: 'none',        label: 'None' },
    { type: 'dark-bottom', label: 'Dark bottom' },
    { type: 'dark-full',   label: 'Full dark' },
    { type: 'vignette',    label: 'Vignette' },
  ];

  const handleBackgroundFiles = useCallback((files: File[]) => {
    const file = files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => { setBackgroundImage(img); setFirstSuccess(true); };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  }, []);

  const getSelectedLayer = useCallback(
    () => textLayers.find(l => l.id === selectedLayerId),
    [textLayers, selectedLayerId]
  );

  const updateSelectedLayer = useCallback(
    (updates: Partial<TextLayer>) => {
      setTextLayers(layers => layers.map(layer => layer.id === selectedLayerId ? { ...layer, ...updates } : layer));
    },
    [selectedLayerId]
  );

  const addTextLayer = useCallback(() => {
    if (textLayers.length >= 3) return;
    const newId = String(Math.max(...textLayers.map(l => parseInt(l.id))) + 1);
    const newLayer: TextLayer = {
      id: newId, text: 'New Text', fontSize: 32, color: '#FFFFFF',
      x: 50, y: 70 + textLayers.length * 15, fontWeight: 'normal',
      shadowBlur: 2, shadowEnabled: true, shadowOffsetX: 1, shadowOffsetY: 1,
      shadowColor: '#000000', strokeWidth: 0, strokeColor: '#000000', strokeEnabled: false,
    };
    setTextLayers([...textLayers, newLayer]);
    setSelectedLayerId(newId);
  }, [textLayers]);

  const removeTextLayer = useCallback((id: string) => {
    if (textLayers.length <= 1) return;
    const filtered = textLayers.filter(l => l.id !== id);
    setTextLayers(filtered);
    if (selectedLayerId === id && filtered.length > 0) setSelectedLayerId(filtered[0].id);
  }, [textLayers, selectedLayerId]);

  const calculateFileSizeEstimate = useCallback(() => {
    const config = templates[template];
    const sizeKB = Math.round((config.width * config.height * 4) / 1024 / 1.5);
    return sizeKB > 1024 ? `${(sizeKB / 1024).toFixed(1)} MB` : `${sizeKB} KB`;
  }, [template]);

  const drawGradientOverlay = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number) => {
    if (gradientType === 'none') return;
    if (gradientType === 'dark-bottom') {
      const g = ctx.createLinearGradient(0, h * 0.5, 0, h);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    } else if (gradientType === 'dark-full') {
      ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, 0, w, h);
    } else if (gradientType === 'vignette') {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) / 1.5);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.5)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    }
  }, [gradientType]);

  const drawThumbnail = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const config = templates[template];
    canvas.width = config.width; canvas.height = config.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (backgroundImage) {
      const scale = Math.max(canvas.width / backgroundImage.width, canvas.height / backgroundImage.height);
      const x = (canvas.width - backgroundImage.width * scale) / 2;
      const y = (canvas.height - backgroundImage.height * scale) / 2;
      const filterParts: string[] = [];
      if (backgroundBlur > 0) filterParts.push(`blur(${backgroundBlur}px)`);
      if (backgroundBrightness !== 100) filterParts.push(`brightness(${backgroundBrightness}%)`);
      if (backgroundContrast !== 100) filterParts.push(`contrast(${backgroundContrast}%)`);
      if (filterParts.length) ctx.filter = filterParts.join(' ');
      ctx.drawImage(backgroundImage, x, y, backgroundImage.width * scale, backgroundImage.height * scale);
      ctx.filter = 'none';
    } else {
      ctx.fillStyle = colorThemes[colorTheme].bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    drawGradientOverlay(ctx, canvas.width, canvas.height);

    textLayers.forEach(layer => {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      const weightMap = { normal: '400', bold: '700', extrabold: '900' };
      ctx.font = `${weightMap[layer.fontWeight]} ${layer.fontSize}px Arial`;
      const x = (layer.x / 100) * canvas.width;
      const y = (layer.y / 100) * canvas.height;
      if (layer.strokeEnabled && layer.strokeWidth > 0) {
        ctx.strokeStyle = layer.strokeColor; ctx.lineWidth = layer.strokeWidth;
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.strokeText(layer.text, x, y);
      }
      if (layer.shadowEnabled && layer.shadowBlur > 0) {
        ctx.shadowColor = layer.shadowColor; ctx.shadowBlur = layer.shadowBlur;
        ctx.shadowOffsetX = layer.shadowOffsetX; ctx.shadowOffsetY = layer.shadowOffsetY;
      }
      ctx.fillStyle = layer.color;
      ctx.fillText(layer.text, x, y);
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetX = 0; ctx.shadowOffsetY = 0;
    });
  }, [template, textLayers, backgroundImage, colorTheme, gradientType, drawGradientOverlay,
      backgroundBlur, backgroundBrightness, backgroundContrast, colorThemes]);

  useEffect(() => { drawThumbnail(); }, [drawThumbnail]);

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
      const blob = await new Promise<Blob>(resolve => { canvasRef.current!.toBlob(b => resolve(b!), 'image/png'); });
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) { console.error('Failed to copy to clipboard:', err); }
  }, []);

  const selectedLayer = getSelectedLayer();

  return (
    <div className="space-y-6">
      <SuccessConfetti trigger={firstSuccess} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left controls ── */}
        <div className="space-y-4">

          {/* Template grid */}
          <ToolPanel title="Template" icon={<ImageIcon className="h-4 w-4" />} size="compact">
            <div className="grid grid-cols-1 gap-2">
              {(Object.entries(templates) as [TemplateKey, CanvasConfig][]).map(([key, config]) => (
                <button
                  key={key}
                  onClick={() => setTemplate(key)}
                  className={[
                    "flex items-center gap-3 w-full rounded-2xl px-4 py-3 text-sm font-semibold transition text-left",
                    template === key
                      ? "bg-gradient-to-r from-violet-500 to-fuchsia-600 text-white shadow-lg shadow-violet-500/25"
                      : "bg-muted text-foreground hover:bg-muted/70 ring-1 ring-border/60",
                  ].join(' ')}
                >
                  <span className={[
                    "shrink-0 inline-flex h-8 w-8 items-center justify-center rounded-xl",
                    template === key
                      ? "bg-white/20"
                      : "bg-violet-100 dark:bg-violet-950/40 text-violet-600",
                  ].join(' ')}>
                    {config.icon}
                  </span>
                  <span className="flex-1 truncate">{config.name}</span>
                  <span className={["text-xs tabular-nums", template === key ? "text-white/70" : "text-muted-foreground"].join(' ')}>
                    {config.width}×{config.height}
                  </span>
                </button>
              ))}
            </div>
          </ToolPanel>

          {/* Background upload */}
          <ToolPanel title="Background image" size="compact">
            <ToolUploadCard
              accept={{ 'image/*': [] }}
              onFiles={handleBackgroundFiles}
              mediaType="image"
              title="Drop background image"
              subtitle="or click to browse"
              hint="PNG, JPG, WebP"
              compact
            />
            {backgroundImage && (
              <button
                onClick={() => setBackgroundImage(null)}
                className="mt-3 w-full rounded-xl border border-border/60 px-3 py-2 text-sm font-medium text-foreground hover:bg-muted transition"
              >
                Remove background
              </button>
            )}
          </ToolPanel>

          {/* Background adjustments */}
          {backgroundImage && (
            <ToolPanel title="Background adjustments" size="compact">
              <div className="space-y-3">
                {[
                  { label: 'Brightness', value: backgroundBrightness, min: 0, max: 200, onChange: setBackgroundBrightness, unit: '%' },
                  { label: 'Contrast',   value: backgroundContrast,   min: 0, max: 200, onChange: setBackgroundContrast,   unit: '%' },
                  { label: 'Blur',       value: backgroundBlur,       min: 0, max: 20,  onChange: setBackgroundBlur,       unit: 'px' },
                ].map(({ label, value, min, max, onChange, unit }) => (
                  <div key={label}>
                    <div className="flex justify-between mb-1">
                      <label className="text-xs font-medium text-muted-foreground">{label}</label>
                      <span className="text-xs font-mono text-muted-foreground">{value}{unit}</span>
                    </div>
                    <input type="range" min={min} max={max} value={value} onChange={e => onChange(Number(e.target.value))} className="w-full accent-violet-600" />
                  </div>
                ))}
              </div>
            </ToolPanel>
          )}

          {/* Overlay */}
          <ToolPanel title="Gradient overlay" size="compact">
            <div className="grid grid-cols-2 gap-2">
              {gradientOptions.map(option => (
                <button
                  key={option.type}
                  onClick={() => setGradientType(option.type)}
                  className={[
                    "rounded-xl px-3 py-2 text-xs font-semibold transition ring-1",
                    gradientType === option.type
                      ? "bg-violet-600 text-white ring-violet-500 shadow-lg shadow-violet-500/25"
                      : "bg-muted text-foreground hover:bg-muted/70 ring-border/60",
                  ].join(' ')}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </ToolPanel>

          {/* Color themes */}
          <ToolPanel title="Color themes" size="compact">
            <div className="grid grid-cols-4 gap-2">
              {colorThemes.map((theme, index) => (
                <button
                  key={index}
                  onClick={() => setColorTheme(index)}
                  title={theme.name}
                  className={[
                    "aspect-square rounded-xl border-2 transition",
                    colorTheme === index ? "border-violet-500 scale-110 shadow-md" : "border-border hover:border-muted-foreground",
                  ].join(' ')}
                  style={{ backgroundColor: theme.bg }}
                />
              ))}
            </div>
          </ToolPanel>

          {/* Text layers */}
          <ToolPanel
            title="Text layers"
            size="compact"
            toolbar={
              <button
                onClick={addTextLayer}
                disabled={textLayers.length >= 3}
                className="rounded-xl bg-violet-100 dark:bg-violet-950/40 text-violet-600 px-3 py-1.5 text-xs font-semibold hover:bg-violet-200 dark:hover:bg-violet-950/60 transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                + Add
              </button>
            }
          >
            <div className="space-y-2">
              {textLayers.map(layer => (
                <button
                  key={layer.id}
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={[
                    "w-full text-left rounded-2xl border px-3 py-2.5 transition text-sm",
                    selectedLayerId === layer.id
                      ? "border-violet-400 bg-violet-50 dark:bg-violet-950/30"
                      : "border-border/60 bg-background hover:border-border",
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-foreground truncate">{layer.text || 'Untitled'}</p>
                      <p className="text-xs text-muted-foreground">{layer.fontSize}px</p>
                    </div>
                    {textLayers.length > 1 && (
                      <span
                        role="button"
                        onClick={e => { e.stopPropagation(); removeTextLayer(layer.id); }}
                        className="shrink-0 rounded-lg bg-red-100 dark:bg-red-950/40 text-red-600 px-2 py-1 text-xs font-medium hover:bg-red-200 dark:hover:bg-red-950/60 cursor-pointer"
                      >
                        Remove
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </ToolPanel>

          {/* Text settings */}
          {selectedLayer && (
            <ToolPanel title="Text settings" size="compact">
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1.5">Text</label>
                  <input
                    type="text"
                    value={selectedLayer.text}
                    onChange={e => updateSelectedLayer({ text: e.target.value })}
                    className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20 transition"
                  />
                </div>

                <div>
                  <div className="flex justify-between mb-1">
                    <label className="text-xs font-medium text-muted-foreground">Size</label>
                    <span className="text-xs font-mono text-muted-foreground">{selectedLayer.fontSize}px</span>
                  </div>
                  <input type="range" min="12" max="200" value={selectedLayer.fontSize} onChange={e => updateSelectedLayer({ fontSize: Number(e.target.value) })} className="w-full accent-violet-600" />
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1.5">Font weight</label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['normal', 'bold', 'extrabold'] as const).map(weight => (
                      <button
                        key={weight}
                        onClick={() => updateSelectedLayer({ fontWeight: weight })}
                        className={[
                          "rounded-xl py-2 text-xs font-semibold transition ring-1",
                          selectedLayer.fontWeight === weight
                            ? "bg-violet-600 text-white ring-violet-500 shadow-lg shadow-violet-500/25"
                            : "bg-muted text-foreground hover:bg-muted/70 ring-border/60",
                        ].join(' ')}
                        style={{ fontWeight: weight === 'normal' ? 400 : weight === 'bold' ? 700 : 900 }}
                      >
                        {weight === 'extrabold' ? 'Extra' : weight.charAt(0).toUpperCase() + weight.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1.5">Text color</label>
                  <input type="color" value={selectedLayer.color} onChange={e => updateSelectedLayer({ color: e.target.value })} className="w-full h-10 rounded-xl cursor-pointer border border-border" />
                </div>

                {[
                  { label: 'Position X', key: 'x' as const, min: 0, max: 100, unit: '%' },
                  { label: 'Position Y', key: 'y' as const, min: 0, max: 100, unit: '%' },
                ].map(({ label, key, min, max, unit }) => (
                  <div key={key}>
                    <div className="flex justify-between mb-1">
                      <label className="text-xs font-medium text-muted-foreground">{label}</label>
                      <span className="text-xs font-mono text-muted-foreground">{selectedLayer[key]}{unit}</span>
                    </div>
                    <input type="range" min={min} max={max} value={selectedLayer[key]} onChange={e => updateSelectedLayer({ [key]: Number(e.target.value) })} className="w-full accent-violet-600" />
                  </div>
                ))}

                {/* Stroke */}
                <div className="border-t border-border/40 pt-3 space-y-2">
                  <p className="text-xs font-semibold text-foreground">Stroke / outline</p>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={selectedLayer.strokeEnabled} onChange={e => updateSelectedLayer({ strokeEnabled: e.target.checked })} className="rounded accent-violet-600" />
                    <span className="text-xs font-medium text-foreground">Enable stroke</span>
                  </label>
                  {selectedLayer.strokeEnabled && (
                    <div className="space-y-2 pl-1">
                      <div>
                        <div className="flex justify-between mb-1">
                          <label className="text-xs font-medium text-muted-foreground">Width</label>
                          <span className="text-xs font-mono text-muted-foreground">{selectedLayer.strokeWidth}px</span>
                        </div>
                        <input type="range" min="0" max="10" value={selectedLayer.strokeWidth} onChange={e => updateSelectedLayer({ strokeWidth: Number(e.target.value) })} className="w-full accent-violet-600" />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground block mb-1.5">Stroke color</label>
                        <input type="color" value={selectedLayer.strokeColor} onChange={e => updateSelectedLayer({ strokeColor: e.target.value })} className="w-full h-10 rounded-xl cursor-pointer border border-border" />
                      </div>
                    </div>
                  )}
                </div>

                {/* Shadow */}
                <div className="border-t border-border/40 pt-3 space-y-2">
                  <p className="text-xs font-semibold text-foreground">Shadow</p>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={selectedLayer.shadowEnabled} onChange={e => updateSelectedLayer({ shadowEnabled: e.target.checked })} className="rounded accent-violet-600" />
                    <span className="text-xs font-medium text-foreground">Enable shadow</span>
                  </label>
                  {selectedLayer.shadowEnabled && (
                    <div className="space-y-2 pl-1">
                      {[
                        { label: 'Blur',     key: 'shadowBlur'    as const, min: 0,   max: 20,  unit: '' },
                        { label: 'Offset X', key: 'shadowOffsetX' as const, min: -10, max: 10,  unit: '' },
                        { label: 'Offset Y', key: 'shadowOffsetY' as const, min: -10, max: 10,  unit: '' },
                      ].map(({ label, key, min, max }) => (
                        <div key={key}>
                          <div className="flex justify-between mb-1">
                            <label className="text-xs font-medium text-muted-foreground">{label}</label>
                            <span className="text-xs font-mono text-muted-foreground">{selectedLayer[key]}</span>
                          </div>
                          <input type="range" min={min} max={max} value={selectedLayer[key] as number} onChange={e => updateSelectedLayer({ [key]: Number(e.target.value) })} className="w-full accent-violet-600" />
                        </div>
                      ))}
                      <div>
                        <label className="text-xs font-medium text-muted-foreground block mb-1.5">Shadow color</label>
                        <input type="color" value={selectedLayer.shadowColor} onChange={e => updateSelectedLayer({ shadowColor: e.target.value })} className="w-full h-10 rounded-xl cursor-pointer border border-border" />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </ToolPanel>
          )}

          {/* Action buttons */}
          <div className="space-y-2">
            <button
              onClick={downloadThumbnail}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white shadow-lg shadow-violet-500/25 hover:bg-violet-700 hover:-translate-y-0.5 transition-all"
            >
              <Download className="h-4 w-4" />
              Download PNG
            </button>
            <button
              onClick={copyToClipboard}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border/60 bg-background px-6 py-3 font-semibold text-foreground hover:bg-muted transition"
            >
              {copied ? <><Check className="h-4 w-4 text-emerald-500" /> Copied!</> : <><Copy className="h-4 w-4" /> Copy to clipboard</>}
            </button>
          </div>
        </div>

        {/* ── Right preview ── */}
        <div className="lg:col-span-2 space-y-4">
          <ToolPanel
            title="Preview"
            icon={<ImageIcon className="h-4 w-4" />}
            flush
          >
            <div className="p-6 sm:p-8">
              <div className="flex justify-center rounded-2xl bg-muted p-4 overflow-auto">
                <canvas
                  ref={canvasRef}
                  style={{ maxWidth: '100%', height: 'auto', borderRadius: '0.75rem', border: '1px solid var(--border)' }}
                />
              </div>

              {/* Stats row */}
              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3">
                <ResultStat label="Width"  value={templates[template].width}  unit="px" tone="violet" />
                <ResultStat label="Height" value={templates[template].height} unit="px" tone="violet" />
                <div className="rounded-xl border border-border/60 bg-background p-4 shadow-sm">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Est. size</p>
                  <p className="mt-1 text-2xl font-bold text-violet-600 dark:text-violet-400 tabular-nums">{calculateFileSizeEstimate()}</p>
                </div>
                <div className="rounded-xl border border-border/60 bg-background p-4 shadow-sm">
                  <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">Format</p>
                  <p className="mt-1 text-2xl font-bold text-violet-600 dark:text-violet-400">PNG</p>
                </div>
              </div>
            </div>
          </ToolPanel>
        </div>
      </div>
    </div>
  );
};

export default ThumbnailMaker;
