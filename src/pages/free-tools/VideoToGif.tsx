import { useState, useRef, useCallback } from 'react';
import { Film, Download, Play } from 'lucide-react';

interface ExtractedFrame {
  dataUrl: string;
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

  const handleVideoUpload = useCallback((file: File) => {
    const url = URL.createObjectURL(file);
    setVideoUrl(url);
    setFrames([]);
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
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      setIsExtracting(false);
      return;
    }

    const extractedFrames: ExtractedFrame[] = [];
    const frameDuration = 1 / frameRate;
    const aspectRatio = video.videoHeight / video.videoWidth;
    canvas.width = width;
    canvas.height = Math.round(width * aspectRatio);

    for (let t = startTime; t < endTime; t += frameDuration) {
      video.currentTime = t;

      // Wait for frame to be loaded
      await new Promise((resolve) => {
        video.addEventListener(
          'seeked',
          () => {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            extractedFrames.push({
              dataUrl: canvas.toDataURL('image/jpeg', 0.8),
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
  }, [startTime, endTime, frameRate, width]);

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

  return (
    <div className="min-h-screen bg-background p-6 md:p-8">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Hero Section */}
        <div className="text-center mb-6">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <Film className="h-7 w-7 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground text-center">Video to GIF</h2>
          <p className="text-sm text-muted-foreground text-center mt-2">Extract frames from video clips to create animated previews</p>
        </div>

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
                        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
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
                        className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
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

                {/* Extract Button */}
                <button
                  onClick={extractFrames}
                  disabled={isExtracting || startTime >= endTime}
                  className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Play className="w-4 h-4" />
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

            {/* Frames Preview */}
            {frames.length > 0 && (
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Extracted Frames ({frames.length})</h3>
                </div>

                {/* Stats */}
                <div className="rounded-xl border border-border/40 bg-muted/20 p-3">
                  <p className="text-xs font-medium text-muted-foreground">
                    Animation Duration:{' '}
                    <span className="text-foreground font-semibold">
                      {(frames.length / frameRate).toFixed(2)}s
                    </span>
                  </p>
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

                {/* Download Button */}
                <div className="space-y-2">
                  <button
                    onClick={downloadFrames}
                    className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition"
                  >
                    <Download className="w-4 h-4" />
                    Download All Frames
                  </button>
                  <p className="text-xs text-muted-foreground text-center">
                    Import frames into an online GIF tool or use FFmpeg to create animated GIF
                  </p>
                </div>
              </div>
            )}

            {/* Empty State */}
            {!videoUrl && (
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-12 text-center">
                <svg className="w-12 h-12 text-muted-foreground mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <p className="text-muted-foreground">Upload a video to extract frames</p>
              </div>
            )}
          </div>
        </div>

        {/* CTA */}
        {frames.length > 0 && (
          <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center">
            <h3 className="text-base font-bold text-foreground mb-1">Create animated previews</h3>
            <p className="text-sm text-muted-foreground">Convert frames to GIF or WebP animations →</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default VideoToGif;
