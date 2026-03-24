import { fetchBackend } from '@/config/httpClient';

export interface VideoResourceCreate {
  videoUrl: string;
  videoTitle: string;
  videoDescription: string;
  authorName: string;
  authorFollowers: number;
  duration: number;
  uploadDate: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  favoriteCount: number;
  shareCount: number;
  sourcePlatform: string;
  thumbnailUrl: string;
  analysisStatus: 'pending' | 'processing' | 'completed' | 'failed';
  status: 1 | 0;
}

export interface ScriptResourceCreate {
  scriptTitle: string;
  scriptDescription: string;
  scriptType: string;
  scriptContent: string;
  originalText?: string;
  wordCount: number;
  estimatedDuration: number;
  status: 1 | 0;
}

export const resourceLibraryService = {
  // --- Video Resource ---
  async createVideo(video: Partial<VideoResourceCreate>): Promise<number[]> {
    const payload = {
      videos: [{
        videoUrl: video.videoUrl || '',
        videoTitle: video.videoTitle || 'Untitled Video',
        videoDescription: video.videoDescription || '',
        authorName: video.authorName || 'Unknown',
        authorFollowers: video.authorFollowers || 0,
        duration: video.duration || 0,
        uploadDate: video.uploadDate || new Date().toISOString(),
        viewCount: video.viewCount || 0,
        likeCount: video.likeCount || 0,
        commentCount: video.commentCount || 0,
        favoriteCount: video.favoriteCount || 0,
        shareCount: video.shareCount || 0,
        sourcePlatform: video.sourcePlatform || 'tiktok',
        thumbnailUrl: video.thumbnailUrl || '',
        analysisStatus: video.analysisStatus || 'completed',
        status: 1
      }]
    };
    const res = await fetchBackend<{id: number}[]>('/reslibrary/video/create', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.map(r => r.id);
  },

  async getVideos(params: Record<string, string | number> = {}): Promise<any[]> {
    const searchParams = new URLSearchParams(params as Record<string, string>);
    const qs = searchParams.toString();
    const res: any = await fetchBackend(`/reslibrary/video/list${qs ? '?' + qs : ''}`);
    return res?.records || [];
  },

  // --- Script Resource ---
  async createScript(script: Partial<ScriptResourceCreate>): Promise<number[]> {
    const payload = {
      scripts: [{
        scriptTitle: script.scriptTitle || 'Untitled Script',
        scriptDescription: script.scriptDescription || '',
        scriptType: script.scriptType || 'tiktok',
        scriptContent: script.scriptContent || '',
        originalText: script.originalText || '',
        wordCount: script.wordCount || 0,
        estimatedDuration: script.estimatedDuration || 0,
        status: 1
      }]
    };
    const res = await fetchBackend<{id: number}[]>('/reslibrary/script/create', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return res.map(r => r.id);
  },

  async getScripts(params: Record<string, string | number> = {}): Promise<any[]> {
    const searchParams = new URLSearchParams(params as Record<string, string>);
    const qs = searchParams.toString();
    const res: any = await fetchBackend(`/reslibrary/script/list${qs ? '?' + qs : ''}`);
    return res?.records || [];
  }
};
