/* eslint-disable @typescript-eslint/no-explicit-any, react-hooks/exhaustive-deps */
import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Wand2, Copy, Download, RefreshCw, Package, Target, Lightbulb, Video, Link, Star, Save, Edit, Upload, StickyNote, FileVideo, X, RefreshCcw, FileSpreadsheet, Image, Loader2, PenTool, Play, Camera, FileText, AlertCircle, ChevronUp, ChevronDown, Settings, Layout, ArrowLeft } from 'lucide-react';
import VideoPlayer, { VideoData } from './VideoPlayer';
import { useToast } from '@/hooks/use-toast';
import { useBilling } from '@/hooks/useBilling';
import { BILLING_EVENTS } from '@/constants/billing';
import { useIntl } from '@/hooks/useIntl';
import { audioExtractor } from '../services/audioExtractor';
import { tiktokVideoService } from '../services/tiktokVideoService';
import { PRODUCT_CATEGORIES, DEFAULT_CATEGORY } from '@/constants/productCategories';
import { checkVideoCompatibility } from './analysis/utils';
import ScriptRewriteService, { createScriptRewriteRequest, ProductData, ScriptVideoAsset } from '@/services/scriptRewriteService';
import { useCreateScript, useProductList, useScriptList } from '@/hooks/useResourceLibrary';
import { useAddTagsToResource, useAllTags } from '@/hooks/useTags';
import type { ScriptResourceCreate, ProductResourceQuery, ScriptResourceQuery } from '@/types/resourceLibrary';
import { cleanMimeType } from '@/utils/mimeTypeUtils';
import ExcelJS from 'exceljs';

// Video analysis request interface definition - synced from AnalysisView
interface VideoAnalysisRequest {
  type: 'current' | 'link' | 'upload';
  analysisTier?: 'standard' | 'deep';
  durationSeconds?: number;
  data?: {
    videoUrl?: string;
    fileData?: string;
    mimeType?: string;
    customPrompt?: string;
    analysisType?: 'preset' | 'custom';
    selectedDimensions?: string[];
    durationSeconds?: number;
    lengthConstraints?: {
      contentSummary?: number;
      sceneDescription?: number;
      optimizationAdviceDescription?: number;
    };
  };
}

interface CustomFrameworkEditorProps {
  value: string;
  onChange: (value: string) => void;
}

// Custom Framework Editor Component
const CustomFrameworkEditor: React.FC<CustomFrameworkEditorProps> = ({ value, onChange }) => {
  const { t } = useIntl();
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    if (!isEditing) {
      setDraft(value);
    }
  }, [value, isEditing]);

  const handleSave = () => {
    onChange(draft.trim());
    setIsEditing(false);
  };

  const handleCancel = () => {
    setDraft(value);
    setIsEditing(false);
  };

  return (
    <div className="space-y-4">
      {isEditing ? (
        <div className="space-y-4">
          <Textarea
            placeholder={t('script.placeholder.frameworkContent')}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="min-h-[120px] resize-none bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground shadow-none"
          />
          <div className="flex gap-2 justify-end">
            <Button 
              onClick={handleSave}
              size="sm"
              className="gradient-bg text-white hover:opacity-90"
            >
              <Save size={14} className="mr-1" />
              {t('script.save', {}, '保存')}
            </Button>
            <Button 
              variant="outline"
              size="sm"
              onClick={handleCancel}
              className="border-border hover:bg-accent text-foreground"
            >
              {t('script.cancel', {}, '取消')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-foreground min-h-[80px] p-4 bg-muted/20 rounded-lg border border-border/30">
            {value || t('script.noCustomFramework', {}, '暂无自定义框架')}
          </div>
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => setIsEditing(true)}
            className="border-border hover:bg-accent text-foreground"
          >
            <Edit size={14} className="mr-1" />
            {t('script.edit', {}, '修改')}
          </Button>
        </div>
      )}
    </div>
  );
};

interface ScriptViewProps {
  analysisResult?: any;
  scriptId?: number | string | null;
}

// Mock product library data structure definition

export const ScriptView: React.FC<ScriptViewProps> = ({ analysisResult, scriptId }) => {
  const { toast } = useToast();
  const { t, locale } = useIntl();
  const { ensureCredits, charge } = useBilling();

  // Ref lock to prevent multiple simultaneous video fetch requests
  const isGettingVideoRef = useRef(false);

  // 历史查看模式状态
  const [viewMode, setViewMode] = useState<'new' | 'history'>('new');
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [historyScriptContent, setHistoryScriptContent] = useState<string>('');
  
  // 判断是否从素材库进入（通过 scriptId 判断）
  const isFromLibrary = !!scriptId;
  

  // 使用真实的产品数据替换 mockProductLibrary
  const productQuery: ProductResourceQuery = useMemo(() => ({
    pageNo: 1,
    pageSize: 100,
    status: 1, // 只获取有效状态的产品
  }), []);
  
  const { data: productListData, isLoading: isLoadingProducts } = useProductList(productQuery);
  
  // 将API返回的产品数据转换为组件需要的格式
  const productLibrary = useMemo(() => {
    if (!productListData?.records) {
      return [];
    }
    
    return productListData.records.map(product => ({
      id: String(product.id),
      name: product.productName || '',
      subtitle: product.brandName || '',
      price: product.price ? `¥${product.price}` : '',
      sales: product.sales ? t('script.productLibrary.salesCount', { count: product.sales }) : '',
      rating: product.review ? `⭐ ${product.review.toFixed(1)}` : '',
      reviews: t('script.productLibrary.reviews', { count: product.review || 0 }, '评价'),
      date: product.createTime?.split(' ')[0] || '',
      category: product.productCategory || '',
      level: '', // 产品素材库中没有level字段，可以留空或根据其他字段计算
      potential: '', // 产品素材库中没有potential字段
      description: product.productDescription || '',
      targetAudience: product.targetAudience || '',
      coreFeatures: product.productFeatures || product.sellingPoints || '',
      tags: product.tagList || []
    }));
  }, [productListData, t]);

  // 使用真实的脚本数据
  const scriptQuery: ScriptResourceQuery = useMemo(() => ({
    pageNo: 1,
    pageSize: 100,
    status: 1, // 只获取有效状态的脚本
  }), []);

  const { data: scriptListData, isLoading: isLoadingScripts } = useScriptList(scriptQuery);

  // 将API返回的脚本数据转换为组件需要的格式
  const scriptLibrary = useMemo(() => {
    if (!scriptListData?.records) {
      return [];
    }

    return scriptListData.records.map(script => ({
      id: String(script.id),
      title: script.scriptTitle || t('script.scriptLibrary.untitled', {}, '无标题脚本'),
      description: script.scriptDescription || '',
      content: script.scriptContent || '',
      wordCount: script.wordCount || 0,
      duration: script.duration || 0,
      usageCount: script.usageCount || 0,
      tags: script.tagList || [],
      createTime: script.createTime || '',
    }));
  }, [scriptListData, t]);

  const referenceScriptCatalog = useMemo<Record<string, string>>(() => ({
    'problem-solution': t(
      'script.referenceTemplates.problemSolutionExample',
      {},
      '开头放大痛点→展示失败尝试→引入产品解决方案→效果对比→行动召唤'
    ),
    'suspense-twist': t(
      'script.referenceTemplates.suspenseTwistExample',
      {},
      '先抛出意料之外的场景→营造悬念→揭示反转→解释原理→鼓励尝试'
    ),
    'rapid-multi-scene': t(
      'script.referenceTemplates.rapidMultiSceneExample',
      {},
      '高频切换多个生活场景→每个场景突出演示一个卖点→节奏加速→合并总结'
    ),
    'value-tutorial': t(
      'script.referenceTemplates.valueTutorialExample',
      {},
      '开场承诺价值→列出3个关键步骤→逐条演示→强调收益→引导收藏下单'
    ),
    'immersive-experience': t(
      'script.referenceTemplates.immersiveExperienceExample',
      {},
      '沉浸式第一视角体验→突出感官细节→传递情绪→展示使用前后→引导参与'
    )
  }), [t]);
  
  // Check for video data passed from intelligent analysis when component mounts
  React.useEffect(() => {
    const storedVideoData = sessionStorage.getItem('scriptGenerationVideoData');
    if (storedVideoData) {
      try {
        const videoData = JSON.parse(storedVideoData);
        // If there's passed video data, automatically set as current page video
        if (videoData.videoInfo || videoData.tiktokVideoData) {
          setCurrentVideoInfo(videoData.videoInfo);
          setActiveTab('current-page'); // Auto switch to current page tab
          
          // Clear sessionStorage data to avoid reuse
          sessionStorage.removeItem('scriptGenerationVideoData');
        }
      } catch (error) {
        console.error(t('script.error.videoDataParseFailed') + ':', error);
      }
    }
  }, []);
  const [productInfo, setProductInfo] = useState({
    name: '',
    features: '',
    audience: '',
    scene: '',
    notes: '',
    category: '',
    price: '',
    targetAge: '',
    brand: '',
    specialFeatures: ''
  });
  
  const [generatedScript, setGeneratedScript] = useState('');
  const [parsedScenes, setParsedScenes] = useState<any[]>([]); // 存储解析后的场景数据
  const [isGenerating, setIsGenerating] = useState(false);
  const [showScriptLoading, setShowScriptLoading] = useState(false);
  const [scriptGenerationProgress, setScriptGenerationProgress] = useState(0);
  const [scriptGenerationStatus, setScriptGenerationStatus] = useState(t('script.loading.preparing'));
  const [showScriptComplete, setShowScriptComplete] = useState(false);
  const [showVideoSourceSelector, setShowVideoSourceSelector] = useState(false);
  const [showFrameworkContent, setShowFrameworkContent] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  // 素材库集成：脚本自动保存
  const createScriptMutation = useCreateScript();
  const addTagsMutation = useAddTagsToResource();
  const { data: tagsData } = useAllTags();

  // Unified video state machine - synchronized from AnalysisView
  const [videoState, setVideoState] = useState<{
    mode: 'current' | 'link' | 'upload';
    status: 'idle' | 'loading' | 'loaded' | 'error';
    data?: {
      linkInput?: string;
      uploadedFile?: File;
      thumbnail?: string;
      duration?: string;
    };
    error?: string;
  }>(() => {
    // Default to current page mode
    return {
      mode: 'current',
      status: 'loaded',
      data: { thumbnail: '1080x1920', duration: '25s' }
    };
  });

  type GenerationStage = 'idle' | 'preflight' | 'prompting' | 'validating' | 'completed' | 'error';

  const [linkConfirmed, setLinkConfirmed] = useState(false);
  const [frameworkMode, setFrameworkMode] = useState<'original' | 'reference' | 'custom'>('original');
  const [selectedPlatform, setSelectedPlatform] = useState<'tiktok' | 'youtube' | 'instagram' | 'meta'>('tiktok');
  const [selectedReferenceTemplate, setSelectedReferenceTemplate] = useState('');
  const [selectedLibraryScriptId, setSelectedLibraryScriptId] = useState('');
  const [selectedLibraryProductId, setSelectedLibraryProductId] = useState('');
  const [customFrameworkContent, setCustomFrameworkContent] = useState('');
  const [generationStage, setGenerationStage] = useState<GenerationStage>('idle');
  const [productInfoTab, setProductInfoTab] = useState('input'); // Product info tab state
  const [scriptDuration, setScriptDuration] = useState('30'); // Script duration selection
  const [uploadedFileThumbnail, setUploadedFileThumbnail] = useState<string | null>(null);

  // 缓存上传视频的 Object URL，避免每次渲染时创建新 URL 导致视频闪现
  const uploadedVideoUrl = useMemo(() => {
    if (videoState.data?.uploadedFile) {
      return URL.createObjectURL(videoState.data.uploadedFile);
    }
    return null;
  }, [videoState.data?.uploadedFile]);

  // 清理 Object URL 防止内存泄漏
  useEffect(() => {
    return () => {
      if (uploadedVideoUrl) {
        URL.revokeObjectURL(uploadedVideoUrl);
      }
    };
  }, [uploadedVideoUrl]);

  const [currentVideoInfo, setCurrentVideoInfo] = useState<{
    url?: string;
    duration?: string;
    thumbnail?: string;
    title?: string;
  } | null>(null);
  const [tiktokVideoData, setTikTokVideoData] = useState<VideoData | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [isProcessingUrl, setIsProcessingUrl] = useState(false);
  const [isGettingCurrentVideo, setIsGettingCurrentVideo] = useState(false);
  const scriptResultRef = useRef<HTMLDivElement>(null);
  // Ref to prevent duplicate fallback attempts
  const fallbackAttemptedRef = useRef(false);

  // 历史脚本加载逻辑
  useEffect(() => {
    if (scriptId) {
      loadHistoryScript(scriptId);
    } else {
      // 切换到新建模式时，重置所有生成状态
      setViewMode('new');
      setShowScriptComplete(false);
      setShowScriptLoading(false);
      setGeneratedScript('');
      setParsedScenes([]);
      setScriptGenerationProgress(0);
      setHistoryScriptContent('');
    }
  }, [scriptId]);

  const loadHistoryScript = useCallback(async (id: number) => {
    setIsLoadingHistory(true);
    setViewMode('history');

    try {
      const { default: ResourceLibraryService } = await import('@/services/resourceLibraryService');

      // 分页查找脚本
      let found = false;
      let pageNo = 1;
      const pageSize = 100;

      while (!found) {
        const result = await ResourceLibraryService.Script.list({ pageNo, pageSize });
        const script = result.records.find((s: any) => s.id === id);

        if (script) {
          console.log('✅ [ScriptView] 找到历史脚本:', script);
          setHistoryScriptContent(script.scriptContent || '');
          setGeneratedScript(script.scriptContent || '');
          
          
          found = true;

          toast({
            title: t('script.history.loaded', {}, '历史脚本已加载'),
            description: `${t('script.history.scriptTitle')}: ${script.scriptTitle}`,
          });
          break;
        }

        // 检查是否还有下一页
        if (pageNo * pageSize >= result.total) {
          console.warn('⚠️ [ScriptView] 未找到历史脚本:', id);
          toast({
            title: t('script.history.notFound', {}, '脚本未找到'),
            description: t('script.history.notFoundDesc', {}, '无法加载该脚本'),
            variant: 'destructive',
          });
          break;
        }

        pageNo++;
      }
    } catch (error) {
      console.error('🔥 [ScriptView] 加载历史脚本失败:', error);
      toast({
        title: t('script.history.loadFailed', {}, '加载失败'),
        description: t('script.history.loadFailedDesc', {}, '无法加载历史脚本'),
        variant: 'destructive',
      });
    } finally {
      setIsLoadingHistory(false);
    }
  }, [toast, t]);

  const updateGenerationFlow = useCallback((stage: GenerationStage, status: string, progress?: number) => {
    setGenerationStage(stage);
    if (status) {
      setScriptGenerationStatus(status);
    }
    if (typeof progress === 'number') {
      setScriptGenerationProgress(progress);
    }
  }, []);

  // 生成文件缩略图的函数 - 从AnalysisView同步
  const generateFileThumbnail = useCallback(async (file: File): Promise<string | null> => {
    try {
      if (file.type.startsWith('image/')) {
        // 图片文件直接使用FileReader
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            resolve(event.target?.result as string || null);
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        });
      } else if (file.type.startsWith('video/')) {
        // Generate first frame as thumbnail for video files
        return new Promise((resolve) => {
          const video = document.createElement('video');
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          let resolved = false;

          // Timeout protection - auto return null after 10 seconds
          const timeout = setTimeout(() => {
            if (!resolved) {
              resolved = true;
              console.warn('Video thumbnail generation timeout');
              URL.revokeObjectURL(video.src);
              resolve(null);
            }
          }, 10000);

          const cleanup = () => {
            clearTimeout(timeout);
            URL.revokeObjectURL(video.src);
          };

          // When video is playable, seek to 0.1s and wait for seeked event
          video.oncanplay = () => {
            try {
              // Seek to 0.1s to avoid black frame
              video.currentTime = 0.1;
            } catch (error) {
              console.error('Failed to set video time:', error);
              if (!resolved) {
                resolved = true;
                cleanup();
                resolve(null);
              }
            }
          };

          // When seeking completed, draw current frame
          video.onseeked = () => {
            try {
              if (resolved) return;

              // Calculate canvas size based on video aspect ratio
              const maxWidth = 400;
              const maxHeight = 600;
              let width = video.videoWidth;
              let height = video.videoHeight;

              // Scale proportionally
              if (width > maxWidth) {
                height = (maxWidth / width) * height;
                width = maxWidth;
              }
              if (height > maxHeight) {
                width = (maxHeight / height) * width;
                height = maxHeight;
              }

              canvas.width = width;
              canvas.height = height;

              // Draw video current frame to canvas
              ctx?.drawImage(video, 0, 0, width, height);

              // Convert to base64
              const dataURL = canvas.toDataURL('image/jpeg', 0.9);

              resolved = true;
              cleanup();
              resolve(dataURL);
            } catch (error) {
              console.error('Failed to draw video frame:', error);
              if (!resolved) {
                resolved = true;
                cleanup();
                resolve(null);
              }
            }
          };

          video.onerror = () => {
            if (!resolved) {
              resolved = true;
              cleanup();
              resolve(null);
            }
          };

          // Set video source and load
          video.preload = 'metadata';
          video.src = URL.createObjectURL(file);
          video.load();
        });
      }
      
      // 其他文件类型返回null
      return null;
    } catch (error) {
      console.error(t('script.error.fileThumbnailFailed') + ':', error);
      return null;
    }
  }, []);

  const readFileAsBase64 = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const base64 = result.includes(',') ? result.split(',', 2)[1] : result;
        resolve(base64);
      };
      reader.onerror = () => {
        reject(new Error(t('script.error.readFileFailed', {}, '读取文件失败')));
      };
      reader.readAsDataURL(file);
    });
  }, [t]);

  // URL处理和链接验证功能 - 从AnalysisView同步
  const processUrl = useCallback(async (url: string) => {
    if (!url) return;
    
    setIsProcessingUrl(true);
    
    try {
      // 使用TikTokVideoService处理URL - 与AnalysisView保持一致
      const videoData = await tiktokVideoService.getVideoByUrl(url);

      // 更新状态
      setTikTokVideoData(videoData);

      setVideoState(prev => ({
        ...prev,
        mode: 'link',
        status: 'loaded',
        data: {
          ...prev.data,
          linkInput: url,
          thumbnail: videoData?.thumbnail || '1080x1920',
          duration: videoData?.duration || '25s'
        }
      }));
      
    } catch (error) {
      console.error(`[ScriptView] ${t('script.error.processVideoUrlFailed')}:`, error);
      
      const errorMessage = tiktokVideoService.formatError(error);
      
      // 根据错误类型提供更好的用户反馈 - 与AnalysisView保持一致
      let toastTitle = t('script.toast.processFailed');
      let toastDescription = errorMessage;

      if (errorMessage.includes(t('console.validTikTokLink', {}, '有效的TikTok'))) {
        toastTitle = t('script.toast.linkFormatError');
        toastDescription = t('script.toast.linkFormatErrorDesc');
      } else if (errorMessage.includes(t('console.network', {}, '网络'))) {
        toastTitle = t('script.toast.networkFailed');
        toastDescription = t('script.toast.networkFailedDesc');
      } else if (errorMessage.includes(t('console.videoData', {}, '视频数据'))) {
        toastTitle = t('script.toast.videoParseFailed');
        toastDescription = t('script.toast.videoParseFailedDesc');
      }
      
      setVideoState(prev => ({
        ...prev,
        status: 'error',
        error: errorMessage
      }));

      toast({
        title: toastTitle,
        description: toastDescription,
        variant: "destructive"
      });
    } finally {
      setIsProcessingUrl(false);
    }
  }, [toast]);

  const renderCurrentVideoContent = () => {
    return (
      <Card className="bg-card border-border p-4 card-elevated">
        <div className="space-y-3">
          {!currentVideoInfo ? (
            <div className="bg-muted border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:bg-muted/80 transition-colors min-h-[200px] flex flex-col items-center justify-center space-y-4">
              {!isGettingCurrentVideo && videoState.status !== 'error' && (
                <div className="text-center text-muted-foreground space-y-2">
                  <div className="text-sm">{t('analysis.instruction.tiktokPage')}</div>
                </div>
              )}
              <Button
                onClick={getCurrentVideo}
                disabled={isGettingCurrentVideo}
                className="gradient-bg text-white px-6 hover:opacity-90 disabled:opacity-50"
              >
                {isGettingCurrentVideo ? (
                  <>
                    <Loader2 size={16} className="mr-2 animate-spin" />
                    {t('analysis.videoSource.connecting')}
                  </>
                ) : (
                  <>
                    <Video size={16} className="mr-2" />
                    {t('script.getVideo', {}, '获取视频')}
                  </>
                )}
              </Button>
              {videoState.status === 'error' && videoState.error && (
                <div className="text-red-500 text-xs bg-red-50 border border-red-200 p-3 rounded mt-2 max-w-sm">
                  <div className="font-medium mb-1">{t('analysis.errors.connectionFailed', {}, '📡 连接服务失败')}</div>
                  <div>{
                    (() => {
                      const errorMsg = videoState.error || '';
                      if (errorMsg.includes('User not logged in') || errorMsg.includes('credentials expired')) {
                        return t('errors.auth.sessionExpired', {}, 'User not logged in or credentials expired');
                      }
                      return errorMsg;
                    })()
                  }</div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-center">
                <div className="w-full max-w-[220px] sm:max-w-[240px]">
                  <VideoPlayer
                    videoUrl={currentVideoInfo?.url}
                    thumbnail={currentVideoInfo?.thumbnail}
                    title={currentVideoInfo?.title}
                    duration={currentVideoInfo?.duration}
                    onError={(error) => {
                      toast({
                        title: t('analysis.toast.videoLoadFailed'),
                        description: error,
                        variant: "destructive"
                      });
                    }}
                    onLoadSuccess={() => {
                      toast({
                        title: t('analysis.toast.videoLoadSuccess'),
                        description: t('script.toast.videoReady', {}, '视频已准备就绪，可以开始播放'),
                      });
                    }}
                    className="w-full h-full"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-4 max-w-sm mx-auto">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    try {
                      chrome.runtime.sendMessage({
                        type: 'COLLECT_TO_LIBRARY',
                        data: {
                          source: 'plugin_button',
                          videoData: currentVideoInfo
                        }
                      });
                    } catch (error) {
                      toast({
                        title: t('analysis.toast.functionError'),
                        description: t('script.toast.installPlugin', {}, '请安装Creatop插件'),
                        variant: "destructive"
                      });
                    }
                  }}
                  className="border-border hover:bg-accent text-foreground"
                >
                  <Star size={12} className="mr-1" />
                  {t('script.collectToLibrary', {}, '收藏至素材库')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setCurrentVideoInfo(null);
                  }}
                  className="border-border hover:bg-accent text-foreground"
                >
                  <X size={12} className="mr-1" />
                  {t('script.clearVideo', {}, '清除视频')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    );
  };

  const renderLinkModeContent = () => {
    return (
      <Card className="bg-card border-border p-6 card-elevated">
        <div className="space-y-3">
          {/* 输入界面 - 仅在未获取到视频时显示 */}
          {!(tiktokVideoData && videoState.mode === 'link' && videoState.status === 'loaded') && (
            <>
              <div className="flex gap-2">
                <Input
                  placeholder={t('script.placeholder.enterTikTokLink', {}, '请输入TikTok/抖音视频链接...')}
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && urlInput.trim() && !isProcessingUrl) {
                      processUrl(urlInput.trim());
                    }
                  }}
                  className="bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground h-10 flex-1"
                />
                <Button
                  onClick={() => processUrl(urlInput.trim())}
                  disabled={!urlInput.trim() || isProcessingUrl}
                  size="sm"
                  className="gradient-bg text-white disabled:opacity-50 px-3 hover:opacity-90"
                >
                  {isProcessingUrl ? (
                    <>
                      <Loader2 size={14} className="mr-1 animate-spin" />
                      {t('script.parsing', {}, '解析中...')}
                    </>
                  ) : (
                    t('script.getVideo', {}, '获取视频')
                  )}
                </Button>
              </div>
            </>
          )}

          {/* 处理后的视频显示 */}
          {tiktokVideoData && videoState.mode === 'link' && videoState.status === 'loaded' && (
            <div className="space-y-4">
              <div className="flex justify-center">
                <div className="w-full max-w-[220px] sm:max-w-[240px]">
                  <VideoPlayer
                    videoUrl={tiktokVideoData.localVideoUrl || tiktokVideoData.videoUrl}
                    thumbnail={tiktokVideoData.thumbnail}
                    title={tiktokVideoData.title}
                    duration={tiktokVideoData.duration}
                    videoData={tiktokVideoData}
                    onError={(error) => {
                      toast({
                        title: t('analysis.toast.videoLoadFailed'),
                        description: error,
                        variant: "destructive"
                      });
                    }}
                    onLoadSuccess={() => {
                      toast({
                        title: t('analysis.toast.videoLoadSuccess'),
                        description: t('script.toast.videoReady', {}, '视频已准备就绪，可以开始播放'),
                      });
                    }}
                    className="w-full h-full"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-4 max-w-sm mx-auto">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    try {
                      chrome.runtime.sendMessage({
                        type: 'COLLECT_TO_LIBRARY',
                        data: {
                          source: 'plugin_button',
                          videoData: tiktokVideoData
                        }
                      });
                    } catch (error) {
                      toast({
                        title: t('analysis.toast.functionError'),
                        description: t('script.toast.installPlugin', {}, '请安装Creatop插件'),
                        variant: "destructive"
                      });
                    }
                  }}
                  className="border-border hover:bg-accent text-foreground"
                >
                  <Star size={12} className="mr-1" />
                  {t('script.collectToLibrary', {}, '收藏至素材库')}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setTikTokVideoData(null);
                    setUrlInput('');
                    setVideoState(prev => ({
                      ...prev,
                      mode: 'link',
                      status: 'idle',
                      data: undefined,
                      error: undefined
                    }));
                  }}
                  className="border-border hover:bg-accent text-foreground"
                >
                  <X size={12} className="mr-1" />
                  {t('script.clearVideo', {}, '清除视频')}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    );
  };

  // 拖拽处理函数
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      const file = files[0];
      // 处理文件上传
      setVideoState(prev => ({ ...prev, status: 'loading' }));
      try {
        // Check video compatibility if it's a video file
        if (file.type.startsWith('video/')) {
          const compatibility = await checkVideoCompatibility(file);
          if (!compatibility.supported) {
            toast({
              title: compatibility.error || t('analysis.file.formatNotSupported', {}, '视频格式不支持'),
              description: compatibility.details || t('analysis.file.formatNotSupportedDesc', {}, '请选择支持的视频格式'),
              variant: "destructive"
            });
            setVideoState(prev => ({ ...prev, status: 'idle' }));
            return;
          }
        }

        const thumbnail = await generateFileThumbnail(file);
        if (thumbnail) {
          setUploadedFileThumbnail(thumbnail);
        }
        setVideoState(prev => ({
          ...prev,
          mode: 'upload',
          status: 'loaded',
          data: {
            ...prev.data,
            uploadedFile: file,
            thumbnail: thumbnail || undefined
          }
        }));
      } catch (error) {
        setVideoState(prev => ({
          ...prev,
          status: 'error',
          error: t('script.error.fileUploadFailed', {}, '文件上传失败')
        }));
        toast({
          title: t('script.toast.uploadFailed'),
          description: t('script.toast.fileProcessFailed', {}, '文件处理失败，请重试'),
          variant: "destructive"
        });
      }
    }
  };

  const renderUploadModeContent = () => {
    return (
      <Card className="bg-card border-border p-4 card-elevated">
        <div className="space-y-3">
          {!videoState.data?.uploadedFile ? (
            <div
              className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'bg-primary/10 border-primary'
                  : 'bg-muted border-border hover:bg-muted/80'
              }`}
              onClick={() => {
                if (videoState.status === 'loading') return;
                const input = document.createElement('input');
                input.type = 'file';
                input.accept = 'video/*,image/*,.xlsx,.xls,.pdf';
                input.onchange = async (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (file) {
                    setVideoState(prev => ({ ...prev, status: 'loading' }));
                    try {
                      // Check video compatibility if it's a video file
                      if (file.type.startsWith('video/')) {
                        const compatibility = await checkVideoCompatibility(file);
                        if (!compatibility.supported) {
                          toast({
                            title: compatibility.error || t('analysis.file.formatNotSupported', {}, '视频格式不支持'),
                            description: compatibility.details || t('analysis.file.formatNotSupportedDesc', {}, '请选择支持的视频格式'),
                            variant: "destructive"
                          });
                          setVideoState(prev => ({ ...prev, status: 'idle' }));
                          return;
                        }
                      }

                      const thumbnail = await generateFileThumbnail(file);
                      if (thumbnail) {
                        setUploadedFileThumbnail(thumbnail);
                      }
                      setVideoState(prev => ({
                        ...prev,
                        mode: 'upload',
                        status: 'loaded',
                        data: {
                          ...prev.data,
                          uploadedFile: file,
                          thumbnail: thumbnail || undefined
                        }
                      }));
                    } catch (error) {
                      setVideoState(prev => ({
                        ...prev,
                        status: 'error',
                        error: t('script.error.fileUploadFailed', {}, '文件上传失败')
                      }));
                      toast({
                        title: t('script.toast.uploadFailed'),
                        description: t('script.toast.fileProcessFailed', {}, '文件处理失败，请重试'),
                        variant: "destructive"
                      });
                    }
                  }
                };
                input.click();
              }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
            >
              {videoState.status === 'loading' ? (
                <>
                  <Loader2 size={24} className="text-primary mx-auto mb-2 animate-spin" />
                  <div className="text-foreground text-sm">{t('common.uploading', {}, '正在上传文件...')}</div>
                  <div className="text-muted-foreground text-xs mt-1">{t('common.pleaseWait')}</div>
                </>
              ) : (
                <>
                  <Upload size={24} className={`mx-auto mb-2 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
                  <div className={`text-sm font-medium ${isDragging ? 'text-primary' : 'text-foreground'}`}>
                    {t('analysis.videoSource.dragOrClick', {}, '拖拽或点击上传文件')}
                  </div>
                  <div className="text-muted-foreground text-xs mt-1">{t('script.upload.supportedFormats', {}, '支持视频、图片、Excel、PDF格式')}</div>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {videoState.data?.uploadedFile?.type.startsWith('video/') ? (
                <div className="space-y-4">
                  <div className="flex justify-center">
                    <div className="w-full max-w-[220px] sm:max-w-[240px]">
                      <VideoPlayer
                        videoUrl={uploadedVideoUrl || ''}
                        thumbnail={uploadedFileThumbnail || undefined}
                        title={videoState.data.uploadedFile.name}
                        duration={t('script.unknownDuration', {}, '未知时长')}
                        onError={(error) => {
                          toast({
                            title: t('analysis.toast.videoLoadFailed'),
                            description: error,
                            variant: "destructive"
                          });
                        }}
                        onLoadSuccess={() => {
                          toast({
                            title: t('analysis.toast.videoLoadSuccess'),
                            description: t('script.toast.videoReady', {}, '视频已准备就绪，可以开始播放'),
                          });
                        }}
                        className="w-full h-full"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-4 max-w-sm mx-auto">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        try {
                          const uploadedFile = videoState.data?.uploadedFile;
                          if (!uploadedFile) {
                            toast({
                              title: t('analysis.file.noFile', {}, '请先上传文件'),
                              variant: "destructive"
                            });
                            return;
                          }

                          // 检查是否已经上传过视频
                          // @ts-ignore
                          let uploadedVideoId = window.__uploadedVideoId;
                          let canonicalUrl = '';

                          if (!uploadedVideoId) {
                            // 还没上传，先上传视频
                            toast({
                              title: t('analysis.upload.uploading', {}, '正在上传视频...'),
                              description: t('analysis.upload.pleaseWait', {}, '请稍候'),
                            });

                            const { calculateFileMD5, getVideoDuration } = await import('@/utils/fileUtils');
                            const { VideoUploadService } = await import('@/services/resourceLibraryService');

                            // 计算MD5
                            const fileMd5 = await calculateFileMD5(uploadedFile);

                            // 检查重复
                            const duplicateResult = await VideoUploadService.checkDuplicate(fileMd5);
                            
                            if (duplicateResult && duplicateResult.videoId) {
                              // 秒传：已存在相同文件
                              uploadedVideoId = duplicateResult.videoId;
                              canonicalUrl = duplicateResult.canonicalUrl;
                              console.log('⚡ 秒传成功，复用videoId:', uploadedVideoId);
                            } else {
                              // 获取视频时长
                              let duration;
                              try {
                                duration = await getVideoDuration(uploadedFile);
                              } catch (error) {
                                console.warn('⚠️ 无法获取视频时长:', error);
                              }

                              // 获取缩略图
                              const thumbnailBlob = uploadedFileThumbnail 
                                ? await fetch(uploadedFileThumbnail).then(r => r.blob())
                                : null;

                              // 上传
                              const uploadResult = await VideoUploadService.upload(
                                uploadedFile,
                                thumbnailBlob,
                                {
                                  videoTitle: uploadedFile.name,
                                  fileMd5,
                                  duration
                                }
                              );

                              uploadedVideoId = uploadResult.videoId;
                              canonicalUrl = uploadResult.canonicalUrl;
                              
                              // 保存videoId供后续使用
                              // @ts-ignore
                              window.__uploadedVideoId = uploadedVideoId;
                            }

                            console.log('✅ 视频上传成功，videoId:', uploadedVideoId);
                          }

                          // 发送收藏消息
                          chrome.runtime.sendMessage({
                            type: 'COLLECT_TO_LIBRARY',
                            data: {
                              source: 'plugin_button',
                              videoId: uploadedVideoId,
                              canonicalUrl: canonicalUrl,
                              videoData: {
                                title: uploadedFile.name,
                                thumbnail: uploadedFileThumbnail,
                                blobSize: uploadedFile.size
                              }
                            }
                          });
                          
                          toast({
                            title: t('analysis.toast.videoSavedToLibrary', {}, '✅ 视频已保存到素材库'),
                            description: t('analysis.toast.canViewInLibrary', {}, '可在素材库中查看'),
                          });
                        } catch (error) {
                          console.error('收藏至素材库失败:', error);
                          toast({
                            title: t('script.toast.saveFailed', {}, '保存失败'),
                            description: error instanceof Error ? error.message : String(error),
                            variant: "destructive"
                          });
                        }
                      }}
                      className="border-border hover:bg-accent text-foreground"
                    >
                      <Star size={12} className="mr-1" />
                      {t('script.collectToLibrary', {}, '收藏至素材库')}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setVideoState(prev => ({
                          ...prev,
                          status: 'idle',
                          data: {
                            ...prev.data,
                            uploadedFile: undefined,
                            thumbnail: undefined
                          },
                          error: undefined
                        }));
                        setUploadedFileThumbnail(null);
                      }}
                      className="border-border hover:bg-accent text-foreground"
                    >
                      <X size={12} className="mr-1" />
                      {t('script.clearVideo', {}, '清除视频')}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="bg-gradient-to-br from-gray-50 to-gray-100 border border-border/40 rounded-lg p-4 text-center">
                    {uploadedFileThumbnail ? (
                      <img
                        src={uploadedFileThumbnail}
                        alt={videoState.data?.uploadedFile?.name}
                        className="mx-auto rounded-lg max-h-40 object-cover"
                      />
                    ) : (
                      <>
                        <div className="w-32 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg mx-auto mb-2 flex items-center justify-center">
                          {videoState.data?.uploadedFile?.type.includes('pdf') ? (
                            <FileText size={32} className="text-red-500" />
                          ) : videoState.data?.uploadedFile?.type.includes('sheet') || videoState.data?.uploadedFile?.name.includes('.xlsx') ? (
                            <FileSpreadsheet size={32} className="text-green-500" />
                          ) : (
                            <FileText size={32} className="text-gray-500" />
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">{t('common.fileUploaded', {}, '文件已上传')}</div>
                      </>
                    )}
                  </div>
                </div>
              )}
              <div className="bg-accent/20 border border-accent/30 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <FileVideo size={20} className="text-accent" />
                    <div>
                      <div className="text-foreground text-sm font-medium">{videoState.data?.uploadedFile?.name}</div>
                      <div className="text-muted-foreground text-xs">{videoState.data?.uploadedFile ? `${(videoState.data.uploadedFile.size / 1024 / 1024).toFixed(2)} MB` : ''}</div>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs p-2"
                      disabled={videoState.status === 'loading'}
                      onClick={() => {
                        if (videoState.status === 'loading') return;
                        const input = document.createElement('input');
                        input.type = 'file';
                        input.accept = 'video/*,image/*,.xlsx,.xls,.pdf';
                        input.onchange = async (e) => {
                          const file = (e.target as HTMLInputElement).files?.[0];
                          if (file) {
                            setVideoState(prev => ({ ...prev, status: 'loading' }));
                            try {
                              // Check video compatibility if it's a video file
                              if (file.type.startsWith('video/')) {
                                const compatibility = await checkVideoCompatibility(file);
                                if (!compatibility.supported) {
                                  toast({
                                    title: compatibility.error || t('analysis.file.formatNotSupported', {}, '视频格式不支持'),
                                    description: compatibility.details || t('analysis.file.formatNotSupportedDesc', {}, '请选择支持的视频格式'),
                                    variant: "destructive"
                                  });
                                  setVideoState(prev => ({ ...prev, status: 'loaded' })); // Keep existing file
                                  return;
                                }
                              }

                              const thumbnail = await generateFileThumbnail(file);
                              setVideoState(prev => ({
                                ...prev,
                                status: 'loaded',
                                data: {
                                  ...prev.data,
                                  uploadedFile: file,
                                  thumbnail: thumbnail || undefined
                                }
                              }));
                              if (thumbnail) {
                                setUploadedFileThumbnail(thumbnail);
                              }
                            } catch (error) {
                              setVideoState(prev => ({
                                ...prev,
                                status: 'error',
                                error: t('script.error.fileProcessingFailed', {}, '文件处理失败')
                              }));
                            }
                          }
                        };
                        input.click();
                      }}
                    >
                      {videoState.status === 'loading' ? <Loader2 size={12} className="animate-spin" /> : <RefreshCcw size={12} />}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs p-2 text-red-600 hover:text-red-700"
                      onClick={() => {
                        setVideoState(prev => ({
                          ...prev,
                          status: 'idle',
                          data: {
                            ...prev.data,
                            uploadedFile: undefined,
                            thumbnail: undefined
                          },
                          error: undefined
                        }));
                        setUploadedFileThumbnail(null);
                      }}
                    >
                      <X size={12} />
                    </Button>
                  </div>
                </div>
                {videoState.status === 'error' && videoState.error && (
                  <div className="text-red-500 text-xs bg-red-50 border border-red-200 p-2 rounded mt-2">
                    {videoState.error}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>
    );
  };

  // 判断是否可以生成脚本
  const canGenerate = () => {
    if (isGenerating) return false;

    // 产品信息强制验证
    if (productInfoTab === 'input') {
      // 输入模式：产品名称和核心特性必填
      if (!productInfo.name?.trim()) {
        return false;
      }
      if (!productInfo.features?.trim()) {
        return false;
      }
    } else if (productInfoTab === 'reference') {
      // 引用模式：必须选择产品
      if (!selectedLibraryProductId) {
        return false;
      }
    }

    if (frameworkMode === 'reference' && !selectedLibraryScriptId) {
      return false;
    }

    if (frameworkMode === 'custom' && !customFrameworkContent.trim()) {
      return false;
    }

    return true;
  };

  // 获取验证错误信息
  const getValidationMessage = () => {
    if (productInfoTab === 'input') {
      if (!productInfo.name?.trim()) {
        return t('script.validation.nameRequired');
      }
      if (!productInfo.features?.trim()) {
        return t('script.validation.featuresRequired');
      }
    } else if (productInfoTab === 'reference') {
      if (!selectedLibraryProductId) {
        return t('script.validation.productRequired');
      }
    }

    if (frameworkMode === 'reference' && !selectedLibraryScriptId) {
      return t('script.validation.frameworkTemplateRequired', {}, '请选择脚本仿写模板');
    }

    if (frameworkMode === 'custom' && !customFrameworkContent.trim()) {
      return t('script.validation.customFrameworkRequired', {}, '请填写自定义框架内容');
    }
    return '';
  };

  // 获取当前TikTok页面视频的函数 - 使用与分析按钮一致的逻辑
  const getCurrentVideo = async () => {
    // 检查锁和状态，防止重复请求
    if (isGettingVideoRef.current || isGettingCurrentVideo) return;

    try {
      // 立即上锁
      isGettingVideoRef.current = true;
      setIsGettingCurrentVideo(true);

      toast({
        title: t('script.toast.gettingVideo'),
        description: t('script.toast.gettingVideoDesc'),
      });

      // 方法1：优先使用与分析按钮相同的消息机制（更可靠）
      const videoData = await new Promise<VideoData>((resolve, reject) => {
        chrome.runtime.sendMessage({
          type: 'GET_CURRENT_VIDEO',
          data: {
            source: 'script_view',
            autoFetch: true
          }
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('[ScriptView] Chrome runtime错误:', chrome.runtime.lastError);
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }

          if (response?.success && response.videoData) {
            console.log('✅ [ScriptView] 通过background成功获取视频');
            resolve(response.videoData);
          } else {
            console.warn('⚠️ [ScriptView] Background未返回有效数据，尝试直接获取');
            reject(new Error(response?.error || 'Failed to get video from background'));
          }
        });
      }).catch(async (bgError) => {
        console.warn('⚠️ [ScriptView] Background方案失败，使用备用方案:', bgError);
        // 方法2：回退到直接调用service
        return await tiktokVideoService.getCurrentVideo();
      });

      // 更新状态
      setTikTokVideoData(videoData);
      setCurrentVideoInfo({
        url: videoData.videoUrl,
        duration: videoData.duration,
        thumbnail: videoData.thumbnail,
        title: videoData.title
      });

      setVideoState(prev => ({
        ...prev,
        mode: 'current',
        status: 'loaded',
        data: {
          ...prev.data,
          thumbnail: videoData.thumbnail || '1080x1920',
          duration: videoData.duration || '25s'
        }
      }));

      toast({
        title: t('script.toast.getSuccess', {}, '✅ 视频获取成功'),
        description: videoData.title || t('script.toast.videoReady', {}, '视频已准备就绪'),
      });

    } catch (error) {
      console.error(t('console.getCurrentVideoError', {}, '获取当前视频错误:'), error);

      // 智能回退：如果当前页面是有效的 TikTok 视频 URL，尝试使用 AI
      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        const currentUrl = tabs[0]?.url;
        const videoIdMatch = currentUrl?.match(/\/video\/(\d+)/);

        if (videoIdMatch && currentUrl && !fallbackAttemptedRef.current) {
          console.log('🔄 [ScriptView] 检测到有效视频 URL，尝试 AI 回退方案');
          fallbackAttemptedRef.current = true;

          toast({
            title: t('script.toast.tryingFallback', {}, '🔄 尝试备用方案'),
            description: t('script.toast.tryingFallbackDesc', {}, '正在通过 AI 获取视频...'),
          });

          // 调用 getVideoByUrl，它会自动使用 AI 回退
          const videoData = await tiktokVideoService.getVideoByUrl(currentUrl);

          // 成功获取视频，更新状态
          setTikTokVideoData(videoData);
          setCurrentVideoInfo({
            url: videoData.videoUrl,
            duration: videoData.duration,
            thumbnail: videoData.thumbnail,
            title: videoData.title
          });

          setVideoState(prev => ({
            ...prev,
            mode: 'current',
            status: 'loaded',
            data: {
              ...prev.data,
              thumbnail: videoData.thumbnail || '1080x1920',
              duration: videoData.duration || '25s'
            }
          }));

          toast({
            title: t('script.toast.fallbackSuccess', {}, '✅ 备用方案成功'),
            description: t('script.toast.fallbackSuccessDesc', {
              title: videoData.title || t('script.video.defaultTitle', {}, 'TikTok视频')
            }, '已通过 AI 获取视频：{title}'),
          });

          // 重置回退标记，允许下次点击再次尝试
          fallbackAttemptedRef.current = false;

          // 成功则不显示错误提示，直接返回
          setIsGettingCurrentVideo(false);
          return;
        }
      } catch (fallbackError) {
        console.error('❌ [ScriptView] AI 回退方案也失败:', fallbackError);
        // 继续执行原有的错误处理
      }

      const errorMessage = tiktokVideoService.formatError(error);

      // 根据错误类型提供不同的提示
      const toastTitle = t('script.toast.getFailed');
      let actionButton = null;

      if (errorMessage.includes(t('console.needRefresh', {}, '刷新页面'))) {
        actionButton = {
          label: t('analysis.actions.refreshTikTok', {}, '刷新页面'),
          action: () => window.location.reload()
        };
      }

      // 重置状态
      setVideoState(prev => ({
        ...prev,
        status: 'error',
        error: errorMessage
      }));

      toast({
        title: toastTitle,
        description: errorMessage,
        variant: "destructive",
        action: actionButton ? (
          <button onClick={actionButton.action} className="underline">
            {actionButton.label}
          </button>
        ) : undefined,
      });
    } finally {
      setIsGettingCurrentVideo(false);
      isGettingVideoRef.current = false;
    }
  };

  const handleGenerate = async () => {
    const missingFields: string[] = [];

    if (productInfoTab === 'input') {
      if (!productInfo.name?.trim()) {
        missingFields.push(t('script.field.productName', {}, '产品名称'));
      }
      if (!productInfo.features?.trim()) {
        missingFields.push(t('script.field.productFeatures', {}, '核心特性'));
      }
    } else if (productInfoTab === 'reference') {
      if (!selectedLibraryProductId) {
        missingFields.push(t('script.field.selectedProduct', {}, '收藏产品'));
      }
    }

    if (frameworkMode === 'reference' && !selectedLibraryScriptId) {
      missingFields.push(t('script.field.referenceTemplate', {}, '脚本模板'));
    }

    if (frameworkMode === 'custom' && !customFrameworkContent.trim()) {
      missingFields.push(t('script.field.customFramework', {}, '自定义框架'));
    }

    if (missingFields.length > 0) {
      toast({
        title: '❌ ' + t('script.validation.title', {}, '信息不完整'),
        description: `${t('script.validation.description', {}, '请先填写以下必填项')}：\n${missingFields.join('、')}`,
        variant: 'destructive'
      });
      return;
    }

    const hasCredits = await ensureCredits(BILLING_EVENTS.SCRIPT_GENERATION);
    if (!hasCredits) {
      return;
    }

    setIsGenerating(true);
    setShowScriptLoading(true);
    updateGenerationFlow('preflight', t('script.status.preflightValidation', {}, '正在检查必填信息...'), 5);

    toast({
      title: t('script.toast.generatingScript'),
      description: t('script.toast.generatingScriptDesc'),
    });

    try {
      const limitText = (value?: string, limit = 180) => (value || '').trim().slice(0, limit);
      const duration = parseInt(scriptDuration, 10) || 30;

      updateGenerationFlow('preflight', t('script.status.collectingInputs', {}, '正在汇总产品与分析数据...'), 18);

      let resolvedProduct: ProductData;

      if (productInfoTab === 'reference' && selectedLibraryProductId) {
        const selectedProductData = productLibrary.find(p => p.id === selectedLibraryProductId);
        if (selectedProductData) {
          const derivedCategory = selectedProductData.category || identifyProductCategory(selectedProductData.name, selectedProductData.coreFeatures);
          resolvedProduct = {
            name: limitText(selectedProductData.name, 80) || t('script.product.genericProduct', {}, '通用产品'),
            category: limitText(derivedCategory, 50) || DEFAULT_CATEGORY,
            coreFeatures: limitText(selectedProductData.coreFeatures, 200) || t('script.product.highQuality', {}, '高品质产品'),
            uniqueValue: limitText(selectedProductData.potential, 160) || undefined,
            priceRange: limitText(selectedProductData.price, 60) || undefined,
            useCase: limitText(selectedProductData.description, 160) || undefined,
            notes: limitText(productInfo.notes, 200) || undefined
          };
        } else {
          resolvedProduct = {
            name: t('script.product.genericProduct', {}, '通用产品'),
            category: DEFAULT_CATEGORY,
            coreFeatures: t('script.product.highQuality', {}, '高品质产品'),
            notes: limitText(productInfo.notes, 200) || undefined
          };
        }
      } else {
        const derivedCategory = productInfo.category?.trim() || identifyProductCategory(productInfo.name || '', productInfo.features || '');
        resolvedProduct = {
          name: limitText(productInfo.name, 80) || t('script.product.genericProduct', {}, '通用产品'),
          category: limitText(derivedCategory, 50) || DEFAULT_CATEGORY,
          coreFeatures: limitText(productInfo.features, 200) || t('script.product.highQuality', {}, '高品质产品'),
          uniqueValue: limitText(productInfo.specialFeatures || productInfo.notes, 160) || undefined,
          priceRange: limitText(productInfo.price, 60) || undefined,
          useCase: limitText(productInfo.scene, 160) || undefined,
          notes: limitText(productInfo.notes, 200) || undefined
        };
      }

      if (!ScriptRewriteService.validateProductData(resolvedProduct)) {
        updateGenerationFlow('error', t('script.validation.description', {}, '产品信息不完整，请补充关键信息'), 0);
        setShowScriptLoading(false);
        toast({
          title: t('script.validation.title', {}, '信息不完整'),
          description: t('script.validation.description', {}, '产品名称、类目、核心卖点为必填项，请完善后再试'),
          variant: 'destructive'
        });
        setIsGenerating(false);
        return;
      }

      // 从素材库中获取选中的脚本内容
      const selectedScript = frameworkMode === 'reference' && selectedLibraryScriptId
        ? scriptLibrary.find(script => script.id === selectedLibraryScriptId)
        : undefined;

      const referenceScriptContent = selectedScript?.content;

      const resolvedFrameworkType = frameworkMode === 'reference'
        ? (selectedScript?.title || 'reference')
        : frameworkMode;

      updateGenerationFlow('prompting', t('script.status.matchingFramework', {}, 'AI正在匹配专业仿写框架策略...'), 38);

      const scriptRequest = createScriptRewriteRequest(
        frameworkMode,
        resolvedProduct,
        duration,
        {
          referenceScript: referenceScriptContent,
          customFramework: frameworkMode === 'custom' ? customFrameworkContent.trim() : undefined
        }
      );

      const scriptContext = {
        product: resolvedProduct,
        frameworkStrategy: {
          mode: frameworkMode,
          selectedType: resolvedFrameworkType,
          templateId: frameworkMode === 'reference' ? selectedLibraryScriptId : undefined,
          duration,
          frameworkDescription: getFrameworkDescription(frameworkMode, resolvedFrameworkType),
          customFramework: frameworkMode === 'custom' ? customFrameworkContent.trim() : undefined
        },
        referenceScript: selectedScript
          ? {
              id: selectedScript.id,
              title: selectedScript.title,
              content: referenceScriptContent
            }
          : undefined,
        productNotes: limitText(productInfo.notes, 200) || undefined,
        videoReference: currentVideoInfo
          ? {
              title: currentVideoInfo.title,
              duration: currentVideoInfo.duration,
              source: videoState.mode,
              thumbnail: currentVideoInfo.thumbnail
            }
          : null,
        scriptRequest,
        locale
      };

      updateGenerationFlow('prompting', t('script.status.connectingGeminiApi', {}, '🔗 正在连接Gemini API服务器...'), 58);

      const masterScript = await generateMasterLevelScript(scriptContext, (status: string, progress?: number) => {
        if (status) {
          setScriptGenerationStatus(status);
        }
        if (typeof progress === 'number') {
          setScriptGenerationProgress(progress);
        }
      });

      updateGenerationFlow('validating', t('script.status.validatingResult', {}, '正在校验脚本质量...'), 82);

      setGeneratedScript(masterScript);
      updateGenerationFlow('completed', t('script.status.geminiSuccess', {}, '✅ Gemini API返回成功，正在格式化脚本...'), 100);

      setShowScriptLoading(false);
      setShowScriptComplete(true);

      toast({
        title: t('script.toast.generateSuccess'),
        description: t('script.toast.generateSuccessDesc'),
      });

      // 🎯 自动保存脚本到素材库
      try {
        const scriptResource: ScriptResourceCreate = {
          scriptTitle: resolvedProduct.name ? `${resolvedProduct.name}${t('script.videoScriptSuffix')}` : t('script.videoScriptTitle'),
          scriptDescription: resolvedProduct.features || '',
          scriptContent: masterScript,
          wordCount: masterScript.length,
          duration: Math.ceil(masterScript.length / 3), // 粗略估算时长（3字/秒）
          usageCount: 0,
          status: 1,
        };

        const createdScripts = await createScriptMutation.mutateAsync([scriptResource]);

        // 如果有标签数据，自动关联标签
        if (createdScripts && createdScripts.length > 0 && tagsData) {
          const resourceId = createdScripts[0].id;
          // 根据产品类别自动关联标签
          const categoryTag = tagsData.records.find(tag => tag.tagName === resolvedProduct.category);
          if (categoryTag) {
            await addTagsMutation.mutateAsync({
              resourceId,
              resourceType: 'script',
              tagIds: [categoryTag.id],
            });
          }
          console.log('✅ [ScriptView] 脚本已自动保存到素材库', { resourceId });
        }
      } catch (saveError) {
        console.error('⚠️ [ScriptView] 脚本保存到素材库失败:', saveError);

        let errorMessage = t('script.saveError.saveFailed');
        if (saveError instanceof Error) {
          if (saveError.message.includes('401') || saveError.message.includes(t('script.saveError.notLoggedIn'))) {
            errorMessage = t('script.saveError.notLoggedInDesc');
          } else if (saveError.message.includes('404')) {
            errorMessage = t('script.saveError.apiNotFound');
          } else if (saveError.message.includes(t('script.saveError.networkError'))) {
            errorMessage = t('script.saveError.networkErrorDesc');
          } else {
            errorMessage = `${t('script.saveError.saveFailedPrefix')}${saveError.message}`;
          }
        }

        toast({
          title: t('script.saveWarning', {}, '⚠️ 素材库保存警告'),
          description: errorMessage,
          variant: 'default',
          duration: 5000,
        });
      }

      const operationSourceId = `script-${Date.now()}-${resolvedProduct.name || 'unknown'}`;
      try {
        await charge(BILLING_EVENTS.SCRIPT_GENERATION, {
          operationSourceId,
          costSourceId: scriptContext.referenceScript?.id,
          metadata: {
            frameworkMode,
            duration,
            locale,
            requestId: scriptRequest.metadata?.requestId,
          },
        });
      } catch (billingError) {
        console.warn('💸 [ScriptView] 脚本生成计费失败:', billingError);
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(t('script.error.generationFailed', {}, '脚本生成失败:'), errorMessage);

      setShowScriptLoading(false);
      updateGenerationFlow('error', errorMessage, scriptGenerationProgress);

      let errorTitle = t('script.toast.generateFailed');
      let errorDescription = t('script.toast.generateFailedDesc');

      if (errorMessage.includes(t('script.error.extensionRequired')) || errorMessage.includes('extensionRequired')) {
        errorTitle = t('script.error.extensionRequired', {}, '需要扩展环境');
        errorDescription = t('script.error.extensionRequiredDesc', {},
          '此功能需要在Chrome扩展侧边栏中使用。请确保已安装扩展并在扩展侧边栏中打开。当前将显示示例脚本。'
        );
      } else if (errorMessage.includes('API') || errorMessage.includes('Gemini')) {
        errorTitle = t('script.error.apiError', {}, 'API调用失败');
        errorDescription = errorMessage;
      } else if (errorMessage.includes('quota') || errorMessage.includes(t('script.error.quotaText'))) {
        errorTitle = t('script.error.quotaExceeded', {}, 'API配额不足');
        errorDescription = t('script.error.quotaExceededDesc', {},
          'Gemini API每日配额已用尽，请明天再试或升级配额。当前将显示示例脚本。'
        );
      }

      toast({
        title: errorTitle,
        description: errorDescription,
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // 重置脚本生成状态
  const resetScriptGeneration = () => {
    setShowScriptComplete(false);
    setShowScriptLoading(false);
    setGeneratedScript('');
    setParsedScenes([]); // 清空场景数据
    setScriptGenerationProgress(0);
    setScriptGenerationStatus(t('script.status.connectingGemini', {}, '正在连接AI服务... 预计需要30-90秒'));
    setGenerationStage('idle');
  };

  // 🎆 获取框架描述
  const getFrameworkDescription = (
    mode: 'original' | 'reference' | 'custom',
    descriptor?: string
  ): string => {
    const templateDescriptions: Record<string, string> = {
      'problem-solution': t('script.framework.problemSolution', {}, '痛点-解决模型：放大痛点后提供解决方案，造成强烈对比效果'),
      'suspense-twist': t('script.framework.suspenseTwist', {}, '悬念-反转模型：构建预期后用意外结果打破，产生情绪冲击'),
      'rapid-multi-scene': t('script.framework.rapidMultiScene', {}, '快速多场景模型：高频次场景切换，创造视觉冲击力'),
      'value-tutorial': t('script.framework.valueTutorial', {}, '价值清单/教程模型：高度浓缩、结构化的知识传递'),
      'immersive-experience': t('script.framework.immersiveExperience', {}, '沉浸式体验模型：强烈感官刺激创造身临其境的体验'),
      original: t('script.framework.original', {}, '经典短视频结构：价值输出 + 情感共鸣 + 行动引导'),
      reference: t('script.framework.reference', {}, '引用优质脚本框架：继承成功结构并深度融合目标产品'),
      custom: t('script.framework.custom', {}, '自定义框架：完全遵循用户提供的创意结构进行专业化表达')
    };

    if (mode === 'reference' && descriptor) {
      return templateDescriptions[descriptor] || templateDescriptions.reference;
    }

    if (mode === 'custom') {
      return templateDescriptions.custom;
    }

    return templateDescriptions[descriptor || mode] || templateDescriptions.original;
  };

  // 获取脚本生成所需的视频资源
  const resolveScriptVideoAsset = useCallback(async (): Promise<ScriptVideoAsset | null> => {
    try {
      const desiredDuration = parseInt(scriptDuration, 10) || undefined;

      if (videoState.mode === 'upload' && videoState.data?.uploadedFile) {
        const file = videoState.data.uploadedFile;
        if (!file.type.startsWith('video/')) {
          toast({
            title: t('script.toast.unsupportedFileType', {}, '不支持的文件类型'),
            description: t('script.toast.onlyVideoSupported', {}, '请上传视频文件以生成仿写脚本'),
            variant: 'destructive'
          });
          return null;
        }

        const base64 = await readFileAsBase64(file);
        return {
          sourceType: 'inline',
          origin: 'upload',
          base64,
          mimeType: cleanMimeType(file.type),
          title: file.name,
          durationSeconds: desiredDuration,
          thumbnail: uploadedFileThumbnail || undefined
        };
      }

      let resolvedVideo: VideoData | null = null;

      if (videoState.mode === 'link' && tiktokVideoData?.videoUrl) {
        resolvedVideo = tiktokVideoData;
      } else if (currentVideoInfo?.url) {
        resolvedVideo = {
          title: currentVideoInfo.title,
          videoUrl: currentVideoInfo.url,
          duration: currentVideoInfo.duration,
          thumbnail: currentVideoInfo.thumbnail
        };
      }

      if (!resolvedVideo) {
        try {
          const freshVideo = await tiktokVideoService.getCurrentVideo();
          if (freshVideo) {
            resolvedVideo = freshVideo;
            setCurrentVideoInfo({
              url: freshVideo.videoUrl,
              duration: freshVideo.duration,
              thumbnail: freshVideo.thumbnail,
              title: freshVideo.title
            });
            setTikTokVideoData(freshVideo);
          }
        } catch (error) {
          console.warn('⚠️ [ScriptView] 获取当前视频数据失败:', error);
        }
      }

      if (resolvedVideo?.videoUrl) {
        const numericDuration = typeof resolvedVideo.duration === 'string'
          ? Number(resolvedVideo.duration.replace(/[^\d.]/g, '')) || undefined
          : typeof resolvedVideo.duration === 'number'
          ? resolvedVideo.duration
          : undefined;

        return {
          sourceType: 'remote-url',
          origin: videoState.mode === 'link' ? 'link' : 'current',
          url: resolvedVideo.videoUrl,
          title: resolvedVideo.title,
          durationSeconds: numericDuration || desiredDuration,
          thumbnail: resolvedVideo.thumbnail
        };
      }

      toast({
        title: t('script.toast.videoMissing', {}, '未找到可用视频'),
        description: t('script.toast.videoMissingDesc', {}, '请先获取当前TikTok视频或上传视频文件后再试'),
        variant: 'destructive'
      });

      return null;
    } catch (error) {
      console.error('❌ [ScriptView] 解析视频资源失败:', error);
      toast({
        title: t('script.toast.videoProcessingFailed', {}, '视频处理失败'),
        description: error instanceof Error ? error.message : t('script.toast.videoProcessingFailedDesc', {}, '请检查视频是否可访问，然后重试'),
        variant: 'destructive'
      });
      return null;
    }
  }, [
    currentVideoInfo,
    readFileAsBase64,
    scriptDuration,
    t,
    tiktokVideoService,
    tiktokVideoData,
    toast,
    uploadedFileThumbnail,
    videoState
  ]);

  // 🔍 解析 Gemini API 错误类型，返回用户友好的错误消息
  const parseGeminiError = (error: string): string => {
    // 配额错误
    if (error.includes('quota') || error.includes('RESOURCE_EXHAUSTED')) {
      return t('script.geminiError.quotaExhausted');
    }

    // 内容安全过滤
    if (error.includes('SAFETY') || error.includes('BLOCKED') || error.includes('content filtering')) {
      return t('script.geminiError.safetyFiltered');
    }

    // 超时错误
    if (error.includes('timeout') || error.includes('TIMEOUT')) {
      return t('script.geminiError.timeout');
    }

    // API Key 错误
    if (error.includes('API key') || error.includes('UNAUTHENTICATED') || error.includes('PERMISSION_DENIED')) {
      return t('script.geminiError.apiKeyInvalid');
    }

    // JSON 解析错误
    if (error.includes('JSON') || error.includes('parse')) {
      return t('script.geminiError.formatError');
    }

    // 网络错误
    if (error.includes('network') || error.includes('Network') || error.includes('fetch failed')) {
      return t('script.geminiError.networkError');
    }

    // 默认错误消息（保留原始错误信息）
    return `${t('script.geminiError.generationFailed')}${error}`;
  };

  // 🚀 优化版脚本生成引擎 - 调用背景服务的真实Gemini API
  const generateMasterLevelScript = async (data: any, updateStatus?: (status: string, progress?: number) => void): Promise<string> => {
    try {
      console.log('🎬 [ScriptView] 开始调用优化版脚本生成API');
      updateStatus?.(t('script.status.analyzingProduct'), 62);

      updateStatus?.(t('script.status.preparingVideo'), 60);
      const videoAsset = await resolveScriptVideoAsset();

      if (!videoAsset) {
        throw new Error(t('script.error.videoAssetMissing', {}, '未找到可用的视频资源，请先在页面获取或上传视频'));
      }

      console.log('🎞️ [ScriptView] 视频资源已准备完成:', {
        sourceType: videoAsset.sourceType,
        origin: videoAsset.origin,
        hasBase64: Boolean(videoAsset.base64),
        url: videoAsset.url?.substring(0, 80)
      });

      data.scriptRequest.videoAsset = videoAsset;
      updateStatus?.(t('script.status.videoReady'), 64);

      if (!data?.scriptRequest) {
        throw new Error(t('script.error.requestDataMissing'));
      }

      const requestId = `script-${Date.now()}`;
      const videoCacheKey =
        videoAsset.sourceType === 'remote-url'
          ? videoAsset.url || 'remote-video'
          : `${videoAsset.origin}:${videoAsset.base64?.slice(0, 24) || 'inline-video'}`;

      const cacheKeyParts = [
        data.scriptRequest.frameworkType,
        data.scriptRequest.productData?.name || '',
        data.scriptRequest.videoDuration,
        data.frameworkStrategy?.templateId || '',
        data.frameworkStrategy?.customFramework || '',
        videoCacheKey
      ];
      const cacheKey = cacheKeyParts.join('|');

      const productPayload = {
        ...data.scriptRequest.productData,
        features: data.scriptRequest.productData.coreFeatures,
        coreFeatures: data.scriptRequest.productData.coreFeatures,
        uniqueValue: data.scriptRequest.productData.uniqueValue,
        priceRange: data.scriptRequest.productData.priceRange,
        useCase: data.scriptRequest.productData.useCase,
        notes: data.productNotes
      };

      const frameworkSettings = {
        type: data.frameworkStrategy?.mode || data.scriptRequest.frameworkType,
        duration: data.scriptRequest.videoDuration,
        templateId: data.frameworkStrategy?.templateId,
        referenceTemplateId: data.referenceScript?.id,
        customFramework: data.frameworkStrategy?.customFramework,
        description: data.frameworkStrategy?.frameworkDescription,
        additionalNotes: data.productNotes
      };

      const scriptRequestForBackground = {
        frameworkType: data.scriptRequest.frameworkType,
        frameworkSettings,
        productData: productPayload,
        videoDuration: data.scriptRequest.videoDuration,
        referenceContent: data.scriptRequest.referenceScript,
        videoAnalysis: data.scriptRequest.videoAnalysis,
        customFramework: data.scriptRequest.customFramework,
        locale,
        videoAsset,
        notes: data.productNotes,
        metadata: {
          requestId,
          cacheKey,
          frameworkMode: data.frameworkStrategy?.mode,
          templateId: data.frameworkStrategy?.templateId,
          productNotes: data.productNotes,
          requestedAt: Date.now(),
          disableCache: true
        }
      };

      console.log('📊 [ScriptView] 脚本生成请求参数:', {
        frameworkType: scriptRequestForBackground.frameworkType,
        productName: scriptRequestForBackground.productData?.name,
        category: scriptRequestForBackground.productData?.category,
        duration: scriptRequestForBackground.videoDuration,
        cacheKey
      });

      // 🔍 环境检测：确保在Chrome扩展环境中运行
      if (!chrome?.runtime?.id) {
        console.error('❌ [ScriptView] Chrome扩展环境未检测到');
        updateStatus?.(t('script.error.extensionOnlyFeature'), 62);
        throw new Error(
          t('script.error.extensionRequired', {},
          '此功能需要在Chrome扩展侧边栏中使用。当前环境无法连接后台服务，将使用示例脚本。')
        );
      }

      console.log('✅ [ScriptView] Chrome扩展环境验证通过, Runtime ID:', chrome.runtime.id);

      // 调用背景服务进行脚本生成
      updateStatus?.(t('script.status.sendingRequest'), 70);

      const response = await new Promise<any>((resolve, reject) => {
        chrome.runtime.sendMessage({
          type: 'GENERATE_SCRIPT_ENHANCED',
          scriptRequest: scriptRequestForBackground,
          context: {
            requestId,
            cacheKey,
            frameworkStrategy: data.frameworkStrategy,
            productNotes: data.productNotes,
            videoAsset,
            locale,
            disableCache: true
          }
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('❌ [ScriptView] 背景服务通信错误:', chrome.runtime.lastError);
            reject(new Error(chrome.runtime.lastError.message));
          } else if (response && response.success) {
            console.log('✅ [ScriptView] 脚本生成成功');
            updateStatus?.(t('script.status.apiResponseSuccess'), 76);
            resolve(response);
          } else {
            console.error('❌ [ScriptView] 脚本生成失败:', response?.error);
            // 🔍 使用错误解析函数提供友好的错误消息
            const errorMessage = response?.error ? parseGeminiError(response.error) : t('script.error.scriptGenerationFailed', {}, '脚本生成失败');
            reject(new Error(errorMessage));
          }
        });
      });

      if (response.success && response.data) {
        // 格式化脚本结果为字符串输出（使用增强版API格式）
        updateStatus?.(t('script.status.formattingScriptContent'), 88);
        const scriptResult = response.data;

        // 🎯 解析场景数据（新格式）
        const scenes = scriptResult.scriptContent?.scenes || [];
        setParsedScenes(scenes); // 保存到state供显示使用

        // 构建格式化文本
        let formattedScript = `# ${scriptResult.scriptContent?.metadata?.title || t('script.ai.professionalScript', {}, '专业脚本')}\n\n`;

        // 脚本元数据
        if (scriptResult.scriptContent?.metadata) {
          formattedScript += `## ${t('script.ai.scriptOverview', {}, '📊 脚本概览')}\n`;
          formattedScript += `${t('script.meta.productName')}${scriptResult.scriptContent.metadata.productName || 'N/A'}\n`;
          formattedScript += `${t('script.meta.targetDuration')}${scriptResult.scriptContent.metadata.duration || 0}${t('script.meta.durationSeconds')}`;
          formattedScript += `${t('script.meta.frameworkType')}${scriptResult.scriptContent.metadata.framework || 'N/A'}\n`;
          formattedScript += `${t('script.meta.viralPotential')}${scriptResult.scriptContent.metadata.viralScore || 'N/A'}/10\n`;
          formattedScript += `${t('script.meta.conversionPotential')}${scriptResult.scriptContent.metadata.conversionScore || 'N/A'}/10\n`;
          formattedScript += `${t('script.meta.generatedVersion')}${scriptResult.scriptContent.metadata.version || 'N/A'}\n\n`;
        }

        // 场景拆解（新格式）
        if (scenes.length > 0) {
          formattedScript += t('script.sceneBreakdown.title');

          scenes.forEach((scene: any, index: number) => {
            formattedScript += `${t('script.sceneBreakdown.scenePrefix')}${index + 1}: ${scene.sceneType || t('script.sceneBreakdown.sceneLabel')} (${scene.timeRange})\n`;
            formattedScript += `${t('script.sceneBreakdown.time')}${scene.startTime}s - ${scene.endTime}s (${scene.duration}s)\n`;
            formattedScript += `${t('script.sceneBreakdown.dialogue')}${scene.content || 'N/A'}\n`;
            formattedScript += `${t('script.sceneBreakdown.visualDirection')}${scene.visualDirection || 'N/A'}\n`;
            formattedScript += `${t('script.sceneBreakdown.productIntegration')}${scene.productIntegration || 'N/A'}\n`;
            formattedScript += `${t('script.sceneBreakdown.emotionalTone')}${scene.emotionalTone || 'N/A'}\n`;
            if (scene.inheritedFrom) {
              formattedScript += `${t('script.sceneBreakdown.inheritedFrom')}${scene.inheritedFrom}\n`;
            }
            if (scene.innovationPoint) {
              formattedScript += `${t('script.sceneBreakdown.innovationPoint')}${scene.innovationPoint}\n`;
            }
            formattedScript += `\n`;
          });
        }

        // 脚本分析
        if (scriptResult.scriptAnalysis) {
          formattedScript += t('script.analysis.title');

          if (scriptResult.scriptAnalysis.referenceVideoInsights) {
            formattedScript += t('script.analysis.referenceInsights');
            formattedScript += `${t('script.analysis.successGenes')}${scriptResult.scriptAnalysis.referenceVideoInsights.successGenes?.join(', ') || 'N/A'}\n`;
            formattedScript += `${t('script.analysis.hookStrategy')}${scriptResult.scriptAnalysis.referenceVideoInsights.hookStrategy || 'N/A'}\n`;
            formattedScript += `${t('script.analysis.rhythmPattern')}${scriptResult.scriptAnalysis.referenceVideoInsights.rhythmPattern || 'N/A'}\n`;
          }

          if (scriptResult.scriptAnalysis.productIntegration) {
            formattedScript += t('script.analysis.productIntegrationTitle');
            formattedScript += `${t('script.analysis.strategy')}${scriptResult.scriptAnalysis.productIntegration.strategy || 'N/A'}\n`;
            formattedScript += `${t('script.analysis.naturalness')}${scriptResult.scriptAnalysis.productIntegration.naturalness || 'N/A'}%\n`;
            formattedScript += `${t('script.analysis.keyMoments')}${scriptResult.scriptAnalysis.productIntegration.keyMoments?.join(', ') || 'N/A'}\n`;
          }
          formattedScript += `\n`;
        }

        // 执行指导
        if (scriptResult.executionGuidance) {
          formattedScript += t('script.execution.title');

          if (scriptResult.executionGuidance.shootingTips?.length > 0) {
            formattedScript += t('script.execution.shootingTips');
            scriptResult.executionGuidance.shootingTips.forEach((tip: string) => {
              formattedScript += `- ${tip}\n`;
            });
          }

          if (scriptResult.executionGuidance.editingAdvice?.length > 0) {
            formattedScript += t('script.execution.editingAdvice');
            scriptResult.executionGuidance.editingAdvice.forEach((advice: string) => {
              formattedScript += `- ${advice}\n`;
            });
          }

          if (scriptResult.executionGuidance.publishStrategy) {
            formattedScript += t('script.execution.publishStrategy');
            formattedScript += `${t('script.execution.bestTime')}${scriptResult.executionGuidance.publishStrategy.bestTime || 'N/A'}\n`;
            formattedScript += `${t('script.execution.hashtags')}${scriptResult.executionGuidance.publishStrategy.hashtags?.join(', ') || 'N/A'}\n`;
            formattedScript += `${t('script.execution.caption')}${scriptResult.executionGuidance.publishStrategy.caption || 'N/A'}\n`;
          }
        }

        // 性能预测
        if (scriptResult.performancePrediction) {
          formattedScript += t('script.performance.title');
          formattedScript += `${t('script.performance.completionRate')}${scriptResult.performancePrediction.expectedViewRate || 'N/A'}\n`;
          formattedScript += `${t('script.performance.engagementRate')}${scriptResult.performancePrediction.expectedEngagement || 'N/A'}\n`;
          formattedScript += `${t('script.performance.conversionPotential')}${scriptResult.performancePrediction.conversionPotential || 'N/A'}\n`;

          if (scriptResult.performancePrediction.abTestSuggestions?.length > 0) {
            formattedScript += t('script.performance.abTestSuggestions');
            scriptResult.performancePrediction.abTestSuggestions.forEach((suggestion: string) => {
              formattedScript += `- ${suggestion}\n`;
            });
          }
        }

        return formattedScript;
      } else {
        throw new Error(t('script.error.apiDataFormatError', {}, 'API返回数据格式异常'));
      }
      
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error('❌ [ScriptView] 脚本生成错误:', errorMessage);

      // 🔍 区分错误类型并向用户透传详细信息
      if (errorMessage.includes(t('script.error.extensionRequired')) || errorMessage.includes('extensionRequired')) {
        // 环境问题：提示用户在扩展中使用
        console.warn('⚠️ [ScriptView] 非扩展环境，使用示例脚本');
        updateStatus?.(
          t('script.error.nonExtensionEnv') +
          t('script.error.extensionRequiredShort', {}, '请在Chrome扩展侧边栏中使用以获取真实AI脚本')
        );
      } else if (errorMessage.includes('API') || errorMessage.includes('Gemini') || errorMessage.includes('quota')) {
        // API 问题：透传后台错误
        console.error('🚨 [ScriptView] Gemini API错误:', errorMessage);
        updateStatus?.(`${t('script.error.apiError')}${errorMessage}`);
      } else {
        // 其他未知错误
        console.error('🚨 [ScriptView] 未知错误:', errorMessage);
        updateStatus?.(`${t('script.error.generalError')}${errorMessage}`);
      }

      // 使用本地备用方案（带明确提示）
      console.warn('🔄 [ScriptView] 使用本地示例脚本作为备用方案');
      updateStatus?.(t('script.status.generatingSample'));
      return generateFallbackScript(data);
    }
  };

  // 🧠 智能产品类目识别函数
  const identifyProductCategory = (productName: string = '', features: string = ''): string => {
    const name = (productName || '').toLowerCase().trim();
    const featureText = (features || '').toLowerCase().trim();
    const combinedText = `${name} ${featureText}`;
    
    // 🔄 二手商品类 - 最高优先级，避免被其他类目误匹配
    if (combinedText.match(/(二手|闲置|转让|九成新|八成新|旧|用过|Pre-owned)/)) {
      return PRODUCT_CATEGORIES.PRE_OWNED.cn;
    }
    
    // 🔬 工业化工类 - 高优先级，避免与其他类目混淆
    if (combinedText.match(/(工业|化学品|化学|机械|专业设备|润滑|试剂|溶剂|化工|机器|生产线|工厂)/)) {
      return PRODUCT_CATEGORIES.INDUSTRIAL_CHEMICAL.cn;
    }
    
    // 🌾 农业用品类 - 高优先级，专门识别农业相关产品
    if (combinedText.match(/(农药|化肥|除草剂|杀虫剂|种植|农业|农资|肥料|农田|庄稼|农作物|种子|农具|播种|收获)/)) {
      return PRODUCT_CATEGORIES.AGRICULTURAL_SUPPLIES.cn;
    }
    
    // 💄 美妆护肤类 - 精准匹配美妆产品
    if (combinedText.match(/(护肤|美白|保湿|精华|面膜|洁面|防晒|化妆|口红|粉底|眼霜|乳液|爽肤|美容|护肤品|彩妆|睫毛膏|遮瑕|卸妆|BB霜|CC霜)/)) {
      return PRODUCT_CATEGORIES.BEAUTY_PERSONAL_CARE.cn;
    }
    
    // 💊 健康养生类 - 保健营养产品
    if (combinedText.match(/(保健|维生素|膳食|营养|健康|养生|减肥|瘦身|代餐|益生菌|胶原蛋白|蛋白粉|钙片|鱼油|补品)/)) {
      return PRODUCT_CATEGORIES.HEALTH.cn;
    }
    
    // 📱 手机电子类 - 消费电子产品
    if (combinedText.match(/(手机|iphone|android|华为|小米|oppo|vivo|平板|充电器|充电宝|蓝牙耳机|耳机|音响|蓝牙|无线|电子产品)/)) {
      return PRODUCT_CATEGORIES.PHONES_ELECTRONICS.cn;
    }
    
    // 💻 电脑办公类 - 办公设备
    if (combinedText.match(/(电脑|笔记本|台式机|显示器|键盘|鼠标|打印机|办公|文具|U盘|硬盘|路由器|摄像头)/)) {
      return PRODUCT_CATEGORIES.COMPUTERS_OFFICE.cn;
    }
    
    // 👗 女装内衣类 - 女性服装
    if (combinedText.match(/(女装|裙子|女士|连衣裙|上衣|衬衫|T恤|女式|内衣|文胸|内裤|睡衣|女性)/)) {
      return PRODUCT_CATEGORIES.WOMENS_FASHION.cn;
    }
    
    // 👔 男装内衣类 - 男性服装
    if (combinedText.match(/(男装|男士|西装|衬衫|领带|男式|男士内裤|男性内裤|四角裤|背心|男性服装)/)) {
      return PRODUCT_CATEGORIES.MENS_FASHION.cn;
    }
    
    // 👶 童装类 - 儿童服装
    if (combinedText.match(/(童装|儿童服装|童鞋|儿童|小孩|宝宝衣服|童裙|童裤)/)) {
      return PRODUCT_CATEGORIES.KIDS_FASHION.cn;
    }
    
    // 👟 鞋履类 - 各类鞋子
    if (combinedText.match(/(鞋子|运动鞋|皮鞋|凉鞋|靴子|高跟鞋|拖鞋|鞋|球鞋|休闲鞋|跑步鞋)/)) {
      return PRODUCT_CATEGORIES.SHOES.cn;
    }
    
    // 👜 箱包类 - 包袋箱包
    if (combinedText.match(/(包包|背包|手提包|钱包|行李箱|旅行箱|书包|公文包|单肩包|双肩包|箱包)/)) {
      return PRODUCT_CATEGORIES.LUGGAGE_BAGS.cn;
    }
    
    // 🎨 时尚配饰类 - 配饰用品
    if (combinedText.match(/(帽子|围巾|手套|腰带|墨镜|太阳镜|配饰|发饰|头饰)/)) {
      return PRODUCT_CATEGORIES.FASHION_ACCESSORIES.cn;
    }
    
    // 💍 珠宝配饰类 - 珠宝首饰
    if (combinedText.match(/(项链|戒指|手表|耳环|珠宝|饰品|手链|吊坠|胸针|首饰|钻石|黄金|白金)/)) {
      return PRODUCT_CATEGORIES.JEWELRY.cn;
    }
    
    // 🏠 家居用品类 - 日用品
    if (combinedText.match(/(家居|收纳|清洁|日用品|洗涤|清洁剂|收纳盒|整理|居家|生活用品)/)) {
      return PRODUCT_CATEGORIES.HOME_SUPPLIES.cn;
    }
    
    // 🔨 家装建材类 - 装修材料
    if (combinedText.match(/(装修|建材|涂料|油漆|瓷砖|地板|门窗|五金|螺丝|钉子|装饰材料)/)) {
      return PRODUCT_CATEGORIES.HOME_IMPROVEMENT.cn;
    }
    
    // 🛋️ 家具类 - 家具用品
    if (combinedText.match(/(家具|沙发|床|桌子|椅子|柜子|衣柜|书柜|茶几|餐桌|办公桌)/)) {
      return PRODUCT_CATEGORIES.FURNITURE.cn;
    }
    
    // 🛏️ 纺织家饰类 - 软装用品
    if (combinedText.match(/(床品|床单|被套|枕头|窗帘|地毯|抱枕|毛毯|凉席|床垫)/)) {
      return PRODUCT_CATEGORIES.TEXTILES_FURNISHINGS.cn;
    }
    
    // 🍳 厨房用品类 - 厨房用具
    if (combinedText.match(/(厨房|锅|平底锅|炒锅|餐具|碗|盘子|筷子|勺子|刀具|砧板|厨具)/)) {
      return PRODUCT_CATEGORIES.KITCHENWARE.cn;
    }
    
    // 🔌 家用电器类 - 大型电器
    if (combinedText.match(/(洗衣机|冰箱|空调|电视|微波炉|烤箱|豆浆机|榨汁机|吸尘器|净化器|电风扇|电器)/)) {
      return PRODUCT_CATEGORIES.HOUSEHOLD_APPLIANCES.cn;
    }
    
    // 🍿 食品饮料类 - 食物饮品
    if (combinedText.match(/(食品|零食|饮料|茶|咖啡|牛奶|坚果|水果|蛋糕|巧克力|糖果|酒|果汁|面条|大米)/)) {
      return PRODUCT_CATEGORIES.FOOD_BEVERAGES.cn;
    }
    
    // 🏃 运动户外类 - 运动装备
    if (combinedText.match(/(运动|健身|瑜伽|跑步|训练|器械|运动装备|户外|登山|游泳|篮球|足球|羽毛球|网球)/)) {
      return PRODUCT_CATEGORIES.SPORTS_OUTDOOR.cn;
    }
    
    // 👶 母婴用品类 - 母婴产品
    if (combinedText.match(/(母婴|婴儿|宝宝|奶粉|纸尿裤|孕妇|儿童|童车|奶瓶|婴儿床|孕妇装)/)) {
      return PRODUCT_CATEGORIES.BABY_MATERNITY.cn;
    }
    
    // 🧸 玩具爱好类 - 玩具娱乐
    if (combinedText.match(/(玩具|积木|娃娃|手办|模型|游戏|棋类|拼图|遥控|电动玩具)/)) {
      return PRODUCT_CATEGORIES.TOYS_HOBBIES.cn;
    }
    
    // 🐕 宠物用品类 - 宠物相关，优先级提升
    if (combinedText.match(/(宠物|狗粮|猫粮|猫砂|宠物玩具|狗狗|猫咪|鸟类|宠物用品|宠物食品|宠物日用品)/)) {
      return PRODUCT_CATEGORIES.PET_SUPPLIES.cn;
    }
    
    // 🚗 汽车用品类 - 汽车相关，优先级提升
    if (combinedText.match(/(汽车|车载|轮胎|机油|改装|导航|行车记录仪|汽车用品|摩托车|电动车|车用|汽车安全)/)) {
      return PRODUCT_CATEGORIES.AUTOMOTIVE_MOTORCYCLE.cn;
    }
    
    // 🔧 工具五金类 - 工具配件
    if (combinedText.match(/(工具|螺丝刀|扳手|电钻|五金|维修|DIY|钳子|锯子|锤子|工具箱)/)) {
      return PRODUCT_CATEGORIES.TOOLS_HARDWARE.cn;
    }
    
    // 📚 图书媒体类 - 书籍媒体
    if (combinedText.match(/(书籍|图书|杂志|教材|小说|漫画|音像|CD|DVD|教育|学习|培训|课程|知识|技能|考试)/)) {
      return PRODUCT_CATEGORIES.BOOKS_MEDIA.cn;
    }
    
    // 💎 收藏品类 - 收藏物品
    if (combinedText.match(/(古董|艺术品|收藏|纪念品|限量版|收藏品|邮票|钱币)/)) {
      return PRODUCT_CATEGORIES.COLLECTIBLES.cn;
    }
    
    
    // 默认返回通用生活用品
    return DEFAULT_CATEGORY.cn;
  };

  // 🎯 获取类目专属策略
  /* eslint-disable no-hardcoded-chinese/detect */
  const getCategorySpecificStrategy = (category: string) => {
    const strategies = {
      '美妆护肤': {
        targetAudience: '18-35岁爱美女性，注重颜值和肌肤护理',
        painPoints: '肌肤问题、护肤效果不明显、产品选择困难',
        conversionKeys: '前后对比效果、成分安全性、使用体验分享',
        emotionalTriggers: '变美欲望、自信提升、同龄对比',
        differentiationPoints: '成分优势、使用感受、性价比突出',
        commonScenarios: '日常护肤、化妆前后、特殊场合准备'
      },
      '健康养生': {
        targetAudience: '25-45岁健康意识人群，关注身体状况',
        painPoints: '身体亚健康、营养不均衡、生活压力大',
        conversionKeys: '权威认证、成分安全、效果数据化',
        emotionalTriggers: '健康焦虑、家人关爱、生活品质提升',
        differentiationPoints: '科学配比、天然成分、专业推荐',
        commonScenarios: '日常保健、工作疲劳、季节养护'
      },
      '数码科技': {
        targetAudience: '18-40岁数码爱好者，追求科技体验',
        painPoints: '设备老化、功能不足、性价比不高',
        conversionKeys: '功能演示、性能对比、实际体验',
        emotionalTriggers: '科技追新、效率提升、生活便利',
        differentiationPoints: '技术创新、用户体验、价格优势',
        commonScenarios: '工作办公、娱乐休闲、日常使用'
      },
      '家居用品': {
        targetAudience: '25-45岁家庭主力，注重居家品质',
        painPoints: '空间不够、收纳困难、清洁费时',
        conversionKeys: '空间改造、使用便利、品质生活',
        emotionalTriggers: '家庭温馨、生活便利、品味提升',
        differentiationPoints: '设计美观、功能实用、空间优化',
        commonScenarios: '日常居家、收纳整理、生活改善'
      },
      '服装鞋包': {
        targetAudience: '18-35岁时尚人群，追求个性表达',
        painPoints: '搭配困难、款式单调、性价比不高',
        conversionKeys: '穿搭效果、质量展示、性价比突出',
        emotionalTriggers: '时尚追求、个性表达、自信魅力',
        differentiationPoints: '设计独特、质量优良、价格实惠',
        commonScenarios: '日常穿搭、特殊场合、季节变换'
      },
      '食品饮料': {
        targetAudience: '全年龄段美食爱好者，追求口感体验',
        painPoints: '口感单调、不健康、价格昂贵',
        conversionKeys: '口感展示、健康价值、制作工艺',
        emotionalTriggers: '口感享受、健康意识、生活品质',
        differentiationPoints: '口味独特、健康营养、工艺精良',
        commonScenarios: '日常饮食、休闲零食、社交分享'
      },
      '母婴用品': {
        targetAudience: '25-40岁新手父母，关注孩子健康成长',
        painPoints: '产品安全、使用便利、性价比考虑',
        conversionKeys: '安全认证、使用便利、专家推荐',
        emotionalTriggers: '对孩子的爱、安全焦虑、成长见证',
        differentiationPoints: '材质安全、设计贴心、品牌可信',
        commonScenarios: '日常护理、成长发育、亲子互动'
      },
      '运动健身': {
        targetAudience: '18-40岁运动爱好者，追求健康生活',
        painPoints: '运动效果不佳、装备不专业、坚持困难',
        conversionKeys: '效果展示、专业性能、使用体验',
        emotionalTriggers: '健康追求、身材焦虑、运动成就',
        differentiationPoints: '专业性能、舒适体验、耐用品质',
        commonScenarios: '健身锻炼、户外运动、专业训练'
      },
      '教育学习': {
        targetAudience: '学生及终身学习者，追求知识提升',
        painPoints: '学习效率低、资源质量差、成本高昂',
        conversionKeys: '学习效果、权威性、实用价值',
        emotionalTriggers: '知识渴望、成长焦虑、能力提升',
        differentiationPoints: '内容优质、方法科学、价格合理',
        commonScenarios: '日常学习、技能提升、考试准备'
      },
      '生活用品': {
        targetAudience: '18-50岁生活消费者，追求生活便利',
        painPoints: '生活不便、品质不高、性价比不足',
        conversionKeys: '实用价值、品质保证、便利体验',
        emotionalTriggers: '生活改善、便利追求、品质提升',
        differentiationPoints: '实用性强、品质可靠、价格合理',
        commonScenarios: '日常生活、品质改善、便利需求'
      },
      '农业用品': {
        targetAudience: '农业从业者和爱好者，追求增产增效',
        painPoints: '产量不高、病虫害严重、成本控制困难',
        conversionKeys: '效果展示、专业数据、成本效益',
        emotionalTriggers: '增产渴望、专业认同、成本焦虑',
        differentiationPoints: '专业配方、效果显著、性价比高',
        commonScenarios: '农田管理、病虫害防治、增产增收'
      },
      '工业化工': {
        targetAudience: '专业从业人员，追求效率和安全',
        painPoints: '效率不高、安全风险、成本控制',
        conversionKeys: '专业效果、安全保障、成本控制',
        emotionalTriggers: '专业信任、安全意识、效率追求',
        differentiationPoints: '专业品质、安全可靠、效率提升',
        commonScenarios: '工业生产、专业应用、技术升级'
      }
    };
    
    return strategies[category] || {
      targetAudience: '18-35岁都市人群，追求生活品质',
      painPoints: '生活不便、品质不高、价格昂贵',
      conversionKeys: '实用价值、品质体验、性价比优势',
      emotionalTriggers: '生活改善、品质提升、便利追求',
      differentiationPoints: '品质优良、设计贴心、价格合理',
      commonScenarios: '日常生活、品质改善、便利需求'
    };
  };
  /* eslint-enable no-hardcoded-chinese/detect */

  // 🎨 获取详细框架描述
  /* eslint-disable no-hardcoded-chinese/detect */
  const getDetailedFrameworkDescription = (frameworkType: string) => {
    const descriptions = {
      'problem-solution': {
        name: '痛点-解决模型',
        description: '先放大用户痛点，再展示解决方案，形成强烈对比效果',
        coreLogic: '痛点共鸣 → 问题放大 → 解决方案 → 效果对比 → 行动召唤',
        bestFor: '功能性产品、问题导向型消费、注重实用价值的用户群体'
      },
      'suspense-twist': {
        name: '悬念-反转模型', 
        description: '构建悬念预期，用意外反转打破常规，制造情绪冲击',
        coreLogic: '悬念设置 → 预期构建 → 反转揭晓 → 情绪爆发 → 记忆强化',
        bestFor: '创新产品、娱乐性内容、追求新奇体验的年轻用户'
      },
      'rapid-multi-scene': {
        name: '快速多场景模型',
        description: '高频次场景切换，创造视觉冲击力和信息密度',
        coreLogic: '场景1 → 快切场景2 → 快切场景3 → 节奏加速 → 高潮收尾',
        bestFor: '多功能产品、生活方式类、注意力分散的移动端用户'
      },
      'value-tutorial': {
        name: '价值清单/教程模型',
        description: '结构化展示价值点，以教学形式传递信息',
        coreLogic: '价值承诺 → 要点列举 → 逐步演示 → 总结强化 → 学习转化',
        bestFor: '知识型产品、技能类服务、学习导向的理性消费者'
      },
      'immersive-experience': {
        name: '沉浸式体验模型',
        description: '强烈感官刺激，营造身临其境的使用体验',
        coreLogic: '环境营造 → 感官调动 → 体验沉浸 → 情感共鸣 → 欲望激发',
        bestFor: '体验型产品、情感消费、追求感受和氛围的用户群体'
      },
      'original': {
        name: '经典短视频结构',
        description: '价值输出+情感共鸣+行动引导的经典三段式结构',
        coreLogic: '吸引注意 → 价值展示 → 情感连接 → 信任建立 → 行动引导',
        bestFor: '通用型产品、品牌建设、平衡理性和感性需求的大众用户'
      }
    };
    
    return descriptions[frameworkType] || descriptions.original;
  };
  /* eslint-enable no-hardcoded-chinese/detect */

  // 🎨 创建AI优化提示词 - 专为AI调优，稳定输出结构化结果
  /* eslint-disable no-hardcoded-chinese/detect */
  const createGeminiOptimizedPrompt = (data: any): string => {
    // 🧠 智能产品类目识别
    const productCategory = identifyProductCategory(data.product.name, data.product.coreFeatures);

    // 🎯 获取类目专属策略
    const categoryStrategy = getCategorySpecificStrategy(productCategory);

    // 🎨 构建完整框架类型说明
    const frameworkTypeDescription = getDetailedFrameworkDescription(data.frameworkStrategy.selectedType);

    // 📊 根据视频时长智能推荐分镜数量（精简版）
    const duration = parseInt(data.frameworkStrategy.duration) || 30;
    const recommendedSceneCount = duration <= 15 ? '2' :
                                  duration <= 30 ? '2-3' :
                                  duration <= 45 ? '3-4' :
                                  duration <= 60 ? '4-5' : '5-6';
    const sceneGuidance = `
**📊 分镜数量规划（基于${duration}秒时长）**
- 推荐分镜数: ${recommendedSceneCount}个场景（精简高效）
- 平均每镜: ${Math.round(duration / parseInt(recommendedSceneCount.split('-')[1] || recommendedSceneCount))}秒左右
- 节奏把控: ${duration <= 20 ? '快节奏，开场3秒抓人' : duration <= 40 ? '中等节奏，重点突出' : '舒缓节奏，完整叙事'}
- **核心爆点**: 必须明确标注哪个分镜是核心爆点（通常在前3秒或中间高潮）`;

    // 🎭 构建参考视频信息
    const referenceSourceLabel = (() => {
      if (!data.videoReference) return '';
      switch (data.videoReference.source) {
        case 'upload':
          return t('script.video.source.upload', {}, '用户上传的视频文件');
        case 'link':
          return t('script.video.source.link', {}, '指定链接的视频');
        case 'current':
        default:
          return t('script.video.source.current', {}, '当前页面的视频');
      }
    })();

    const videoReferenceInfo = data.videoReference ? `
**🎥 参考视频信息**
- 视频标题: "${data.videoReference.title || t('script.video.defaultTitle', {}, 'TikTok视频')}"
- 视频时长: ${data.videoReference.duration || t('script.video.unknownDuration', {}, '未知时长')}
- 视频来源: ${referenceSourceLabel}
- 仿写策略: 深度结合参考视频画面逻辑和节奏，重塑为专属脚本
- 重要说明: 仿写不是照搬，而是提取成功元素后创新演绎` : `
**🎥 参考素材状态**
- 创作模式: 原创脚本生成
- 设计依据: ${frameworkTypeDescription.name}框架 + ${productCategory}类目最佳实践
- 创新重点: 结合产品特色和目标受众偏好`;

    return `# 🎬 TikTok爆款脚本创作引擎 v4.0（精简高效版）

你是专业的短视频脚本创作大师，专注核心创作原则：
✅ 深度理解${productCategory}类产品特点和用户心理
✅ 精通${frameworkTypeDescription.name}创作框架实战应用
✅ 擅长情感化叙事和视觉化场景设计
✅ 精准把控视频节奏和核心爆点

## 📋 任务配置参数

**🎯 产品分析档案**
- 产品全称: "${data.product.name}"
- 智能分类: ${productCategory}类目 (AI算法识别)
- 核心价值: ${data.product.coreFeatures || '待AI智能补充推导'}
- 目标用户: ${data.product.targetAudience || categoryStrategy.targetAudience}
- 应用场景: ${data.product.usageScenario || categoryStrategy.commonScenarios}

**🎨 创作框架配置**
- 选用框架: ${frameworkTypeDescription.name}
- 框架核心: ${frameworkTypeDescription.coreLogic}
- 最佳适用: ${frameworkTypeDescription.bestFor}
- 目标时长: ${duration}秒黄金节奏
${sceneGuidance}
${videoReferenceInfo}

**💡 ${productCategory}类目专属洞察**
- 核心痛点: ${categoryStrategy.painPoints}
- 转化密码: ${categoryStrategy.conversionKeys}
- 情感按钮: ${categoryStrategy.emotionalTriggers}
- 差异化点: ${categoryStrategy.differentiationPoints}

## 🎯 输出格式要求（必须严格遵循）

**关键要求:**
1. 仅输出纯净的JSON格式，不要任何其他文字
2. 不要使用代码块标记（如：\`\`\`json\`\`\`）
3. 确保JSON结构完整且可解析
4. 所有字段必须填充实际内容，不能为空或使用占位符
5. 分镜数量必须符合${recommendedSceneCount}个场景的建议范围

**必须按照以下JSON结构输出：**

{
  "scriptAnalysis": {
    "frameworkMatch": "说明为什么${frameworkTypeDescription.name}框架适合${data.product.name}产品，不少于50字",
    "targetAudienceInsight": "深入分析${categoryStrategy.targetAudience}的消费心理和行为特征，不少于50字",
    "coreHighlight": "本脚本的核心爆点设计思路和预期效果，不少于50字"
  },
  "detailedScript": {
    "duration": "${duration}秒",
    "sceneCount": "${recommendedSceneCount}个场景（必须在此范围内）",
    "scenes": [
      {
        "timeRange": "具体时间段（如0-3秒）",
        "isHighlight": true,
        "highlightReason": "核心爆点：说明为什么这是爆点分镜，如何吸引用户（仅isHighlight为true时必填）",
        "visualDescription": "画面描述，包括环境、动作、构图等关键视觉要素，不少于50字",
        "dialogue": "口播台词内容，必须自然生动、口语化，不少于20字",
        "subtitle": "字幕文案，简洁有力，突出关键信息",
        "musicSuggestion": "BGM风格和情绪描述",
        "keyPoint": "本场景的核心作用和情感推进目标"
      }
    ]
  },
  "productionEssentials": {
    "visualStyle": "整体视觉风格和色调方案",
    "audioStyle": "BGM和音效的整体策略"
  },
  "performanceTarget": {
    "expectedCompletion": "预期完播率（如75%）",
    "expectedEngagement": "预期互动率（如8%）",
    "keyOptimization": "提升数据表现的3个核心建议"
  },
  "marketingTips": {
    "hashtags": ["#推荐标签1", "#推荐标签2", "#推荐标签3"],
    "postingTime": "最佳发布时间段"
  }
}

## ⚡ 创作核心原则（必须严格遵守）

1. **3秒爆点法则**: 前3秒必须是核心爆点，立即抓住用户注意力，标记isHighlight为true
2. **精简高效**: 生成${recommendedSceneCount}个精彩分镜，每个分镜都有明确目标，避免冗余
3. **爆点标注**: 必须明确标注哪个分镜是核心爆点（通常是开场或中间高潮）
4. **自然对话**: 台词口语化、生活化，避免硬广和官方腔调
5. **整体完整**: 确保开场吸引、中间推进、结尾行动引导的完整节奏
6. **字符要求**: visualDescription不少于50字，dialogue不少于20字

## 🎯 ${productCategory}类目关键策略

- 痛点共鸣: ${categoryStrategy.painPoints}
- 转化密码: ${categoryStrategy.conversionKeys}
- 情感触发: ${categoryStrategy.emotionalTriggers}

## 💡 爆点设计要点

- 开场爆点(0-3秒): 视觉冲击或情感共鸣，立即抓人
- 中间爆点(如有): 产品价值或使用效果的高潮展示
- 每个爆点分镜必须设置isHighlight=true并说明highlightReason

现在请为"${data.product.name}"创作${duration}秒专业脚本，生成${recommendedSceneCount}个分镜，明确标注核心爆点，严格按照JSON格式输出。`;
  };
  /* eslint-enable no-hardcoded-chinese/detect */

  // 🚀 调用AI服务 - 专业脚本生成
  const callGeminiScriptService = async (prompt: string): Promise<string> => {
    // AI 调用配置
    const geminiConfig = {
      model: 'gemini-3-flash-preview',
      temperature: 0.7, // 创意与一致性平衡
      top_p: 0.8,
      top_k: 40,
      max_tokens: 4096, // 支持长脚本输出
      response_format: 'text'
    };
    
    try {
      // 这里集成真实Gemini API调用
      // const response = await fetch('/api/gemini/generate', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ prompt, config: geminiConfig })
      // });
      // const result = await response.json();
      // return result.content;
      
      // 目前使用增强的本地生成器模拟Gemini输出
      throw new Error(t('script.error.useLocalGenerator', {}, '使用增强本地生成器'));
    } catch (error) {
      throw new Error(t('script.error.geminiUnavailable', {}, 'Gemini服务暂不可用，使用本地生成器'));
    }
  };

  // 🛠️ 增强备用脚本生成器 - 模拟Gemini级别输出质量
  const generateFallbackScript = (data: any): string => {
    const { product, frameworkStrategy, videoReference } = data;
    const duration = frameworkStrategy.duration;
    const frameworkType = frameworkStrategy.selectedType;
    
    // 🧠 智能产品类目识别
    const productCategory = identifyProductCategory(product.name, product.coreFeatures);
    const categoryStrategy = getCategorySpecificStrategy(productCategory);
    const frameworkDesc = getDetailedFrameworkDescription(frameworkType);
    
    // 📊 根据时长和框架智能调整场景规划（精简版）
    let sceneCount = 2;
    let sceneTemplate = [];
    let pacing = '';

    if (duration <= 15) {
      sceneCount = 2;
      sceneTemplate = [t('script.scene.time_0_3s'), t('script.scene.time_3_15s')];
      pacing = t('script.pacing.fastImpact');
    } else if (duration <= 30) {
      sceneCount = 3;
      sceneTemplate = [t('script.scene.time_0_3s'), t('script.scene.time_3_20s'), t('script.scene.time_20_30s')];
      pacing = t('script.pacing.goldenRhythm');
    } else if (duration <= 45) {
      sceneCount = 4;
      sceneTemplate = [t('script.scene.time_0_3s'), t('script.scene.time_3_20s'), t('script.scene.time_20_35s'), t('script.scene.time_35_45s')];
      pacing = t('script.pacing.balancedRhythm');
    } else if (duration <= 60) {
      sceneCount = 5;
      sceneTemplate = [t('script.scene.time_0_5s'), t('script.scene.time_5_20s'), t('script.scene.time_20_35s'), t('script.scene.time_35_50s'), t('script.scene.time_50_60s')];
      pacing = t('script.pacing.deepNarrative');
    } else {
      sceneCount = 6;
      sceneTemplate = [t('script.scene.time_0_8s'), t('script.scene.time_8_30s'), t('script.scene.time_30_50s'), t('script.scene.time_50_70s'), t('script.scene.time_70_90s'), t('script.scene.time_90_120s')];
      pacing = t('script.pacing.completeTutorial');
    }

    // 根据框架类型生成不同的内容结构
    let frameworkDescription = t('script.framework.classicStructure');
    let keyStrategy = t('script.strategy.valueEmotion');

    switch (frameworkType) {
      case 'problem-solution':
        frameworkDescription = t('script.framework.problemSolution');
        keyStrategy = t('script.strategy.painSolution');
        break;
      case 'suspense-twist':
        frameworkDescription = t('script.framework.suspenseTwist');
        keyStrategy = t('script.strategy.suspenseReveal');
        break;
      case 'rapid-multi-scene':
        frameworkDescription = t('script.framework.rapidMultiScene');
        keyStrategy = t('script.strategy.sceneImpact');
        break;
      case 'value-tutorial':
        frameworkDescription = t('script.framework.valueTutorial');
        keyStrategy = t('script.strategy.valuePresentation');
        break;
      case 'immersive-experience':
        frameworkDescription = t('script.framework.immersiveExperience');
        keyStrategy = t('script.strategy.sensoryConnection');
        break;
    }

    // 🎨 构建专业级脚本输出 - 美观如智能分析结果
    return `${t('script.report.title')}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${t('script.report.analysisOverview')}

${t('script.report.productInfo')}
• ${t('script.label.productName')}：${product.name || t('script.product.smartProduct')}${product.brand ? ` (${product.brand})` : ''}
• ${t('script.label.productCategory')}：${productCategory} (${t('script.product.aiRecognized')})
• ${t('script.label.priceRange')}：${product.price || t('script.product.priceDiscount')}
• ${t('script.label.coreFeatures')}：${product.coreFeatures || categoryStrategy.conversionKeys}
• ${t('script.label.specialFeatures')}：${product.specialFeatures || t('script.product.multipleAdvantages')}
• ${t('script.label.targetAudience')}：${product.targetAudience || categoryStrategy.targetAudience}
• ${t('script.label.targetAge')}：${product.targetAge || t('script.product.widelyApplicable')}

${t('script.report.creativeStrategy')}
• ${t('script.label.imitationFramework')}：${frameworkDesc.name}
• ${t('script.label.scriptDuration')}：${duration}${t('script.label.seconds')} (${pacing})
• ${t('script.label.scenePlanning')}：${sceneCount}${t('script.label.preciseScenes')}
• ${t('script.label.coreLogic')}：${frameworkDesc.coreLogic}
• ${t('script.label.applicableScenarios')}：${frameworkDesc.bestFor}

${t('script.report.categoryStrategy')}
• ${t('script.label.painPoints')}：${categoryStrategy.painPoints}
• ${t('script.label.conversionKeys')}：${categoryStrategy.conversionKeys}
• ${t('script.label.emotionalTriggers')}：${categoryStrategy.emotionalTriggers}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${t('script.report.sceneScript')}

| ${t('script.table.timeRange')} | ${t('script.table.visual')} | ${t('script.table.action')} | ${t('script.table.dialogue')} | ${t('script.table.subtitle')} | ${t('script.table.music')} | ${t('script.table.tip')} |
|-------|---------|---------|---------|---------|---------|---------|
${sceneTemplate.map((timeRange, index) => {
  const sceneData = generateSceneContent(timeRange, index, frameworkType, productInfo, duration);
  return `| ${timeRange} | ${sceneData.scene} | ${sceneData.action} | "${sceneData.dialogue}" | ${sceneData.subtitle} | ${sceneData.music} | ${sceneData.tip} |`;
}).join('\n')}

${t('script.report.productionGuide')}

${t('script.report.visualStyle')}
- ${t('script.guide.lighting')}
- ${t('script.guide.tone')}${productInfo.audience || t('script.label.targetAudience')}${t('script.guide.preference')}
- ${t('script.guide.composition')}

${t('script.report.audioDesign')}
- ${t('script.guide.bgm')}
- ${t('script.guide.soundEffect')}
- ${t('script.guide.voiceover')}

${t('script.report.postEditing')}
- ${t('script.guide.transition')}${frameworkDescription}${t('script.guide.characteristics')}
- ${t('script.guide.subtitle')}
- ${t('script.guide.effects')}

${t('script.report.expectedMetrics')}
- ${t('script.metrics.completionRate')} ${duration <= 15 ? '85%+' : duration <= 30 ? '75%+' : duration <= 60 ? '65%+' : '55%+'}
- ${t('script.metrics.engagementRate')} ${duration <= 15 ? '8%+' : duration <= 30 ? '6%+' : duration <= 60 ? '5%+' : '4%+'}
- ${t('script.metrics.conversionRate')} ${duration <= 15 ? '3%+' : duration <= 30 ? '4%+' : duration <= 60 ? '5%+' : '6%+'}

${t('script.report.recommendedTags')}
#${productInfo.name || t('script.tags.productRecommendation')} #${frameworkDescription.replace(/[^\u4e00-\u9fa5a-zA-Z]/g, '')} #${duration}${t('script.label.secondsVideo')} #${t('script.tags.plantGrass')} #${t('script.tags.goodiesShare')}

${productInfo.notes ? `\n${t('script.report.specialNotes')}\n${productInfo.notes}` : ''}

---
${t('script.report.aiGenerated')}`;
  };

  // 生成场景内容的辅助函数
  const generateSceneContent = (timeRange: string, index: number, frameworkType: string, productInfo: any, duration: number) => {
    // 这里可以根据不同框架类型生成不同的场景内容
    // 为了简化，这里提供一个基础版本
    const scenes = {
      scene: index === 0 ? t('script.scene.openingCloseup') :
             index === 1 ? t('script.scene.problemOrIntro') :
             index === 2 ? t('script.scene.coreValue') :
             index === Math.floor(duration/10) ? t('script.scene.effectDemo') : t('script.scene.interactionCall'),
      action: index === 0 ? t('script.action.confidentSmile') :
              index === 1 ? t('script.action.showConcern') :
              index === 2 ? t('script.action.professionalDemo') :
              t('script.action.satisfiedGesture'),
      dialogue: index === 0 ? `${productInfo.name}${t('script.dialogue.productGreat')}` :
                index === 1 ? t('script.dialogue.haveProblem') :
                index === 2 ? `${t('script.dialogue.usedPrefix')}${productInfo.name}${t('script.dialogue.usedSuffix')}` :
                t('script.dialogue.rememberLike'),
      subtitle: index === 0 ? t('script.subtitle.stunningOpening') :
                index === 1 ? t('script.subtitle.resonance') :
                index === 2 ? t('script.subtitle.coreValue') :
                t('script.subtitle.interactionGuide'),
      music: index === 0 ? t('script.music.upbeatOpening') :
             index === 1 ? t('script.music.softBackground') :
             index === 2 ? t('script.music.inspirational') :
             t('script.music.warmEnding'),
      tip: index === 0 ? t('script.tip.grab3s') :
           index === 1 ? t('script.tip.emotionalConnection') :
           index === 2 ? t('script.tip.highlightValue') :
           t('script.tip.guideInteraction')
    };

    return scenes;
  };

  // 🕰️ 获取最佳发布时机
  const getOptimalPostingTime = (audience: string): string => {
    if (audience.includes('18-25')) return t('script.posting.time.18-25');
    if (audience.includes('25-35')) return t('script.posting.time.25-35');
    return t('script.posting.time.default');
  };

  // 🏷️ 获取标签策略
  const getHashtagStrategy = (frameworkType: string): string => {
    const strategies = {
      'problem-solution': t('script.hashtag.problemSolution'),
      'suspense-twist': t('script.hashtag.suspenseTwist'),
      'rapid-multi-scene': t('script.hashtag.rapidMultiScene'),
      'value-tutorial': t('script.hashtag.valueTutorial'),
      'immersive-experience': t('script.hashtag.immersiveExperience'),
      'original': t('script.hashtag.original')
    };
    return strategies[frameworkType as keyof typeof strategies] || t('script.hashtag.default');
  };

  // 复制脚本内容为结构化文本
  const handleCopyScript = useCallback(() => {
    try {
      let copyText = '';

      // 如果有解析后的场景数据，使用parsedScenes
      if (parsedScenes && parsedScenes.length > 0) {
        /* eslint-disable no-hardcoded-chinese/detect */
        copyText = parsedScenes.map((scene, index) => {
          let sceneText = t('script.copy.scene', { index: index + 1 }, `【第${index + 1}个分镜】\n`);
          sceneText += t('script.copy.time', {}, '时间: ') + `${scene.timeRange || `${scene.startTime}s - ${scene.endTime}s`}\n`;
          sceneText += t('script.copy.visual', {}, '画面: ') + `${scene.visualDescription || scene.visualDirection || ''}\n`;
          sceneText += t('script.copy.action', {}, '人物动作: ') + `${scene.characterActions || ''}\n`;
          sceneText += t('script.copy.originalDialogue', {}, '原文台词: ') + `${scene.originalDialogue || ''}\n`;
          sceneText += t('script.copy.chineseDialogue', {}, '中文台词: ') + `${scene.chineseDialogue || scene.dialogue || ''}\n`;
          sceneText += t('script.copy.subtitle', {}, '字幕文字: ') + `${scene.subtitleText || scene.chineseDialogue || ''}\n`;
          sceneText += t('script.copy.production', {}, '制作要点: ') + `${scene.productionNotes || scene.productIntegration || scene.innovationPoint || ''}\n`;
          return sceneText;
        }).join('\n');
        /* eslint-enable no-hardcoded-chinese/detect */
      } else {
        // 如果没有parsedScenes，使用generatedScript原始文本
        copyText = generatedScript || '';
      }

      navigator.clipboard.writeText(copyText).then(() => {
        toast({
          title: t('common.copySuccess', {}, '复制成功'),
          description: t('script.copySuccessDesc', {}, '脚本内容已复制到剪贴板'),
        });
      }).catch((error) => {
        console.error('复制失败:', error);
        toast({
          title: t('common.copyFailed', {}, '复制失败'),
          description: t('script.copyFailedDesc', {}, '无法复制到剪贴板'),
          variant: 'destructive',
        });
      });
    } catch (error) {
      console.error('复制脚本失败:', error);
      toast({
        title: t('common.error', {}, '错误'),
        description: t('script.copyError', {}, '复制脚本时发生错误'),
        variant: 'destructive',
      });
    }
  }, [parsedScenes, generatedScript, toast, t]);

  // 下载脚本为Excel
  const handleDownloadScript = useCallback(async () => {
    try {
      toast({
        title: t('script.download.generating', {}, '正在生成Excel文件'),
        description: t('script.download.generatingDesc', {}, '请稍候...'),
      });

      const timestamp = new Date();
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Creatop';
      workbook.created = timestamp;

      const worksheet = workbook.addWorksheet(t('script.download.sheetName', {}, '脚本仿写'), {
        properties: { defaultRowHeight: 20 }
      });

      // 设置列宽
      worksheet.columns = [
        { width: 15 },  // A列：分镜序号
        { width: 18 },  // B列：字段名
        { width: 100 }  // C列：内容值
      ];

      // 定义样式
      const styles = {
        mainTitle: {
          font: { name: 'Microsoft YaHei', size: 18, bold: true, color: { argb: 'FFFFFFFF' } },
          fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF4A90E2' } },
          alignment: { vertical: 'middle' as const, horizontal: 'center' as const },
          border: {
            top: { style: 'thin' as const, color: { argb: 'FF000000' } },
            left: { style: 'thin' as const, color: { argb: 'FF000000' } },
            bottom: { style: 'thin' as const, color: { argb: 'FF000000' } },
            right: { style: 'thin' as const, color: { argb: 'FF000000' } }
          }
        },
        sectionTitle: {
          font: { name: 'Microsoft YaHei', size: 13, bold: true, color: { argb: 'FFFFFFFF' } },
          fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FF7B68EE' } },
          alignment: { vertical: 'middle' as const, horizontal: 'center' as const, wrapText: true },
          border: {
            top: { style: 'thin' as const, color: { argb: 'FF000000' } },
            left: { style: 'thin' as const, color: { argb: 'FF000000' } },
            bottom: { style: 'thin' as const, color: { argb: 'FF000000' } },
            right: { style: 'thin' as const, color: { argb: 'FF000000' } }
          }
        },
        fieldName: {
          font: { name: 'Microsoft YaHei', size: 11, bold: true, color: { argb: 'FF2C3E50' } },
          fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFF5F7FA' } },
          alignment: { vertical: 'middle' as const, horizontal: 'left' as const, wrapText: true },
          border: {
            top: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            left: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            bottom: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            right: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } }
          }
        },
        dataValue: {
          font: { name: 'Microsoft YaHei', size: 11 },
          alignment: { vertical: 'middle' as const, horizontal: 'left' as const, wrapText: true },
          border: {
            top: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            left: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            bottom: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            right: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } }
          }
        }
      };

      let currentRow = 1;

      // 标题行
      const titleRow = worksheet.getRow(currentRow);
      titleRow.height = 40;
      worksheet.mergeCells(currentRow, 1, currentRow, 3);
      const titleCell = worksheet.getCell(currentRow, 1);
      titleCell.value = t('script.download.title', {}, '脚本仿写报告');
      titleCell.font = styles.mainTitle.font;
      titleCell.fill = styles.mainTitle.fill;
      titleCell.alignment = styles.mainTitle.alignment;
      titleCell.border = styles.mainTitle.border;
      currentRow++;

      // 空行
      currentRow++;

      // 遍历场景数据
      if (parsedScenes && parsedScenes.length > 0) {
        parsedScenes.forEach((scene, sceneIndex) => {
          const startRow = currentRow;

          // 场景数据行
          const sceneData = [
            { field: t('script.scene.timeRange', {}, '时间段'), value: scene.timeRange || `${scene.startTime}s - ${scene.endTime}s` },
            { field: t('script.scene.visualDescription', {}, '画面描述'), value: scene.visualDescription || scene.visualDirection || '', customHeight: 50 },
            { field: t('script.scene.characterAction', {}, '人物动作'), value: scene.characterActions || '', customHeight: 40 },
            { field: t('script.scene.originalDialogue', {}, '原文台词'), value: scene.originalDialogue || '', customHeight: 40 },
            { field: t('script.scene.chineseDialogue', {}, '中文台词'), value: scene.chineseDialogue || scene.dialogue || '', customHeight: 40 },
            { field: t('script.scene.subtitleText', {}, '字幕文字'), value: scene.subtitleText || scene.chineseDialogue || '', customHeight: 40 },
            { field: t('script.scene.productionNotes', {}, '制作要点'), value: scene.productionNotes || scene.productIntegration || scene.innovationPoint || '', customHeight: 40 }
          ];

          const endRow = startRow + sceneData.length - 1;

          // 合并A列作为场景标题
          worksheet.mergeCells(startRow, 1, endRow, 1);
          const sceneTitleCell = worksheet.getCell(startRow, 1);
          sceneTitleCell.value = t('analysis.scene.segment', { index: sceneIndex + 1 }, `分镜 ${sceneIndex + 1}`);
          sceneTitleCell.font = styles.sectionTitle.font;
          sceneTitleCell.fill = styles.sectionTitle.fill;
          sceneTitleCell.alignment = styles.sectionTitle.alignment;
          sceneTitleCell.border = styles.sectionTitle.border;

          // 添加场景数据
          sceneData.forEach((row, index) => {
            const rowNumber = startRow + index;
            const fieldCell = worksheet.getCell(rowNumber, 2);
            const valueCell = worksheet.getCell(rowNumber, 3);

            fieldCell.value = row.field;
            fieldCell.font = styles.fieldName.font;
            fieldCell.fill = styles.fieldName.fill;
            fieldCell.alignment = styles.fieldName.alignment;
            fieldCell.border = styles.fieldName.border;

            valueCell.value = row.value;
            valueCell.font = styles.dataValue.font;
            valueCell.alignment = styles.dataValue.alignment;
            valueCell.border = styles.dataValue.border;

            worksheet.getRow(rowNumber).height = row.customHeight || 25;
          });

          currentRow = endRow + 2; // 场景之间空一行
        });
      }

      // 生成并下载Excel文件
      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${t('script.download.filename', {}, '脚本仿写')}_${timestamp.getFullYear()}${(timestamp.getMonth()+1).toString().padStart(2,'0')}${timestamp.getDate().toString().padStart(2,'0')}.xlsx`;
      link.click();
      window.URL.revokeObjectURL(url);

      toast({
        title: t('script.download.success', {}, '下载成功'),
        description: t('script.download.successDesc', {}, 'Excel文件已成功下载'),
      });
    } catch (error) {
      console.error('下载脚本失败:', error);
      toast({
        title: t('script.download.failed', {}, '下载失败'),
        description: t('script.download.failedDesc', {}, '生成Excel文件时发生错误'),
        variant: 'destructive',
      });
    }
  }, [parsedScenes, toast, t]);

  const renderGeneratedScriptCard = (options?: { highlightCompletion?: boolean; attachResultRef?: boolean }) => {
    if (!generatedScript) {
      return null;
    }

    const { highlightCompletion = false, attachResultRef = false } = options || {};
    const parameterItems = [
      {
        label: t('script.totalDuration', {}, '总时长'),
        value: t('script.durationRange', {}, '25-30秒'),
      },
      {
        label: t('script.targetAudience', {}, '目标人群'),
        value: productInfo.audience || t('script.defaultAudience', {}, '18-35岁都市女性'),
      },
      {
        label: t('script.coreAppeal', {}, '核心诉求'),
        value: t('script.coreAppealContent', {}, '解决痛点 + 产品效果 + 互动引导'),
      },
      {
        label: t('script.expectedResults', {}, '预期效果'),
        value: t('script.expectedResultsContent', {}, '完播率70%+，互动率6%+，转化率4%+'),
      },
    ];

    return (
      <Card
        ref={attachResultRef ? scriptResultRef : undefined}
        className="space-y-6 p-6 rounded-2xl border border-white/40 bg-white/90 backdrop-blur-md shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            {highlightCompletion && (
              <Button
                variant="ghost"
                size="icon"
                onClick={resetScriptGeneration}
                className="h-9 w-9 border border-border text-foreground hover:bg-accent"
              >
                <ArrowLeft size={18} />
              </Button>
            )}
            <h3 className="text-base font-semibold text-foreground">
              {t('script.generateScript', {}, '生成脚本')}
            </h3>
          </div>
          <div className="flex items-center gap-2">
            <Button
              onClick={handleCopyScript}
              size="sm"
              variant="outline"
              className="border-border text-foreground hover:bg-accent"
            >
              <Copy size={14} className="mr-1" />
              {t('common.copy')}
            </Button>
            <Button
              onClick={handleDownloadScript}
              size="sm"
              variant="outline"
              className="border-border text-foreground hover:bg-accent"
            >
              <Download size={14} className="mr-1" />
              {t('common.download', {}, '下载')}
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="rounded-xl border border-primary/15 bg-white/90 backdrop-blur-md border-white/40 p-3 md:p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold text-foreground">
              <div className="inline-flex items-center gap-2">
                <Target size={14} className="text-primary" />
                {t('script.productionParams', {}, '制作参数')}
              </div>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {parameterItems.map((item) => (
                <div
                  key={item.label}
                  className="rounded-lg border border-primary/10 bg-white px-3 py-2 text-left shadow-sm transition hover:border-primary/25 dark:bg-slate-900"
                >
                  <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{item.label}</div>
                  <div className="text-sm font-semibold text-foreground">{item.value}</div>
                </div>
              ))}
            </div>
          </Card>

          {parsedScenes.length > 0 ? (
            <div className="space-y-5">
              {parsedScenes.map((scene, index) => (
                <div
                  key={`${scene.sceneType || 'scene'}-${index}`}
                  className="bg-gradient-to-r from-card to-card/80 border border-border/40 rounded-xl p-4 md:p-5 shadow hover:shadow-md transition-all duration-200"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <div className="text-sm font-semibold text-foreground leading-tight">
                      {t('script.scene.label')} {index + 1}: {scene.sceneType || t('script.scene.label')} (
                      {scene.timeRange
                        ? `${scene.timeRange}${locale === 'zh-CN' ? '秒' : 's'}`
                        : `${scene.startTime}s - ${scene.endTime}s`
                      })
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="space-y-2">
                      <div className="bg-gradient-to-r from-blue-50 to-blue-50/30 border border-blue-200/50 rounded-lg p-3">
                        <div className="text-xs">
                          <div className="font-semibold text-blue-900 mb-1.5 flex items-center gap-1">
                            <Camera size={12} />
                            {t('script.scene.visualDescription')}
                          </div>
                          <div className="text-blue-800 leading-relaxed">
                            {scene.visualDescription || scene.visualDirection || t('script.scene.noDescription')}
                          </div>
                        </div>
                      </div>
                      <div className="bg-gradient-to-r from-indigo-50 to-indigo-50/30 border border-indigo-200/50 rounded-lg p-3">
                        <div className="text-xs">
                          <div className="font-semibold text-indigo-900 mb-1.5 flex items-center gap-1">
                            <Play size={12} />
                            {t('script.scene.characterAction')}
                          </div>
                          <div className="text-indigo-800 leading-relaxed">
                            {scene.characterActions || t('script.scene.naturalPerformance')}
                          </div>
                        </div>
                      </div>
                      <div className="bg-gradient-to-r from-purple-50 to-purple-50/30 border border-purple-200/50 rounded-lg p-3">
                        <div className="text-xs">
                          <div className="font-semibold text-purple-900 mb-1.5 flex items-center gap-1">
                            💬
                            {t('script.scene.originalDialogue')}
                          </div>
                          <div className="text-purple-800 leading-relaxed">
                            {scene.originalDialogue || t('script.scene.noOriginalDialogue')}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <div className="bg-gradient-to-r from-green-50 to-green-50/30 border border-green-200/50 rounded-lg p-3">
                        <div className="text-xs">
                          <div className="font-semibold text-green-900 mb-1.5 flex items-center gap-1">
                            💬
                            {t('script.scene.chineseDialogue')}
                          </div>
                          <div className="text-green-800 leading-relaxed">
                            {scene.chineseDialogue || scene.dialogue || t('script.scene.noChineseDialogue')}
                          </div>
                        </div>
                      </div>
                      <div className="bg-gradient-to-r from-orange-50 to-orange-50/30 border border-orange-200/50 rounded-lg p-3">
                        <div className="text-xs">
                          <div className="font-semibold text-orange-900 mb-1.5 flex items-center gap-1">
                            📝
                            {t('script.scene.subtitleText')}
                          </div>
                          <div className="text-orange-800 leading-relaxed">
                            {scene.subtitleText || scene.chineseDialogue || t('script.scene.syncedSubtitle')}
                          </div>
                        </div>
                      </div>
                      <div className="bg-gradient-to-r from-amber-50 to-amber-50/30 border border-amber-200/50 rounded-lg p-3">
                        <div className="text-xs">
                          <div className="font-semibold text-amber-900 mb-1.5 flex items-center gap-1">
                            <Lightbulb size={12} />
                            {t('script.scene.productionNotes')}
                          </div>
                          <div className="text-amber-800 leading-relaxed">
                            {scene.productionNotes || scene.productIntegration || scene.innovationPoint || t('script.scene.defaultNotes')}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Fallback example scenes - internationalized */}
              {[
                {
                  time: locale === 'zh-CN' ? '0-3秒' : '0-3s',
                  scene: t('script.example.scene1.scene', {}, locale === 'zh-CN' ? '明亮室内，自然光线，手持产品特写镜头' : 'Bright interior, natural lighting, close-up of product held in hand'),
                  action: t('script.example.scene1.action', {}, locale === 'zh-CN' ? '面带惊喜表情，双眼放光，手势夸张展示产品' : 'Surprised expression, eyes sparkling, exaggerated gestures showcasing product'),
                  dialogue: locale === 'zh-CN' ? '"姐妹们，你们看！这个变化太神奇了！"' : '"Hey everyone, look! This transformation is amazing!"',
                  subtitle: locale === 'zh-CN' ? '【3秒见效果】【神奇变化】' : '[3s Results] [Amazing Change]',
                  bgm: t('script.example.scene1.bgm', {}, locale === 'zh-CN' ? '节奏明快的流行音乐开场' : 'Upbeat pop music intro'),
                  key: t('script.example.scene1.key', {}, locale === 'zh-CN' ? '瞬间抓住注意力，营造神奇感' : 'Instantly grab attention, create sense of wonder'),
                  note: t('script.example.scene1.note', {}, locale === 'zh-CN' ? '前3秒黄金时间，必须震撼开场' : 'First 3 seconds are golden, must create impact')
                },
                {
                  time: locale === 'zh-CN' ? '3-8秒' : '3-8s',
                  scene: t('script.example.scene2.scene', {}, locale === 'zh-CN' ? '分屏展示问题场景，暗调灯光营造困扰氛围' : 'Split screen showing problem scenario, darker lighting creates troubled atmosphere'),
                  action: t('script.example.scene2.action', {}, locale === 'zh-CN' ? '皱眉苦恼，摸脸动作，体现困扰' : 'Frowning, touching face, showing concern'),
                  dialogue: locale === 'zh-CN'
                    ? `"还在为${productInfo.features?.split(',')[0] || '这个问题'}烦恼吗？我也是这样过来的..."`
                    : `"Still struggling with ${productInfo.features?.split(',')[0] || 'this issue'}? I've been there too..."`,
                  subtitle: locale === 'zh-CN' ? '【你是否也有这样的困扰】' : '[Do You Face This Too?]',
                  bgm: t('script.example.scene2.bgm', {}, locale === 'zh-CN' ? '转为轻柔忧伤的背景音乐' : 'Transition to soft, melancholic background music'),
                  key: t('script.example.scene2.key', {}, locale === 'zh-CN' ? '引起共鸣，建立信任感' : 'Build resonance, establish trust'),
                  note: t('script.example.scene2.note', {}, locale === 'zh-CN' ? '让观众产生"说中我心声"的感觉' : 'Make viewers feel "that\'s exactly how I feel"')
                },
                {
                  time: locale === 'zh-CN' ? '8-15秒' : '8-15s',
                  scene: t('script.example.scene3.scene', {}, locale === 'zh-CN' ? '特写产品使用过程，手法专业，灯光突出质感' : 'Close-up of product usage, professional technique, lighting highlights texture'),
                  action: t('script.example.scene3.action', {}, locale === 'zh-CN' ? '专业使用手法，自信微笑，展示专业性' : 'Professional usage technique, confident smile, showing expertise'),
                  dialogue: locale === 'zh-CN'
                    ? `"用了${productInfo.name || '这个产品'}之后，真的不一样了！${productInfo.features || '效果显著'}"`
                    : `"After using ${productInfo.name || 'this product'}, it really made a difference! ${productInfo.features || 'Results are remarkable'}"`,
                  subtitle: locale === 'zh-CN' ? '【专业推荐】【效果显著】' : '[Expert Recommended] [Proven Results]',
                  bgm: t('script.example.scene3.bgm', {}, locale === 'zh-CN' ? '转为充满希望的励志音乐' : 'Transition to hopeful, inspirational music'),
                  key: t('script.example.scene3.key', {}, locale === 'zh-CN' ? '突出产品核心价值，建立专业形象' : 'Highlight core product value, establish professional image'),
                  note: t('script.example.scene3.note', {}, locale === 'zh-CN' ? '产品展示要自然不做作' : 'Product showcase should be natural, not forced')
                },
                {
                  time: locale === 'zh-CN' ? '15-22秒' : '15-22s',
                  scene: t('script.example.scene4.scene', {}, locale === 'zh-CN' ? '使用前后对比效果，高清特写，光线对比强烈' : 'Before/after comparison, HD close-up, strong lighting contrast'),
                  action: t('script.example.scene4.action', {}, locale === 'zh-CN' ? '惊喜张大嘴巴，用手感受变化，展示满意' : 'Surprised open mouth, touching to feel the change, showing satisfaction'),
                  dialogue: locale === 'zh-CN' ? '"你看这个效果，是不是很惊喜？真的立竿见影！"' : '"Look at these results! Isn\'t it amazing? Truly immediate!"',
                  subtitle: locale === 'zh-CN' ? '【立竿见影】【效果惊人】' : '[Immediate Results] [Stunning Effects]',
                  bgm: t('script.example.scene4.bgm', {}, locale === 'zh-CN' ? '激昂的成果展示音乐' : 'Exciting results showcase music'),
                  key: t('script.example.scene4.key', {}, locale === 'zh-CN' ? '用事实说话，增强说服力' : 'Let results speak, enhance persuasiveness'),
                  note: t('script.example.scene4.note', {}, locale === 'zh-CN' ? '对比要明显，让人一眼看出差别' : 'Contrast should be obvious, visible at a glance')
                },
                {
                  time: locale === 'zh-CN' ? '22-30秒' : '22-30s',
                  scene: t('script.example.scene5.scene', {}, locale === 'zh-CN' ? '亲和力满分的近景，温暖光线，营造亲近感' : 'Friendly close-up, warm lighting, creating intimacy'),
                  action: t('script.example.scene5.action', {}, locale === 'zh-CN' ? '温暖笑容，比心手势，友好招手' : 'Warm smile, heart gesture, friendly wave'),
                  dialogue: locale === 'zh-CN'
                    ? '"想要同款的姐妹们，记得点赞关注哦！评论区告诉我你们的效果～"'
                    : '"If you want the same results, remember to like and follow! Share your results in the comments~"',
                  subtitle: locale === 'zh-CN' ? '【点赞关注不迷路】【评论区见】' : '[Like & Follow] [See You in Comments]',
                  bgm: t('script.example.scene5.bgm', {}, locale === 'zh-CN' ? '温馨的结尾音乐，留下美好印象' : 'Warm ending music, leaving positive impression'),
                  key: t('script.example.scene5.key', {}, locale === 'zh-CN' ? '增加互动，提高完播率和参与度' : 'Increase interaction, improve completion and engagement'),
                  note: t('script.example.scene5.note', {}, locale === 'zh-CN' ? '真诚友好，不要过于商业化' : 'Sincere and friendly, avoid being overly commercial')
                }
              ].map((segment, index) => (
                <div
                  key={`demo-segment-${index}`}
                  className="bg-gradient-to-r from-card to-card/80 border border-border/40 rounded-xl p-4 shadow hover:shadow-md transition-all duration-200"
                >
                  <div className="flex justify-between items-center mb-3">
                    <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 font-mono text-xs px-2.5 py-0.5">
                      {segment.time}
                    </Badge>
                    <div className="text-[11px] text-muted-foreground">{segment.note}</div>
                  </div>
                  <div className="space-y-2.5">
                    <div className="bg-gradient-to-r from-blue-50 to-blue-50/30 border border-blue-200/50 rounded-lg p-3">
                      <div className="text-sm">
                        <span className="font-semibold text-blue-900">{t('script.sceneDescription', {}, '画面描述')}：</span>
                        <span className="text-blue-800">{segment.scene}</span>
                      </div>
                    </div>
                    <div className="bg-gradient-to-r from-purple-50 to-purple-50/30 border border-purple-200/50 rounded-lg p-3">
                      <div className="text-sm">
                        <span className="font-semibold text-purple-900">{t('script.characterAction', {}, '人物动作')}：</span>
                        <span className="text-purple-800">{segment.action}</span>
                      </div>
                    </div>
                    <div className="bg-gradient-to-r from-green-50 to-green-50/30 border border-green-200/50 rounded-lg p-3">
                      <div className="text-sm">
                        <span className="font-semibold text-green-900">{t('script.dialogue', {}, '台词')}：</span>
                        <span className="text-green-800">{segment.dialogue}</span>
                      </div>
                    </div>
                    <div className="bg-gradient-to-r from-orange-50 to-orange-50/30 border border-orange-200/50 rounded-lg p-3">
                      <div className="text-sm">
                        <span className="font-semibold text-orange-900">{t('script.subtitleText', {}, '字幕文字')}：</span>
                        <span className="text-orange-800 font-mono">{segment.subtitle}</span>
                      </div>
                    </div>
                    <div className="bg-gradient-to-r from-indigo-50 to-indigo-50/30 border border-indigo-200/50 rounded-lg p-3">
                      <div className="text-sm">
                        <span className="font-semibold text-indigo-900">{t('script.bgm', {}, 'BGM')}：</span>
                        <span className="text-indigo-800">{segment.bgm}</span>
                      </div>
                    </div>
                    <div className="bg-gradient-to-r from-amber-50 to-amber-50/30 border border-amber-200/50 rounded-lg p-3">
                      <div className="text-sm">
                        <span className="font-semibold text-amber-900 flex items-center gap-1">
                          <Lightbulb size={14} />
                          {t('script.productionTips', {}, '制作要点')}：
                        </span>
                        <span className="text-amber-800">{segment.key}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
              {/* eslint-enable no-hardcoded-chinese/detect */}
            </>
          )}
        </div>
      </Card>
    );
  };

  // 脚本生成Loading界面
  if (showScriptLoading) {
    return (
      <div className="space-y-3 animate-fade-in pt-2 px-2">
        <Card className="bg-card border-border p-6 card-elevated">
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <Loader2 size={48} className="animate-spin text-primary mb-4" />
              <div className="text-lg font-semibold text-foreground mb-2">{t('script.loading.generating')}</div>
              <Progress value={scriptGenerationProgress} className="w-full max-w-md mb-4" />
              <div className="text-xs text-muted-foreground">{t('script.loading.saveToLibrary')}</div>
            </div>
          </Card>
      </div>
    );
  }

  // 脚本生成完成界面
  if (showScriptComplete) {
    return (
      <div className="space-y-3 animate-fade-in pt-2 px-2">
        {renderGeneratedScriptCard({ highlightCompletion: true })}
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in p-0">

      {/* 仿写对象区域 - 从素材库进入时隐藏 */}
      {!isFromLibrary && (
      <Card className="p-2 card-elevated shadow-sm border-white/40 bg-white/90 backdrop-blur-md rounded-2xl mt-0">
        <div className="flex items-center justify-between mb-4 p-2.5 pb-0">
          <div className="flex items-center space-x-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-border hover:bg-accent text-foreground"
                >
                  {selectedPlatform === 'tiktok' && (
                    <img src="/icons/tiktok-logo.svg" alt="TikTok" className="w-4 h-4" />
                  )}
                  {selectedPlatform === 'youtube' && (
                    <img src="/icons/youtube-logo.svg" alt="YouTube" className="w-4 h-4" />
                  )}
                  {selectedPlatform === 'instagram' && (
                    <img src="/icons/instagram-logo.svg" alt="Instagram" className="w-4 h-4" />
                  )}
                  {selectedPlatform === 'meta' && (
                    <img src="/icons/meta-logo.svg" alt="Meta" className="w-4 h-4" />
                  )}
                  <ChevronDown size={14} className="ml-2 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem
                  onClick={() => setSelectedPlatform('tiktok')}
                  className="flex items-center space-x-2"
                >
                  <img src="/icons/tiktok-logo.svg" alt="TikTok" className="w-4 h-4" />
                  <span>{t('analysis.platform.tiktok', {}, 'TikTok')}</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    toast({
                      title: t('analysis.platform.comingSoon', {}, '开发中'),
                      description: t('analysis.platform.comingSoonDesc', {}, 'Youtube 功能正在开发中，敬请期待'),
                    });
                  }}
                  disabled
                  className="flex items-center space-x-2 opacity-50"
                >
                  <img src="/icons/youtube-logo.svg" alt="YouTube" className="w-4 h-4" />
                  <span>{t('analysis.platform.youtube', {}, 'Youtube')}</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {t('analysis.platform.comingSoon', {}, '开发中')}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    toast({
                      title: t('analysis.platform.comingSoon', {}, '开发中'),
                      description: t('analysis.platform.comingSoonDesc', {}, 'Instagram 功能正在开发中，敬请期待'),
                    });
                  }}
                  disabled
                  className="flex items-center space-x-2 opacity-50"
                >
                  <img src="/icons/instagram-logo.svg" alt="Instagram" className="w-4 h-4" />
                  <span>{t('analysis.platform.instagram', {}, 'Instagram')}</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {t('analysis.platform.comingSoon', {}, '开发中')}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    toast({
                      title: t('analysis.platform.comingSoon', {}, '开发中'),
                      description: t('analysis.platform.comingSoonDesc', {}, 'Meta 功能正在开发中，敬请期待'),
                    });
                  }}
                  disabled
                  className="flex items-center space-x-2 opacity-50"
                >
                  <img src="/icons/meta-logo.svg" alt="Meta" className="w-4 h-4" />
                  <span>{t('analysis.platform.meta', {}, 'Meta')}</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {t('analysis.platform.comingSoon', {}, '开发中')}
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowVideoSourceSelector(!showVideoSourceSelector)}
              className="border-border hover:bg-accent text-foreground font-medium transition-all"
            >
              <span>{t('script.videoSourceSelection', {}, '视频源选择')}</span>
              {showVideoSourceSelector ? (
                <ChevronUp size={16} className="ml-2 text-muted-foreground" />
              ) : (
                <ChevronDown size={16} className="ml-2 text-muted-foreground" />
              )}
            </Button>
          </div>
          <div className="flex items-center space-x-2">
            <Button
              size="sm"
              variant="outline"
              className="border-border hover:bg-accent text-foreground"
            >
              <Settings size={14} className="mr-1" />
{t('script.analysisConfiguration', {}, '分析配置')}
            </Button>
          </div>
        </div>

        {/* 根据当前模式直接显示内容 */}
        {!showVideoSourceSelector && (
          <div className="space-y-4">
            {videoState.mode === 'current' && renderCurrentVideoContent()}
            {videoState.mode === 'link' && renderLinkModeContent()}
            {videoState.mode === 'upload' && renderUploadModeContent()}
          </div>
        )}

        {showVideoSourceSelector && (
          <div className="space-y-3">
            <Tabs
              value={videoState.mode}
              onValueChange={(value) => {
                setVideoState(prev => ({
                  ...prev,
                  mode: value as 'current' | 'link' | 'upload',
                  status: 'idle',
                  error: undefined
                }));
              }}
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3 h-11 p-1 gap-1">
                <TabsTrigger
                  value="current"
                  className="bg-white rounded-xl text-sm font-medium transition-all duration-200 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground"
                >
                  {t('analysis.videoSource.selectCurrentVideo', {}, '选择当前视频')}
                </TabsTrigger>
                <TabsTrigger
                  value="link"
                  className="bg-white rounded-xl text-sm font-medium transition-all duration-200 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground"
                >
                  {t('analysis.videoSource.inputLink', {}, '输入链接')}
                </TabsTrigger>
                <TabsTrigger
                  value="upload"
                  className="bg-white rounded-xl text-sm font-medium transition-all duration-200 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground"
                >
                  {t('analysis.videoSource.uploadFile', {}, '上传文件')}
                </TabsTrigger>
              </TabsList>
              <TabsContent value="current" className="mt-4">
                {renderCurrentVideoContent()}
              </TabsContent>
              <TabsContent value="link" className="mt-4">
                {renderLinkModeContent()}
              </TabsContent>
              <TabsContent value="upload" className="mt-4">
                {renderUploadModeContent()}
              </TabsContent>
            </Tabs>
          </div>
        )}

      </Card>
      )}

      {/* 框架选择 - 从素材库进入时隐藏 */}
      {!isFromLibrary && (
      <Card className="p-6 card-elevated shadow-sm border-white/40 bg-white/90 backdrop-blur-md rounded-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  className="border-border hover:bg-accent text-foreground"
                >
                  {selectedPlatform === 'tiktok' && (
                    <img src="/icons/tiktok-logo.svg" alt="TikTok" className="w-4 h-4" />
                  )}
                  {selectedPlatform === 'youtube' && (
                    <img src="/icons/youtube-logo.svg" alt="YouTube" className="w-4 h-4" />
                  )}
                  {selectedPlatform === 'instagram' && (
                    <img src="/icons/instagram-logo.svg" alt="Instagram" className="w-4 h-4" />
                  )}
                  {selectedPlatform === 'meta' && (
                    <img src="/icons/meta-logo.svg" alt="Meta" className="w-4 h-4" />
                  )}
                  <ChevronDown size={14} className="ml-2 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem
                  onClick={() => setSelectedPlatform('tiktok')}
                  className="flex items-center space-x-2"
                >
                  <img src="/icons/tiktok-logo.svg" alt="TikTok" className="w-4 h-4" />
                  <span>{t('analysis.platform.tiktok', {}, 'TikTok')}</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    toast({
                      title: t('analysis.platform.comingSoon', {}, '开发中'),
                      description: t('analysis.platform.comingSoonDesc', {}, 'Youtube 功能正在开发中，敬请期待'),
                    });
                  }}
                  disabled
                  className="flex items-center space-x-2 opacity-50"
                >
                  <img src="/icons/youtube-logo.svg" alt="YouTube" className="w-4 h-4" />
                  <span>{t('analysis.platform.youtube', {}, 'Youtube')}</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {t('analysis.platform.comingSoon', {}, '开发中')}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    toast({
                      title: t('analysis.platform.comingSoon', {}, '开发中'),
                      description: t('analysis.platform.comingSoonDesc', {}, 'Instagram 功能正在开发中，敬请期待'),
                    });
                  }}
                  disabled
                  className="flex items-center space-x-2 opacity-50"
                >
                  <img src="/icons/instagram-logo.svg" alt="Instagram" className="w-4 h-4" />
                  <span>{t('analysis.platform.instagram', {}, 'Instagram')}</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {t('analysis.platform.comingSoon', {}, '开发中')}
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    toast({
                      title: t('analysis.platform.comingSoon', {}, '开发中'),
                      description: t('analysis.platform.comingSoonDesc', {}, 'Meta 功能正在开发中，敬请期待'),
                    });
                  }}
                  disabled
                  className="flex items-center space-x-2 opacity-50"
                >
                  <img src="/icons/meta-logo.svg" alt="Meta" className="w-4 h-4" />
                  <span>{t('analysis.platform.meta', {}, 'Meta')}</span>
                  <span className="text-xs text-muted-foreground ml-auto">
                    {t('analysis.platform.comingSoon', {}, '开发中')}
                  </span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setShowFrameworkContent(!showFrameworkContent)}
              className="border-border hover:bg-accent text-foreground font-medium transition-all"
            >
              <span>{t('script.framework', {}, '仿写框架')}</span>
              {showFrameworkContent ? (
                <ChevronUp size={16} className="ml-2 text-muted-foreground" />
              ) : (
                <ChevronDown size={16} className="ml-2 text-muted-foreground" />
              )}
            </Button>
          </div>
          <div className="flex items-center space-x-2">
            {/* 可选：添加其他操作按钮 */}
          </div>
        </div>
        {showFrameworkContent && (
        <Tabs value={frameworkMode} onValueChange={(value) => setFrameworkMode(value as 'original' | 'reference' | 'custom')} className="w-full">
          <TabsList className="grid w-full grid-cols-3 h-11 p-1 gap-1">
            <TabsTrigger value="original" className="bg-white rounded-xl text-sm font-medium transition-all duration-200 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground">{t('script.originalImitation', {}, '原版仿写')}</TabsTrigger>
            <TabsTrigger value="reference" className="bg-white rounded-xl text-sm font-medium transition-all duration-200 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground">{t('script.referenceScript', {}, '引用收藏脚本')}</TabsTrigger>
            <TabsTrigger value="custom" className="bg-white rounded-xl text-sm font-medium transition-all duration-200 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground">{t('script.customVersion', {}, '自定义版本')}</TabsTrigger>
          </TabsList>
          <TabsContent value="original" className="mt-4">
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">
                {t('script.originalImitationDesc', {}, '保持原视频完整结构，适合完全复制成功模式')}
              </div>
              
              {/* 原版仿写时长选择 */}
              <div>
                <Label className="text-foreground text-sm">{t('script.duration', {}, '脚本时长')}</Label>
                <Select value={scriptDuration} onValueChange={setScriptDuration}>
                  <SelectTrigger className="bg-background border-border text-foreground mt-2">
                    <SelectValue placeholder={t('script.placeholder.selectDuration', {}, '选择脚本时长')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">{t('script.duration.15sec', {}, '15秒 - 快速抓眼球')}</SelectItem>
                    <SelectItem value="30">{t('script.duration.30sec', {}, '30秒 - 标准短视频')}</SelectItem>
                    <SelectItem value="60">{t('script.duration.60sec', {}, '60秒 - 深度内容')}</SelectItem>
                    <SelectItem value="120">{t('script.duration.120sec', {}, '120秒 - 详细教程')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="reference" className="mt-4">
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">
                {t('script.referenceScriptDesc', {}, '从素材库中选择已收藏的脚本作为仿写模板')}
              </div>
              <div>
                <Label className="text-foreground text-sm">{t('script.selectTemplate', {}, '选择脚本模板')}</Label>
                <Select value={selectedLibraryScriptId} onValueChange={setSelectedLibraryScriptId}>
                  <SelectTrigger className="bg-muted/30 border-border/50 text-foreground mt-2 focus:ring-2 focus:ring-primary/20">
                    <SelectValue placeholder={t('script.placeholder.searchAndSelectScript', {}, '🔍 搜索并选择素材库中的脚本')} />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {isLoadingScripts ? (
                      <SelectItem value="__loading" disabled>
                        {t('common.loading', {}, '加载中...')}
                      </SelectItem>
                    ) : scriptLibrary.length === 0 ? (
                      <SelectItem value="__empty" disabled>
                        {t('script.scriptLibrary.empty', {}, '暂无脚本，请先在素材库中添加脚本')}
                      </SelectItem>
                    ) : (
                      scriptLibrary.map(script => (
                        <SelectItem key={script.id} value={script.id} className="cursor-pointer">
                          <div className="flex items-center justify-between w-full">
                            <div>
                              <span className="font-medium">{script.title}</span>
                              {script.description && (
                                <span className="text-muted-foreground ml-2 text-xs">- {script.description.substring(0, 30)}{script.description.length > 30 ? '...' : ''}</span>
                              )}
                            </div>
                            <div className="flex gap-1 ml-2">
                              {script.tags && script.tags.length > 0 && script.tags.map((tag, index) => (
                                <span key={tag.tagId || index} className="bg-purple-100 text-purple-800 text-[10px] px-2 py-1 rounded whitespace-nowrap">
                                  {tag.tagName}
                                </span>
                              ))}
                            </div>
                          </div>
                        </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </TabsContent>
          <TabsContent value="custom" className="mt-4">
            <div className="space-y-3">
              <div className="text-sm text-muted-foreground">
                {t('script.customVersionDesc', {}, '创建个性化仿写框架，适合特殊需求定制')}
              </div>
              
              <CustomFrameworkEditor />
            </div>
          </TabsContent>
        </Tabs>
        )}
      </Card>
      )}

      {/* 产品信息输入 - 从素材库进入时隐藏 */}
      {!isFromLibrary && (
      <Card className="p-6 card-elevated shadow-sm border-white/40 bg-white/90 backdrop-blur-md rounded-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <Package size={20} className="text-primary" />
            <h3 className="text-lg font-semibold text-foreground">{t('script.productInfo', {}, '应用产品信息')}</h3>
          </div>
        </div>
        
        <Tabs value={productInfoTab} onValueChange={setProductInfoTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2 h-11 p-1 gap-1">
            <TabsTrigger value="input" className="bg-white rounded-xl text-sm font-medium transition-all duration-200 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground">{t('script.inputProductInfo', {}, '输入产品信息')}</TabsTrigger>
            <TabsTrigger value="reference" className="bg-white rounded-xl text-sm font-medium transition-all duration-200 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground">{t('script.referenceProduct', {}, '引用收藏产品')}</TabsTrigger>
          </TabsList>
          
          <TabsContent value="input" className="mt-4">
            <div className="space-y-4">
              {/* 产品名称 */}
              <div>
                <Label className="text-foreground text-sm font-medium">{t('script.productName', {}, '产品名称')} *</Label>
                <Input
                  placeholder={t('script.placeholder.enterProductName', {}, '请输入产品名称')}
                  value={productInfo.name}
                  onChange={(e) => setProductInfo({...productInfo, name: e.target.value})}
                  className="bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground mt-2 shadow-none focus:ring-2 focus:ring-primary/20"
                />
              </div>

              {/* 产品卖点 */}
              <div>
                <Label className="text-foreground text-sm font-medium">{t('script.productFeatures', {}, '产品卖点')} *</Label>
                <Textarea
                  placeholder={t('script.placeholder.enterProductFeatures', {}, '请详细描述产品的核心卖点和特色功能，例如：1. 主要功效 2. 独特优势 3. 使用体验等')}
                  value={productInfo.features}
                  onChange={(e) => setProductInfo({...productInfo, features: e.target.value})}
                  className="bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground resize-none mt-2 shadow-none focus:ring-2 focus:ring-primary/20"
                  rows={4}
                />
              </div>


            </div>
          </TabsContent>
          
          <TabsContent value="reference" className="mt-4">
            <div className="space-y-4">
              <div>
                <Label className="text-foreground text-sm font-medium">{t('script.selectProduct', {}, '选择产品')}</Label>
                <Select value={selectedLibraryProductId} onValueChange={setSelectedLibraryProductId}>
                  <SelectTrigger className="bg-muted/30 border-border/50 text-foreground mt-2 focus:ring-2 focus:ring-primary/20">
                    <SelectValue placeholder={t('script.placeholder.searchAndSelectProduct', {}, '🔍 搜索并选择素材库中的产品')} />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {isLoadingProducts ? (
                      <SelectItem value="__loading" disabled>
                        {t('common.loading', {}, '加载中...')}
                      </SelectItem>
                    ) : productLibrary.length === 0 ? (
                      <SelectItem value="__empty" disabled>
                        {t('script.productLibrary.empty', {}, '暂无产品，请先在素材库中添加产品')}
                      </SelectItem>
                    ) : (
                      productLibrary.map(product => (
                      <SelectItem key={product.id} value={product.id} className="cursor-pointer">
                        <div className="flex items-center justify-between w-full">
                          <div>
                            <span className="font-medium">{product.name}</span>
                            <span className="text-muted-foreground ml-2">- {product.subtitle}</span>
                          </div>
                          <div className="flex gap-1 ml-2">
                            {product.tags && product.tags.length > 0 && product.tags.map((tag, index) => (
                              <span key={tag.tagId || index} className="bg-purple-100 text-purple-800 text-[10px] px-2 py-1 rounded whitespace-nowrap">
                                {tag.tagName}
                              </span>
                            ))}
                          </div>
                        </div>
                      </SelectItem>
                      ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </Card>
      )}

      {/* 备注信息 - 从素材库进入时隐藏 */}
      {!isFromLibrary && (
      <Card className="p-6 card-elevated shadow-sm border-white/40 bg-white/90 backdrop-blur-md rounded-2xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-2">
            <StickyNote size={20} className="text-primary" />
            <h3 className="text-lg font-semibold text-foreground">{t('script.notes', {}, '备注')}</h3>
          </div>
        </div>
        
        <div>
          <Textarea
            placeholder={t('script.placeholder.enterNotes', {}, '请输出本次脚本的备注，比如目标客群、拍摄环境、品牌调性、注意事项等。')}
            value={productInfo.notes || ''}
            onChange={(e) => setProductInfo({...productInfo, notes: e.target.value})}
            className="bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground resize-none shadow-none"
            rows={4}
          />
        </div>
      </Card>
      )}

      {/* 验证提示 - 从素材库进入时隐藏 */}
      {!isFromLibrary && !canGenerate() && !isGenerating && (
        <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{getValidationMessage()}</span>
        </div>
      )}

      {/* 生成按钮 - 从素材库进入时隐藏 */}
      {!isFromLibrary && (
      <Button 
        onClick={handleGenerate}
        disabled={!canGenerate()}
        className="w-full gradient-bg text-white h-12 hover:opacity-90 disabled:opacity-50"
        data-script-button
      >
        {isGenerating ? (
          <RefreshCw size={16} className="mr-2 animate-spin" />
        ) : (
          <Wand2 size={16} className="mr-2" />
        )}
        {isGenerating ? t('script.generatingScript', {}, 'AI分析中...') : t('script.generateCustomScript', {}, '🤖 AI生成专属脚本')}
      </Button>
      )}
      


      {/* 生成结果 */}
      {renderGeneratedScriptCard({ attachResultRef: true })}

    </div>
  );
};
