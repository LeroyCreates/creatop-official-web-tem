import React, { useState, useEffect, useCallback, useMemo, memo, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useBilling } from '@/hooks/useBilling';
import { BILLING_EVENTS } from '@/constants/billing';
import { ToastAction } from '@/components/ui/toast';
import { useIntl } from '@/hooks/useIntl';
import { Eye, Heart, MessageCircle, Share, TrendingUp, Lightbulb, PenTool, Loader2, Brain, Video, Play, Camera, BarChart3, Link, Star, Upload, FileVideo, X, Settings, Download, Save, Image, FileText, FileSpreadsheet, ChevronDown, ChevronUp, RefreshCcw, Sparkles, ArrowLeft, FileImage } from 'lucide-react';
import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';
import VideoPlayer, { VideoData as VideoPlayerData } from './VideoPlayer';
import type { VideoData as TikTokVideoData } from '@/services/tiktokVideoService';
import { audioExtractor } from '../services/audioExtractor';
import { tiktokVideoService, downloadVideoAsBlob } from '../services/tiktokVideoService';
import { VideoSegmentView } from './VideoSegmentView';
import { VideoSegmentDialog } from './VideoSegmentDialog';
import ReactMarkdown from 'react-markdown';
import { VirtualVideoSegment, virtualVideoSegmentService } from '../services/virtualVideoSegmentService';
import { ChatService } from '../services/chatService';
import { checkVideoCompatibility } from './analysis/utils';
import { useQueryClient } from '@tanstack/react-query';
import { RESOURCE_LIBRARY_KEYS } from '@/hooks/useResourceLibrary';
import { useAddTagsToResource, useAllTags } from '@/hooks/useTags';
import { recommendTags, extractAnalysisData, matchTagsWithIds } from '@/utils/smartTagRecommendation';
import type { VideoResourceCreate } from '@/types/resourceLibrary';
import { captureAnalysisDebug } from '@/utils/debugCapture';
import { isLocalUploadVideo } from '@/constants/sourcePlatform';
import { cleanMimeType } from '@/utils/mimeTypeUtils';

// Google Analytics event tracking helper function
const sendGAEvent = async (eventName: string, eventParams: Record<string, any> = {}) => {
  try {
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      await chrome.runtime.sendMessage({
        type: 'SEND_GA_EVENT',
        eventName,
        eventParams
      });
    }
  } catch (error) {
    console.error('📊 [GA] Event sending failed:', error);
  }
};

// Note: No longer truncating text on frontend, character limits are set when sending to AI models
// This function is preserved but no longer uses truncation logic, only for exception handling
const safeDisplayText = (text: string): string => {
  if (!text) return text;
  // Only show warning when text is too long, do not truncate
  return text;
};

// 移除中文前缀【...】格式，作为兜底保护
const removeChinesePrefix = (text: string): string => {
  if (!text) return text;
  // 移除【...】格式的中文前缀
  return text.replace(/^【[^】]+】/, '').trim();
};

const formatStatCount = (value?: number | string | null): string | undefined => {
  if (value === undefined || value === null) return undefined;

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (/^[\d,.]+$/.test(trimmed)) {
      value = Number(trimmed.replace(/,/g, ''));
    } else {
      return trimmed;
    }
  }

  if (typeof value !== 'number' || isNaN(value)) {
    return undefined;
  }

  if (value >= 1_000_000) {
    const formatted = (value / 1_000_000).toFixed(value >= 100_000_000 ? 0 : 1);
    return `${formatted.replace(/\.0$/, '')}M`;
  }

  if (value >= 10_000) {
    const formatted = (value / 1_000).toFixed(value >= 100_000 ? 0 : 1);
    return `${formatted.replace(/\.0$/, '')}K`;
  }

  if (value >= 1_000) {
    return Math.round(value).toString();
  }

  return Math.round(value).toString();
};

const parseStatCount = (value: unknown): number | undefined => {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value === 'number' && !Number.isNaN(value)) {
    return value;
  }

  if (typeof value === 'string') {
    const cleaned = value.replace(/,/g, '').trim().toUpperCase();
    if (cleaned === '') {
      return undefined;
    }

    if (cleaned.endsWith('B')) {
      const numeric = parseFloat(cleaned.slice(0, -1));
      return Number.isNaN(numeric) ? undefined : numeric * 1_000_000_000;
    }

    if (cleaned.endsWith('M')) {
      const numeric = parseFloat(cleaned.slice(0, -1));
      return Number.isNaN(numeric) ? undefined : numeric * 1_000_000;
    }

    if (cleaned.endsWith('K')) {
      const numeric = parseFloat(cleaned.slice(0, -1));
      return Number.isNaN(numeric) ? undefined : numeric * 1_000;
    }

    const numeric = Number(cleaned);
    return Number.isNaN(numeric) ? undefined : numeric;
  }

  return undefined;
};

const LONG_VIDEO_THRESHOLD_SECONDS = 60;
const DURATION_DOM_SELECTORS: Record<'current' | 'link' | 'upload', string[]> = {
  upload: [
    '[data-analysis-duration-source="upload"]',
    '[id^="radix-"][id$="-content-upload"] span[data-analysis-duration]',
    '[id^="radix-"][id$="-content-upload"] span:nth-child(3)',
  ],
  current: [
    '[data-analysis-duration-source="current"]',
    '#root > div.h-screen.overflow-hidden.chrome-extension-container span[data-current-duration]',
  ],
  link: [
    '[data-analysis-duration-source="link"]',
    '#root > div.h-screen.overflow-hidden.chrome-extension-container div.flex.items-center.justify-between.text-white > div.flex.items-center.space-x-2.text-xs > span:nth-child(3)',
  ],
};

const parseDurationToSeconds = (value?: string | number | null): number | undefined => {
  if (value === null || value === undefined) {
    return undefined;
  }

  if (typeof value === 'number' && Number.isFinite(value) && value > 0) {
    // 部分来源以毫秒返回
    if (value > 1000 && value < 3_600_000) {
      return Math.round(value / 1000);
    }
    return value;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) {
      return undefined;
    }

    const unitStripped = trimmed.toLowerCase().endsWith('s') ? trimmed.slice(0, -1) : trimmed;
    if (/^\d+(\.\d+)?$/.test(unitStripped)) {
      const numeric = Number(unitStripped);
      if (!Number.isNaN(numeric) && numeric > 0) {
        if (numeric > 1000 && numeric < 3_600_000) {
          return Math.round(numeric / 1000);
        }
        return numeric;
      }
    }

    if (unitStripped.includes(':')) {
      const segments = unitStripped.split(':').map((segment) => Number(segment));
      if (segments.every((segment) => Number.isFinite(segment) && segment >= 0)) {
        return segments.reduce((total, segment) => total * 60 + segment, 0);
      }
    }
  }

  return undefined;
};

const resolveDurationSeconds = (candidates: Array<string | number | undefined | null>): number | undefined => {
  for (const candidate of candidates) {
    const parsed = parseDurationToSeconds(candidate);
    if (parsed !== undefined) {
      return parsed;
    }
  }
  return undefined;
};

const formatDurationLabel = (seconds: number): string => {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '00:00';
  }

  const totalSeconds = Math.round(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;

  if (hours > 0) {
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs
      .toString()
      .padStart(2, '0')}`;
  }

  return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

const getVideoDurationFromFile = (file: File): Promise<number | undefined> => {
  return new Promise((resolve) => {
    if (!file.type.startsWith('video/')) {
      resolve(undefined);
      return;
    }

    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.src = URL.createObjectURL(file);

    const cleanup = () => {
      if (video.src.startsWith('blob:')) {
        URL.revokeObjectURL(video.src);
      }
      video.src = '';
    };

    video.onloadedmetadata = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : undefined;
      cleanup();
      resolve(duration);
    };

    video.onerror = () => {
      cleanup();
      resolve(undefined);
    };

    video.load();
  });
};

const extractDurationText = (rawText?: string | null): string | undefined => {
  if (!rawText) {
    return undefined;
  }
  const trimmed = rawText.trim();
  if (!trimmed) {
    return undefined;
  }
  const parts = trimmed.split('/');
  const candidate = parts[parts.length - 1]?.trim() ?? trimmed;
  const match = candidate.match(/(\d{1,2}:)?\d{1,2}:\d{2}(?:\.\d+)?/);
  if (match) {
    return match[0];
  }
  const cleaned = candidate.replace(/[^\d:]/g, '');
  if (cleaned.includes(':')) {
    return cleaned;
  }
  return undefined;
};

const extractDurationFromVideoData = (videoData?: VideoData | null): number | undefined => {
  if (!videoData) {
    return undefined;
  }
  if (typeof videoData.durationSeconds === 'number' && Number.isFinite(videoData.durationSeconds)) {
    return videoData.durationSeconds;
  }
  const parsed = parseDurationToSeconds(videoData.duration ?? null);
  if (parsed !== undefined) {
    videoData.durationSeconds = parsed;
  }
  return parsed;
};

// Analysis request and response interface definitions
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

interface VideoAnalysisResult {
  videoOverview: {
    title: string;
    performance: {
      views: string;
      likes: string;
      comments: string;
      shares: string;
    };
    contentTags: string[];
    contentSummary: string;
  };
  sceneBreakdown: Array<{
    timeRange: string;
    sceneDescription: string;
    characterActions: string;
    originalDialogue: string;
    chineseDialogue: string;
    subtitleText: string;
    productionTips: string;
  }>;
  videoSuggestions: {
    strengths: string[];
    productHighlights: string[];
    optimizationAdvice: Array<{
      title: string;
      description: string;
      implementation: string;
    }>;
  };
}

interface AnalysisViewProps {
  isAnalyzing: boolean;
  result: any;
  videoId?: number | string | null;
  analysisId?: number | string | null;
  videoUrl?: string | null;
  sourcePlatform?: string;
  onScriptGenerate: () => void;
}

interface AnalysisConfigDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultAnalysisMethod: string;
  onDefaultAnalysisMethodChange: (method: string) => void;
  selectedPresetDimensions: string[];
  onTogglePresetDimension: (dimensionId: string) => void;
  presetDimensions: Array<{ id: string; label: string }>;
  onSave: () => void;
  onCancel: () => void;
}

const DEFAULT_DIMENSION_IDS = ['sceneDescription', 'characterActions', 'originalDialogue', 'chineseDialogue', 'subtitleText', 'productionTips'] as const;
type DimensionId = typeof DEFAULT_DIMENSION_IDS[number];

// This fallback will be replaced with useIntl translation in the component
const DIMENSION_LABEL_FALLBACK: Record<DimensionId, string> = {
  sceneDescription: 'analysis.dimension.sceneDescription',
  characterActions: 'analysis.dimension.characterActions',
  originalDialogue: 'analysis.dimension.originalDialogue',
  chineseDialogue: 'analysis.dimension.chineseDialogue',
  subtitleText: 'analysis.dimension.subtitleText',
  productionTips: 'analysis.dimension.productionTips'
};

type SceneBreakdownItem = VideoAnalysisResult['sceneBreakdown'][number];

const DIMENSION_FIELD_MAP: Record<DimensionId, keyof SceneBreakdownItem> = {
  sceneDescription: 'sceneDescription',
  characterActions: 'characterActions',
  originalDialogue: 'originalDialogue',
  chineseDialogue: 'chineseDialogue',
  subtitleText: 'subtitleText',
  productionTips: 'productionTips'
};

const PENDING_ANALYSIS_STORAGE_KEY = 'creatop_pending_analysis';

// Analysis configuration dialog component
const AnalysisConfigDialog = memo<AnalysisConfigDialogProps>(({
  open,
  onOpenChange,
  defaultAnalysisMethod,
  onDefaultAnalysisMethodChange,
  selectedPresetDimensions,
  onTogglePresetDimension,
  presetDimensions,
  onSave,
  onCancel
}) => {
  const { t, locale } = useIntl();
  const handleAnalysisMethodChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onDefaultAnalysisMethodChange(e.target.value);
  }, [onDefaultAnalysisMethodChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          size="sm"
          variant="outline"
          className="border-border hover:bg-accent text-foreground"
        >
          <Settings size={14} className="mr-1" />
          {t('analysis.config.title', {}, '分析配置')}
        </Button>
      </DialogTrigger>
      <DialogContent
        className="bg-popover border-border text-foreground max-w-lg focus:outline-none"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle className="text-foreground">⚙️ {t('analysis.config.title', {}, '分析配置')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-6">
          {/* 第一个选项栏目：默认分析方式 */}
          <div>
            <h4 className="text-foreground text-sm font-medium mb-3">{t('analysis.config.defaultMethod', {}, '默认分析方式')}</h4>
            <div className="flex space-x-4">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="defaultAnalysisMethod"
                  value="current"
                  checked={defaultAnalysisMethod === 'current'}
                  onChange={handleAnalysisMethodChange}
                  className="w-4 h-4 text-primary bg-background border-border focus:ring-primary"
                />
                <span className="text-foreground text-sm">{t('analysis.config.currentVideo', {}, '选取当前视频')}</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="defaultAnalysisMethod"
                  value="link"
                  checked={defaultAnalysisMethod === 'link'}
                  onChange={handleAnalysisMethodChange}
                  className="w-4 h-4 text-primary bg-background border-border focus:ring-primary"
                />
                <span className="text-foreground text-sm">{t('analysis.config.inputLink', {}, '输入视频链接')}</span>
              </label>
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="radio"
                  name="defaultAnalysisMethod"
                  value="upload"
                  checked={defaultAnalysisMethod === 'upload'}
                  onChange={handleAnalysisMethodChange}
                  className="w-4 h-4 text-primary bg-background border-border focus:ring-primary"
                />
                <span className="text-foreground text-sm">{t('analysis.config.uploadFile', {}, '上传视频文件')}</span>
              </label>
            </div>
          </div>

          {/* 第二个选项栏目：分析维度 */}
          <div>
            <h4 className="text-foreground text-sm font-medium mb-3">{t('analysis.config.analysisDimensions', {}, '分析维度')}</h4>

            {/* 六个可多选的预设维度 */}
            <div className="grid grid-cols-2 gap-2">
              {presetDimensions.map((dimension) => (
                <label key={dimension.id} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedPresetDimensions.includes(dimension.id)}
                    onChange={() => onTogglePresetDimension(dimension.id)}
                    className="w-3 h-3 text-primary bg-background border-border rounded focus:ring-primary"
                  />
                  <span className="text-foreground text-xs">{dimension.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 保存和取消按钮 */}
          <div className="flex justify-end space-x-2 pt-4 border-t border-border">
            <Button
              variant="outline"
              size="sm"
              onClick={onCancel}
              className="border-border hover:bg-accent text-foreground"
            >
              {t('common.cancel', {}, '取消')}
            </Button>
            <Button
              size="sm"
              onClick={onSave}
              className="gradient-bg text-white hover:opacity-90"
            >
              {t('common.save', {}, '保存')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
});

// 将 TikTokVideoData 转换为 VideoPlayerData
function convertToVideoPlayerData(tiktokData: TikTokVideoData): VideoPlayerData {
  return {
    ...tiktokData,
    stats: tiktokData.stats ? {
      likes: tiktokData.stats.likeCount,
      comments: tiktokData.stats.commentCount,
      shares: tiktokData.stats.shareCount,
      views: tiktokData.stats.playCount,
    } : undefined,
  };
}

export const AnalysisView: React.FC<AnalysisViewProps> = ({
  isAnalyzing,
  result,
  videoId,
  analysisId,
  videoUrl,
  sourcePlatform,
  onScriptGenerate
}) => {
  const { toast } = useToast();
  const { t, locale } = useIntl();
  const { ensureCredits, charge } = useBilling();
  const queryClient = useQueryClient();

  // Ref lock to prevent multiple simultaneous video fetch requests
  const isGettingVideoRef = useRef(false);
  // 分析并发锁：按 canonicalUrl 粒度
  const analysisLocksRef = useRef<Set<string>>(new Set());
  
  // 跟踪已加载的视频，防止重复加载
  const loadedVideoRef = useRef<string | null>(null);
  // 保存上传视频的 blob URL，用于清理
  const uploadVideoBlobUrlRef = useRef<string | null>(null);

  const [currentStep, setCurrentStep] = useState(1);
  const currentStepRef = useRef(1);
  const setStep = useCallback((step: number) => {
    currentStepRef.current = step;
    setCurrentStep(step);
  }, []);
  const [defaultAnalysisMethod, setDefaultAnalysisMethod] = useState(() => {
    // Read user saved default analysis method from localStorage
    return localStorage.getItem('defaultAnalysisMethod') || 'current';
  });

  // Unified video state machine
  const [videoState, setVideoState] = useState<{
    mode: 'current' | 'link' | 'upload';
    status: 'idle' | 'loading' | 'loaded' | 'error';
    data?: {
      linkInput?: string;
      uploadedFile?: File;
      thumbnail?: string;
      duration?: string;
      durationSeconds?: number;
      videoData?: TikTokVideoData;
    };
    error?: string;
  }>(() => {
    const savedMethod = localStorage.getItem('defaultAnalysisMethod') || 'current';
    return {
      mode: savedMethod as 'current' | 'link' | 'upload',
      status: 'loaded',
      data: { thumbnail: '1080x1920', duration: '25s', durationSeconds: 25 }
    };
  });

  const [selectedPresetDimensions, setSelectedPresetDimensions] = useState<string[]>(() => {
    // 从 localStorage 读取用户上次选择的维度
    const saved = localStorage.getItem('selectedPresetDimensions');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // 验证是否为有效数组且包含有效的维度ID
        if (Array.isArray(parsed) && parsed.length > 0 && parsed.every(id => DEFAULT_DIMENSION_IDS.includes(id as any))) {
          return parsed;
        }
      } catch (e) {
        console.warn('[AnalysisView] Failed to parse saved dimensions:', e);
      }
    }
    // 首次登录：所有用户默认不勾选 Translated Dialogue
    // 因为翻译台词不是每个视频都需要的功能，用户可以按需手动开启
    return DEFAULT_DIMENSION_IDS.filter(id => id !== 'chineseDialogue');
  });
  const [customDimensions, setCustomDimensions] = useState<string[]>([]);
  const [customDimensionInput, setCustomDimensionInput] = useState('');
  const [loadingStatus, setLoadingStatus] = useState('');
  const [analysisProgress, setAnalysisProgress] = useState(0);
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [configSnapshot, setConfigSnapshot] = useState<{
    defaultAnalysisMethod: string;
    selectedPresetDimensions: string[];
  } | null>(null);
  const [showDeepChat, setShowDeepChat] = useState(false);
  const [chatMessages, setChatMessages] = useState<Array<{ id: string, type: 'user' | 'ai', content: string, timestamp: number }>>([]);
  const [chatInput, setChatInput] = useState('');
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [showVideoOptions, setShowVideoOptions] = useState(false);
  const [showVideoSourceSelector, setShowVideoSourceSelector] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<'tiktok' | 'youtube' | 'instagram' | 'meta'>('tiktok');
  const [analysisType, setAnalysisType] = useState<'preset' | 'custom'>('preset');
  const [customTemplateText, setCustomTemplateText] = useState('');
  const [videoNotes, setVideoNotes] = useState('');
  const [tempVideoNotes, setTempVideoNotes] = useState(''); // 临时保存编辑中的备注
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<VideoAnalysisResult | null>(null);
  const [apiValidationStatus, setApiValidationStatus] = useState<'unknown' | 'validating' | 'valid' | 'invalid'>('unknown');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isGettingCurrentVideo, setIsGettingCurrentVideo] = useState(false);
  const [isRefreshingVideo, setIsRefreshingVideo] = useState(false);
  const [isNavigatingToScript, setIsNavigatingToScript] = useState(false);
  const [isDownloadingVideo, setIsDownloadingVideo] = useState(false);
  const [isDownloadingAudio, setIsDownloadingAudio] = useState(false);
  const [isDownloadingScript, setIsDownloadingScript] = useState(false);
  const [currentVideoInfo, setCurrentVideoInfo] = useState<{
    url?: string;
    duration?: string;
    durationSeconds?: number;
    thumbnail?: string;
    title?: string;
    canonicalUrl?: string;
    videoId?: string;
    authorUniqueId?: string;
    author?: string | { uniqueId?: string; nickname?: string };
    description?: string;
    stats?: {
      views?: number;
      likes?: number;
      comments?: number;
      shares?: number;
      favorites?: number;
    };
  } | null>(null);
  const [tiktokVideoData, setTikTokVideoData] = useState<TikTokVideoData | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [isProcessingUrl, setIsProcessingUrl] = useState(false);
  // 存储当前分析记录的ID（用于新建分析后保存备注）
  const [currentAnalysisId, setCurrentAnalysisId] = useState<number | string | null>(analysisId ?? null);

  useEffect(() => {
    currentStepRef.current = currentStep;
  }, [currentStep]);

  // 同步 prop 的 analysisId 变化到内部状态（用于历史分析页的场景）
  useEffect(() => {
    if (analysisId !== null && analysisId !== undefined && analysisId !== currentAnalysisId) {
      setCurrentAnalysisId(analysisId);
    }
  }, [analysisId, currentAnalysisId]);

  // 处理从素材库跳转过来的上传视频
  useEffect(() => {
    const loadUploadedVideo = async () => {
      // 只处理上传的视频（根据 sourcePlatform 判断）
      if (!videoId || !isLocalUploadVideo(sourcePlatform)) {
        return;
      }

      // 防止重复加载同一个视频
      const videoKey = `${videoId}_${videoUrl}`;
      if (loadedVideoRef.current === videoKey) {
        console.log('⏭️ [AnalysisView] 视频已加载，跳过重复加载:', videoKey);
        return;
      }

      // 标记为已加载
      loadedVideoRef.current = videoKey;
      console.log('📥 [AnalysisView] 加载素材库中的上传视频:', { videoId, videoUrl });

      try {
        // 1. 切换到上传模式
        setVideoState({
          mode: 'upload',
          status: 'loading',
          data: {}
        });

        // 2. 通过下载接口获取视频
        const { authorizedFetch } = await import('@/utils/authorizedFetch');
        const response = await authorizedFetch<Response>(
          `/reslibrary/video/download/${videoId}`,
          {
            method: 'GET',
            parseJson: false, // 返回原始Response
          }
        );

        // 3. 从Response中提取blob
        const blob = await response.blob();
        const contentType = response.headers.get('Content-Type') || 'video/mp4';
        
        // 4. 获取文件名（如果可用）
        const contentDisposition = response.headers.get('Content-Disposition');
        let fileName = 'video.mp4';
        if (contentDisposition) {
          const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
          if (match && match[1]) {
            fileName = match[1].replace(/['"]/g, '');
          }
        }

        // 5. 转换为File对象
        const file = new File([blob], fileName, { type: contentType });
        
        // 6. 获取缩略图（优先使用后端缩略图）
        let thumbnail: string | null = null;
        
        try {
          // 尝试从后端获取缩略图
          console.log('🖼️ [AnalysisView] 尝试从后端获取缩略图:', videoId);
          const { authorizedFetch } = await import('@/utils/authorizedFetch');
          const thumbnailResponse = await authorizedFetch<Response>(
            `/reslibrary/video/thumbnail/${videoId}`,
            {
              method: 'GET',
              parseJson: false,
            }
          );
          
          const thumbnailBlob = await thumbnailResponse.blob();
          thumbnail = URL.createObjectURL(thumbnailBlob);
          console.log('✅ [AnalysisView] 后端缩略图获取成功');
        } catch (thumbnailError) {
          console.warn('⚠️ [AnalysisView] 后端缩略图获取失败，使用Canvas生成:', thumbnailError);
          
          // 回退：使用 Canvas 生成缩略图
          thumbnail = await new Promise<string | null>((resolve) => {
            const video = document.createElement('video');
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            
            const timeout = setTimeout(() => {
              URL.revokeObjectURL(video.src);
              resolve(null);
            }, 10000);

            video.oncanplay = () => {
              video.currentTime = 0.1;
            };

            video.onseeked = () => {
              try {
                const maxWidth = 400;
                const maxHeight = 600;
                let width = video.videoWidth;
                let height = video.videoHeight;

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
                ctx?.drawImage(video, 0, 0, width, height);

                const dataURL = canvas.toDataURL('image/jpeg', 0.9);
                clearTimeout(timeout);
                URL.revokeObjectURL(video.src);
                resolve(dataURL);
              } catch (error) {
                clearTimeout(timeout);
                URL.revokeObjectURL(video.src);
                resolve(null);
              }
            };

            video.onerror = () => {
              clearTimeout(timeout);
              URL.revokeObjectURL(video.src);
              resolve(null);
            };

            video.preload = 'metadata';
            video.src = URL.createObjectURL(file);
            video.load();
          });
        }

        // 7. 获取视频时长
        const { getVideoDuration } = await import('@/utils/fileUtils');
        let duration = 0;
        try {
          duration = await getVideoDuration(file);
        } catch (error) {
          console.warn('⚠️ 无法获取视频时长:', error);
        }

        // 8. 创建 blob URL 用于视频播放
        // 先清理旧的 blob URL（如果存在）
        if (uploadVideoBlobUrlRef.current) {
          URL.revokeObjectURL(uploadVideoBlobUrlRef.current);
        }
        const videoBlobUrl = URL.createObjectURL(file);
        uploadVideoBlobUrlRef.current = videoBlobUrl; // 保存到 ref 用于清理
        
        // 9. 更新视频状态和缩略图
        setVideoState({
          mode: 'upload',
          status: 'loaded',
          data: {
            uploadedFile: file,
            thumbnail: thumbnail || undefined,
            duration: duration > 0 ? `${Math.round(duration)}s` : undefined,
            durationSeconds: duration > 0 ? duration : undefined,
          }
        });

        // 10. 设置 currentVideoInfo，让视频播放器可以播放
        setCurrentVideoInfo({
          url: videoBlobUrl,
          thumbnail: thumbnail || undefined,
          duration: duration > 0 ? `${Math.round(duration)}s` : undefined,
          durationSeconds: duration > 0 ? duration : undefined,
          title: file.name.replace(/\.[^/.]+$/, ''), // 去掉文件扩展名
          canonicalUrl: `/reslibrary/video/download/${videoId}`, // 标准下载链接
          videoId: videoId, // 视频ID
          sourcePlatform: sourcePlatform, // 来源平台
        });

        console.log('✅ [AnalysisView] 上传视频加载成功:', {
          fileName: file.name,
          size: file.size,
          duration,
          hasThumbnail: !!thumbnail,
          blobUrl: videoBlobUrl
        });

        // 保持 currentStep = 1（默认值），让用户看到"开始智能分析"按钮
        // 不需要修改 currentStep，因为：
        // - currentStep === 1: 输入视频页面（包含"开始智能分析"按钮）
        // - currentStep === 2: 分析中页面（"后台智能分析中..."）
        // - currentStep === 3: 分析结果页
        // 如果有 analysisId，则由 loadHistoryReport 负责设置 currentStep = 3

        toast({
          title: t('analysis.video.loaded', {}, '视频已加载'),
          description: t('analysis.video.readyToAnalyze', {}, '可以开始智能分析了'),
        });

      } catch (error) {
        console.error('❌ [AnalysisView] 加载上传视频失败:', error);
        
        // 清除加载标记，允许重试
        loadedVideoRef.current = null;
        
        setVideoState(prev => ({
          ...prev,
          status: 'error',
          error: error instanceof Error ? error.message : '加载视频失败'
        }));

        toast({
          title: t('analysis.video.loadFailed', {}, '视频加载失败'),
          description: error instanceof Error ? error.message : t('analysis.video.loadFailedDesc', {}, '无法加载视频文件'),
          variant: "destructive"
        });
      }
    };

    void loadUploadedVideo();

    // 清理函数：当组件卸载或 videoId/sourcePlatform 变化时，清理 blob URL
    return () => {
      if (uploadVideoBlobUrlRef.current) {
        console.log('🧹 [AnalysisView] 清理 blob URL:', uploadVideoBlobUrlRef.current);
        URL.revokeObjectURL(uploadVideoBlobUrlRef.current);
        uploadVideoBlobUrlRef.current = null;
      }
    };
  }, [videoId, sourcePlatform, toast, t]);

  const videoDurationSeconds = useMemo(() => {
    return resolveDurationSeconds([
      videoState.data?.durationSeconds,
      videoState.data?.videoData?.durationSeconds,
      videoState.data?.videoData?.duration,
      videoState.data?.duration,
      currentVideoInfo?.durationSeconds,
      currentVideoInfo?.duration,
      tiktokVideoData?.durationSeconds,
      tiktokVideoData?.duration,
    ]);
  }, [videoState, currentVideoInfo, tiktokVideoData]);

  const getDurationFromDom = useCallback(() => {
    if (typeof document === 'undefined') {
      return undefined;
    }
    const selectors = DURATION_DOM_SELECTORS[videoState.mode] ?? [];
    for (const selector of selectors) {
      try {
        const element = document.querySelector<HTMLElement>(selector);
        if (!element) {
          continue;
        }
        const datasetValue = element.getAttribute('data-duration-seconds');
        if (datasetValue) {
          const parsedValue = Number(datasetValue);
          if (Number.isFinite(parsedValue) && parsedValue > 0) {
            return parsedValue;
          }
        }
        const parsed = parseDurationToSeconds(extractDurationText(element.textContent));
        if (parsed !== undefined) {
          return parsed;
        }
      } catch (error) {
        console.warn('[AnalysisView] duration DOM selector failed', selector, error);
      }
    }
    return undefined;
  }, [videoState.mode]);

  const isDeepAnalysis = useMemo(
    () => typeof videoDurationSeconds === 'number' && videoDurationSeconds > LONG_VIDEO_THRESHOLD_SECONDS,
    [videoDurationSeconds]
  );

  useEffect(() => {
    if (videoDurationSeconds !== undefined) {
      return;
    }
    const domSeconds = getDurationFromDom();
    if (domSeconds === undefined) {
      return;
    }
    setVideoState(prev => {
      const existingSeconds =
        prev.data?.durationSeconds ?? parseDurationToSeconds(prev.data?.duration ?? null);
      if (existingSeconds && Math.abs(existingSeconds - domSeconds) < 1) {
        return prev;
      }
      const formatted = prev.data?.duration ?? formatDurationLabel(domSeconds);
      const prevVideoData = (prev.data as { videoData?: VideoData } | undefined)?.videoData ?? {};
      return {
        ...prev,
        data: {
          ...prev.data,
          duration: formatted,
          durationSeconds: domSeconds,
          videoData: {
            ...prevVideoData,
            duration: prevVideoData.duration ?? formatted,
            durationSeconds: domSeconds,
          },
        },
      };
    });
  }, [videoDurationSeconds, getDurationFromDom]);


  // Virtual segment related state
  const [virtualSegments, setVirtualSegments] = useState<VirtualVideoSegment[]>([]);
  const [selectedSegment, setSelectedSegment] = useState<VirtualVideoSegment | null>(null);
  const [isGeneratingSegments, setIsGeneratingSegments] = useState(false);
  const [segmentGenerationProgress, setSegmentGenerationProgress] = useState(0);

  // Ref to prevent duplicate fallback attempts
  const fallbackAttemptedRef = useRef(false);
  const analysisDebugIdRef = useRef<string | null>(null);
  const historySegmentAttemptedRef = useRef<string | null>(null); // 记录已尝试生成片段的历史报告ID
  const lastVideoUrlRef = useRef<string | null>(null); // 记录上次使用的视频URL，用于检测URL是否真的变化
  const lastLoadedAnalysisIdRef = useRef<number | string | null>(null); // 记录上次加载的历史报告ID，防止重复加载
  const uploadDurationRef = useRef<HTMLSpanElement | null>(null);
  const currentDurationRef = useRef<HTMLSpanElement | null>(null);
  const linkDurationRef = useRef<HTMLSpanElement | null>(null);

  // 查看模式状态
  const [viewMode, setViewMode] = useState<'new' | 'history'>('new');
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isPollingAnalysis, setIsPollingAnalysis] = useState(false);
  const pollingIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const pollingAnalysisIdRef = useRef<number | string | null>(null);
  const activeAnalysisIdRef = useRef<number | string | null>(analysisId ?? null);
  const shouldAutoNavigateRef = useRef(true); // 控制完成后是否自动跳转结果页

  // 素材库集成：视频自动保存
  const addTagsMutation = useAddTagsToResource();
  const { data: tagsData } = useAllTags();

  // 轮询函数 - 使用 ref 避免闭包问题
  const pollAnalysisStatus = useCallback(async () => {
    const analysisId = pollingAnalysisIdRef.current;
    if (!analysisId) return;

    console.log('🔄 [AnalysisView] 轮询分析状态...', { analysisId });

    try {
      // 动态导入 resLibraryService
      const { default: resLibraryService } = await import('@/services/resLibraryService');

      // 从后端API读取分析详情（现在包含 analysisStatus 字段）
      const detail = await resLibraryService.getAnalysisDetail(analysisId);

      if (detail && detail.analysisStatus) {
        const currentStatus = detail.analysisStatus;
        console.log('📊 [AnalysisView] 轮询获取到状态:', currentStatus);

        if (currentStatus === 'completed') {
          // 状态变为 completed，停止轮询并更新分析结果数据
          console.log('✅ [AnalysisView] 检测到分析完成，停止轮询');
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
          setIsPollingAnalysis(false);
          pollingAnalysisIdRef.current = null;

          // 只更新分析结果数据，不重新加载整个页面
          const report = await resLibraryService.getAnalysisDetail(analysisId);
          if (report) {
            console.log('📊 [AnalysisView] 更新完整的分析结果数据');

            // 🔄 格式化数据库返回的数据（将纯数字转换为 123k, 456M 格式）
            const formattedReport = {
              ...report,
              videoOverview: {
                ...report.videoOverview,
                performance: {
                  views: formatStatCount(report.videoOverview?.performance?.views) || '-',
                  likes: formatStatCount(report.videoOverview?.performance?.likes) || '-',
                  comments: formatStatCount(report.videoOverview?.performance?.comments) || '-',
                  shares: formatStatCount(report.videoOverview?.performance?.shares) || '-',
                }
              }
            };

            // 仅在当前查看同一个分析时才更新结果并考虑跳转
            if (activeAnalysisIdRef.current === analysisId || viewMode === 'history') {
              setAnalysisResult(formattedReport);
              // 轮询完成跳转：只有当前在步骤 2 且是正在轮询的任务时才跳转
              const shouldJump =
                shouldAutoNavigateRef.current &&
                activeAnalysisIdRef.current === analysisId &&
                pollingAnalysisIdRef.current === analysisId &&
                currentStepRef.current === 2;
              
              console.log('🔄 [轮询完成] 跳转判断:', {
                shouldJump,
                activeId: activeAnalysisIdRef.current,
                pollingId: pollingAnalysisIdRef.current,
                analysisId,
                currentStep: currentStepRef.current
              });

              if (shouldJump) {
                console.log('✅ [轮询完成] 切换到步骤 3');
                setStep(3);
              }
            }
          }

          toast({
            title: t('analysis.analysisCompleted', {}, '✅ 分析完成'),
            description: t('analysis.analysisCompletedDesc', {}, '分析报告已生成'),
          });
        } else if (currentStatus === 'failed') {
          // 状态变为 failed，停止轮询
          console.error('❌ [AnalysisView] 检测到分析失败，停止轮询');
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
          setIsPollingAnalysis(false);
          pollingAnalysisIdRef.current = null;

          toast({
            title: t('analysis.analysisFailed', {}, '❌ 分析失败'),
            description: detail.errorMessage || t('analysis.analysisFailedDesc', {}, '分析过程中发生错误'),
            variant: 'destructive'
          });
        }
      }
    } catch (error) {
      console.error('❌ [AnalysisView] 轮询状态失败:', error);
    }
  }, [toast, t, currentStep, viewMode, setStep]);

  // 保存视频备注函数
  const saveVideoNotes = useCallback(async (notes: string) => {
    // 优先使用内部状态的 currentAnalysisId，如果没有则使用 prop 的 analysisId
    const effectiveAnalysisId = currentAnalysisId || analysisId;

    if (!effectiveAnalysisId) {
      toast({
        title: t('common.error', {}, '错误'),
        description: t('analysis.notes.noAnalysisId', {}, '未找到分析记录ID'),
        variant: 'destructive'
      });
      return;
    }

    try {
      // 动态导入 resLibraryService
      const { default: resLibraryService } = await import('@/services/resLibraryService');

      console.log('💾 [AnalysisView] 保存视频备注', { effectiveAnalysisId, notes });

      await resLibraryService.updateAnalysisReport({
        analysisId: effectiveAnalysisId,
        remark: notes
      });

      console.log('✅ [AnalysisView] 视频备注保存成功');

      toast({
        title: t('common.success', {}, '✅ 成功'),
        description: t('analysis.notes.saved', {}, '备注已保存'),
      });
    } catch (error) {
      console.error('❌ [AnalysisView] 保存视频备注失败:', error);

      toast({
        title: t('common.error', {}, '错误'),
        description: error instanceof Error ? error.message : t('analysis.notes.saveFailed', {}, '备注保存失败'),
        variant: 'destructive'
      });
    }
  }, [currentAnalysisId, analysisId, toast, t]);

  // 历史报告加载函数（通过 analysisId）
  const loadHistoryReport = useCallback(async (analysisId: number | string, isPolling = false) => {
    console.log('📖 [AnalysisView] loadHistoryReport 调用', { analysisId, isPolling });

    if (!isPolling) {
      setIsLoadingHistory(true);
      setViewMode('history');
    }

    try {
      // 动态导入 resLibraryService
      const { default: resLibraryService } = await import('@/services/resLibraryService');

      // 从后端API读取分析详情（包含格式化后的完整信息）
      const detail = await resLibraryService.getAnalysisDetail(analysisId);
      console.log('📋 [AnalysisView] 获取到 detail:', detail);

      let finalCanonicalUrl: string | undefined;

      if (detail) {
        // 获取分析状态
        const currentStatus = detail.analysisStatus;
        console.log('🔍 [AnalysisView] 分析状态:', currentStatus, {
          detailStatus: detail.analysisStatus
        });

        // 如果是 processing 状态，显示加载提示并启动轮询
        if (currentStatus === 'processing') {
          console.log('⏳ [AnalysisView] 分析正在处理中，启动轮询', { analysisId });
          setIsPollingAnalysis(true);

          // 显示 processing 状态的报告（可能只有部分数据）
          if (detail) {
            // 🔄 格式化数据库返回的数据
            const formattedReport = {
              ...detail,
              videoOverview: detail.videoOverview ? {
                ...detail.videoOverview,
                performance: {
                  views: formatStatCount(detail.videoOverview?.performance?.views) || '-',
                  likes: formatStatCount(detail.videoOverview?.performance?.likes) || '-',
                  comments: formatStatCount(detail.videoOverview?.performance?.comments) || '-',
                  shares: formatStatCount(detail.videoOverview?.performance?.shares) || '-',
                }
              } : undefined
            };
            setAnalysisResult(formattedReport);
            analysisDebugIdRef.current = `history-${analysisId}`;
          }

          const videoInfo = detail.videoInfo;
          
          // 检查 videoInfo 是否存在
          if (!videoInfo) {
            console.warn('⚠️ [AnalysisView] videoInfo 不存在，使用默认值');
            // 仍然设置分析结果，但跳过视频信息设置
            setIsPollingAnalysis(false);
            setIsLoadingHistory(false);
            return;
          }
          
          const historyDurationSeconds =
            typeof videoInfo.duration === 'number'
              ? videoInfo.duration
              : parseDurationToSeconds(videoInfo.duration ?? null);

          // 🔄 从后端读取备注
          setVideoNotes(detail.remark || '');

          // 从历史记录构建 canonicalUrl（优先使用 canonicalUrl，否则尝试构建）
          const historyCanonicalUrl = (videoInfo as any).canonicalUrl ||
            ((videoInfo as any).authorName && detail.videoId
              ? `https://www.tiktok.com/@${(videoInfo as any).authorName}/video/${detail.videoId}`
              : undefined);
          
          finalCanonicalUrl = historyCanonicalUrl;

          console.log('🔍 [AnalysisView] 从历史记录加载 currentVideoInfo (路径1):', {
            hasCanonicalUrl: !!(videoInfo as any).canonicalUrl,
            canonicalUrl: historyCanonicalUrl,
            videoId: detail.videoId,
            authorName: (videoInfo as any).authorName,
            sourcePlatform: (videoInfo as any).sourcePlatform
          });

          setCurrentVideoInfo({
            title: videoInfo.videoTitle,
            duration: `${videoInfo.duration}s`,
            durationSeconds: historyDurationSeconds,
            canonicalUrl: historyCanonicalUrl,
            videoId: detail.videoId?.toString(),
            author: (videoInfo as any).authorName,
            description: (videoInfo as any).videoDescription,
            sourcePlatform: (videoInfo as any).sourcePlatform  // ✅ 保存 sourcePlatform 用于后续判断
          });

          setVideoState(prev => {
            const prevData = prev.data ?? {};
            const prevVideoData = (prevData as { videoData?: VideoData }).videoData ?? {};

            return {
              ...prev,
              mode: 'current',
              status: 'loaded',
              data: {
                ...prevData,
                thumbnail: (prevData as { thumbnail?: string }).thumbnail,
                duration: videoInfo.duration ? `${videoInfo.duration}s` : (prevData as { duration?: string }).duration,
                durationSeconds: historyDurationSeconds ?? (prevData as { durationSeconds?: number }).durationSeconds,
                videoData: {
                  ...prevVideoData,
                  title: videoInfo.videoTitle,
                  duration: videoInfo.duration ? `${videoInfo.duration}s` : (prevData as { duration?: string }).duration,
                  durationSeconds: historyDurationSeconds ?? prevVideoData.durationSeconds,
                }
              }
            };
          });
          setStep(3); // 直接显示分析结果页

          // 清除之前的轮询定时器
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }

          // 设置轮询 ID 并启动轮询（每5秒查询一次）
          pollingAnalysisIdRef.current = analysisId;
          console.log('🚀 [AnalysisView] 启动轮询定时器，analysisId:', analysisId);
          pollingIntervalRef.current = setInterval(pollAnalysisStatus, 5000);

          if (!isPolling) {
            toast({
              title: t('analysis.processingReport', {}, '⏳ 分析进行中'),
              description: t('analysis.processingReportDesc', {}, '分析正在进行中，请稍候...'),
            });
          }
        }
        // 如果状态变为 completed，停止轮询并刷新数据
        else if (currentStatus === 'completed') {
          console.log('✅ [AnalysisView] 分析已完成', { analysisId });

          // 停止轮询
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
          setIsPollingAnalysis(false);

          // 加载完整的分析数据
          // 🔄 格式化数据库返回的数据
          const formattedReport = {
            ...detail,
            videoOverview: {
              ...detail.videoOverview,
              performance: {
                views: formatStatCount(detail.videoOverview?.performance?.views) || '-',
                likes: formatStatCount(detail.videoOverview?.performance?.likes) || '-',
                comments: formatStatCount(detail.videoOverview?.performance?.comments) || '-',
                shares: formatStatCount(detail.videoOverview?.performance?.shares) || '-',
              }
            }
          };
          setAnalysisResult(formattedReport);
          analysisDebugIdRef.current = `history-${analysisId}`;

          const videoInfo = detail.videoInfo;
          
          // 检查 videoInfo 是否存在
          if (!videoInfo) {
            console.warn('⚠️ [AnalysisView] videoInfo 不存在（路径2）');
            setIsLoadingHistory(false);
            return;
          }
          
          const historyDurationSeconds =
            typeof videoInfo.duration === 'number'
              ? videoInfo.duration
              : parseDurationToSeconds(videoInfo.duration ?? null);

          // 🔄 从后端读取备注
          setVideoNotes(detail.remark || '');

          // 从历史记录构建 canonicalUrl（优先使用 canonicalUrl，否则尝试构建）
          const historyCanonicalUrl2 = (videoInfo as any).canonicalUrl ||
            ((videoInfo as any).authorName && detail.videoId
              ? `https://www.tiktok.com/@${(videoInfo as any).authorName}/video/${detail.videoId}`
              : undefined);
          
          finalCanonicalUrl = historyCanonicalUrl2;

          console.log('🔍 [AnalysisView] 从历史记录加载 currentVideoInfo (路径2):', {
            hasCanonicalUrl: !!(videoInfo as any).canonicalUrl,
            canonicalUrl: historyCanonicalUrl2,
            videoId: detail.videoId,
            authorName: (videoInfo as any).authorName,
            sourcePlatform: (videoInfo as any).sourcePlatform
          });

          setCurrentVideoInfo({
            url: videoInfo.videoUrl,
            title: videoInfo.videoTitle,
            thumbnail: videoInfo.thumbnailUrl,
            duration: `${videoInfo.duration}s`,
            durationSeconds: historyDurationSeconds,
            canonicalUrl: historyCanonicalUrl2,
            videoId: detail.videoId?.toString(),
            author: (videoInfo as any).authorName,
            description: (videoInfo as any).videoDescription,
            sourcePlatform: (videoInfo as any).sourcePlatform  // ✅ 保存 sourcePlatform 用于后续判断
          });

          setVideoState(prev => {
            const prevData = prev.data ?? {};
            const prevVideoData = (prevData as { videoData?: VideoData }).videoData ?? {};

            return {
              ...prev,
              mode: 'current',
              status: 'loaded',
              data: {
                ...prevData,
                thumbnail: (prevData as { thumbnail?: string }).thumbnail,
                duration: videoInfo.duration ? `${videoInfo.duration}s` : (prevData as { duration?: string }).duration,
                durationSeconds: historyDurationSeconds ?? (prevData as { durationSeconds?: number }).durationSeconds,
                videoData: {
                  ...prevVideoData,
                  title: videoInfo.videoTitle,
                  duration: videoInfo.duration ? `${videoInfo.duration}s` : (prevData as { duration?: string }).duration,
                  durationSeconds: historyDurationSeconds ?? prevVideoData.durationSeconds,
                }
              }
            };
          });
          setStep(3); // 直接显示分析结果页

          if (isPolling) {
            toast({
              title: t('analysis.analysisCompleted', {}, '✅ 分析完成'),
              description: t('analysis.analysisCompletedDesc', {}, '分析报告已生成'),
            });
          }
        }
        // 如果状态是 failed，停止轮询
        else if (currentStatus === 'failed') {
          console.error('❌ [AnalysisView] 分析失败', { analysisId });

          // 停止轮询
          if (pollingIntervalRef.current) {
            clearInterval(pollingIntervalRef.current);
            pollingIntervalRef.current = null;
          }
          setIsPollingAnalysis(false);

          const errorMsg = detail.errorMessage || t('analysis.analysisFailedDesc', {}, '分析过程中发生错误');
          toast({
            title: t('analysis.analysisFailed', {}, '❌ 分析失败'),
            description: errorMsg,
            variant: 'destructive'
          });
        }
        // pending 或其他状态
        else {
          // 🔄 格式化数据库返回的数据
          const formattedReport = {
            ...detail,
            videoOverview: detail.videoOverview ? {
              ...detail.videoOverview,
              performance: {
                views: formatStatCount(detail.videoOverview?.performance?.views) || '-',
                likes: formatStatCount(detail.videoOverview?.performance?.likes) || '-',
                comments: formatStatCount(detail.videoOverview?.performance?.comments) || '-',
                shares: formatStatCount(detail.videoOverview?.performance?.shares) || '-',
              }
            } : undefined
          };
          setAnalysisResult(formattedReport);
          analysisDebugIdRef.current = `history-${analysisId}`;

          const videoInfo = detail.videoInfo;
          
          // 检查 videoInfo 是否存在
          if (!videoInfo) {
            console.warn('⚠️ [AnalysisView] videoInfo 不存在（路径3）');
            setIsLoadingHistory(false);
            return;
          }
          
          const historyDurationSeconds =
            typeof videoInfo.duration === 'number'
              ? videoInfo.duration
              : parseDurationToSeconds(videoInfo.duration ?? null);

          // 🔄 从后端读取备注
          setVideoNotes(detail.remark || '');

          // 从历史记录构建 canonicalUrl（优先使用 canonicalUrl，否则尝试构建）
          const historyCanonicalUrl3 = (videoInfo as any).canonicalUrl ||
            ((videoInfo as any).authorName && detail.videoId
              ? `https://www.tiktok.com/@${(videoInfo as any).authorName}/video/${detail.videoId}`
              : undefined);
          
          finalCanonicalUrl = historyCanonicalUrl3;

          console.log('🔍 [AnalysisView] 从历史记录加载 currentVideoInfo (路径3):', {
            hasCanonicalUrl: !!(videoInfo as any).canonicalUrl,
            canonicalUrl: historyCanonicalUrl3,
            videoId: detail.videoId,
            authorName: (videoInfo as any).authorName,
            sourcePlatform: (videoInfo as any).sourcePlatform
          });

          setCurrentVideoInfo({
            url: videoInfo.videoUrl,
            title: videoInfo.videoTitle,
            thumbnail: videoInfo.thumbnailUrl,
            duration: `${videoInfo.duration}s`,
            durationSeconds: historyDurationSeconds,
            canonicalUrl: historyCanonicalUrl3,
            videoId: detail.videoId?.toString(),
            author: (videoInfo as any).authorName,
            description: (videoInfo as any).videoDescription,
            sourcePlatform: (videoInfo as any).sourcePlatform  // ✅ 保存 sourcePlatform 用于后续判断
          });

          setVideoState(prev => {
            const prevData = prev.data ?? {};
            const prevVideoData = (prevData as { videoData?: VideoData }).videoData ?? {};

            return {
              ...prev,
              mode: 'current',
              status: 'loaded',
              data: {
                ...prevData,
                thumbnail: (prevData as { thumbnail?: string }).thumbnail,
                duration: videoInfo.duration ? `${videoInfo.duration}s` : (prevData as { duration?: string }).duration,
                durationSeconds: historyDurationSeconds ?? (prevData as { durationSeconds?: number }).durationSeconds,
                videoData: {
                  ...prevVideoData,
                  title: videoInfo.videoTitle,
                  duration: videoInfo.duration ? `${videoInfo.duration}s` : (prevData as { duration?: string }).duration,
                  durationSeconds: historyDurationSeconds ?? prevVideoData.durationSeconds,
                }
              }
            };
          });
          setStep(3); // 直接显示分析结果页
        }

        console.log('✅ [AnalysisView] 历史报告加载成功', { analysisId, status: currentStatus });
        
        // 🔥 自动刷新视频链接（立即执行，等待完成）
        // 这样可以确保片段生成时使用的是新鲜的视频URL
        if (finalCanonicalUrl) {
          console.log('🔄 [AnalysisView] 自动检测视频链接有效性...', finalCanonicalUrl);
          // 立即执行并等待完成，确保 URL 刷新后再触发片段生成
          refreshVideoUrl(finalCanonicalUrl!, true).catch(error => {
            console.warn('[AnalysisView] 静默视频刷新失败（这是正常的，不影响使用）:', error instanceof Error ? error.message : error);
          });
        }
      } else {
        toast({
          title: t('analysis.reportLoadFailed', {}, '报告加载失败'),
          description: t('analysis.reportNotFound', {}, '未找到该分析报告'),
          variant: 'destructive'
        });
      }
    } catch (error) {
      console.error('❌ [AnalysisView] 加载历史报告失败:', error);

      // 如果是轮询过程中的错误，不显示toast，避免频繁提示
      if (!isPolling) {
        toast({
          title: t('analysis.reportLoadFailed', {}, '报告加载失败'),
          description: error instanceof Error ? error.message : t('common.unknownError', {}, '未知错误'),
          variant: 'destructive'
        });
      }
    } finally {
      if (!isPolling) {
        setIsLoadingHistory(false);
      }
    }
  }, [toast, t, currentStep, viewMode, setStep]);

  // 监听analysisId变化，加载历史报告
  useEffect(() => {
    if (analysisId !== undefined && analysisId !== null) {
      // 防止重复加载同一个历史报告
      if (lastLoadedAnalysisIdRef.current === analysisId) {
        console.log('[AnalysisView] 历史报告已加载，跳过重复加载:', analysisId);
        return;
      }

      lastLoadedAnalysisIdRef.current = analysisId;
      loadHistoryReport(analysisId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysisId]); // 只依赖 analysisId，避免 loadHistoryReport 变化导致重复加载

  // 组件卸载时清理轮询定时器
  useEffect(() => {
    return () => {
      if (pollingIntervalRef.current) {
        console.log('🧹 [AnalysisView] 清理轮询定时器');
        clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
    };
  }, []);

  // 清理 videoState.data.thumbnail 的 blob URL，防止内存泄漏
  useEffect(() => {
    return () => {
      const thumbnail = videoState.data?.thumbnail;
      if (thumbnail && thumbnail.startsWith('blob:')) {
        console.log('🧹 [AnalysisView] 清理缩略图 blob URL');
        URL.revokeObjectURL(thumbnail);
      }
    };
  }, [videoState.data?.thumbnail]);

  // 监听videoUrl变化，用于"去分析"功能
  useEffect(() => {
    if (videoUrl && viewMode !== 'history') {
      // 自动填充URL到输入框
      setUrlInput(videoUrl);
      setVideoState(prev => ({
        ...prev,
        mode: 'link',
        data: { ...prev.data, linkInput: videoUrl }
      }));
    }
  }, [videoUrl, viewMode]);

  // Function to generate file thumbnails
  const generateFileThumbnail = useCallback(async (file: File): Promise<string | null> => {
    try {
      if (file.type.startsWith('image/')) {
        // Image files use FileReader directly
        return new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = (event) => {
            resolve(event.target?.result as string || null);
          };
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        });
      } else if (file.type.startsWith('video/')) {
        // Video files generate first frame as thumbnail
        return new Promise((resolve) => {
          const video = document.createElement('video');
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');

          let isResolved = false;
          const timeout = setTimeout(() => {
            if (!isResolved) {
              isResolved = true;
              console.warn(t('analysis.console.videoThumbnailTimeout', {}, 'Video thumbnail generation timeout'));
              cleanup();
              resolve(null);
            }
          }, 10000); // 10秒超时

          const cleanup = () => {
            clearTimeout(timeout);
            if (video.src) {
              URL.revokeObjectURL(video.src);
              video.src = '';
              video.load();
            }
          };

          const generateThumbnail = () => {
            if (isResolved) return;
            try {
              // Calculate aspect ratio preserving dimensions
              const maxDimension = 320;
              let width = video.videoWidth;
              let height = video.videoHeight;

              if (width > maxDimension || height > maxDimension) {
                if (width > height) {
                  height = (height / width) * maxDimension;
                  width = maxDimension;
                } else {
                  width = (width / height) * maxDimension;
                  height = maxDimension;
                }
              }

              // Set canvas dimensions
              canvas.width = width;
              canvas.height = height;

              // Draw current video frame to canvas
              ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);

              // Convert to Base64
              const thumbnailUrl = canvas.toDataURL('image/jpeg', 0.7);
              isResolved = true;
              cleanup();
              resolve(thumbnailUrl);
            } catch (error) {
              console.warn(t('analysis.console.videoThumbnailFailed', {}, 'Video thumbnail generation failed:'), error);
              isResolved = true;
              cleanup();
              resolve(null);
            }
          };

          // Listen for video metadata loading completion
          video.onloadedmetadata = () => {
            if (isResolved) return;

            // Try to jump to 1 second, use current position if video is too short
            const targetTime = Math.min(1, video.duration * 0.1);
            if (targetTime > 0 && video.duration > targetTime) {
              video.currentTime = targetTime;

              // Listen for seek completion
              video.onseeked = () => {
                video.onseeked = null;
                generateThumbnail();
              };
            } else {
              // Video too short or cannot seek, generate thumbnail directly
              generateThumbnail();
            }
          };

          video.onloadeddata = () => {
            // If metadata event didn't trigger, try generating directly
            if (isResolved) return;
            setTimeout(() => {
              if (!isResolved) {
                generateThumbnail();
              }
            }, 100);
          };

          video.onerror = (event) => {
            if (isResolved) return;
            console.warn(t('analysis.console.videoLoadFailed', {}, 'Video loading failed, unable to generate thumbnail'), event);
            isResolved = true;
            cleanup();
            resolve(null);
          };

          // Set video properties
          video.muted = true;
          video.playsInline = true;
          video.crossOrigin = 'anonymous';

          // Set video source
          try {
            video.src = URL.createObjectURL(file);
            video.load();
          } catch (error) {
            console.warn(t('analysis.console.createVideoUrlFailed', {}, 'Failed to create video object URL:'), error);
            isResolved = true;
            resolve(null);
          }
        });
      } else {
        // Other file types do not generate thumbnails
        return null;
      }
    } catch (error) {
      console.error(t('analysis.console.thumbnailError', {}, 'Thumbnail generation error:'), error);
      return null;
    }
  }, [t]);

  // Check Content Script connection status
  const checkContentScriptConnection = useCallback(async (): Promise<boolean> => {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.tabs) {
        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          if (tabs[0]?.id) {
            chrome.tabs.sendMessage(tabs[0].id, {
              type: 'PING'
            }, (response) => {
              if (chrome.runtime.lastError) {
                console.warn('[AnalysisView] Content Script connection detection failed:', chrome.runtime.lastError.message);
                resolve(false);
              } else {
                console.log('[AnalysisView] Content Script connection normal:', response);
                resolve(!!response?.success);
              }
            });
          } else {
            resolve(false);
          }
        });
      } else {
        resolve(true); // Development environment
      }
    });
  }, []);

  // Message sending with retry mechanism
  const sendMessageWithRetry = useCallback(async (message: any, maxRetries: number = 3): Promise<any> => {
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        console.log(`[AnalysisView] Message sending attempt ${attempt}/${maxRetries}:`, message);

        const response = await new Promise<any>((resolve, reject) => {
          if (typeof chrome !== 'undefined' && chrome.tabs) {
            chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
              if (tabs[0]?.id) {
                chrome.tabs.sendMessage(tabs[0].id, message, (response) => {
                  if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                  } else {
                    resolve(response);
                  }
                });
              } else {
                reject(new Error(t('analysis.console.noCurrentTab', {}, 'Unable to find current tab')));
              }
            });
          } else {
            // 开发环境模拟
            setTimeout(() => {
              resolve({
                success: true,
                videoInfo: {
                  url: 'https://v16-webapp-prime.tiktok.com/video/example.mp4',
                  duration: '00:25',
                  thumbnail: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
                  title: t('analysis.video.defaultTitle', {}, 'TikTok视频')
                }
              });
            }, 2000);
          }
        });

        console.log(`[AnalysisView] 消息发送成功:`, response);
        return response;

      } catch (error) {
        console.warn(`[AnalysisView] 消息发送失败 (尝试 ${attempt}/${maxRetries}):`, error);

        if (attempt < maxRetries) {
          // Wait 500ms before retry
          await new Promise(resolve => setTimeout(resolve, 500));
          continue;
        } else {
          throw error;
        }
      }
    }
  }, []);

  // 刷新视频链接的核心逻辑
  const refreshVideoUrl = useCallback(async (canonicalUrl: string, silent = false) => {
    if (isRefreshingVideo) return;

    setIsRefreshingVideo(true);
    if (!silent) {
      toast({
        title: t('common.processing', {}, '处理中...'),
        description: t('analysis.toast.refreshingVideo', {}, '正在尝试刷新过期视频链接...'),
      });
    }

    try {
      // 📌 判断视频类型：上传视频 vs TikTok 视频（统一使用 sourcePlatform）
      const isUploadedVideo = isLocalUploadVideo(currentVideoInfo?.sourcePlatform);
      
      if (isUploadedVideo) {
        // ✅ 上传视频：使用 authorizedFetch 获取视频文件
        console.log('🔄 [AnalysisView] 刷新上传视频:', canonicalUrl);
        
        const { authorizedFetch } = await import('@/utils/authorizedFetch');
        const response = await authorizedFetch<Response>(
          canonicalUrl,
          {
            method: 'GET',
            parseJson: false, // 返回原始Response
          }
        );

        // 从Response中提取blob
        const blob = await response.blob();
        const videoBlobUrl = URL.createObjectURL(blob);
        
        console.log('✅ [AnalysisView] 上传视频刷新成功:', videoBlobUrl);
        
        // 更新 currentVideoInfo（保持现有信息，只更新 url）
        setCurrentVideoInfo(prev => prev ? {
          ...prev,
          url: videoBlobUrl,  // 更新为新的 blob URL
        } : {
          url: videoBlobUrl,
          canonicalUrl: canonicalUrl,
          sourcePlatform: 'local_upload',
        });
        
        if (!silent) {
          toast({
            title: t('common.success', {}, '成功'),
            description: t('analysis.toast.refreshSuccess', {}, '视频链接已刷新'),
          });
        }
      } else {
        // ✅ TikTok/Instagram 视频：使用 tiktokVideoService
        console.log('🔄 [AnalysisView] 刷新 TikTok 视频:', canonicalUrl);
        
      // 使用 tiktokVideoService 通过 URL 获取新数据
      const refreshedData = await tiktokVideoService.getVideoByUrl(canonicalUrl);
      
      if (refreshedData?.videoUrl) {
          console.log('✅ [AnalysisView] TikTok 视频刷新成功:', refreshedData.videoUrl);
        
        // 更新 currentVideoInfo（完整更新所有字段）
        setCurrentVideoInfo(prev => prev ? {
            ...prev,
            url: refreshedData.videoUrl,
            videoId: refreshedData.videoId || prev.videoId,
            title: refreshedData.title || prev.title,
            thumbnail: refreshedData.thumbnail || prev.thumbnail,
            duration: refreshedData.duration || prev.duration,
            durationSeconds: refreshedData.durationSeconds || prev.durationSeconds,
        } : {
            // 如果 prev 是 null，创建新的 currentVideoInfo
            url: refreshedData.videoUrl,
            videoId: refreshedData.videoId,
            title: refreshedData.title || t('tiktok.video', {}, 'TikTok视频'),
            thumbnail: refreshedData.thumbnail || '',
            duration: refreshedData.duration || '00:00',
            durationSeconds: refreshedData.durationSeconds,
            canonicalUrl: canonicalUrl,
            author: refreshedData.author?.uniqueId || refreshedData.authorUniqueId,
        });
        
        // 更新 tiktokVideoData
        setTikTokVideoData(refreshedData);
        
        // 同时更新 videoState 以保持一致
         setVideoState(prev => ({
            ...prev,
            data: {
                ...prev.data,
                videoUrl: refreshedData.videoUrl,
                videoData: {
                    ...(prev.data as any)?.videoData,
                    videoUrl: refreshedData.videoUrl
                }
            }
        }));

        if (!silent) {
          toast({
            title: t('common.success', {}, '成功'),
            description: t('analysis.toast.refreshSuccess', {}, '视频链接已刷新'),
          });
        }
      } else {
        throw new Error('Failed to get video URL');
        }
      }
    } catch (error) {
      // 在静默模式下，只记录warning而不是error，避免控制台污染
      if (silent) {
        console.warn('[AnalysisView] 静默视频刷新失败（这是正常的，不影响使用）:', error instanceof Error ? error.message : String(error));
        // 静默模式下不做任何用户提示，也不抛出错误
      } else {
        console.error('❌ [AnalysisView] 视频刷新失败:', error);
        toast({
          title: t('common.error', {}, '错误'),
          description: t('analysis.toast.refreshFailed', {}, '刷新视频链接失败'),
          variant: "destructive"
        });
      }
    } finally {
      setIsRefreshingVideo(false);
    }
  }, [isRefreshingVideo, t, toast]);

  // 获取当前TikTok页面视频的函数 - 使用新的TikTokVideoService
  // 刷新视频链接（处理403过期问题）
  const handleVideoRefresh = useCallback(async () => {
    if (!currentVideoInfo?.canonicalUrl) return;
    await refreshVideoUrl(currentVideoInfo.canonicalUrl);
  }, [currentVideoInfo?.canonicalUrl, refreshVideoUrl]);

  const getCurrentVideo = useCallback(async () => {
    // 检查锁和状态，防止重复请求
    if (isGettingVideoRef.current || isGettingCurrentVideo) return;

    // Google Analytics 事件追踪 - 获取当前视频按钮点击（不阻塞主流程）
    sendGAEvent('button_click', {
      button_id: 'get_current_video',
      action: 'get_current_video',
      timestamp: Date.now()
    }).catch(err => console.error('[GA] Failed to send event:', err));

    try {
      // 立即上锁
      isGettingVideoRef.current = true;
      setIsGettingCurrentVideo(true);

      toast({
        title: t('analysis.toast.gettingVideo.title', {}, '📹 正在获取视频'),
        description: t('analysis.toast.gettingVideo.description', {}, '正在连接TikTok页面...'),
      });

      // 使用新的TikTokVideoService获取当前视频
      const videoData = await tiktokVideoService.getCurrentVideo();

      // 更新状态
      const detectedDurationSeconds = extractDurationFromVideoData(videoData);
      setTikTokVideoData(videoData);

      console.log('🔍 [AnalysisView] 构建 currentVideoInfo - 来源: getCurrentVideo', {
        hasCanonicalUrl: !!videoData.canonicalUrl,
        canonicalUrl: videoData.canonicalUrl,
        hasVideoUrl: !!videoData.videoUrl,
        videoUrl: videoData.videoUrl?.substring(0, 80) + '...',
        videoId: videoData.videoId,
        authorUniqueId: videoData.authorUniqueId
      });

      setCurrentVideoInfo({
        url: videoData.videoUrl,
        duration: videoData.duration,
        durationSeconds: detectedDurationSeconds,
        thumbnail: videoData.thumbnail,
        title: videoData.title,
        canonicalUrl: videoData.canonicalUrl,
        videoId: videoData.videoId,
        authorUniqueId: videoData.authorUniqueId,
        author: videoData.author,
        description: videoData.description,
        stats: videoData.stats ? {
          views: videoData.stats.playCount,
          likes: videoData.stats.likeCount,
          comments: videoData.stats.commentCount,
          shares: videoData.stats.shareCount
        } : undefined
      });

      setVideoState(prev => ({
        ...prev,
        status: 'loaded',
        data: {
          ...prev.data,
          videoUrl: videoData.localVideoUrl || videoData.videoUrl,
          thumbnail: videoData.thumbnail,
          duration: videoData.duration,
          durationSeconds: detectedDurationSeconds ?? prev.data?.durationSeconds,
          videoData
        }
      }));

      toast({
        title: t('analysis.toast.getSuccess.title', {}, '✅ 获取成功'),
        description: t('analysis.toast.getSuccess.description', {
          title: videoData.title || t('analysis.video.defaultTitle', {}, 'TikTok视频')
        }, '已获取视频：{title}'),
      });

    } catch (error) {
      console.error('[AnalysisView] 获取当前视频错误:', error);

      // 智能回退：如果当前页面是有效的 TikTok 视频 URL，尝试使用备用方案
      try {
        const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
        const currentUrl = tabs[0]?.url;
        const videoIdMatch = currentUrl?.match(/\/video\/(\d+)/);

        if (videoIdMatch && currentUrl) {
          console.log('🔄 [AnalysisView] 检测到有效视频 URL，尝试备用回退方案');

          // 调用 getVideoByUrl，它会自动使用 TikHub 回退（静默）
          const videoData = await tiktokVideoService.getVideoByUrl(currentUrl);

          // 成功获取视频，更新状态
          const fallbackDurationSeconds = extractDurationFromVideoData(videoData);
          setTikTokVideoData(videoData);
          setCurrentVideoInfo({
            url: videoData.videoUrl,
            duration: videoData.duration,
            durationSeconds: fallbackDurationSeconds,
            thumbnail: videoData.thumbnail,
            title: videoData.title,
            canonicalUrl: videoData.canonicalUrl,
            videoId: videoData.videoId,
            authorUniqueId: videoData.authorUniqueId,
            author: videoData.author,
            description: videoData.description,
            stats: videoData.stats ? {
              views: videoData.stats.playCount,
              likes: videoData.stats.likeCount,
              comments: videoData.stats.commentCount,
              shares: videoData.stats.shareCount
            } : undefined
          });

          setVideoState(prev => ({
            ...prev,
            mode: 'current',
            status: 'loaded',
            data: {
              ...prev.data,
              thumbnail: videoData.thumbnail,
              duration: videoData.duration,
              durationSeconds: fallbackDurationSeconds ?? prev.data?.durationSeconds,
              videoData
            }
          }));

          toast({
            title: t('analysis.toast.getSuccess.title', {}, '✅ 获取成功'),
            description: t('analysis.toast.getSuccess.description', {
              title: videoData.title || t('analysis.video.defaultTitle', {}, 'TikTok视频')
            }, '已获取视频：{title}'),
          });

          // 成功则不显示错误提示，直接返回
          setIsGettingCurrentVideo(false);
          return;
        }
      } catch (fallbackError) {
        console.error('❌ [AnalysisView] 备用回退方案也失败:', fallbackError);
        // 继续执行原有的错误处理
      }

      const errorMessage = tiktokVideoService.formatError(error);

      // 根据错误类型提供不同的提示
      let toastTitle = t('analysis.toast.getFailed.title', {}, '❌ 获取失败');
      let actionButton: string | null = null;
      let actionType: 'refresh' | 'open' | null = null;

      // 对已知的错误消息进行翻译
      const translatedErrorMessage = 
        errorMessage.includes('TikTok页面') || errorMessage.includes('not a TikTok page')
          ? t('errors.tiktok.notTiktokPage')
          : errorMessage;

      if (errorMessage.includes('刷新页面')) {
        toastTitle = t('analysis.toast.getFailed.needRefresh', {}, '🔄 需要刷新页面');
        actionButton = t('analysis.actions.refreshTikTok', {}, '刷新TikTok页面');
        actionType = 'refresh';
      } else if (errorMessage.includes('TikTok页面')) {
        toastTitle = t('analysis.toast.getFailed.openTikTok', {}, '📋 请打开TikTok');
        actionButton = t('analysis.actions.openTikTok', {}, '打开TikTok.com');
        actionType = 'open';
      }

      toast({
        title: toastTitle,
        description: translatedErrorMessage,
        variant: "destructive",
        action: actionButton ? (
          <ToastAction
            altText={actionButton}
            onClick={() => {
              if (actionType === 'refresh') {
                chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
                  if (tabs[0]?.id) {
                    chrome.tabs.reload(tabs[0].id);
                  }
                });
              } else if (actionType === 'open') {
                chrome.tabs.create({ url: 'https://www.tiktok.com' });
              }
            }}
          >
            {actionButton}
          </ToastAction>
        ) : undefined
      });

      // 设置错误状态
      setVideoState(prev => ({
        ...prev,
        status: 'error',
        data: {
          ...prev.data,
          error: translatedErrorMessage
        }
      }));

    } finally {
      setIsGettingCurrentVideo(false);
      isGettingVideoRef.current = false;
    }
  }, [toast]);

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
      setUploadLoading(true);

      try {
        // 如果是视频文件，先检测兼容性
        if (file.type.startsWith('video/')) {
          const compatibility = await checkVideoCompatibility(file);
          if (!compatibility.supported) {
            toast({
              title: compatibility.error || t('analysis.file.formatNotSupported'),
              description: compatibility.details || t('analysis.file.formatNotSupportedDesc'),
              variant: "destructive"
            });
            setUploadLoading(false);
            return;
          }
        }

        // 生成缩略图
        let thumbnail: string | null = null;
        if (file.type.startsWith('video/') || file.type.startsWith('image/')) {
          thumbnail = await generateFileThumbnail(file);
        }

        setVideoState(prev => ({
          ...prev,
          mode: 'upload',
          status: 'loaded',
          data: {
            ...prev.data,
            uploadedFile: file,
            thumbnail: thumbnail || undefined,
            fileType: file.type.startsWith('video/') ? 'video' : file.type.includes('pdf') ? 'pdf' : file.type.includes('sheet') || file.name.includes('.xlsx') ? 'excel' : 'image'
          }
        }));

        toast({
          title: t('analysis.file.uploadSuccess'),
          description: `${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB)`,
        });
      } catch (error) {
        console.error('File drop error:', error);
        toast({
          title: t('analysis.file.uploadFailed'),
          description: error instanceof Error ? error.message : String(error),
          variant: "destructive"
        });
      } finally {
        setUploadLoading(false);
      }
    }
  };

  // 处理URL输入的函数
  const processVideoUrl = useCallback(async () => {
    if (!urlInput.trim() || isProcessingUrl) return;

    try {
      setIsProcessingUrl(true);

      toast({
        title: t('analysis.toast.processLink.title', {}, '🔗 正在处理链接'),
        description: t('analysis.toast.processLink.description', {}, '正在获取视频信息...'),
      });

      // 使用TikTokVideoService处理URL
      const videoData = await tiktokVideoService.getVideoByUrl(urlInput.trim());
      const urlDurationSeconds = extractDurationFromVideoData(videoData);

      // 更新状态
      setTikTokVideoData(videoData);

      console.log('🔍 [AnalysisView] 构建 currentVideoInfo - 来源: URL输入', {
        hasCanonicalUrl: !!videoData.canonicalUrl,
        canonicalUrl: videoData.canonicalUrl,
        hasVideoUrl: !!videoData.videoUrl,
        videoUrl: videoData.videoUrl?.substring(0, 80) + '...',
        videoId: videoData.videoId,
        authorUniqueId: videoData.authorUniqueId,
        inputUrl: urlInput.trim()
      });

      setCurrentVideoInfo({
        url: videoData.videoUrl,
        duration: videoData.duration,
        durationSeconds: urlDurationSeconds,
        thumbnail: videoData.thumbnail,
        title: videoData.title,
        canonicalUrl: videoData.canonicalUrl,
        videoId: videoData.videoId,
        authorUniqueId: videoData.authorUniqueId,
        author: videoData.author,
        description: videoData.description,
        stats: videoData.stats ? {
          views: videoData.stats.playCount,
          likes: videoData.stats.likeCount,
          comments: videoData.stats.commentCount,
          shares: videoData.stats.shareCount
        } : undefined
      });

      setVideoState(prev => ({
        ...prev,
        mode: 'link',
        status: 'loaded',
        data: {
          ...prev.data,
          linkInput: urlInput.trim(), // 保存原始链接输入
          videoUrl: videoData.localVideoUrl || videoData.videoUrl,
          thumbnail: videoData.thumbnail,
          duration: videoData.duration,
          durationSeconds: urlDurationSeconds ?? prev.data?.durationSeconds,
          videoData
        }
      }));

      toast({
        title: t('analysis.toast.processSuccess.title', {}, '✅ 处理成功'),
        description: t('analysis.toast.processSuccess.description', {
          title: videoData.title || t('analysis.video.defaultTitle', {}, 'TikTok视频')
        }, '已获取视频：{title}'),
      });

      // 清空输入框
      setUrlInput('');

    } catch (error) {
      console.error('[AnalysisView] 处理视频URL错误:', error);

      const errorMessage = tiktokVideoService.formatError(error);

      // 根据错误类型提供更好的用户反馈
      let toastTitle = t('analysis.toast.processFailed.title', {}, '❌ 处理失败');
      let toastDescription = errorMessage;

      if (errorMessage.includes('有效的TikTok')) {
        toastTitle = t('analysis.toast.linkFormatError.title', {}, '🔗 链接格式错误');
        toastDescription = t('analysis.toast.linkFormatError.description', {}, '请输入完整的TikTok视频链接，例如：https://www.tiktok.com/@username/video/123456789');
      } else if (errorMessage.includes('网络')) {
        toastTitle = t('analysis.toast.networkFailed.title', {}, '网络连接失败');
        toastDescription = t('analysis.toast.networkFailed.description', {}, '请检查网络连接或稍后重试');
      } else if (errorMessage.includes('视频数据')) {
        toastTitle = t('analysis.toast.videoParseFailed.title', {}, '视频解析失败');
        toastDescription = t('analysis.toast.videoParseFailed.description', {}, '该视频可能已被删除或设为私密，请尝试其他视频');
      }

      toast({
        title: toastTitle,
        description: toastDescription,
        variant: "destructive"
      });

    } finally {
      setIsProcessingUrl(false);
    }
  }, [urlInput, isProcessingUrl, toast]);

  // 下载视频到本地
  const downloadCurrentVideo = useCallback(async () => {
    if (!tiktokVideoData || isDownloadingVideo) return;

    try {
      setIsDownloadingVideo(true);

      toast({
        title: t('analysis.toast.downloadStarting'),
        description: t('analysis.toast.downloadStartingDesc'),
      });

      await tiktokVideoService.downloadVideo(tiktokVideoData);

      toast({
        title: t('analysis.toast.downloadStarted'),
        description: t('analysis.toast.downloadStartedDesc'),
      });

    } catch (error) {
      console.error('[AnalysisView] 下载视频错误:', error);

      const errorMessage = tiktokVideoService.formatError(error);

      toast({
        title: t('analysis.toast.downloadFailed'),
        description: errorMessage,
        variant: "destructive"
      });

    } finally {
      setIsDownloadingVideo(false);
    }
  }, [tiktokVideoData, isDownloadingVideo, toast]);

  // Excel导出功能 - 单Sheet美观格式
  const [isExportingExcel, setIsExportingExcel] = useState(false);

  const exportToExcel = useCallback(async () => {
    if (isExportingExcel) return;

    try {
      setIsExportingExcel(true);

      // 显示开始生成的提示
      toast({
        title: t('analysis.excel.exporting'),
        description: t('analysis.excel.exportingDesc'),
      });

      // 生成报告ID和时间戳
      const timestamp = new Date();
      const reportId = `R-${timestamp.getFullYear()}${(timestamp.getMonth() + 1).toString().padStart(2, '0')}${timestamp.getDate().toString().padStart(2, '0')}-${timestamp.getHours().toString().padStart(2, '0')}${timestamp.getMinutes().toString().padStart(2, '0')}`;

      // 创建工作簿和工作表
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Creatop';
      workbook.created = timestamp;

      const worksheet = workbook.addWorksheet(t('analysis.excel.sheetName', {}, '分析报告'), {
        properties: { defaultRowHeight: 20 }
      });

      // 设置列宽
      worksheet.columns = [
        { width: 15 },  // A列：分镜图片（105px宽）
        { width: 18 },  // B列：字段名
        { width: 120 }  // C列：内容值
      ];

      // 定义样式
      const styles = {
        // 主标题样式 - 明亮蓝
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
        // 模块标题样式 - 中紫色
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
        // 字段名样式 - 极浅灰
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
        // 数据值样式
        dataValue: {
          font: { name: 'Microsoft YaHei', size: 11 },
          alignment: { vertical: 'middle' as const, horizontal: 'left' as const, wrapText: true },
          border: {
            top: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            left: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            bottom: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            right: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } }
          }
        },
        // 数值高亮样式 - 浅金黄
        highlightNumber: {
          font: { name: 'Microsoft YaHei', size: 11, bold: true },
          fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFFFF3CD' } },
          alignment: { vertical: 'middle' as const, horizontal: 'left' as const },
          border: {
            top: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            left: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            bottom: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            right: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } }
          }
        },
        // 标签区域样式 - 天空蓝
        tagValue: {
          font: { name: 'Microsoft YaHei', size: 11 },
          fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFE3F2FD' } },
          alignment: { vertical: 'middle' as const, horizontal: 'left' as const, wrapText: true },
          border: {
            top: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            left: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            bottom: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } },
            right: { style: 'thin' as const, color: { argb: 'FFCCCCCC' } }
          }
        },
        // 建议区域样式 - 嫩绿色
        suggestionValue: {
          font: { name: 'Microsoft YaHei', size: 11 },
          fill: { type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb: 'FFF1F8E9' } },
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

      // 1. 标题行
      const titleRow = worksheet.getRow(currentRow);
      titleRow.height = 40;
      worksheet.mergeCells(currentRow, 1, currentRow, 3);
      const titleCell = worksheet.getCell(currentRow, 1);
      titleCell.value = t('analysis.excel.reportTitle', {}, 'TikTok视频分析报告') + ' - ' + t('analysis.excel.reportId', { reportId }, `${reportId}`);
      titleCell.font = styles.mainTitle.font;
      titleCell.fill = styles.mainTitle.fill;
      titleCell.alignment = styles.mainTitle.alignment;
      titleCell.border = styles.mainTitle.border;
      currentRow++;

      // 空行
      currentRow++;

      // 辅助函数：添加模块
      const addSection = (
        title: string,
        rows: Array<{ field: string; value: string | number; isHighlight?: boolean; isTag?: boolean; isSuggestion?: boolean; customHeight?: number }>,
        startRow: number
      ) => {
        const endRow = startRow + rows.length - 1;

        // 合并模块标题单元格
        worksheet.mergeCells(startRow, 1, endRow, 1);
        const titleCell = worksheet.getCell(startRow, 1);
        titleCell.value = title;
        titleCell.font = styles.sectionTitle.font;
        titleCell.fill = styles.sectionTitle.fill;
        titleCell.alignment = styles.sectionTitle.alignment;
        titleCell.border = styles.sectionTitle.border;

        // 添加各行数据
        rows.forEach((row, index) => {
          const rowNumber = startRow + index;
          const fieldCell = worksheet.getCell(rowNumber, 2);
          const valueCell = worksheet.getCell(rowNumber, 3);

          // 字段名
          fieldCell.value = row.field;
          fieldCell.font = styles.fieldName.font;
          fieldCell.fill = styles.fieldName.fill;
          fieldCell.alignment = styles.fieldName.alignment;
          fieldCell.border = styles.fieldName.border;

          // 值
          valueCell.value = row.value;

          // 根据类型应用不同样式
          if (row.isHighlight) {
            valueCell.font = styles.highlightNumber.font;
            valueCell.fill = styles.highlightNumber.fill;
            valueCell.alignment = styles.highlightNumber.alignment;
            valueCell.border = styles.highlightNumber.border;
          } else if (row.isTag) {
            valueCell.font = styles.tagValue.font;
            valueCell.fill = styles.tagValue.fill;
            valueCell.alignment = styles.tagValue.alignment;
            valueCell.border = styles.tagValue.border;
          } else if (row.isSuggestion) {
            valueCell.font = styles.suggestionValue.font;
            valueCell.fill = styles.suggestionValue.fill;
            valueCell.alignment = styles.suggestionValue.alignment;
            valueCell.border = styles.suggestionValue.border;
          } else {
            valueCell.font = styles.dataValue.font;
            valueCell.alignment = styles.dataValue.alignment;
            valueCell.border = styles.dataValue.border;
          }

          worksheet.getRow(rowNumber).height = row.customHeight || 25;
        });

        return endRow + 1;
      };

      // 2. 基础信息
      currentRow = addSection(
        t('analysis.export.basicInfo', {}, '基础信息'),
        [
          { field: t('analysis.export.analysisTime', {}, '分析时间'), value: timestamp.toLocaleString(locale || 'zh-CN') },
          { field: t('analysis.export.videoSource', {}, '视频来源'), value: videoState.mode === 'current' ? t('analysis.source.currentPage', {}, '当前页面') : videoState.mode === 'link' ? t('analysis.source.videoLink', {}, '视频链接') : t('analysis.source.uploadedFile', {}, '上传文件') },
          { field: t('analysis.export.fileSize', {}, '文件大小'), value: videoState.data?.uploadedFile ? `${(videoState.data.uploadedFile.size / 1024 / 1024).toFixed(2)}MB` : t('analysis.script.unknown', {}, '未知') },
          { field: t('analysis.config.analysisDimensions', {}, '分析维度'), value: selectedPresetDimensions.map(getDimensionLabel).join(' + ') }
        ],
        currentRow
      );
      currentRow++;

      // 3. 数据表现
      const performanceData = analysisResult?.videoOverview.performance;
      currentRow = addSection(
        t('analysis.export.dataPerformance', {}, '数据表现'),
        [
          { field: t('analysis.export.views', {}, '观看量'), value: performanceData?.views || 'N/A', isHighlight: true },
          { field: t('analysis.export.likes', {}, '点赞数'), value: performanceData?.likes || 'N/A', isHighlight: true },
          { field: t('analysis.export.comments', {}, '评论数'), value: performanceData?.comments || 'N/A', isHighlight: true },
          { field: t('analysis.export.shares', {}, '分享数'), value: performanceData?.shares || 'N/A', isHighlight: true }
        ],
        currentRow
      );
      currentRow++;

      // 4. 内容标签
      const contentTags = analysisResult?.videoOverview.contentTags || [t('analysis.overview.defaultTag', {}, '知识科普')];
      currentRow = addSection(
        t('analysis.export.contentTags', {}, '内容标签'),
        [
          { field: t('analysis.export.recommendedTags', {}, '推荐标签'), value: contentTags.slice(0, 3).join(', '), isTag: true }
        ],
        currentRow
      );
      currentRow++;

      // 5. 核心分析
      const coreHotspots = analysisResult?.videoOverview.coreHotspots || t('analysis.overview.coreHotspotsLoading', {}, '正在分析视频核心爆点...');
      const popularFactors = analysisResult?.videoOverview.popularFactors || t('analysis.overview.popularFactorsLoading', {}, '正在分析底层逻辑和传播方法论...');
      currentRow = addSection(
        t('analysis.export.coreAnalysis', {}, '核心分析'),
        [
          { field: t('analysis.export.coreHotspotsAnalysis', {}, '核心爆点'), value: coreHotspots, customHeight: 50 },
          { field: t('analysis.export.popularFactorsAnalysis', {}, '热门因素'), value: popularFactors, customHeight: 50 }
        ],
        currentRow
      );
      currentRow++;

      // 6. 分镜拆解详情 - 每个分镜独立成模块
      const dimensionMapping = DIMENSION_FIELD_MAP;

      // 修改addSection函数以支持自定义行高
      const addSectionWithCustomRowHeight = (
        title: string,
        rows: Array<{ field: string; value: string | number; isHighlight?: boolean; isTag?: boolean; isSuggestion?: boolean; customHeight?: number }>,
        startRow: number
      ) => {
        const endRow = startRow + rows.length - 1;

        // 合并模块标题单元格
        worksheet.mergeCells(startRow, 1, endRow, 1);
        const titleCell = worksheet.getCell(startRow, 1);
        titleCell.value = title;
        titleCell.font = styles.sectionTitle.font;
        titleCell.fill = styles.sectionTitle.fill;
        titleCell.alignment = styles.sectionTitle.alignment;
        titleCell.border = styles.sectionTitle.border;

        // 添加各行数据
        rows.forEach((row, index) => {
          const rowNumber = startRow + index;
          const fieldCell = worksheet.getCell(rowNumber, 2);
          const valueCell = worksheet.getCell(rowNumber, 3);

          // 字段名
          fieldCell.value = row.field;
          fieldCell.font = styles.fieldName.font;
          fieldCell.fill = styles.fieldName.fill;
          fieldCell.alignment = styles.fieldName.alignment;
          fieldCell.border = styles.fieldName.border;

          // 值
          valueCell.value = row.value;

          // 根据类型应用不同样式
          if (row.isHighlight) {
            valueCell.font = styles.highlightNumber.font;
            valueCell.fill = styles.highlightNumber.fill;
            valueCell.alignment = styles.highlightNumber.alignment;
            valueCell.border = styles.highlightNumber.border;
          } else if (row.isTag) {
            valueCell.font = styles.tagValue.font;
            valueCell.fill = styles.tagValue.fill;
            valueCell.alignment = styles.tagValue.alignment;
            valueCell.border = styles.tagValue.border;
          } else if (row.isSuggestion) {
            valueCell.font = styles.suggestionValue.font;
            valueCell.fill = styles.suggestionValue.fill;
            valueCell.alignment = styles.suggestionValue.alignment;
            valueCell.border = styles.suggestionValue.border;
          } else {
            valueCell.font = styles.dataValue.font;
            valueCell.alignment = styles.dataValue.alignment;
            valueCell.border = styles.dataValue.border;
          }

          // 设置自定义行高
          worksheet.getRow(rowNumber).height = row.customHeight || 25;
        });

        return endRow + 1;
      };

      if (analysisResult?.sceneBreakdown) {
        analysisResult.sceneBreakdown.forEach((scene, sceneIndex) => {
          const segmentLabel = t('analysis.scene.segment', { index: sceneIndex + 1 }, `分镜 ${sceneIndex + 1}`);
          const startRow = currentRow;

          // 第一行：分镜标题 | 时间段标签 | 时间值
          const titleRow = worksheet.getRow(startRow);
          titleRow.height = 25;

          // A列：分镜标题
          const titleCell = worksheet.getCell(startRow, 1);
          titleCell.value = segmentLabel;
          titleCell.font = styles.sectionTitle.font;
          titleCell.fill = styles.sectionTitle.fill;
          titleCell.alignment = styles.sectionTitle.alignment;
          titleCell.border = styles.sectionTitle.border;

          // B列：时间段标签
          const timeLabelCell = worksheet.getCell(startRow, 2);
          timeLabelCell.value = t('analysis.export.timeRange', {}, '时间段');
          timeLabelCell.font = styles.fieldName.font;
          timeLabelCell.fill = styles.fieldName.fill;
          timeLabelCell.alignment = styles.fieldName.alignment;
          timeLabelCell.border = styles.fieldName.border;

          // C列：时间值
          const timeValueCell = worksheet.getCell(startRow, 3);
          timeValueCell.value = scene.timeRange;
          timeValueCell.font = styles.dataValue.font;
          timeValueCell.alignment = styles.dataValue.alignment;
          timeValueCell.border = styles.dataValue.border;

          currentRow++;

          // 后续行：维度信息
          const dimensionStartRow = currentRow;
          selectedPresetDimensions.forEach(dimension => {
            const field = dimensionMapping[dimension as DimensionId];
            const dimensionLabel = getDimensionLabel(dimension).replace(/^(📝|🇨🇳)\s*/, ''); // 移除emoji
            let content = '';
            if (field && scene[field]) {
              content = scene[field] as string;
            } else {
              content = t('analysis.scene.noContent', {}, '无内容');
            }

            const row = worksheet.getRow(currentRow);

            // A列暂时空着（后续会被图片覆盖）
            const cellA = worksheet.getCell(currentRow, 1);
            cellA.value = '';
            cellA.border = styles.dataValue.border;

            // B列：维度名称
            const cellB = worksheet.getCell(currentRow, 2);
            cellB.value = dimensionLabel;
            cellB.font = styles.fieldName.font;
            cellB.fill = styles.fieldName.fill;
            cellB.alignment = styles.fieldName.alignment;
            cellB.border = styles.fieldName.border;

            // C列：维度内容
            const cellC = worksheet.getCell(currentRow, 3);
            cellC.value = content;
            cellC.font = styles.dataValue.font;
            cellC.alignment = styles.dataValue.alignment;
            cellC.border = styles.dataValue.border;

            // 为"画面描述"和"人物动作"设置50px行高
            row.height = (dimension === 'sceneDescription' || dimension === 'characterActions') ? 50 : 25;

            currentRow++;
          });

          const dimensionEndRow = currentRow - 1;

          // 合并A列的维度行区域（为图片预留空间）
          if (dimensionEndRow >= dimensionStartRow) {
            worksheet.mergeCells(dimensionStartRow, 1, dimensionEndRow, 1);

            // 插入视频截图（如果存在）
            if (virtualSegments[sceneIndex]?.thumbnail) {
              try {
                const thumbnailData = virtualSegments[sceneIndex].thumbnail;
                // 移除base64前缀 "data:image/jpeg;base64," 或 "data:image/png;base64,"
                const base64Data = thumbnailData.includes(',') ? thumbnailData.split(',')[1] : thumbnailData;

                const imageId = workbook.addImage({
                  base64: base64Data,
                  extension: 'jpeg'
                });

                // 插入图片到A列合并区域
                // 使用固定尺寸保持9:16比例（TikTok竖屏视频标准比例）
                worksheet.addImage(imageId, {
                  tl: { col: 0, row: dimensionStartRow - 1 }, // A列左上角
                  ext: { width: 105, height: 187 }, // 105px宽 × 187px高 = 9:16比例
                  editAs: 'oneCell' // 随单元格移动但不调整大小
                });
              } catch (error) {
                console.warn(`[Excel Export] 片段 ${sceneIndex + 1} 图片插入失败:`, error);
              }
            }
          }

          currentRow++; // 分镜之间空一行
        });
      } else {
        // 示例数据
        for (let i = 1; i <= 3; i++) {
          const segmentLabel = t('analysis.scene.segment', { index: i }, `分镜 ${i}`);
          const startRow = currentRow;

          // 第一行：分镜标题 | 时间段标签 | 时间值
          const titleRow = worksheet.getRow(startRow);
          titleRow.height = 25;

          const titleCell = worksheet.getCell(startRow, 1);
          titleCell.value = segmentLabel;
          titleCell.font = styles.sectionTitle.font;
          titleCell.fill = styles.sectionTitle.fill;
          titleCell.alignment = styles.sectionTitle.alignment;
          titleCell.border = styles.sectionTitle.border;

          const timeLabelCell = worksheet.getCell(startRow, 2);
          timeLabelCell.value = t('analysis.export.timeRange', {}, '时间段');
          timeLabelCell.font = styles.fieldName.font;
          timeLabelCell.fill = styles.fieldName.fill;
          timeLabelCell.alignment = styles.fieldName.alignment;
          timeLabelCell.border = styles.fieldName.border;

          const timeValueCell = worksheet.getCell(startRow, 3);
          timeValueCell.value = `00:${(i - 1) * 5}:${String(i * 5).padStart(2, '0')}`;
          timeValueCell.font = styles.dataValue.font;
          timeValueCell.alignment = styles.dataValue.alignment;
          timeValueCell.border = styles.dataValue.border;

          currentRow++;

          // 示例维度数据
          const dimensionStartRow = currentRow;
          selectedPresetDimensions.forEach(dimension => {
            const dimensionLabel = getDimensionLabel(dimension).replace(/^(📝|🇨🇳)\s*/, '');

            const row = worksheet.getRow(currentRow);

            const cellA = worksheet.getCell(currentRow, 1);
            cellA.value = '';
            cellA.border = styles.dataValue.border;

            const cellB = worksheet.getCell(currentRow, 2);
            cellB.value = dimensionLabel;
            cellB.font = styles.fieldName.font;
            cellB.fill = styles.fieldName.fill;
            cellB.alignment = styles.fieldName.alignment;
            cellB.border = styles.fieldName.border;

            const cellC = worksheet.getCell(currentRow, 3);
            cellC.value = `${dimensionLabel} ${i}`;
            cellC.font = styles.dataValue.font;
            cellC.alignment = styles.dataValue.alignment;
            cellC.border = styles.dataValue.border;

            row.height = (dimension === 'sceneDescription' || dimension === 'characterActions') ? 50 : 25;

            currentRow++;
          });

          const dimensionEndRow = currentRow - 1;
          if (dimensionEndRow >= dimensionStartRow) {
            worksheet.mergeCells(dimensionStartRow, 1, dimensionEndRow, 1);
          }

          currentRow++;
        }
      }

      // 7. 视频亮点
      const strengths = analysisResult?.videoSuggestions?.strengths || [
        t('analysis.suggestions.fallbackHighlight1', {}, '知识点清晰明了，演示生动有趣'),
        t('analysis.suggestions.fallbackHighlight2', {}, '镜头切换流畅，音效配合恰当'),
        t('analysis.suggestions.fallbackHighlight3', {}, '引导性强，容易产生共鸣')
      ];
      currentRow = addSection(
        t('analysis.export.highlights', {}, '视频亮点'),
        strengths.slice(0, 3).map((strength, index) => ({
          field: t('analysis.export.highlight', { index: index + 1 }, `亮点${index + 1}`),
          value: strength,
          isSuggestion: true
        })),
        currentRow
      );
      currentRow++;

      // 8. 产品卖点解析
      const highlights = analysisResult?.videoSuggestions?.productHighlights || [
        t('analysis.fallback.productHighlight1', {}, '教育价值：实用知识传授，解决学习效率低问题'),
        t('analysis.fallback.productHighlight2', {}, '娱乐价值：轻松幽默表达，避免内容枯燥'),
        t('analysis.fallback.productHighlight3', {}, '社交价值：话题性强，提供社交谈资')
      ];
      currentRow = addSection(
        t('analysis.export.productHighlights', {}, '产品卖点解析'),
        highlights.slice(0, 3).map((highlight, index) => ({
          field: t('analysis.export.sellingPoint', { index: index + 1 }, `卖点${index + 1}`),
          value: highlight,
          isSuggestion: true
        })),
        currentRow
      );
      currentRow++;

      // 9. 专业优化建议
      const advice = analysisResult?.videoSuggestions?.optimizationAdvice || [
        { title: t('analysis.fallback.optimizationTitle1', {}, '开头优化'), description: t('analysis.fallback.optimizationDesc1', {}, '前3秒吸引力不足'), implementation: t('analysis.fallback.optimizationImpl1', {}, '增加悬念画面') },
        { title: t('analysis.fallback.optimizationTitle2', {}, '互动引导'), description: t('analysis.fallback.optimizationDesc2', {}, '缺乏互动指引'), implementation: t('analysis.fallback.optimizationImpl2', {}, '添加点赞提示') }
      ];
      currentRow = addSection(
        t('analysis.export.optimizationAdvice', {}, '专业优化建议'),
        advice.slice(0, 2).map((item) => ({
          field: item.title,
          value: `${item.description} | ${item.implementation}`,
          isSuggestion: true
        })),
        currentRow
      );

      // 生成Excel文件
      const dateStr = timestamp.toLocaleDateString(locale).replace(/\//g, '-');
      const fileName = t('analysis.excel.fileName', { reportId, date: dateStr }, `TikTok_Analysis_${reportId}_${dateStr}.xlsx`);
      const buffer = await workbook.xlsx.writeBuffer();

      // 下载文件
      const file = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      saveAs(file, fileName);

      // 显示成功提示
      toast({
        title: t('analysis.excel.exportSuccess'),
        description: t('analysis.excel.reportSaved', { fileName }, `分析报告已保存：${fileName}`),
      });

    } catch (error) {
      console.error(t('console.excelExportError', {}, 'Excel导出错误:'), error);
      toast({
        title: t('analysis.excel.exportFailed'),
        description: t('analysis.excel.exportFailedDesc'),
        variant: "destructive"
      });
    } finally {
      setIsExportingExcel(false);
    }
  }, [toast, isExportingExcel, analysisResult, selectedPresetDimensions, videoState, virtualSegments]);

  // 视频下载处理函数
  const handleVideoDownload = useCallback(async () => {
    if (isDownloadingVideo) return;

    try {
      setIsDownloadingVideo(true);

      toast({
        title: t('analysis.toast.downloadPreparing'),
        description: t('analysis.toast.downloadPreparingDesc'),
      });

      // 获取当前视频信息
      let videoUrl: string | undefined;
      let videoTitle: string | undefined;
      let canonicalUrl: string | undefined; // TikTok页面URL，用于fallback

      switch (videoState.mode) {
        case 'current':
          if (!currentVideoInfo?.url) {
            toast({
              title: t('analysis.toast.downloadFailed'),
              description: t('analysis.toast.downloadFailedNoVideo'),
              variant: "destructive"
            });
            return;
          }
          videoUrl = currentVideoInfo.url;
          videoTitle = currentVideoInfo.title;
          canonicalUrl = currentVideoInfo.canonicalUrl; // 获取页面URL作为备用
          break;

        case 'link':
          if (!videoState.data?.linkInput) {
            toast({
              title: t('analysis.toast.downloadFailed'),
              description: t('analysis.toast.downloadFailedNoLink'),
              variant: "destructive"
            });
            return;
          }
          videoUrl = videoState.data.linkInput;
          videoTitle = t('analysis.video.defaultTitle');
          // 如果linkInput是TikTok页面URL，也作为canonicalUrl
          if (videoState.data.linkInput.includes('tiktok.com/') || videoState.data.linkInput.includes('douyin.com/')) {
            canonicalUrl = videoState.data.linkInput;
          }
          break;

        case 'upload':
          toast({
            title: t('analysis.toast.downloadNotSupported'),
            description: t('analysis.toast.downloadNotSupportedDesc'),
            variant: "destructive"
          });
          return;

        default:
          toast({
            title: t('analysis.toast.downloadFailed'),
            description: t('analysis.toast.downloadFailedNoSource'),
            variant: "destructive"
          });
          return;
      }

      console.log('🎥 [AnalysisView] 准备下载视频:', {
        hasVideoUrl: !!videoUrl,
        hasVideoIdUrl: !!canonicalUrl,
        canonicalUrl: canonicalUrl?.substring(0, 100)
      });

      // 通过Background Script下载视频
      const response = await new Promise<any>((resolve, reject) => {
        if (typeof chrome !== 'undefined' && chrome.runtime) {
          chrome.runtime.sendMessage({
            type: 'DOWNLOAD_VIDEO',
            videoUrl,
            videoTitle,
            canonicalUrl, // 传递页面URL作为备用
          }, (response) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else {
              resolve(response);
            }
          });
        } else {
          // 开发环境
          setTimeout(() => {
            resolve({
              success: true,
              fileName: `TikTok_${videoTitle || 'video'}_${Date.now()}.mp4`,
              message: t('dev.videoDownloadSimulationSuccess', {}, '开发环境：视频下载模拟成功')
            });
          }, 2000);
        }
      });

      if (response.success) {
        toast({
          title: t('analysis.toast.downloadSuccess'),
          description: `正在下载: ${response.fileName}`,
        });
      } else {
        throw new Error(response.error || t('analysis.toast.downloadFailed', {}, '下载失败'));
      }

    } catch (error) {
      console.error(t('console.videoDownloadError', {}, '视频下载错误:'), error);
      toast({
        title: t('analysis.toast.downloadFailed'),
        description: error instanceof Error ? error.message : t('analysis.toast.downloadFailed', {}, '视频下载失败，请重试'),
        variant: "destructive"
      });
    } finally {
      setIsDownloadingVideo(false);
    }
  }, [isDownloadingVideo, videoState, currentVideoInfo, toast]);

  // 音频下载处理函数
  const handleAudioDownload = useCallback(async () => {
    if (isDownloadingAudio) return;

    try {
      setIsDownloadingAudio(true);

      toast({
        title: t('analysis.toast.audioExtracting'),
        description: t('analysis.toast.audioExtractingDesc'),
      });

      // 获取当前视频信息
      let videoUrl: string | undefined;
      let videoTitle: string | undefined;

      switch (videoState.mode) {
        case 'current':
          if (!currentVideoInfo?.url) {
            toast({
              title: t('analysis.toast.audioExtractFailed'),
              description: t('analysis.toast.downloadFailedNoVideo'),
              variant: "destructive"
            });
            return;
          }
          videoUrl = currentVideoInfo.url;
          videoTitle = currentVideoInfo.title;
          break;

        case 'link':
          if (!videoState.data?.linkInput) {
            toast({
              title: t('analysis.toast.audioExtractFailed'),
              description: t('analysis.toast.downloadFailedNoLink'),
              variant: "destructive"
            });
            return;
          }
          videoUrl = videoState.data.linkInput;
          videoTitle = t('analysis.audio.defaultTitle');
          break;

        case 'upload':
          if (!videoState.data?.uploadedFile) {
            toast({
              title: t('analysis.toast.audioExtractFailed'),
              description: t('analysis.toast.audioExtractFailedNoFile'),
              variant: "destructive"
            });
            return;
          }

          // 从本地文件提取音频
          const localResult = await audioExtractor.extractAudioFromFile(
            videoState.data.uploadedFile,
            `TikTok_Audio_${Date.now()}.wav`
          );

          if (localResult.success && localResult.audioBlob && localResult.fileName) {
            audioExtractor.downloadAudioBlob(localResult.audioBlob, localResult.fileName);
            toast({
              title: t('analysis.toast.audioExtractSuccess'),
              description: t('analysis.success.fileSaved', { fileName: localResult.fileName }),
            });
          } else {
            throw new Error(localResult.error || t('analysis.error.audioExtractionRetry'));
          }
          return;

        default:
          toast({
            title: t('analysis.toast.audioExtractFailed'),
            description: t('analysis.toast.downloadFailedNoSource'),
            variant: "destructive"
          });
          return;
      }

      toast({
        title: t('analysis.toast.audioExtracting2'),
        description: t('analysis.toast.audioExtractingDesc2'),
      });

      // 从在线视频提取音频
      const timestamp = Date.now();
      const cleanTitle = videoTitle?.replace(/[/\\?%*:|"<>]/g, '').replace(/\s+/g, '_').substring(0, 30) || 'Audio';
      const suggestedFileName = `TikTok_${cleanTitle}_${timestamp}.wav`;

      const result = await audioExtractor.extractAudioFromVideoUrl(videoUrl!, suggestedFileName);

      if (result.success && result.audioBlob && result.fileName) {
        audioExtractor.downloadAudioBlob(result.audioBlob, result.fileName);
        toast({
          title: t('analysis.toast.audioExtractSuccess'),
          description: t('analysis.success.fileSaved', { fileName: result.fileName }),
        });
      } else {
        throw new Error(result.error || t('analysis.error.audioExtractionRetry'));
      }

    } catch (error) {
      console.error(t('console.audioDownloadError', {}, '音频下载错误:'), error);
      toast({
        title: t('analysis.toast.audioExtractFailed2'),
        description: error instanceof Error ? error.message : t('analysis.toast.audioExtractFailed', {}, '音频提取失败，请重试'),
        variant: "destructive"
      });
    } finally {
      setIsDownloadingAudio(false);
    }
  }, [isDownloadingAudio, videoState, currentVideoInfo, toast]);

  // 视频脚本下载处理函数
  const handleScriptDownload = useCallback(async () => {
    if (isDownloadingScript || !analysisResult) return;

    try {
      setIsDownloadingScript(true);

      toast({
        title: t('analysis.toast.scriptGenerating'),
        description: t('analysis.toast.scriptGeneratingDesc'),
      });

      // 构建脚本内容
      const scriptContent = generateVideoScript(analysisResult);

      // 创建脚本文件并下载
      const blob = new Blob([scriptContent], { type: 'text/plain;charset=utf-8' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');

      const timestamp = Date.now();
      const videoTitle = currentVideoInfo?.title?.replace(/[/\\?%*:|"<>]/g, '').replace(/\s+/g, '_').substring(0, 30) || 'TikTok_Video';
      const fileName = `${videoTitle}_Script_${timestamp}.txt`;

      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast({
        title: t('analysis.toast.scriptDownloadSuccess'),
        description: t('analysis.success.fileSaved', { fileName }),
      });

    } catch (error) {
      console.error(t('console.scriptDownloadError', {}, '脚本下载错误:'), error);
      toast({
        title: t('analysis.toast.scriptGenerateFailed'),
        description: error instanceof Error ? error.message : t('analysis.error.scriptGenerationRetry'),
        variant: "destructive"
      });
    } finally {
      setIsDownloadingScript(false);
    }
  }, [isDownloadingScript, analysisResult, currentVideoInfo, toast]);

  // 生成视频脚本内容
  const generateVideoScript = (result: AnalysisResult): string => {
    const sections = [];

    // 脚本标题
    sections.push(`# ${t('analysis.script.reportTitle')}`);
    sections.push(t('analysis.script.generatedTime', { time: new Date().toLocaleString() }));
    sections.push(t('analysis.script.videoTitle', { title: currentVideoInfo?.title || t('analysis.script.unknownTitle') }));
    sections.push(`\n${'='.repeat(50)}\n`);

    // 视频概述
    if (result.videoOverview) {
      sections.push(`## 📊 ${t('analysis.script.overview')}`);
      sections.push(t('analysis.script.duration', { duration: result.videoOverview.duration || t('analysis.script.unknown') }));
      sections.push(t('analysis.script.contentType', { type: result.videoOverview.contentType || t('analysis.script.uncategorized') }));
      if (result.videoOverview.performance) {
        sections.push(t('analysis.script.views', { views: result.videoOverview.performance.views || 'N/A' }));
        sections.push(t('analysis.script.likes', { likes: result.videoOverview.performance.likes || 'N/A' }));
        sections.push(t('analysis.script.comments', { comments: result.videoOverview.performance.comments || 'N/A' }));
      }
      sections.push('');
    }

    // 分镜拆解
    if (result.sceneBreakdown && result.sceneBreakdown.length > 0) {
      sections.push(`## 🎬 ${t('analysis.script.sceneBreakdown')}`);
      sections.push('');

      result.sceneBreakdown.forEach((scene, index) => {
        sections.push(`### ${t('analysis.script.sceneTitle', { index: index + 1, timeRange: scene.timeRange })}`);

        if (selectedPresetDimensions.includes('sceneDescription') && (scene.sceneDescription || (scene as any).visualDescription)) {
          const description = scene.sceneDescription || (scene as any).visualDescription;
          sections.push(t('analysis.script.visualDescription', { description }));
        }

        if (selectedPresetDimensions.includes('characterActions') && scene.characterActions) {
          sections.push(t('analysis.script.characterActions', { actions: scene.characterActions }));
        }

        if (selectedPresetDimensions.includes('originalDialogue') && scene.originalDialogue) {
          sections.push(t('analysis.script.originalDialogue', { dialogue: scene.originalDialogue }));
        }

        if (selectedPresetDimensions.includes('chineseDialogue') && scene.chineseDialogue) {
          sections.push(t('analysis.script.chineseDialogue', { dialogue: scene.chineseDialogue }));
        }

        if (selectedPresetDimensions.includes('subtitleText') && scene.subtitleText) {
          sections.push(t('analysis.script.subtitleText', { text: scene.subtitleText }));
        }

        if (selectedPresetDimensions.includes('productionTips') && scene.productionTips) {
          sections.push(t('analysis.script.productionNotes', { notes: scene.productionNotes }));
        }

        sections.push('');
      });
    }

    // 内容洞察
    if (result.contentInsights) {
      sections.push(`## 💡 ${t('analysis.script.contentInsights')}`);
      if (result.contentInsights.keyPoints && result.contentInsights.keyPoints.length > 0) {
        sections.push(t('analysis.script.keyPoints'));
        result.contentInsights.keyPoints.forEach(point => {
          sections.push(`- ${point}`);
        });
      }

      if (result.contentInsights.recommendations && result.contentInsights.recommendations.length > 0) {
        sections.push(`\n${t('analysis.script.recommendations')}`);
        result.contentInsights.recommendations.forEach(rec => {
          sections.push(`- ${rec}`);
        });
      }
      sections.push('');
    }

    // 结尾
    sections.push(`\n${'='.repeat(50)}`);
    sections.push(t('analysis.script.footer'));
    sections.push(t('analysis.script.disclaimer'));

    return sections.join('\n');
  };

  const dimensionOptions = useMemo(() => DEFAULT_DIMENSION_IDS.map((id) => ({
    id,
    label: t(`analysis.dimension.${id}`, {}, DIMENSION_LABEL_FALLBACK[id])
  })), [t]);

  const getDimensionLabel = useCallback(
    (id: string) => t(`analysis.dimension.${id}`, {}, DIMENSION_LABEL_FALLBACK[id as DimensionId] || id),
    [t]
  );

  const quickChatQuestions = useMemo(() => ([
    t('analysis.chat.quickQuestions.playCount', {}, '如何提升这个视频的播放量？'),
    t('analysis.chat.quickQuestions.audience', {}, '这个视频的目标受众是什么？'),
    t('analysis.chat.quickQuestions.contentAdvice', {}, '有什么更好的内容创作建议？')
  ]), [t]);

  const loadingSteps = [
    t('analysis.loading.dataAnalysis'),
    t('analysis.loading.contentUnderstanding'),
    t('analysis.loading.keyInfoExtraction'),
    t('analysis.loading.reportGeneration')
  ];

  // 组件挂载时自动验证API - 延迟执行避免初始化顺序问题
  useEffect(() => {
    const timer = setTimeout(() => {
      validateApiConfiguration();
    }, 100);
    return () => clearTimeout(timer);
  }, []); // 移除依赖避免循环引用

  // 当默认分析方式改变时，同步更新videoState的mode
  useEffect(() => {
    setVideoState(prev => ({
      ...prev,
      mode: defaultAnalysisMethod as 'current' | 'link' | 'upload'
    }));
    // 初始化时隐藏视频源选择器，让用户根据默认方式直接看到对应内容
    setShowVideoSourceSelector(false);
  }, [defaultAnalysisMethod]);

  // 监听videoUrl变化，用于"去分析"功能
  // 当从LibraryView点击"去分析"按钮时，会自动处理链接并触发分析
  useEffect(() => {
    if (!videoUrl || videoUrl.trim() === '') {
      return;
    }

    // 防止重复处理
    const trimmedUrl = videoUrl.trim();
    if (urlInput === trimmedUrl && videoState.status === 'loaded' && videoState.mode === 'link') {
      // 如果已经是当前处理的URL，直接触发分析
      const timer = setTimeout(() => {
        handleStartAnalysis();
      }, 500); // 延迟500ms确保状态已更新
      return () => clearTimeout(timer);
    }

    // 处理新的videoUrl
    const processUrlAndAnalyze = async () => {
      try {
        setIsProcessingUrl(true);
        setUrlInput(trimmedUrl);

        toast({
          title: t('analysis.toast.processLink.title', {}, '🔗 正在处理链接'),
          description: t('analysis.toast.processLink.description', {}, '正在获取视频信息...'),
        });

        // 使用TikTokVideoService处理URL
        const videoData = await tiktokVideoService.getVideoByUrl(trimmedUrl);
        const trimmedDurationSeconds = extractDurationFromVideoData(videoData);

        // 更新状态
        setTikTokVideoData(videoData);
        setCurrentVideoInfo({
          url: videoData.videoUrl,
          duration: videoData.duration,
          durationSeconds: trimmedDurationSeconds,
          thumbnail: videoData.thumbnail,
          title: videoData.title
        });

        setVideoState(prev => ({
          ...prev,
          mode: 'link',
          status: 'loaded',
          data: {
            ...prev.data,
            linkInput: trimmedUrl,
            videoUrl: videoData.localVideoUrl || videoData.videoUrl,
            thumbnail: videoData.thumbnail,
            duration: videoData.duration,
            durationSeconds: trimmedDurationSeconds ?? prev.data?.durationSeconds,
            videoData
          }
        }));

        toast({
          title: t('analysis.toast.processSuccess.title', {}, '✅ 处理成功'),
          description: t('analysis.toast.processSuccess.description', {
            title: videoData.title || t('analysis.video.defaultTitle', {}, 'TikTok视频')
          }, '已获取视频：{title}'),
        });

        // 延迟触发分析，确保状态已更新
        setTimeout(() => {
          handleStartAnalysis();
        }, 800);
      } catch (error) {
        console.error('🔥 [AnalysisView] 处理videoUrl失败:', error);
        toast({
          title: t('analysis.toast.processFailed.title', {}, '❌ 处理失败'),
          description: t('analysis.toast.processFailed.description', {}, '无法处理视频链接，请检查链接是否正确'),
          variant: 'destructive',
        });
        setVideoState(prev => ({
          ...prev,
          mode: 'link',
          status: 'error',
          error: '处理视频链接失败'
        }));
      } finally {
        setIsProcessingUrl(false);
      }
    };

    processUrlAndAnalyze();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoUrl]); // 只监听videoUrl变化，其他依赖项已通过ref或回调函数访问

  // 监听来自Content Script的自动分析请求
  // 注意：已移除旧的useEffect模拟逻辑，现在由handleStartAnalysis真实调用API

  const handleAddCustomDimension = () => {
    if (customDimensionInput.trim() && !customDimensions.includes(customDimensionInput.trim())) {
      setCustomDimensions(prev => [...prev, customDimensionInput.trim()]);
      setCustomDimensionInput('');
    }
  };

  const handleRemoveCustomDimension = (dimension: string) => {
    setCustomDimensions(prev => prev.filter(d => d !== dimension));
  };

  const togglePresetDimension = (dimension: string) => {
    if (selectedPresetDimensions.includes(dimension)) {
      setSelectedPresetDimensions(prev => prev.filter(d => d !== dimension));
    } else {
      setSelectedPresetDimensions(prev => [...prev, dimension]);
    }
  };

  const getTotalSelectedDimensions = () => selectedPresetDimensions.length + customDimensions.length;

  // API验证函数
  const validateApiConfiguration = useCallback(async () => {
    if (apiValidationStatus === 'validating') return;

    console.log('🔍 [AnalysisView] 开始验证API配置');
    setApiValidationStatus('validating');

    try {
      const response = await new Promise<any>((resolve, reject) => {
        if (typeof chrome !== 'undefined' && chrome.runtime) {
          console.log('🔗 [AnalysisView] 发送API验证消息到Background');
          chrome.runtime.sendMessage({
            type: 'VALIDATE_API'
          }, (response) => {
            if (chrome.runtime.lastError) {
              console.error('❌ [AnalysisView] API验证Chrome Runtime错误:', chrome.runtime.lastError);
              reject(new Error(chrome.runtime.lastError.message));
              return;
            }
            console.log('📨 [AnalysisView] 收到API验证响应:', response);
            resolve(response);
          });
        } else {
          // 开发环境模拟
          console.warn('⚠️ [AnalysisView] 开发环境：模拟API验证成功');
          setTimeout(() => {
            resolve({ success: true, message: t('dev.apiValidationSimulationSuccess', {}, '开发环境：API验证模拟成功') });
          }, 1000);
        }
      });

      if (response.success) {
        console.log('✅ [AnalysisView] API验证成功');
        setApiValidationStatus('valid');
      } else {
        console.error('❌ [AnalysisView] API验证失败:', response.error);
        setApiValidationStatus('invalid');
        toast({
          title: t('analysis.toast.apiConfigError'),
          description: response.error || t('analysis.toast.apiConfigErrorDesc'),
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('❌ [AnalysisView] API验证异常:', error);
      setApiValidationStatus('invalid');

      let errorMessage = t('analysis.toast.networkError', {}, '网络连接不可用，请检查网络设置');
      if (error instanceof Error) {
        if (error.message.includes('Failed to fetch')) {
          errorMessage = t('analysis.toast.networkConnectionFailed', {}, '网络连接失败，请检查网络设置或稍后重试');
        } else if (error.message.includes('timeout')) {
          errorMessage = t('analysis.toast.requestTimeout', {}, '请求超时，请检查网络连接');
        } else {
          errorMessage = error.message;
        }
      }

      toast({
        title: t('analysis.toast.apiConnectionFailed'),
        description: errorMessage,
        variant: "destructive"
      });
    }
  }, [apiValidationStatus, toast]);

  // 重置分析状态
  const resetAnalysis = useCallback(() => {
    setStep(1);
    setAnalysisProgress(0);
    setLoadingStatus('');
    setAnalysisResult(null);
    setChatMessages([]); // 清空对话历史
    setViewMode('new'); // 重置为新分析模式
    analysisDebugIdRef.current = null;
    historySegmentAttemptedRef.current = null; // 重置历史片段生成尝试标记
    lastLoadedAnalysisIdRef.current = null; // 重置历史报告加载标记
    shouldAutoNavigateRef.current = false; // 用户主动退出等待态，完成后不再自动跳转
    activeAnalysisIdRef.current = null;
  }, [setStep]);

  // 发送深度对话消息
  const sendChatMessage = useCallback(async () => {
    if (!chatInput.trim() || isSendingMessage || !analysisResult) return;

    const currentInput = chatInput.trim();

    const hasCredits = await ensureCredits(BILLING_EVENTS.DEEP_CHAT, undefined, true);
    if (!hasCredits) {
      return;
    }

    const userMessage = {
      id: Date.now().toString(),
      type: 'user' as const,
      content: currentInput,
      timestamp: Date.now()
    };

    setChatMessages(prev => [...prev, userMessage]);
    setChatInput('');
    setIsSendingMessage(true);

    try {
      console.log('🚀 [AnalysisView] 开始深度对话，分析结果:', {
        hasAnalysisResult: !!analysisResult,
        hasVideoOverview: !!analysisResult?.videoOverview,
        videoTitle: analysisResult?.videoOverview?.title,
        coreHotspotsLength: analysisResult?.videoOverview?.coreHotspots?.length || 0,
        popularFactorsLength: analysisResult?.videoOverview?.popularFactors?.length || 0
      });

      // 使用ChatService进行深度对话
      const aiResponse = await ChatService.performDeepChat(
        analysisResult,
        currentInput,
        chatMessages,
        locale // Pass current locale
      );

      // 添加AI回复消息
      const aiMessage = {
        id: (Date.now() + 1).toString(),
        type: 'ai' as const,
        content: aiResponse,
        timestamp: Date.now()
      };

      setChatMessages(prev => [...prev, aiMessage]);
      console.log('✅ [AnalysisView] 深度对话成功完成');

      // Google Analytics 事件追踪 - 深度对话使用（不阻塞主流程）
      sendGAEvent('deep_chat_message', {
        message_length: currentInput.length,
        response_length: aiResponse.length,
        chat_history_count: chatMessages.length,
        has_video_analysis: !!analysisResult,
        timestamp: Date.now()
      });

      try {
        await charge(BILLING_EVENTS.DEEP_CHAT, {
          operationSourceId: `deep-chat-${Date.now()}`,
          metadata: {
            messageLength: currentInput.length,
            responseLength: aiResponse.length,
          },
        });
      } catch (billingError) {
        console.warn('💸 [AnalysisView] 深度对话计费失败:', billingError);
      }

    } catch (error) {
      console.error('❌ [AnalysisView] 深度对话错误:', error);
      toast({
        title: t('analysis.toast.deepChatFailed'),
        description: error instanceof Error ? error.message : t('analysis.toast.deepChatFailedDesc'),
        variant: "destructive"
      });
    } finally {
      setIsSendingMessage(false);
    }
  }, [chatInput, isSendingMessage, analysisResult, chatMessages, toast, ensureCredits, charge, locale]);

  // 🔐 计算当前视频的 canonicalUrl（用于锁键和禁用逻辑）
  const getCurrentCanonicalUrl = useCallback(async (): Promise<string | null> => {
    try {
      const isUploadedVideoSource = isLocalUploadVideo(currentVideoInfo?.sourcePlatform) || videoState.mode === 'upload';
      let canonicalUrl = (tiktokVideoData as any)?.canonicalUrl ||
        videoState.data?.videoData?.canonicalUrl ||
        currentVideoInfo?.canonicalUrl;

      if (!canonicalUrl && isUploadedVideoSource && currentVideoInfo?.videoId) {
        canonicalUrl = `/reslibrary/video/download/${currentVideoInfo.videoId}`;
      }

      if (!canonicalUrl && !isUploadedVideoSource) {
        const authorId = (tiktokVideoData as any)?.author?.uniqueId
          || (tiktokVideoData as any)?.authorUniqueId
          || (currentVideoInfo as any)?.author
          || (currentVideoInfo as any)?.authorName;
        const candidateVideoId = (tiktokVideoData as any)?.videoId
          || currentVideoInfo?.videoId
          || (videoState.data as any)?.videoData?.videoId;
        if (authorId && candidateVideoId) {
          canonicalUrl = `https://www.tiktok.com/@${authorId}/video/${candidateVideoId}`;
        }
      }

      if (!canonicalUrl) {
        if (videoState.mode === 'link' && videoState.data?.linkInput) {
          canonicalUrl = videoState.data.linkInput;
        } else if (videoState.mode === 'current') {
          try {
            const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
            const currentUrl = tabs[0]?.url;
            if (currentUrl?.includes('tiktok.com')) {
              canonicalUrl = currentUrl;
            }
          } catch (tabError) {
            console.warn('⚠️ [AnalysisView] 无法获取当前标签页URL:', tabError);
          }
        }
      }

      if (!isUploadedVideoSource && canonicalUrl?.startsWith('/reslibrary/video/download')) {
        canonicalUrl = undefined;
      }

      if (!canonicalUrl) {
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 10000);
        canonicalUrl = `https://www.tiktok.com/@temp/video/${timestamp}${random}`;
      }

      return canonicalUrl || null;
    } catch (error) {
      console.error('❌ [AnalysisView] 计算 canonicalUrl 失败:', error);
      return null;
    }
  }, [videoState, currentVideoInfo, tiktokVideoData]);

  // 🔐 检查当前视频是否正在分析
  const isCurrentVideoAnalyzing = useCallback(() => {
    // 注意：这里不能用 await，所以只能同步检查
    // 实际的 canonicalUrl 计算在 handleStartAnalysis 中异步执行
    const isUploadedVideoSource = isLocalUploadVideo(currentVideoInfo?.sourcePlatform) || videoState.mode === 'upload';
    const canonicalUrl = (tiktokVideoData as any)?.canonicalUrl ||
      videoState.data?.videoData?.canonicalUrl ||
      currentVideoInfo?.canonicalUrl ||
      (isUploadedVideoSource && currentVideoInfo?.videoId ? `/reslibrary/video/download/${currentVideoInfo.videoId}` : null);
    
    if (!canonicalUrl) return false;
    return analysisLocksRef.current.has(canonicalUrl);
  }, [videoState, currentVideoInfo, tiktokVideoData]);

  // 标准化 videoInfo 构建（符合后端 VideoInfoDTO）
  const buildStandardVideoInfo = useCallback((options: {
    canonicalUrl: string;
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
  }) => {
    return {
      canonicalUrl: options.canonicalUrl,
      videoTitle: options.videoTitle || t('analysis.video.untitled'),
      videoDescription: options.videoDescription || '',
      authorName: options.authorName || '',
      authorFollowers: options.authorFollowers || 0,
      duration: options.duration || 0,
      uploadDate: options.uploadDate,
      viewCount: options.viewCount || 0,
      likeCount: options.likeCount || 0,
      commentCount: options.commentCount || 0,
      favoriteCount: options.favoriteCount || 0,
      shareCount: options.shareCount || 0,
      sourcePlatform: options.sourcePlatform || 'local_upload',
    };
  }, [t]);

  const handleStartAnalysis = useCallback(async () => {
    console.log('🚀 [AnalysisView] 开始智能分析按钮被点击');

    let effectiveDurationSeconds = videoDurationSeconds;
    try {
      if (effectiveDurationSeconds === undefined) {
        effectiveDurationSeconds = getDurationFromDom();
        if (effectiveDurationSeconds !== undefined) {
          setVideoState(prev => ({
            ...prev,
            data: {
              ...prev.data,
              duration: prev.data?.duration ?? formatDurationLabel(effectiveDurationSeconds),
              durationSeconds: effectiveDurationSeconds,
              videoData: {
                ...((prev.data as { videoData?: VideoData } | undefined)?.videoData ?? {}),
                duration: ((prev.data as { duration?: string } | undefined)?.duration) ?? formatDurationLabel(effectiveDurationSeconds),
                durationSeconds: effectiveDurationSeconds,
              },
            },
          }));
        }
      }
    } catch (error) {
      console.error('❌ [AnalysisView] 获取视频时长失败:', error);
    }

    const finalIsDeep = effectiveDurationSeconds !== undefined
      ? effectiveDurationSeconds > LONG_VIDEO_THRESHOLD_SECONDS
      : isDeepAnalysis;
    const billingEvent = finalIsDeep ? BILLING_EVENTS.VIDEO_ANALYSIS_DEEP : BILLING_EVENTS.VIDEO_ANALYSIS;

    const hasCredits = await ensureCredits(billingEvent);
    if (!hasCredits) {
      console.warn('⚠️ [AnalysisView] 余额不足，阻止智能分析');
      return;
    }

    // Google Analytics 事件追踪 - 分析开始（不阻塞主流程）
    sendGAEvent('video_analysis_start', {
      video_mode: videoState.mode,
      analysis_type: analysisType,
      has_video_data: !!videoState.data,
      timestamp: Date.now()
    }).catch(err => console.error('[GA] Failed to send event:', err));

    // 🔐 步骤1: 计算 canonicalUrl 用于锁检查
    const lockKey = await getCurrentCanonicalUrl();
    if (!lockKey) {
      console.error('❌ [AnalysisView] 无法计算 canonicalUrl，阻止分析');
      toast({
        title: t('analysis.error.cannotStartAnalysis', {}, '❌ 无法开始分析'),
        description: t('analysis.error.invalidVideoSource', {}, '无法获取视频信息，请重试'),
        variant: 'destructive'
      });
      return;
    }

    // 🔐 步骤2: 检查锁并加锁
    if (analysisLocksRef.current.has(lockKey)) {
      console.warn('⚠️ [AnalysisView] 该视频正在分析中，忽略重复点击', { lockKey });
      toast({
        title: t('analysis.toast.analysisInProgress', {}, '⏳ 分析进行中'),
        description: t('analysis.toast.analysisInProgressDesc', {}, '该视频正在分析中，请稍候或分析其他视频'),
        variant: 'default'
      });
      return;
    }

    analysisLocksRef.current.add(lockKey);
    console.log('🔒 [AnalysisView] 已加锁:', lockKey, '当前锁:', Array.from(analysisLocksRef.current));
    shouldAutoNavigateRef.current = true; // 默认等待态完成后跳转

    // 💡 提前声明临时变量，用于存储 processing 记录的 ID
    let pendingAnalysisId: string | undefined;
    let pendingVideoId: string | undefined;

    try {
      // 首先检查视频状态
      if (!isVideoReady()) {
        let message = '';
        switch (videoState.mode) {
          case 'current':
            message = t('analysis.toast.analysisFailedGetVideo');
            break;
          case 'link':
            message = t('analysis.toast.analysisFailedInputLink');
            break;
          case 'upload':
            message = t('analysis.toast.analysisFailedUploadFile');
            break;
          default:
            message = t('analysis.toast.downloadFailedNoSource');
        }

        toast({
          title: t('analysis.toast.analysisCannotStart'),
          description: message,
          variant: "destructive"
        });
        return;
      }

      // 验证API配置
      if (apiValidationStatus === 'invalid') {
        console.log('❌ [AnalysisView] API状态无效，阻止分析');
        toast({
          title: t('analysis.toast.analysisCannotStart'),
          description: t('analysis.toast.analysisNetworkError'),
          variant: "destructive"
        });
        return;
      }

      if (apiValidationStatus === 'unknown') {
        console.log('🔍 [AnalysisView] API状态未知，先验证API');
        toast({
          title: t('analysis.toast.analysisValidatingApi'),
          description: t('analysis.toast.analysisValidatingApiDesc'),
        });
        await validateApiConfiguration();
        return;
      }

      console.log('✅ [AnalysisView] API状态正常，开始分析流程');
      setStep(2);
      setAnalysisProgress(0);
      setLoadingStatus(t('analysis.loading.preparingAnalysis', {}, '准备开始分析...'));

      // 🎯 立即创建 processing 状态的数据库记录
      try {
        const { default: resLibraryService } = await import('@/services/resLibraryService');
        const statsSource = videoState.data?.videoData?.stats || tiktokVideoData?.stats;

        const parseStatCount = (value: any): number | undefined => {
          if (value === null || value === undefined) return undefined;
          const num = typeof value === 'number' ? value : Number(String(value).replace(/[^0-9]/g, ''));
          return isNaN(num) || !isFinite(num) ? undefined : num;
        };

        const pickStatValue = (...keys: string[]) => {
          if (!statsSource || typeof statsSource !== 'object') {
            return undefined;
          }
          for (const key of keys) {
            const value = (statsSource as Record<string, unknown>)[key];
            if (value !== undefined && value !== null) {
              return value;
            }
          }
          return undefined;
        };

        // 获取 canonicalUrl（必填），优先级：tiktokData > currentVideoInfo > linkInput > currentUrl > 自动生成
        const isUploadedVideoSource = isLocalUploadVideo(currentVideoInfo?.sourcePlatform) || videoState.mode === 'upload';
        let canonicalUrl = (tiktokVideoData as any)?.canonicalUrl ||
          videoState.data?.videoData?.canonicalUrl ||
          currentVideoInfo?.canonicalUrl; // 从 currentVideoInfo 获取（素材库/上传视频）

        // 上传/素材库视频：允许使用下载链接；其他模式禁止回落到下载链接
        if (!canonicalUrl && isUploadedVideoSource && currentVideoInfo?.videoId) {
          canonicalUrl = `/reslibrary/video/download/${currentVideoInfo.videoId}`;
          console.log('✅ [AnalysisView] 使用 currentVideoInfo.videoId 构建上传视频 canonicalUrl:', canonicalUrl);
        }

        // TikTok/Instagram：尝试用 author + videoId 生成真实链接
        if (!canonicalUrl && !isUploadedVideoSource) {
          const authorId = (tiktokVideoData as any)?.author?.uniqueId
            || (tiktokVideoData as any)?.authorUniqueId
            || (currentVideoInfo as any)?.author
            || (currentVideoInfo as any)?.authorName;
          const candidateVideoId = (tiktokVideoData as any)?.videoId
            || currentVideoInfo?.videoId
            || (videoState.data as any)?.videoData?.videoId;
          if (authorId && candidateVideoId) {
            canonicalUrl = `https://www.tiktok.com/@${authorId}/video/${candidateVideoId}`;
            console.log('✅ [AnalysisView] 使用 author+videoId 构建 TikTok canonicalUrl:', canonicalUrl);
          }
        }

        if (!canonicalUrl) {
          // 链接输入模式：使用输入的链接
          if (videoState.mode === 'link' && videoState.data?.linkInput) {
            canonicalUrl = videoState.data.linkInput;
          }
          // current 模式：尝试从当前页面获取 TikTok 链接
          else if (videoState.mode === 'current') {
            try {
              const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
              const currentUrl = tabs[0]?.url;
              if (currentUrl?.includes('tiktok.com')) {
                canonicalUrl = currentUrl;
              }
            } catch (tabError) {
              console.warn('⚠️ [AnalysisView] 无法获取当前标签页URL:', tabError);
            }
          }
        }

        // 防止 current/link 模式误用素材库下载链接
        if (!isUploadedVideoSource && canonicalUrl?.startsWith('/reslibrary/video/download')) {
          console.error('🔥 [AnalysisView] 非上传场景 canonicalUrl 不应为素材库下载链接:', canonicalUrl);
          canonicalUrl = undefined;
        }

        // 如果仍然没有 canonicalUrl，生成基于时间戳的 TikTok 兜底链接
        if (!canonicalUrl) {
           const timestamp = Date.now();
           const random = Math.floor(Math.random() * 10000);
           canonicalUrl = `https://www.tiktok.com/@temp/video/${timestamp}${random}`;
           console.warn('⚠️ [AnalysisView] 无法获取 canonicalUrl，使用生成的临时ID:', canonicalUrl);
        }

        // 判断是否为从素材库跳转的上传视频（已有 videoId）
        const isLibraryUploadedVideo = videoId && isLocalUploadVideo(sourcePlatform);

        // TikTok/Instagram 视频 + 从素材库跳转的上传视频：提前创建 processing 记录
        // 直接上传分析：在 checkDuplicate 之后创建（需先获得真实 canonicalUrl）
        if (canonicalUrl && (videoState.mode !== 'upload' || isLibraryUploadedVideo)) {
          // 判断是否为上传视频
          const isUploadedVideo = isLocalUploadVideo(currentVideoInfo?.sourcePlatform);
          
          let videoInfo;
          if (isUploadedVideo) {
            // 上传视频：使用 uploadedFile + currentVideoInfo
            videoInfo = buildStandardVideoInfo({
            canonicalUrl,
              videoTitle: currentVideoInfo?.title || videoState.data?.uploadedFile?.name || t('analysis.video.untitled'),
              videoDescription: '',
              authorName: '',
              authorFollowers: 0,
              duration: effectiveDurationSeconds,
              uploadDate: undefined,
              viewCount: 0,
              likeCount: 0,
              commentCount: 0,
              favoriteCount: 0,
              shareCount: 0,
              sourcePlatform: 'local_upload',
            });
          } else {
            // TikTok/Instagram 视频：使用 tiktokVideoData
            videoInfo = buildStandardVideoInfo({
              canonicalUrl,
              videoTitle: currentVideoInfo?.title || tiktokVideoData?.title || t('analysis.video.untitled'),
            videoDescription: (tiktokVideoData as any)?.description || '',
            authorName: tiktokVideoData?.author?.nickname || '',
              authorFollowers: (tiktokVideoData?.author as any)?.followerCount,
            duration: effectiveDurationSeconds,
              uploadDate: (tiktokVideoData as any)?.createTime,
            viewCount: parseStatCount(pickStatValue('views', 'viewCount', 'playCount', 'plays', 'play')),
            likeCount: parseStatCount(pickStatValue('likes', 'likeCount', 'diggCount')),
            commentCount: parseStatCount(pickStatValue('comments', 'commentCount')),
            favoriteCount: parseStatCount(pickStatValue('favorites', 'favoriteCount', 'collectCount', 'bookmarkCount', 'saveCount')),
              shareCount: parseStatCount(pickStatValue('shares', 'shareCount', 'forwardCount')),
              sourcePlatform: currentVideoInfo?.sourcePlatform || 'TikTok',
            });
          }

          const processingRequest = {
            videoInfo,
            analysisStatus: 'processing',
            analysisType: videoState.mode === 'current' ? 'current_page' : videoState.mode === 'link' ? 'link' : 'upload',
            contentSummary: '',
            coreExplosivePoint: '',
            hotFactors: '',
            narrativeFramework: '',
            contentTags: '',
            videoHighlights: '',
            productSellingPoints: '',
            optimizationSuggestions: '',
            sceneBreakdowns: [],
            videoId: currentVideoInfo?.videoId || undefined,
          };

          console.log('📝 [AnalysisView] 创建 processing 状态的分析记录', JSON.stringify(processingRequest, null, 2));
          const result = await resLibraryService.createAnalysisReport(processingRequest);

          // ⚠️ 不再使用全局变量，直接将 analysisId 挂载到请求对象中
          // 多任务并发时全局变量会相互覆盖，导致 ID 混乱
          activeAnalysisIdRef.current = result.analysisId;
          pollingAnalysisIdRef.current = result.analysisId; // 同步轮询 ID，用于完成跳转判断

          console.log('✅ [AnalysisView] Processing 记录已创建', {
            videoId: result.videoId,
            analysisId: result.analysisId,
            isLibraryUploadedVideo
          });

          // 💡 保存到临时变量，稍后挂载到 analysisRequest
          pendingAnalysisId = result.analysisId;
          pendingVideoId = result.videoId;
        } else if (videoState.mode === 'upload') {
          if (isLibraryUploadedVideo) {
            console.log('📝 [AnalysisView] 素材库上传视频：提前创建 processing 记录');
          } else {
            console.log('⏭️ [AnalysisView] 直接上传分析：跳过提前创建，等待 checkDuplicate 完成');
          }
        } else {
           console.error('🔥 [AnalysisView] 致命错误: 无法生成 canonicalUrl，跳过 processing 记录创建');
        }
      } catch (createError) {
        console.error('❌ [AnalysisView] 创建 processing 记录失败:', createError);
        console.error('❌ [AnalysisView] canonicalUrl:', canonicalUrl);
        console.error('❌ [AnalysisView] currentVideoInfo:', currentVideoInfo);
        
        toast({
          title: t('common.error', {}, '错误'),
          description: t('analysis.error.createRecordFailed', {}, '创建分析记录失败，请稍后重试'),
          variant: 'destructive'
        });
        
        // 阻止后续分析流程
        throw createError;
      }

      // 准备分析请求数据
      // 映射前端 mode 到后端期望的 type 值
      const modeToTypeMapping: Record<string, string> = {
        'current': 'current_page',
        'link': 'url_input',
        'upload': 'file_upload'
      };

      const analysisRequest: VideoAnalysisRequest & { analysisId?: string | number; videoId?: string | number } = {
        type: modeToTypeMapping[videoState.mode] || videoState.mode,
        analysisTier: finalIsDeep ? 'deep' : 'standard',
        durationSeconds: effectiveDurationSeconds,
        locale: locale,  // 传递用户当前的语言设置，确保AI返回内容与UI语言一致
        data: {
          analysisType,
          selectedDimensions: selectedPresetDimensions,
          customPrompt: customTemplateText || undefined,
          durationSeconds: effectiveDurationSeconds,
          // 添加字数限制指示，让大模型在源头控制输出长度
          lengthConstraints: {
            contentSummary: 100, // 核心爆点分析限制100字
            sceneDescription: 80, // 画面描述限制80字
            optimizationAdviceDescription: 15 // 专业优化建议描述限制15字(大师级精简分析)
          }
        },
        // 💡 挂载之前创建的 processing 记录 ID（多任务场景下避免 ID 混乱）
        analysisId: pendingAnalysisId,
        videoId: pendingVideoId
      };

      console.log('✅ [AnalysisView] 已将 processing 记录 ID 挂载到请求对象', {
        analysisId: pendingAnalysisId,
        videoId: pendingVideoId
      });

      // 根据视频模式添加相应数据
      switch (videoState.mode) {
        case 'current':
          // 当前页面视频 - 下载视频并转换为base64发送给Gemini API
          if (!currentVideoInfo) {
            toast({
              title: t('analysis.toast.analysisCannotStart'),
              description: t('analysis.toast.analysisFailedGetVideo'),
              variant: "destructive"
            });
            setStep(1);
            return;
          }

          // 首先保存视频元数据（作为回退方案）
          analysisRequest.data!.videoData = {
            url: currentVideoInfo.url,
            title: currentVideoInfo.title || 'TikTok视频',
            thumbnail: currentVideoInfo.thumbnail,
            duration: currentVideoInfo.duration,
            durationSeconds: parseDurationToSeconds(currentVideoInfo.duration ?? null),
            urlType: currentVideoInfo.url?.startsWith('blob:') ? 'blob' : 'direct'
          };

          // 尝试下载视频并转换为base64
          if (currentVideoInfo.url) {
            try {
              setLoadingStatus(t('analysis.current.downloadingVideo', {}, '正在下载当前视频...'));
              console.log('📥 [AnalysisView] 开始下载当前视频:', currentVideoInfo.url.substring(0, 100));

              // 下载视频 (使用background script避免CORS)
              const blobUrl = await downloadVideoAsBlob(currentVideoInfo.url);
              if (!blobUrl) {
                throw new Error(`下载失败: 无法获取视频blob`);
              }
              
              const response = await fetch(blobUrl);
              if (!response.ok) {
                throw new Error(`读取blob失败: ${response.status}`);
              }

              const blob = await response.blob();
              const fileSizeMB = blob.size / 1024 / 1024;

              console.log('📊 [AnalysisView] 视频下载成功:', {
                size: `${fileSizeMB.toFixed(2)} MB`,
                type: blob.type
              });

              // 检查文件大小限制（与upload模式保持一致）
              if (fileSizeMB > 50) {
                console.warn('⚠️ [AnalysisView] 视频文件过大，回退到元数据模式');
                toast({
                  title: t('analysis.toast.fileTooLarge', {}, '视频文件过大'),
                  description: t('analysis.toast.fileTooLargeDesc', {}, '视频超过50MB，将使用元数据进行分析'),
                  variant: "default"
                });
              } else {
                // 转换为base64
                setLoadingStatus(t('analysis.current.processingVideo', {}, '正在处理视频数据...'));
                const fileReader = new FileReader();
                const fileData = await new Promise<string>((resolve, reject) => {
                  fileReader.onload = () => {
                    const result = fileReader.result as string;
                    const base64Data = result.split(',')[1];
                    resolve(base64Data);
                  };
                  fileReader.onerror = () => reject(new Error('视频读取失败'));
                  fileReader.readAsDataURL(blob);
                });

                // 设置文件数据（与upload模式一致）
                analysisRequest.data!.fileData = fileData;
                analysisRequest.data!.mimeType = cleanMimeType(blob.type);

                console.log('✅ [AnalysisView] 当前视频已转换为base64，将发送完整视频数据到API');
              }
            } catch (downloadError) {
              console.warn('⚠️ [AnalysisView] 视频下载失败，回退到元数据模式:', downloadError);
              // 下载失败时，保持videoData用于文本分析
            }
          }

          console.log('📹 [AnalysisView] 准备分析当前视频:', {
            title: currentVideoInfo.title,
            hasUrl: !!currentVideoInfo.url,
            hasFileData: !!analysisRequest.data!.fileData,
            urlType: currentVideoInfo.url?.startsWith('blob:') ? 'blob' : 'direct',
            duration: currentVideoInfo.duration
          });
          break;

        case 'link':
          if (!videoState.data?.linkInput) {
            toast({
              title: t('analysis.toast.analysisCannotStart'),
              description: t('analysis.toast.analysisFailedInputLink'),
              variant: "destructive"
            });
            setStep(1);
            return;
          }
          if (tiktokVideoData) {
            analysisRequest.data!.videoData = {
              title: tiktokVideoData.title,
              thumbnail: tiktokVideoData.thumbnail,
              duration: tiktokVideoData.duration,
              durationSeconds:
                tiktokVideoData.durationSeconds ??
                parseDurationToSeconds(tiktokVideoData.duration ?? null),
              videoUrl: tiktokVideoData.videoUrl || tiktokVideoData.localVideoUrl,
            };
          } else if (videoState.data?.duration || videoState.data?.durationSeconds) {
            const fallbackSeconds =
              videoState.data.durationSeconds ?? parseDurationToSeconds(videoState.data.duration ?? null);
            analysisRequest.data!.videoData = {
              duration: videoState.data.duration,
              durationSeconds: fallbackSeconds,
            };
          }

          // 保存视频链接（作为回退方案）
          analysisRequest.data!.videoUrl = videoState.data.linkInput;

          // 尝试下载链接视频并转换为base64
          try {
            setLoadingStatus(t('analysis.link.downloadingVideo', {}, '正在下载视频链接...'));
            console.log('📥 [AnalysisView] 开始下载链接视频:', videoState.data.linkInput);

            // 下载视频 (使用background script避免CORS)
            const blobUrl = await downloadVideoAsBlob(videoState.data.linkInput);
            if (!blobUrl) {
              throw new Error(`下载失败: 无法获取视频blob`);
            }
            
            const response = await fetch(blobUrl);
            if (!response.ok) {
              throw new Error(`读取blob失败: ${response.status}`);
            }

            const blob = await response.blob();
            const fileSizeMB = blob.size / 1024 / 1024;

            console.log('📊 [AnalysisView] 链接视频下载成功:', {
              size: `${fileSizeMB.toFixed(2)} MB`,
              type: blob.type
            });

            // 检查文件大小限制
            if (fileSizeMB > 50) {
              console.warn('⚠️ [AnalysisView] 视频文件过大，回退到链接模式');
              toast({
                title: t('analysis.toast.fileTooLarge', {}, '视频文件过大'),
                description: t('analysis.toast.fileTooLargeDesc', {}, '视频超过50MB，将使用链接进行分析'),
                variant: "default"
              });
            } else {
              // 转换为base64
              setLoadingStatus(t('analysis.link.processingVideo', {}, '正在处理视频数据...'));
              const fileReader = new FileReader();
              const fileData = await new Promise<string>((resolve, reject) => {
                fileReader.onload = () => {
                  const result = fileReader.result as string;
                  const base64Data = result.split(',')[1];
                  resolve(base64Data);
                };
                fileReader.onerror = () => reject(new Error('视频读取失败'));
                fileReader.readAsDataURL(blob);
              });

              // 设置文件数据
              analysisRequest.data!.fileData = fileData;
              analysisRequest.data!.mimeType = cleanMimeType(blob.type);

              console.log('✅ [AnalysisView] 链接视频已转换为base64，将发送完整视频数据到API');
            }
          } catch (downloadError) {
            console.warn('⚠️ [AnalysisView] 链接视频下载失败，回退到链接模式:', downloadError);
            // 下载失败时，保持videoUrl用于文本分析
          }

          console.log('🔗 [AnalysisView] 准备分析链接视频:', {
            url: videoState.data.linkInput.substring(0, 100),
            hasFileData: !!analysisRequest.data!.fileData
          });
          break;

        case 'upload':
          if (!videoState.data?.uploadedFile) {
            toast({
              title: t('analysis.toast.analysisCannotStart'),
              description: t('analysis.toast.audioExtractFailedNoFile'),
              variant: "destructive"
            });
            setStep(1);
            return;
          }

          // 检查视频是否已经在服务器上（从素材库跳转过来的）
          const hasExistingVideoId = videoId || window.__uploadedVideoId;
          
          // 两步上传流程：第1步 - 上传视频文件到服务器（如果还没上传）
          let uploadResult;
          
          if (hasExistingVideoId) {
            // 视频已在服务器上，直接使用已有的 videoId
            console.log('✅ [AnalysisView] 视频已在服务器上，videoId:', hasExistingVideoId);
            
            // 构建 uploadResult 结构（使用统一的下载链接格式）
            uploadResult = {
              videoId: hasExistingVideoId,
              canonicalUrl: `/reslibrary/video/download/${hasExistingVideoId}`,
              isDuplicate: false
            };
          } else {
            // 视频未上传，执行完整上传流程
          try {
            const uploadedFile = videoState.data.uploadedFile;
            
            // 计算MD5（用于秒传检查）
            setLoadingStatus(t('analysis.upload.calculatingMD5', {}, '正在计算文件指纹...'));
            const { calculateFileMD5, getVideoDuration } = await import('@/utils/fileUtils');
            const fileMd5 = await calculateFileMD5(uploadedFile);
            
            // 获取视频时长（提取到外层作用域）
            const uploadedFileDuration = videoState.data.durationSeconds || await (async () => {
              try {
                return await getVideoDuration(uploadedFile);
              } catch (error) {
                console.warn('⚠️ 无法获取视频时长:', error);
                return undefined;
              }
            })();

            // 检查是否已上传过（秒传）
            setLoadingStatus(t('analysis.upload.checkingDuplicate', {}, '检查重复文件...'));
            const { VideoUploadService } = await import('@/services/resourceLibraryService');
            const duplicateResult = await VideoUploadService.checkDuplicate(fileMd5);
            
            if (duplicateResult && duplicateResult.videoId) {
              // 检测到重复文件，秒传成功
              console.log('✅ [AnalysisView] 检测到重复文件，秒传成功:', duplicateResult);
              uploadResult = duplicateResult;
              toast({
                title: t('analysis.upload.duplicateDetected', {}, '检测到相同视频'),
                description: t('analysis.upload.instantUpload', {}, '秒传成功，无需重复上传'),
              });
            } else {
              // 上传视频文件
              setLoadingStatus(t('analysis.upload.uploading', {}, '正在上传视频文件...'));
              
              // 获取缩略图（如果有）
              const thumbnailBlob = videoState.data.thumbnail 
                ? await fetch(videoState.data.thumbnail).then(r => r.blob())
                : null;

              uploadResult = await VideoUploadService.upload(
                uploadedFile,
                thumbnailBlob,
                {
                  videoTitle: uploadedFile.name,
                  fileMd5,
                  duration: uploadedFileDuration,
                  onProgress: (progress) => {
                    setLoadingStatus(
                      t('analysis.upload.uploadingProgress', { percent: progress.percent }, 
                        `正在上传: ${progress.percent}%`)
                    );
                    setAnalysisProgress(Math.min(progress.percent * 0.3, 30)); // 上传占30%进度
                  }
                }
              );
              
              console.log('✅ [AnalysisView] 视频上传成功:', uploadResult);
            }
          } catch (uploadError) {
            console.error('🔥 [AnalysisView] 视频上传失败:', uploadError);
            toast({
              title: t('analysis.upload.uploadFailed', {}, '视频上传失败'),
              description: uploadError instanceof Error ? uploadError.message : String(uploadError),
              variant: "destructive"
            });
            setStep(1);
            return;
          }
          }

          // 统一 canonicalUrl 格式（前端自行拼接标准下载链接）
          if (uploadResult && uploadResult.videoId) {
            uploadResult.canonicalUrl = `/reslibrary/video/download/${uploadResult.videoId}`;
            console.log('✅ [AnalysisView] 统一 canonicalUrl 格式:', uploadResult.canonicalUrl);
          }

          // 第2步：使用上传后的 canonicalUrl 创建分析（统一处理）
          const uploadedFile = videoState.data.uploadedFile;
          const finalDuration = videoState.data.durationSeconds;
          
          // 💡 直接上传分析：在获得 canonicalUrl 后创建 processing 记录
          if (!hasExistingVideoId && uploadResult) {
            try {
              // 动态导入 resLibraryService
              const { default: resLibraryService } = await import('@/services/resLibraryService');
              
              const videoInfo = buildStandardVideoInfo({
                canonicalUrl: uploadResult.canonicalUrl,
                videoTitle: uploadedFile.name,
                videoDescription: '',
                authorName: '',
                authorFollowers: 0,
                duration: finalDuration,
                uploadDate: undefined,
                viewCount: 0,
                likeCount: 0,
                commentCount: 0,
                favoriteCount: 0,
                shareCount: 0,
                sourcePlatform: 'local_upload',
              });

              const processingRequest = {
                videoInfo,
                analysisStatus: 'processing',
                analysisType: 'file_upload',
                contentSummary: '',
                coreExplosivePoint: '',
                hotFactors: '',
                narrativeFramework: '',
                contentTags: '',
                videoHighlights: '',
                productSellingPoints: '',
                optimizationSuggestions: '',
                sceneBreakdowns: [],
                videoId: uploadResult.videoId,
              };

              console.log('📝 [AnalysisView] 直接上传：创建 processing 状态的分析记录', JSON.stringify(processingRequest, null, 2));
              const result = await resLibraryService.createAnalysisReport(processingRequest);

              // ⚠️ 不再使用全局变量，直接将 analysisId 挂载到请求对象中
              // 多任务并发时全局变量会相互覆盖，导致 ID 混乱
              activeAnalysisIdRef.current = result.analysisId;
              pollingAnalysisIdRef.current = result.analysisId; // 同步轮询 ID，用于完成跳转判断

              // 保存到临时变量
              pendingAnalysisId = result.analysisId;
              pendingVideoId = result.videoId;

              console.log('✅ [AnalysisView] 直接上传 Processing 记录已创建', {
                videoId: result.videoId,
                analysisId: result.analysisId
              });
            } catch (createError) {
              console.error('❌ [AnalysisView] 创建 processing 记录失败:', createError);
              toast({
                title: t('analysis.error.createRecordFailed', {}, '创建分析记录失败'),
                description: createError instanceof Error ? createError.message : '未知错误',
                variant: 'destructive'
              });
              throw createError; // 阻止后续分析流程
            }
          }
          
          analysisRequest.videoInfo = buildStandardVideoInfo({
            canonicalUrl: uploadResult.canonicalUrl,
            videoTitle: uploadedFile.name,
            duration: finalDuration,
            sourcePlatform: 'local_upload',
          });
          
          // 保存videoId供后续使用
          if (!videoId && !window.__uploadedVideoId) {
            // @ts-ignore - 临时存储videoId
            window.__uploadedVideoId = uploadResult.videoId;
          }
          
          console.log('✅ [AnalysisView] 准备创建分析:', {
            videoId: uploadResult.videoId,
            canonicalUrl: uploadResult.canonicalUrl,
            fromLibrary: !!hasExistingVideoId,
            hasPendingAnalysisId: !!pendingAnalysisId
          });

          break;
      }

      // 根据文件大小预估分析时间并设置合适的提示
      let estimatedTime = t('analysis.time.2to3min', {}, '2-3分钟');
      if (videoState.mode === 'upload' && videoState.data?.uploadedFile) {
        const fileSizeMB = videoState.data.uploadedFile.size / 1024 / 1024;
        if (fileSizeMB < 1) {
          estimatedTime = t('analysis.time.2to3min', {}, '2-3分钟');
        } else if (fileSizeMB < 5) {
          estimatedTime = t('analysis.time.3to4min', {}, '3-4分钟');
        } else {
          estimatedTime = t('analysis.time.4to5min', {}, '4-5分钟');
        }
      }

      // 开始分析进度模拟
      setLoadingStatus(t('analysis.status.connectingAI', { estimatedTime }));
      setAnalysisProgress(10);

      // GA4 Tracking - Start Analysis
      sendGAEvent('analyze_video', {
        platform: 'tiktok',
        status: 'start',
        video_duration: videoDurationSeconds || 0,
        model_used: 'gemini-1.5-pro', // Default model
        analysis_type: analysisType,
        is_deep_analysis: isDeepAnalysis
      });

      // 对于已上传到服务器的视频（从素材库跳转），需要下载视频并转换为base64
      const hasExistingVideoId = videoId || window.__uploadedVideoId;
      const isLibraryVideo = videoState.mode === 'upload' && hasExistingVideoId;

      if (isLibraryVideo) {
        console.log('📥 [AnalysisView] 素材库视频，需要下载并转换为base64');
        
        try {
          const uploadedFile = videoState.data?.uploadedFile;
          if (!uploadedFile) {
            throw new Error('视频文件不存在');
          }

          // 检查文件大小（避免大文件转base64）
          const fileSizeMB = uploadedFile.size / 1024 / 1024;
          
          if (fileSizeMB > 50) {
            toast({
              title: t('analysis.toast.fileTooLarge', {}, '视频文件过大'),
              description: t('analysis.toast.fileTooLargeForAnalysis', {}, '视频超过50MB，暂不支持分析。请上传较小的视频。'),
              variant: "destructive"
            });
            setStep(1);
            return;
          }

          // 转换为base64
          setLoadingStatus(t('analysis.upload.processing', {}, '正在处理上传文件...'));
          const fileReader = new FileReader();
          const fileData = await new Promise<string>((resolve, reject) => {
            fileReader.onload = () => {
              const result = fileReader.result as string;
              const base64Data = result.split(',')[1];
              resolve(base64Data);
            };
            fileReader.onerror = () => reject(new Error('文件读取失败'));
            fileReader.readAsDataURL(uploadedFile);
          });

          // 设置文件数据到分析请求
          analysisRequest.data = {
            fileData,
            mimeType: cleanMimeType(uploadedFile.type)
          };

          console.log('✅ [AnalysisView] 素材库视频已转换为base64，准备分析');
        } catch (error) {
          console.error('❌ [AnalysisView] 素材库视频处理失败:', error);
          toast({
            title: t('analysis.file.processFailed', {}, '视频处理失败'),
            description: error instanceof Error ? error.message : t('analysis.file.processFailedDesc', {}, '无法处理视频文件'),
            variant: "destructive"
          });
          setStep(1);
          return;
        }
      }

      // 调用Background Script进行API请求（仅用于新上传的文件）
      console.log('📤 [AnalysisView] 准备发送消息到Background Script:', analysisRequest);

      const ANALYSIS_TIMEOUT = 10 * 60 * 1000; // 10分钟超时

      const response = await Promise.race([
        new Promise<any>((resolve, reject) => {
          if (typeof chrome !== 'undefined' && chrome.runtime) {
            console.log('🔗 [AnalysisView] Chrome Runtime可用，发送消息');
            chrome.runtime.sendMessage({
              type: 'ANALYZE_VIDEO',
              analysisRequest: {
                ...analysisRequest,
                locale  // 添加当前界面语言
              }
            }, (response) => {
              if (chrome.runtime.lastError) {
                console.error('❌ [AnalysisView] Chrome Runtime错误:', chrome.runtime.lastError);
                reject(new Error(chrome.runtime.lastError.message));
                return;
              }
              console.log('📨 [AnalysisView] 收到Background响应:', response);
              resolve(response);
            });
          } else {
            // 开发环境模拟
            console.warn('⚠️ [AnalysisView] 开发环境：Chrome Extension API不可用');
            setTimeout(() => {
              resolve({
                success: false,
                error: '开发环境：Chrome Extension API不可用'
              });
            }, 2000);
          }
        }),
        new Promise<any>((_, reject) => {
          setTimeout(async () => {
            console.error('❌ [AnalysisView] 分析超时（10分钟）');

            // 从请求对象中获取 analysisId（超时时 analysisRequest 一定已创建）
            const timeoutAnalysisId = analysisRequest?.analysisId || pendingAnalysisId;
            if (timeoutAnalysisId) {
              try {
                await resLibraryService.updateAnalysisReport({
                  analysisId: timeoutAnalysisId,
                  analysisStatus: 'failed',
                  errorMessage: 'timeout'
                });
                console.log('✅ [AnalysisView] 已标记分析超时失败');
              } catch (updateError) {
                console.error('❌ [AnalysisView] 标记超时失败:', updateError);
              }
            }

            reject(new Error('分析超时（10分钟），请重试或尝试分析较短的视频'));
          }, ANALYSIS_TIMEOUT);
        })
      ]);

      setAnalysisProgress(30);
      setLoadingStatus(t('analysis.status.analyzingContent', { estimatedTime }, `正在分析视频内容... 大文件处理需要更多时间，预计${estimatedTime}`));

      // 处理API响应
      console.log('🔍 [AnalysisView] 开始处理API响应');
      if (!response.success) {
        console.error('❌ [AnalysisView] API调用失败:', response.error);
        
        // GA4 Tracking - Analysis Failed
        sendGAEvent('analyze_video', {
          platform: 'tiktok',
          status: 'failed',
          error_message: response.error || 'API调用失败',
          video_duration: videoDurationSeconds || 0,
          analysis_type: analysisType
        });

        throw new Error(response.error || 'API调用失败');
      }

      console.log('✅ [AnalysisView] API调用成功，收到数据:', response.data);
      
      // GA4 Tracking - Analysis Success
      sendGAEvent('analyze_video', {
        platform: 'tiktok',
        status: 'success',
        video_duration: videoDurationSeconds || 0,
        analysis_type: analysisType
      });

      setAnalysisProgress(60);
      setLoadingStatus(t('analysis.status.generatingReport', {}, '正在生成分析报告...'));

      // 模拟最终处理时间
      await new Promise(resolve => setTimeout(resolve, 1500));

      setAnalysisProgress(100);
      setLoadingStatus(t('analysis.status.completed', {}, '分析完成！'));

      // 保存分析结果（合并页面实时数据如观看/点赞/评论/分享）
      console.log('💾 [AnalysisView] 保存分析结果到state:', response.data);

      const statsSource = videoState.data?.videoData?.stats || tiktokVideoData?.stats;
      const existingPerformance = response.data?.videoOverview?.performance || {};
      const mergedPerformance = {
        views: statsSource ? formatStatCount((statsSource as any).views ?? (statsSource as any).playCount) : undefined,
        likes: statsSource ? formatStatCount((statsSource as any).likes ?? (statsSource as any).likeCount) : undefined,
        comments: statsSource ? formatStatCount((statsSource as any).comments ?? (statsSource as any).commentCount) : undefined,
        shares: statsSource ? formatStatCount((statsSource as any).shares ?? (statsSource as any).shareCount) : undefined,
      };

      const enrichedResult = {
        ...response.data,
        videoOverview: {
          ...response.data.videoOverview,
          duration: response.data.videoOverview?.duration || videoState.data?.duration || currentVideoInfo?.duration,
          performance: {
            views: mergedPerformance.views || (existingPerformance as any).views || '-',
            likes: mergedPerformance.likes || (existingPerformance as any).likes || '-',
            comments: mergedPerformance.comments || (existingPerformance as any).comments || '-',
            shares: mergedPerformance.shares || (existingPerformance as any).shares || '-',
          }
        }
      };

      const debugAnalysisId =
        globalThis.crypto?.randomUUID?.() ??
        `analysis-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      analysisDebugIdRef.current = debugAnalysisId;

      // ⚠️ 暂时不设置分析结果，等保存到数据库后再从数据库读取
      // setAnalysisResult(enrichedResult);

      void captureAnalysisDebug('analysisResultReceived', {
        analysisId: debugAnalysisId,
        videoId: tiktokVideoData?.videoId || videoState.data?.videoData?.videoId || currentVideoInfo?.url,
        videoTitle: enrichedResult.videoOverview?.title,
        analysisType,
        videoMode: videoState.mode,
        sceneCount: enrichedResult.sceneBreakdown?.length || 0,
        videoOverview: enrichedResult.videoOverview,
        sceneBreakdown: enrichedResult.sceneBreakdown,
        videoSuggestions: enrichedResult.videoSuggestions
      });

      // Google Analytics 事件追踪 - 分析完成（不阻塞主流程）
      sendGAEvent('video_analysis_complete', {
        video_mode: videoState.mode,
        analysis_type: analysisType,
        has_scene_breakdown: !!response.data.sceneBreakdown?.length,
        scene_count: response.data.sceneBreakdown?.length || 0,
        has_suggestions: !!response.data.videoSuggestions,
        success: true,
        timestamp: Date.now()
      });

      // 🎯 保存分析结果到素材库
      try {
        const analysisData = extractAnalysisData(enrichedResult);
        const recommendedTags = recommendTags(analysisData);
        const pickStatValue = (...keys: string[]) => {
          if (!statsSource || typeof statsSource !== 'object') {
            return undefined;
          }
          for (const key of keys) {
            const value = (statsSource as Record<string, unknown>)[key];
            if (value !== undefined && value !== null) {
              return value;
            }
          }
          return undefined;
        };

        // 解析统计数据，确保返回有效数字（非 NaN）
        const parseValidNumber = (value: number | null | undefined): number | undefined => {
          if (value === null || value === undefined) return undefined;
          const num = typeof value === 'number' ? value : Number(value);
          return isNaN(num) || !isFinite(num) ? undefined : num;
        };

        const resolvedViewCount = analysisData.viewCount ?? parseStatCount(pickStatValue('views', 'viewCount', 'playCount', 'plays', 'play'));
        const resolvedLikeCount = analysisData.likeCount ?? parseStatCount(pickStatValue('likes', 'likeCount', 'diggCount'));
        const resolvedCommentCount = analysisData.commentCount ?? parseStatCount(pickStatValue('comments', 'commentCount'));
        const resolvedShareCount = analysisData.shareCount ?? parseStatCount(pickStatValue('shares', 'shareCount', 'forwardCount'));
        const resolvedFavoriteCount = analysisData.favoriteCount ?? parseStatCount(pickStatValue('favorites', 'favoriteCount', 'collectCount', 'bookmarkCount', 'saveCount'));

        // 准备视频素材数据
        // 获取 canonicalUrl（必填），优先级：canonicalUrl > linkInput > 当前页面URL
        let canonicalUrl = (tiktokVideoData as any)?.canonicalUrl ||
          videoState.data?.videoData?.canonicalUrl;

        if (!canonicalUrl) {
          // 如果是链接输入模式，使用输入的链接
          if (videoState.mode === 'link' && videoState.data?.linkInput) {
            canonicalUrl = videoState.data.linkInput;
          }
          // 如果是 current 模式，尝试从当前页面获取
          else if (videoState.mode === 'current') {
            try {
              const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
              const currentUrl = tabs[0]?.url;
              if (currentUrl?.includes('tiktok.com')) {
                canonicalUrl = currentUrl;
              }
            } catch (tabError) {
              console.warn('⚠️ [AnalysisView] 无法获取当前标签页URL:', tabError);
            }
          }
        }

        // 对于上传的视频，使用文件名作为标题；对于TikTok视频，使用解析的标题
        const uploadedFileName = videoState.data?.uploadedFile?.name;
        const isUploadedVideo = isLocalUploadVideo(currentVideoInfo?.sourcePlatform);
        const defaultVideoTitle = isUploadedVideo ? uploadedFileName : t('analysis.video.untitled');

        let videoInfo;
        if (isUploadedVideo) {
          // 上传视频：保持文件名不变，不使用 AI 分析的 title
          videoInfo = buildStandardVideoInfo({
            canonicalUrl: canonicalUrl || currentVideoInfo?.canonicalUrl || '',
            videoTitle: videoState.data?.uploadedFile?.name || currentVideoInfo?.title || defaultVideoTitle,  // ✅ 文件名优先
            videoDescription: enrichedResult.videoOverview?.description || '',  // AI 可以提供描述
            authorName: enrichedResult.videoOverview?.author || '',             // AI 可以识别作者
            authorFollowers: 0,
            duration: analysisData.duration,
            uploadDate: undefined,
            viewCount: 0,
            likeCount: 0,
            commentCount: 0,
            favoriteCount: 0,
            shareCount: 0,
            sourcePlatform: 'local_upload',
          });
        } else {
          // TikTok/Instagram 视频：使用真实统计数据
          videoInfo = buildStandardVideoInfo({
            canonicalUrl: canonicalUrl || currentVideoInfo?.canonicalUrl || '',
            videoTitle: enrichedResult.videoOverview?.title || currentVideoInfo?.title || defaultVideoTitle,
          videoDescription: enrichedResult.videoOverview?.description || '',
          authorName: enrichedResult.videoOverview?.author || '',
            authorFollowers: (enrichedResult.videoOverview as any)?.authorFollowers,
          duration: analysisData.duration,
            uploadDate: (enrichedResult.videoOverview as any)?.uploadDate,
          viewCount: resolvedViewCount,
          likeCount: resolvedLikeCount,
          commentCount: resolvedCommentCount,
          favoriteCount: resolvedFavoriteCount,
            shareCount: resolvedShareCount,
            sourcePlatform: currentVideoInfo?.sourcePlatform || 'TikTok',
          });
        }

        // 准备场景拆解数据
        const sceneBreakdowns = (enrichedResult.sceneBreakdown || []).map((scene: any, index: number) => ({
          sceneNumber: index + 1,
          startTime: scene.startTime,
          endTime: scene.endTime,
          visualDescription: scene.sceneDescription || scene.visualDescription,
          characterActions: scene.characterActions,
          originalDialogue: scene.originalDialogue,
          translatedDialogue: scene.chineseDialogue || scene.translatedDialogue,
          subtitleText: scene.subtitleText,
          productionTips: scene.productionTips,
        }));

        // 动态导入 resLibraryService
        const { default: resLibraryService } = await import('@/services/resLibraryService');

        // 从请求对象或响应中获取 analysisId 和 videoId
        let videoId: number | string;
        let analysisId: number | string;

        // 优先从响应中获取（Background 应该回传），其次从请求对象中获取
        analysisId = response.analysisId || analysisRequest.analysisId;
        videoId = response.videoId || analysisRequest.videoId;

        if (analysisId) {
          // 更新现有的processing记录为completed
          console.log('📝 [AnalysisView] 更新processing记录为completed', { analysisId, videoId });

          // 区分视频类型：网络视频需要更新统计数据，上传视频不更新
          let updateVideoInfo = undefined;
          if (!isUploadedVideo && canonicalUrl) {
            // 网络视频：只传递统计数据字段，用于更新 t_res_video 的统计信息
            updateVideoInfo = {
              canonicalUrl: canonicalUrl,
              viewCount: resolvedViewCount,
              likeCount: resolvedLikeCount,
              commentCount: resolvedCommentCount,
              shareCount: resolvedShareCount,
              favoriteCount: resolvedFavoriteCount,
            };
            console.log('📊 [AnalysisView] 网络视频：准备更新统计数据', updateVideoInfo);
          } else {
            console.log('⏭️ [AnalysisView] 上传视频：不更新 t_res_video 表');
          }

          await resLibraryService.updateAnalysisReport({
            analysisId,
            analysisStatus: 'completed',
            videoInfo: updateVideoInfo, // ✅ 网络视频传递统计数据，上传视频为 undefined
            contentSummary: enrichedResult.videoOverview?.contentSummary || enrichedResult.contentOverview?.contentSummary,
            coreExplosivePoint: enrichedResult.videoOverview?.coreHotspots,
            hotFactors: enrichedResult.videoOverview?.popularFactors,
            narrativeFramework: enrichedResult.videoOverview?.narrativeFramework,
            contentTags: JSON.stringify(enrichedResult.videoOverview?.contentTags || []),
            videoHighlights: JSON.stringify(enrichedResult.videoSuggestions?.strengths || []),
            productSellingPoints: JSON.stringify(enrichedResult.videoSuggestions?.productHighlights || []),
            optimizationSuggestions: JSON.stringify(enrichedResult.videoSuggestions?.optimizationAdvice || []),
            sceneBreakdowns,
          });

        } else {
          // 错误：所有分析流程都应该先创建 processing 记录
          console.error('🔥 [AnalysisView] 致命错误：未找到 analysisId，无法更新为 completed', {
            responseAnalysisId: response.analysisId,
            requestAnalysisId: analysisRequest.analysisId
          });
          throw new Error('分析记录未正确初始化，请重试');
        }

        console.log('✅ [AnalysisView] 视频和分析报告已保存到素材库', { videoId, analysisId });

        // 🔖 保存 analysisId 到组件状态（用于后续的备注保存等操作）
        setCurrentAnalysisId(analysisId);

        // 🎯 从数据库读取分析结果并渲染（而不是使用 Gemini 直接返回的数据）
        console.log('📖 [AnalysisView] 从数据库读取分析结果', { analysisId });
        try {
          const dbAnalysisResult = await resLibraryService.getAnalysisDetail(analysisId);
          if (dbAnalysisResult) {
            console.log('✅ [AnalysisView] 成功从数据库读取分析结果，使用数据库数据渲染');

            // 🔄 格式化数据库返回的数据（将纯数字转换为 123k, 456M 格式）
            const formattedResult = {
              ...dbAnalysisResult,
              videoOverview: {
                ...dbAnalysisResult.videoOverview,
                performance: {
                  views: formatStatCount(dbAnalysisResult.videoOverview?.performance?.views) || '-',
                  likes: formatStatCount(dbAnalysisResult.videoOverview?.performance?.likes) || '-',
                  comments: formatStatCount(dbAnalysisResult.videoOverview?.performance?.comments) || '-',
                  shares: formatStatCount(dbAnalysisResult.videoOverview?.performance?.shares) || '-',
                }
              }
            };

            setAnalysisResult(formattedResult);

            // 更新调试ID为实际的数据库ID
            analysisDebugIdRef.current = `db-${analysisId}`;
          } else {
            console.warn('⚠️ [AnalysisView] 数据库返回空结果，回退使用 Gemini 数据');
            setAnalysisResult(enrichedResult);
          }
        } catch (dbError) {
          console.error('❌ [AnalysisView] 从数据库读取分析结果失败:', dbError);
          console.log('⚠️ [AnalysisView] 回退使用 Gemini 返回的数据');
          setAnalysisResult(enrichedResult);
        }

        await queryClient.invalidateQueries({ queryKey: RESOURCE_LIBRARY_KEYS.videos() });

        // 3. 关联标签
        if (tagsData) {
          const recommendedTagNames = recommendedTags.map(t => t.tagName);
          const matchedTagIds = matchTagsWithIds(
            recommendedTagNames,
            tagsData.records.map(tag => ({ id: tag.id, tagName: tag.tagName }))
          );

          if (matchedTagIds.length > 0 && analysisId) {
            await addTagsMutation.mutateAsync({
              resourceId: analysisId,
              resourceType: 'video_analysis',
              tagIds: matchedTagIds,
            });
            console.log('✅ [AnalysisView] 标签已关联到分析报告', { analysisId, tags: recommendedTagNames });
          }
        }
      } catch (saveError) {
        // 保存失败不影响分析流程，但需要提示用户
        console.error('⚠️ [AnalysisView] 视频保存到素材库失败:', saveError);

        // 保存失败时使用 Gemini 直接返回的数据
        console.log('⚠️ [AnalysisView] 保存失败，回退使用 Gemini 返回的数据');
        setAnalysisResult(enrichedResult);

        let errorMessage = '视频保存失败，但分析结果已完成';
        if (saveError instanceof Error) {
          // 提取详细错误信息
          if (saveError.message.includes('401') || saveError.message.includes('未登录')) {
            errorMessage = '保存失败：用户未登录，请先登录';
          } else if (saveError.message.includes('404')) {
            errorMessage = '保存失败：API接口不存在';
          } else if (saveError.message.includes('网络')) {
            errorMessage = '保存失败：网络连接错误';
          } else {
            errorMessage = `保存失败：${saveError.message}`;
          }
        }

        toast({
          title: t('analysis.saveWarning', {}, '⚠️ 素材库保存警告'),
          description: errorMessage,
          variant: 'default',
          duration: 5000,
        });
      }

      const operationSourceId = (() => {
        if (videoState.mode === 'current') {
          return currentVideoInfo?.url || currentVideoInfo?.title || `current-${Date.now()}`;
        }
        if (videoState.mode === 'link') {
          return videoState.data?.linkInput || `link-${Date.now()}`;
        }
        if (videoState.mode === 'upload') {
          return videoState.data?.uploadedFile?.name || `upload-${Date.now()}`;
        }
        return `analysis-${Date.now()}`;
      })();

      try {
        await charge(billingEvent, {
          operationSourceId,
          costSourceId: videoState.data?.linkInput || currentVideoInfo?.url,
          metadata: {
            mode: videoState.mode,
            analysisType,
            timestamp: Date.now(),
            analysisTier: finalIsDeep ? 'deep' : 'standard',
            durationSeconds: effectiveDurationSeconds,
            durationThresholdSeconds: LONG_VIDEO_THRESHOLD_SECONDS,
          },
        });
      } catch (billingError) {
        console.warn('💸 [AnalysisView] 分析计费失败:', billingError);
      }

      // 跳转逻辑：只有当前在步骤 2 且是最新提交的任务完成时才跳转
      const latestActiveId = activeAnalysisIdRef.current;
      const latestPollingId = pollingAnalysisIdRef.current;
      const shouldJumpToResult =
        shouldAutoNavigateRef.current &&
        currentStepRef.current === 2 &&
        !!latestActiveId &&
        !!latestPollingId &&
        latestActiveId === latestPollingId;

      console.log('🎉 [AnalysisView] 分析完成跳转判断:', {
        shouldJumpToResult,
        shouldAutoNavigateRef: shouldAutoNavigateRef.current,
        currentStep: currentStepRef.current,
        activeAnalysisIdRef: latestActiveId,
        pollingAnalysisIdRef: latestPollingId,
        idsMatch: latestActiveId === latestPollingId
      });

      // 等待一小段时间显示完成状态
      setTimeout(() => {
        if (shouldJumpToResult) {
          console.log('✅ [AnalysisView] 满足跳转条件，切换到结果展示页面 (step 3)');
          setStep(3);
        } else {
          console.log('⏸️ [AnalysisView] 不满足跳转条件，保持当前步骤');
        }

        // 自动生成虚拟片段
        generateVirtualSegments(response.data);
      }, 800);

    } catch (error) {
      console.error('❌ [AnalysisView] 视频分析错误:', error);

      // 从临时变量中获取 analysisId（如果在 analysisRequest 创建前失败，使用临时变量）
      const failedAnalysisId = pendingAnalysisId;
      if (failedAnalysisId) {
        try {
          await resLibraryService.updateAnalysisReport({
            analysisId: failedAnalysisId,
            analysisStatus: 'failed',
            errorMessage: error instanceof Error ? error.message : '分析失败'
          });
          console.log('✅ [AnalysisView] 已标记分析失败状态');
        } catch (updateError) {
          console.error('❌ [AnalysisView] 标记失败状态失败:', updateError);
        }
      }

      // Google Analytics 事件追踪 - 分析失败（不阻塞主流程）
      sendGAEvent('video_analysis_error', {
        video_mode: videoState.mode,
        analysis_type: analysisType,
        error_message: error instanceof Error ? error.message : 'Unknown error',
        success: false,
        timestamp: Date.now()
      });

      // 只重置当前活跃任务的状态，避免后台任务失败影响用户正在等待的任务
      const isCurrentActiveTask = pendingAnalysisId === activeAnalysisIdRef.current;
      console.log('❌ [AnalysisView] 分析失败处理:', {
        pendingAnalysisId,
        activeAnalysisId: activeAnalysisIdRef.current,
        isCurrentActiveTask,
        willResetStep: isCurrentActiveTask
      });

      if (isCurrentActiveTask) {
        // 仅当失败的是当前活跃任务时才重置 UI 步骤
        setStep(1);
        setAnalysisProgress(0);
        setLoadingStatus('');
      } else {
        console.log('⏸️ [AnalysisView] 后台任务失败，不重置当前步骤');
      }

      // 增强错误分类和解决方案
      let errorTitle = t('analysis.error.analysisFailed', {}, '❌ 分析失败');
      let errorMessage = t('analysis.error.serviceUnavailable', {}, '分析服务暂时不可用，请稍后重试');
      let actionButton = null;

      if (error instanceof Error) {
        if (error.message.includes('API_KEY') || error.message.includes('INVALID_ARGUMENT')) {
          errorTitle = t('analysis.error.apiKeyProblem', {}, '🔑 API密钥问题');
          errorMessage = t('analysis.error.apiKeyInvalid', {}, 'API密钥无效或配置错误，请检查设置页面的API配置');
          actionButton = t('analysis.action.checkSettings', {}, '检查设置');
        } else if (error.message.includes('QUOTA') || error.message.includes('RESOURCE_EXHAUSTED')) {
          errorTitle = t('analysis.error.quotaInsufficient', {}, '💰 配额不足');
          errorMessage = t('analysis.error.quotaExhausted', {}, 'API使用配额已耗尽，请检查账户余额或升级套餐');
        } else if (error.message.includes('网络连接不可用')) {
          errorTitle = t('analysis.error.networkException', {}, '🌐 网络连接异常');
          errorMessage = t('analysis.error.networkUnavailable', {}, '网络连接不可用，请检查网络设置或切换网络环境');
        } else if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
          errorTitle = t('analysis.error.serviceConnectionFailed', {}, '📡 连接服务失败');
          errorMessage = t('analysis.error.cannotConnectToService', {}, '无法连接到分析服务，请检查网络或稍后重试');
        } else if (error.message.includes('timeout')) {
          errorTitle = t('analysis.error.requestTimeout', {}, '⏱️ 请求超时');
          errorMessage = t('analysis.error.analysisTimeout', {}, '分析请求超时，可能是文件过大或网络较慢，请重试');
        } else if (error.message.includes('Extension context invalidated')) {
          errorTitle = t('analysis.error.pluginReloadNeeded', {}, '🔄 插件需要重新加载');
          errorMessage = t('analysis.error.pluginContextInvalid', {}, '插件上下文已失效，请重新加载插件后重试');
          actionButton = t('analysis.action.reloadPlugin', {}, '重新加载插件');
        } else if (error.message.includes('视频数据')) {
          errorTitle = t('analysis.error.videoDataException', {}, '📹 视频数据异常');
          errorMessage = t('analysis.error.cannotReadVideoData', {}, '无法读取视频数据，请重新选择视频或检查视频文件');
        } else if (error.message.includes('文件')) {
          errorTitle = t('analysis.error.fileProcessingException', {}, '📁 文件处理异常');
          errorMessage = t('analysis.error.fileReadFailed', {}, '文件读取失败，请检查文件格式或重新上传');
        } else {
          errorMessage = error.message;
        }
      }

      // 仅当失败的是当前活跃任务时才显示错误提示
      if (isCurrentActiveTask) {
        toast({
          title: errorTitle,
          description: errorMessage,
          variant: "destructive",
          duration: 6000,
          action: actionButton ? (
            <ToastAction
              altText={actionButton}
              onClick={() => {
                if (actionButton.includes('检查设置')) {
                  // 可以切换到设置页面
                  console.log(t('console.userClickCheckSettings', {}, '用户点击检查设置'));
                } else if (actionButton.includes('重新加载')) {
                  chrome.runtime.reload();
                }
              }}
            >
              {actionButton}
            </ToastAction>
          ) : undefined
        });
      } else {
        console.log('⏸️ [AnalysisView] 后台任务失败，不弹出错误提示避免干扰用户');
      }
    } finally {
      // 🔓 释放锁
      if (lockKey) {
        analysisLocksRef.current.delete(lockKey);
        console.log('🔓 [AnalysisView] 已解锁:', lockKey, '剩余锁:', Array.from(analysisLocksRef.current));
      }
    }
  }, [videoState, analysisType, selectedPresetDimensions, customTemplateText, toast, apiValidationStatus, validateApiConfiguration, currentVideoInfo, tiktokVideoData, ensureCredits, charge, locale, isDeepAnalysis, videoDurationSeconds, getDurationFromDom, currentStep, t, getCurrentCanonicalUrl, setStep]);


  useEffect(() => {
    if (typeof chrome === 'undefined' || !chrome.storage?.local) {
      return;
    }

    let isActive = true;

    const syncPendingAnalysis = async () => {
      try {
        const result = await chrome.storage.local.get(PENDING_ANALYSIS_STORAGE_KEY);
        const pending = result?.[PENDING_ANALYSIS_STORAGE_KEY];

        if (!pending || !isActive) {
          return;
        }

        const { timestamp, videoData, source } = pending as {
          timestamp?: number;
          videoData?: VideoData;
          source?: string;
        };

        await chrome.storage.local.remove(PENDING_ANALYSIS_STORAGE_KEY);

        if (timestamp && Date.now() - timestamp > 60_000) {
          console.warn('[AnalysisView] 忽略过期的自动分析指令');
          return;
        }

        if (videoData) {
          let effectiveVideoData: VideoData | null = {
            ...videoData,
            videoUrl: videoData.videoUrl || videoData.localVideoUrl || (videoData as any).url
          };

          let playableUrl = effectiveVideoData?.localVideoUrl || effectiveVideoData?.videoUrl;

          if (!playableUrl && effectiveVideoData && typeof (effectiveVideoData as any).url === 'string') {
            playableUrl = (effectiveVideoData as any).url as string;
          }

          if (!playableUrl || playableUrl.startsWith('blob:') || playableUrl.startsWith('data:')) {
            console.log('[AnalysisView] 自动分析触发时检测到 blob URL，尝试重新获取可播放链接');
            try {
              const refreshed = await tiktokVideoService.getCurrentVideo();
              if (refreshed && (refreshed.localVideoUrl || refreshed.videoUrl)) {
                playableUrl = refreshed.localVideoUrl || refreshed.videoUrl;
                effectiveVideoData = {
                  ...refreshed,
                  videoUrl: refreshed.videoUrl || refreshed.localVideoUrl,
                  localVideoUrl: refreshed.localVideoUrl || refreshed.videoUrl,
                  title: refreshed.title || videoData.title,
                  duration: refreshed.duration || videoData.duration,
                  thumbnail: refreshed.thumbnail || videoData.thumbnail,
                  videoId: refreshed.videoId || videoData.videoId
                };
                console.log('[AnalysisView] 成功获取新的可播放链接供自动分析使用');
              }
            } catch (refreshError) {
              console.warn('[AnalysisView] 重新获取视频链接失败:', refreshError);
            }
          }

          if (!playableUrl) {
            toast({
              title: t('analysis.toast.analysisCannotStart', {}, '❌ 无法开始分析'),
              description: t('analysis.error.videoLoadFailed', {}, '视频加载失败，请重新选择视频'),
              variant: 'destructive'
            });
            return;
          }

          const normalizedVideoData = {
            ...effectiveVideoData,
            videoUrl: playableUrl,
            localVideoUrl: playableUrl
          };
          const normalizedDurationSeconds = extractDurationFromVideoData(normalizedVideoData);

          setVideoState({
            mode: 'current',
            status: 'loaded',
            data: {
              thumbnail: normalizedVideoData.thumbnail || '1080x1920',
              duration: normalizedVideoData.duration,
              durationSeconds: normalizedDurationSeconds,
              videoData: normalizedVideoData
            }
          });

          setCurrentVideoInfo({
            url: playableUrl,
            duration: normalizedVideoData.duration,
            durationSeconds: normalizedDurationSeconds,
            thumbnail: normalizedVideoData.thumbnail,
            title: normalizedVideoData.title
          });

          setTikTokVideoData(normalizedVideoData);

          toast({
            title: t('analysis.toast.analysisAutoStart', {}, '正在为你启动智能分析'),
            description: source === 'web_button'
              ? t('analysis.toast.analysisAutoStartDesc', {}, '已从页面采集视频并自动执行分析')
              : undefined
          });

          setTimeout(() => {
            if (isActive) {
              handleStartAnalysis();
            }
          }, 400);
        }
      } catch (error) {
        console.error('[AnalysisView] 读取自动分析指令失败:', error);
      }
    };

    syncPendingAnalysis();

    return () => {
      isActive = false;
    };
  }, [handleStartAnalysis, toast, t]);

  // 优化的事件处理函数
  const handleDefaultAnalysisMethodChange = useCallback((method: string) => {
    setDefaultAnalysisMethod(method);
  }, []);

  const handleAnalysisTypeChange = useCallback((type: 'preset' | 'custom') => {
    setAnalysisType(type);
  }, []);

  const handleCustomTemplateTextChange = useCallback((text: string) => {
    setCustomTemplateText(text);
  }, []);

  // 处理配置对话框打开/关闭
  const handleConfigDialogOpenChange = useCallback((open: boolean) => {
    if (open) {
      // 打开时保存当前配置快照
      setConfigSnapshot({
        defaultAnalysisMethod,
        selectedPresetDimensions: [...selectedPresetDimensions],
      });
    }
    setShowConfigDialog(open);
  }, [defaultAnalysisMethod, selectedPresetDimensions]);

  const handleConfigDialogSave = useCallback(() => {
    // 保存默认分析方式到localStorage
    localStorage.setItem('defaultAnalysisMethod', defaultAnalysisMethod);
    // 保存用户选择的分析维度到localStorage
    localStorage.setItem('selectedPresetDimensions', JSON.stringify(selectedPresetDimensions));
    setShowConfigDialog(false);
    setConfigSnapshot(null); // 清除快照
    // 显示配置保存通知
    const description = t('analysis.toast.configSavedDesc');
    toast({
      title: t('analysis.toast.configSaved'),
      description,
    });
  }, [toast, defaultAnalysisMethod, selectedPresetDimensions, t]);

  const handleConfigDialogCancel = useCallback(() => {
    // 恢复配置快照
    if (configSnapshot) {
      setDefaultAnalysisMethod(configSnapshot.defaultAnalysisMethod);
      setSelectedPresetDimensions(configSnapshot.selectedPresetDimensions);
      setConfigSnapshot(null);
    }
    setShowConfigDialog(false);
  }, [configSnapshot]);

  const handleTogglePresetDimension = useCallback((dimension: string) => {
    setSelectedPresetDimensions(prev =>
      prev.includes(dimension)
        ? prev.filter(d => d !== dimension)
        : [...prev, dimension]
    );
  }, []);

  // 创建和验证视频元素
  const createValidatedVideoElement = useCallback(async (): Promise<HTMLVideoElement | null> => {
    let videoElement: HTMLVideoElement | null = null;

    try {
      console.log('[AnalysisView] 开始创建视频元素...');

      // 根据视频模式获取视频源
      switch (videoState.mode) {
        case 'current':
          if (!currentVideoInfo?.url) {
            throw new Error('当前视频信息不存在');
          }
          console.log('[AnalysisView] 创建当前视频元素:', currentVideoInfo.url.substring(0, 50) + '...');
          videoElement = document.createElement('video');
          videoElement.src = currentVideoInfo.url;
          videoElement.crossOrigin = 'anonymous';
          break;

        case 'link':
          if (!tiktokVideoData) {
            throw new Error('TikTok视频数据不存在');
          }
          const linkVideoUrl = tiktokVideoData.localVideoUrl || tiktokVideoData.videoUrl;
          console.log('[AnalysisView] 创建链接视频元素:', {
            url: linkVideoUrl?.substring(0, 100),
            hasLocalUrl: !!tiktokVideoData.localVideoUrl,
            hasVideoUrl: !!tiktokVideoData.videoUrl,
            source: tiktokVideoData.source
          });
          videoElement = document.createElement('video');
          videoElement.src = linkVideoUrl;
          // 🔧 尝试不使用crossOrigin，避免CORS问题
          // videoElement.crossOrigin = 'anonymous';
          break;

        case 'upload':
          if (!videoState.data?.uploadedFile) {
            throw new Error('上传文件不存在');
          }
          console.log('[AnalysisView] 创建上传视频元素:', videoState.data.uploadedFile.name);
          videoElement = document.createElement('video');
          videoElement.src = URL.createObjectURL(videoState.data.uploadedFile);
          break;

        default:
          throw new Error('无效的视频模式');
      }

      if (!videoElement || !videoElement.src) {
        throw new Error('视频元素创建失败');
      }

      // 设置视频属性
      videoElement.preload = 'metadata';
      videoElement.muted = true; // 静音以避免autoplay限制

      console.log('[AnalysisView] 等待视频元数据加载...');

      // 等待视频元数据加载，带详细日志
      await new Promise<void>((resolve, reject) => {
        const timeout = setTimeout(() => {
          console.error('[AnalysisView] 视频元数据加载超时');
          reject(new Error('视频元数据加载超时（15秒）'));
        }, 15000);

        const onLoadedMetadata = () => {
          clearTimeout(timeout);
          console.log('[AnalysisView] 视频元数据加载成功:', {
            duration: videoElement!.duration,
            readyState: videoElement!.readyState,
            videoWidth: videoElement!.videoWidth,
            videoHeight: videoElement!.videoHeight
          });
          resolve();
        };

        const onError = (event: any) => {
          clearTimeout(timeout);
          const error = videoElement!.error;
          let detailedMsg = '视频加载失败';

          if (error) {
            detailedMsg += ` (错误代码: ${error.code})`;
            switch (error.code) {
              case MediaError.MEDIA_ERR_ABORTED:
                detailedMsg += ' - 加载被中断';
                break;
              case MediaError.MEDIA_ERR_NETWORK:
                detailedMsg += ' - 网络错误';
                break;
              case MediaError.MEDIA_ERR_DECODE:
                detailedMsg += ' - 解码失败';
                break;
              case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
                detailedMsg += ' - 视频源不支持';
                break;
            }
          }

          console.error('[AnalysisView] 视频加载详细错误:', {
            errorCode: error?.code,
            errorMessage: error?.message,
            videoSrc: videoElement!.src?.substring(0, 100),
            networkState: videoElement!.networkState,
            readyState: videoElement!.readyState,
            event
          });

          reject(new Error(detailedMsg));
        };

        videoElement!.addEventListener('loadedmetadata', onLoadedMetadata, { once: true });
        videoElement!.addEventListener('error', onError, { once: true });

        // 手动触发加载
        console.log('[AnalysisView] 手动触发视频加载...');
        videoElement!.load();
      });

      // 验证视频元素状态
      if (!videoElement.duration || isNaN(videoElement.duration) || videoElement.duration <= 0) {
        throw new Error(`视频时长无效: ${videoElement.duration}`);
      }

      if (videoElement.readyState < 1) {
        throw new Error(`视频readyState无效: ${videoElement.readyState}`);
      }

      console.log('[AnalysisView] 视频元素验证成功:', {
        src: videoElement.src.substring(0, 50) + '...',
        duration: videoElement.duration,
        readyState: videoElement.readyState
      });

      return videoElement;

    } catch (error) {
      console.error('[AnalysisView] 创建视频元素失败:', error);

      // 清理资源
      if (videoElement) {
        if (videoElement.src.startsWith('blob:')) {
          URL.revokeObjectURL(videoElement.src);
        }
        videoElement.src = '';
      }

      return null;
    }
  }, [videoState, currentVideoInfo, tiktokVideoData]);

  // 生成虚拟片段
  const generateVirtualSegments = useCallback(async (analysisData: VideoAnalysisResult) => {
    if (!analysisData?.sceneBreakdown || analysisData.sceneBreakdown.length === 0) {
      console.warn('[AnalysisView] 没有分镜数据，跳过虚拟片段生成');
      return;
    }

    try {
      setIsGeneratingSegments(true);
      setSegmentGenerationProgress(0);

      console.log('[AnalysisView] 开始生成虚拟片段...');

      // 创建和验证视频元素
      const videoElement = await createValidatedVideoElement();
      if (!videoElement) {
        // 历史报告模式下，视频加载失败只记录日志，不弹 toast
        if (viewMode === 'history') {
          console.warn('[AnalysisView] 历史报告视频加载失败，跳过片段生成');
          // 静默失败，不显示错误 toast
          return;
        } else {
          throw new Error('无法创建有效的视频元素');
        }
      }

      setSegmentGenerationProgress(20);

      // 生成虚拟片段（现在是异步方法）
      console.log('[AnalysisView] 调用虚拟片段服务...');
      const segments = await virtualVideoSegmentService.generateVirtualSegments(
        analysisData.sceneBreakdown,
        videoElement,
        {
          videoId: tiktokVideoData?.videoId || videoState.data?.videoData?.videoId || currentVideoInfo?.url,
          videoTitle: analysisData.videoOverview?.title || currentVideoInfo?.title,
          videoUrl: currentVideoInfo?.url,
          analysisId: analysisDebugIdRef.current || undefined
        }
      );

      if (!segments || segments.length === 0) {
        throw new Error('虚拟片段生成失败，返回空数组');
      }

      setSegmentGenerationProgress(40);

      console.log('[AnalysisView] 开始生成缩略图...');
      // 生成缩略图
      const segmentsWithThumbnails = await virtualVideoSegmentService.generateAllThumbnails(
        segments,
        (progress) => {
          setSegmentGenerationProgress(40 + (progress * 0.6)); // 40% + 60% for thumbnails
        }
      );

      setVirtualSegments(segmentsWithThumbnails);
      setSegmentGenerationProgress(100);

      console.log('[AnalysisView] 虚拟片段生成完成:', segmentsWithThumbnails.length);

      toast({
        title: t('analysis.toast.segmentGenerated'),
        description: t('analysis.toast.segmentGeneratedDesc', { count: segmentsWithThumbnails.length }),
      });

    } catch (error) {
      console.error(`[AnalysisView] ${t('console.virtualSegmentGenerationFailed', {}, '虚拟片段生成失败')}:`, error);

      // 历史报告模式下，静默失败，不弹 toast
      if (viewMode === 'history') {
        console.warn('[AnalysisView] 历史报告模式：视频片段生成失败，已静默处理');
        return;
      }

      // 非历史报告模式才弹 toast
      // 提供更详细的错误信息
      let errorMessage = t('analysis.error.cannotGenerateVideoSegments', {}, '无法生成视频片段');
      if (error instanceof Error) {
        if (error.message.includes('视频元素')) {
          errorMessage = t('analysis.error.videoLoadFailed', {}, '视频加载失败，请重新选择视频');
        } else if (error.message.includes('元数据')) {
          errorMessage = t('analysis.error.videoFormatUnsupported', {}, '视频格式不支持，请尝试其他视频');
        } else if (error.message.includes('超时')) {
          errorMessage = t('analysis.error.videoLoadTimeout', {}, '视频加载超时，请检查网络连接');
        } else {
          errorMessage = error.message;
        }
      }

      toast({
        title: t('analysis.toast.segmentGenerateFailed'),
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setIsGeneratingSegments(false);
      setTimeout(() => setSegmentGenerationProgress(0), 2000);
    }
  }, [videoState, currentVideoInfo, tiktokVideoData, toast, createValidatedVideoElement, viewMode, t]);

  // 🔥 统一的片段生成逻辑：监听 analysisResult, viewMode, currentStep, currentVideoInfo.url
  useEffect(() => {
    // 导出Excel过程中，跳过片段生成
    if (isExportingExcel) {
      console.log('[AnalysisView] 正在导出Excel，跳过片段生成');
      return;
    }

    if (analysisResult && viewMode === 'history' && currentStep === 3) {
      const currentAnalysisId = analysisDebugIdRef.current;
      const currentUrl = currentVideoInfo?.url;

      // 🔑 关键判断：URL 必须存在才能生成片段
      if (!currentUrl) {
        console.log('[AnalysisView] 等待视频URL刷新...');
        return;
      }

      // 🔥 检查 URL 是否真的变化了
      const urlChanged = lastVideoUrlRef.current !== currentUrl;
      
      if (urlChanged) {
        console.log('[AnalysisView] 检测到URL变化:', {
          oldUrl: lastVideoUrlRef.current?.substring(0, 50) + '...',
          newUrl: currentUrl.substring(0, 50) + '...'
        });
        
        // URL 变化时，清除标记允许重新生成
        if (currentAnalysisId && historySegmentAttemptedRef.current === currentAnalysisId) {
          console.log('[AnalysisView] URL已更新，清除标记，允许重新生成');
          historySegmentAttemptedRef.current = null;
        }
        
        // 更新 URL 记录
        lastVideoUrlRef.current = currentUrl;
      }

      // 防止重复尝试
      if (currentAnalysisId && historySegmentAttemptedRef.current === currentAnalysisId) {
        console.log('[AnalysisView] 已尝试过生成此历史报告的片段，跳过重复尝试');
        return;
      }

      console.log('[AnalysisView] 满足片段生成条件，开始生成...', {
        hasUrl: !!currentUrl,
        urlChanged,
        analysisId: currentAnalysisId
      });

      // 标记已尝试
      if (currentAnalysisId) {
        historySegmentAttemptedRef.current = currentAnalysisId;
      }

      // 历史报告模式：异步生成片段，失败不阻塞内容显示
      generateVirtualSegments(analysisResult).catch(error => {
        console.warn('[AnalysisView] 历史报告视频片段生成失败，已静默处理:', error);
        // 不弹 toast，因为 generateVirtualSegments 内部已经处理了
      });
    }
  }, [analysisResult, viewMode, currentStep, currentVideoInfo?.url, generateVirtualSegments, isExportingExcel]);

  // 播放虚拟片段
  const playVirtualSegment = useCallback((index: number) => {
    console.log('[AnalysisView] 播放虚拟片段请求:', { index, virtualSegmentsLength: virtualSegments.length });

    const segment = virtualSegments[index];
    if (segment) {
      // 检查是否有视频内容 (分镜视频)
      // 如果没有videoElement (通常意味着没有生成或者没有相关联的视频资源)
      if (!segment.videoElement && !segment.url) {
        toast({
          description: t('analysis.toast.contentStorageDev'),
          duration: 2000,
        });
        return;
      }

      console.log('[AnalysisView] 找到片段，准备设置selectedSegment:', {
        segmentId: segment.id,
        startTime: segment.startTime,
        endTime: segment.endTime,
        hasVideoElement: !!segment.videoElement,
        videoElementSrc: segment.videoElement?.src?.substring(0, 50) + '...' || 'null'
      });
      setSelectedSegment(segment);
      console.log('[AnalysisView] selectedSegment已设置');
    } else {
      console.error('[AnalysisView] 未找到片段:', { index, availableSegments: virtualSegments.map(s => s.id) });
    }
  }, [virtualSegments, t, toast]);

  // 视频状态机管理函数
  const switchVideoMode = useCallback((mode: 'current' | 'link' | 'upload') => {
    setVideoState(prev => ({
      ...prev,
      mode,
      status: 'idle',
      data: mode === 'current' ? { thumbnail: '1080x1920', duration: '25s', durationSeconds: 25 } : {},
      error: undefined
    }));

    // 切换模式时重置相关状态，避免显示其他模式的内容
    if (mode !== 'current') {
      setCurrentVideoInfo(null);
      setIsGettingCurrentVideo(false);
    }
    if (mode !== 'upload') {
      setUploadLoading(false);
      // thumbnail 已在 videoState.data 中，mode 切换时会自动清空
    }

    // 重置错误状态
    setShowVideoOptions(false);
  }, []);

  const loadVideo = useCallback(
    async (
      mode: 'current' | 'link' | 'upload',
      data?: any,
      options?: {
        thumbnail?: string | null;
        duration?: string;
        durationSeconds?: number;
      }
    ) => {
      setVideoState(prev => ({ ...prev, status: 'loading' }));

      return new Promise<void>((resolve) => {
        setTimeout(() => {
          setVideoState(prev => {
            const prevData = prev.data ?? {};
            const prevVideoData = (prevData as { videoData?: VideoData }).videoData ?? {};
            const nextData = {
              ...prevData,
              ...(mode === 'link' && data ? { linkInput: data } : {}),
              ...(mode === 'upload' && data ? { uploadedFile: data } : {}),
            };

            const updatedVideoData = { ...prevVideoData };

            if (options && options.thumbnail !== undefined) {
              nextData.thumbnail = options.thumbnail ?? undefined;
              updatedVideoData.thumbnail = options.thumbnail ?? undefined;
            }

            if (options && options.duration !== undefined) {
              nextData.duration = options.duration ?? undefined;
              updatedVideoData.duration = options.duration ?? undefined;
            }

            if (options && options.durationSeconds !== undefined) {
              nextData.durationSeconds = options.durationSeconds;
              updatedVideoData.durationSeconds = options.durationSeconds;
            }

            if (Object.keys(updatedVideoData).length > 0) {
              nextData.videoData = updatedVideoData;
            }

            return {
              ...prev,
              status: 'loaded',
              data: nextData
            };
          });
          setShowVideoOptions(false);
          resolve();
        }, 1500);
      });
    },
    [setShowVideoOptions]
  );

  const resetVideoState = useCallback(() => {
    setVideoState({
      mode: 'current',
      status: 'loaded',
      data: { thumbnail: '1080x1920', duration: '25s', durationSeconds: 25 }
    });
    setShowVideoOptions(false);
  }, []);

  // 检查视频是否准备就绪
  const isVideoReady = useCallback(() => {
    switch (videoState.mode) {
      case 'current':
        return !!currentVideoInfo && !!tiktokVideoData && videoState.status === 'loaded';
      case 'link':
        return !!tiktokVideoData && videoState.status === 'loaded';
      case 'upload':
        return !!videoState.data?.uploadedFile && videoState.status === 'loaded';
      default:
        return false;
    }
  }, [videoState, currentVideoInfo, tiktokVideoData]);


  // 加载历史报告状态
  if (isLoadingHistory) {
    return (
      <div className="flex items-center justify-center h-64 p-6">
        <div className="text-center">
          <Loader2 className="animate-spin mx-auto mb-4" size={48} />
          <p className="text-lg font-semibold">{t('analysis.loadingHistory', {}, '加载历史报告中...')}</p>
        </div>
      </div>
    );
  }

  // 智能检测界面 - 默认显示当前视频检测结果
  if (currentStep === 1) {
    return (
      <div className="space-y-6 animate-fade-in pt-2 px-2">
        {/* 历史报告模式标识 */}
        {viewMode === 'history' && (
          <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 mb-4">
            <div className="flex items-center gap-2">
              <FileImage size={16} className="text-purple-600" />
              <span className="text-sm font-medium text-purple-900">
                {t('analysis.historyMode', {}, '历史报告查看模式')}
              </span>
            </div>
          </div>
        )}

        <Card className="bg-card border-border p-6 card-elevated">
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
                onClick={() => setShowVideoSourceSelector(!showVideoSourceSelector)}
                className="border-border hover:bg-accent text-foreground font-medium transition-all"
              >
                <span>{t('analysis.videoSource.toggle', {}, '视频源选择')}</span>
                {showVideoSourceSelector ? (
                  <ChevronUp size={16} className="ml-2 text-muted-foreground" />
                ) : (
                  <ChevronDown size={16} className="ml-2 text-muted-foreground" />
                )}
              </Button>
            </div>
            <div className="flex items-center space-x-2">
              <AnalysisConfigDialog
                open={showConfigDialog}
                onOpenChange={handleConfigDialogOpenChange}
                defaultAnalysisMethod={defaultAnalysisMethod}
                onDefaultAnalysisMethodChange={handleDefaultAnalysisMethodChange}
                selectedPresetDimensions={selectedPresetDimensions}
                onTogglePresetDimension={handleTogglePresetDimension}
                presetDimensions={dimensionOptions}
                onSave={handleConfigDialogSave}
                onCancel={handleConfigDialogCancel}
              />
            </div>
          </div>

          {/* 根据当前模式直接显示对应内容 */}
          {!showVideoSourceSelector && (
            <div className="space-y-4">
              {videoState.mode === 'current' && (
                <div className="space-y-4">
                  {/* 选择当前视频区域 - 优化为统一高度 */}
                  {!currentVideoInfo ? (
                    <div className="bg-muted border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:bg-muted/80 transition-colors min-h-[200px] flex flex-col items-center justify-center space-y-4">

                      {/* 使用说明 */}
                      {!isGettingCurrentVideo && videoState.status !== 'error' && (
                        <div className="text-center text-muted-foreground space-y-2 mb-4">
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
                            {t('analysis.getCurrentVideo', {}, '获取视频')}
                          </>
                        )}
                      </Button>

                      {/* 错误信息显示 */}
                      {videoState.status === 'error' && videoState.data?.error && (
                        <div className="text-red-500 text-xs bg-red-50 border border-red-200 p-3 rounded mt-3 max-w-sm">
                          <div className="font-medium mb-1">{t('analysis.videoSource.connectionFailed')}</div>
                          <div>{
                            // 对于已知的错误消息，使用前端翻译
                            (() => {
                              const errorMsg = videoState.data.error || '';
                              if (errorMsg.includes('User not logged in') || errorMsg.includes('credentials expired')) {
                                return t('errors.auth.sessionExpired', {}, 'User not logged in or credentials expired');
                              }
                              if (errorMsg.includes('TikTok页面') || errorMsg.includes('not a TikTok page')) {
                                return t('errors.tiktok.notTiktokPage');
                              }
                              return errorMsg;
                            })()
                          }</div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <>

                      {/* 视频播放器区域 - 缩小到40% */}
                      <div className="flex justify-center">
                        <div className="w-full max-w-[220px] sm:max-w-[240px]">
                          <VideoPlayer
                            videoUrl={currentVideoInfo?.url}
                            thumbnail={currentVideoInfo?.thumbnail}
                            title={currentVideoInfo?.title}
                            duration={currentVideoInfo?.duration}
                            onError={(error) => {
                              // 如果有 canonicalUrl 且未正在刷新，尝试自动刷新
                              if (currentVideoInfo?.canonicalUrl && !isRefreshingVideo) {
                                console.log('🔄 [AnalysisView] 视频播放失败，尝试刷新链接...');
                                handleVideoRefresh();
                                return;
                              }

                              toast({
                                title: t('analysis.toast.videoLoadFailed'),
                                description: error,
                                variant: "destructive"
                              });
                            }}
                            onLoadSuccess={() => {
                              toast({
                                title: t('analysis.toast.videoLoadSuccess'),
                                description: t('analysis.toast.videoLoadSuccessDesc'),
                              });
                            }}
                            className="w-full h-full"
                          />
                        </div>
                      </div>

                      {/* 通用功能按钮 */}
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
                              toast({
                                title: t('analysis.toast.collectFunction'),
                                description: t('analysis.toast.collectFunctionDesc'),
                              });
                            } catch (error) {
                              toast({
                                title: t('analysis.toast.functionError'),
                                description: t('analysis.toast.functionErrorDesc'),
                                variant: "destructive"
                              });
                            }
                          }}
                          className="border-border hover:bg-accent text-foreground"
                        >
                          <Star size={12} className="mr-1" />
                          {t('analysis.collectToLibrary', {}, '收藏至素材库')}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setCurrentVideoInfo(null);
                            toast({
                              title: t('analysis.toast.cleared'),
                              description: t('analysis.toast.videoClearedDesc'),
                            });
                          }}
                          className="border-border hover:bg-accent text-foreground"
                        >
                          <X size={12} className="mr-1" />
                          {t('analysis.videoSource.clearVideo', {}, '清除视频')}
                        </Button>
                      </div>

                    </>
                  )}
                </div>
              )}

              {videoState.mode === 'link' && (
                <div className="space-y-4">
                  <Card className="bg-card border-border p-6 card-elevated">
                    <div className="space-y-4">
                      <div className="text-foreground text-sm font-medium">{t('analysis.inputLink', {}, '输入视频链接')}</div>

                      <div className="flex gap-2">
                        <Input
                          placeholder={t('analysis.placeholder.videoLink')}
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && urlInput.trim() && !isProcessingUrl) {
                              processVideoUrl();
                            }
                          }}
                          className="bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground h-10 flex-1"
                        />
                        <Button
                          onClick={processVideoUrl}
                          disabled={!urlInput.trim() || isProcessingUrl}
                          size="sm"
                          className="gradient-bg text-white disabled:opacity-50 px-3 hover:opacity-90"
                        >
                          {isProcessingUrl ? (
                            <>
                              <Loader2 size={12} className="mr-1 animate-spin" />
                              {t('analysis.parsing', {}, '解析中...')}
                            </>
                          ) : (
                            t('analysis.getCurrentVideo', {}, '获取视频')
                          )}
                        </Button>
                      </div>
                    </div>
                  </Card>

                  {/* 处理后的视频显示 */}
                  {tiktokVideoData && videoState.mode === 'link' && videoState.status === 'loaded' && (
                    <div>
                      {/* 视频播放器区域 - 固定尺寸 220.8px × 392.52px */}
                      <div className="flex justify-center">
                        <div style={{ width: '220.8px', height: '392.52px' }}>
                          <VideoPlayer
                            videoUrl={tiktokVideoData.localVideoUrl || tiktokVideoData.videoUrl}
                            thumbnail={tiktokVideoData.thumbnail}
                            title={tiktokVideoData.title}
                            duration={tiktokVideoData.duration}
                            videoData={convertToVideoPlayerData(tiktokVideoData)}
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
                                description: t('analysis.toast.videoLoadSuccessDesc'),
                              });
                            }}
                            className="w-full h-full"
                          />
                        </div>
                      </div>

                      {/* 通用功能按钮 */}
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
                              toast({
                                title: t('analysis.toast.collectFunction'),
                                description: t('analysis.toast.collectFunctionDesc'),
                              });
                            } catch (error) {
                              toast({
                                title: t('analysis.toast.functionError'),
                                description: t('analysis.toast.functionErrorDesc'),
                                variant: "destructive"
                              });
                            }
                          }}
                          className="border-border hover:bg-accent text-foreground"
                        >
                          <Star size={12} className="mr-1" />
                          {t('analysis.collectToLibrary', {}, '收藏至素材库')}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setTikTokVideoData(null);
                            setVideoState(prev => ({ ...prev, status: 'idle', data: {} }));
                            toast({
                              title: t('analysis.toast.cleared'),
                              description: t('analysis.toast.videoClearedDesc'),
                            });
                          }}
                          className="border-border hover:bg-accent text-foreground"
                        >
                          <X size={12} className="mr-1" />
                          {t('analysis.videoSource.clearVideo', {}, '清除视频')}
                        </Button>
                      </div>

                    </div>
                  )}
                </div>
              )}

              {videoState.mode === 'upload' && (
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
                          if (uploadLoading) return;
                          const input = document.createElement('input');
                          input.type = 'file';
                          input.accept = 'video/*,image/*,.xlsx,.xls,.pdf';
                          input.onchange = async (e) => {
                            const file = (e.target as HTMLInputElement).files?.[0];
                            if (file) {
                              setUploadLoading(true);
                              try {
                                // 如果是视频文件，先检测兼容性
                                if (file.type.startsWith('video/')) {
                                  const compatibility = await checkVideoCompatibility(file);
                                  if (!compatibility.supported) {
                                    toast({
                                      title: compatibility.error || t('analysis.file.formatNotSupported'),
                                      description: compatibility.details || t('analysis.file.formatNotSupportedDesc'),
                                      variant: "destructive"
                                    });
                                    return;
                                  }
                                }

                                // 生成文件缩略图
                                const thumbnail = await generateFileThumbnail(file);
                                let durationLabel: string | undefined;
                                if (file.type.startsWith('video/')) {
                                  const detectedDuration = await getVideoDurationFromFile(file);
                                  if (detectedDuration !== undefined) {
                                    durationLabel = formatDurationLabel(detectedDuration);
                                  }
                                }
                                await loadVideo('upload', file, {
                                  thumbnail,
                                  duration: durationLabel,
                                  durationSeconds: detectedDuration,
                                });
                              } catch (error) {
                                toast({
                                  title: t('analysis.file.processFailed'),
                                  description: error instanceof Error ? error.message : t('analysis.file.processFailedDesc'),
                                  variant: "destructive"
                                });
                              } finally {
                                setUploadLoading(false);
                              }
                            }
                          };
                          input.click();
                        }}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                      >
                        {uploadLoading ? (
                          <>
                            <Loader2 size={24} className="text-primary mx-auto mb-2 animate-spin" />
                            <div className="text-foreground text-sm">{t('common.uploading', {}, '正在上传文件...')}</div>
                            <div className="text-muted-foreground text-xs mt-1">{t('common.pleaseWait', {}, '请稍候')}</div>
                          </>
                        ) : (
                          <>
                            <Upload size={24} className={`mx-auto mb-2 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
                            <div className={`text-sm font-medium ${isDragging ? 'text-primary' : 'text-foreground'}`}>
                              {isDragging
                                ? t('common.dropFileHere', {}, '释放文件到这里')
                                : t('common.clickToSelectFile', {}, '点击选择文件')}
                            </div>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {/* 文件预览显示 */}
                        <div className="bg-muted border-2 border-dashed border-border rounded-lg p-4 text-center">
                          {videoState.data?.thumbnail ? (
                            <>
                              <img
                                src={videoState.data.thumbnail}
                                alt={t('analysis.file.preview')}
                                className="w-32 h-24 object-cover mx-auto rounded-lg shadow-sm"
                              />
                              <div className="text-xs text-muted-foreground mt-2">{t('analysis.file.preview', {}, '文件预览')}</div>
                            </>
                          ) : (
                            <>
                              <div className="w-32 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg mx-auto mb-2 flex items-center justify-center">
                                {videoState.data?.uploadedFile?.type.startsWith('video/') ? (
                                  <FileVideo size={32} className="text-gray-500" />
                                ) : videoState.data?.uploadedFile?.type.includes('pdf') ? (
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
                        <div className="bg-accent/20 border border-accent/30 rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center space-x-3">
                              <FileVideo size={20} className="text-accent" />
                              <div>
                                <div className="text-foreground text-sm font-medium">{videoState.data.uploadedFile.name}</div>
                                <div className="text-muted-foreground text-xs">{(videoState.data.uploadedFile.size / 1024 / 1024).toFixed(2)} MB</div>
                                {(() => {
                                  const derivedSeconds =
                                    videoState.data?.durationSeconds ??
                                    parseDurationToSeconds(videoState.data?.duration ?? null);
                                  const label =
                                    videoState.data?.duration ??
                                    (derivedSeconds !== undefined ? formatDurationLabel(derivedSeconds) : undefined);
                                  if (!label) {
                                    return null;
                                  }
                                  return (
                                    <div className="text-muted-foreground text-xs mt-1">
                                      <span
                                        ref={uploadDurationRef}
                                        data-analysis-duration-source="upload"
                                        data-duration-seconds={derivedSeconds ?? ''}
                                        className="font-medium text-foreground"
                                      >
                                        {t('analysis.file.duration', { duration: label }, label)}
                                      </span>
                                    </div>
                                  );
                                })()}
                              </div>
                            </div>
                            <div className="flex space-x-2">
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-xs p-2"
                                disabled={uploadLoading}
                                onClick={() => {
                                  if (uploadLoading) return;
                                  const input = document.createElement('input');
                                  input.type = 'file';
                                  input.accept = 'video/*,image/*,.xlsx,.xls,.pdf';
                                  input.onchange = async (e) => {
                                    const file = (e.target as HTMLInputElement).files?.[0];
                                    if (file) {
                                      setUploadLoading(true);
                                      try {
                                        // 如果是视频文件，先检测兼容性
                                        if (file.type.startsWith('video/')) {
                                          const compatibility = await checkVideoCompatibility(file);
                                          if (!compatibility.supported) {
                                            toast({
                                              title: compatibility.error || t('analysis.file.formatNotSupported'),
                                              description: compatibility.details || t('analysis.file.formatNotSupportedDesc'),
                                              variant: "destructive"
                                            });
                                            return;
                                          }
                                        }

                                        // 重新生成缩略图
                                        const thumbnail = await generateFileThumbnail(file);
                                        let detectedDuration: number | undefined;
                                        let durationLabel: string | undefined;
                                        if (file.type.startsWith('video/')) {
                                          detectedDuration = await getVideoDurationFromFile(file);
                                          if (detectedDuration !== undefined) {
                                            durationLabel = formatDurationLabel(detectedDuration);
                                          }
                                        }
                                        await loadVideo('upload', file, {
                                          thumbnail,
                                          duration: durationLabel,
                                          durationSeconds: detectedDuration,
                                        });
                                      } catch (error) {
                                        toast({
                                          title: t('analysis.file.processFailed'),
                                          description: error instanceof Error ? error.message : t('analysis.file.processFailedDesc'),
                                          variant: "destructive"
                                        });
                                      } finally {
                                        setUploadLoading(false);
                                      }
                                    }
                                  };
                                  input.click();
                                }}
                              >
                                {uploadLoading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCcw size={12} />}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-xs p-2 text-red-600 hover:text-red-700"
                                onClick={() => {
                                  setVideoState(prev => ({
                                    ...prev,
                                    data: { ...prev.data, uploadedFile: undefined, thumbnail: undefined, duration: undefined, durationSeconds: undefined, videoData: undefined }
                                  }));
                                }}
                              >
                                <X size={12} />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              )}
            </div>
          )}

          {/* 可展开的视频源选择器 */}
          {showVideoSourceSelector && (
            <div className="space-y-3">
              <Tabs value={videoState.mode} onValueChange={(value) => switchVideoMode(value as 'current' | 'link' | 'upload')} className="w-full">
                <TabsList className="grid w-full grid-cols-3 h-11 p-1 gap-1">
                  <TabsTrigger
                    value="current"
                    className="bg-white rounded-xl text-sm font-medium transition-all duration-200 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground data-[state=inactive]:hover:bg-white/50"
                  >
                    {t('analysis.videoSource.selectCurrentVideo', {}, '选择当前视频')}
                  </TabsTrigger>
                  <TabsTrigger
                    value="link"
                    className="bg-white rounded-xl text-sm font-medium transition-all duration-200 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground data-[state=inactive]:hover:bg-white/50"
                  >
                    {t('analysis.videoSource.inputLink', {}, '输入链接')}
                  </TabsTrigger>
                  <TabsTrigger
                    value="upload"
                    className="bg-white rounded-xl text-sm font-medium transition-all duration-200 data-[state=active]:text-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-primary/30 data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:text-foreground data-[state=inactive]:hover:bg-white/50"
                  >
                    {t('analysis.videoSource.uploadFile', {}, '上传文件')}
                  </TabsTrigger>
                </TabsList>

                {/* TabsContent 区域 */}
                <TabsContent value="current" className="mt-4">
                  <div className="space-y-4">
                    {/* 选择当前视频区域 */}
                    {!currentVideoInfo ? (
                      <div className="bg-muted border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:bg-muted/80 transition-colors min-h-[200px] flex flex-col items-center justify-center">
                        <Button
                          onClick={getCurrentVideo}
                          disabled={isGettingCurrentVideo}
                          className="gradient-bg text-white px-6 hover:opacity-90 disabled:opacity-50"
                        >
                          {isGettingCurrentVideo ? (
                            <>
                              <Loader2 size={16} className="mr-2 animate-spin" />
                              获取中...
                            </>
                          ) : (
                            <>
                              <Video size={16} className="mr-2" />
                              {t('analysis.getCurrentVideo', {}, '获取视频')}
                            </>
                          )}
                        </Button>

                        {/* 错误信息显示 */}
                        {videoState.status === 'error' && videoState.data?.error && (
                          <div className="text-red-500 text-xs bg-red-50 border border-red-200 p-2 rounded mt-2">
                            {t('analysis.videoSource.latestError')}: {
                              videoState.data.error.includes('TikTok页面') || videoState.data.error.includes('not a TikTok page')
                                ? t('errors.tiktok.notTiktokPage')
                                : videoState.data.error
                            }
                          </div>
                        )}
                      </div>
                    ) : (
                      <>

                        {/* 视频播放器区域 - 统一为40%宽度 */}
                        <div className="flex justify-center">
                          <div className="w-full max-w-[220px] sm:max-w-[240px]">
                            <VideoPlayer
                              videoUrl={currentVideoInfo?.url}
                              thumbnail={currentVideoInfo?.thumbnail}
                              title={currentVideoInfo?.title}
                              duration={currentVideoInfo?.duration}
                              onError={(error) => {
                                if (viewMode === 'history' && !isRefreshingVideo && currentVideoInfo?.canonicalUrl) {
                                  console.log('🔄 [AnalysisView] 视频加载失败，尝试自动刷新链接...');
                                  refreshVideoUrl(currentVideoInfo.canonicalUrl, true);
                                } else {
                                  toast({
                                    title: t('analysis.toast.videoLoadFailed'),
                                    description: error,
                                    variant: "destructive"
                                  });
                                }
                              }}
                              onLoadSuccess={() => {
                                toast({
                                  title: t('analysis.toast.videoLoadSuccess'),
                                  description: t('analysis.toast.videoLoadSuccessDesc'),
                                });
                              }}
                              className="w-full h-full"
                            />
                          </div>
                        </div>

                        {/* 通用功能按钮 */}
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
                                toast({
                                  title: t('analysis.toast.collectFunction'),
                                  description: t('analysis.toast.collectFunctionDesc'),
                                });
                              } catch (error) {
                                toast({
                                  title: t('analysis.toast.functionError'),
                                  description: t('analysis.toast.functionErrorDesc'),
                                  variant: "destructive"
                                });
                              }
                            }}
                            className="border-border hover:bg-accent text-foreground"
                          >
                            <Star size={12} className="mr-1" />
                            {t('analysis.collectToLibrary', {}, '收藏至素材库')}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setCurrentVideoInfo(null);
                              toast({
                                title: t('analysis.toast.cleared'),
                                description: t('analysis.toast.videoClearedDesc'),
                              });
                            }}
                            className="border-border hover:bg-accent text-foreground"
                          >
                            <X size={12} className="mr-1" />
                            {t('analysis.videoSource.clearVideo', {}, '清除视频')}
                          </Button>
                        </div>

                      </>
                    )}
                  </div>
                </TabsContent>

                <TabsContent value="link" className="mt-4">
                  <Card className="bg-card border-border p-6 card-elevated">
                    <div className="space-y-3">
                      {/* 输入界面 - 仅在未获取到视频时显示 */}
                      {!(tiktokVideoData && videoState.mode === 'link' && videoState.status === 'loaded') && (
                        <>
                          <div className="text-foreground text-sm font-medium">{t('analysis.inputLink', {}, '输入视频链接')}</div>
                          <div className="flex gap-2">
                            <Input
                              placeholder={t('analysis.placeholder.videoLinkTikTokDouyin')}
                              value={urlInput}
                              onChange={(e) => setUrlInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' && urlInput.trim() && !isProcessingUrl) {
                                  processVideoUrl();
                                }
                              }}
                              className="bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground h-10 flex-1"
                            />
                            <Button
                              onClick={processVideoUrl}
                              disabled={!urlInput.trim() || isProcessingUrl}
                              size="sm"
                              className="gradient-bg text-white disabled:opacity-50 px-3 hover:opacity-90"
                            >
                              {isProcessingUrl ? (
                                <>
                                  <Loader2 size={12} className="mr-1 animate-spin" />
                                  获取中...
                                </>
                              ) : (
                                t('analysis.getCurrentVideo', {}, '获取视频')
                              )}
                            </Button>
                          </div>
                        </>
                      )}

                      {/* 处理后的视频显示 */}
                      {tiktokVideoData && videoState.mode === 'link' && videoState.status === 'loaded' && (
                        <div className="mt-4">
                          {/* 视频播放器区域 - 固定尺寸 220.8px × 392.52px */}
                          <div className="flex justify-center">
                            <div style={{ width: '220.8px', height: '392.52px' }}>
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
                                    description: t('analysis.toast.videoLoadSuccessDesc'),
                                  });
                                }}
                                className="w-full h-full"
                              />
                            </div>
                          </div>

                          {/* 通用功能按钮 */}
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
                                  toast({
                                    title: t('analysis.toast.collectFunction'),
                                    description: t('analysis.toast.collectFunctionDesc'),
                                  });
                                } catch (error) {
                                  toast({
                                    title: t('analysis.toast.functionError'),
                                    description: t('analysis.toast.functionErrorDesc'),
                                    variant: "destructive"
                                  });
                                }
                              }}
                              className="border-border hover:bg-accent text-foreground"
                            >
                              <Star size={12} className="mr-1" />
                              {t('analysis.collectToLibrary', {}, '收藏至素材库')}
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setTikTokVideoData(null);
                                setVideoState(prev => ({ ...prev, status: 'idle', data: {} }));
                                toast({
                                  title: t('analysis.toast.cleared'),
                                  description: t('analysis.toast.videoClearedDesc'),
                                });
                              }}
                              className="border-border hover:bg-accent text-foreground"
                            >
                              <X size={12} className="mr-1" />
                              {t('analysis.videoSource.clearVideo', {}, '清除视频')}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>
                </TabsContent>

                <TabsContent value="upload" className="mt-4">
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
                            if (uploadLoading) return;
                            const input = document.createElement('input');
                            input.type = 'file';
                            input.accept = 'video/*,image/*,.xlsx,.xls,.pdf';
                            input.onchange = async (e) => {
                              const file = (e.target as HTMLInputElement).files?.[0];
                              if (file) {
                                setUploadLoading(true);
                                try {
                                  // 如果是视频文件，先检测兼容性
                                  if (file.type.startsWith('video/')) {
                                    const compatibility = await checkVideoCompatibility(file);
                                    if (!compatibility.supported) {
                                      toast({
                                        title: compatibility.error || t('analysis.file.formatNotSupported'),
                                        description: compatibility.details || t('analysis.file.formatNotSupportedDesc'),
                                        variant: "destructive"
                                      });
                                      return;
                                    }
                                  }

                                  // 生成文件缩略图
                                  const thumbnail = await generateFileThumbnail(file);
                                  // 直接更新videoState，不需要等待loadVideo的延迟
                                  setVideoState(prev => {
                                    const prevData = prev.data ?? {};
                                    const prevVideoData = (prevData as { videoData?: VideoData }).videoData ?? {};

                                    return {
                                      ...prev,
                                      status: 'loaded',
                                      data: {
                                        ...prevData,
                                        uploadedFile: file,
                                        ...(thumbnail ? { thumbnail } : {}),
                                        videoData: {
                                          ...prevVideoData,
                                          ...(thumbnail ? { thumbnail } : {})
                                        }
                                      }
                                    };
                                  });
                                } finally {
                                  setUploadLoading(false);
                                }
                              }
                            };
                            input.click();
                          }}
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                        >
                          {uploadLoading ? (
                            <>
                              <Loader2 size={24} className="text-primary mx-auto mb-2 animate-spin" />
                              <div className="text-foreground text-sm">{t('common.uploading', {}, '正在上传文件...')}</div>
                              <div className="text-muted-foreground text-xs mt-1">{t('common.pleaseWait', {}, '请稍候')}</div>
                            </>
                          ) : (
                            <>
                              <Upload size={24} className={`mx-auto mb-2 ${isDragging ? 'text-primary' : 'text-muted-foreground'}`} />
                              <div className={`text-sm font-medium ${isDragging ? 'text-primary' : 'text-foreground'}`}>
                                {t('analysis.videoSource.dragOrClick', {}, '拖拽或点击上传文件')}
                              </div>
                            </>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {/* 根据文件类型显示不同的预览 */}
                          {videoState.data?.uploadedFile?.type.startsWith('video/') ? (
                            <>
                              {/* 视频文件 - 使用VideoPlayer */}
                              <div className="mt-6">
                                {/* 视频播放器区域 - 固定尺寸 220.8px × 392.52px */}
                                <div className="flex justify-center">
                                  <div style={{ width: '220.8px', height: '392.52px' }}>
                                    <VideoPlayer
                                      videoUrl={URL.createObjectURL(videoState.data.uploadedFile)}
                                      thumbnail={videoState.data?.thumbnail || undefined}
                                      title={videoState.data.uploadedFile.name}
                                      duration={t('analysis.file.unknownDuration')}
                                      onError={(error) => {
                                        toast({
                                          title: t('analysis.toast.videoLoadFailed'),
                                          description: error,
                                          variant: "destructive"
                                        });
                                      }}
                                      className="w-full h-full"
                                    />
                                  </div>
                                </div>

                                {/* 通用功能按钮 */}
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
                                        let uploadedVideoId = window.__uploadedVideoId || videoId;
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
                                            
                                            toast({
                                              title: t('analysis.upload.duplicateDetected', {}, '检测到相同视频'),
                                              description: t('analysis.upload.instantUpload', {}, '秒传成功，无需重复上传'),
                                            });
                                          } else {
                                            // 获取视频时长
                                            let duration;
                                            try {
                                              duration = await getVideoDuration(uploadedFile);
                                            } catch (error) {
                                              console.warn('⚠️ 无法获取视频时长:', error);
                                            }

                                            // 获取缩略图
                                            const thumbnailBlob = videoState.data?.thumbnail
                                              ? await fetch(videoState.data.thumbnail).then(r => r.blob())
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
                                              thumbnail: videoState.data?.thumbnail,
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
                                          title: t('analysis.toast.saveFailed', {}, '保存失败'),
                                          description: error instanceof Error ? error.message : String(error),
                                          variant: "destructive"
                                        });
                                      }
                                    }}
                                    className="border-border hover:bg-accent text-foreground"
                                  >
                                    <Star size={12} className="mr-1" />
                                    {t('analysis.collectToLibrary', {}, '收藏至素材库')}
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => {
                                      setVideoState(prev => ({
                                        ...prev,
                                        data: { ...prev.data, uploadedFile: undefined, thumbnail: undefined, duration: undefined, durationSeconds: undefined, videoData: undefined }
                                      }));
                                      toast({
                                        title: t('analysis.toast.cleared'),
                                        description: t('analysis.toast.fileClearedDesc'),
                                      });
                                    }}
                                    className="border-border hover:bg-accent text-foreground"
                                  >
                                    <X size={12} className="mr-1" />
                                    {t('analysis.clearFile', {}, '清除文件')}
                                  </Button>
                                </div>
                              </div>
                            </>
                          ) : (
                            <>
                              {/* 非视频文件 - 保持原有展示 */}
                              <div className="bg-muted border-2 border-dashed border-border rounded-lg p-4 text-center">
                                {videoState.data?.thumbnail ? (
                                  <>
                                    <img
                                      src={videoState.data.thumbnail}
                                      alt={t('analysis.file.preview')}
                                      className="w-32 h-24 object-cover mx-auto rounded-lg shadow-sm"
                                    />
                                    <div className="text-xs text-muted-foreground mt-2">{t('analysis.file.preview', {}, '文件预览')}</div>
                                  </>
                                ) : (
                                  <>
                                    <div className="w-32 h-24 bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg mx-auto mb-2 flex items-center justify-center">
                                      {videoState.data?.uploadedFile?.type.includes('pdf') ? (
                                        <FileText size={32} className="text-red-500" />
                                      ) : videoState.data?.uploadedFile?.name.includes('.xlsx') ? (
                                        <FileSpreadsheet size={32} className="text-green-500" />
                                      ) : (
                                        <FileText size={32} className="text-gray-500" />
                                      )}
                                    </div>
                                    <div className="text-xs text-muted-foreground">{t('common.fileUploaded', {}, '文件已上传')}</div>
                                  </>
                                )}
                              </div>
                              <div className="bg-accent/20 border border-accent/30 rounded-lg p-4">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-3">
                                    <FileText size={20} className="text-accent" />
                                    <div>
                                      <div className="text-foreground text-sm font-medium">{videoState.data.uploadedFile.name}</div>
                                      <div className="text-muted-foreground text-xs">{(videoState.data.uploadedFile.size / 1024 / 1024).toFixed(2)} MB</div>
                                    </div>
                                  </div>
                                  <div className="flex space-x-2">
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="text-xs p-2"
                                      disabled={uploadLoading}
                                      onClick={() => {
                                        if (uploadLoading) return;
                                        const input = document.createElement('input');
                                        input.type = 'file';
                                        input.accept = 'video/*,image/*,.xlsx,.xls,.pdf';
                                        input.onchange = async (e) => {
                                          const file = (e.target as HTMLInputElement).files?.[0];
                                          if (file) {
                                            setUploadLoading(true);
                                            try {
                                              // 如果是视频文件，先检测兼容性
                                              if (file.type.startsWith('video/')) {
                                                const compatibility = await checkVideoCompatibility(file);
                                                if (!compatibility.supported) {
                                                  toast({
                                                    title: compatibility.error || t('analysis.file.formatNotSupported'),
                                                    description: compatibility.details || t('analysis.file.formatNotSupportedDesc'),
                                                    variant: "destructive"
                                                  });
                                                  return;
                                                }
                                              }

                                              // 重新生成缩略图
                                              const thumbnail = await generateFileThumbnail(file);
                                              // 直接更新videoState，不需要等待loadVideo的延迟
                                              setVideoState(prev => ({
                                                ...prev,
                                                status: 'loaded',
                                                data: {
                                                  ...prev.data,
                                                  uploadedFile: file,
                                                  thumbnail: thumbnail || undefined
                                                }
                                              }));
                                            } finally {
                                              setUploadLoading(false);
                                            }
                                          }
                                        };
                                        input.click();
                                      }}
                                    >
                                      {uploadLoading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCcw size={12} />}
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="text-xs p-2 text-red-600 hover:text-red-700"
                                      onClick={() => {
                                        setVideoState(prev => ({
                                          ...prev,
                                          data: { ...prev.data, uploadedFile: undefined, thumbnail: undefined }
                                        }));
                                      }}
                                    >
                                      <X size={12} />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          )}


          {/* 分析按钮 */}
          <div className="mt-6">
          <Button
            onClick={handleStartAnalysis}
            disabled={apiValidationStatus === 'validating' || !isVideoReady() || isCurrentVideoAnalyzing() || currentStep === 2}
            className="w-full gradient-bg text-white py-3 text-lg font-medium hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
          >

              <Brain size={20} className="mr-2" />
              {t('analysis.actions.startSmartAnalysis', {}, '开始智能分析')}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // 后台智能分析处理
  if (currentStep === 2) {
    return (
      <div className="space-y-6 animate-fade-in">
        <Card className="bg-card border-border p-6 card-elevated">
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <Loader2 size={48} className="animate-spin text-primary mb-4" />
            <div className="text-lg font-semibold text-foreground mb-2">{t('analysis.loading.analyzing', {}, '后台智能分析中...')}</div>
            <div className="text-sm text-muted-foreground mb-6">{loadingStatus}</div>
            <Progress value={analysisProgress} className="w-full max-w-md mb-4" />
            <div className="text-xs text-muted-foreground mb-4">{t('analysis.analysisCompleteInLibrary', {}, '分析完成后会存在素材库，现在可以分析其他视频')}</div>

            {/* 分析其他按钮 */}
            <Button
              onClick={resetAnalysis}
              variant="outline"
              className="border-border hover:bg-accent text-foreground mt-4"
            >
              <Brain size={16} className="mr-2" />
              {t('analysis.actions.analyzeAnother', {}, '分析其他视频')}
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // 视频分析报告 - 只有真正完成分析后才显示 
  if (currentStep === 3) {
    return (
      <div className="space-y-6 animate-fade-in p-6" data-analysis-result>

        {/* Processing 状态提示 */}
        {isPollingAnalysis && (
          <Card className="bg-amber-50 border-amber-200 p-4 card-elevated">
            <div className="flex items-center gap-3">
              <Loader2 size={20} className="text-amber-600 animate-spin" />
              <div>
                <p className="text-sm font-medium text-amber-900">
                  {t('analysis.processingReport', {}, '⏳ 分析进行中')}
                </p>
                <p className="text-xs text-amber-700">
                  {t('analysis.processingReportDesc')}
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* 紧凑视频概述 - 标题和内容同行，适应插件宽度 */}
        <Card className="bg-card border-border p-6 card-elevated">
          <div className="flex items-center space-x-2 mb-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={resetAnalysis}
              className="h-8 w-8 p-0 hover:bg-primary/10"
              title={t('common.back')}
            >
              <ArrowLeft size={16} className="text-muted-foreground hover:text-primary" />
            </Button>
            <div className="p-1 bg-primary/10 rounded">
              <Video size={16} className="text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">{t('analysis.videoOverview', {}, '视频概述')}</h3>
          </div>

          <div className="space-y-3">
            {/* 数据表现 - 小巧精美指标卡片，与内容标签高度一致 */}
            <div className="bg-muted/30 border border-border/50 rounded-lg p-2.5">
              <div className="flex flex-wrap items-center gap-3">
                <h4 className="text-sm font-medium text-foreground">{t('analysis.dataPerformance', {}, '数据表现')}</h4>
                <div className="flex gap-2 flex-wrap">
                  <div className="bg-gradient-to-r from-blue-50 to-blue-100 border border-blue-200 rounded px-2 py-1 text-center min-w-[45px]">
                    <div className="text-xs font-bold text-blue-700">
                      {analysisResult?.videoOverview.performance.views || '-'}
                    </div>
                    <div className="text-[10px] text-blue-600 leading-none">{t('videoOverview.views', {}, '观看')}</div>
                  </div>
                  <div className="bg-gradient-to-r from-red-50 to-red-100 border border-red-200 rounded px-2 py-1 text-center min-w-[45px]">
                    <div className="text-xs font-bold text-red-700">
                      {analysisResult?.videoOverview.performance.likes || '-'}
                    </div>
                    <div className="text-[10px] text-red-600 leading-none">{t('videoOverview.likes', {}, '点赞')}</div>
                  </div>
                  <div className="bg-gradient-to-r from-green-50 to-green-100 border border-green-200 rounded px-2 py-1 text-center min-w-[45px]">
                    <div className="text-xs font-bold text-green-700">
                      {analysisResult?.videoOverview.performance.comments || '-'}
                    </div>
                    <div className="text-[10px] text-green-600 leading-none">{t('videoOverview.comments', {}, '评论')}</div>
                  </div>
                  <div className="bg-gradient-to-r from-purple-50 to-purple-100 border border-purple-200 rounded px-2 py-1 text-center min-w-[45px]">
                    <div className="text-xs font-bold text-purple-700">
                      {analysisResult?.videoOverview.performance.shares || '-'}
                    </div>
                    <div className="text-[10px] text-purple-600 leading-none">{t('videoOverview.shares', {}, '分享')}</div>
                  </div>
                </div>
              </div>
            </div>


            {/* 核心分析 */}
            <div className="bg-muted/30 border border-border/50 rounded-lg p-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-medium text-foreground">
                  {t('analysis.coreAnalysis', {}, '核心分析')}
                </h4>
                <div className="flex flex-wrap gap-1">
                  {analysisResult?.videoOverview.contentTags ? (
                    // 显示 AI 返回的标签（已经是对应语言）
                    <>
                      {analysisResult.videoOverview.contentTags.map((tag: string, index: number) => {
                        // 根据索引分配不同的颜色主题
                        const colorClasses = [
                          "bg-blue-50 text-blue-700 border-blue-200",
                          "bg-green-50 text-green-700 border-green-200",
                          "bg-rose-50 text-rose-700 border-rose-200"
                        ];
                        return index < 3 ? (
                          <Badge
                            key={index}
                            variant="secondary"
                            className={`px-1.5 py-0.5 text-xs ${colorClasses[index] || colorClasses[2]}`}
                          >
                            {tag}
                          </Badge>
                        ) : null;
                      })}
                    </>
                  ) : (
                    <>
                      <Badge variant="secondary" className="px-1.5 py-0.5 text-xs bg-gray-50 text-gray-700 border-gray-200">{t('videoOverview.analyzing', {}, '分析中...')}</Badge>
                    </>
                  )}
                </div>
              </div>

              {(() => {
                const accentStyles = {
                  primary: {
                    border: 'border-purple-200/40',
                    background: 'bg-gradient-to-br from-purple-50/70 via-purple-50/40 to-transparent',
                    label: 'text-purple-600'
                  },
                  violet: {
                    border: 'border-purple-200/40',
                    background: 'bg-gradient-to-br from-purple-50/70 via-purple-50/40 to-transparent',
                    label: 'text-purple-600'
                  },
                  emerald: {
                    border: 'border-emerald-200/50',
                    background: 'bg-gradient-to-br from-emerald-50/70 via-emerald-50/40 to-transparent',
                    label: 'text-emerald-600'
                  },
                  amber: {
                    border: 'border-amber-200/50',
                    background: 'bg-gradient-to-br from-amber-50/70 via-amber-50/40 to-transparent',
                    label: 'text-amber-600'
                  }
                } as const;

                const renderInsight = (
                  label: string,
                  content: string,
                  accent: keyof typeof accentStyles
                ) => {
                  const style = accentStyles[accent] ?? accentStyles.primary;
                  return (
                    <div className={`rounded-xl border ${style.border} ${style.background} p-3 md:p-4 shadow-inner`}>
                      <div className={`text-[11px] font-semibold uppercase tracking-wide ${style.label} mb-1`}>
                        {label}
                      </div>
                      <p className="text-xs leading-relaxed text-foreground/80">
                        {content}
                      </p>
                    </div>
                  );
                };

                const contentFormText = (() => {
                  if (!analysisResult?.videoOverview) {
                    return t('analysis.overview.defaultContentForm', {}, '产品评测');
                  }

                  // 从数据库的 contentSummary 进行关键词匹配
                  const summary = (analysisResult.videoOverview.contentSummary || '').toLowerCase();

                  if (summary.includes('开箱') || summary.includes('unbox')) {
                    return t('analysis.overview.contentForm.unboxing', {}, '开箱测评');
                  }
                  if (summary.includes('教程') || summary.includes('tutorial') || summary.includes('如何')) {
                    return t('analysis.overview.contentForm.tutorial', {}, '教程展示');
                  }
                  if (summary.includes('对比') || summary.includes('vs') || summary.includes('比较')) {
                    return t('analysis.overview.contentForm.comparison', {}, '对比评测');
                  }
                  if (summary.includes('vlog') || summary.includes('日常') || summary.includes('生活')) {
                    return t('analysis.overview.contentForm.vlog', {}, '生活Vlog');
                  }
                  if (summary.includes('模型') || summary.includes('展示') || summary.includes('model')) {
                    return t('analysis.overview.contentForm.showcase', {}, '产品展示');
                  }

                  return t('analysis.overview.contentForm.productReview', {}, '产品评测');
                })();
                const narrativeText = analysisResult?.videoOverview.narrativeFramework || t('analysis.overview.defaultNarrative', {}, '顺序叙事');
                // 移除中文前缀并完整显示内容（不截断）
                const coreHotspotRaw = analysisResult?.videoOverview.coreHotspots
                  ? removeChinesePrefix(analysisResult.videoOverview.coreHotspots)
                  : t('analysis.overview.coreHotspotsLoading', {}, '正在分析视频核心爆点...');
                const popularFactorRaw = analysisResult?.videoOverview.popularFactors
                  ? removeChinesePrefix(analysisResult.videoOverview.popularFactors)
                  : t('analysis.overview.popularFactorsLoading', {}, '正在分析底层逻辑和传播方法论...');

                return (
                  <div className="space-y-3 mt-3.5">
                    <div className="grid gap-3 grid-cols-2">
                      {renderInsight(t('analysis.overview.contentForm', {}, '内容形式'), contentFormText, 'primary')}
                      {renderInsight(t('analysis.overview.narrativeFramework', {}, '叙事框架'), narrativeText, 'violet')}
                    </div>
                    {/* Key Highlights 和 Popular Factors 改为上下排布 */}
                    <div className="space-y-3">
                      {renderInsight(t('analysis.overview.coreHotspots', {}, '核心爆点'), coreHotspotRaw, 'emerald')}
                      {renderInsight(t('analysis.overview.popularFactors', {}, '热门因素'), popularFactorRaw, 'amber')}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </Card>


        {/* 4. 分镜拆解 */}
        <Card className="bg-card border-border p-6 card-elevated">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-foreground flex items-center">
              <Camera size={20} className="text-primary mr-2" />
              {t('analysis.storyboard.title', {}, '分镜拆解')}
            </h3>
          </div>

          {/* 分镜分析内容 */}
          <div className="space-y-8">
            {analysisResult?.sceneBreakdown && analysisResult.sceneBreakdown.length > 0 ? (
              analysisResult.sceneBreakdown.map((item, index) => (
                <div key={index} className="bg-gradient-to-r from-card to-card/80 border border-border/50 rounded-lg p-5 shadow-md hover:shadow-lg transition-all duration-300">
                  <div className="flex gap-6 items-center">
                    {/* 左侧：优化的视频预览区域 */}
                    <div className="w-[22%] flex-shrink-0">
                      <div className="text-center space-y-2.5">
                        {/* 视频缩略图 */}
                        <div className="aspect-[9/16] bg-gradient-to-br from-primary/80 to-primary/60 rounded-lg flex items-center justify-center text-white shadow-lg relative overflow-hidden border-2 border-primary/20 cursor-pointer hover:scale-105 transition-transform"
                          onClick={() => playVirtualSegment(index)}>
                          {virtualSegments[index]?.thumbnail ? (
                            <>
                              <img
                                src={virtualSegments[index].thumbnail}
                                alt={t('analysis.segment.alt', { index: index + 1 }, `片段 ${index + 1}`)}
                                className="w-full h-full object-contain bg-black"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent"></div>
                              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-8 h-8 bg-black/50 rounded-full flex items-center justify-center backdrop-blur-sm">
                                  <Play size={14} className="text-white ml-0.5" />
                                </div>
                              </div>
                              <div className="absolute bottom-2 left-2 right-2">
                                <div className="text-xs font-medium text-white drop-shadow-lg text-center">
                                  #{index + 1}
                                </div>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                              <div className="relative text-center">
                                {isGeneratingSegments ? (
                                  <>
                                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-1"></div>
                                    <div className="text-xs opacity-80">{t('analysis.segment.generating', {}, '生成中...')}</div>
                                  </>
                                ) : (
                                  <>
                                    <span className="text-lg font-bold">#{index + 1}</span>
                                    <div className="text-xs opacity-80 mt-1">{t('analysis.segment.label', {}, '片段')}</div>
                                  </>
                                )}
                              </div>
                            </>
                          )}
                        </div>

                        {/* 时间标签 */}
                        <div className="text-center">
                          <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 font-mono text-xs px-3 py-1.5">
                            {virtualSegments[index] 
                              ? virtualVideoSegmentService.formatTime(virtualSegments[index].startTime) + '-' + virtualVideoSegmentService.formatTime(virtualSegments[index].endTime)
                              : item.timeRange
                            }
                          </Badge>
                        </div>

                        {/* 操作按钮组 */}
                        <div className="space-y-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full border-border hover:bg-primary/10 hover:border-primary/50 text-foreground text-xs py-2"
                            onClick={() => playVirtualSegment(index)}
                            disabled={virtualSegments.length === 0}
                          >
                            <Play size={12} className="mr-1" />
                            {t('analysis.segment.play', {}, '播放')}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="w-full border-border hover:bg-accent text-foreground text-xs py-2"
                          >
                            <Star size={12} className="mr-1" />
                            {t('common.collect', {}, '收藏')}
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* 右侧：优化的详细内容区域 - 行式展示 */}
                    <div className="w-[75%] space-y-2.5 pr-3">
                      {/* 内容行式布局 - 根据用户选择的维度显示 */}
                      <div className="space-y-2.5">
                        {/* 画面描述 - 仅在用户选择时显示 */}
                        {selectedPresetDimensions.includes('sceneDescription') && (
                          <div className="bg-gradient-to-r from-blue-50 to-blue-50/30 border border-blue-200/50 rounded-lg p-3">
                            <div className="text-xs">
                              <div className="font-semibold text-blue-900 mb-1.5 flex items-center gap-1">
                                {t('analysis.dimension.sceneDescription', {}, DIMENSION_LABEL_FALLBACK.sceneDescription)}
                              </div>
                              <div className="text-blue-800 leading-relaxed">{safeDisplayText(item.sceneDescription || t('analysis.scene.noSceneDescription', {}, '暂无画面描述信息'))}</div>
                            </div>
                          </div>
                        )}

                        {/* 人物动作 - 仅在用户选择时显示 */}
                        {selectedPresetDimensions.includes('characterActions') && (
                          <div className="bg-gradient-to-r from-indigo-50 to-indigo-50/30 border border-indigo-200/50 rounded-lg p-3">
                            <div className="text-xs">
                              <div className="font-semibold text-indigo-900 mb-1.5 flex items-center gap-1">
                                {t('analysis.dimension.characterActions', {}, DIMENSION_LABEL_FALLBACK.characterActions)}
                              </div>
                              <div className="text-indigo-800 leading-relaxed">{safeDisplayText(item.characterActions || t('analysis.scene.noCharacterActions', {}, '暂无人物动作描述'))}</div>
                            </div>
                          </div>
                        )}

                        {/* 原文台词 - 仅在用户选择时显示，无内容时显示提示 */}
                        {selectedPresetDimensions.includes('originalDialogue') && (
                          <div className="bg-gradient-to-r from-purple-50 to-purple-50/30 border border-purple-200/50 rounded-lg p-3">
                            <div className="text-xs">
                              <div className="font-semibold text-purple-900 mb-1.5 flex items-center gap-1">
                                {t('analysis.dimension.originalDialogue', {}, DIMENSION_LABEL_FALLBACK.originalDialogue)}
                              </div>
                              <div className="text-purple-800 leading-relaxed italic">{item.originalDialogue || t('analysis.scene.noDialogue', {}, '无台词')}</div>
                            </div>
                          </div>
                        )}

                        {/* 翻译台词 - 仅在用户选择时显示 */}
                        {selectedPresetDimensions.includes('chineseDialogue') && (
                          <div className="bg-gradient-to-r from-green-50 to-green-50/30 border border-green-200/50 rounded-lg p-3">
                            <div className="text-xs">
                              <div className="font-semibold text-green-900 mb-1.5 flex items-center gap-1">
                                {t('analysis.dimension.chineseDialogue', {}, DIMENSION_LABEL_FALLBACK.chineseDialogue)}
                              </div>
                              <div className="text-green-800 leading-relaxed">{item.chineseDialogue || t('analysis.scene.noDialogue', {}, '无台词')}</div>
                            </div>
                          </div>
                        )}

                        {/* 字幕文字 - 仅在用户选择时显示，无内容时显示提示 */}
                        {selectedPresetDimensions.includes('subtitleText') && (
                          <div className="bg-gradient-to-r from-orange-50 to-orange-50/30 border border-orange-200/50 rounded-lg p-2.5">
                            <div className="text-xs">
                              <div className="font-semibold text-orange-900 mb-1.5 flex items-center gap-1">
                                {t('analysis.dimension.subtitleText', {}, DIMENSION_LABEL_FALLBACK.subtitleText)}
                              </div>
                              <div className="text-orange-800 font-mono text-center bg-orange-100/50 rounded px-2 py-1">{item.subtitleText || t('analysis.scene.noContent', {}, '无内容')}</div>
                            </div>
                          </div>
                        )}

                        {/* 制作要点 - 仅在用户选择时显示 */}
                        {selectedPresetDimensions.includes('productionTips') && (
                          <div className="bg-gradient-to-r from-amber-50 to-amber-50/30 border border-amber-200/50 rounded-lg p-3">
                            <div className="text-xs">
                              <div className="font-semibold text-amber-900 mb-1.5 flex items-center gap-1">
                                {t('analysis.dimension.productionTips', {}, DIMENSION_LABEL_FALLBACK.productionTips)}
                              </div>
                              <div className="text-amber-800 leading-relaxed">{safeDisplayText(item.productionTips || t('analysis.scene.noProductionTips', {}, '暂无制作要点'))}</div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12">
                <div className="text-muted-foreground text-sm mb-4">
                  {analysisResult
                    ? t('analysis.storyboard.empty', {}, '暂无分镜拆解数据')
                    : t('analysis.storyboard.loading', {}, '正在生成分镜拆解...')}
                </div>
                <div className="flex justify-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                </div>
              </div>
            )}
          </div>
        </Card>


        {/* 5. 视频建议 */}
        <Card className="bg-card border-border p-6 card-elevated">
          <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center">
            <Lightbulb size={20} className="text-yellow-500 mr-2" />
            {t('analysis.suggestions.title', {}, '视频建议')}
          </h3>

          {/* 视频亮点 - 缩减为简明扼要的2-3句话 */}
          <div className="mb-6">
            <h4 className="text-green-500 font-medium mb-3 flex items-center">
              <Star size={16} className="mr-2" />
              {t('analysis.suggestions.highlights', {}, '视频亮点')}
            </h4>
            <div className="space-y-2">
              {(analysisResult?.videoSuggestions.strengths || [t('analysis.suggestions.loading', {}, '分析中...')]).slice(0, 3).map((strength, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 bg-green-50 rounded border border-green-200">
                  <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                  <div className="text-green-700 text-sm">{strength}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 产品卖点解析 - 精简为2-3条精准分析 */}
          <div className="mb-6">
            <h4 className="text-purple-500 font-medium mb-3 flex items-center">
              <BarChart3 size={16} className="mr-2" />
              {t('analysis.suggestions.productHighlights', {}, '产品卖点解析')}
            </h4>
            <div className="space-y-2">
              {(analysisResult?.videoSuggestions.productHighlights || [t('analysis.suggestions.loading', {}, '分析中...')]).slice(0, 3).map((highlight, index) => (
                <div key={index} className="flex items-start space-x-3 p-3 bg-purple-50 rounded border border-purple-200">
                  <div className="w-2 h-2 bg-purple-500 rounded-full mt-2"></div>
                  <div className="text-purple-700 text-sm">{highlight}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 专业优化建议 - 精简为2条核心建议 */}
          <div>
            <h4 className="text-blue-500 font-medium mb-3 flex items-center">
              <TrendingUp size={16} className="mr-2" />
              {t('analysis.suggestions.optimization', {}, '专业优化建议')}
            </h4>
            <div className="space-y-3">
              {(analysisResult?.videoSuggestions.optimizationAdvice || [{
                title: t('analysis.suggestions.loading', {}, '分析中...'),
                description: t('analysis.suggestions.optimizationGenerating', {}, '正在生成优化建议...'),
                implementation: t('analysis.suggestions.optimizationWaiting', {}, '请稍候...')
              }]).slice(0, 2).map((advice, index) => (
                <div key={index} className="flex items-start space-x-3 p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="w-3 h-3 bg-blue-500 rounded-full mt-1.5 flex-shrink-0"></div>
                  <div className="flex-1">
                    <div className="text-blue-700 font-semibold text-sm mb-1">{advice.title}</div>
                    <div className="text-gray-600 text-xs">
                      <span className="font-medium text-gray-700">{safeDisplayText(advice.description)}：</span>
                      {advice.implementation}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* 视频备注 */}
        <Card className="bg-card border-border p-6 card-elevated">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-base font-semibold text-foreground flex items-center">
              <PenTool size={18} className="text-primary mr-2" />
              {t('analysis.notes.title', {}, '视频备注')}
            </h3>
            {!isEditingNotes && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setTempVideoNotes(videoNotes); // 保存当前备注到临时状态
                  setIsEditingNotes(true);
                }}
                className="border-border hover:bg-accent text-foreground"
              >
                {t('common.edit', {}, '编辑')}
              </Button>
            )}
          </div>

          {isEditingNotes ? (
            <div className="space-y-4">
              <Textarea
                placeholder={t('analysis.placeholder.videoNotes')}
                value={tempVideoNotes}
                onChange={(e) => setTempVideoNotes(e.target.value)}
                className="min-h-[100px] resize-none bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground focus:ring-2 focus:ring-primary/20 focus:border-primary/30"
              />
              <div className="flex gap-2 justify-end">
                <Button
                  onClick={async () => {
                    await saveVideoNotes(tempVideoNotes);
                    setVideoNotes(tempVideoNotes); // 保存成功后更新显示的备注
                    setIsEditingNotes(false);
                  }}
                  size="sm"
                  className="gradient-bg text-white hover:opacity-90"
                >
                  {t('common.save', {}, '保存')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setTempVideoNotes(''); // 清空临时编辑内容
                    setIsEditingNotes(false);
                  }}
                  className="border-border hover:bg-accent text-foreground"
                >
                  {t('common.cancel', {}, '取消')}
                </Button>
              </div>
            </div>
          ) : (
            <div className="text-foreground min-h-[60px] p-4 bg-muted/20 rounded-lg border border-border/30">
              {videoNotes || t('analysis.placeholder.noNotes')}
            </div>
          )}
        </Card>


        {/* 底部四个操作按钮 */}
        <div className="grid grid-cols-4 gap-2">
          <Button
            onClick={async () => {
              const hasCredits = await ensureCredits(BILLING_EVENTS.SCRIPT_GENERATION, undefined, true);
              if (!hasCredits) return;

              setIsNavigatingToScript(true);
              // Defer the heavy lifting to the next tick to allow UI update
              setTimeout(() => {
                // 存储当前分析的视频数据到sessionStorage，供ScriptView使用
                const currentVideoData = {
                  videoInfo: currentVideoInfo,
                  tiktokVideoData: tiktokVideoData,
                  analysisResult: analysisResult,
                  videoState: videoState
                };
                sessionStorage.setItem('scriptGenerationVideoData', JSON.stringify(currentVideoData));

                // 跳转到脚本仿写页面
                onScriptGenerate();
                // No need to reset state as we are navigating away
              }, 10);
            }}
            disabled={isNavigatingToScript}
            className="gradient-bg text-white text-xs hover:opacity-90"
          >
            {isNavigatingToScript ? (
              <Loader2 size={14} className="animate-spin" />
            ) : (
              t('analysis.actions.oneClickScript', {}, '仿写脚本')
            )}
          </Button>

          <Button
            onClick={() => {
              setShowDeepChat(!showDeepChat);
              if (!showDeepChat) {
                // 平滑滚动让深度对话弹窗进入视野
                setTimeout(() => {
                  const deepChatElement = document.querySelector('[data-deep-chat]');
                  if (deepChatElement) {
                    deepChatElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  } else {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }
                }, 100);
              }
            }}
            variant="outline"
            className="border-border hover:bg-accent text-foreground text-xs"
          >
            {t('analysis.actions.deepChat', {}, '深度对话')}
          </Button>

          <Button
            onClick={exportToExcel}
            disabled={isExportingExcel}
            variant="outline"
            className="border-border hover:bg-accent text-foreground text-xs disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isExportingExcel ? (
              <>
                <Loader2 size={14} className="mr-1 animate-spin" />
                {t('analysis.actions.exporting', {}, '导出中...')}
              </>
            ) : (
              t('analysis.actions.exportExcel', {}, '导出Excel')
            )}
          </Button>

          <Button
            onClick={resetAnalysis}
            variant="outline"
            className="border-border hover:bg-accent text-foreground text-xs"
          >
            {t('analysis.actions.reanalyze', {}, '重新分析')}
          </Button>
        </div>

        {/* 深度对话框 */}
        {showDeepChat && (
          <Card className="bg-card border-border p-6 mt-4 card-elevated" data-deep-chat>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-foreground flex items-center">
                <MessageCircle size={20} className="text-primary mr-2" />
                {t('analysis.actions.deepChat', {}, '深度对话')}
              </h3>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowDeepChat(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X size={16} />
              </Button>
            </div>

            <div className="space-y-4">
              {/* 对话历史区域 */}
              <div className="bg-muted rounded-lg p-4 min-h-[200px] max-h-[400px] overflow-y-auto">
                {chatMessages.length === 0 ? (
                  <div className="text-muted-foreground text-sm text-center py-8">
                    <div className="mb-3">{t('analysis.chat.introTitle', {}, '🤖 我是大师级TikTok内容运营AI助手')}</div>
                    <div className="text-xs">{t('analysis.chat.introDesc', {}, '基于您的视频分析结果，我可以为您提供：')}</div>
                    <div className="text-xs mt-2 space-y-1">
                      <div>• {t('analysis.chat.introPoint.contentStrategy', {}, '深度内容策略建议')}</div>
                      <div>• {t('analysis.chat.introPoint.audienceInsight', {}, '精准用户画像分析')}</div>
                      <div>• {t('analysis.chat.introPoint.optimizationPlan', {}, '专业运营优化方案')}</div>
                    </div>
                    <div className="text-xs mt-3 opacity-70">{t('analysis.chat.prompt', {}, '请输入您的问题开始对话...')}</div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {chatMessages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] p-3 rounded-lg text-sm ${message.type === 'user'
                            ? 'bg-primary text-primary-foreground ml-4'
                            : 'bg-secondary text-secondary-foreground mr-4'
                            }`}
                        >
                          {message.type === 'ai' && (
                            <div className="flex items-center gap-2 mb-2 text-xs opacity-70">
                              <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                              {t('analysis.chat.assistantName', {}, 'TikTok运营大师')}
                            </div>
                          )}
                          <div className="text-sm overflow-hidden">
                            <ReactMarkdown 
                              className="prose prose-sm max-w-none dark:prose-invert prose-p:leading-relaxed prose-pre:p-0 break-words"
                              components={{
                                a: ({ node, ...props }) => (
                                  <a {...props} target="_blank" rel="noopener noreferrer" className="text-blue-500 hover:underline" />
                                ),
                                code: ({ node, ...props }) => (
                                  <code {...props} className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono" />
                                )
                              }}
                            >
                              {message.content}
                            </ReactMarkdown>
                          </div>
                          <div className="text-xs opacity-50 mt-2">
                            {new Date(message.timestamp).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>
                    ))}
                    {isSendingMessage && (
                      <div className="flex justify-start">
                        <div className="max-w-[80%] p-3 rounded-lg text-sm bg-secondary text-secondary-foreground mr-4">
                          <div className="flex items-center gap-2 mb-2 text-xs opacity-70">
                            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                            {t('analysis.chat.assistantName', {}, 'TikTok运营大师')}
                          </div>
                          <div className="flex items-center gap-2">
                            <Loader2 size={14} className="animate-spin" />
                            {t('analysis.chat.processing', {}, '正在分析您的问题...')}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* 输入区域 */}
              <div className="flex gap-2">
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      sendChatMessage();
                    }
                  }}
                  placeholder={analysisResult ? t('analysis.placeholder.question') : t('analysis.placeholder.questionAfterAnalysis')}
                  disabled={!analysisResult || isSendingMessage}
                  className="flex-1 bg-muted/30 border-border/50 text-foreground placeholder:text-muted-foreground disabled:opacity-50"
                />
                <Button
                  onClick={sendChatMessage}
                  disabled={!chatInput.trim() || !analysisResult || isSendingMessage}
                  className="gradient-bg text-white px-6 hover:opacity-90 disabled:opacity-50"
                >
                  {isSendingMessage ? (
                    <>
                      <Loader2 size={14} className="mr-1 animate-spin" />
                      {t('analysis.chat.sending', {}, '发送中...')}
                    </>
                  ) : (
                    t('analysis.chat.send', {}, '发送')
                  )}
                </Button>
              </div>

              {/* 快捷提问建议 */}
              {!isSendingMessage && analysisResult && (
                <div className="flex flex-wrap gap-2 mt-2">
                  <div className="text-xs text-muted-foreground mb-1 w-full">{t('analysis.chat.quickTips', {}, '💡 快捷提问：')}</div>
                  {quickChatQuestions.map((question, index) => (
                    <Button
                      key={index}
                      variant="outline"
                      size="sm"
                      onClick={() => setChatInput(question)}
                      className="text-xs py-1 px-2 h-auto border-dashed hover:border-solid"
                    >
                      {question}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </Card>
        )}

        {/* 视频片段播放弹窗 */}
        <VideoSegmentDialog
          segment={selectedSegment}
          onClose={() => setSelectedSegment(null)}
          autoPlay={true}
          videoUrl={currentVideoInfo?.url}
        />

        {/* 片段生成进度显示 */}
        {isGeneratingSegments && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4">
              <div className="text-center space-y-4">
                <div className="text-lg font-semibold text-gray-900">{t('analysis.processing.title')}</div>
                <div className="text-sm text-gray-600">
                  {t('analysis.processing.wait')}
                </div>
                <Progress value={segmentGenerationProgress} className="w-full" />
                <div className="text-xs text-gray-500">
                  {t('analysis.processing.progress', { progress: Math.round(segmentGenerationProgress) })}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
};
