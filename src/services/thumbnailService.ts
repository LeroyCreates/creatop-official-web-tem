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
 * Extract a frame from a video URL using canvas
 * Returns a data URL (base64 JPEG)
 */
export function extractVideoFrame(
  videoUrl: string,
  timeSeconds: number = 1
): Promise<string> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.crossOrigin = 'anonymous';
    video.muted = true;
    video.preload = 'metadata';

    video.onloadedmetadata = () => {
      // Clamp time to video duration
      const seekTime = Math.min(timeSeconds, video.duration - 0.1);
      video.currentTime = Math.max(0, seekTime);
    };

    video.onseeked = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context not available'));
          return;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        resolve(dataUrl);
      } catch (err) {
        reject(err);
      } finally {
        video.src = '';
        video.remove();
      }
    };

    video.onerror = () => {
      reject(new Error('Failed to load video for thumbnail extraction'));
      video.remove();
    };

    // Timeout after 10 seconds
    setTimeout(() => {
      reject(new Error('Thumbnail extraction timed out'));
      video.src = '';
      video.remove();
    }, 10000);

    video.src = videoUrl;
  });
}
