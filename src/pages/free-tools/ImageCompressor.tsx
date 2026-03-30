import { useState, useRef, useCallback, useMemo } from 'react';
import { Download, X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';

interface CompressedImage {
  file: File;
  originalSize: number;
  compressedSize: number;
  blob: Blob;
  compression: number;
  previewUrl?: string;
  compressedPreviewUrl?: string;
  width?: number;
  height?: number;
  compressedWidth?: number;
  compressedHeight?: number;
}

interface DimensionConfig {
  width: number;
  height: number;
  lockAspectRatio: boolean;
  originalAspectRatio: number;
}

type QualityPreset = 'web' | 'social' | 'print' | 'custom';
type CompressionMode = 'quality' | 'fileSize';

const ImageCompressor = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<CompressedImage[]>([]);
  const [quality, setQuality] = useState(75);
  const [format, setFormat] = useState<'jpeg' | 'png' | 'webp' | 'avif'>('jpeg');
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionMode, setCompressionMode] = useState<CompressionMode>('quality');
  const [targetFileSize, setTargetFileSize] = useState<number>(500); // in KB
  const [qualityPreset, setQualityPreset] = useState<QualityPreset>('custom');
  const [dimensionConfig, setDimensionConfig] = useState<DimensionConfig>({
    width: 1920,
    height: 1080,
    lockAspectRatio: true,
    originalAspectRatio: 16 / 9,
  });
  const [showDimensionControls, setShowDimensionControls] = useState(false);
  const [compressingIndex, setCompressingIndex] = useState<number | null>(null);
  const [sliderPosition, setSliderPosition] = useState<Record<number, number>>({});
  const [errors, setErrors] = useState<string[]>([]);

  const qualityPresets = useMemo(() => ({
    web: 75,
    social: 85,
    print: 95,
  }), []);

  const handleQualityPresetChange = useCallback((preset: QualityPreset) => {
    setQualityPreset(preset);
    if (preset !== 'custom') {
      setQuality(qualityPresets[preset]);
    }
  }, [qualityPresets]);

  const getImageDimensions = useCallback((file: File): Promise<{ width: number; height: number }> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          resolve({ width: img.width, height: img.height });
        };
        img.onerror = () => {
          reject(new Error('Failed to load image dimensions'));
        };
        img.src = e.target?.result as string;
      };
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const compressImage = useCallback(
    async (
      file: File,
      q: number,
      fmt: string,
      resizeWidth?: number,
      resizeHeight?: number
    ): Promise<{ blob: Blob; width: number; height: number }> => {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const img = new Image();
          img.onload = () => {
            try {
              const canvas = document.createElement('canvas');
              let width = img.width;
              let height = img.height;

              // Apply resize if specified
              if (resizeWidth && resizeHeight) {
                width = resizeWidth;
                height = resizeHeight;
              }

              canvas.width = width;
              canvas.height = height;
              const ctx = canvas.getContext('2d');
              if (!ctx) {
                reject(new Error('Failed to get canvas context'));
                return;
              }

              ctx.drawImage(img, 0, 0, width, height);
              canvas.toBlob(
                (blob) => {
                  if (!blob) {
                    reject(new Error('Failed to compress image'));
                    return;
                  }
                  resolve({ blob, width, height });
                },
                `image/${fmt}`,
                q / 100
              );
            } catch (error) {
              reject(error);
            }
          };
          img.onerror = () => {
            reject(new Error('Failed to load image'));
          };
          img.src = e.target?.result as string;
        };
        reader.onerror = () => {
          reject(new Error('Failed to read file'));
        };
        reader.readAsDataURL(file);
      });
    },
    []
  );

  const findOptimalQuality = useCallback(
    async (
      file: File,
      targetSizeKB: number,
      fmt: string,
      resizeWidth?: number,
      resizeHeight?: number
    ): Promise<{ blob: Blob; quality: number; width: number; height: number }> => {
      let low = 10;
      let high = 100;
      let bestBlob: Blob | null = null;
      let bestQuality = 75;
      let bestWidth = 0;
      let bestHeight = 0;

      for (let i = 0; i < 5; i++) {
        const mid = Math.floor((low + high) / 2);
        const { blob, width, height } = await compressImage(file, mid, fmt, resizeWidth, resizeHeight);

        if (blob.size <= targetSizeKB * 1024) {
          bestBlob = blob;
          bestQuality = mid;
          bestWidth = width;
          bestHeight = height;
          low = mid + 1;
        } else {
          high = mid - 1;
        }
      }

      if (!bestBlob) {
        const { blob, width, height } = await compressImage(file, 10, fmt, resizeWidth, resizeHeight);
        bestBlob = blob;
        bestWidth = width;
        bestHeight = height;
      }

      return { blob: bestBlob, quality: bestQuality, width: bestWidth, height: bestHeight };
    },
    [compressImage]
  );

  const createPreviewUrl = useCallback((blob: Blob): string => {
    return URL.createObjectURL(blob);
  }, []);

  const revokePreviewUrl = useCallback((url: string) => {
    if (url) {
      URL.revokeObjectURL(url);
    }
  }, []);

  const handleImageUpload = useCallback(
    async (files: FileList | null) => {
      if (!files) return;

      const newErrors: string[] = [];
      setIsCompressing(true);
      const newImages: CompressedImage[] = [];

      for (let i = 0; i < Math.min(files.length, 10); i++) {
        try {
          setCompressingIndex(i);
          const file = files[i];

          // Validate file type
          if (!file.type.startsWith('image/')) {
            newErrors.push(`${file.name}: Not an image file`);
            continue;
          }

          const { width: origWidth, height: origHeight } = await getImageDimensions(file);
          const previewUrl = createPreviewUrl(file);

          let compressedBlob: Blob;
          let compressedWidth: number;
          let compressedHeight: number;
          let actualQuality = quality;

          if (compressionMode === 'fileSize') {
            const result = await findOptimalQuality(
              file,
              targetFileSize,
              format,
              showDimensionControls ? dimensionConfig.width : undefined,
              showDimensionControls ? dimensionConfig.height : undefined
            );
            compressedBlob = result.blob;
            actualQuality = result.quality;
            compressedWidth = result.width;
            compressedHeight = result.height;
          } else {
            const result = await compressImage(
              file,
              quality,
              format,
              showDimensionControls ? dimensionConfig.width : undefined,
              showDimensionControls ? dimensionConfig.height : undefined
            );
            compressedBlob = result.blob;
            compressedWidth = result.width;
            compressedHeight = result.height;
          }

          const compression = ((1 - compressedBlob.size / file.size) * 100).toFixed(1);
          const compressedPreviewUrl = createPreviewUrl(compressedBlob);

          newImages.push({
            file,
            originalSize: file.size,
            compressedSize: compressedBlob.size,
            blob: compressedBlob,
            compression: parseFloat(compression),
            previewUrl,
            compressedPreviewUrl,
            width: origWidth,
            height: origHeight,
            compressedWidth,
            compressedHeight,
          });
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : 'Unknown error';
          newErrors.push(`${files[i].name}: ${errorMessage}`);
        }
      }

      setErrors(newErrors);
      setImages([...images, ...newImages]);
      setIsCompressing(false);
      setCompressingIndex(null);
    },
    [
      images,
      quality,
      format,
      compressionMode,
      targetFileSize,
      compressImage,
      getImageDimensions,
      createPreviewUrl,
      findOptimalQuality,
      dimensionConfig,
      showDimensionControls,
    ]
  );

  const handleRecompress = useCallback(async () => {
    if (images.length === 0) return;
    setIsCompressing(true);

    const recompressed: CompressedImage[] = [];

    for (let index = 0; index < images.length; index++) {
      try {
        setCompressingIndex(index);
        const img = images[index];

        // Revoke old preview URLs
        if (img.compressedPreviewUrl) {
          revokePreviewUrl(img.compressedPreviewUrl);
        }

        let compressedBlob: Blob;
        let compressedWidth: number;
        let compressedHeight: number;

        if (compressionMode === 'fileSize') {
          const result = await findOptimalQuality(
            img.file,
            targetFileSize,
            format,
            showDimensionControls ? dimensionConfig.width : undefined,
            showDimensionControls ? dimensionConfig.height : undefined
          );
          compressedBlob = result.blob;
          compressedWidth = result.width;
          compressedHeight = result.height;
        } else {
          const result = await compressImage(
            img.file,
            quality,
            format,
            showDimensionControls ? dimensionConfig.width : undefined,
            showDimensionControls ? dimensionConfig.height : undefined
          );
          compressedBlob = result.blob;
          compressedWidth = result.width;
          compressedHeight = result.height;
        }

        const compression = ((1 - compressedBlob.size / img.file.size) * 100).toFixed(1);
        const compressedPreviewUrl = createPreviewUrl(compressedBlob);

        recompressed.push({
          ...img,
          compressedSize: compressedBlob.size,
          blob: compressedBlob,
          compression: parseFloat(compression),
          compressedPreviewUrl,
          compressedWidth,
          compressedHeight,
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setErrors((prev) => [...prev, `${images[index].file.name}: ${errorMessage}`]);
      }
    }

    setImages(recompressed);
    setIsCompressing(false);
    setCompressingIndex(null);
  }, [
    images,
    quality,
    format,
    compressionMode,
    targetFileSize,
    compressImage,
    createPreviewUrl,
    revokePreviewUrl,
    findOptimalQuality,
    dimensionConfig,
    showDimensionControls,
  ]);

  const downloadImage = useCallback(
    (img: CompressedImage) => {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(img.blob);
      const nameWithoutExt = img.file.name.split('.')[0];
      link.download = `${nameWithoutExt}-compressed.${format}`;
      link.click();
      URL.revokeObjectURL(link.href);
    },
    [format]
  );

  const downloadAll = useCallback(async () => {
    if (images.length === 0) return;

    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      const link = document.createElement('a');
      link.href = URL.createObjectURL(img.blob);
      const nameWithoutExt = img.file.name.split('.')[0];
      link.download = `${nameWithoutExt}-compressed.${format}`;
      link.click();
      URL.revokeObjectURL(link.href);

      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }, [images, format]);

  const removeImage = useCallback(
    (index: number) => {
      const imgToRemove = images[index];
      if (imgToRemove.previewUrl) {
        revokePreviewUrl(imgToRemove.previewUrl);
      }
      if (imgToRemove.compressedPreviewUrl) {
        revokePreviewUrl(imgToRemove.compressedPreviewUrl);
      }
      setImages(images.filter((_, i) => i !== index));
    },
    [images, revokePreviewUrl]
  );

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const totalOriginal = images.reduce((sum, img) => sum + img.originalSize, 0);
  const totalCompressed = images.reduce((sum, img) => sum + img.compressedSize, 0);
  const totalSaved = totalOriginal - totalCompressed;
  const avgCompression = images.length > 0
    ? (images.reduce((sum, img) => sum + img.compression, 0) / images.length).toFixed(1)
    : 0;

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleImageUpload(e.dataTransfer.files);
  };

  const handleDimensionChange = (field: 'width' | 'height', value: number) => {
    setDimensionConfig((prev) => {
      const newConfig = { ...prev, [field]: value };
      if (prev.lockAspectRatio && field === 'width') {
        newConfig.height = Math.round(value / prev.originalAspectRatio);
      } else if (prev.lockAspectRatio && field === 'height') {
        newConfig.width = Math.round(value * prev.originalAspectRatio);
      }
      return newConfig;
    });
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Left Control Panel */}
        <div className="lg:col-span-1 space-y-4">
          {/* Upload Section */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Upload Images</h3>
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
              <p className="text-sm font-medium text-foreground">Drop images here or click</p>
              <p className="text-xs text-muted-foreground mt-1">Up to 10 images</p>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleImageUpload(e.target.files)}
              className="hidden"
            />
          </div>

          {/* Compression Mode */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Mode</h3>
            <div className="space-y-2">
              {(['quality', 'fileSize'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => setCompressionMode(mode)}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-medium transition border ${
                    compressionMode === mode
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border/60 bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  {mode === 'quality' ? 'Quality' : 'File Size Target'}
                </button>
              ))}
            </div>
          </div>

          {/* Quality or File Size Controls */}
          {compressionMode === 'quality' ? (
            <>
              {/* Quality Presets */}
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3">Presets</h3>
                <div className="space-y-2">
                  {(['web', 'social', 'print', 'custom'] as const).map((preset) => (
                    <button
                      key={preset}
                      onClick={() => handleQualityPresetChange(preset)}
                      className={`w-full rounded-xl px-3 py-2 text-xs font-medium transition border ${
                        qualityPreset === preset
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-border/60 bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      {preset.charAt(0).toUpperCase() + preset.slice(1)}
                      {preset !== 'custom' && ` (${qualityPresets[preset as keyof typeof qualityPresets]}%)`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quality Slider */}
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3">Quality</h3>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={quality}
                  onChange={(e) => {
                    setQuality(Number(e.target.value));
                    setQualityPreset('custom');
                  }}
                  className="w-full accent-primary"
                />
                <p className="text-sm font-semibold text-foreground text-center mt-2">{quality}%</p>
              </div>
            </>
          ) : (
            /* File Size Target */
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Target Size (KB)</h3>
              <input
                type="number"
                min="10"
                max="5000"
                value={targetFileSize}
                onChange={(e) => setTargetFileSize(Math.max(10, Number(e.target.value)))}
                className="w-full rounded-lg border border-border/60 bg-muted/50 px-3 py-2 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <p className="text-xs text-muted-foreground mt-2">Auto-adjust quality to meet target</p>
            </div>
          )}

          {/* Format Selection */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Format</h3>
            <div className="space-y-2">
              {(['jpeg', 'png', 'webp', 'avif'] as const).map((fmt) => (
                <button
                  key={fmt}
                  onClick={() => setFormat(fmt)}
                  className={`w-full rounded-xl px-3 py-2 text-xs font-medium transition border ${
                    format === fmt
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border/60 bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  {fmt.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Dimension Controls */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <button
              onClick={() => setShowDimensionControls(!showDimensionControls)}
              className="w-full text-left text-sm font-semibold text-foreground hover:text-primary transition"
            >
              {showDimensionControls ? '- Resize' : '+ Resize'}
            </button>
            {showDimensionControls && (
              <div className="mt-3 space-y-3">
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Width</label>
                  <input
                    type="number"
                    value={dimensionConfig.width}
                    onChange={(e) => handleDimensionChange('width', Number(e.target.value))}
                    className="w-full mt-1 rounded-lg border border-border/60 bg-muted/50 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground">Height</label>
                  <input
                    type="number"
                    value={dimensionConfig.height}
                    onChange={(e) => handleDimensionChange('height', Number(e.target.value))}
                    className="w-full mt-1 rounded-lg border border-border/60 bg-muted/50 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>
                <button
                  onClick={() =>
                    setDimensionConfig((prev) => ({
                      ...prev,
                      lockAspectRatio: !prev.lockAspectRatio,
                    }))
                  }
                  className={`w-full rounded-lg px-3 py-2 text-xs font-medium transition border ${
                    dimensionConfig.lockAspectRatio
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border/60 bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  {dimensionConfig.lockAspectRatio ? 'Lock' : 'Unlock'} Aspect Ratio
                </button>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          {images.length > 0 && (
            <div className="space-y-2">
              <button
                onClick={handleRecompress}
                disabled={isCompressing}
                className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCompressing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Compressing...
                  </>
                ) : (
                  'Recompress All'
                )}
              </button>

              <button
                onClick={downloadAll}
                className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition"
              >
                <Download className="w-4 h-4" />
                Download All
              </button>
            </div>
          )}
        </div>

        {/* Right Preview Area */}
        <div className="lg:col-span-3 space-y-4">
          {/* Error Messages */}
          {errors.length > 0 && (
            <div className="rounded-2xl border border-red-500/20 bg-red-50/50 p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-red-900 mb-2">Compression Errors</p>
                  <ul className="space-y-1">
                    {errors.map((error, idx) => (
                      <li key={idx} className="text-xs text-red-800">
                        {error}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Progress Indicator */}
          {isCompressing && compressingIndex !== null && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <div className="flex items-center justify-between mb-3">
                <p className="text-sm font-semibold text-foreground">
                  Processing Image {compressingIndex + 1} of {images.length}
                </p>
                <Loader2 className="w-4 h-4 text-primary animate-spin" />
              </div>
              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className="bg-primary h-2 rounded-full transition-all duration-300"
                  style={{ width: `${((compressingIndex + 1) / images.length) * 100}%` }}
                />
              </div>
            </div>
          )}

          {images.length === 0 ? (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-12 text-center">
              <svg
                className="w-12 h-12 text-muted-foreground mx-auto mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
              <p className="text-muted-foreground">Upload images to compress</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Summary Card */}
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
                <h3 className="text-sm font-semibold text-foreground mb-4">Batch Statistics</h3>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-xl border border-border/40 bg-muted/30 p-4">
                    <p className="text-xs font-medium text-muted-foreground">Images</p>
                    <p className="text-lg font-bold text-foreground">{images.length}</p>
                  </div>
                  <div className="rounded-xl border border-border/40 bg-muted/30 p-4">
                    <p className="text-xs font-medium text-muted-foreground">Original Size</p>
                    <p className="text-lg font-bold text-foreground">{formatBytes(totalOriginal)}</p>
                  </div>
                  <div className="rounded-xl border border-border/40 bg-muted/30 p-4">
                    <p className="text-xs font-medium text-muted-foreground">Compressed</p>
                    <p className="text-lg font-bold text-foreground">{formatBytes(totalCompressed)}</p>
                  </div>
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
                    <p className="text-xs font-medium text-muted-foreground">Avg Savings</p>
                    <p className="text-lg font-bold text-primary">{avgCompression}%</p>
                  </div>
                </div>
                <div className="mt-4 p-4 rounded-xl border border-primary/20 bg-primary/5">
                  <p className="text-xs font-medium text-muted-foreground mb-1">Total Saved</p>
                  <p className="text-xl font-bold text-primary">
                    {formatBytes(totalSaved)}{' '}
                    <span className="text-sm">
                      ({totalOriginal > 0 ? ((totalSaved / totalOriginal) * 100).toFixed(1) : 0}%)
                    </span>
                  </p>
                </div>
              </div>

              {/* Images List */}
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">Compressed Images</h3>
                <div className="space-y-4">
                  {images.map((img, index) => (
                    <div key={index} className="rounded-xl border border-border/40 bg-muted/20 p-4">
                      {/* Image Info Header */}
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="text-sm font-semibold text-foreground truncate">{img.file.name}</p>
                            <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {img.width} x {img.height}px
                          </p>
                        </div>
                      </div>

                      {/* Before/After Comparison Slider */}
                      {img.previewUrl && img.compressedPreviewUrl && (
                        <div className="mb-4 rounded-lg overflow-hidden border border-border/40 bg-muted">
                          <div className="relative w-full bg-gray-200" style={{ paddingBottom: '56.25%' }}>
                            <img
                              src={img.previewUrl}
                              alt="Original"
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                            <div
                              className="absolute inset-0 overflow-hidden"
                              style={{ width: `${sliderPosition[index] || 50}%` }}
                            >
                              <img
                                src={img.compressedPreviewUrl}
                                alt="Compressed"
                                className="absolute inset-0 w-full h-full object-cover"
                              />
                            </div>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={sliderPosition[index] || 50}
                              onChange={(e) =>
                                setSliderPosition((prev) => ({
                                  ...prev,
                                  [index]: Number(e.target.value),
                                }))
                              }
                              className="absolute inset-y-0 left-0 w-full h-full opacity-0 cursor-col-resize z-10"
                            />
                            <div
                              className="absolute inset-y-0 w-1 bg-white shadow-lg pointer-events-none"
                              style={{ left: `${sliderPosition[index] || 50}%`, transform: 'translateX(-50%)' }}
                            />
                          </div>
                          <p className="text-xs text-muted-foreground p-2 text-center">Drag slider to compare</p>
                        </div>
                      )}

                      {/* Compression Stats */}
                      <div className="grid grid-cols-3 gap-3 mb-4">
                        <div className="rounded-lg border border-border/40 bg-muted/50 p-3 text-center">
                          <p className="text-xs text-muted-foreground">Original</p>
                          <p className="text-sm font-semibold text-foreground">{formatBytes(img.originalSize)}</p>
                        </div>
                        <div className="rounded-lg border border-border/40 bg-muted/50 p-3 text-center">
                          <p className="text-xs text-muted-foreground">Compressed</p>
                          <p className="text-sm font-semibold text-foreground">{formatBytes(img.compressedSize)}</p>
                        </div>
                        <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 text-center">
                          <p className="text-xs text-muted-foreground">Reduction</p>
                          <p className="text-sm font-bold text-primary">-{img.compression}%</p>
                        </div>
                      </div>

                      {/* Dimension Info */}
                      {img.compressedWidth && img.compressedHeight && (
                        <div className="mb-4 text-xs text-muted-foreground text-center">
                          {img.width} x {img.height}px → {img.compressedWidth} x {img.compressedHeight}px
                        </div>
                      )}

                      {/* Action Buttons */}
                      <div className="flex gap-2">
                        <button
                          onClick={() => downloadImage(img)}
                          className="flex-1 rounded-lg border border-primary/60 bg-primary/10 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/20 transition"
                        >
                          <Download className="w-3 h-3 inline mr-1" />
                          Download
                        </button>
                        <button
                          onClick={() => removeImage(index)}
                          className="flex-1 rounded-lg border border-border/60 bg-muted text-muted-foreground px-3 py-2 text-xs font-medium hover:bg-muted/80 transition"
                        >
                          <X className="w-3 h-3 inline mr-1" />
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* CTA */}
      {images.length > 0 && (
        <div className="rounded-2xl border border-primary/20 bg-primary/5 shadow-sm p-6 text-center">
          <h3 className="text-base font-bold text-foreground mb-1">Need more features?</h3>
          <p className="text-sm text-muted-foreground">Try batch processing with our AI tools</p>
        </div>
      )}
    </div>
  );
};

export default ImageCompressor;