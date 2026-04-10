import { fetchBackend } from '@/config/httpClient';
import { buildBackendUrl } from '@/config/api';
import { getStoredAuth } from '@/services/authStorage';

// ─── Types ───

export interface VideoResource {
  id: number;
  videoUrl?: string;
  videoTitle?: string;
  videoDescription?: string;
  authorName?: string;
  authorFollowers?: number;
  duration?: number;
  uploadDate?: string;
  viewCount?: number;
  likeCount?: number;
  commentCount?: number;
  favoriteCount?: number;
  shareCount?: number;
  sourcePlatform?: string;
  thumbnailUrl?: string;
  canonicalUrl?: string;
  analysisStatus?: string;
  status?: number;
  createTime?: string;
  updateTime?: string;
}

export interface ScriptResource {
  id: number;
  scriptTitle?: string;
  scriptDescription?: string;
  scriptType?: string;
  scriptContent?: string;
  wordCount?: number;
  duration?: number;
  usageCount?: number;
  tagList?: TagInfo[];
  status?: number;
  createTime?: string;
  updateTime?: string;
}

export interface ProductResource {
  id: number;
  productId?: number;
  productName?: string;
  productCategory?: string;
  productDescription?: string;
  productAdvantage?: string;
  productFeatures?: string; // JSON array string
  targetAudience?: string;
  priceRange?: string;
  price?: number;
  sales?: number;
  review?: number;
  brandName?: string;
  productUrl?: string;
  imageUrls?: string; // JSON array string
  sellingPoints?: string; // JSON array string
  usageScenarios?: string; // JSON array string
  remark?: string;
  status?: number;
  createTime?: string;
  updateTime?: string;
}

export interface TagInfo {
  id: number;
  tagName: string;
  tagCategoryId?: number;
  tagColor?: string;
  isSystem?: number;
  status?: number;
}

export interface TagCategory {
  id: number;
  tagCategoryName: string;
  isSystem?: number;
  remark?: string;
  status?: number;
}

export interface EntityTag {
  id: number;
  resourceId: number;
  resourceType: 'video' | 'product' | 'script' | 'video_analysis';
  tagId: number;
  status?: number;
}

export interface PaginatedResponse<T> {
  records: T[];
  total: number;
  current: number;
  size: number;
}

export interface ListParams {
  pageNo?: number;
  pageSize?: number;
  [key: string]: any;
}

// ─── Helpers ───

function buildQuery(params: ListParams): string {
  const filtered: Record<string, string> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v != null && v !== '') filtered[k] = String(v);
  }
  const qs = new URLSearchParams(filtered).toString();
  return qs ? `?${qs}` : '';
}

// ─── Service ───

export const resourceLibraryService = {

  // ════════════════════ VIDEO ════════════════════

  async createVideo(video: Partial<VideoResource>): Promise<number[]> {
    const res = await fetchBackend<{ id: number }[]>('/reslibrary/video/create', {
      method: 'POST',
      body: JSON.stringify({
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
          status: 1,
        }],
      }),
    });
    return res?.map(r => r.id) || [];
  },

  async getVideos(params: ListParams = {}): Promise<PaginatedResponse<VideoResource>> {
    const res = await fetchBackend<PaginatedResponse<VideoResource>>(
      `/reslibrary/video/list${buildQuery({ pageNo: 1, pageSize: 12, ...params })}`
    );
    return res || { records: [], total: 0, current: 1, size: 12 };
  },

  async getVideosWithAnalysis(params: ListParams = {}): Promise<PaginatedResponse<any>> {
    const res = await fetchBackend<PaginatedResponse<any>>(
      `/reslibrary/video/with-analysis${buildQuery({ pageNo: 1, pageSize: 12, ...params })}`
    );
    return res || { records: [], total: 0, current: 1, size: 12 };
  },

  async updateVideos(videos: Partial<VideoResource>[]): Promise<void> {
    await fetchBackend('/reslibrary/video/update', {
      method: 'POST',
      body: JSON.stringify({ videos }),
    });
  },

  async deleteVideos(ids: number[]): Promise<void> {
    await fetchBackend('/reslibrary/video/delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  async checkDuplicate(videoUrl: string): Promise<boolean> {
    try {
      const res = await fetchBackend<any>(`/reslibrary/video/check-duplicate?videoUrl=${encodeURIComponent(videoUrl)}`);
      return !!res;
    } catch { return false; }
  },

  getVideoThumbnailUrl(videoId: number): string {
    return buildBackendUrl(`/reslibrary/video/thumbnail/${videoId}`);
  },

  async uploadThumbnail(videoId: number | string, imageBlob: Blob): Promise<void> {
    const formData = new FormData();
    formData.append('videoId', String(videoId));
    formData.append('file', imageBlob, `thumb_${videoId}.jpg`);
    await fetchBackend('/reslibrary/video/thumbnail/upload', {
      method: 'POST',
      body: formData,
    });
  },

  async downloadVideo(videoId: number): Promise<void> {
    const auth = getStoredAuth();
    const url = buildBackendUrl(`/reslibrary/video/download/${videoId}`);
    const a = document.createElement('a');
    a.href = url + (auth?.accessToken ? `?token=${auth.accessToken}` : '');
    a.target = '_blank';
    a.click();
  },

  // ════════════════════ SCRIPT ════════════════════

  async createScript(script: Partial<ScriptResource>): Promise<number[]> {
    const res = await fetchBackend<{ id: number }[]>('/reslibrary/script/create', {
      method: 'POST',
      body: JSON.stringify({
        scripts: [{
          scriptTitle: script.scriptTitle || 'Untitled Script',
          scriptDescription: script.scriptDescription || '',
          scriptType: script.scriptType || 'tiktok',
          scriptContent: script.scriptContent || '',
          wordCount: script.wordCount || 0,
          estimatedDuration: script.duration || 0,
          status: 1,
        }],
      }),
    });
    return res?.map(r => r.id) || [];
  },

  async getScripts(params: ListParams = {}): Promise<PaginatedResponse<ScriptResource>> {
    const res = await fetchBackend<PaginatedResponse<ScriptResource>>(
      `/reslibrary/script/list${buildQuery({ pageNo: 1, pageSize: 12, ...params })}`
    );
    return res || { records: [], total: 0, current: 1, size: 12 };
  },

  async updateScripts(scripts: Partial<ScriptResource>[]): Promise<void> {
    await fetchBackend('/reslibrary/script/update', {
      method: 'POST',
      body: JSON.stringify({ scripts }),
    });
  },

  async deleteScripts(ids: number[]): Promise<void> {
    await fetchBackend('/reslibrary/script/delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  // ════════════════════ PRODUCT ════════════════════

  async createProducts(products: Partial<ProductResource>[]): Promise<number[]> {
    const res = await fetchBackend<{ id: number }[]>('/reslibrary/product/create', {
      method: 'POST',
      body: JSON.stringify({ products }),
    });
    return res?.map(r => r.id) || [];
  },

  async getProducts(params: ListParams = {}): Promise<PaginatedResponse<ProductResource>> {
    const res = await fetchBackend<PaginatedResponse<ProductResource>>(
      `/reslibrary/product/list${buildQuery({ pageNo: 1, pageSize: 12, ...params })}`
    );
    return res || { records: [], total: 0, current: 1, size: 12 };
  },

  async updateProducts(products: Partial<ProductResource>[]): Promise<void> {
    await fetchBackend('/reslibrary/product/update', {
      method: 'POST',
      body: JSON.stringify({ products }),
    });
  },

  async deleteProducts(ids: number[]): Promise<void> {
    await fetchBackend('/reslibrary/product/delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  // ════════════════════ TAG ════════════════════

  async createTags(tags: Partial<TagInfo>[]): Promise<void> {
    await fetchBackend('/reslibrary/tag/create', {
      method: 'POST',
      body: JSON.stringify({ tags }),
    });
  },

  async getTags(params: ListParams = {}): Promise<PaginatedResponse<TagInfo>> {
    const res = await fetchBackend<PaginatedResponse<TagInfo>>(
      `/reslibrary/tag/list${buildQuery({ pageNo: 1, pageSize: 100, status: 1, ...params })}`
    );
    return res || { records: [], total: 0, current: 1, size: 100 };
  },

  async updateTags(tags: Partial<TagInfo>[]): Promise<void> {
    await fetchBackend('/reslibrary/tag/update', {
      method: 'POST',
      body: JSON.stringify({ tags }),
    });
  },

  async deleteTags(ids: number[]): Promise<void> {
    await fetchBackend('/reslibrary/tag/delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  // ════════════════════ TAG CATEGORY ════════════════════

  async createTagCategories(tagCategories: Partial<TagCategory>[]): Promise<void> {
    await fetchBackend('/reslibrary/tag_category/create', {
      method: 'POST',
      body: JSON.stringify({ tagCategories }),
    });
  },

  async getTagCategories(params: ListParams = {}): Promise<PaginatedResponse<TagCategory>> {
    const res = await fetchBackend<PaginatedResponse<TagCategory>>(
      `/reslibrary/tag_category/list${buildQuery({ pageNo: 1, pageSize: 50, status: 1, ...params })}`
    );
    return res || { records: [], total: 0, current: 1, size: 50 };
  },

  async updateTagCategories(tagCategories: Partial<TagCategory>[]): Promise<void> {
    await fetchBackend('/reslibrary/tag_category/update', {
      method: 'POST',
      body: JSON.stringify({ tagCategories }),
    });
  },

  async deleteTagCategories(ids: number[]): Promise<void> {
    await fetchBackend('/reslibrary/tag_category/delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  // ════════════════════ ENTITY-TAG ════════════════════

  async createEntityTags(entityTags: Partial<EntityTag>[]): Promise<void> {
    await fetchBackend('/reslibrary/entity_tag/create', {
      method: 'POST',
      body: JSON.stringify({ entityTags: entityTags.map(et => ({ ...et, status: 1 })) }),
    });
  },

  async getEntityTags(params: ListParams = {}): Promise<PaginatedResponse<EntityTag>> {
    const res = await fetchBackend<PaginatedResponse<EntityTag>>(
      `/reslibrary/entity_tag/list${buildQuery({ pageNo: 1, pageSize: 200, status: 1, ...params })}`
    );
    return res || { records: [], total: 0, current: 1, size: 200 };
  },

  async deleteEntityTags(ids: number[]): Promise<void> {
    await fetchBackend('/reslibrary/entity_tag/delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    });
  },

  // ════════════════════ VIDEO ANALYSIS ════════════════════

  async getVideoAnalysisList(params: ListParams = {}): Promise<PaginatedResponse<any>> {
    const res = await fetchBackend<PaginatedResponse<any>>(
      `/reslibrary/video/analysis/list${buildQuery({ pageNo: 1, pageSize: 12, ...params })}`
    );
    return res || { records: [], total: 0, current: 1, size: 12 };
  },

  async getVideoAnalysisDetail(analysisId: number): Promise<any> {
    return fetchBackend<any>(`/reslibrary/video/analysis/detail?analysisId=${analysisId}`);
  },

  async createAnalysisReport(analysisData: {
    videoInfo: any;
    contentSummary?: string;
    coreExplosivePoint?: string;
    hotFactors?: string;
    narrativeFramework?: string;
    contentTags?: string;
    videoHighlights?: string;
    productSellingPoints?: string;
    optimizationSuggestions?: string;
    analysisStatus?: string;
    errorMessage?: string;
    sceneBreakdowns?: any[];
  }): Promise<{ videoId: number | string; analysisId: number | string }> {
    const res = await fetchBackend<{ videoId: number | string; analysisId: number | string }>(
      '/reslibrary/video/analysis/create',
      {
        method: 'POST',
        body: JSON.stringify(analysisData),
      }
    );
    if (!res) throw new Error('Failed to create analysis report');
    return res;
  },
};
