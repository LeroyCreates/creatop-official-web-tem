/**
 * Video Thumbnail Service
 * Extracts thumbnails from TikHub metadata or video elements
 */

/**
 * Extract thumbnail URL from TikHub video metadata
 */
export function extractThumbnail(tikHubMeta: any): string | null {
  const detail = tikHubMeta?.aweme_detail;
  if (!detail) return null;

  return (
    detail.video?.cover?.url_list?.[0] ||
    detail.video?.origin_cover?.url_list?.[0] ||
    detail.video?.dynamic_cover?.url_list?.[0] ||
    null
  );
}

/**
 * Extract a frame from a video Blob using canvas.
 * Returns a JPEG Blob suitable for upload.
 */
export function extractFrameFromBlob(
  videoBlob: Blob,
  timeSeconds: number = 1,
  quality: number = 0.85
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(videoBlob);
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'metadata';

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.src = '';
      video.remove();
    };

    video.onloadedmetadata = () => {
      const seekTime = Math.min(timeSeconds, video.duration - 0.1);
      video.currentTime = Math.max(0, seekTime);
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) { cleanup(); reject(new Error('Canvas context not available')); return; }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          (blob) => {
            cleanup();
            if (blob) resolve(blob);
            else reject(new Error('Canvas toBlob returned null'));
          },
          'image/jpeg',
          quality
        );
      } catch (err) {
        cleanup();
        reject(err);
      }
    };

    video.onerror = () => { cleanup(); reject(new Error('Failed to load video blob for thumbnail')); };

    setTimeout(() => { cleanup(); reject(new Error('Thumbnail extraction timed out')); }, 15000);

    video.src = objectUrl;
  });
}
