import { useState, useRef, useCallback, useEffect } from 'react';
import { Download, Play, Image as ImageIcon, Loader2, Film, Settings2, Sparkles } from 'lucide-react';
import { encodeGif, type GifFrame } from '@/utils/gifEncoder';
import { ToolUploadCard, ToolPanel, SuccessConfetti, EmptyState, ResultStat } from '@/components/free-tools';

interface ExtractedFrame {
  dataUrl: string;
  imageData: ImageData;
  timestamp: number;
}

const VideoToGif = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [frames, setFrames] = useState<ExtractedFrame[]>([]);
  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(5);
  const [frameRate, setFrameRate] = useState(10);
  const [width, setWidth] = useState(480);
  const [duration, setDuration] = useState(0);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isEncoding, setIsEncoding] = useState(false);
  const [gifBlob, setGifBlob] = useState<Blob | null>(null);
  const [gifPreviewUrl, setGifPreviewUrl] = useState('');
  const [progress, setProgress] = useState('');
  const [encodingProgress, setEncodingProgress] = useState(0);
  const [useDithering, setUseDithering] = useState(true);
  const [useGlobalPalette, setUseGlobalPalette] = useState(true);
  const [confettiTrigger, setConfettiTrigger] = useState(false);
  const hasFiredConfetti = useRef(false);

  useEffect(() => {
    if (gifPreviewUrl && !hasFiredConfetti.current) {
      hasFiredConfetti.current = true;
      setConfettiTrigger((v) => !v);
    }
  }, [gifPreviewUrl]);

  const handleVideoUpload = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setFrames([]);
    setGifBlob(null);
    setGifPreviewUrl('');
    setEncodingProgress(0);
  }, []);

  const handleVideoLoaded = useCallback(() => {
    if (videoRef.current) {
      const dur = videoRef.current.duration;
      setDuration(dur);
      setEndTime(Math.min(5, dur));
    }
  }, []);

  const extractFrames = useCallback(async () => {
    if (!videoRef.current || startTime >= endTime) return;

    setIsExtracting(true);
    setGifBlob(null);
    setGifPreviewUrl('');
    setEncodingProgress(0);
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) { setIsExtracting(false); return; }

    const extractedFrames: ExtractedFrame[] = [];
    const frameDuration = 1 / frameRate;
    const aspectRatio = video.videoHeight / video.videoWidth;
    canvas.width = width;
    canvas.height = Math.round(width * aspectRatio);

    const totalFrames = Math.ceil((endTime - startTime) * frameRate);
    let count = 0;

    for (let t = startTime; t < endTime; t += frameDuration) {
      video.currentTime = t;
      count++;
      setProgress(`Extracting frame ${count} / ${totalFrames}`);

      await new Promise((resolve) => {
        video.addEventListener(
          'seeked',
          () => {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            extractedFrames.push({
              dataUrl: canvas.toDataURL('image/jpeg', 0.8),
              imageData,
              timestamp: parseFloat((t - startTime).toFixed(2)),
            });
            resolve(null);
          },
          { once: true }
        );
      });
    }

    setFrames(extractedFrames);
    setIsExtracting(false);
    setProgress('');
  }, [startTime, endTime, frameRate, width]);

  const createGif = useCallback(async () => {
    if (frames.length === 0) return;

    setIsEncoding(true);
    setEncodingProgress(0);
    setProgress('Encoding GIF...');

    // Use setTimeout to allow UI to update before heavy computation
    await new Promise(r => setTimeout(r, 50));

    try {
      const w = frames[0].imageData.width;
      const h = frames[0].imageData.height;
      const delay = Math.round(100 / frameRate); // centiseconds

      const gifFrames: GifFrame[] = frames.map(f => ({
        imageData: f.imageData,
        delay,
      }));

      const blob = encodeGif(gifFrames, w, h, {
        dithering: useDithering,
        globalPalette: useGlobalPalette,
        onProgress: (percent) => {
          setEncodingProgress(percent);
          setProgress(`Encoding GIF... ${percent}%`);
        },
      });
      setGifBlob(blob);

      // Revoke old preview URL
      if (gifPreviewUrl) URL.revokeObjectURL(gifPreviewUrl);
      setGifPreviewUrl(URL.createObjectURL(blob));
      setProgress('');
      setEncodingProgress(0);
    } catch (err) {
      console.error('GIF encoding error:', err);
      setProgress('Encoding failed — try fewer frames or smaller width');
      setEncodingProgress(0);
    } finally {
      setIsEncoding(false);
    }
  }, [frames, frameRate, gifPreviewUrl, useDithering, useGlobalPalette]);

  const downloadGif = useCallback(() => {
    if (!gifBlob) return;
    const link = document.createElement('a');
    link.href = URL.createObjectURL(gifBlob);
    link.download = `animation-${width}px-${frameRate}fps.gif`;
    link.click();
  }, [gifBlob, width, frameRate]);

  const downloadFrames = useCallback(() => {
    if (frames.length === 0) return;
    frames.forEach((frame, index) => {
      const link = document.createElement('a');
      link.href = frame.dataUrl;
      link.download = `frame-${String(index).padStart(3, '0')}.jpg`;
      link.click();
    });
  }, [frames]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type.startsWith('video/')) {
      handleVideoUpload(files[0]);
    }
  };

  const gifSizeKB = gifBlob ? (gifBlob.size / 1024).toFixed(0) : null;

  return (
    <div className="space-y-6">
      <SuccessConfetti trigger={confettiTrigger} />
      <style>{`
        @keyframes slideInUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes progressFill {
          0% {
            width: 0%;
          }
        }

        @keyframes spin {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>

      <ToolUploadCard
        mediaType="video"
        accept={{ 'video/*': [] }}
        hint="MP4, WebM, MOV · Processed locally"
        title="Drop your video here"
        subtitle="or click to browse · paste from clipboard"
        onFiles={(files) => files[0] && handleVideoUpload(files[0])}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        onChange={(e) => e.target.files && handleVideoUpload(e.target.files[0])}
        className="hidden"
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Left Control Panel */}
        <div className="lg:col-span-1 space-y-4">
          {/* Controls - Only Show After Upload */}
          {videoUrl && (
            <>
              {/* Time Range */}
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3">Time Range (seconds)</h3>
                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Start Time</label>
                    <input
                      type="number"
                      min="0"
                      max={duration}
                      step="0.1"
                      value={startTime}
                      onChange={(e) => setStartTime(Math.min(Number(e.target.value), endTime))}
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">End Time</label>
                    <input
                      type="number"
                      min="0"
                      max={duration}
                      step="0.1"
                      value={endTime}
                      onChange={(e) => setEndTime(Math.max(Number(e.target.value), startTime))}
                      className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                    />
                  </div>
                </div>
                <p className="text-xs font-medium text-muted-foreground mt-2">Duration: {duration.toFixed(1)}s</p>
              </div>

              {/* Frame Rate Selector */}
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3">Frame Rate</h3>
                <div className="space-y-2">
                  {[5, 10, 15, 20].map((fps) => (
                    <button
                      key={fps}
                      onClick={() => setFrameRate(fps)}
                      className={`w-full rounded-full px-3 py-1 text-xs font-medium transition ${
                        frameRate === fps
                          ? 'bg-primary/10 text-primary'
                          : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      {fps} fps
                    </button>
                  ))}
                </div>
              </div>

              {/* Width Control */}
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3">Width (pixels)</h3>
                <input
                  type="range"
                  min="200"
                  max="800"
                  step="50"
                  value={width}
                  onChange={(e) => setWidth(Number(e.target.value))}
                  className="w-full accent-primary"
                />
                <p className="text-sm font-semibold text-foreground text-center mt-2">{width}px</p>
              </div>

              {/* Dithering Toggle */}
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5" style={{ animation: 'slideInUp 0.3s ease-out both' }}>
                <h3 className="text-sm font-semibold text-foreground mb-3">Encoding Options</h3>
                <div className="space-y-3">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useDithering}
                      onChange={(e) => setUseDithering(e.target.checked)}
                      className="w-4 h-4 rounded accent-primary"
                    />
                    <span className="text-xs font-medium text-foreground">Floyd-Steinberg Dithering</span>
                  </label>
                  <p className="text-xs text-muted-foreground ml-7">Better color quality</p>

                  <label className="flex items-center gap-3 cursor-pointer pt-2 border-t border-border/40">
                    <input
                      type="checkbox"
                      checked={useGlobalPalette}
                      onChange={(e) => setUseGlobalPalette(e.target.checked)}
                      className="w-4 h-4 rounded accent-primary"
                    />
                    <span className="text-xs font-medium text-foreground">Global Palette</span>
                  </label>
                  <p className="text-xs text-muted-foreground ml-7">Consistent colors across frames</p>
                </div>
              </div>

              {/* Extract Button */}
              <button
                onClick={extractFrames}
                disabled={isExtracting || isEncoding || startTime >= endTime}
                className="w-full h-11 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-violet-500/25 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isExtracting ? <Loader2 className="w-4 h-4 animate-spin" style={{ animation: 'spin 1s linear infinite' }} /> : <Play className="w-4 h-4" />}
                {isExtracting ? 'Extracting...' : 'Extract Frames'}
              </button>
            </>
          )}
        </div>

        {/* Right Preview Area */}
        <div className="lg:col-span-3 space-y-4">
          {/* Video Preview */}
          {videoUrl && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Video Preview</h3>
              <video
                ref={videoRef}
                src={videoUrl}
                onLoadedMetadata={handleVideoLoaded}
                style={{ maxWidth: '100%', height: 'auto', borderRadius: '0.75rem' }}
                controls
                className="w-full border border-border rounded-xl"
              />
            </div>
          )}

          {/* Progress */}
          {progress && (
            <div className="rounded-xl border border-primary/20 bg-primary/5 p-3 flex items-center gap-2">
              <Loader2 className="h-4 w-4 text-primary animate-spin" style={{ animation: 'spin 1s linear infinite' }} />
              <span className="text-sm text-primary font-medium">{progress}</span>
              {encodingProgress > 0 && (
                <div className="flex-1 ml-2 bg-primary/20 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-primary h-full transition-all duration-300"
                    style={{ width: `${encodingProgress}%` }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Frames Preview + GIF Controls */}
          {frames.length > 0 && (
            <ToolPanel
              title={`Extracted frames (${frames.length})`}
              icon={<Film className="h-5 w-5" />}
            >
              <div className="space-y-4">
              {/* Stats */}
              <div className="rounded-xl border border-border/40 bg-muted/20 p-3 flex flex-wrap gap-4 text-xs font-medium text-muted-foreground">
                <span>
                  Duration: <span className="text-foreground">{(frames.length / frameRate).toFixed(2)}s</span>
                </span>
                <span>
                  Size: <span className="text-foreground">{frames[0].imageData.width} {"\u00D7"} {frames[0].imageData.height}px</span>
                </span>
                <span>
                  FPS: <span className="text-foreground">{frameRate}</span>
                </span>
              </div>

              {/* Frame Filmstrip */}
              <div className="overflow-x-auto">
                <div className="flex gap-2 pb-2">
                  {frames.map((frame, index) => (
                    <div
                      key={index}
                      className="flex-shrink-0 relative rounded-lg overflow-hidden border border-border"
                    >
                      <img
                        src={frame.dataUrl}
                        alt={`Frame ${index}`}
                        style={{ width: '80px', height: 'auto' }}
                      />
                      <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent px-1 py-1">
                        <p className="text-xs text-white text-center font-medium">
                          {frame.timestamp.toFixed(2)}s
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={createGif}
                  disabled={isEncoding}
                  className="h-11 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-violet-500/25 transition-all disabled:opacity-50"
                >
                  {isEncoding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  {isEncoding ? 'Encoding GIF...' : 'Create GIF'}
                </button>
                <button
                  onClick={downloadFrames}
                  className="h-11 rounded-xl border border-border/60 bg-background hover:bg-muted text-foreground font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download Frames
                </button>
              </div>
              </div>
            </ToolPanel>
          )}

          {/* GIF Preview + Download */}
          {gifPreviewUrl && (
            <ToolPanel
              title="Your GIF is ready"
              icon={<Sparkles className="h-5 w-5" />}
              toolbar={
                gifSizeKB ? (
                  <span className="rounded-full ring-1 ring-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 px-3 py-1 text-xs font-semibold">
                    {gifSizeKB} KB
                  </span>
                ) : undefined
              }
            >
              <div className="space-y-4">
                <div className="flex justify-center bg-background rounded-2xl p-4 border border-border/60">
                  <img
                    src={gifPreviewUrl}
                    alt="Generated GIF"
                    className="max-w-full h-auto rounded-xl"
                  />
                </div>
                <button
                  onClick={downloadGif}
                  className="w-full h-11 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-violet-500/25 transition-all"
                >
                  <Download className="w-4 h-4" />
                  Download GIF
                </button>
              </div>
            </ToolPanel>
          )}

          {/* Empty State */}
          {!videoUrl && (
            <ToolPanel flush>
              <EmptyState
                icon={<Film className="h-10 w-10" />}
                title="No video yet"
                description="Drop a video above to extract frames and build your GIF. Runs 100% in your browser."
              />
            </ToolPanel>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoToGif;