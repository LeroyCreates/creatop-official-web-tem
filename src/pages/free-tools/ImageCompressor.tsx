import { useState, useRef, useCallback, useMemo } from 'react';
import imageCompression from 'browser-image-compression';
import { Download, X, Loader2, AlertCircle, CheckCircle2 } from 'lucide-react';
import FreeToolHero from '@/components/FreeToolHero';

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
  progress?: number;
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
  const [format, setFormat] = useState<'jpeg' | 'png' | 'webp' | 'avif'>('webp');
  const [isCompressing, setIsCompressing] = useState(false);
  const [compressionMode, setCompressionMode] = useState<CompressionMode>('quality');
  const [targetFileSize, setTargetFileSize] = useState<number>(500);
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
  const [imageProgress, setImageProgress] = useState<Record<number, number>>({});

  const qualityPresets = useMemo(() => ({
    web: 70,
    social: 80,
    print: 90,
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
      imgIndex: number,
      resizeWidth?: number,
      resizeHeight?: number
    ): Promise<{ blob: Blob; width: number; height: number }> => {
      try {
        // Map format to MIME type
        const mimeTypeMap: Record<string, string> = {
          'jpeg': 'image/jpeg',
          'png': 'image/png',
          'webp': 'image/webp',
          'avif': 'image/avif',
        };

        const mimeType = mimeTypeMap[fmt] || 'image/webp';
        const maxSizeMB = 50; // Allow large intermediate files
        const maxWidthOrHeight = resizeWidth || 4096;
        const maxHeightValue = resizeHeight || 4096;

        // Create compression options with progress callback
        const options = {
          maxSizeMB,
          maxWidthOrHeight,
          maxHeight: maxHeightValue,
          maxWidth: maxWidthOrHeight,
          useWebWorker: true,
          fileType: mimeType,
          initialQuality: q / 100,
          alwaysKeepResolution: false,
          exifOrientation: true,
          onProgress: (progress: number) => {
            setImageProgress((prev) => ({
              ...prev,
              [imgIndex]: Math.round(progress * 100),
            }));
          },
        };

        // Compress using browser-image-compression
        const compressedBlob = await imageCompression(file, options);

        // Get dimensions of compressed image
        const dimensions = await getImageDimensions(compressedBlob as unknown as File);

        setImageProgress((prev) => ({
          ...prev,
          [imgIndex]: 100,
        }));

        return {
          blob: compressedBlob,
          width: dimensions.width,
          height: dimensions.height,
        };
      } catch (error) {
        throw error;
      }
    },
    [getImageDimensions]
  );

  const findOptimalQuality = useCallback(
    async (
      file: File,
      targetSizeKB: number,
      fmt: string,
      imgIndex: number,
      resizeWidth?: number,
      resizeHeight?: number
    ): Promise<{ blob: Blob; quality: number; width: number; height: number }> => {
      let low = 10;
      let high = 100;
      let bestBlob: Blob | null = null;
      let bestQuality = 75;
      let bestWidth = 0;
      let bestHeight = 0;

      // Binary search for optimal quality
      for (let i = 0; i < 6; i++) {
        const mid = Math.floor((low + high) / 2);
        const { blob, width, height } = await compressImage(
          file,
          mid,
          fmt,
          imgIndex,
          resizeWidth,
          resizeHeight
        );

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
        const { blob, width, height } = await compressImage(
          file,
          10,
          fmt,
          imgIndex,
          resizeWidth,
          resizeHeight
        );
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
              i,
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
              i,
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
            progress: 100,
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
      setImageProgress({});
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
            index,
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
            index,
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
          progress: 100,
        });
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setErrors((prev) => [...prev, `${images[index].file.name}: ${errorMessage}`]);
      }
    }

    setImages(recompressed);
    setIsCompressing(false);
    setCompressingIndex(null);
    setImageProgress({});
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
    <>
      <style>{`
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

        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes progressStripe {
          0% {
            background-position: 0 0;
          }
          100% {
            background-position: 40px 0;
          }
        }

        @keyframes compressionPulse {
          0%, 100% {
            box-shadow: 0 0 0 0 rgba(124, 58, 237, 0.2);
          }
          50% {
            box-shadow: 0 0 0 8px rgba(124, 58, 237, 0);
          }
        }

        @keyframes slideInLeft {
          from {
            opacity: 0;
            transform: translateX(-20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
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

        @keyframes numberCount {
          from {
            opacity: 0.5;
          }
          to {
            opacity: 1;
          }
        }

        .animate-fadeInUp {
          animation: fadeInUp 0.5s ease-out forwards;
        }

        .animate-scaleIn {
          animation: scaleIn 0.4s ease-out forwards;
        }

        .animate-slideInLeft {
          animation: slideInLeft 0.5s ease-out forwards;
        }

        .animate-slideInRight {
          animation: slideInRight 0.5s ease-out forwards;
        }

        .upload-zone-hover {
          border-color: var(--primary-rgb, rgb(124, 58, 237)) !important;
          border-style: solid !important;
          background-color: rgb(124, 58, 237) !important;
          background-color: rgba(124, 58, 237, 0.05) !important;
        }

        .preset-btn {
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .preset-btn:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(124, 58, 237, 0.15);
        }

        .preset-btn.active {
          background: linear-gradient(135deg, rgb(124, 58, 237), rgb(147, 51, 234));
          box-shadow: 0 8px 24px rgba(124, 58, 237, 0.25);
          transform: translateY(-2px);
        }

        .quality-slider {
          appearance: none;
          width: 100%;
          height: 6px;
          border-radius: 3px;
          background: linear-gradient(to right, rgb(219, 234, 254), rgb(124, 58, 237), rgb(88, 28, 200));
          outline: none;
        }

        .quality-slider::-webkit-slider-thumb {
          appearance: none;
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: linear-gradient(135deg, rgb(124, 58, 237), rgb(147, 51, 234));
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(124, 58, 237, 0.4);
          transition: all 0.2s ease;
        }

        .quality-slider::-webkit-slider-thumb:hover {
          width: 22px;
          height: 22px;
          box-shadow: 0 4px 16px rgba(124, 58, 237, 0.5);
        }

        .quality-slider::-moz-range-thumb {
          width: 18px;
          height: 18px;
          border-radius: 50%;
          background: linear-gradient(135deg, rgb(124, 58, 237), rgb(147, 51, 234));
          cursor: pointer;
          box-shadow: 0 2px 8px rgba(124, 58, 237, 0.4);
          border: none;
          transition: all 0.2s ease;
        }

        .quality-slider::-moz-range-thumb:hover {
          width: 22px;
          height: 22px;
          box-shadow: 0 4px 16px rgba(124, 58, 237, 0.5);
        }

        .download-btn {
          background: linear-gradient(135deg, rgb(124, 58, 237), rgb(147, 51, 234));
          transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
          position: relative;
          overflow: hidden;
        }

        .download-btn:hover:not(:disabled) {
          box-shadow: 0 20px 40px rgba(124, 58, 237, 0.3);
          transform: scale(1.02);
        }

        .download-btn:active:not(:disabled) {
          transform: scale(0.98);
        }

        .image-card {
          animation: fadeInUp 0.5s ease-out;
          transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .image-card:hover {
          box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
          transform: translateY(-4px);
        }

        .stats-card {
          background: linear-gradient(135deg, rgba(124, 58, 237, 0.05), rgba(147, 51, 234, 0.02));
          border: 1px solid rgba(124, 58, 237, 0.15);
          animation: fadeInUp 0.5s ease-out;
        }

        .slider-container {
          position: relative;
          overflow: hidden;
          border-radius: 0.75rem;
          cursor: col-resize;
        }

        .slider-divider {
          position: absolute;
          inset-y: 0;
          width: 3px;
          background: white;
          box-shadow: 0 0 12px rgba(0, 0, 0, 0.3);
          pointer-events: none;
          z-index: 20;
        }

        .slider-label {
          position: absolute;
          top: 12px;
          padding: 4px 12px;
          border-radius: 6px;
          background: rgba(0, 0, 0, 0.5);
          color: white;
          font-size: 12px;
          font-weight: 600;
          backdrop-filter: blur(4px);
          z-index: 30;
        }

        .progress-bar-animated {
          background: linear-gradient(90deg,
            rgb(124, 58, 237) 0%,
            rgb(147, 51, 234) 50%,
            rgb(124, 58, 237) 100%);
          background-size: 200% 100%;
          animation: progressStripe 2s ease-in-out infinite;
        }

        .stat-number {
          font-variant-numeric: tabular-nums;
        }

        .error-banner {
          background: linear-gradient(135deg, rgba(239, 68, 68, 0.05), rgba(220, 38, 38, 0.02));
          border: 1px solid rgba(239, 68, 68, 0.2);
          animation: slideInDown 0.3s ease-out;
        }

        @keyframes slideInDown {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .stagger-item {
          animation: fadeInUp 0.5s ease-out;
        }

        .stagger-item:nth-child(1) { animation-delay: 0ms; }
        .stagger-item:nth-child(2) { animation-delay: 100ms; }
        .stagger-item:nth-child(3) { animation-delay: 200ms; }
        .stagger-item:nth-child(4) { animation-delay: 300ms; }
        .stagger-item:nth-child(n+5) { animation-delay: 400ms; }

        .badge-saved {
          background: linear-gradient(135deg, rgba(34, 197, 94, 0.1), rgba(22, 163, 74, 0.05));
          border: 1px solid rgba(34, 197, 94, 0.3);
          color: rgb(22, 163, 74);
        }

        .per-image-progress {
          font-size: 11px;
          font-weight: 600;
          color: rgb(124, 58, 237);
          margin-top: 6px;
        }
      `}</style>

      <div className="space-y-4">
        <FreeToolHero toolId="image-compressor" />
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          {/* Left Control Panel */}
          <div className="lg:col-span-1 space-y-4 animate-slideInLeft">
            {/* Upload Section */}
            <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 shadow-md p-5 backdrop-blur">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <div className="w-1 h-1 rounded-full bg-primary"></div>
                Upload Images
              </h3>
              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="rounded-2xl border-2 border-dashed border-border/40 bg-gradient-to-b from-muted/10 to-muted/20 p-6 text-center hover:border-primary/40 hover:from-primary/5 hover:to-primary/10 transition-all duration-300 cursor-pointer group"
              >
                <div className="text-muted-foreground mb-2 text-sm group-hover:text-primary/60 transition-colors duration-300">
                  <svg className="w-8 h-8 mx-auto mb-2 group-hover:scale-110 transition-transform duration-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                </div>
                <p className="text-sm font-medium text-foreground">Drop images here</p>
                <p className="text-xs text-muted-foreground mt-1">PNG, JPG, WebP • Up to 10 files</p>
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
            <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 shadow-md p-5 backdrop-blur">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <div className="w-1 h-1 rounded-full bg-primary"></div>
                Mode
              </h3>
              <div className="space-y-2">
                {(['quality', 'fileSize'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setCompressionMode(mode)}
                    className={`preset-btn w-full rounded-lg px-3 py-2 text-xs font-medium transition border ${
                      compressionMode === mode
                        ? 'active border-primary bg-primary/10 text-primary'
                        : 'border-border/40 bg-muted/40 text-muted-foreground hover:bg-muted/60'
                    }`}
                  >
                    {mode === 'quality' ? 'Quality Mode' : 'File Size Target'}
                  </button>
                ))}
              </div>
            </div>

            {/* Quality or File Size Controls */}
            {compressionMode === 'quality' ? (
              <>
                {/* Quality Presets */}
                <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 shadow-md p-5 backdrop-blur">
                  <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-primary"></div>
                    Presets
                  </h3>
                  <div className="space-y-2">
                    {(['web', 'social', 'print', 'custom'] as const).map((preset) => (
                      <button
                        key={preset}
                        onClick={() => handleQualityPresetChange(preset)}
                        className={`preset-btn w-full rounded-lg px-3 py-2 text-xs font-medium transition border ${
                          qualityPreset === preset
                            ? 'active border-primary bg-primary/10 text-primary'
                            : 'border-border/40 bg-muted/40 text-muted-foreground hover:bg-muted/60'
                        }`}
                      >
                        {preset.charAt(0).toUpperCase() + preset.slice(1)}
                        {preset !== 'custom' && ` (${qualityPresets[preset as keyof typeof qualityPresets]}%)`}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quality Slider */}
                <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 shadow-md p-5 backdrop-blur">
                  <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                    <div className="w-1 h-1 rounded-full bg-primary"></div>
                    Quality
                  </h3>
                  <div className="space-y-4">
                    <input
                      type="range"
                      min="10"
                      max="100"
                      value={quality}
                      onChange={(e) => {
                        setQuality(Number(e.target.value));
                        setQualityPreset('custom');
                      }}
                      className="quality-slider w-full"
                    />
                    <div className="bg-primary/5 rounded-lg px-3 py-2 text-center border border-primary/20">
                      <p className="text-lg font-bold text-primary stat-number">{quality}%</p>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              /* File Size Target */
              <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 shadow-md p-5 backdrop-blur">
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <div className="w-1 h-1 rounded-full bg-primary"></div>
                  Target Size (KB)
                </h3>
                <input
                  type="number"
                  min="10"
                  max="5000"
                  value={targetFileSize}
                  onChange={(e) => setTargetFileSize(Math.max(10, Number(e.target.value)))}
                  className="w-full rounded-lg border border-border/40 bg-muted/40 px-3 py-2 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all duration-200"
                />
                <p className="text-xs text-muted-foreground mt-3">Auto-adjust quality to match target</p>
              </div>
            )}

            {/* Format Selection */}
            <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 shadow-md p-5 backdrop-blur">
              <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                <div className="w-1 h-1 rounded-full bg-primary"></div>
                Format
              </h3>
              <div className="space-y-2">
                {(['jpeg', 'png', 'webp', 'avif'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setFormat(fmt)}
                    className={`preset-btn w-full rounded-lg px-3 py-2 text-xs font-medium transition border ${
                      format === fmt
                        ? 'active border-primary bg-primary/10 text-primary'
                        : 'border-border/40 bg-muted/40 text-muted-foreground hover:bg-muted/60'
                    }`}
                  >
                    {fmt.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Dimension Controls */}
            <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 shadow-md p-5 backdrop-blur">
              <button
                onClick={() => setShowDimensionControls(!showDimensionControls)}
                className="w-full text-left text-sm font-semibold text-foreground hover:text-primary transition-colors duration-200 flex items-center justify-between"
              >
                <span className="flex items-center gap-2">
                  <div className="w-1 h-1 rounded-full bg-primary"></div>
                  Resize
                </span>
                <svg className={`w-4 h-4 transition-transform duration-300 ${showDimensionControls ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 14l-7 7m0 0l-7-7m7 7V3" />
                </svg>
              </button>
              {showDimensionControls && (
                <div className="mt-4 space-y-3 animate-fadeInUp">
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Width</label>
                    <input
                      type="number"
                      value={dimensionConfig.width}
                      onChange={(e) => handleDimensionChange('width', Number(e.target.value))}
                      className="w-full mt-2 rounded-lg border border-border/40 bg-muted/40 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all duration-200"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-muted-foreground">Height</label>
                    <input
                      type="number"
                      value={dimensionConfig.height}
                      onChange={(e) => handleDimensionChange('height', Number(e.target.value))}
                      className="w-full mt-2 rounded-lg border border-border/40 bg-muted/40 px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all duration-200"
                    />
                  </div>
                  <button
                    onClick={() =>
                      setDimensionConfig((prev) => ({
                        ...prev,
                        lockAspectRatio: !prev.lockAspectRatio,
                      }))
                    }
                    className={`preset-btn w-full rounded-lg px-3 py-2 text-xs font-medium transition border ${
                      dimensionConfig.lockAspectRatio
                        ? 'active border-primary bg-primary/10 text-primary'
                        : 'border-border/40 bg-muted/40 text-muted-foreground hover:bg-muted/60'
                    }`}
                  >
                    {dimensionConfig.lockAspectRatio ? '🔒 Lock' : '🔓 Unlock'} Aspect Ratio
                  </button>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            {images.length > 0 && (
              <div className="space-y-2 animate-fadeInUp">
                <button
                  onClick={handleRecompress}
                  disabled={isCompressing}
                  className="download-btn w-full h-11 rounded-lg bg-gradient-to-r from-primary to-primary/80 text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none"
                >
                  {isCompressing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Compressing...
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                      Recompress All
                    </>
                  )}
                </button>

                <button
                  onClick={downloadAll}
                  className="download-btn w-full h-11 rounded-lg bg-gradient-to-r from-primary to-primary/80 text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-lg"
                >
                  <Download className="w-4 h-4" />
                  Download All
                </button>
              </div>
            )}
          </div>

          {/* Right Preview Area */}
          <div className="lg:col-span-3 space-y-4 animate-slideInRight">
            {/* Error Messages */}
            {errors.length > 0 && (
              <div className="error-banner rounded-2xl p-4">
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
              <div className="animate-fadeInUp rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 shadow-md p-5 backdrop-blur">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-semibold text-foreground">
                    Processing Image {compressingIndex + 1} of {images.length}
                  </p>
                  <Loader2 className="w-4 h-4 text-primary animate-spin" />
                </div>
                <div className="w-full bg-muted/40 rounded-full h-3 overflow-hidden border border-border/40">
                  <div
                    className="progress-bar-animated h-3 rounded-full transition-all duration-300"
                    style={{ width: `${((compressingIndex + 1) / images.length) * 100}%` }}
                  />
                </div>
                {imageProgress[compressingIndex] !== undefined && (
                  <div className="per-image-progress text-center">
                    Current image: {imageProgress[compressingIndex]}%
                  </div>
                )}
              </div>
            )}

            {images.length === 0 ? (
              <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 shadow-md p-12 text-center backdrop-blur">
                <div className="inline-block p-4 rounded-full bg-muted/30 mb-4">
                  <svg
                    className="w-12 h-12 text-muted-foreground"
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
                </div>
                <p className="text-muted-foreground font-medium">Upload images to get started</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Summary Card */}
                <div className="stats-card rounded-2xl border p-6 backdrop-blur">
                  <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                    <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    Batch Statistics
                  </h3>
                  <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
                    <div className="stagger-item rounded-xl border border-border/40 bg-muted/30 p-4 text-center">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Images</p>
                      <p className="text-2xl font-bold text-foreground stat-number">{images.length}</p>
                    </div>
                    <div className="stagger-item rounded-xl border border-border/40 bg-muted/30 p-4 text-center">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Original</p>
                      <p className="text-lg font-bold text-foreground stat-number">{formatBytes(totalOriginal)}</p>
                    </div>
                    <div className="stagger-item rounded-xl border border-border/40 bg-muted/30 p-4 text-center">
                      <p className="text-xs font-medium text-muted-foreground mb-1">Compressed</p>
                      <p className="text-lg font-bold text-foreground stat-number">{formatBytes(totalCompressed)}</p>
                    </div>
                  </div>
                  <div className="stagger-item rounded-xl border border-primary/30 bg-gradient-to-br from-primary/10 to-primary/5 p-4">
                    <p className="text-xs font-medium text-muted-foreground mb-2">Total Saved</p>
                    <div className="flex items-baseline justify-between">
                      <p className="text-3xl font-bold text-primary stat-number">{formatBytes(totalSaved)}</p>
                      <p className="text-xl font-bold text-primary badge-saved px-3 py-1 rounded-lg">
                        {totalOriginal > 0 ? ((totalSaved / totalOriginal) * 100).toFixed(1) : 0}%
                      </p>
                    </div>
                  </div>
                </div>

                {/* Images List */}
                <div className="rounded-2xl border border-border/40 bg-gradient-to-b from-card to-card/80 shadow-md p-6 backdrop-blur">
                  <h3 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
                    <svg className="w-4 h-4 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    Compressed Images
                  </h3>
                  <div className="space-y-4">
                    {images.map((img, index) => (
                      <div key={index} className="image-card rounded-xl border border-border/40 overflow-hidden bg-gradient-to-b from-card to-card/80 hover:shadow-lg transition-all duration-300">
                        {/* Image Info Header */}
                        <div className="p-4 border-b border-border/40">
                          <div className="flex items-start justify-between">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <p className="text-sm font-semibold text-foreground truncate">{img.file.name}</p>
                                <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" />
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {img.width} {"×"} {img.height}px
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Before/After Comparison Slider */}
                        {img.previewUrl && img.compressedPreviewUrl && (
                          <div className="p-4 border-b border-border/40">
                            <div className="slider-container relative w-full bg-gray-200 rounded-lg overflow-hidden" style={{ paddingBottom: '56.25%' }}>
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
                                className="slider-divider"
                                style={{ left: `${sliderPosition[index] || 50}%`, transform: 'translateX(-50%)' }}
                              />
                              <div className="slider-label left-2">Before</div>
                              <div className="slider-label right-2">After</div>
                            </div>
                          </div>
                        )}

                        {/* Compression Stats */}
                        <div className="p-4 border-b border-border/40">
                          <div className="grid grid-cols-3 gap-3">
                            <div className="rounded-lg border border-border/40 bg-muted/30 p-3 text-center">
                              <p className="text-xs text-muted-foreground mb-1">Original</p>
                              <p className="text-sm font-bold text-foreground stat-number">{formatBytes(img.originalSize)}</p>
                            </div>
                            <div className="rounded-lg border border-border/40 bg-muted/30 p-3 text-center">
                              <p className="text-xs text-muted-foreground mb-1">Compressed</p>
                              <p className="text-sm font-bold text-foreground stat-number">{formatBytes(img.compressedSize)}</p>
                            </div>
                            <div className="rounded-lg border border-primary/30 bg-gradient-to-br from-primary/10 to-primary/5 p-3 text-center badge-saved">
                              <p className="text-xs font-medium text-muted-foreground mb-1">Reduction</p>
                              <p className="text-sm font-bold stat-number">{"-"}{img.compression}%</p>
                            </div>
                          </div>
                        </div>

                        {/* Dimension Info */}
                        {img.compressedWidth && img.compressedHeight && (
                          <div className="px-4 py-3 border-b border-border/40 bg-muted/20 text-xs text-muted-foreground text-center">
                            {img.width} {"×"} {img.height}px {"→"} {img.compressedWidth} {"×"} {img.compressedHeight}px
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="p-4 flex gap-2">
                          <button
                            onClick={() => downloadImage(img)}
                            className="flex-1 download-btn rounded-lg bg-gradient-to-r from-primary to-primary/80 text-primary-foreground px-3 py-2 text-xs font-medium flex items-center justify-center gap-2 transition-all duration-300"
                          >
                            <Download className="w-3 h-3" />
                            Download
                          </button>
                          <button
                            onClick={() => removeImage(index)}
                            className="preset-btn flex-1 rounded-lg border border-border/40 bg-muted/40 text-muted-foreground px-3 py-2 text-xs font-medium hover:bg-muted/60 transition-all duration-200"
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
          <div className="animate-fadeInUp rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/10 to-primary/5 shadow-md p-6 text-center backdrop-blur">
            <h3 className="text-base font-bold text-foreground mb-1">Ready for more?</h3>
            <p className="text-sm text-muted-foreground">Explore our batch processing tools for advanced optimization</p>
          </div>
        )}
      </div>
    </>
  );
};

export default ImageCompressor;
