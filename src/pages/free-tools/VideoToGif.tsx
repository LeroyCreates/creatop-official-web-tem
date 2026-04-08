import { useState, useRef, useCallback } from 'react';
import { Download, Play, Image as ImageIcon, Loader2 } from 'lucide-react';
import { encodeGif, type GifFrame } from '@/utils/gifEncoder';
import FreeToolHero from '@/components/FreeToolHero';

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
    <div className="space-y-4">
      <FreeToolHero toolId="video-to-gif" />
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

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left Control Panel */}
        <div className="lg:col-span-1 space-y-4">
          {/* Upload Section */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Upload Video</h3>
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
              <p className="text-sm font-medium text-foreground">Drop video or click to upload</p>
              <p className="text-xs text-muted-foreground mt-1">MP4, WebM supported</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="video/*"
              onChange={(e) => e.target.files && handleVideoUpload(e.target.files[0])}
              className="hidden"
            />
          </div>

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
                className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition disabled:opacity-50 disabled:cursor-not-allowed"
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
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Extracted Frames ({frames.length})</h3>
              </div>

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
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  onClick={createGif}
                  disabled={isEncoding}
                  className="h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition disabled:opacity-50"
                >
                  {isEncoding ? <Loader2 className="w-4 h-4 animate-spin" style={{ animation: 'spin 1s linear infinite' }} /> : <ImageIcon className="w-4 h-4" />}
                  {isEncoding ? 'Encoding GIF...' : 'Create GIF'}
                </button>
                <button
                  onClick={downloadFrames}
                  className="h-11 rounded-xl border border-border text-foreground font-semibold text-sm flex items-center justify-center gap-2 hover:bg-muted transition"
                >
                  <Download className="w-4 h-4" />
                  Download Frames
                </button>
              </div>
            </div>
          )}

          {/* GIF Preview + Download */}
          {gifPreviewUrl && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 dark:border-emerald-800 dark:bg-emerald-950/20 shadow-sm p-5 space-y-4" style={{ animation: 'fadeInUp 0.5s ease-out both' }}>
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-foreground">Your GIF is ready</h3>
                {gifSizeKB && (
                  <span className="text-xs font-medium text-muted-foreground">{gifSizeKB} KB</span>
                )}
              </div>
              <div className="flex justify-center bg-white dark:bg-black/20 rounded-xl p-4">
                <img
                  src={gifPreviewUrl}
                  alt="Generated GIF"
                  style={{ maxWidth: '100%', height: 'auto', borderRadius: '0.5rem' }}
                />
              </div>
              <button
                onClick={downloadGif}
                className="w-full h-11 rounded-xl bg-emerald-600 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-md hover:brightness-105 transition"
              >
                <Download className="w-4 h-4" />
                Download GIF
              </button>
            </div>
          )}

          {/* Empty State */}
          {!videoUrl && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-12 text-center">
              <svg className="w-12 h-12 text-muted-foreground mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="text-muted-foreground">Upload a video to extract frames and create GIF</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VideoToGif;