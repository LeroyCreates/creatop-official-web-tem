import { useState, useRef, useCallback, useEffect } from 'react';
import {
  Upload,
  Download,
  Loader2,
  Image,
  Palette,
  RotateCcw,
  Sparkles,
  Check,
} from 'lucide-react';
import { removeBackground } from '@imgly/background-removal';

type ProcessingState = 'idle' | 'loading-model' | 'processing' | 'done' | 'error';

interface ProcessingError {
  message: string;
  code?: string;
}

interface BackgroundConfig {
  type: 'transparent' | 'solid' | 'white';
  solidColor?: string;
}

const BackgroundRemover = () => {
  // Image & Canvas State
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [processedImage, setProcessedImage] = useState<string | null>(null);
  const [state, setState] = useState<ProcessingState>('idle');
  const [error, setError] = useState<ProcessingError | null>(null);

  // UI State
  const [backgroundConfig, setBackgroundConfig] = useState<BackgroundConfig>({
    type: 'transparent',
  });
  const [showComparison, setShowComparison] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [sliderPosition, setSliderPosition] = useState(50);
  const [downloadProgress, setDownloadProgress] = useState(0);

  // Refs
  const fileInputRef = useRef<HTMLInputElement>(null);
  const comparisonContainerRef = useRef<HTMLDivElement>(null);

  // CSS Animations - defined in a style tag
  useEffect(() => {
    const style = document.createElement('style');
    style.innerHTML = `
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

      @keyframes popIn {
        0% {
          opacity: 0;
          transform: scale(0.8);
        }
        50% {
          opacity: 1;
        }
        100% {
          opacity: 1;
          transform: scale(1);
        }
      }

      @keyframes shimmer {
        0% {
          background-position: -1000px 0;
        }
        100% {
          background-position: 1000px 0;
        }
      }

      @keyframes slideInRight {
        from {
          opacity: 0;
          transform: translateX(20px);
        }
        to {
          opacity: 1;
          transform: translateX(0);
        }
      }

      .animate-fadeInUp {
        animation: fadeInUp 0.5s ease-out;
      }

      .animate-popIn {
        animation: popIn 0.4s ease-out;
      }

      .animate-shimmer {
        background: linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.2) 50%, transparent 100%);
        background-size: 1000px 100%;
        animation: shimmer 2s infinite;
      }

      .animate-slideInRight {
        animation: slideInRight 0.4s ease-out;
      }

      .gradient-text {
        background: linear-gradient(135deg, var(--primary-color, #3b82f6) 0%, #2563eb 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
      }
    `;
    document.head.appendChild(style);
    return () => document.head.removeChild(style);
  }, []);

  /**
   * Handle image file upload
   */
  const handleImageUpload = useCallback((file: File) => {
    if (!file.type.startsWith('image/')) {
      setError({
        message: 'Please upload a valid image file (PNG, JPG, WebP, etc.)',
        code: 'INVALID_FILE_TYPE',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        setOriginalImage(img);
        setProcessedImage(null);
        setState('idle');
        setError(null);
        setBackgroundConfig({ type: 'transparent' });
        setShowComparison(false);
        setSliderPosition(50);
      };
      img.onerror = () => {
        setError({
          message: 'Failed to load image. Please try another file.',
          code: 'IMAGE_LOAD_ERROR',
        });
      };
      img.src = e.target?.result as string;
    };
    reader.onerror = () => {
      setError({
        message: 'Failed to read file. Please try again.',
        code: 'FILE_READ_ERROR',
      });
    };
    reader.readAsDataURL(file);
  }, []);

  /**
   * Remove background using @imgly/background-removal
   */
  const handleRemoveBackground = useCallback(async () => {
    if (!originalImage) return;

    try {
      setState('loading-model');
      setError(null);
      setDownloadProgress(0);

      // Use the @imgly/background-removal library to remove the background
      const blob = await removeBackground(originalImage, {
        progress: (progress: number) => {
          // Progress callback (0-1)
          setDownloadProgress(Math.round(progress * 100));
        },
      });

      // Convert blob to data URL
      const reader = new FileReader();
      reader.onload = () => {
        setProcessedImage(reader.result as string);
        setState('done');
        setDownloadProgress(0);
      };
      reader.onerror = () => {
        setError({
          message: 'Failed to process image. Please try again.',
          code: 'PROCESSING_ERROR',
        });
        setState('error');
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to remove background';
      setError({
        message: errorMessage,
        code: 'REMOVAL_ERROR',
      });
      setState('error');
    }
  }, [originalImage]);

  /**
   * Apply background replacement (solid color or white)
   */
  const applyBackgroundReplacement = useCallback(
    (imageDataUrl: string): Promise<string> => {
      return new Promise((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            reject(new Error('Failed to get canvas context'));
            return;
          }

          // Apply background color
          if (backgroundConfig.type === 'white') {
            ctx.fillStyle = '#ffffff';
          } else if (backgroundConfig.type === 'solid') {
            ctx.fillStyle = backgroundConfig.solidColor || '#ffffff';
          }

          if (backgroundConfig.type !== 'transparent') {
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          // Draw image on top
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png'));
        };
        img.onerror = () => {
          reject(new Error('Failed to load processed image'));
        };
        img.src = imageDataUrl;
      });
    },
    [backgroundConfig]
  );

  /**
   * Get the final image to display (with applied background)
   */
  const [finalImage, setFinalImage] = useState<string | null>(null);

  useEffect(() => {
    if (!processedImage) {
      setFinalImage(null);
      return;
    }

    if (backgroundConfig.type === 'transparent') {
      setFinalImage(processedImage);
    } else {
      applyBackgroundReplacement(processedImage).then(setFinalImage).catch(() => {
        setError({
          message: 'Failed to apply background color',
          code: 'BACKGROUND_APPLY_ERROR',
        });
      });
    }
  }, [processedImage, backgroundConfig, applyBackgroundReplacement]);

  /**
   * Download the processed image
   */
  const handleDownload = useCallback(() => {
    if (!finalImage) return;

    const link = document.createElement('a');
    link.href = finalImage;
    link.download = `background-removed-${Date.now()}.png`;
    link.click();
  }, [finalImage]);

  /**
   * Handle drag and drop
   */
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

  /**
   * Handle mouse move on comparison slider
   */
  const handleSliderMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!comparisonContainerRef.current) return;

      const rect = comparisonContainerRef.current.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const percentage = (x / rect.width) * 100;

      setSliderPosition(Math.max(0, Math.min(100, percentage)));
    },
    []
  );

  /**
   * Handle touch on comparison slider
   */
  const handleSliderTouchMove = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (!comparisonContainerRef.current) return;

      const rect = comparisonContainerRef.current.getBoundingClientRect();
      const x = e.touches[0].clientX - rect.left;
      const percentage = (x / rect.width) * 100;

      setSliderPosition(Math.max(0, Math.min(100, percentage)));
    },
    []
  );

  const isLoading = state === 'loading-model' || state === 'processing';
  const isDone = state === 'done';
  const hasError = state === 'error';

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2 animate-fadeInUp">
        <div className="flex items-center justify-center gap-2 mb-4">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-500 rounded-lg blur opacity-75"></div>
            <div className="relative bg-card rounded-lg p-2">
              <Sparkles className="w-6 h-6 text-primary" />
            </div>
          </div>
        </div>
        <h1 className="text-4xl font-bold gradient-text">Background Remover</h1>
        <p className="text-base text-muted-foreground">
          AI-powered one-click background removal with transparency and color replacement
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Sidebar */}
        <div className="lg:col-span-1 space-y-4">
          {/* Upload Card */}
          <div className="rounded-2xl border border-border/60 bg-gradient-to-b from-card to-card/80 shadow-sm p-6 space-y-4 animate-fadeInUp">
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <Upload className="w-4 h-4 text-primary" />
              Upload Image
            </h3>
            <div
              onDragOver={handleDragOver}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className="rounded-xl border-2 border-dashed border-border/60 p-8 text-center hover:border-primary/40 hover:bg-primary/5 transition cursor-pointer group"
            >
              <div className="space-y-2">
                <div className="flex justify-center">
                  <Image className="w-8 h-8 text-muted-foreground group-hover:text-primary transition" />
                </div>
                <p className="text-sm font-medium text-foreground">
                  Drag and drop or click
                </p>
                <p className="text-xs text-muted-foreground">
                  PNG, JPG, WebP supported (max 50MB)
                </p>
              </div>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={(e) => {
                if (e.target.files?.[0]) {
                  handleImageUpload(e.target.files[0]);
                }
              }}
              className="hidden"
            />
          </div>

          {/* Remove Background Button */}
          {originalImage && (
            <button
              onClick={handleRemoveBackground}
              disabled={isLoading}
              className="w-full rounded-2xl bg-gradient-to-r from-primary to-blue-500 hover:shadow-lg hover:shadow-primary/30 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground font-semibold py-4 px-6 flex items-center justify-center gap-2 transition-all duration-300 animate-popIn hover:-translate-y-0.5"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {state === 'loading-model' ? 'Downloading AI model...' : 'Processing...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Remove Background
                </>
              )}
            </button>
          )}

          {/* Progress Indicator */}
          {isLoading && downloadProgress > 0 && (
            <div className="rounded-xl border border-border/60 bg-card p-4 space-y-2 animate-slideInRight">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium text-foreground">
                  {state === 'loading-model' ? 'Model Download' : 'Processing'}
                </span>
                <span className="text-xs font-medium text-primary">{downloadProgress}%</span>
              </div>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-primary to-blue-500 transition-all duration-300"
                  style={{ width: `${downloadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Error Message */}
          {hasError && error && (
            <div className="rounded-xl border border-red-500/50 bg-red-500/10 p-4 space-y-2 animate-slideInRight">
              <p className="text-sm font-medium text-red-600 dark:text-red-400">
                Error
              </p>
              <p className="text-xs text-red-600/80 dark:text-red-400/80">
                {error.message}
              </p>
              <button
                onClick={() => {
                  setError(null);
                  setState('idle');
                }}
                className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Success Message */}
          {isDone && processedImage && (
            <div className="rounded-xl border border-green-500/50 bg-green-500/10 p-4 flex items-center gap-2 animate-slideInRight">
              <Check className="w-5 h-5 text-green-600 dark:text-green-400" />
              <span className="text-sm font-medium text-green-600 dark:text-green-400">
                Background removed successfully!
              </span>
            </div>
          )}

          {/* Background Options */}
          {processedImage && (
            <div className="rounded-2xl border border-border/60 bg-gradient-to-b from-card to-card/80 shadow-sm p-6 space-y-4 animate-popIn">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Palette className="w-4 h-4 text-primary" />
                Background
              </h3>
              <div className="space-y-3">
                <button
                  onClick={() =>
                    setBackgroundConfig({ type: 'transparent' })
                  }
                  className={`w-full rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                    backgroundConfig.type === 'transparent'
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/30'
                      : 'border border-border/60 text-foreground hover:bg-muted/50 hover:border-primary/40'
                  }`}
                >
                  Transparent
                </button>
                <button
                  onClick={() =>
                    setBackgroundConfig({ type: 'white' })
                  }
                  className={`w-full rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                    backgroundConfig.type === 'white'
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/30'
                      : 'border border-border/60 text-foreground hover:bg-muted/50 hover:border-primary/40'
                  }`}
                >
                  White Background
                </button>
                <button
                  onClick={() =>
                    setBackgroundConfig({
                      type: 'solid',
                      solidColor: '#3b82f6',
                    })
                  }
                  className={`w-full rounded-lg px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                    backgroundConfig.type === 'solid'
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/30'
                      : 'border border-border/60 text-foreground hover:bg-muted/50 hover:border-primary/40'
                  }`}
                >
                  Custom Color
                </button>
              </div>

              {backgroundConfig.type === 'solid' && (
                <div className="flex gap-3 items-center rounded-lg bg-muted/30 p-3 animate-popIn">
                  <input
                    type="color"
                    value={backgroundConfig.solidColor || '#3b82f6'}
                    onChange={(e) =>
                      setBackgroundConfig({
                        type: 'solid',
                        solidColor: e.target.value,
                      })
                    }
                    className="w-12 h-10 rounded-lg cursor-pointer border-0"
                  />
                  <span className="text-xs font-medium text-muted-foreground">
                    {backgroundConfig.solidColor || '#3b82f6'}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Download Button */}
          {finalImage && (
            <button
              onClick={handleDownload}
              className="w-full rounded-2xl bg-gradient-to-r from-green-500 to-emerald-500 hover:shadow-lg hover:shadow-green-500/30 text-white font-semibold py-4 px-6 flex items-center justify-center gap-2 transition-all duration-300 animate-popIn hover:-translate-y-0.5"
            >
              <Download className="w-5 h-5" />
              Download PNG
            </button>
          )}

          {/* Reset Button */}
          {originalImage && (
            <button
              onClick={() => {
                setOriginalImage(null);
                setProcessedImage(null);
                setFinalImage(null);
                setState('idle');
                setError(null);
                setBackgroundConfig({ type: 'transparent' });
                setShowComparison(false);
                setSliderPosition(50);
                if (fileInputRef.current) {
                  fileInputRef.current.value = '';
                }
              }}
              className="w-full rounded-xl border border-border/60 text-foreground font-medium py-2.5 px-4 flex items-center justify-center gap-2 hover:bg-muted/50 transition-all duration-200"
            >
              <RotateCcw className="w-4 h-4" />
              Start Over
            </button>
          )}
        </div>

        {/* Right Panel - Preview */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-border/60 bg-gradient-to-b from-card to-card/80 shadow-sm p-6 space-y-4 animate-fadeInUp">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Preview</h3>
              {processedImage && (
                <button
                  onClick={() => setShowComparison(!showComparison)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-all duration-200 ${
                    showComparison
                      ? 'bg-primary text-primary-foreground shadow-md shadow-primary/30'
                      : 'border border-border/60 text-foreground hover:bg-muted/50'
                  }`}
                >
                  {showComparison ? 'Split View' : 'Before/After'}
                </button>
              )}
            </div>

            {/* Preview Content */}
            {!originalImage ? (
              <div className="rounded-2xl border border-border/40 bg-muted/30 aspect-video flex flex-col items-center justify-center space-y-3">
                <Image className="w-12 h-12 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">
                  Upload an image to get started
                </p>
              </div>
            ) : !processedImage ? (
              <div className="rounded-2xl border border-border/40 bg-muted/30 aspect-video flex flex-col items-center justify-center space-y-3">
                <Image className="w-12 h-12 text-muted-foreground/40" />
                <p className="text-sm text-muted-foreground">
                  Click "Remove Background" to process
                </p>
              </div>
            ) : showComparison ? (
              // Split View Comparison with Slider
              <div
                ref={comparisonContainerRef}
                onMouseMove={handleSliderMouseMove}
                onTouchMove={handleSliderTouchMove}
                className="relative rounded-2xl border border-border/60 overflow-hidden bg-muted/20 cursor-ew-resize"
                style={{ aspectRatio: '16/9' }}
              >
                {/* Original Image */}
                <div className="absolute inset-0">
                  <img
                    src={originalImage?.src || ''}
                    alt="Original"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3 bg-black/60 text-white text-xs font-semibold px-3 py-1.5 rounded-lg backdrop-blur">
                    Original
                  </div>
                </div>

                {/* Processed Image */}
                <div
                  className="absolute inset-0"
                  style={{
                    width: `${sliderPosition}%`,
                    overflow: 'hidden',
                    backgroundColor:
                      backgroundConfig.type === 'transparent'
                        ? '#f0f0f0'
                        : 'transparent',
                  }}
                >
                  <img
                    src={finalImage || ''}
                    alt="Result"
                    className="w-full h-full object-cover"
                    style={{
                      width: `${comparisonContainerRef.current?.offsetWidth || 100}px`,
                    }}
                  />
                  <div className="absolute top-3 right-3 bg-black/60 text-white text-xs font-semibold px-3 py-1.5 rounded-lg backdrop-blur">
                    Result
                  </div>
                </div>

                {/* Slider Handle */}
                <div
                  className="absolute top-0 bottom-0 w-1 bg-white shadow-lg"
                  style={{ left: `${sliderPosition}%` }}
                >
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full shadow-lg flex items-center justify-center">
                    <div className="flex gap-1">
                      <div className="w-0.5 h-4 bg-muted-foreground/40"></div>
                      <div className="w-0.5 h-4 bg-muted-foreground/40"></div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              // Grid View
              <div className="grid grid-cols-2 gap-4">
                {/* Original */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Original
                  </p>
                  <div
                    className="rounded-xl border border-border/60 overflow-hidden bg-muted/20"
                    style={{
                      aspectRatio: '1',
                    }}
                  >
                    <img
                      src={originalImage?.src || ''}
                      alt="Original"
                      className="w-full h-full object-cover"
                      style={{
                        transform: `scale(${zoom / 100})`,
                        transformOrigin: 'center',
                      }}
                    />
                  </div>
                </div>

                {/* Result */}
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Result
                  </p>
                  <div
                    className="rounded-xl border border-border/60 overflow-hidden"
                    style={{
                      aspectRatio: '1',
                      backgroundColor:
                        backgroundConfig.type === 'transparent'
                          ? '#f0f0f0'
                          : 'transparent',
                    }}
                  >
                    <img
                      src={finalImage || ''}
                      alt="Result"
                      className="w-full h-full object-cover"
                      style={{
                        transform: `scale(${zoom / 100})`,
                        transformOrigin: 'center',
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Zoom Controls */}
            {processedImage && (
              <div className="flex items-center justify-center gap-3 pt-4">
                <button
                  onClick={() => setZoom(Math.max(50, zoom - 25))}
                  className="px-3 py-2 rounded-lg border border-border/60 text-foreground hover:bg-muted/50 transition text-sm font-medium"
                >
                  {'-'}
                </button>
                <span className="text-xs font-medium text-muted-foreground min-w-12 text-center">
                  {zoom}%
                </span>
                <button
                  onClick={() => setZoom(Math.min(200, zoom + 25))}
                  className="px-3 py-2 rounded-lg border border-border/60 text-foreground hover:bg-muted/50 transition text-sm font-medium"
                >
                  {'+'}
                </button>
              </div>
            )}
          </div>

          {/* CTA Section */}
          {processedImage && (
            <div className="rounded-2xl bg-gradient-to-r from-primary/10 to-blue-500/10 border border-primary/20 p-6 text-center mt-6 animate-fadeInUp">
              <h3 className="text-base font-bold text-foreground mb-2">
                Need batch processing?
              </h3>
              <p className="text-sm text-muted-foreground">
                Try our AI Video Analyzer for more advanced features {"{→}"}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Info Section */}
      <div className="rounded-2xl border border-border/60 bg-gradient-to-b from-card/50 to-card/30 p-6 space-y-4">
        <h3 className="text-sm font-semibold text-foreground">How it works</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <span className="text-sm font-bold text-primary">1</span>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Upload</p>
              <p className="text-xs text-muted-foreground mt-1">
                Choose an image from your device
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <span className="text-sm font-bold text-primary">2</span>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Process</p>
              <p className="text-xs text-muted-foreground mt-1">
                AI removes background in seconds
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <span className="text-sm font-bold text-primary">3</span>
            </div>
            <div>
              <p className="text-sm font-medium text-foreground">Download</p>
              <p className="text-xs text-muted-foreground mt-1">
                Get your result as PNG with transparency
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BackgroundRemover;