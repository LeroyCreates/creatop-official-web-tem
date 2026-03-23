/**
 * 素材库统一服务层
 * 封装视频和分析记录的所有 API 操作
 *
 * 特性：
 * - 智能查询策略（videoTitle模糊查询 + videoUrl精确匹配）
 * - 并发控制（防止重复提交）
 * - 自动重试（最多3次，指数退避）
 * - 批量限制检查（最多20条）
 * - 完善错误处理（401/403/500分类处理）
 */

import ResourceLibraryService from './resourceLibraryService';
import type { IdVO, VideoResourceCreate, VideoResourceVO, VideoResourceUpdate } from '@/types/resourceLibrary';

// 批量操作限制（API要求）
const MAX_BATCH_SIZE = 20;

// 重试配置
const MAX_RETRIES = 3;
const INITIAL_RETRY_DELAY = 1000; // 1秒

class ResLibraryService {
  // 并发控制：防止同一个videoUrl重复提交
  private pendingRequests = new Map<string, Promise<number | string>>();

  // ============ 私有工具方法 ============

  /**
   * 重试机制包装器
   * @param fn 要执行的函数
   * @param maxRetries 最大重试次数
   * @param currentDelay 当前重试延迟
   * @returns 执行结果
   */
  private async retryFetch<T>(
    fn: () => Promise<T>,
    maxRetries = MAX_RETRIES,
    currentDelay = INITIAL_RETRY_DELAY
  ): Promise<T> {
    try {
      return await fn();
    } catch (error: any) {
      // 401/403: 认证失败，不重试
      if (error.status === 401 || error.status === 403) {
        console.error('🔒 [ResLibraryService] 认证失败，需要重新登录');
        throw new Error('Re-authentication required');
      }

      // 5xx错误且还有重试次数：重试
      if (maxRetries > 0 && error.status >= 500) {
        console.warn(`⚠️ [ResLibraryService] 服务器错误，${currentDelay}ms后重试 (剩余${maxRetries}次)`);
        await new Promise(resolve => setTimeout(resolve, currentDelay));
        return this.retryFetch(fn, maxRetries - 1, currentDelay * 2); // 指数退避
      }

      // 其他错误或重试次数用尽：直接抛出
      throw error;
    }
  }

  /**
   * 批量限制检查
   * @param items 要检查的数组
   * @throws 如果超过批量限制
   */
  private checkBatchLimit<T>(items: T[]): void {
    if (items.length > MAX_BATCH_SIZE) {
      throw new Error(`Batch operation exceeds limit: max ${MAX_BATCH_SIZE} items, current ${items.length} items`);
    }
  }

  // ============ 视频元数据操作（使用后端API）============

  /**
   * 保存视频到素材库（智能判断创建/更新）
   * @param videoData 视频数据
   * @returns 素材库videoId
   */
  async saveVideoToLibrary(videoData: VideoResourceCreate): Promise<number | string> {
    const cacheKey = videoData.videoUrl || `temp_${Date.now()}`;

    // 并发锁检查：如果同一个URL正在处理，等待结果
    if (this.pendingRequests.has(cacheKey)) {
      console.log('⏳ [ResLibraryService] 检测到并发请求，等待现有请求完成...');
      return this.pendingRequests.get(cacheKey)!;
    }

    // 创建新的Promise并加锁
    const promise = this.retryFetch(async () => {
      try {
        // 1. 先查询是否已存在（通过videoUrl + videoTitle）
        const existing = await this.checkVideoExists(
          videoData.videoUrl || '',
          videoData.videoTitle
        );

          if (existing) {
            // 2a. 存在则更新
            const updateData: VideoResourceUpdate = {
              id: existing.id,
              ...videoData
            };

          this.checkBatchLimit([updateData]); // 批量限制检查

          await ResourceLibraryService.Video.update({
            videos: [updateData]
          });

          console.log('✅ [ResLibraryService] 视频已更新', { videoId: existing.id });
          return existing.id;
        } else {
          // 2b. 不存在则创建
          this.checkBatchLimit([videoData]); // 批量限制检查

          let createdVideoId: number | string | undefined;
          let createErrorRef: unknown = null;

          try {
            const result = await ResourceLibraryService.Video.create({
              videos: [videoData]
            });

            if (Array.isArray(result) && result.length > 0) {
              const rawResult = result[0];
              const candidateId =
                rawResult && typeof rawResult === 'object' && 'id' in (rawResult as Record<string, unknown>)
                  ? (rawResult as IdVO).id
                  : (rawResult as number | string | undefined);

              if (candidateId !== undefined && candidateId !== null) {
                createdVideoId = candidateId;
              }
            }
          } catch (createError) {
            createErrorRef = createError;
            console.warn('⚠️ [ResLibraryService] 创建视频返回异常，尝试通过查询回退', createError);
          }

          if (createdVideoId === undefined || createdVideoId === null) {
            const fallbackId = await this.resolveVideoIdWithRetry(videoData.videoUrl, videoData.videoTitle);
            if (fallbackId !== null) {
              console.log('✅ [ResLibraryService] 通过回查获取视频ID', { videoId: fallbackId });
              return fallbackId;
            }

            if (createErrorRef instanceof Error) {
              throw createErrorRef;
            }

            throw new Error('Failed to resolve video ID');
          }

          console.log('✅ [ResLibraryService] 视频已创建', { videoId: createdVideoId });
          return createdVideoId;
        }
      } catch (error) {
        console.error('🔥 [ResLibraryService] 保存视频失败:', error);
        throw error;
      }
    }).finally(() => {
      // 完成后解锁
      this.pendingRequests.delete(cacheKey);
    });

    // 加锁
    this.pendingRequests.set(cacheKey, promise);
    return promise;
  }

  private async resolveVideoIdWithRetry(
    videoUrl?: string,
    videoTitle?: string,
    maxAttempts = 3,
    delayMs = 400
  ): Promise<number | string | null> {
    if (!videoUrl) {
      return null;
    }

    for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
      const existing = await this.checkVideoExists(videoUrl, videoTitle);
      if (existing) {
        return existing.id;
      }

      if (attempt < maxAttempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, delayMs * (attempt + 1)));
      }
    }

    return null;
  }

  /**
   * 检查视频是否已存在（优化版）
   *
   * 策略1: 如果有videoTitle，使用模糊查询 + videoUrl精确匹配（高效）
   * 策略2: 无videoTitle时，分页查询全部（兜底方案）
   *
   * @param videoUrl 视频URL（必需）
   * @param videoTitle 视频标题（可选，用于提升查询效率）
   * @returns 视频对象或null
   */
  async checkVideoExists(
    videoUrl: string,
    videoTitle?: string
  ): Promise<VideoResourceVO | null> {
    if (!videoUrl) return null;

    try {
      // 策略1: 使用videoTitle模糊查询（大幅提升效率）
      if (videoTitle) {
        console.log('🔍 [ResLibraryService] 使用videoTitle查询:', videoTitle);

        const result = await ResourceLibraryService.Video.list({
          videoTitle,
          pageNo: 1,
          pageSize: 20 // 只取20条，减少数据传输
        });

        // 在结果中精确匹配videoUrl
        const match = result.records.find(v => v.videoUrl === videoUrl);
        if (match) {
          console.log('✅ [ResLibraryService] 找到匹配视频 (strategy 1):', match.id);
          return match;
        }
      }

      // 策略2: 分页查询全部（兜底方案，效率较低）
      console.log('🔍 [ResLibraryService] 使用分页查询 (fallback)');
      let pageNo = 1;
      const pageSize = 50;

      while (true) {
      const result = await ResourceLibraryService.Video.list({
        pageNo,
        pageSize
      });

        const match = result.records.find(v => v.videoUrl === videoUrl);
        if (match) {
          console.log('✅ [ResLibraryService] 找到匹配视频 (strategy 2):', match.id);
          return match;
        }

        // 检查是否还有下一页
        if (pageNo * pageSize >= result.total) {
          console.log('⚠️ [ResLibraryService] 未找到匹配视频');
          break;
        }

        pageNo++;
      }

      return null;
    } catch (error) {
      console.error('🔥 [ResLibraryService] 检查视频存在失败:', error);
      return null;
    }
  }

  /**
   * 根据ID获取视频
   * @param videoId 视频ID
   * @returns 视频对象或null
   */
  async getVideoFromLibrary(videoId: number): Promise<VideoResourceVO | null> {
    try {
      // 使用分页查询，逐页查找
      let pageNo = 1;
      const pageSize = 100;

      while (true) {
        const result = await ResourceLibraryService.Video.list({
          pageNo,
          pageSize
        });

        const video = result.records.find(v => v.id === videoId);
        if (video) {
          console.log('✅ [ResLibraryService] 找到视频:', videoId);
          return video;
        }

        // 检查是否还有下一页
        if (pageNo * pageSize >= result.total) {
          console.warn('⚠️ [ResLibraryService] 未找到视频:', videoId);
          break;
        }

        pageNo++;
      }

      return null;
    } catch (error) {
      console.error('🔥 [ResLibraryService] 获取视频失败:', error);
      return null;
    }
  }

  // ============ 分析报告操作============

  /**
   * 创建分析记录（调用后端API）
   * @param analysisData 包含视频信息、分析数据和场景拆解的完整数据
   * @returns { videoId, analysisId }
   */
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
    try {
      const response = await this.retryFetch(async () => {
        const { authorizedFetch } = await import('@/utils/authorizedFetch');
        return await authorizedFetch<{
          code: number;
          success: boolean;
          data: { videoId: number | string; analysisId: number | string };
          msg: string;
        }>('/reslibrary/video/analysis/create', {
          method: 'POST',
          body: JSON.stringify(analysisData),
        });
      });

      if (response.code !== 200 || !response.success) {
        throw new Error(response.msg || '创建分析记录失败');
      }

      console.log('✅ [ResLibraryService] 分析记录已创建', response.data);
      return response.data;
    } catch (error) {
      console.error('🔥 [ResLibraryService] 创建分析记录失败:', error);
      throw error;
    }
  }

  /**
   * 更新分析记录（调用后端API）
   * @param updateData 更新数据
   * @returns 是否成功
   */
  async updateAnalysisReport(updateData: {
    analysisId: number | string;
    analysisStatus?: string;
    errorMessage?: string;
    videoInfo?: any; // 视频信息（用于更新统计数据）
    contentSummary?: string;
    coreExplosivePoint?: string;
    hotFactors?: string;
    narrativeFramework?: string;
    contentTags?: string;
    videoHighlights?: string;
    productSellingPoints?: string;
    optimizationSuggestions?: string;
    sceneBreakdowns?: any[];
    remark?: string;
  }): Promise<boolean> {
    try {
      const response = await this.retryFetch(async () => {
        const { authorizedFetch } = await import('@/utils/authorizedFetch');
        return await authorizedFetch<{
          code: number;
          success: boolean;
          data: boolean;
          msg: string;
        }>('/reslibrary/video/analysis/update', {
          method: 'POST',
          body: JSON.stringify(updateData),
        });
      });

      if (response.code !== 200 || !response.success) {
        throw new Error(response.msg || '更新分析记录失败');
      }

      console.log('✅ [ResLibraryService] 分析记录已更新', updateData.analysisId);
      return response.data;
    } catch (error) {
      console.error('🔥 [ResLibraryService] 更新分析记录失败:', error);
      throw error;
    }
  }

  /**
   * 获取分析详情（从后端API读取，包含格式化后的数据）
   * @param analysisId 分析ID
   * @returns 分析详情对象或null
   */
  async getAnalysisDetail(analysisId: number | string): Promise<any | null> {
    try {
      const response = await this.retryFetch(async () => {
        const { authorizedFetch } = await import('@/utils/authorizedFetch');
        return await authorizedFetch<{
          code: number;
          success: boolean;
          data: any;
          msg: string;
        }>(`/reslibrary/video/analysis/detail?analysisId=${analysisId}`, {
          method: 'GET',
        });
      });

      if (response.code !== 200 || !response.success) {
        console.warn('⚠️ [ResLibraryService] 获取分析详情失败:', response.msg);
        return null;
      }

      console.log('✅ [ResLibraryService] 分析详情读取成功', { analysisId });
      return response.data;
    } catch (error) {
      console.error('🔥 [ResLibraryService] 读取分析详情失败:', error);
      return null;
    }
  }
}

// 导出单例
const resLibraryService = new ResLibraryService();
export default resLibraryService;
