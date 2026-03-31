import { useState, useCallback, useRef, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams, useLocation, Link } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/contexts/AuthContext';
import { useBilling } from '@/contexts/BillingContext';
import { useToast } from '@/hooks/use-toast';
import {
  Search, FileText, MessageCircle, ShieldAlert, Loader2, Send, Copy, Check,
  Settings, Download, Library, Upload, FileDown, Package, RefreshCw, Replace,
  Play, Trash, X, Eye, Heart, Share2, Video, Lightbulb, TrendingUp,
  CheckCircle2, Target, Users, BookOpen, BarChart3, Zap,
  Pen, Save, RotateCcw, Wand2, ChevronDown, Compass, LayoutTemplate, Music, Volume2,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { analyzeVideoByUrl, analyzeVideoByFile, type VideoAnalysisResult, type AnalysisMode, type AnalysisConfig, DEFAULT_ANALYSIS_CONFIG } from '@/services/videoAnalyzerService';
import { resourceLibraryService } from '@/services/resourceLibraryService';
import { refreshVideoPlayUrl, fetchEnhancedVideoData } from '@/services/aiProxyClient';
import { generateScript, formatScriptAsText, productResourceToInfo, getRecommendedFramework, getSupportedCategories, CATEGORY_STRATEGIES, matchCategoryKey, type ProductInfo, type ScriptGenerationResult, type ScriptMode } from '@/services/scriptGeneratorService';
import { sendDeepChat, type ChatMessage, type DeepChatContext } from '@/services/deepChatService';
import { checkBannedWords, checkVideoViolation, applyReplacements, type BannedWordsResult, type ViolationInputType } from '@/services/bannedWordsService';
import { type PlatformRuleSet } from '@/constants/violationPrompts';
import { SEVERITY_THEMES } from '@/constants/violationPrompts';
import { exportAnalysisToExcel, exportScriptToExcel } from '@/services/excelExportService';
import { CREDITS_MAP, type CreditEvent } from '@/config/credits';
import { ProductPickerDialog } from '@/components/ProductPickerDialog';
import { ScriptPickerDialog } from '@/components/ScriptPickerDialog';
import { AnalysisConfigDialog, loadSavedAnalysisConfig } from '@/components/AnalysisConfigDialog';
import { ScoreRing, StatCard, InsightBlock, SceneCard } from '@/components/results';
import { audioExtractor } from '@/services/audioExtractorService';
import { TikTokPreview } from '@/components/TikTokPreview';
import { analytics } from '@/services/analyticsService';
import { useIsMobile } from '@/hooks/use-mobile';
import {
  EngagementCalculator, BannedWordsBasicChecker, HashtagGenerator,
  BestTimeToPost, UsernameGenerator, CharacterCounter,
  BackgroundRemover, WatermarkRemover, ImageCompressor,
  VideoToGif, ThumbnailMaker, ColorPaletteGenerator,
  UtmBuilder, ScriptTimer,
} from '@/pages/free-tools';

/* ────────── Operation hints per tool ────────── */
const TOOL_HINTS: Record<string, string> = {
  'video-analyzer': 'Paste a TikTok video URL or upload a video file to get started',
  'script-generator': 'Fill in your product details or pick from library and generate a script',
  'deep-chat': 'Ask any content strategy question below',
  'video-download': 'Save TikTok videos without watermark — up to 5 videos per day, completely free',
  'audio-extract': 'Extract audio from any TikTok video as a WAV file — unlimited and always free',
  'banned-words': 'Paste your text or video URL to scan for restricted content',
  'engagement-calculator': 'Calculate your TikTok engagement rate and compare with industry benchmarks',
  'banned-words-basic': 'Quick check if a word or phrase is restricted on TikTok',
  'hashtag-generator': 'Get optimized hashtag combinations for your TikTok niche',
  'best-time-to-post': 'Find the best times to post on TikTok based on your niche',
  'username-generator': 'Generate creative and available TikTok username ideas',
  'character-counter': 'Count characters for TikTok captions, bios, and comments',
  'background-remover': 'Remove image backgrounds — perfect for TikTok Shop product photos',
  'watermark-remover': 'Remove watermarks from images using smart pixel interpolation',
  'image-compressor': 'Compress images while maintaining quality — supports batch processing',
  'video-to-gif': 'Extract frames from video clips to create animated previews',
  'thumbnail-maker': 'Create eye-catching thumbnails for TikTok, YouTube, and Instagram',
  'color-palette': 'Extract color palettes from images and generate harmonious color schemes',
  'utm-builder': 'Build trackable URLs with UTM parameters for TikTok campaigns',
  'script-timer': 'Estimate video duration from your script — supports English and Chinese',
};

/* ────────── Tab config ────────── */
/* Featured Tool sidebar tabs — 4 buttons, no gap */
const FEATURED_TABS = [
  { key: 'video-analyzer', label: 'Analysis', icon: Search },
  { key: 'script-generator', label: 'Scripts', icon: FileText },
  { key: 'banned-words', label: 'Checks', icon: ShieldAlert },
  { key: 'library', label: 'Library', icon: Library },
] as const;

/* Free Tool sidebar tabs */
const FREE_TABS = [
  { key: 'video-download', label: 'Video Download', icon: Download },
  { key: 'audio-extract', label: 'Audio Extract', icon: Volume2 },
  { key: 'engagement-calculator', label: 'Engagement Calc', icon: TrendingUp },
  { key: 'banned-words-basic', label: 'Word Checker', icon: ShieldAlert },
  { key: 'hashtag-generator', label: 'Hashtag Gen', icon: Compass },
  { key: 'best-time-to-post', label: 'Best Time', icon: BarChart3 },
  { key: 'username-generator', label: 'Username Gen', icon: Users },
  { key: 'character-counter', label: 'Char Counter', icon: FileText },
  { key: 'background-remover', label: 'BG Remover', icon: Wand2 },
  { key: 'watermark-remover', label: 'Watermark', icon: Trash },
  { key: 'image-compressor', label: 'Compressor', icon: Zap },
  { key: 'video-to-gif', label: 'Video→GIF', icon: Play },
  { key: 'thumbnail-maker', label: 'Thumbnail', icon: Eye },
  { key: 'color-palette', label: 'Colors', icon: Lightbulb },
  { key: 'utm-builder', label: 'UTM Builder', icon: Target },
  { key: 'script-timer', label: 'Script Timer', icon: Pen },
] as const;

/* All tabs combined for type inference and panel mapping */
const TABS = [...FEATURED_TABS, ...FREE_TABS, { key: 'settings', label: 'Settings', icon: Settings }] as const;

type TabKey = (typeof TABS)[number]['key'];

const FREE_TOOL_KEYS = new Set(FREE_TABS.map(t => t.key));

/* ────────── Video Analyzer ────────── */
const VideoAnalyzerPanel = () => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VideoAnalysisResult | null>(null);
  const [error, setError] = useState('');
  const [analysisMode, setAnalysisMode] = useState<AnalysisMode>('standard');
  const [analysisConfig, setAnalysisConfig] = useState<AnalysisConfig>(loadSavedAnalysisConfig);
  const [configOpen, setConfigOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [inputMode, setInputMode] = useState<'url' | 'file'>('url');
  const { toast } = useToast();
  const { ensureCredits, refreshBalance } = useBilling();
  const { isAuthenticated, setShowLoginModal } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [notes, setNotes] = useState('');

  const [searchParams] = useSearchParams();
  const historyVideoId = searchParams.get('videoId');

  // Load historical analysis from library when videoId is present
  useEffect(() => {
    if (!historyVideoId || result) return;
    (async () => {
      try {
        setLoading(true);
        // Step 1: Find analysis records for this videoId
        const analysisList = await resourceLibraryService.getVideoAnalysisList({ videoId: historyVideoId, pageSize: 1 });
        const latestAnalysis = analysisList?.records?.[0];
        if (!latestAnalysis?.id) {
          console.warn('[VideoAnalyzer] No analysis found for videoId:', historyVideoId);
          return;
        }
        // Step 2: Get full analysis detail using analysisId
        const detail = await resourceLibraryService.getVideoAnalysisDetail(latestAnalysis.id);
        if (detail) {
          const mapped: VideoAnalysisResult = {
            videoOverview: {
              title: detail.videoOverview?.title || detail.videoInfo?.videoTitle || '',
              contentTags: detail.videoOverview?.contentTags || (detail.contentTags ? detail.contentTags.split(',') : []),
              contentSummary: detail.videoOverview?.contentSummary || detail.contentSummary || '',
              contentFormat: detail.videoOverview?.contentFormat || '',
              narrativeFramework: detail.videoOverview?.narrativeFramework || detail.narrativeFramework || '',
              coreHotspots: detail.videoOverview?.coreHotspots || detail.coreExplosivePoint || '',
              popularFactors: detail.videoOverview?.popularFactors || detail.hotFactors || '',
              performance: detail.videoOverview?.performance || {
                views: String(detail.videoInfo?.viewCount || 0),
                likes: String(detail.videoInfo?.likeCount || 0),
                comments: String(detail.videoInfo?.commentCount || 0),
                shares: String(detail.videoInfo?.shareCount || 0),
              },
            },
            sceneBreakdown: detail.sceneBreakdown || detail.sceneBreakdowns || [],
            videoSuggestions: detail.videoSuggestions || {
              strengths: detail.videoHighlights ? JSON.parse(detail.videoHighlights) : [],
              productHighlights: detail.productSellingPoints ? JSON.parse(detail.productSellingPoints) : [],
              optimizationAdvice: detail.optimizationSuggestions ? JSON.parse(detail.optimizationSuggestions) : [],
            },
            deepInsights: detail.deepInsights,
            videoPlayUrl: detail.videoPlayUrl || detail.videoInfo?.videoUrl || '',
            videoDuration: detail.videoDuration || detail.videoInfo?.duration || 0,
            shareUrl: detail.shareUrl || detail.videoInfo?.videoUrl || '',
          };
          setResult(mapped);
          setUrl(detail.videoInfo?.videoUrl || '');
        }
      } catch (err) {
        console.warn('[VideoAnalyzer] Failed to load history analysis:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, [historyVideoId]);

  /** Refresh expired TikTok CDN URL via TikHub (uses 24h server cache — free) */
  const handleRefreshVideoUrl = useCallback(async (): Promise<string> => {
    const shareUrl = result?.shareUrl;
    if (!shareUrl) return '';
    const newUrl = await refreshVideoPlayUrl(shareUrl);
    if (newUrl && result) {
      setResult({ ...result, videoPlayUrl: newUrl });
    }
    return newUrl;
  }, [result]);
  const [editingNotes, setEditingNotes] = useState(false);
  const [showInlineChat, setShowInlineChat] = useState(false);
  const [inlineChatMessages, setInlineChatMessages] = useState<ChatMessage[]>([]);
  const [inlineChatInput, setInlineChatInput] = useState('');
  const [inlineChatLoading, setInlineChatLoading] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState(0);

  const playSegment = (start: number, end: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = start;
    videoRef.current.play();
    const checkTime = () => {
      if (videoRef.current && videoRef.current.currentTime >= end) {
        videoRef.current.pause();
        videoRef.current.removeEventListener('timeupdate', checkTime);
      }
    };
    videoRef.current.addEventListener('timeupdate', checkTime);
  };

  const copySceneText = (scene: VideoAnalysisResult['sceneBreakdown'][0]) => {
    const text = `[${scene.timeRange}]\nScene: ${scene.sceneDescription}\nAction: ${scene.characterActions || ''}\nDialogue: ${scene.originalDialogue || ''}\nTips: ${scene.productionTips || ''}`;
    navigator.clipboard.writeText(text);
    toast({ title: 'Scene copied' });
  };

  const analyze = useCallback(async () => {
    if (!isAuthenticated) { setShowLoginModal(true); return; }
    const event: CreditEvent = analysisMode === 'deep' ? 'VIDEO_ANALYSIS_DEEP' : 'VIDEO_ANALYSIS';
    if (!ensureCredits(event )) return;

    setLoading(true);
    setError('');
    setResult(null);
    try {
      let data: VideoAnalysisResult;
      if (inputMode === 'file' && uploadFile) {
        data = await analyzeVideoByFile(uploadFile, 'en-US', analysisMode, analysisConfig);
      } else if (inputMode === 'url' && url.trim()) {
        data = await analyzeVideoByUrl(url.trim(), 'en-US', analysisMode, analysisConfig);
      } else {
        toast({ title: 'Please provide a video URL or upload a file', variant: 'destructive' });
        setLoading(false);
        return;
      }
      await refreshBalance(true);
      setResult(data);
      analytics.analysisComplete(data.videoDuration || 0, analysisMode, inputMode === 'url' ? 'url' : 'file');
      try {
        localStorage.setItem('creatop_last_analysis', JSON.stringify({ shareUrl: url.trim(), result: data }));
      } catch (e) { console.warn("Could not save analysis to local storage", e); }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Analysis failed';
      setError(msg);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [url, uploadFile, inputMode, analysisMode, analysisConfig, toast, ensureCredits, refreshBalance]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 100 * 1024 * 1024) {
        toast({ title: 'File too large', description: 'Maximum size is 100MB', variant: 'destructive' });
        return;
      }
      setUploadFile(file);
      setInputMode('file');
    }
  };

  const handleExportExcel = async () => {
    if (result) await exportAnalysisToExcel(result);
  };

  const handleOneClickScript = async () => {
    if (!result) return;
    if (!ensureCredits('SCRIPT_GENERATION')) return;
    sessionStorage.setItem('creatop_script_from_analysis', JSON.stringify({
      videoInfo: { title: result.videoOverview?.title, url: url, duration: result.videoDuration },
      analysisResult: result,
    }));
    window.dispatchEvent(new CustomEvent('creatop-tab-change', { detail: 'script-generator' }));
  };

  const handleReanalyze = () => {
    setResult(null); setError(''); setUrl(''); setUploadFile(null);
    setInputMode('url'); setNotes(''); setEditingNotes(false);
    setShowInlineChat(false); setInlineChatMessages([]);
    localStorage.removeItem('creatop_last_analysis');
  };

  const sendInlineChat = async () => {
    const q = inlineChatInput.trim();
    if (!q || inlineChatLoading || !result) return;
    if (!ensureCredits('DEEP_CHAT')) return;
    const userMsg: ChatMessage = { id: `u-${Date.now()}`, type: 'user', content: q, timestamp: Date.now() };
    setInlineChatMessages(prev => [...prev, userMsg]);
    setInlineChatInput('');
    setInlineChatLoading(true);
    try {
      const ctx: DeepChatContext = { videoTitle: result.videoOverview?.title, videoSummary: result.videoOverview?.contentSummary, analysisResult: result as any };
      const reply = await sendDeepChat(q, [...inlineChatMessages, userMsg], ctx);
      await refreshBalance(true);
      setInlineChatMessages(prev => [...prev, { id: `a-${Date.now()}`, type: 'ai', content: reply, timestamp: Date.now() }]);
    } catch (err) {
      setInlineChatMessages(prev => [...prev, { id: `e-${Date.now()}`, type: 'ai', content: `Error: ${err instanceof Error ? err.message : 'Failed'}`, timestamp: Date.now() }]);
    } finally { setInlineChatLoading(false); }
  };

  // Simulate progress during loading
  useEffect(() => {
    if (!loading) { setAnalysisProgress(0); return; }
    setAnalysisProgress(5);
    const timer = setInterval(() => {
      setAnalysisProgress(prev => prev >= 90 ? 90 : prev + Math.random() * 8);
    }, 2000);
    return () => clearInterval(timer);
  }, [loading]);

  return (
    <div className="space-y-2.5">
      {/* ── Composer card: input + compact toolbar ── */}
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">

        {/* Input area */}
        {inputMode === 'url' ? (
          <div className="relative px-4 pt-3.5 pb-2">
            <input
              placeholder="Paste any TikTok video URL..."
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && analyze()}
              className="w-full bg-transparent border-0 outline-none text-sm text-foreground placeholder:text-muted-foreground/50 pr-6"
            />
            {url && (
              <button onClick={() => setUrl('')}
                className="btn-press absolute right-4 top-3.5 text-muted-foreground/40 hover:text-muted-foreground transition-colors"
              ><X className="h-3.5 w-3.5" /></button>
            )}
          </div>
        ) : (
          <div
            className="mx-3 mt-3 mb-2 border border-dashed border-border/60 rounded-xl py-4 text-center cursor-pointer hover:border-primary/40 hover:bg-muted/20 active:scale-[0.99] transition-all duration-150"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); e.stopPropagation(); }}
            onDrop={e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) { setUploadFile(f); setInputMode('file'); } }}
          >
            {uploadFile ? (
              <div className="flex items-center justify-center gap-2">
                <FileText className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium">{uploadFile.name}</span>
                <span className="text-xs text-muted-foreground/70">({(uploadFile.size / 1024 / 1024).toFixed(1)}MB)</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-0.5">
                <Upload className="h-5 w-5 text-muted-foreground/40 mb-1" />
                <p className="text-xs text-muted-foreground">Drop video or click to browse</p>
                <p className="text-[10px] text-muted-foreground/50">MP4 · MOV · WebM · max 100MB</p>
              </div>
            )}
          </div>
        )}
        <input ref={fileInputRef} type="file" accept="video/mp4,video/quicktime,video/webm,video/x-matroska" className="hidden" onChange={handleFileChange} />

        {/* ── Compact toolbar ── */}
        <div className="flex items-center gap-1.5 px-3 py-2 border-t border-border/30">
          {/* URL / File mode */}
          <div className="flex rounded-lg bg-muted/50 p-0.5 gap-px">
            <button onClick={() => setInputMode('url')}
              className={`btn-press flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-all duration-100 ${inputMode === 'url' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            ><Search className="h-3 w-3" />URL</button>
            <button onClick={() => { setInputMode('file'); fileInputRef.current?.click(); }}
              className={`btn-press flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-all duration-100 ${inputMode === 'file' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            ><Upload className="h-3 w-3" />File</button>
          </div>

          <div className="h-3 w-px bg-border/60 mx-0.5" />

          {/* Standard / Deep */}
          <div className="flex rounded-lg bg-muted/50 p-0.5 gap-px">
            {([
              { mode: 'standard' as const, label: 'Std', cr: CREDITS_MAP.VIDEO_ANALYSIS },
              { mode: 'deep' as const, label: 'Deep', cr: CREDITS_MAP.VIDEO_ANALYSIS_DEEP },
            ]).map(({ mode, label, cr }) => (
              <button key={mode} onClick={() => setAnalysisMode(mode)}
                className={`btn-press flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-all duration-100 ${analysisMode === mode ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="flex-1" />

          <button onClick={() => setConfigOpen(true)}
            className="btn-press h-6 w-6 flex items-center justify-center rounded-md text-muted-foreground/50 hover:text-muted-foreground hover:bg-muted/60 transition-colors"
            title="Analysis Config"
          ><Settings className="h-3.5 w-3.5" /></button>
        </div>
      </div>

      {/* ── Analyze CTA — lives outside card for visual hierarchy ── */}
      <button
        onClick={analyze}
        disabled={loading || (inputMode === 'url' ? !url.trim() : !uploadFile)}
        className={`btn-press btn-shine w-full h-11 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-150 ${
          loading || (inputMode === 'url' ? !url.trim() : !uploadFile)
            ? 'bg-muted/50 text-muted-foreground/50 cursor-not-allowed'
            : 'bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:shadow-primary/35 hover:brightness-105'
        }`}
      >
        {loading
          ? <><Loader2 className="h-4 w-4 animate-spin" /><span>Analyzing...</span></>
          : <><Search className="h-4 w-4" /><span>Analyze Video</span></>
        }
      </button>

      {error && <p className="text-sm text-destructive px-1">{error}</p>}

      {loading && (
        <div className="space-y-5">
          {/* Step feedback card — redesigned */}
          <div className="rounded-2xl bg-gradient-to-br from-primary/8 via-primary/5 to-transparent border border-primary/20 p-5 space-y-4">
            {/* Header */}
            <div className="flex items-center gap-3">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/15">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground text-sm leading-snug">
                  {analysisProgress < 15 ? 'Scanning your video link...' :
                   analysisProgress < 30 ? 'AI is watching every frame...' :
                   analysisProgress < 55 ? 'AI is spotting patterns & hooks...' :
                   analysisProgress < 75 ? 'AI is thinking deeply...' :
                   analysisProgress < 90 ? 'Writing your report...' : 'Almost there...'}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {analysisProgress < 15 ? 'Fetching video metadata' :
                   analysisProgress < 30 ? 'Processing video content' :
                   analysisProgress < 55 ? 'Analyzing engagement triggers' :
                   analysisProgress < 75 ? 'Extracting deep insights' :
                   analysisProgress < 90 ? 'Structuring your report' : (analysisMode === 'deep' ? 'Deep mode · almost done' : 'Standard mode · almost done')}
                </p>
              </div>
              <span className="text-sm font-bold text-primary shrink-0">{Math.round(analysisProgress)}%</span>
            </div>
            {/* Gradient progress bar */}
            <div className="h-2 w-full rounded-full bg-primary/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-700 ease-out"
                style={{ width: `${analysisProgress}%` }}
              />
            </div>
            {/* Step dots */}
            <div className="flex items-center justify-between px-1">
              {[
                { label: 'Scan', threshold: 0 },
                { label: 'Watch', threshold: 15 },
                { label: 'Patterns', threshold: 30 },
                { label: 'Insights', threshold: 55 },
                { label: 'Report', threshold: 75 },
              ].map((step, i) => (
                <div key={i} className="flex flex-col items-center gap-1">
                  <div className={`h-1.5 w-1.5 rounded-full transition-all duration-500 ${analysisProgress > step.threshold ? 'bg-primary scale-125' : 'bg-primary/20'}`} />
                  <span className={`text-[9px] font-medium hidden sm:block transition-colors ${analysisProgress > step.threshold ? 'text-primary' : 'text-muted-foreground/50'}`}>{step.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Skeleton preview */}
          <div className="space-y-4 animate-pulse">
            <div className="rounded-2xl border border-border/40 bg-card p-6 space-y-4">
              <div className="h-6 bg-muted rounded-lg w-2/3" />
              <div className="grid grid-cols-2 gap-2.5">
                {[1,2,3,4].map(i => <div key={i} className="h-14 bg-muted rounded-xl" />)}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="h-12 bg-muted rounded-xl" />
                <div className="h-12 bg-muted rounded-xl" />
              </div>
              <div className="h-20 bg-muted rounded-xl" />
              <div className="h-20 bg-muted rounded-xl" />
              <div className="h-20 bg-muted rounded-xl" />
            </div>
            <div className="rounded-2xl border border-border/40 bg-card p-6 space-y-3">
              <div className="h-4 bg-muted rounded w-1/4" />
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {[1,2,3].map(i => <div key={i} className="h-24 bg-muted rounded-xl" />)}
              </div>
            </div>
            <div className="h-4 bg-muted rounded w-1/5" />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
              {[1,2,3].map(i => <div key={i} className="h-36 bg-muted rounded-xl" />)}
            </div>
          </div>
        </div>
      )}

      {result && result.videoOverview && (
        <div className="space-y-6">
          {/* Header bar */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-primary/10 p-2.5"><Video className="h-5 w-5 text-primary" /></div>
              <div>
                <h3 className="text-base font-bold text-foreground">Analysis Complete</h3>
                <p className="text-xs text-muted-foreground">{analysisMode === 'deep' ? 'Deep Analysis' : 'Standard'} {result.videoDuration ? `· ${result.videoDuration}s` : ''}</p>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={handleExportExcel} className="rounded-xl">
              <FileDown className="h-3.5 w-3.5 mr-1.5" /> Export
            </Button>
          </div>

          {/* ===== VIDEO OVERVIEW — full-width card (matches extension layout) ===== */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6 lg:p-8 space-y-5">
            <h3 className="text-xl font-bold text-foreground">{result.videoOverview?.title || 'Video Analysis'}</h3>

            {/* Performance Metrics — 2×2 grid */}
            {result.videoOverview.performance && (
              <div className="rounded-xl border border-border/40 bg-muted/20 px-4 py-3">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block mb-2">Data Performance</span>
                <div className="grid grid-cols-4 gap-2">
                  <div className="rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50/60 dark:bg-blue-950/20 px-2 py-1.5 text-center">
                    <div className="text-sm font-bold text-blue-600 truncate">{result.videoOverview.performance.views}</div>
                    <div className="text-[9px] text-blue-500/70 mt-0.5">Views</div>
                  </div>
                  <div className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50/60 dark:bg-red-950/20 px-2 py-1.5 text-center">
                    <div className="text-sm font-bold text-red-500 truncate">{result.videoOverview.performance.likes}</div>
                    <div className="text-[9px] text-red-400/70 mt-0.5">Likes</div>
                  </div>
                  <div className="rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/20 px-2 py-1.5 text-center">
                    <div className="text-sm font-bold text-emerald-600 truncate">{result.videoOverview.performance.comments}</div>
                    <div className="text-[9px] text-emerald-500/70 mt-0.5">Comments</div>
                  </div>
                  <div className="rounded-lg border border-purple-200 dark:border-purple-800 bg-purple-50/60 dark:bg-purple-950/20 px-2 py-1.5 text-center">
                    <div className="text-sm font-bold text-purple-600 truncate">{result.videoOverview.performance.shares}</div>
                    <div className="text-[9px] text-purple-500/70 mt-0.5">Shares</div>
                  </div>
                </div>
              </div>
            )}

            {/* Core Analysis header + tags */}
            <div className="flex items-center justify-between">
              <span className="text-base font-bold text-foreground">Core Analysis</span>
              <div className="flex flex-wrap gap-1.5">
                {result.videoOverview.contentTags.map((tag, i) => (
                  <Badge key={i} variant="outline" className="text-[11px] rounded-full border-primary/40 text-primary font-medium">{tag}</Badge>
                ))}
              </div>
            </div>

            {/* Content Format + Narrative Framework — side-by-side */}
            {(result.videoOverview.contentFormat || result.videoOverview.narrativeFramework) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {result.videoOverview.contentFormat && (
                  <div className="rounded-xl bg-amber-50/50 dark:bg-amber-950/10 border border-amber-200/40 dark:border-amber-800/30 px-5 py-3">
                    <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider block mb-1">Content Format</span>
                    <span className="text-sm font-semibold text-foreground">{result.videoOverview.contentFormat}</span>
                  </div>
                )}
                {result.videoOverview.narrativeFramework && (
                  <div className="rounded-xl bg-violet-50/50 dark:bg-violet-950/10 border border-violet-200/40 dark:border-violet-800/30 px-5 py-3">
                    <span className="text-[10px] font-bold text-violet-600 uppercase tracking-wider block mb-1">Narrative Framework</span>
                    <span className="text-sm font-semibold text-foreground">{result.videoOverview.narrativeFramework}</span>
                  </div>
                )}
              </div>
            )}

            {/* Key Highlights */}
            <div className="rounded-xl bg-amber-50/40 dark:bg-amber-950/10 border border-amber-200/30 dark:border-amber-800/20 p-5">
              <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider block mb-2">Key Highlights</span>
              <p className="text-sm text-foreground/85 leading-relaxed">{result.videoOverview.coreHotspots}</p>
            </div>

            {/* Popular Factors */}
            <div className="rounded-xl bg-blue-50/40 dark:bg-blue-950/10 border border-blue-200/30 dark:border-blue-800/20 p-5">
              <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider block mb-2">Popular Factors</span>
              <p className="text-sm text-foreground/85 leading-relaxed">{result.videoOverview.popularFactors}</p>
            </div>

            {/* Hook Analysis */}
            {result.videoOverview.hookAnalysis && (
              <div className="rounded-xl bg-teal-50/40 dark:bg-teal-950/10 border border-teal-200/30 dark:border-teal-800/20 p-5">
                <div className="flex items-center gap-1.5 mb-2">
                  <Zap className="h-3.5 w-3.5 text-teal-600" />
                  <span className="text-[10px] font-bold text-teal-600 uppercase tracking-wider">Hook Analysis</span>
                </div>
                <p className="text-sm text-foreground/85 leading-relaxed">{result.videoOverview.hookAnalysis}</p>
              </div>
            )}
          </div>

          {/* ===== FULL-WIDTH SECTIONS BELOW ===== */}

          {/* Video Suggestions — three-column on PC */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6 space-y-5">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-emerald-500/10 p-1.5"><Lightbulb className="h-4 w-4 text-emerald-600" /></div>
              <h3 className="text-base font-bold text-foreground">Video Suggestions</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
              {/* Key Highlights — green */}
              {result.videoSuggestions.strengths.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider">Key Highlights</span>
                  {result.videoSuggestions.strengths.map((s, i) => (
                    <div key={i} className="flex items-center gap-2.5 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/15 border border-emerald-200/30 px-4 py-3">
                      <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-sm text-foreground">{s}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Product Selling Points — purple */}
              {result.videoSuggestions.productHighlights.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider">Product Selling Points</span>
                  {result.videoSuggestions.productHighlights.map((s, i) => (
                    <div key={i} className="flex items-center gap-2.5 rounded-xl bg-purple-50/60 dark:bg-purple-950/15 border border-purple-200/30 px-4 py-3">
                      <span className="h-2 w-2 rounded-full bg-purple-500 shrink-0" />
                      <span className="text-sm text-foreground">{s}</span>
                    </div>
                  ))}
                </div>
              )}

              {/* Professional Optimizations — blue */}
              {result.videoSuggestions.optimizationAdvice.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-blue-600 uppercase tracking-wider">Professional Optimizations</span>
                  {result.videoSuggestions.optimizationAdvice.map((adv, i) => (
                    <div key={i} className="rounded-xl bg-blue-50/60 dark:bg-blue-950/15 border border-blue-200/30 px-4 py-3 space-y-1">
                      <div className="flex items-start gap-2">
                        <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0 mt-1.5" />
                        <span className="text-sm font-semibold text-foreground">{adv.title}</span>
                      </div>
                      <p className="text-xs text-muted-foreground pl-4">{adv.description}: {adv.implementation}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Scene Breakdown */}
          {result.sceneBreakdown.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-primary/10 p-1.5"><BarChart3 className="h-4 w-4 text-primary" /></div>
                <h3 className="text-base font-bold text-foreground">Scene Breakdown</h3>
                <span className="text-xs text-muted-foreground">{result.sceneBreakdown.length} scenes</span>
              </div>
              <div className="space-y-4">
                {result.sceneBreakdown.map((scene, i) => (
                  <SceneCard
                    key={i}
                    variant="analysis"
                    timeRange={scene.timeRange}
                    duration={scene.duration}
                    sceneDescription={scene.sceneDescription}
                    characterActions={scene.characterActions}
                    originalDialogue={scene.originalDialogue}
                    chineseDialogue={scene.chineseDialogue}
                    subtitleText={scene.subtitleText}
                    productionTips={scene.productionTips}
                    keyFrame={scene.keyFrame}
                    hasVideo={!!result.videoPlayUrl}
                    videoUrl={result.videoPlayUrl}
                    startTime={scene.startTime}
                    endTime={scene.endTime}
                    sceneIndex={i + 1}
                    onPlay={() => playSegment(scene.startTime, scene.endTime)}
                    onCopy={() => copySceneText(scene)}
                    onRefreshUrl={result.shareUrl ? handleRefreshVideoUrl : undefined}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Deep Insights */}
          {result.deepInsights?.comprehensiveAnalysis && (
            <div className="rounded-2xl border border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 shadow-sm p-6 space-y-4">
              <div className="flex items-center gap-2">
                <div className="rounded-lg bg-primary/10 p-1.5"><BookOpen className="h-4 w-4 text-primary" /></div>
                <h3 className="text-base font-bold text-foreground">Deep Insights</h3>
              </div>
              <p className="text-sm text-foreground/85 whitespace-pre-wrap leading-relaxed">{result.deepInsights.comprehensiveAnalysis}</p>
              {result.deepInsights.competitiveAnalysis && (
                <InsightBlock icon={Target} title="Competitive Analysis" accentColor="primary">{result.deepInsights.competitiveAnalysis}</InsightBlock>
              )}
              {result.deepInsights.audiencePsychology && (
                <InsightBlock icon={Users} title="Audience Psychology" accentColor="blue">{result.deepInsights.audiencePsychology}</InsightBlock>
              )}
              {result.deepInsights.creativeMethodology && (
                <InsightBlock icon={Lightbulb} title="Creative Methodology" accentColor="emerald">{result.deepInsights.creativeMethodology}</InsightBlock>
              )}
            </div>
          )}

          {/* Video Notes */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Pen className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-bold text-foreground">Video Notes</h3>
              </div>
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => {
                if (editingNotes) {
                  localStorage.setItem(`creatop_notes_${url}`, notes);
                  toast({ title: 'Notes saved' });
                }
                setEditingNotes(!editingNotes);
              }}>
                {editingNotes ? <><Save className="h-3 w-3 mr-1" />Save</> : <><Pen className="h-3 w-3 mr-1" />Edit</>}
              </Button>
            </div>
            {editingNotes ? (
              <Textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add your notes about this video..." rows={3} className="resize-none" />
            ) : (
              <p className="text-sm text-muted-foreground rounded-lg bg-muted/30 px-3 py-2.5 min-h-[40px]">
                {notes || 'No notes yet, click edit to add notes'}
              </p>
            )}
          </div>

          {/* Bottom Action Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            <Button onClick={handleOneClickScript} className="rounded-xl h-10 bg-gradient-to-r from-purple-600 to-primary text-white font-semibold shadow-md">
              <Wand2 className="h-4 w-4 mr-1.5" />One-Click Script
            </Button>
            <Button variant="outline" className="rounded-xl h-10" onClick={() => setShowInlineChat(!showInlineChat)}>
              <MessageCircle className="h-4 w-4 mr-1.5" />Deep Chat
            </Button>
            <Button variant="outline" className="rounded-xl h-10" onClick={handleExportExcel}>
              <FileDown className="h-4 w-4 mr-1.5" />Export Excel
            </Button>
            {/* Video Download — Feature 7 */}
            {result.videoPlayUrl && (
              <Button variant="outline" className="rounded-xl h-10" onClick={() => {
                const a = document.createElement('a');
                a.href = result.videoPlayUrl!;
                a.download = `${result.videoOverview?.title || 'video'}.mp4`;
                a.target = '_blank';
                a.rel = 'noopener';
                a.click();
                analytics.videoDownload('analyzer', 'video');
                toast({ title: 'Download started' });
              }}>
                <Download className="h-4 w-4 mr-1.5" />Video
              </Button>
            )}
            {/* Audio Extract — Feature 5 */}
            {result.videoPlayUrl && (
              <Button variant="outline" className="rounded-xl h-10" onClick={async () => {
                toast({ title: 'Extracting audio...' });
                const audioResult = await audioExtractor.extractAudioFromVideoUrl(
                  result.videoPlayUrl!, `${result.videoOverview?.title || 'audio'}_${Date.now()}.wav`
                );
                if (audioResult.success && audioResult.audioBlob) {
                  audioExtractor.downloadAudioBlob(audioResult.audioBlob, audioResult.fileName!);
                  analytics.videoDownload('analyzer', 'audio');
                  toast({ title: 'Audio downloaded' });
                } else {
                  toast({ title: 'Audio extraction failed', description: audioResult.error, variant: 'destructive' });
                }
              }}>
                <Music className="h-4 w-4 mr-1.5" />Audio
              </Button>
            )}
            <Button variant="outline" className="rounded-xl h-10" onClick={handleReanalyze}>
              <RotateCcw className="h-4 w-4 mr-1.5" />Re-analyze
            </Button>
          </div>

          {/* Inline Deep Chat */}
          {showInlineChat && (
            <div className="rounded-2xl border border-primary/20 bg-card shadow-sm overflow-hidden">
              <div className="border-b border-border/40 px-4 py-2.5 flex items-center justify-between bg-primary/5">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-primary" />
                  <span className="text-sm font-bold text-foreground">Deep Chat</span>
                  <Badge variant="outline" className="text-[10px]">{CREDITS_MAP.DEEP_CHAT} CR/msg</Badge>
                </div>
                <button onClick={() => setShowInlineChat(false)} className="h-6 w-6 rounded flex items-center justify-center hover:bg-muted transition">
                  <X className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>
              <div className="max-h-[350px] overflow-y-auto px-4 py-3 space-y-2">
                {inlineChatMessages.length === 0 && (
                  <div className="text-center py-6 space-y-3">
                    <p className="text-sm font-semibold text-foreground">I'm your TikTok content strategist</p>
                    <p className="text-xs text-muted-foreground">Based on the analysis I can help with:</p>
                    <div className="text-xs text-muted-foreground space-y-1">
                      <p>· Deep content strategy insights</p>
                      <p>· Precise audience profiling</p>
                      <p>· Professional optimization recommendations</p>
                    </div>
                  </div>
                )}
                {inlineChatMessages.map(msg => (
                  <div key={msg.id} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[85%] rounded-xl px-3 py-2 text-sm ${msg.type === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                      {msg.type === 'ai' ? (
                        <div className="prose prose-sm dark:prose-invert max-w-none [&>p]:my-1 [&>ul]:my-1 [&>ol]:my-1 [&>li]:my-0.5">
                          <ReactMarkdown>{msg.content}</ReactMarkdown>
                        </div>
                      ) : (
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      )}
                      <span className="block text-[9px] opacity-50 mt-1 text-right">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
                {inlineChatLoading && (
                  <div className="flex justify-start">
                    <div className="bg-muted rounded-xl px-3 py-2 flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                      <span className="text-xs text-muted-foreground">AI Assistant</span>
                    </div>
                  </div>
                )}
              </div>
              <div className="border-t border-border/40 p-3 space-y-2">
                <div className="flex gap-2">
                  <Input placeholder="Ask about this video..." value={inlineChatInput} onChange={e => setInlineChatInput(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendInlineChat()} className="flex-1 h-9" />
                  <Button onClick={sendInlineChat} disabled={inlineChatLoading || !inlineChatInput.trim()} size="sm" className="rounded-lg px-4 shrink-0">
                    <Send className="h-3.5 w-3.5" />
                  </Button>
                </div>
                {/* Quick Prompts */}
                {inlineChatMessages.length === 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {['How can I raise this video\'s views?', 'Who is the ideal audience?', 'Any better content ideas?'].map((q) => (
                      <button key={q} onClick={() => { setInlineChatInput(q); }} className="text-[11px] text-muted-foreground border border-border/60 rounded-full px-3 py-1 hover:bg-muted/50 hover:text-foreground transition">
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <AnalysisConfigDialog open={configOpen} onClose={() => setConfigOpen(false)} onSave={setAnalysisConfig} currentConfig={analysisConfig} />
    </div>
  );
};

/* ────────── Script Generator ────────── */
const ScriptGeneratorPanel = () => {
  const [productInfo, setProductInfo] = useState<ProductInfo>({
    name: '', features: '', category: '', audience: '', notes: '', frameworkType: 'Hook-Body-CTA',
  });
  const [duration, setDuration] = useState(30);
  const [scriptMode, setScriptMode] = useState<ScriptMode>('original');
  const [referenceScript, setReferenceScript] = useState('');
  const [customFramework, setCustomFramework] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScriptGenerationResult | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [productPickerOpen, setProductPickerOpen] = useState(false);
  const [scriptPickerOpen, setScriptPickerOpen] = useState(false);
  const { toast } = useToast();
  const { ensureCredits, refreshBalance } = useBilling();
  const { isAuthenticated, setShowLoginModal } = useAuth();

  // Auto-load analysis data from One-Click Script flow
  useEffect(() => {
    const stored = sessionStorage.getItem('creatop_script_from_analysis');
    if (stored) {
      try {
        const { analysisResult } = JSON.parse(stored);
        if (analysisResult) {
          setProductInfo(prev => ({ ...prev, videoAnalysisResult: analysisResult }));
          setScriptMode('original');
          toast({ title: 'Analysis loaded — fill in product details and generate' });
        }
      } catch {}
      sessionStorage.removeItem('creatop_script_from_analysis');
    }
  }, []);

  const loadLastAnalysis = () => {
    try {
      const stored = localStorage.getItem('creatop_last_analysis');
      if (stored) {
        const { result: analysisResult } = JSON.parse(stored);
        setProductInfo(prev => ({ ...prev, videoAnalysisResult: analysisResult }));
        toast({ title: 'Loaded last analysis result' });
      } else {
        toast({ title: 'No analysis found', description: 'Analyze a video first', variant: 'destructive' });
      }
    } catch { toast({ title: 'Failed to load analysis', variant: 'destructive' }); }
  };

  const handleProductSelect = (product: any) => {
    const info = productResourceToInfo(product);
    setProductInfo(prev => ({ ...prev, ...info }));
    toast({ title: `Loaded: ${info.name}` });
  };

  const handleScriptSelect = (content: string, title: string) => {
    setReferenceScript(content);
    setScriptMode('reference');
    toast({ title: `Loaded: ${title}` });
  };

  const generate = useCallback(async () => {
    if (!isAuthenticated) { setShowLoginModal(true); return; }
    if (!productInfo.name.trim()) {
      toast({ title: 'Please enter product name', variant: 'destructive' });
      return;
    }
    if (!ensureCredits('SCRIPT_GENERATION')) return;

    const fullInfo: ProductInfo = {
      ...productInfo,
      scriptMode,
      referenceScript: scriptMode === 'reference' ? referenceScript : undefined,
      customFramework: scriptMode === 'custom' ? customFramework : undefined,
    };

    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await generateScript(fullInfo, duration);
      await refreshBalance(true);
      setResult(data);
      analytics.scriptGenerated(productInfo.category || 'unknown', productInfo.frameworkType || 'problem-solution', scriptMode, duration);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Generation failed';
      setError(msg);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [productInfo, scriptMode, referenceScript, customFramework, duration, toast, ensureCredits, refreshBalance]);

  const copyScript = useCallback(() => {
    if (!result) return;
    navigator.clipboard.writeText(formatScriptAsText(result));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [result]);

  const downloadScript = useCallback(() => {
    if (!result) return;
    const text = formatScriptAsText(result);
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${result.scriptContent.metadata.title || 'script'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [result]);

  const exportExcel = useCallback(async () => {
    if (result) await exportScriptToExcel(result);
  }, [result]);

  const update = (field: keyof ProductInfo, value: string) =>
    setProductInfo((prev) => ({ ...prev, [field]: value }));

  const durationOptions = [
    { value: 15, label: '15s' },
    { value: 30, label: '30s' },
    { value: 60, label: '60s' },
  ];

  const frameworkOptions = [
    { value: 'Hook-Body-CTA', label: 'Hook > Body > CTA' },
    { value: 'AIDA', label: 'AIDA' },
    { value: 'Problem-Agitate-Solve', label: 'PAS' },
    { value: 'Before-After-Bridge', label: 'BAB' },
  ];

  return (
    <div className="space-y-2.5">
      {/* ── Composer card ── */}
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">

        {/* Top toolbar: mode + quick actions */}
        <div className="flex items-center gap-1.5 px-3 pt-3 pb-2">
          <div className="flex rounded-lg bg-muted/50 p-0.5 gap-px flex-1">
            {([
              { mode: 'original' as ScriptMode, label: 'Original' },
              { mode: 'reference' as ScriptMode, label: 'Reference' },
              { mode: 'custom' as ScriptMode, label: 'Custom' },
            ]).map(({ mode, label }) => (
              <button key={mode} onClick={() => setScriptMode(mode)}
                className={`btn-press flex-1 py-1.5 text-[11px] font-medium rounded-md transition-all duration-100 ${scriptMode === mode ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >{label}</button>
            ))}
          </div>
          {scriptMode === 'original' && (
            <button onClick={loadLastAnalysis}
              className="btn-press flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            ><RotateCcw className="h-3 w-3" />Last</button>
          )}
          {scriptMode === 'reference' && (
            <button onClick={() => setScriptPickerOpen(true)}
              className="btn-press flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            ><Library className="h-3 w-3" />Script</button>
          )}
          <button onClick={() => setProductPickerOpen(true)}
            className="btn-press flex items-center gap-1 px-2 py-1.5 text-[11px] font-medium rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
          ><Package className="h-3 w-3" />Library</button>
        </div>

        {/* Mode-specific extra input */}
        {scriptMode === 'original' && productInfo.videoAnalysisResult && (
          <div className="px-3 pb-2">
            <p className="text-[11px] text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 px-2.5 py-1.5 rounded-lg">
              ✓ Analysis loaded: {productInfo.videoAnalysisResult?.videoOverview?.title || 'Video analysis'}
            </p>
          </div>
        )}
        {scriptMode === 'reference' && (
          <div className="px-3 pb-2">
            {referenceScript ? (
              <div className="relative rounded-xl border border-border/50 bg-muted/20 px-3 py-2.5">
                <p className="text-xs text-foreground/70 line-clamp-3 pr-6 whitespace-pre-line">{referenceScript}</p>
                <button onClick={() => setReferenceScript('')}
                  className="btn-press absolute top-2 right-2 h-5 w-5 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                ><X className="h-3 w-3" /></button>
              </div>
            ) : (
              <button onClick={() => setScriptPickerOpen(true)}
                className="btn-press w-full flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border/60 py-5 text-muted-foreground hover:border-primary/40 hover:text-primary hover:bg-primary/[0.02] transition-all duration-150"
              >
                <Library className="h-5 w-5" />
                <span className="text-xs font-medium">Pick a script from Library</span>
              </button>
            )}
          </div>
        )}
        {scriptMode === 'custom' && (
          <div className="px-3 pb-2">
            <Textarea placeholder="Describe your custom script framework..." value={customFramework} onChange={(e) => setCustomFramework(e.target.value)}
              className="border-border/50 resize-none bg-muted/20 text-sm" rows={3} />
          </div>
        )}

        <div className="border-t border-border/30" />

        {/* Form fields — compact */}
        <div className="p-3 space-y-2.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Input placeholder="Product name *" value={productInfo.name} onChange={(e) => update('name', e.target.value)} className="h-9 text-sm bg-muted/20 border-border/50" />
            <Input placeholder="Category (e.g. Beauty, Tech...)" value={productInfo.category} onChange={(e) => { update('category', e.target.value); const rec = getRecommendedFramework(e.target.value); if (rec !== productInfo.frameworkType) update('frameworkType', rec); }}
              className="h-9 text-sm bg-muted/20 border-border/50" />
          </div>
          {/* Category quick-select — single scrollable row */}
          <div className="flex gap-1 overflow-x-auto pb-0.5 scrollbar-none -mx-0.5 px-0.5">
            {getSupportedCategories().map(cat => {
              const isActive = matchCategoryKey(productInfo.category || '') === cat;
              return (
                <button key={cat} onClick={() => { update('category', cat); const rec = getRecommendedFramework(cat); if (rec !== productInfo.frameworkType) update('frameworkType', rec); }}
                  className={`btn-press shrink-0 text-[10px] px-2 py-0.5 rounded-full border transition-colors ${isActive ? 'bg-primary text-primary-foreground border-primary' : 'border-border/60 text-muted-foreground hover:bg-muted hover:text-foreground'}`}
                >{cat.charAt(0).toUpperCase() + cat.slice(1)}</button>
              );
            })}
          </div>

          <Textarea placeholder="Key features & selling points..." value={productInfo.features} onChange={(e) => update('features', e.target.value)}
            className="resize-none bg-muted/20 border-border/50 text-sm" rows={2} />

          <Collapsible>
            <CollapsibleTrigger className="text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors">+ More options</CollapsibleTrigger>
            <CollapsibleContent className="mt-2 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Target audience" value={productInfo.audience} onChange={(e) => update('audience', e.target.value)} className="h-9 text-sm bg-muted/20 border-border/50" />
                <Input placeholder="Brand name" value={productInfo.brandName || ''} onChange={(e) => update('brandName', e.target.value)} className="h-9 text-sm bg-muted/20 border-border/50" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Input placeholder="Price (e.g. $19.99)" value={productInfo.price || ''} onChange={(e) => update('price', e.target.value)} className="h-9 text-sm bg-muted/20 border-border/50" />
                <Input placeholder="Style / constraints" value={productInfo.notes} onChange={(e) => update('notes', e.target.value)} className="h-9 text-sm bg-muted/20 border-border/50" />
              </div>
            </CollapsibleContent>
          </Collapsible>
        </div>

        {/* Bottom toolbar: framework + duration */}
        <div className="flex items-center gap-2 border-t border-border/30 px-3 py-2">
          <select
            className="flex-1 h-7 rounded-lg border border-border/50 bg-muted/30 px-2 text-[11px] text-foreground focus:outline-none focus:ring-1 focus:ring-primary/40 cursor-pointer"
            value={productInfo.frameworkType}
            onChange={(e) => update('frameworkType', e.target.value)}
          >
            {frameworkOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
          <div className="h-3 w-px bg-border/60" />
          <div className="flex rounded-lg bg-muted/50 p-0.5 gap-px">
            {durationOptions.map((opt) => (
              <button key={opt.value} onClick={() => setDuration(opt.value)}
                className={`btn-press px-2.5 py-1 text-[11px] font-medium rounded-md transition-all duration-100 ${duration === opt.value ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >{opt.label}</button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Generate CTA outside card ── */}
      <button onClick={generate} disabled={loading}
        className={`btn-press btn-shine w-full h-11 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-150 ${
          loading ? 'bg-muted/50 text-muted-foreground/50 cursor-not-allowed'
            : 'bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:shadow-primary/35 hover:brightness-105'
        }`}
      >
        {loading
          ? <><Loader2 className="h-4 w-4 animate-spin" /><span>Generating...</span></>
          : <><Send className="h-4 w-4" /><span>Generate Script</span></>
        }
      </button>
      {error && <p className="text-sm font-medium text-destructive bg-destructive/10 px-3 py-2 rounded-lg border border-destructive/20">{error}</p>}

      {/* Result */}
      {result && (
        <div className="space-y-6">
          {/* Action bar */}
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-foreground">{result.scriptContent.metadata.title}</h3>
            <div className="flex gap-1.5">
              <Button variant="outline" size="sm" onClick={copyScript} className="rounded-xl h-8">
                {copied ? <Check className="h-3.5 w-3.5 mr-1 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 mr-1" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
              <Button variant="outline" size="sm" onClick={downloadScript} className="rounded-xl h-8">
                <Download className="h-3.5 w-3.5" />
              </Button>
              <Button variant="outline" size="sm" onClick={exportExcel} className="rounded-xl h-8">
                <FileDown className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Score rings */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
            <div className="flex items-center justify-center gap-8 sm:gap-12">
              <ScoreRing value={result.scriptContent.metadata.viralScore} max={10} label="Viral" color="text-primary" />
              <ScoreRing value={result.scriptContent.metadata.conversionScore} max={10} label="Conversion" color="text-emerald-500" />
              {result.scriptContent.metadata.qualityScore !== undefined && (
                <ScoreRing value={result.scriptContent.metadata.qualityScore} max={100} label="Quality" color="text-amber-500" />
              )}
            </div>
            {result.categoryOptimization.contentStrategy && (
              <p className="text-xs text-muted-foreground text-center mt-4 max-w-md mx-auto">{result.categoryOptimization.contentStrategy}</p>
            )}
          </div>

          {/* TikTok Preview — Feature 6+10 */}
          <div className="flex justify-center">
            <TikTokPreview script={result} />
          </div>

          {/* Script scenes — using SceneCard component */}
          <div className="space-y-3">
            {result.scriptContent.scenes.map((scene, i) => (
              <SceneCard
                key={i}
                variant="script"
                timeRange={scene.timeRange}
                duration={scene.duration}
                sceneType={scene.sceneType}
                visualDescription={scene.visualDescription}
                characterActions={scene.characterActions}
                originalDialogue={scene.originalDialogue}
                chineseDialogue={scene.chineseDialogue}
                visualDirection={scene.visualDirection}
                productIntegration={scene.productIntegration}
                productionNotes={scene.productionNotes}
                emotionalTone={scene.emotionalTone}
              />
            ))}
          </div>

          {/* CTA */}
          <div className="rounded-2xl bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border border-primary/20 p-5 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Zap className="h-4 w-4 text-primary" />
                <span className="text-xs font-semibold text-primary uppercase tracking-wide">CTA · {result.scriptContent.ctaDesign.timing}</span>
              </div>
              <p className="text-base font-semibold text-foreground">{result.scriptContent.ctaDesign.primary}</p>
            </div>
            <Badge variant="secondary" className="shrink-0">{result.scriptContent.ctaDesign.style}</Badge>
          </div>

          {/* Execution guidance — 2 columns */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-3">
              <h5 className="text-sm font-semibold text-foreground">Shooting & Editing</h5>
              <ul className="space-y-2">
                {result.executionGuidance.shootingTips.map((t, i) => (
                  <li key={`s-${i}`} className="text-xs text-muted-foreground flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-primary mt-1.5 shrink-0" />{t}</li>
                ))}
                {result.executionGuidance.editingAdvice.map((t, i) => (
                  <li key={`e-${i}`} className="text-xs text-muted-foreground flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />{t}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-3">
              <h5 className="text-sm font-semibold text-foreground">Publish Strategy</h5>
              <div>
                <span className="text-[10px] font-semibold text-muted-foreground uppercase">Caption</span>
                <p className="text-xs text-foreground mt-0.5">{result.executionGuidance.publishStrategy.caption}</p>
              </div>
              <div className="flex flex-wrap gap-1">
                {result.executionGuidance.publishStrategy.hashtags.map(tag => (
                  <span key={tag} className="text-[10px] font-medium text-blue-600 bg-blue-500/10 px-2 py-0.5 rounded-lg">{tag}</span>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">Best Time: {result.executionGuidance.publishStrategy.bestTime}</p>
            </div>
          </div>
        </div>
      )}

      <ProductPickerDialog open={productPickerOpen} onClose={() => setProductPickerOpen(false)} onSelect={handleProductSelect} />
      <ScriptPickerDialog open={scriptPickerOpen} onClose={() => setScriptPickerOpen(false)} onSelect={handleScriptSelect} />
    </div>
  );
};

/* ────────── Free Tools (Video Download + Audio Extract — 2 sub-pages) ────────── */
const FREE_DL_KEY = () => `creatop_free_dl_${new Date().toISOString().slice(0, 10)}`;
const FREE_DL_LIMIT = 5;

type FreeVideoData = {
  title?: string; videoPlayUrl?: string; duration?: number;
  author?: { uniqueId?: string; nickname?: string; avatar?: string };
  music?: { title?: string; author?: string };
  stats?: { views: number; likes: number; comments: number; shares: number };
};

const fmtNum = (n: number) => n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n / 1_000).toFixed(1)}K` : `${n}`;

/** Shared fetch + video card — used by both sub-pages */
const useFreeVideoFetch = () => {
  const [shareUrl, setShareUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [videoData, setVideoData] = useState<FreeVideoData | null>(null);
  const [error, setError] = useState('');

  const fetchVideo = useCallback(async () => {
    const url = shareUrl.trim();
    if (!url || loading) return;
    setLoading(true); setError(''); setVideoData(null);
    try {
      const data = await fetchEnhancedVideoData(url);
      if (!data.videoPlayUrl) throw new Error('Could not retrieve video URL. Please check the link.');
      setVideoData(data as FreeVideoData);
      analytics.toolUse('free-tools');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch video');
    } finally { setLoading(false); }
  }, [shareUrl, loading]);

  return { shareUrl, setShareUrl, loading, videoData, error, fetchVideo };
};

const VideoInfoCard = ({ videoData }: { videoData: FreeVideoData }) => (
  <div className="space-y-3">
    <div className="flex gap-3">
      {videoData.author?.avatar && (
        <img src={videoData.author.avatar} alt="" className="w-10 h-10 rounded-full object-cover shrink-0" />
      )}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-foreground line-clamp-2">{videoData.title || 'Untitled'}</p>
        <p className="text-xs text-muted-foreground mt-0.5">@{videoData.author?.uniqueId || 'unknown'}{videoData.duration ? ` · ${videoData.duration}s` : ''}</p>
      </div>
    </div>
    {videoData.stats && (
      <div className="flex gap-3 flex-wrap">
        <span className="text-xs text-muted-foreground"><Eye className="h-3 w-3 inline mr-0.5" />{fmtNum(videoData.stats.views)}</span>
        <span className="text-xs text-muted-foreground"><Heart className="h-3 w-3 inline mr-0.5" />{fmtNum(videoData.stats.likes)}</span>
        <span className="text-xs text-muted-foreground"><MessageCircle className="h-3 w-3 inline mr-0.5" />{fmtNum(videoData.stats.comments)}</span>
        <span className="text-xs text-muted-foreground"><Share2 className="h-3 w-3 inline mr-0.5" />{fmtNum(videoData.stats.shares)}</span>
      </div>
    )}
    {videoData.music?.title && (
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/30 px-3 py-1.5 rounded-lg">
        <Music className="h-3 w-3 shrink-0" />
        <span className="truncate">{videoData.music.title} — {videoData.music.author}</span>
      </div>
    )}
    {videoData.videoPlayUrl && (
      <video src={videoData.videoPlayUrl} controls className="w-full max-h-[360px] rounded-xl bg-black" />
    )}
  </div>
);

/* ── Sub-page 1: Video Download — auto-download on fetch ── */
const VideoDownloadPage = () => {
  const [shareUrl, setShareUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [downloadedInfo, setDownloadedInfo] = useState<{ title?: string; author?: string; duration?: number } | null>(null);
  const { toast } = useToast();
  const getDailyCount = () => parseInt(localStorage.getItem(FREE_DL_KEY()) || '0', 10);
  const [dailyCount, setDailyCount] = useState(getDailyCount);
  const dailyRemaining = FREE_DL_LIMIT - dailyCount;

  const handleDownload = useCallback(async () => {
    const url = shareUrl.trim();
    if (!url || loading) return;
    const count = getDailyCount();
    if (count >= FREE_DL_LIMIT) {
      toast({ title: 'Daily limit reached', description: 'Up to 5 free downloads per day. Try again tomorrow.', variant: 'destructive' });
      return;
    }
    setLoading(true); setError(''); setDownloadedInfo(null);
    try {
      const data = await fetchEnhancedVideoData(url);
      if (!data.videoPlayUrl) throw new Error('Could not retrieve video URL. Please check the link.');
      // Auto-trigger download immediately
      const a = document.createElement('a');
      a.href = data.videoPlayUrl;
      a.download = `${data.title || 'tiktok_video'}.mp4`;
      a.target = '_blank'; a.rel = 'noopener'; a.click();
      localStorage.setItem(FREE_DL_KEY(), String(count + 1));
      setDailyCount(count + 1);
      setDownloadedInfo({ title: data.title, author: data.author?.uniqueId, duration: data.duration });
      analytics.videoDownload('free-tools', 'video');
      analytics.toolUse('video-download');
      const left = FREE_DL_LIMIT - count - 1;
      toast({ title: 'Download started', description: left > 0 ? `${left} free downloads remaining today` : 'No more free downloads today' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch video');
    } finally { setLoading(false); }
  }, [shareUrl, loading, toast]);

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">
        <input
          className="w-full bg-transparent border-0 outline-none text-sm px-4 pt-4 pb-3 placeholder:text-muted-foreground/50"
          placeholder="Paste TikTok video URL..."
          value={shareUrl}
          onChange={e => { setShareUrl(e.target.value); setDownloadedInfo(null); setError(''); }}
          onKeyDown={e => e.key === 'Enter' && handleDownload()}
        />
        <div className="flex items-center gap-2 px-3 py-2 border-t border-border/30">
          <span className="text-[10px] text-muted-foreground">
            {dailyRemaining > 0 ? `${dailyRemaining} of ${FREE_DL_LIMIT} free downloads left today` : 'Daily limit reached — resets at midnight'}
          </span>
        </div>
      </div>
      <button
        onClick={handleDownload}
        disabled={loading || !shareUrl.trim() || dailyRemaining <= 0}
        className="btn-press btn-shine w-full h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {loading ? 'Downloading...' : dailyRemaining <= 0 ? 'Daily limit reached' : 'Download Video'}
      </button>
      {error && <p className="text-sm text-destructive px-1">{error}</p>}
      {downloadedInfo && (
        <Card className="p-4 space-y-2">
          <div className="flex items-center gap-2 text-emerald-600 text-sm font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> Download started successfully
          </div>
          {downloadedInfo.title && (
            <p className="text-xs text-muted-foreground line-clamp-2">{downloadedInfo.title}</p>
          )}
          {downloadedInfo.author && (
            <p className="text-xs text-muted-foreground">@{downloadedInfo.author}{downloadedInfo.duration ? ` · ${downloadedInfo.duration}s` : ''}</p>
          )}
        </Card>
      )}
    </div>
  );
};

/* ── Sub-page 2: Audio Extract — single-step, no video preview ── */
const AudioExtractPage = () => {
  const [shareUrl, setShareUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const { toast } = useToast();

  const handleExtract = useCallback(async () => {
    const url = shareUrl.trim();
    if (!url || loading) return;
    setLoading(true); setError(''); setDone(false);
    try {
      const data = await fetchEnhancedVideoData(url);
      if (!data.videoPlayUrl) throw new Error('Could not retrieve video URL. Please check the link.');
      const result = await audioExtractor.extractAudioFromVideoUrl(
        data.videoPlayUrl, `${data.title || 'audio'}_${Date.now()}.wav`
      );
      if (result.success && result.audioBlob) {
        audioExtractor.downloadAudioBlob(result.audioBlob, result.fileName!);
        analytics.videoDownload('free-tools', 'audio');
        analytics.toolUse('audio-extract');
        setDone(true);
        toast({ title: 'Audio downloaded', description: 'Your WAV file has been saved.' });
      } else {
        throw new Error(result.error || 'Audio extraction failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract audio');
    } finally { setLoading(false); }
  }, [shareUrl, loading, toast]);

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">
        <input
          className="w-full bg-transparent border-0 outline-none text-sm px-4 pt-4 pb-3 placeholder:text-muted-foreground/50"
          placeholder="Paste TikTok video URL..."
          value={shareUrl}
          onChange={e => { setShareUrl(e.target.value); setDone(false); setError(''); }}
          onKeyDown={e => e.key === 'Enter' && handleExtract()}
        />
        <div className="flex items-center gap-2 px-3 py-2 border-t border-border/30">
          <span className="text-[10px] text-muted-foreground">Unlimited · no credits needed · saves as WAV</span>
        </div>
      </div>
      <button
        onClick={handleExtract}
        disabled={loading || !shareUrl.trim()}
        className="btn-press btn-shine w-full h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
        {loading ? 'Extracting...' : 'Extract Audio'}
      </button>
      {error && <p className="text-sm text-destructive px-1">{error}</p>}
      {done && (
        <div className="flex items-center gap-2 text-emerald-600 text-sm font-medium px-1">
          <CheckCircle2 className="h-4 w-4 shrink-0" /> Audio file saved to your device
        </div>
      )}
    </div>
  );
};

/* ── FreeToolsPanel: sub-nav wrapper ── */
const FreeToolsPanel = () => {
  const [subPage, setSubPage] = useState<'video' | 'audio'>('video');

  return (
    <div className="space-y-4">
      {/* Sub-page selector */}
      <div className="flex gap-3">
        <button
          onClick={() => setSubPage('video')}
          className={`btn-press flex-1 flex flex-col items-center gap-2 rounded-2xl border p-4 text-left transition-all ${
            subPage === 'video'
              ? 'border-primary/40 bg-primary/5 shadow-sm'
              : 'border-border/50 bg-card hover:border-border hover:bg-muted/30'
          }`}
        >
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${subPage === 'video' ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'}`}>
            <Download className="h-5 w-5" />
          </div>
          <div>
            <p className={`text-sm font-semibold ${subPage === 'video' ? 'text-primary' : 'text-foreground'}`}>Video Download</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Up to 5 videos free per day</p>
          </div>
        </button>
        <button
          onClick={() => setSubPage('audio')}
          className={`btn-press flex-1 flex flex-col items-center gap-2 rounded-2xl border p-4 text-left transition-all ${
            subPage === 'audio'
              ? 'border-primary/40 bg-primary/5 shadow-sm'
              : 'border-border/50 bg-card hover:border-border hover:bg-muted/30'
          }`}
        >
          <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${subPage === 'audio' ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'}`}>
            <Volume2 className="h-5 w-5" />
          </div>
          <div>
            <p className={`text-sm font-semibold ${subPage === 'audio' ? 'text-primary' : 'text-foreground'}`}>Audio Extract</p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">Unlimited · always free</p>
          </div>
        </button>
      </div>

      {/* Sub-page content */}
      {subPage === 'video' ? <VideoDownloadPage /> : <AudioExtractPage />}
    </div>
  );
};

/* ────────── Deep Chat ────────── */
const DeepChatPanel = () => {
  const { ensureCredits, refreshBalance } = useBilling();
  const { isAuthenticated, setShowLoginModal } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [context, setContext] = useState<DeepChatContext>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('creatop_last_analysis');
      if (stored) {
        const { result } = JSON.parse(stored);
        setContext({ videoTitle: result?.videoOverview?.title, videoSummary: result?.videoOverview?.contentSummary, analysisResult: result });
      }
    } catch {}
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = useCallback(async () => {
    const q = input.trim();
    if (!q || loading) return;
    if (!isAuthenticated) { setShowLoginModal(true); return; }
    if (!ensureCredits('DEEP_CHAT')) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, type: 'user', content: q, timestamp: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const reply = await sendDeepChat(q, [...messages, userMsg], context);
      await refreshBalance(true);
      analytics.deepChatMessage(!!context?.videoTitle);
      setMessages((prev) => [...prev, { id: `a-${Date.now()}`, type: 'ai', content: reply, timestamp: Date.now() }]);
    } catch (err) {
      setMessages((prev) => [...prev, { id: `e-${Date.now()}`, type: 'ai', content: `Error: ${err instanceof Error ? err.message : 'Failed'}`, timestamp: Date.now() }]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, messages, context, ensureCredits, refreshBalance]);

  const quickPrompts = ["How can I raise this video's views?", "Who is the ideal audience for this video?", "Any better content ideas?"];

  return (
    <div className="flex flex-col h-[calc(100dvh-140px)] sm:h-[calc(100vh-200px)]">
      <Card className="flex-1 flex flex-col overflow-hidden">
        <div className="border-b border-border px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-primary" />
            <span className="font-semibold text-foreground">Deep Chat</span>
            <Badge variant="outline" className="text-xs">{CREDITS_MAP.DEEP_CHAT} CR/msg</Badge>
          </div>
          <div className="flex items-center gap-1.5">
            {context?.videoTitle && (
              <div className="hidden sm:flex items-center gap-1 text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-md truncate max-w-[160px]">
                <span className="shrink-0">{context.videoTitle}</span>
              </div>
            )}
            {messages.length > 0 && (
              <>
                <button onClick={() => {
                  const text = messages.map(m => `[${m.type === 'user' ? 'You' : 'AI'}] ${m.content}`).join('\n\n');
                  const blob = new Blob([text], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url; a.download = `chat-${Date.now()}.txt`; a.click();
                  URL.revokeObjectURL(url);
                }} className="h-7 w-7 rounded-md flex items-center justify-center hover:bg-muted transition" title="Export chat">
                  <Download className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
                <button onClick={() => setMessages([])} className="h-7 w-7 rounded-md flex items-center justify-center hover:bg-muted transition" title="Clear chat">
                  <Trash className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-3">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center px-4 gap-3">
              <div className="rounded-2xl bg-primary/10 p-4">
                <MessageCircle className="h-8 w-8 text-primary" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">TikTok Content Strategist</p>
                <p className="text-xs text-muted-foreground mt-1">Ask me about content strategy, audience growth, or optimization</p>
              </div>
              <div className="flex flex-wrap justify-center gap-2 mt-1">
                <Badge variant="outline" className="text-[10px]">Strategy Insights</Badge>
                <Badge variant="outline" className="text-[10px]">Audience Profiling</Badge>
                <Badge variant="outline" className="text-[10px]">Optimization</Badge>
              </div>
            </div>
          )}
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm ${msg.type === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-foreground'}`}>
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-2xl px-4 py-3"><Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /></div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="border-t border-border p-3 space-y-2 bg-background">
          <div className="flex gap-2">
            <Input placeholder="Ask anything about TikTok strategy..." value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()} className="flex-1 h-11 rounded-xl bg-muted/30 border-border/50 focus:border-primary/60 text-sm" />
            <button onClick={send} disabled={loading || !input.trim()}
              className={`btn-press shrink-0 h-11 w-11 flex items-center justify-center rounded-xl transition-all duration-150 ${
                loading || !input.trim()
                  ? 'bg-muted/60 text-muted-foreground cursor-not-allowed opacity-50'
                  : 'bg-primary text-primary-foreground shadow-sm shadow-primary/25 hover:brightness-105'
              }`}
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
          {messages.length === 0 && (
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground flex items-center gap-1">Quick prompts:</p>
              <div className="flex flex-wrap gap-1.5">
                {quickPrompts.map((p, i) => (
                  <button key={i} onClick={() => setInput(p)} className="rounded-full border border-dashed border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition">{p}</button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

/* ────────── Banned Words Checker (Upgraded with 8-category system) ────────── */
const BannedWordsPanel = () => {
  const { ensureCredits, refreshBalance } = useBilling();
  const { isAuthenticated, setShowLoginModal } = useAuth();
  const [inputType, setInputType] = useState<ViolationInputType>('text');
  const [text, setText] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [platform, setPlatform] = useState<PlatformRuleSet>('general');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BannedWordsResult | null>(null);
  const [error, setError] = useState('');
  const [cleanedText, setCleanedText] = useState<string | null>(null);
  const [history, setHistory] = useState<Array<{ timestamp: number; score: number; violations: number; input: string }>>(() => {
    try { return JSON.parse(localStorage.getItem('creatop_violation_history') || '[]'); } catch { return []; }
  });
  const { toast } = useToast();

  const saveToHistory = (r: BannedWordsResult, input: string) => {
    const entry = { timestamp: Date.now(), score: r.summary.complianceScore, violations: r.summary.totalViolations, input: input.slice(0, 60) };
    const updated = [entry, ...history].slice(0, 5);
    setHistory(updated);
    localStorage.setItem('creatop_violation_history', JSON.stringify(updated));
  };

  const creditCost = inputType === 'text' ? CREDITS_MAP.VIOLATION_TEXT : CREDITS_MAP.VIOLATION_VIDEO;
  const creditEvent: CreditEvent = inputType === 'text' ? 'VIOLATION_TEXT' : 'VIOLATION_VIDEO';

  const check = useCallback(async () => {
    if (inputType === 'text' && !text.trim()) return;
    if (inputType === 'video' && !videoUrl.trim()) return;
    if (loading) return;
    if (!isAuthenticated) { setShowLoginModal(true); return; }
    if (!ensureCredits(creditEvent )) return;

    setLoading(true);
    setError('');
    setResult(null);
    setCleanedText(null);
    try {
      const data = inputType === 'text'
        ? await checkBannedWords(text.trim(), 'en-US', platform)
        : await checkVideoViolation(videoUrl.trim(), 'en-US', platform);
      await refreshBalance(true);
      setResult(data);
      analytics.violationCheck(inputType, platform, data.summary.totalViolations, data.summary.complianceScore);
      saveToHistory(data, inputType === 'text' ? text.trim() : videoUrl.trim());
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Check failed';
      setError(msg);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [inputType, text, videoUrl, platform, toast, loading, ensureCredits, refreshBalance, creditEvent, history]);

  const handleReplaceAll = () => {
    if (!result || inputType !== 'text') return;
    const cleaned = applyReplacements(result, text);
    setCleanedText(cleaned);
    setText(cleaned);
    toast({ title: 'All violations replaced with safe alternatives' });
  };

  // Group violations by severity
  const groupedViolations = result?.violations.reduce((acc, v) => {
    (acc[v.severity] = acc[v.severity] || []).push(v);
    return acc;
  }, {} as Record<string, typeof result.violations>) || {};

  return (
    <div className="space-y-2.5">
      {/* ── Composer card ── */}
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">
        {/* Input area (hero) */}
        {inputType === 'text' ? (
          <Textarea
            placeholder="Paste your script or caption here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            className="w-full border-0 rounded-none shadow-none resize-none bg-transparent px-4 pt-3.5 pb-2 text-sm focus-visible:ring-0 focus-visible:ring-offset-0 min-h-[120px]"
          />
        ) : (
          <div className="relative px-4 pt-3.5 pb-2">
            <input
              placeholder="Paste TikTok video URL to check for violations..."
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && check()}
              className="w-full bg-transparent border-0 outline-none text-sm text-foreground placeholder:text-muted-foreground/50 pr-6"
            />
          </div>
        )}

        {/* ── Compact toolbar ── */}
        <div className="flex items-center flex-wrap gap-1.5 px-3 py-2 border-t border-border/30">
          {/* Text / Video toggle */}
          <div className="flex rounded-lg bg-muted/50 p-0.5 gap-px">
            <button onClick={() => setInputType('text')}
              className={`btn-press flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-all duration-100 ${inputType === 'text' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            ><FileText className="h-3 w-3" />Text</button>
            <button onClick={() => setInputType('video')}
              className={`btn-press flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-all duration-100 ${inputType === 'video' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
            ><Video className="h-3 w-3" />Video URL</button>
          </div>

          <div className="h-3 w-px bg-border/60" />

          {/* Platform pills */}
          {([
            { key: 'general' as PlatformRuleSet, label: 'General', icon: <ShieldAlert className="h-3 w-3" /> },
            { key: 'tiktok' as PlatformRuleSet, label: 'TikTok', icon: <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.75a8.18 8.18 0 0 0 4.76 1.52V6.84a4.84 4.84 0 0 1-1-.15z"/></svg> },
            { key: 'douyin' as PlatformRuleSet, label: 'Douyin', icon: <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor"><path d="M12.53 2.02c1.4-.02 2.8-.01 4.18-.03.12 1.6.72 3.21 1.9 4.33a7.13 7.13 0 0 0 4.39 1.63v3.95a10.7 10.7 0 0 1-4.29-1.05c-.62-.32-1.2-.72-1.76-1.13-.01 3.44.02 6.87-.05 10.3a7.52 7.52 0 0 1-2.2 4.87 7.37 7.37 0 0 1-5.88 2.1A7.4 7.4 0 0 1 2 20.14a7.44 7.44 0 0 1 5.28-8.74c.05 1.5-.02 3 .04 4.5a3.47 3.47 0 0 0-2.28 2.34 3.54 3.54 0 0 0 .72 3.32 3.44 3.44 0 0 0 4.02.78A3.44 3.44 0 0 0 12 19.02c.06-1.83.03-3.67.04-5.5V2.02h.49z"/></svg> },
            { key: 'xiaohongshu' as PlatformRuleSet, label: 'XHS', icon: <svg className="h-3 w-3" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15H8v-2h3v2zm5-4H8V7h8v6z"/></svg> },
          ]).map(p => (
            <button key={p.key} onClick={() => setPlatform(p.key)}
              className={`btn-press flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded-md transition-all duration-100 ${
                platform === p.key ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >{p.icon}{p.label}</button>
          ))}
        </div>
      </div>

      {/* ── CTA outside card ── */}
      <button
        onClick={check}
        disabled={loading || (inputType === 'text' ? !text.trim() : !videoUrl.trim())}
        className={`btn-press btn-shine w-full h-11 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-all duration-150 ${
          loading || (inputType === 'text' ? !text.trim() : !videoUrl.trim())
            ? 'bg-muted/50 text-muted-foreground/50 cursor-not-allowed'
            : 'bg-primary text-primary-foreground shadow-md shadow-primary/20 hover:shadow-primary/35 hover:brightness-105'
        }`}
      >
        {loading
          ? <><Loader2 className="h-4 w-4 animate-spin" /><span>Scanning...</span></>
          : <><ShieldAlert className="h-4 w-4" /><span>Scan for Violations</span></>
        }
      </button>

      {error && <p className="text-sm text-destructive px-1">{error}</p>}

      {result && (
        <div className="space-y-6">
          {/* Score + Summary */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
            <div className="flex flex-col items-center gap-4">
              <ScoreRing
                value={result.summary.complianceScore}
                max={100}
                size={100}
                strokeWidth={8}
                color={result.summary.complianceScore >= 80 ? 'text-emerald-500' : result.summary.complianceScore >= 50 ? 'text-amber-500' : 'text-red-500'}
                label="Compliance"
              />
              <h3 className="text-sm font-semibold text-foreground">
                {result.status === 'clean' ? 'Content is Clean' : `${result.summary.totalViolations} Violations Found`}
              </h3>
            </div>

            {/* Severity pills */}
            {result.summary.totalViolations > 0 && (
              <div className="flex items-center justify-center gap-2 mt-4">
                {result.summary.criticalCount > 0 && <Badge className="bg-red-100 text-red-700 dark:bg-red-950/30 dark:text-red-400">{result.summary.criticalCount} Critical</Badge>}
                {result.summary.highCount > 0 && <Badge className="bg-orange-100 text-orange-700 dark:bg-orange-950/30 dark:text-orange-400">{result.summary.highCount} High</Badge>}
                {result.summary.mediumCount > 0 && <Badge className="bg-yellow-100 text-yellow-700 dark:bg-yellow-950/30 dark:text-yellow-400">{result.summary.mediumCount} Medium</Badge>}
                {result.summary.lowCount > 0 && <Badge className="bg-blue-100 text-blue-700 dark:bg-blue-950/30 dark:text-blue-400">{result.summary.lowCount} Low</Badge>}
              </div>
            )}

            {/* Category breakdown */}
            {result.summary.totalViolations > 0 && result.summary.categoryBreakdown && (
              <div className="space-y-1.5 mt-5">
                {Object.entries(result.summary.categoryBreakdown)
                  .filter(([, count]) => count > 0)
                  .sort(([, a], [, b]) => b - a)
                  .map(([cat, count]) => (
                    <div key={cat} className="flex items-center gap-2">
                      <span className="text-xs text-foreground w-32 capitalize truncate">{cat.replace(/_/g, ' ')}</span>
                      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                        <div className="h-full bg-primary/60 rounded-full transition-all" style={{ width: `${(count / result.summary.totalViolations) * 100}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-foreground w-5 text-right">{count}</span>
                    </div>
                  ))
                }
              </div>
            )}

            {/* Replace all */}
            {inputType === 'text' && result.violations.length > 0 && (
              <Button variant="outline" size="sm" className="w-full mt-4 rounded-xl" onClick={handleReplaceAll}>
                <Replace className="h-3.5 w-3.5 mr-1.5" /> Replace All with Safe Alternatives
              </Button>
            )}
          </div>

          {/* Flat violations list */}
          {result.violations.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden divide-y divide-border/30">
              {result.violations.map((v, i) => {
                const severityColors: Record<string, string> = {
                  critical: 'border-l-red-500', high: 'border-l-orange-500',
                  medium: 'border-l-yellow-500', low: 'border-l-blue-500',
                };
                return (
                  <div key={i} className={`border-l-4 ${severityColors[v.severity] || 'border-l-muted'} px-4 py-3 space-y-1.5`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <span className="text-sm font-semibold text-foreground">"{v.word}"</span>
                        <span className="text-[10px] text-muted-foreground ml-2 capitalize">{v.category.replace(/_/g, ' ')}</span>
                      </div>
                      {v.confidence > 0 && (
                        <div className="flex items-center gap-1 shrink-0">
                          <div className="w-10 h-1.5 bg-muted rounded-full overflow-hidden">
                            <div className="h-full bg-primary rounded-full" style={{ width: `${v.confidence * 100}%` }} />
                          </div>
                          <span className="text-[9px] text-muted-foreground">{Math.round(v.confidence * 100)}%</span>
                        </div>
                      )}
                    </div>
                    {v.reason && <p className="text-xs text-muted-foreground">{v.reason}</p>}
                    {v.replacement && (
                      <p className="text-xs text-primary flex items-center gap-1">
                        <RefreshCw className="h-3 w-3 shrink-0" /> Replace with: {v.replacement}
                      </p>
                    )}
                    {/* Inline highlight — show original text with violation marked */}
                    {v.position && result.scannedText && (
                      <div className="rounded-lg bg-muted/40 px-3 py-2 text-xs">
                        <span className="text-muted-foreground">Original: </span>
                        <span className="text-foreground">
                          {result.scannedText.slice(Math.max(0, v.position.start - 10), v.position.start)}
                        </span>
                        <span className="bg-red-200 dark:bg-red-900/50 text-red-700 dark:text-red-300 px-0.5 rounded font-semibold">
                          {result.scannedText.slice(v.position.start, v.position.end)}
                        </span>
                        <span className="text-foreground">
                          {result.scannedText.slice(v.position.end, v.position.end + 15)}
                        </span>
                        {v.position.start > 0 && <span className="text-muted-foreground ml-1 text-[9px]">Line 1, Char {v.position.start + 1}</span>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Suggestions */}
          {result.suggestions.length > 0 && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 space-y-2">
              <h4 className="text-sm font-semibold text-foreground">Optimization Suggestions</h4>
              {result.suggestions.map((s, i) => (
                <p key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0 mt-0.5" />{s}
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Violation Check History */}
      {history.length > 0 && (
        <Card className="p-4 space-y-2">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase">Recent Checks</h4>
          {history.map((h, i) => (
            <div key={i} className="flex items-center justify-between text-xs rounded-lg border border-border/40 px-3 py-2">
              <span className="text-muted-foreground truncate max-w-[200px]">{h.input}...</span>
              <div className="flex items-center gap-2 shrink-0">
                <Badge className={h.score >= 80 ? 'bg-emerald-100 text-emerald-700' : h.score >= 50 ? 'bg-yellow-100 text-yellow-700' : 'bg-red-100 text-red-700'} variant="secondary">
                  {h.score}/100
                </Badge>
                <span className="text-[10px] text-muted-foreground">{new Date(h.timestamp).toLocaleTimeString()}</span>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
};

/* ────────── Redirect placeholders ────────── */
const SettingsPlaceholder = () => {
  const navigate = useNavigate();
  useEffect(() => { navigate('/settings', { replace: true }); }, [navigate]);
  return null;
};

const LibraryPlaceholder = () => {
  const navigate = useNavigate();
  useEffect(() => { navigate('/library', { replace: true }); }, [navigate]);
  return null;
};

/* ────────── Panel map ────────── */
const PANEL_MAP: Record<string, React.FC> = {
  'video-analyzer': VideoAnalyzerPanel,
  'script-generator': ScriptGeneratorPanel,
  'video-download': VideoDownloadPage,
  'audio-extract': AudioExtractPage,
  'banned-words': BannedWordsPanel,
  'library': LibraryPlaceholder,
  'settings': SettingsPlaceholder,
  'engagement-calculator': EngagementCalculator,
  'banned-words-basic': BannedWordsBasicChecker,
  'hashtag-generator': HashtagGenerator,
  'best-time-to-post': BestTimeToPost,
  'username-generator': UsernameGenerator,
  'character-counter': CharacterCounter,
  'background-remover': BackgroundRemover,
  'watermark-remover': WatermarkRemover,
  'image-compressor': ImageCompressor,
  'video-to-gif': VideoToGif,
  'thumbnail-maker': ThumbnailMaker,
  'color-palette': ColorPaletteGenerator,
  'utm-builder': UtmBuilder,
  'script-timer': ScriptTimer,
};

/* ────────── Main Page ────────── */
const ToolWorkspacePage = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, setShowLoginModal } = useAuth();

  const initialTab = (slug && PANEL_MAP[slug] ? slug : 'video-analyzer') as TabKey;
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [showOnboarding, setShowOnboarding] = useState(() => !localStorage.getItem('creatop_onboarded'));

  // Sync activeTab when URL slug changes (e.g. navigating via navbar Links)
  useEffect(() => {
    if (slug && PANEL_MAP[slug] && slug !== activeTab) {
      setActiveTab(slug as TabKey);
    }
  }, [slug]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleTabChange = useCallback((tab: TabKey) => {
    setActiveTab(tab);
    analytics.toolUse(tab);
    if (tab === 'settings') { navigate('/settings', { replace: true }); return; }
    if (tab === 'library') { navigate('/library', { replace: true }); return; }
    navigate(`/tools/${tab}/use`, { replace: true });
  }, [navigate]);

  // Listen for cross-panel tab change events (e.g. One-Click Script)
  useEffect(() => {
    const handler = (e: Event) => {
      const tab = (e as CustomEvent).detail as TabKey;
      if (tab) handleTabChange(tab);
    };
    window.addEventListener('creatop-tab-change', handler);
    return () => window.removeEventListener('creatop-tab-change', handler);
  }, [handleTabChange]);

  const PanelComponent = PANEL_MAP[activeTab] || VideoAnalyzerPanel;
  const location = useLocation();
  const isFreeTab = FREE_TOOL_KEYS.has(activeTab);

  const SidebarButton = ({ tab }: { tab: { key: string; label: string; icon: React.FC<React.SVGProps<SVGSVGElement>> } }) => (
    <button
      onClick={() => handleTabChange(tab.key as TabKey)}
      className={`flex items-center gap-2.5 w-full rounded-lg px-3 py-2.5 text-sm font-medium transition-colors text-left ${
        activeTab === tab.key
          ? 'bg-primary/10 text-primary'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      }`}
    >
      <tab.icon className="h-4 w-4 shrink-0" />
      {tab.label}
    </button>
  );

  return (
    <>
      <SEOHead title="Creatop Tools — AI TikTok Toolkit" description="Analyze videos, generate scripts, chat with AI, and check banned words." />
      <Navbar />
      <div className="flex min-h-screen pt-20">

        {/* ── Left Sidebar (desktop only) ── */}
        <aside className="hidden lg:flex flex-col fixed left-0 top-20 bottom-0 w-52 border-r border-border bg-background z-30 overflow-y-auto">
          <div className="flex flex-col px-3 py-5">
            {isFreeTab ? (
              /* Free Tools sidebar */
              <>
                <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">Media Tools</p>
                {FREE_TABS.slice(0, 2).map((tab) => <SidebarButton key={tab.key} tab={tab} />)}
                <div className="my-2 border-t border-border/40" />
                <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">TikTok Tools</p>
                {FREE_TABS.slice(2, 8).map((tab) => <SidebarButton key={tab.key} tab={tab} />)}
                <div className="my-2 border-t border-border/40" />
                <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">Creator Tools</p>
                {FREE_TABS.slice(8).map((tab) => <SidebarButton key={tab.key} tab={tab} />)}
              </>
            ) : (
              /* Featured Tools sidebar — 4 buttons, no gap */
              FEATURED_TABS.map((tab) => <SidebarButton key={tab.key} tab={tab} />)
            )}
          </div>
        </aside>

        {/* ── Main content ── */}
        <main className="flex-1 min-w-0 lg:ml-52">

          {/* Mobile bottom tab bar */}
          <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-background/95 backdrop-blur-md safe-area-bottom">
            {isFreeTab ? (
              /* Free tools: scrollable, each button fixed width so ~4.5 visible */
              <div className="flex overflow-x-auto scrollbar-none">
                {FREE_TABS.map((tab) => (
                  <button key={tab.key} onClick={() => handleTabChange(tab.key as TabKey)}
                    className={`flex-none w-[22vw] flex flex-col items-center justify-center gap-0.5 py-2 transition-colors ${activeTab === tab.key ? 'text-primary' : 'text-muted-foreground'}`}>
                    <tab.icon className={`h-5 w-5 ${activeTab === tab.key ? 'text-primary' : ''}`} />
                    <span className="text-[10px] font-medium leading-tight text-center px-1">{tab.label}</span>
                  </button>
                ))}
              </div>
            ) : (
              /* Featured tools: 4 fixed tabs, equal width */
              <div className="flex items-stretch">
                {FEATURED_TABS.map((tab) => (
                  <button key={tab.key} onClick={() => handleTabChange(tab.key as TabKey)}
                    className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2 transition-colors ${activeTab === tab.key ? 'text-primary' : 'text-muted-foreground'}`}>
                    <tab.icon className={`h-5 w-5 ${activeTab === tab.key ? 'text-primary' : ''}`} />
                    <span className="text-[10px] font-medium">{tab.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="mx-auto max-w-3xl lg:max-w-5xl px-3 py-4 sm:px-4 sm:py-6 lg:px-8 pb-20 lg:pb-6">
            {showOnboarding && (() => {
              const bannerMap: Record<string, { title: string; body: string }> = {
                'video-analyzer': {
                  title: 'Deep Video Analysis',
                  body: 'Paste a TikTok video URL or upload a file to decode hooks, structure, pacing, and engagement patterns. Get actionable breakdowns you can apply to your next script. Standard analysis costs 20 credits, Deep analysis costs 40 credits.',
                },
                'script-generator': {
                  title: 'AI Script Rewriter',
                  body: 'Turn any trending video into a product-ready script. Fill in your product details, select a tone, and generate optimized hooks and CTAs in one click. Each generation costs 20 credits.',
                },
                'banned-words': {
                  title: 'Smart Safety Check',
                  body: 'Paste your script or video URL to auto-scan for banned words, policy violations, and platform-specific content risks before you publish. Each scan costs 8 credits.',
                },
                'deep-chat': {
                  title: 'AI Content Strategist',
                  body: 'Ask any content strategy question — from hook ideas and script angles to audience targeting and posting cadence. Get answers grounded in TikTok Shop best practices. Each message costs 5 credits.',
                },
                'video-download': {
                  title: 'Video Download — Free & Watermark-Free',
                  body: 'Paste any TikTok video URL and your download starts immediately. Up to 5 videos per day, completely free — no account or credits required.',
                },
                'audio-extract': {
                  title: 'Audio Extract — Unlimited & Always Free',
                  body: 'Paste a TikTok video URL and we\'ll extract the background audio as a WAV file in one step. No daily limit, no credits needed — just paste and extract.',
                },
                'engagement-calculator': {
                  title: 'Engagement Rate Calculator',
                  body: 'Enter your video stats to calculate engagement rate, compare against TikTok benchmarks, and estimate TikTok Shop earnings potential.',
                },
                'banned-words-basic': {
                  title: 'Banned Word Checker',
                  body: 'Scan your captions and scripts for words that may trigger TikTok\'s content filter. Catch risky phrases before you post.',
                },
                'hashtag-generator': {
                  title: 'Hashtag Generator',
                  body: 'Get optimized hashtag sets for your niche — grouped by trending, growing, and long-tail categories to maximize discoverability.',
                },
                'best-time-to-post': {
                  title: 'Best Time to Post',
                  body: 'See a heatmap of peak engagement hours by niche and timezone. Find the optimal posting windows for your audience.',
                },
                'username-generator': {
                  title: 'Username Generator',
                  body: 'Generate creative, available-style usernames from your keywords. Choose Professional, Creative, Fun, or Minimal styles.',
                },
                'character-counter': {
                  title: 'Character Counter',
                  body: 'Real-time character, word, and reading time stats for TikTok captions, bios, comments, and usernames — with platform limit warnings.',
                },
                'background-remover': {
                  title: 'Background Remover',
                  body: 'Remove image backgrounds with one click — perfect for TikTok Shop product photos. Upload an image and click the color you want to remove.',
                },
                'watermark-remover': {
                  title: 'Watermark Remover',
                  body: 'Draw a rectangle over any watermark to remove it using pixel interpolation. Works best on simple, uniform backgrounds.',
                },
                'image-compressor': {
                  title: 'Image Compressor',
                  body: 'Batch compress up to 10 images at once. Choose quality level and output format (JPEG, PNG, or WebP) to reduce file size.',
                },
                'video-to-gif': {
                  title: 'Video to GIF / Frames',
                  body: 'Extract frames from any video file. Set start/end time, frame rate, and width to create GIF-ready image sequences.',
                },
                'thumbnail-maker': {
                  title: 'Thumbnail Maker',
                  body: 'Create eye-catching thumbnails for TikTok, YouTube, and Instagram. Choose a template, upload a background, and add text overlays.',
                },
                'color-palette': {
                  title: 'Color Palette Generator',
                  body: 'Extract dominant colors from any image or generate random harmonious palettes. Copy HEX, RGB, or HSL values instantly.',
                },
                'utm-builder': {
                  title: 'UTM Link Builder',
                  body: 'Build trackable campaign URLs with UTM parameters. Use TikTok quick-fill templates for bio, comment, shop, and ad links.',
                },
                'script-timer': {
                  title: 'Script Timer',
                  body: 'Paste your script to estimate video duration at different speaking speeds. See which TikTok format (15s / 60s / 3min / 10min) it fits.',
                },
              };
              const banner = bannerMap[activeTab] ?? {
                title: 'Welcome to Creatop Tools',
                body: 'Analyze TikTok videos, generate scripts, check for banned words, and chat with AI — all in one place. AI tools use a small number of credits per use: a standard video analysis uses 20 credits, deep analysis 40, script generation 20, content checks 8, and AI chat 5 per message. Video downloads and audio extraction are always free.',
              };
              return (
                <Card className="mb-4 p-4 bg-primary/5 border-primary/20 relative">
                  <button onClick={() => { setShowOnboarding(false); localStorage.setItem('creatop_onboarded', '1'); }} className="absolute top-2 right-2 h-6 w-6 rounded-full hover:bg-muted flex items-center justify-center">
                    <X className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                  <h4 className="font-semibold text-foreground text-sm mb-1">{banner.title}</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">{banner.body}</p>
                </Card>
              );
            })()}
            {TOOL_HINTS[activeTab] && <p className="mb-4 text-sm text-muted-foreground text-center">{TOOL_HINTS[activeTab]}</p>}
            <PanelComponent />
          </div>
        </main>
      </div>
    </>
  );
};

export default ToolWorkspacePage;
