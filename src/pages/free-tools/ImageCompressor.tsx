import { useState, useRef, useCallback } from 'react';
import { Zap, Download } from 'lucide-react';

interface CompressedImage {
  file: File;
  originalSize: number;
  compressedSize: number;
  blob: Blob;
  compression: number;
}

const ImageCompressor = () => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<CompressedImage[]>([]);
  const [quality, setQuality] = useState(75);
  const [format, setFormat] = useState<'jpeg' | 'png' | 'webp'>('jpeg');
  const [isCompressing, setIsCompressing] = useState(false);

  const compressImage = useCallback(async (file: File, q: number, fmt: string): Promise<Blob> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          canvas.width = img.width;
          canvas.height = img.height;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(img, 0, 0);
            canvas.toBlob(
              (blob) => {
                resolve(blob || new Blob());
              },
              `image/${fmt}`,
              q / 100
            );
          }
        };
        img.src = e.target?.result as string;
      };
      reader.readAsDataURL(file);
    });
  }, []);

  const handleImageUpload = useCallback(async (files: FileList | null) => {
    if (!files) return;
    setIsCompressing(true);

    const newImages: CompressedImage[] = [];

    for (let i = 0; i < Math.min(files.length, 10); i++) {
      const file = files[i];
      const compressedBlob = await compressImage(file, quality, format);
      const compression = ((1 - compressedBlob.size / file.size) * 100).toFixed(1);

      newImages.push({
        file,
        originalSize: file.size,
        compressedSize: compressedBlob.size,
        blob: compressedBlob,
        compression: parseFloat(compression),
      });
    }

    setImages([...images, ...newImages]);
    setIsCompressing(false);
  }, [images, quality, format, compressImage]);

  const handleRecompress = useCallback(async () => {
    if (images.length === 0) return;
    setIsCompressing(true);

    const recompressed: CompressedImage[] = [];

    for (const img of images) {
      const compressedBlob = await compressImage(img.file, quality, format);
      const compression = ((1 - compressedBlob.size / img.file.size) * 100).toFixed(1);

      recompressed.push({
        ...img,
        compressedSize: compressedBlob.size,
        blob: compressedBlob,
        compression: parseFloat(compression),
      });
    }

    setImages(recompressed);
    setIsCompressing(false);
  }, [images, quality, format, compressImage]);

  const downloadImage = useCallback((img: CompressedImage) => {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(img.blob);
    const nameWithoutExt = img.file.name.split('.')[0];
    link.download = `${nameWithoutExt}-compressed.${format}`;
    link.click();
  }, [format]);

  const downloadAll = useCallback(async () => {
    if (images.length === 0) return;

    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      const link = document.createElement('a');
      link.href = URL.createObjectURL(img.blob);
      const nameWithoutExt = img.file.name.split('.')[0];
      link.download = `${nameWithoutExt}-compressed.${format}`;
      link.click();

      await new Promise((resolve) => setTimeout(resolve, 100));
    }
  }, [images, format]);

  const removeImage = useCallback((index: number) => {
    setImages(images.filter((_, i) => i !== index));
  }, [images]);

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

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    handleImageUpload(e.dataTransfer.files);
  };

  return (
    <div className="min-h-screen bg-background p-6 md:p-8">
      <div className="max-w-6xl mx-auto space-y-4">
        {/* Hero Section */}
        <div className="text-center mb-6">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
            <Zap className="h-7 w-7 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground text-center">Image Compressor</h2>
          <p className="text-sm text-muted-foreground text-center mt-2">Compress images while maintaining quality — supports batch processing</p>
        </div>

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

            {/* Quality Slider */}
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Quality</h3>
              <input
                type="range"
                min="10"
                max="100"
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-primary"
              />
              <p className="text-sm font-semibold text-foreground text-center mt-2">{quality}%</p>
            </div>

            {/* Format Selection */}
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Output Format</h3>
              <div className="space-y-2">
                {(['jpeg', 'png', 'webp'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    onClick={() => setFormat(fmt)}
                    className={`w-full rounded-full px-3 py-1 text-xs font-medium transition ${
                      format === fmt
                        ? 'bg-primary/10 text-primary'
                        : 'bg-muted text-muted-foreground hover:bg-muted/80'
                    }`}
                  >
                    {fmt.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            {images.length > 0 && (
              <div className="space-y-2">
                <button
                  onClick={handleRecompress}
                  disabled={isCompressing}
                  className="w-full h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isCompressing ? 'Compressing...' : 'Recompress All'}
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
            {images.length === 0 ? (
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-12 text-center">
                <svg className="w-12 h-12 text-muted-foreground mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-muted-foreground">Upload images to compress</p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Summary Card */}
                <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6">
                  <div className="grid grid-cols-3 gap-4">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Original Size</p>
                      <p className="text-lg font-bold text-foreground">{formatBytes(totalOriginal)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Compressed</p>
                      <p className="text-lg font-bold text-foreground">{formatBytes(totalCompressed)}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">Total Savings</p>
                      <p className="text-lg font-bold text-primary">
                        {formatBytes(totalSaved)} ({totalOriginal > 0 ? ((totalSaved / totalOriginal) * 100).toFixed(1) : 0}%)
                      </p>
                    </div>
                  </div>
                </div>

                {/* Images List */}
                <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                  <h3 className="text-sm font-semibold text-foreground mb-3">Compressed Images</h3>
                  <div className="space-y-3">
                    {images.map((img, index) => (
                      <div key={index} className="rounded-xl border border-border/40 bg-muted/20 p-4 flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">{img.file.name}</p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatBytes(img.originalSize)} → {formatBytes(img.compressedSize)}
                            <span className="ml-1 text-primary font-medium">(-{img.compression}%)</span>
                          </p>
                        </div>
                        <div className="flex gap-2 ml-4 flex-shrink-0">
                          <button
                            onClick={() => downloadImage(img)}
                            className="rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted transition px-3 py-2"
                          >
                            Download
                          </button>
                          <button
                            onClick={() => removeImage(index)}
                            className="rounded-xl border border-border text-xs font-medium text-foreground hover:bg-muted transition px-3 py-2"
                          >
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
          <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center">
            <h3 className="text-base font-bold text-foreground mb-1">Need more features?</h3>
            <p className="text-sm text-muted-foreground">Try batch processing with our AI tools →</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default ImageCompressor;
