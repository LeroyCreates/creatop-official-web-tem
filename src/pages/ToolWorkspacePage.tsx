import { useState, useCallback, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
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
  Play, Trash, X,
} from 'lucide-react';
import { analyzeVideoByUrl, analyzeVideoByFile, type VideoAnalysisResult, type AnalysisMode, type AnalysisConfig, DEFAULT_ANALYSIS_CONFIG } from '@/services/videoAnalyzerService';
import { generateScript, formatScriptAsText, productResourceToInfo, getRecommendedFramework, type ProductInfo, type ScriptGenerationResult, type ScriptMode } from '@/services/scriptGeneratorService';
import { sendDeepChat, type ChatMessage, type DeepChatContext } from '@/services/deepChatService';
import { checkBannedWords, checkVideoViolation, applyReplacements, type BannedWordsResult, type ViolationInputType } from '@/services/bannedWordsService';
import { type PlatformRuleSet } from '@/constants/violationPrompts';
import { SEVERITY_THEMES } from '@/constants/violationPrompts';
import { exportAnalysisToExcel, exportScriptToExcel } from '@/services/excelExportService';
import { CREDITS_MAP, type CreditEvent } from '@/config/credits';
import { ProductPickerDialog } from '@/components/ProductPickerDialog';
import { ScriptPickerDialog } from '@/components/ScriptPickerDialog';
import { AnalysisConfigDialog, loadSavedAnalysisConfig } from '@/components/AnalysisConfigDialog';

/* ────────── Operation hints per tool ────────── */
const TOOL_HINTS: Record<string, string> = {
  'video-analyzer': 'Paste a TikTok video URL or upload a video file to get started',
  'script-generator': 'Fill in your product details or pick from library and generate a script',
  'deep-chat': 'Ask any content strategy question below',
  'banned-words': 'Paste your text or video URL to scan for restricted content',
};

/* ────────── Tab config ────────── */
const TABS = [
  { key: 'video-analyzer', label: 'Analysis', icon: Search },
  { key: 'script-generator', label: 'Scripts', icon: FileText },
  { key: 'banned-words', label: 'Checks', icon: ShieldAlert },
  { key: 'library', label: 'Library', icon: Library },
  { key: 'settings', label: 'Settings', icon: Settings },
] as const;

type TabKey = (typeof TABS)[number]['key'];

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
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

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

  const handleExportExcel = () => {
    if (result) exportAnalysisToExcel(result);
  };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        {/* Input Mode Toggle */}
        <div className="flex gap-2 mb-3">
          <Button variant={inputMode === 'url' ? 'default' : 'outline'} size="sm" className="flex-1" onClick={() => setInputMode('url')}>
            <Search className="h-3.5 w-3.5 mr-1.5" />URL
          </Button>
          <Button variant={inputMode === 'file' ? 'default' : 'outline'} size="sm" className="flex-1" onClick={() => { setInputMode('file'); fileInputRef.current?.click(); }}>
            <Upload className="h-3.5 w-3.5 mr-1.5" />Upload
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setConfigOpen(true)} title="Analysis Config">
            <Settings className="h-4 w-4" />
          </Button>
        </div>

        {inputMode === 'url' ? (
          <Input
            placeholder="Paste TikTok video URL..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && analyze()}
            className="mb-3"
          />
        ) : (
          <div
            className="mb-3 border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer hover:border-primary/50 hover:bg-muted/30 transition"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={e => { e.preventDefault(); e.stopPropagation(); }}
            onDrop={e => {
              e.preventDefault();
              const file = e.dataTransfer.files[0];
              if (file) { setUploadFile(file); setInputMode('file'); }
            }}
          >
            {uploadFile ? (
              <div className="flex items-center justify-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <span className="text-sm font-medium text-foreground">{uploadFile.name}</span>
                <span className="text-xs text-muted-foreground">({(uploadFile.size / 1024 / 1024).toFixed(1)}MB)</span>
              </div>
            ) : (
              <div>
                <Upload className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">Drop video here or click to upload</p>
                <p className="text-xs text-muted-foreground/70 mt-1">MP4, MOV, WebM up to 100MB</p>
              </div>
            )}
          </div>
        )}
        <input ref={fileInputRef} type="file" accept="video/mp4,video/quicktime,video/webm,video/x-matroska" className="hidden" onChange={handleFileChange} />

        {/* Analysis Mode Toggle */}
        <div className="flex gap-2 mb-3">
          <Button variant={analysisMode === 'standard' ? 'default' : 'outline'} size="sm" className="flex-1" onClick={() => setAnalysisMode('standard')}>
            Standard ({CREDITS_MAP.VIDEO_ANALYSIS} CR)
          </Button>
          <Button variant={analysisMode === 'deep' ? 'default' : 'outline'} size="sm" className="flex-1" onClick={() => setAnalysisMode('deep')}>
            Deep ({CREDITS_MAP.VIDEO_ANALYSIS_DEEP} CR)
          </Button>
        </div>

        <Button
          onClick={analyze}
          disabled={loading || (inputMode === 'url' ? !url.trim() : !uploadFile)}
          className="w-full rounded-full bg-primary"
        >
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
          {loading ? 'Analyzing...' : `Analyze (${analysisMode === 'deep' ? CREDITS_MAP.VIDEO_ANALYSIS_DEEP : CREDITS_MAP.VIDEO_ANALYSIS} CR)`}
        </Button>
      </Card>

      {error && <p className="text-sm text-destructive px-1">{error}</p>}

      {loading && (
        <Card className="flex flex-col items-center justify-center py-16 px-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
          <p className="font-semibold text-foreground text-lg">Analyzing in background...</p>
          <p className="text-sm text-muted-foreground mt-1">
            {analysisMode === 'deep' ? 'Deep analysis in progress... Estimated 3-5 minutes' : 'Connecting to AI analysis service... Estimated 2-3 minutes'}
          </p>
        </Card>
      )}

      {result && (
        <div className="space-y-4">
          {/* Export Button Bar */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={handleExportExcel}>
              <FileDown className="h-3.5 w-3.5 mr-1.5" /> Export Excel
            </Button>
          </div>

          {/* Video Player (when play URL available) */}
          {result.videoPlayUrl && (
            <Card className="p-0 overflow-hidden">
              <video
                ref={videoRef}
                src={result.videoPlayUrl}
                controls
                className="w-full max-h-[400px] bg-black"
                preload="metadata"
              />
            </Card>
          )}

          {/* Video Overview */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-foreground">
              <span className="text-lg">📹</span>
              <h3 className="font-semibold">Video Overview</h3>
              {analysisMode === 'deep' && <Badge variant="secondary" className="text-xs">Deep Analysis</Badge>}
            </div>

            {result.videoOverview.performance && (
              <div className="flex flex-wrap gap-2">
                {Object.entries(result.videoOverview.performance).map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-border px-3 py-1.5 text-center">
                    <div className="text-sm font-bold text-primary">{v}</div>
                    <div className="text-[10px] text-muted-foreground capitalize">{k}</div>
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-foreground text-sm">Core Analysis</span>
                <div className="flex flex-wrap gap-1">
                  {result.videoOverview.contentTags.map((tag, i) => (
                    <Badge key={i} variant="outline" className="text-[10px] rounded-full">{tag}</Badge>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-accent/10 p-3">
                  <div className="text-[10px] font-semibold uppercase text-primary tracking-wide">Content Format</div>
                  <div className="text-sm text-foreground mt-0.5">{result.videoOverview.title}</div>
                </div>
                <div className="rounded-lg bg-accent/10 p-3">
                  <div className="text-[10px] font-semibold uppercase text-primary tracking-wide">Summary</div>
                  <div className="text-sm text-foreground mt-0.5 line-clamp-2">{result.videoOverview.contentSummary}</div>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase text-amber-600 tracking-wide">Key Highlights</div>
              <p className="text-sm text-muted-foreground rounded-lg bg-amber-50/50 dark:bg-amber-950/20 p-3 border border-amber-200/30">
                {result.videoOverview.coreHotspots}
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase text-amber-600 tracking-wide">Popular Factors</div>
              <p className="text-sm text-muted-foreground rounded-lg bg-yellow-50/50 dark:bg-yellow-950/20 p-3 border border-yellow-200/30">
                {result.videoOverview.popularFactors}
              </p>
            </div>
          </Card>

          {/* Video Suggestions */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center gap-2">
              <span className="text-lg">💡</span>
              <h3 className="font-semibold text-foreground">Video Suggestions</h3>
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-amber-600 flex items-center gap-1">Key Highlights</div>
              {result.videoSuggestions.optimizationAdvice.slice(0, 3).map((adv, i) => (
                <div key={i} className="rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/30 px-3 py-2.5">
                  <div className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    <span className="text-sm text-foreground">{adv.title}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-primary flex items-center gap-1">Professional Optimizations</div>
              {result.videoSuggestions.optimizationAdvice.slice(3).map((adv, i) => (
                <div key={i} className="rounded-lg bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/30 px-3 py-2.5 space-y-1">
                  <div className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    <span className="text-sm font-medium text-foreground">{adv.title}</span>
                  </div>
                  <p className="text-xs text-muted-foreground pl-4">{adv.description}: {adv.implementation}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Scene Breakdown */}
          {result.sceneBreakdown.length > 0 && (
            <Card className="p-4 space-y-4">
              <h4 className="font-semibold text-foreground text-lg">Scene Breakdown Timeline</h4>
              <div className="relative border-l-2 border-primary/20 ml-2 space-y-6 pb-2">
                {result.sceneBreakdown.map((scene, i) => (
                  <div key={i} className="relative pl-6">
                    <div className="absolute -left-[9px] top-1 h-4 w-4 rounded-full border-2 border-background bg-primary" />
                    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
                      <div className="bg-muted px-4 py-2 border-b border-border flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Badge variant="default" className="text-xs font-mono">{scene.timeRange}</Badge>
                          {result.videoPlayUrl && (
                            <button onClick={() => playSegment(scene.startTime, scene.endTime)} className="h-5 w-5 rounded-full bg-primary/10 flex items-center justify-center hover:bg-primary/20 transition" title="Play segment">
                              <Play className="h-3 w-3 text-primary" />
                            </button>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {scene.duration > 0 && <span className="text-xs font-medium text-muted-foreground">{scene.duration}s</span>}
                          <button onClick={() => copySceneText(scene)} className="h-5 w-5 rounded flex items-center justify-center hover:bg-background transition" title="Copy scene">
                            <Copy className="h-3 w-3 text-muted-foreground" />
                          </button>
                        </div>
                      </div>
                      <div className="p-4 space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div className="space-y-3">
                            <div>
                              <div className="text-[10px] uppercase font-bold text-primary tracking-wide mb-1">Visuals & Scene</div>
                              <p className="text-sm text-foreground">{scene.sceneDescription}</p>
                            </div>
                            {scene.keyFrame && (
                              <div>
                                <div className="text-[10px] uppercase font-bold text-emerald-600 tracking-wide mb-1">Key Frame</div>
                                <p className="text-sm text-muted-foreground">{scene.keyFrame}</p>
                              </div>
                            )}
                            {scene.characterActions && (
                              <div>
                                <div className="text-[10px] uppercase font-bold text-blue-600 tracking-wide mb-1">Action</div>
                                <p className="text-sm text-muted-foreground">{scene.characterActions}</p>
                              </div>
                            )}
                          </div>
                          <div className="space-y-3 border-t md:border-t-0 md:border-l border-border pt-3 md:pt-0 md:pl-4">
                            <div>
                              <div className="text-[10px] uppercase font-bold text-amber-600 tracking-wide mb-1">Dialogue / Subtitles</div>
                              {scene.originalDialogue ? (
                                <>
                                  <p className="text-sm italic text-foreground">"{scene.originalDialogue}"</p>
                                  {scene.chineseDialogue && scene.chineseDialogue !== scene.originalDialogue && (
                                    <p className="text-xs text-muted-foreground mt-1 blockquote border-l-2 border-amber-200 pl-2">{scene.chineseDialogue}</p>
                                  )}
                                </>
                              ) : (
                                <p className="text-sm italic text-muted-foreground">No dialogue</p>
                              )}
                              {scene.subtitleText && scene.subtitleText !== scene.originalDialogue && (
                                <p className="text-xs font-mono text-muted-foreground mt-2 bg-muted/50 p-1.5 rounded">[Subtitle: {scene.subtitleText}]</p>
                              )}
                            </div>
                            {scene.productionTips && (
                              <div className="bg-primary/5 rounded-lg p-2.5 mt-2">
                                <div className="text-[10px] uppercase font-bold text-primary tracking-wide mb-1">Production Tip</div>
                                <p className="text-xs text-foreground font-medium">{scene.productionTips}</p>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Deep Insights */}
          {result.deepInsights?.comprehensiveAnalysis && (
            <Card className="p-5 space-y-3 bg-gradient-to-br from-card to-primary/5 border-primary/20">
              <div className="flex items-center gap-2">
                <span className="text-xl">📊</span>
                <h4 className="font-semibold text-foreground text-lg">Deep Insights Report</h4>
              </div>
              <p className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">{result.deepInsights.comprehensiveAnalysis}</p>
              {result.deepInsights.competitiveAnalysis && (
                <div className="mt-3">
                  <div className="text-xs font-semibold uppercase text-primary mb-1">Competitive Analysis</div>
                  <p className="text-sm text-foreground/80 whitespace-pre-wrap">{result.deepInsights.competitiveAnalysis}</p>
                </div>
              )}
              {result.deepInsights.audiencePsychology && (
                <div className="mt-3">
                  <div className="text-xs font-semibold uppercase text-primary mb-1">Audience Psychology</div>
                  <p className="text-sm text-foreground/80 whitespace-pre-wrap">{result.deepInsights.audiencePsychology}</p>
                </div>
              )}
              {result.deepInsights.creativeMethodology && (
                <div className="mt-3">
                  <div className="text-xs font-semibold uppercase text-primary mb-1">Creative Methodology</div>
                  <p className="text-sm text-foreground/80 whitespace-pre-wrap">{result.deepInsights.creativeMethodology}</p>
                </div>
              )}
            </Card>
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

  const exportExcel = useCallback(() => {
    if (result) exportScriptToExcel(result);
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
    <div className="space-y-4">
      <Card className="p-4 space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-lg">📦</span>
          <h3 className="font-semibold text-foreground">Script Generation</h3>
          <Badge variant="outline" className="text-xs ml-auto">{CREDITS_MAP.SCRIPT_GENERATION} CR</Badge>
        </div>

        {/* Script Mode Selector */}
        <div>
          <label className="text-sm font-medium text-foreground mb-1 block">Generation Mode</label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { mode: 'original' as ScriptMode, label: 'Original' },
              { mode: 'reference' as ScriptMode, label: 'Reference' },
              { mode: 'custom' as ScriptMode, label: 'Custom' },
            ].map(({ mode, label }) => (
              <Button key={mode} variant={scriptMode === mode ? 'default' : 'outline'} size="sm" onClick={() => setScriptMode(mode)}>
                {label}
              </Button>
            ))}
          </div>
        </div>

        {/* Mode-specific inputs */}
        {scriptMode === 'original' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium text-foreground">Video Analysis Reference</label>
              <Button size="sm" variant="outline" className="text-xs h-7" onClick={loadLastAnalysis}>
                Use Last Analysis
              </Button>
            </div>
            {productInfo.videoAnalysisResult && (
              <p className="text-xs text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 px-3 py-1.5 rounded">
                Analysis loaded: {productInfo.videoAnalysisResult?.videoOverview?.title || 'Video analysis'}
              </p>
            )}
          </div>
        )}

        {scriptMode === 'reference' && (
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-foreground">Reference Script</label>
              <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => setScriptPickerOpen(true)}>
                <Library className="h-3 w-3 mr-1" /> From Library
              </Button>
            </div>
            <Textarea
              placeholder="Paste a reference script to use as a template..."
              value={referenceScript}
              onChange={(e) => setReferenceScript(e.target.value)}
              className="mt-1 resize-none bg-muted/30"
              rows={4}
            />
          </div>
        )}

        {scriptMode === 'custom' && (
          <div>
            <label className="text-sm font-medium text-foreground">Custom Framework</label>
            <Textarea
              placeholder="Describe your custom script framework..."
              value={customFramework}
              onChange={(e) => setCustomFramework(e.target.value)}
              className="mt-1 resize-none bg-muted/30"
              rows={4}
            />
          </div>
        )}

        {/* Product info with library picker */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-foreground">Product Details</label>
            <Button size="sm" variant="outline" className="text-xs h-7" onClick={() => setProductPickerOpen(true)}>
              <Package className="h-3 w-3 mr-1" /> From Library
            </Button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Product Name *</label>
              <Input placeholder="E.g. Glow Serum" value={productInfo.name} onChange={(e) => update('name', e.target.value)} className="mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Category</label>
              <Input placeholder="E.g. Beauty / Skincare" value={productInfo.category} onChange={(e) => {
                update('category', e.target.value);
                const rec = getRecommendedFramework(e.target.value);
                if (rec !== productInfo.frameworkType) update('frameworkType', rec);
              }} className="mt-1" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Framework</label>
              <select
                className="mt-1 flex h-10 w-full items-center rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                value={productInfo.frameworkType}
                onChange={(e) => update('frameworkType', e.target.value)}
              >
                {frameworkOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Duration</label>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {durationOptions.map((opt) => (
                  <Button key={opt.value} variant={duration === opt.value ? 'default' : 'outline'} size="sm" className="w-full text-xs" onClick={() => setDuration(opt.value)}>
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Core Features</label>
            <Textarea placeholder="What makes it special?" value={productInfo.features} onChange={(e) => update('features', e.target.value)} className="mt-1 resize-none bg-muted/30" rows={2} />
          </div>

          <Collapsible>
            <CollapsibleTrigger className="text-xs font-medium text-primary hover:underline">+ Advanced Options</CollapsibleTrigger>
            <CollapsibleContent className="mt-3 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-foreground">Target Audience</label>
                  <Input placeholder="Who is this for?" value={productInfo.audience} onChange={(e) => update('audience', e.target.value)} className="mt-1 bg-muted/30" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Brand</label>
                  <Input placeholder="Brand name" value={productInfo.brandName || ''} onChange={(e) => update('brandName', e.target.value)} className="mt-1 bg-muted/30" />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-foreground">Price</label>
                  <Input placeholder="$19.99" value={productInfo.price || ''} onChange={(e) => update('price', e.target.value)} className="mt-1 bg-muted/30" />
                </div>
                <div>
                  <label className="text-sm font-medium text-foreground">Notes</label>
                  <Input placeholder="Any specific style or constraints?" value={productInfo.notes} onChange={(e) => update('notes', e.target.value)} className="mt-1 bg-muted/30" />
                </div>
              </div>
            </CollapsibleContent>
          </Collapsible>

          <Button onClick={generate} disabled={loading} className="w-full h-11 text-base rounded-xl font-semibold shadow-lg shadow-primary/20">
            {loading ? (<><Loader2 className="mr-2 h-5 w-5 animate-spin" />Generating...</>) : (<><Send className="mr-2 h-5 w-5" />Generate Script ({CREDITS_MAP.SCRIPT_GENERATION} CR)</>)}
          </Button>
          {error && <p className="text-sm font-medium text-destructive mt-2 bg-destructive/10 p-3 rounded-lg border border-destructive/20">{error}</p>}
        </div>
      </Card>

      {/* Result */}
      {result && (
        <div className="space-y-4 animate-fade-in">
          {/* Export buttons */}
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={copyScript}>
              {copied ? <Check className="h-3.5 w-3.5 mr-1.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5 mr-1.5" />}
              {copied ? 'Copied!' : 'Copy'}
            </Button>
            <Button variant="outline" size="sm" onClick={downloadScript}>
              <Download className="h-3.5 w-3.5 mr-1.5" /> TXT
            </Button>
            <Button variant="outline" size="sm" onClick={exportExcel}>
              <FileDown className="h-3.5 w-3.5 mr-1.5" /> Excel
            </Button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4 flex flex-col items-center justify-center bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
              <span className="text-xs text-muted-foreground font-semibold uppercase">Viral</span>
              <span className="text-2xl font-black text-primary mt-1">{result.scriptContent.metadata.viralScore}/10</span>
            </Card>
            <Card className="p-4 flex flex-col items-center justify-center bg-gradient-to-br from-emerald-500/10 to-transparent border-emerald-500/20">
              <span className="text-xs text-muted-foreground font-semibold uppercase">Conversion</span>
              <span className="text-2xl font-black text-emerald-600 mt-1">{result.scriptContent.metadata.conversionScore}/10</span>
            </Card>
            {result.scriptContent.metadata.qualityScore !== undefined && (
              <Card className="p-4 flex flex-col items-center justify-center bg-gradient-to-br from-amber-500/10 to-transparent border-amber-500/20">
                <span className="text-xs text-muted-foreground font-semibold uppercase">Quality</span>
                <span className="text-2xl font-black text-amber-600 mt-1">{result.scriptContent.metadata.qualityScore}/100</span>
              </Card>
            )}
            <Card className="p-4 flex flex-col items-center justify-center">
              <span className="text-xs text-muted-foreground font-semibold uppercase">Strategy</span>
              <span className="text-sm font-medium text-foreground text-center mt-1 line-clamp-2">{result.categoryOptimization.contentStrategy}</span>
            </Card>
          </div>

          <Card className="p-5 space-y-4">
            <h4 className="font-semibold text-foreground text-lg">{result.scriptContent.metadata.title}</h4>
            <div className="relative space-y-5">
              {result.scriptContent.scenes.map((scene, i) => (
                <div key={i} className="flex flex-col sm:flex-row gap-4 border border-border/70 rounded-xl p-4 bg-muted/10 relative overflow-hidden">
                  <div className="absolute top-0 bottom-0 left-0 w-1.5 bg-primary rounded-l-xl"></div>
                  <div className="sm:w-1/4 shrink-0 flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="default" className="text-xs font-mono">{scene.timeRange}</Badge>
                      <Badge variant="outline" className="text-[10px] uppercase">{scene.sceneType}</Badge>
                    </div>
                    <span className="text-xs text-muted-foreground">{scene.duration}s</span>
                  </div>
                  <div className="flex-1 space-y-3">
                    <div className="bg-muted p-2.5 rounded-lg border border-border/50">
                      <span className="text-[10px] font-bold text-primary uppercase tracking-wide">Visuals</span>
                      <p className="text-sm font-medium text-foreground">{scene.visualDescription}</p>
                      {scene.characterActions && <p className="text-xs text-muted-foreground mt-1">{scene.characterActions}</p>}
                    </div>
                    <div className="bg-amber-50/50 dark:bg-amber-950/20 p-2.5 rounded-lg border border-amber-200/30">
                      <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wide">Dialogue</span>
                      <p className="text-sm italic font-medium text-foreground">"{scene.originalDialogue}"</p>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-border/40">
                      {scene.visualDirection && (
                        <div className="flex-1">
                          <div className="text-[10px] font-bold text-blue-500 uppercase">Direction</div>
                          <p className="text-xs text-muted-foreground mt-0.5">{scene.visualDirection}</p>
                        </div>
                      )}
                      {scene.productionNotes && (
                        <div className="flex-1 border-t sm:border-t-0 sm:border-l border-border/40 pt-2 sm:pt-0 sm:pl-2">
                          <div className="text-[10px] font-bold text-emerald-500 uppercase">Tips</div>
                          <p className="text-xs text-muted-foreground mt-0.5">{scene.productionNotes}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <h5 className="text-sm font-bold text-primary uppercase tracking-wide mb-1">CTA ({result.scriptContent.ctaDesign.timing})</h5>
                <p className="text-base font-semibold text-foreground">{result.scriptContent.ctaDesign.primary}</p>
              </div>
              <Badge variant="secondary">{result.scriptContent.ctaDesign.style}</Badge>
            </div>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="p-5">
              <h5 className="text-sm font-bold text-foreground mb-3">Shooting & Editing</h5>
              <ul className="space-y-2">
                {result.executionGuidance.shootingTips.slice(0, 2).map((t, i) => (
                  <li key={`s-${i}`} className="text-xs text-muted-foreground flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-primary mt-1 shrink-0" />{t}</li>
                ))}
                {result.executionGuidance.editingAdvice.slice(0, 2).map((t, i) => (
                  <li key={`e-${i}`} className="text-xs text-muted-foreground flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1 shrink-0" />{t}</li>
                ))}
              </ul>
            </Card>
            <Card className="p-5">
              <h5 className="text-sm font-bold text-foreground mb-3">Publish Strategy</h5>
              <div className="space-y-3">
                <div>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">Caption</span>
                  <p className="text-xs text-foreground mt-0.5">{result.executionGuidance.publishStrategy.caption}</p>
                </div>
                <div className="flex flex-wrap gap-1 mt-2">
                  {result.executionGuidance.publishStrategy.hashtags.map(tag => (
                    <span key={tag} className="text-[10px] font-medium text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-md">{tag}</span>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-2">Best Time: {result.executionGuidance.publishStrategy.bestTime}</p>
              </div>
            </Card>
          </div>
        </div>
      )}

      <ProductPickerDialog open={productPickerOpen} onClose={() => setProductPickerOpen(false)} onSelect={handleProductSelect} />
      <ScriptPickerDialog open={scriptPickerOpen} onClose={() => setScriptPickerOpen(false)} onSelect={handleScriptSelect} />
    </div>
  );
};

/* ────────── Deep Chat ────────── */
const DeepChatPanel = () => {
  const { ensureCredits, refreshBalance } = useBilling();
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
    if (!ensureCredits('DEEP_CHAT')) return;

    const userMsg: ChatMessage = { id: `u-${Date.now()}`, type: 'user', content: q, timestamp: Date.now() };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const reply = await sendDeepChat(q, [...messages, userMsg], context);
      await refreshBalance(true);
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
            <div className="flex flex-col items-center justify-center h-full text-center px-4 gap-2">
              <p className="text-2xl">🎬</p>
              <p className="text-sm text-muted-foreground">I'm your TikTok content strategist</p>
              <div className="text-xs text-muted-foreground space-y-0.5">
                <p>Deep content strategy insights</p>
                <p>Precise audience profiling</p>
                <p>Professional optimization recommendations</p>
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
            <Input placeholder="Please enter your question..." value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()} className="flex-1" />
            <Button onClick={send} disabled={loading || !input.trim()} className="rounded-full px-5 shrink-0">Send</Button>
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
    <div className="space-y-4">
      <Card className="p-4 space-y-3">
        {/* Input type toggle */}
        <div className="flex gap-2">
          <Button variant={inputType === 'text' ? 'default' : 'outline'} size="sm" className="flex-1" onClick={() => setInputType('text')}>
            Text Check ({CREDITS_MAP.VIOLATION_TEXT} CR)
          </Button>
          <Button variant={inputType === 'video' ? 'default' : 'outline'} size="sm" className="flex-1" onClick={() => setInputType('video')}>
            Video Check ({CREDITS_MAP.VIOLATION_VIDEO} CR)
          </Button>
        </div>

        {/* Platform selector */}
        <div>
          <label className="text-xs font-medium text-muted-foreground mb-1 block">Platform Rules</label>
          <div className="flex gap-1.5">
            {(['general', 'tiktok', 'douyin', 'xiaohongshu'] as PlatformRuleSet[]).map(p => (
              <Button key={p} variant={platform === p ? 'default' : 'outline'} size="sm" className="text-xs flex-1 capitalize" onClick={() => setPlatform(p)}>
                {p === 'general' ? 'General' : p === 'xiaohongshu' ? 'XHS' : p.charAt(0).toUpperCase() + p.slice(1)}
              </Button>
            ))}
          </div>
        </div>

        {inputType === 'text' ? (
          <Textarea
            placeholder="Paste your script or caption here to check for banned words..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={5}
            className="min-h-[120px]"
          />
        ) : (
          <Input
            placeholder="Paste TikTok video URL to check for violations..."
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && check()}
          />
        )}

        <Button
          onClick={check}
          disabled={loading || (inputType === 'text' ? !text.trim() : !videoUrl.trim())}
          className="w-full rounded-full bg-primary text-primary-foreground py-5"
        >
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldAlert className="mr-2 h-4 w-4" />}
          {loading ? 'Scanning...' : `Scan (${creditCost} CR)`}
        </Button>
      </Card>

      {error && <p className="text-sm text-destructive px-1">{error}</p>}

      {result && (
        <div className="space-y-4">
          {/* Summary Card */}
          <Card className="p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-foreground">
                {result.status === 'clean' ? 'Content is Clean' : 'Violations Found'}
              </h3>
              <Badge className={
                result.summary.overallRisk === 'low' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300'
                : result.summary.overallRisk === 'medium' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                : 'bg-destructive text-destructive-foreground'
              }>
                Score: {result.summary.complianceScore}/100
              </Badge>
            </div>

            {/* Stats row */}
            {result.summary.totalViolations > 0 && (
              <div className="grid grid-cols-4 gap-2">
                <div className="text-center p-2 rounded-lg bg-red-50 dark:bg-red-950/20">
                  <div className="text-lg font-bold text-red-600">{result.summary.criticalCount}</div>
                  <div className="text-[9px] text-red-600/70 uppercase">Critical</div>
                </div>
                <div className="text-center p-2 rounded-lg bg-orange-50 dark:bg-orange-950/20">
                  <div className="text-lg font-bold text-orange-600">{result.summary.highCount}</div>
                  <div className="text-[9px] text-orange-600/70 uppercase">High</div>
                </div>
                <div className="text-center p-2 rounded-lg bg-yellow-50 dark:bg-yellow-950/20">
                  <div className="text-lg font-bold text-yellow-600">{result.summary.mediumCount}</div>
                  <div className="text-[9px] text-yellow-600/70 uppercase">Medium</div>
                </div>
                <div className="text-center p-2 rounded-lg bg-blue-50 dark:bg-blue-950/20">
                  <div className="text-lg font-bold text-blue-600">{result.summary.lowCount}</div>
                  <div className="text-[9px] text-blue-600/70 uppercase">Low</div>
                </div>
              </div>
            )}

            {/* Category breakdown */}
            {result.summary.totalViolations > 0 && result.summary.categoryBreakdown && (
              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-muted-foreground uppercase">Category Breakdown</div>
                {Object.entries(result.summary.categoryBreakdown)
                  .filter(([, count]) => count > 0)
                  .map(([cat, count]) => (
                    <div key={cat} className="flex items-center gap-2">
                      <span className="text-xs text-foreground w-36 capitalize">{cat.replace(/_/g, ' ')}</span>
                      <Progress value={(count / result.summary.totalViolations) * 100} className="h-2 flex-1" />
                      <span className="text-xs font-semibold text-foreground w-6 text-right">{count}</span>
                    </div>
                  ))
                }
              </div>
            )}

            {/* Replace all button */}
            {inputType === 'text' && result.violations.length > 0 && (
              <Button variant="outline" size="sm" className="w-full" onClick={handleReplaceAll}>
                <Replace className="h-3.5 w-3.5 mr-1.5" /> Replace All Violations with Safe Alternatives
              </Button>
            )}
          </Card>

          {/* Violations grouped by severity */}
          {Object.entries(groupedViolations).map(([severity, violations]) => {
            const theme = SEVERITY_THEMES[severity as keyof typeof SEVERITY_THEMES] || SEVERITY_THEMES.medium;
            return (
              <Card key={severity} className={`p-4 space-y-3 ${theme.bg} ${theme.border} border`}>
                <div className="flex items-center gap-2">
                  <Badge className={`${severity === 'critical' || severity === 'high' ? 'bg-destructive text-destructive-foreground' : 'bg-yellow-500/20 text-yellow-700'}`}>
                    {theme.label} ({violations.length})
                  </Badge>
                </div>
                <div className="space-y-2">
                  {violations.map((v, i) => (
                    <div key={i} className="rounded-lg border border-border/50 bg-background p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1">
                          <span className={`text-sm font-semibold ${theme.color}`}>"{v.word}"</span>
                          <span className="text-xs text-muted-foreground ml-2 capitalize">{v.category.replace(/_/g, ' ')}</span>
                        </div>
                        {v.confidence > 0 && (
                          <div className="flex items-center gap-1 shrink-0">
                            <div className="w-12 h-1.5 bg-muted rounded-full overflow-hidden">
                              <div className="h-full bg-primary rounded-full" style={{ width: `${v.confidence * 100}%` }} />
                            </div>
                            <span className="text-[9px] text-muted-foreground">{Math.round(v.confidence * 100)}%</span>
                          </div>
                        )}
                      </div>
                      {v.reason && <p className="text-xs text-muted-foreground">{v.reason}</p>}
                      {v.replacement && (
                        <p className="text-xs text-primary flex items-center gap-1">
                          <RefreshCw className="h-3 w-3" /> {v.replacement}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}

          {/* General suggestions */}
          {result.suggestions.length > 0 && (
            <Card className="p-4 space-y-2">
              <h4 className="text-sm font-semibold text-foreground">Optimization Suggestions</h4>
              {result.suggestions.map((s, i) => (
                <p key={i} className="text-xs text-muted-foreground flex items-start gap-2">
                  <span className="mt-0.5 h-1.5 w-1.5 rounded-full bg-primary shrink-0" />{s}
                </p>
              ))}
            </Card>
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
  'banned-words': BannedWordsPanel,
  'library': LibraryPlaceholder,
  'settings': SettingsPlaceholder,
};

/* ────────── Main Page ────────── */
const ToolWorkspacePage = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, setShowLoginModal } = useAuth();

  const initialTab = (slug && PANEL_MAP[slug] ? slug : 'video-analyzer') as TabKey;
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);
  const [showOnboarding, setShowOnboarding] = useState(() => !localStorage.getItem('creatop_onboarded'));

  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    if (tab === 'settings') { navigate('/settings', { replace: true }); return; }
    if (tab === 'library') { navigate('/library', { replace: true }); return; }
    navigate(`/tools/${tab}/use`, { replace: true });
  };

  if (!isAuthenticated) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen items-center justify-center px-4 pt-20 pb-20">
          <Card className="mx-auto w-full max-w-sm overflow-hidden border-border/50 shadow-xl shadow-primary/5">
            <div className="relative h-28 bg-gradient-to-br from-primary/80 via-primary to-primary/60 flex items-end justify-center pb-0">
              <div className="absolute -bottom-7 flex h-14 w-14 items-center justify-center rounded-2xl bg-background shadow-lg border border-border/50">
                <span className="text-xl font-bold text-primary">C</span>
              </div>
            </div>
            <div className="flex flex-col items-center gap-1 px-6 pt-10 pb-2 text-center">
              <h2 className="text-lg font-semibold text-foreground">Sign in to continue</h2>
              <p className="text-sm text-muted-foreground">Unlock all AI-powered creator tools</p>
            </div>
            <div className="px-6 pb-6 pt-3">
              <Button onClick={() => setShowLoginModal(true)} variant="outline" className="h-12 w-full gap-3 rounded-xl text-sm font-medium border-border hover:bg-muted/60">
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.43 3.44 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </Button>
              <p className="mt-4 text-center text-[11px] text-muted-foreground/70">By continuing you agree to our Terms of Service</p>
            </div>
          </Card>
        </main>
        <Footer />
      </>
    );
  }

  const PanelComponent = PANEL_MAP[activeTab] || VideoAnalyzerPanel;

  return (
    <>
      <SEOHead title="Creatop Tools — AI TikTok Toolkit" description="Analyze videos, generate scripts, chat with AI, and check banned words." />
      <Navbar />
      <main className="min-h-screen pt-20">
        <div className="sticky top-20 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
          <div className="mx-auto max-w-3xl">
            <div className="flex overflow-x-auto scrollbar-none">
              {TABS.map((tab) => (
                <button key={tab.key} onClick={() => handleTabChange(tab.key)}
                  className={`flex-1 min-w-[70px] whitespace-nowrap px-3 py-3 text-sm font-medium transition-colors text-center ${activeTab === tab.key ? 'text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}>
                  <span className={`inline-block rounded-full px-4 py-1.5 transition-all ${activeTab === tab.key ? 'bg-primary text-primary-foreground shadow-sm' : ''}`}>{tab.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-3xl px-3 py-4 sm:px-4 sm:py-6">
          {showOnboarding && (
            <Card className="mb-4 p-4 bg-primary/5 border-primary/20 relative">
              <button onClick={() => { setShowOnboarding(false); localStorage.setItem('creatop_onboarded', '1'); }} className="absolute top-2 right-2 h-6 w-6 rounded-full hover:bg-muted flex items-center justify-center">
                <X className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
              <h4 className="font-semibold text-foreground text-sm mb-1">Welcome to Creatop Tools</h4>
              <p className="text-xs text-muted-foreground">Paste a TikTok URL to analyze videos, generate scripts, check for banned words, and chat with AI. Use the tabs above to switch between tools. Each operation costs credits shown on the buttons.</p>
            </Card>
          )}
          {TOOL_HINTS[activeTab] && <p className="mb-4 text-sm text-muted-foreground text-center">{TOOL_HINTS[activeTab]}</p>}
          <PanelComponent />
        </div>
      </main>
    </>
  );
};

export default ToolWorkspacePage;
