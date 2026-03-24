import { useState, useCallback, useRef, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import {
  Search,
  FileText,
  MessageCircle,
  ShieldAlert,
  Loader2,
  Send,
  Copy,
  Check,
  Settings,
} from 'lucide-react';
import { analyzeVideoByUrl, type VideoAnalysisResult } from '@/services/videoAnalyzerService';
import { generateScript, type ProductInfo, type ScriptGenerationResult } from '@/services/scriptGeneratorService';
import { sendDeepChat, type ChatMessage, type DeepChatContext } from '@/services/deepChatService';
import { checkBannedWords, type BannedWordsResult } from '@/services/bannedWordsService';

/* ────────── Operation hints per tool ────────── */
const TOOL_HINTS: Record<string, string> = {
  'video-analyzer': 'Paste a TikTok video URL below to get started',
  'script-generator': 'Fill in your product details and generate a script',
  'deep-chat': 'Ask any content strategy question below',
  'banned-words': 'Paste your text to scan for restricted words',
};

/* ────────── Tab config ────────── */
const TABS = [
  { key: 'video-analyzer', label: 'Analysis', icon: Search },
  { key: 'script-generator', label: 'Scripts', icon: FileText },
  { key: 'banned-words', label: 'Checks', icon: ShieldAlert },
  { key: 'deep-chat', label: 'Chat', icon: MessageCircle },
  { key: 'settings', label: 'Settings', icon: Settings },
] as const;

type TabKey = (typeof TABS)[number]['key'];

/* ────────── Video Analyzer ────────── */
const VideoAnalyzerPanel = () => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<VideoAnalysisResult | null>(null);
  const [error, setError] = useState('');
  const { toast } = useToast();
  const { requireCredits, refreshBalance } = useAuth();

  const analyze = useCallback(async () => {
    if (!url.trim()) return;
    if (!requireCredits(1)) return;
    
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await analyzeVideoByUrl(url.trim());
      await refreshBalance();
      setResult(data);
      try {
        localStorage.setItem('creatop_last_analysis', JSON.stringify({
           shareUrl: url.trim(),
           result: data
        }));
      } catch (e) { console.warn("Could not save analysis to local storage", e); }
    } catch (err) {
      if (err instanceof Error && err.message.includes('Insufficient credits')) {
         requireCredits(1); return;
      }
      const msg = err instanceof Error ? err.message : 'Analysis failed';
      setError(msg);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [url, toast, requireCredits, refreshBalance]);

  return (
    <div className="space-y-4">
      {/* Input */}
      <Card className="p-4">
        <Input
          placeholder="Paste TikTok video URL..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && analyze()}
          className="mb-3"
        />
        <Button onClick={analyze} disabled={loading || !url.trim()} className="w-full rounded-full bg-primary">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
          {loading ? 'Analyzing…' : 'Analyze'}
        </Button>
      </Card>

      {error && <p className="text-sm text-destructive px-1">{error}</p>}

      {loading && (
        <Card className="flex flex-col items-center justify-center py-16 px-4">
          <Loader2 className="h-10 w-10 animate-spin text-primary mb-4" />
          <p className="font-semibold text-foreground text-lg">Analyzing in background...</p>
          <p className="text-sm text-muted-foreground mt-1">Connecting to AI analysis service... Estimated 2-3 minutes</p>
        </Card>
      )}

      {result && (
        <div className="space-y-4">
          {/* Video Overview */}
          <Card className="p-4 space-y-3">
            <div className="flex items-center gap-2 text-foreground">
              <span className="text-lg">📹</span>
              <h3 className="font-semibold">Video Overview</h3>
            </div>

            {/* Performance stats */}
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

            {/* Core Analysis */}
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

            {/* Key Highlights */}
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase text-amber-600 tracking-wide">Key Highlights</div>
              <p className="text-sm text-muted-foreground rounded-lg bg-amber-50/50 dark:bg-amber-950/20 p-3 border border-amber-200/30">
                {result.videoOverview.coreHotspots}
              </p>
            </div>

            {/* Popular Factors */}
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

            {/* Key Highlights list */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-amber-600 flex items-center gap-1">⭐ Key Highlights</div>
              {result.videoSuggestions.optimizationAdvice.slice(0, 3).map((adv, i) => (
                <div key={i} className="rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/30 px-3 py-2.5">
                  <div className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" />
                    <span className="text-sm text-foreground">{adv.title}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Professional Optimizations */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-primary flex items-center gap-1">📈 Professional Optimizations</div>
              {result.videoSuggestions.optimizationAdvice.slice(3).map((adv, i) => (
                <div key={i} className="rounded-lg bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200/30 px-3 py-2.5 space-y-1">
                  <div className="flex items-start gap-2">
                    <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-primary" />
                    <span className="text-sm font-medium text-foreground">{adv.title}</span>
                  </div>
                  <p className="text-xs text-muted-foreground pl-4">{adv.description}：{adv.implementation}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Scene Breakdown timeline */}
          {result.sceneBreakdown.length > 0 && (
            <Card className="p-4 space-y-4">
              <h4 className="font-semibold text-foreground text-lg">Scene Breakdown Timeline</h4>
              
              <div className="relative border-l-2 border-primary/20 ml-2 space-y-6 pb-2">
                {result.sceneBreakdown.map((scene, i) => (
                  <div key={i} className="relative pl-6">
                    <div className="absolute -left-[9px] top-1 h-4 w-4 rounded-full border-2 border-background bg-primary" />
                    
                    <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
                       <div className="bg-muted px-4 py-2 border-b border-border flex items-center justify-between">
                          <Badge variant="default" className="text-xs font-mono">{scene.timeRange}</Badge>
                          {scene.duration > 0 && <span className="text-xs font-medium text-muted-foreground">{scene.duration}s</span>}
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
              <p className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                {result.deepInsights.comprehensiveAnalysis}
              </p>
            </Card>
          )}
        </div>
      )}
    </div>
  );
};

/* ────────── Script Generator ────────── */
const ScriptGeneratorPanel = () => {
  const [productInfo, setProductInfo] = useState<ProductInfo>({
    name: '',
    features: '',
    category: '',
    audience: '',
    notes: '',
    frameworkType: 'Hook-Body-CTA',
  });
  const [duration, setDuration] = useState(30);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScriptGenerationResult | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const { requireCredits, refreshBalance } = useAuth();

  const generate = useCallback(async () => {
    if (!productInfo.name.trim()) {
      toast({ title: 'Please enter product name', variant: 'destructive' });
      return;
    }
    if (!requireCredits(1)) return;
    
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await generateScript(productInfo, duration);
      await refreshBalance();
      setResult(data);
    } catch (err) {
      if (err instanceof Error && err.message.includes('Insufficient credits')) {
         requireCredits(1); return;
      }
      const msg = err instanceof Error ? err.message : 'Generation failed';
      setError(msg);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [productInfo, duration, toast, requireCredits, refreshBalance]);

  const copyScript = useCallback(() => {
    if (!result) return;
    const text = result.scriptContent.scenes
      .map((s) => `[${s.timeRange}] ${s.sceneType}\n🔊 Dialogue: ${s.originalDialogue}\n👀 Visuals: ${s.visualDescription}\n🎬 Direction: ${s.visualDirection}`)
      .join('\n\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [result]);

  const update = (field: keyof ProductInfo, value: string) =>
    setProductInfo((prev) => ({ ...prev, [field]: value }));

  const durationOptions = [
    { value: 15, label: '15s - Quick Impact' },
    { value: 30, label: '30s - Standard Viral' },
    { value: 60, label: '60s - Deep Dive' },
  ];

  const frameworkOptions = [
    { value: 'Hook-Body-CTA', label: 'Hook > Body > CTA (Classic)' },
    { value: 'AIDA', label: 'AIDA (Attention > Interest > Desire > Action)' },
    { value: 'Problem-Agitate-Solve', label: 'PAS (Problem > Agitate > Solve)' },
    { value: 'Before-After-Bridge', label: 'BAB (Before > After > Bridge)' },
  ];

  return (
    <div className="space-y-4">
      {/* Product Info Card */}
      <Card className="p-4 space-y-4">
        <div className="flex items-center gap-2">
          <span className="text-lg">📦</span>
          <h3 className="font-semibold text-foreground">Apply Product Information</h3>
        </div>

        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Product Name *</label>
              <Input
                placeholder="E.g. Glow Serum"
                value={productInfo.name}
                onChange={(e) => update('name', e.target.value)}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Category</label>
              <Input
                placeholder="E.g. Beauty / Skincare"
                value={productInfo.category}
                onChange={(e) => update('category', e.target.value)}
                className="mt-1"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-foreground">Script Framework</label>
              <select
                className="mt-1 flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                value={productInfo.frameworkType}
                onChange={(e) => update('frameworkType', e.target.value)}
              >
                {frameworkOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Target Duration</label>
              <div className="mt-1 grid grid-cols-3 gap-2">
                {durationOptions.map((opt) => (
                  <Button
                    key={opt.value}
                    variant={duration === opt.value ? 'default' : 'outline'}
                    size="sm"
                    className="w-full text-xs"
                    onClick={() => setDuration(opt.value)}
                  >
                    {opt.label.split(' ')[0]}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div>
             <label className="text-sm font-medium text-foreground">Core Features / Selling Points</label>
             <Textarea
               placeholder="What makes it special?"
               value={productInfo.features}
               onChange={(e) => update('features', e.target.value)}
               className="mt-1 resize-none bg-muted/30"
               rows={2}
             />
          </div>

          <Collapsible>
            <CollapsibleTrigger className="text-xs font-medium text-primary hover:underline">
              + Advanced Options (Audience & Notes)
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-3 space-y-3">
              <div>
                <label className="text-sm font-medium text-foreground">Target Audience</label>
                <Input
                  placeholder="Who is this for?"
                  value={productInfo.audience}
                  onChange={(e) => update('audience', e.target.value)}
                  className="mt-1 bg-muted/30"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground">Additional Notes</label>
                <Input
                  placeholder="Any specific style or constraints?"
                  value={productInfo.notes}
                  onChange={(e) => update('notes', e.target.value)}
                  className="mt-1 bg-muted/30"
                />
              </div>
            </CollapsibleContent>
          </Collapsible>
          
          <Button onClick={generate} disabled={loading} className="w-full h-11 text-base rounded-xl font-semibold shadow-lg shadow-primary/20">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Generating (approx. 10-20s)...
              </>
            ) : (
              <>
                <Send className="mr-2 h-5 w-5" />
                Generate Script
              </>
            )}
          </Button>

          {error && <p className="text-sm font-medium text-destructive mt-2 bg-destructive/10 p-3 rounded-lg border border-destructive/20">{error}</p>}
        </div>
      </Card>

      {/* Result Area */}
      {result && (
        <div className="space-y-4 animate-fade-in">
          {/* Top Level Scores */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
             <Card className="p-4 flex flex-col items-center justify-center bg-gradient-to-br from-primary/10 to-transparent border-primary/20">
                <span className="text-xs text-muted-foreground font-semibold uppercase">Viral Potential</span>
                <span className="text-2xl font-black text-primary mt-1">{result.scriptContent.metadata.viralScore}/10</span>
             </Card>
             <Card className="p-4 flex flex-col items-center justify-center bg-gradient-to-br from-emerald-500/10 to-transparent border-emerald-500/20">
                <span className="text-xs text-muted-foreground font-semibold uppercase">Conversion</span>
                <span className="text-2xl font-black text-emerald-600 mt-1">{result.scriptContent.metadata.conversionScore}/10</span>
             </Card>
             <Card className="p-4 flex flex-col items-center justify-center col-span-2 sm:col-span-2">
                <span className="text-xs text-muted-foreground font-semibold uppercase">Content Strategy</span>
                <span className="text-sm font-medium text-foreground text-center mt-1 line-clamp-2">{result.categoryOptimization.contentStrategy}</span>
             </Card>
          </div>

          {/* Script Content */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-foreground text-lg">{result.scriptContent.metadata.title}</h4>
              <Button size="sm" variant="secondary" onClick={copyScript} className="h-8 shadow-sm">
                {copied ? <Check className="mr-1.5 h-4 w-4 text-emerald-500" /> : <Copy className="mr-1.5 h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy Script'}
              </Button>
            </div>
            
            <div className="relative space-y-5">
              {result.scriptContent.scenes.map((scene, i) => (
                <div key={i} className="flex flex-col sm:flex-row gap-4 border border-border/70 rounded-xl p-4 bg-muted/10 relative overflow-hidden">
                  <div className="absolute top-0 bottom-0 left-0 w-1.5 bg-primary rounded-l-xl"></div>
                   
                  <div className="sm:w-1/4 shrink-0 flex flex-col gap-2">
                     <div className="flex items-center gap-2">
                        <Badge variant="default" className="text-xs font-mono">{scene.timeRange}</Badge>
                        <Badge variant="outline" className="text-[10px] uppercase">{scene.sceneType}</Badge>
                     </div>
                     <span className="text-xs text-muted-foreground">🕒 {scene.duration}s</span>
                  </div>

                  <div className="flex-1 space-y-3">
                     {/* Visuals */}
                     <div className="bg-muted p-2.5 rounded-lg border border-border/50">
                        <div className="flex items-center gap-1 mb-1">
                           <span className="text-[10px] font-bold text-primary uppercase tracking-wide">👀 Visuals & Actions</span>
                        </div>
                        <p className="text-sm font-medium text-foreground">{scene.visualDescription}</p>
                        {scene.characterActions && <p className="text-xs text-muted-foreground mt-1">{scene.characterActions}</p>}
                     </div>

                     {/* Audio / Dialogue */}
                     <div className="bg-amber-50/50 dark:bg-amber-950/20 p-2.5 rounded-lg border border-amber-200/30">
                        <div className="flex items-center gap-1 mb-1">
                           <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wide">🔊 Voiceover / Dialogue</span>
                        </div>
                        <p className="text-sm italic font-medium text-foreground">"{scene.originalDialogue}"</p>
                        {scene.subtitleText && (
                            <p className="text-xs font-mono text-muted-foreground mt-2 bg-background/50 p-1 rounded inline-block">[Sub: {scene.subtitleText}]</p>
                        )}
                     </div>

                     {/* Direction & Product */}
                     <div className="flex flex-col sm:flex-row gap-2 pt-1 border-t border-border/40">
                         {scene.visualDirection && (
                           <div className="flex-1">
                             <div className="text-[10px] font-bold text-blue-500 uppercase tracking-wide">🎬 Direction</div>
                             <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{scene.visualDirection}</p>
                           </div>
                         )}
                         {scene.productionNotes && (
                           <div className="flex-1 border-t sm:border-t-0 sm:border-l border-border/40 pt-2 sm:pt-0 sm:pl-2">
                             <div className="text-[10px] font-bold text-emerald-500 uppercase tracking-wide">✨ Tips</div>
                             <p className="text-xs text-muted-foreground leading-relaxed mt-0.5">{scene.productionNotes}</p>
                           </div>
                         )}
                     </div>
                  </div>
                </div>
              ))}
            </div>

            {/* CTA Design */}
            <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
               <div>
                  <h5 className="text-sm font-bold text-primary uppercase tracking-wide mb-1">Target CTA ({result.scriptContent.ctaDesign.timing})</h5>
                  <p className="text-base font-semibold text-foreground">{result.scriptContent.ctaDesign.primary}</p>
               </div>
               <Badge variant="secondary">{result.scriptContent.ctaDesign.style}</Badge>
            </div>
          </Card>

          {/* Execution Guidance */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <Card className="p-5 bg-card border-border">
                <h5 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">🎥 Shooting & Editing</h5>
                <ul className="space-y-2">
                   {result.executionGuidance.shootingTips.slice(0, 2).map((t, i) => (
                      <li key={`s-${i}`} className="text-xs text-muted-foreground flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-primary mt-1 shrink-0" />{t}</li>
                   ))}
                   {result.executionGuidance.editingAdvice.slice(0, 2).map((t, i) => (
                      <li key={`e-${i}`} className="text-xs text-muted-foreground flex items-start gap-2"><div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1 shrink-0" />{t}</li>
                   ))}
                </ul>
             </Card>
             <Card className="p-5 bg-card border-border">
                <h5 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">🚀 Publish Strategy</h5>
                <div className="space-y-3">
                   <div>
                      <span className="text-[10px] font-bold text-muted-foreground uppercase">Recommended Caption</span>
                      <p className="text-xs text-foreground mt-0.5">{result.executionGuidance.publishStrategy.caption}</p>
                   </div>
                   <div className="flex flex-wrap gap-1 mt-2">
                      {result.executionGuidance.publishStrategy.hashtags.map(tag => (
                         <span key={tag} className="text-[10px] font-medium text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-md">{tag}</span>
                      ))}
                   </div>
                   <p className="text-xs text-muted-foreground mt-2">⏰ Best Time: {result.executionGuidance.publishStrategy.bestTime}</p>
                </div>
             </Card>
          </div>
        </div>
      )}
    </div>
  );
};
/* ────────── Deep Chat ────────── */
const DeepChatPanel = () => {
  const { requireCredits, refreshBalance } = useAuth();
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
        setContext({
           videoTitle: result?.videoOverview?.title,
           videoSummary: result?.videoOverview?.contentSummary,
           analysisResult: result
        });
      }
    } catch {}
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = useCallback(async () => {
    const q = input.trim();
    if (!q || loading) return;
    if (!requireCredits(1)) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      type: 'user',
      content: q,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const reply = await sendDeepChat(q, [...messages, userMsg], context);
      await refreshBalance();
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, type: 'ai', content: reply, timestamp: Date.now() },
      ]);
    } catch (err) {
      if (err instanceof Error && err.message.includes('Insufficient credits')) {
         requireCredits(1); return;
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          type: 'ai',
          content: `Error: ${err instanceof Error ? err.message : 'Failed'}`,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  }, [input, loading, messages, context, requireCredits, refreshBalance]);

  const quickPrompts = [
    "How can I raise this video's views?",
    "Who is the ideal audience for this video?",
    "Any better content ideas?",
  ];

  return (
    <div className="flex flex-col h-[calc(100dvh-140px)] sm:h-[calc(100vh-200px)]">
      {/* Chat header */}
      <Card className="flex-1 flex flex-col overflow-hidden">
        <div className="border-b border-border px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
             <MessageCircle className="h-5 w-5 text-primary" />
             <span className="font-semibold text-foreground">Deep Chat</span>
          </div>
          {context?.videoTitle && (
            <div className="flex items-center gap-1 text-xs px-2 py-0.5 bg-primary/10 text-primary rounded-md truncate max-w-[200px] sm:max-w-sm">
              <span className="shrink-0">{context.videoTitle}</span>
            </div>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-3">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center px-4 gap-2">
              <p className="text-2xl">🎬</p>
              <p className="text-sm text-muted-foreground">I'm your TikTok content strategist</p>
              <div className="text-xs text-muted-foreground space-y-0.5">
                <p>Based on the analysis I can help with:</p>
                <p>• Deep content strategy insights</p>
                <p>• Precise audience profiling</p>
                <p>• Professional optimization recommendations</p>
              </div>
              <p className="text-xs text-muted-foreground mt-2 italic">Ask a question to start the conversation...</p>
            </div>
          )}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-sm ${
                  msg.type === 'user'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-foreground'
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-2xl px-4 py-3">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="border-t border-border p-3 space-y-2 bg-background">
          <div className="flex gap-2">
            <Input
              placeholder="Please enter your question..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
              className="flex-1"
            />
            <Button onClick={send} disabled={loading || !input.trim()} className="rounded-full px-5 shrink-0">
              Send
            </Button>
          </div>

          {/* Quick prompts */}
          {messages.length === 0 && (
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground flex items-center gap-1">💡 Quick prompts:</p>
              <div className="flex flex-wrap gap-1.5">
                {quickPrompts.map((p, i) => (
                  <button
                    key={i}
                    onClick={() => { setInput(p); }}
                    className="rounded-full border border-dashed border-border px-3 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

/* ────────── Banned Words Checker ────────── */
const BannedWordsPanel = () => {
  const { requireCredits, refreshBalance } = useAuth();
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BannedWordsResult | null>(null);
  const [error, setError] = useState('');
  const { toast } = useToast();

  const check = useCallback(async () => {
    if (!text.trim() || loading) return;
    if (!requireCredits(1)) return;
    
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await checkBannedWords(text.trim());
      await refreshBalance();
      setResult(data);
    } catch (err) {
      if (err instanceof Error && err.message.includes('Insufficient credits')) {
         requireCredits(1); return;
      }
      const msg = err instanceof Error ? err.message : 'Check failed';
      setError(msg);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [text, toast, loading, requireCredits, refreshBalance]);

  const severityColor: Record<string, string> = {
    critical: 'bg-destructive text-destructive-foreground',
    high: 'bg-destructive/80 text-destructive-foreground',
    medium: 'bg-accent/20 text-accent-foreground',
    low: 'bg-muted text-muted-foreground',
  };

  return (
    <div className="space-y-4">
      <Card className="p-4 space-y-3">
        <Textarea
          placeholder="Paste your script or caption here to check for banned words..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          className="min-h-[120px]"
        />
        <Button onClick={check} disabled={loading || !text.trim()} className="w-full rounded-full bg-primary text-primary-foreground py-5">
          {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldAlert className="mr-2 h-4 w-4" />}
          {loading ? 'Scanning…' : 'Scan for Banned Words'}
        </Button>
      </Card>

      {error && <p className="text-sm text-destructive px-1">{error}</p>}

      {result && (
        <Card className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">
              {result.status === 'clean' ? '✅ Content is Clean' : '⚠️ Violations Found'}
            </h3>
            <Badge
              className={
                result.summary.overallRisk === 'low'
                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300'
                  : result.summary.overallRisk === 'medium'
                    ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                    : 'bg-destructive text-destructive-foreground'
              }
            >
              Score: {result.summary.complianceScore}/100
            </Badge>
          </div>

          {result.violations.length > 0 && (
            <div className="space-y-2">
              {result.violations.map((v, i) => (
                <div key={i} className="flex flex-col gap-2 rounded-lg border border-border p-3">
                  <Badge className={severityColor[v.severity] || ''} variant="secondary">
                    {v.severity}
                  </Badge>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">"{v.word}"</p>
                    <p className="text-xs text-muted-foreground">{v.category}</p>
                    <p className="text-xs text-primary">→ {v.suggestion}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {result.suggestions.length > 0 && (
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-foreground">Suggestions</h4>
              {result.suggestions.map((s, i) => (
                <p key={i} className="text-xs text-muted-foreground">• {s}</p>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

/* ────────── Settings placeholder (redirect to /settings) ────────── */
const SettingsPlaceholder = () => {
  const navigate = useNavigate();
  useEffect(() => {
    navigate('/settings', { replace: true });
  }, [navigate]);
  return null;
};

/* ────────── Panel map ────────── */
const PANEL_MAP: Record<string, React.FC> = {
  'video-analyzer': VideoAnalyzerPanel,
  'script-generator': ScriptGeneratorPanel,
  'deep-chat': DeepChatPanel,
  'banned-words': BannedWordsPanel,
  'settings': SettingsPlaceholder,
};

/* ────────── Main Page ────────── */
const ToolWorkspacePage = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, setShowLoginModal } = useAuth();

  // Determine initial tab from slug, default to video-analyzer
  const initialTab = (slug && PANEL_MAP[slug] ? slug : 'video-analyzer') as TabKey;
  const [activeTab, setActiveTab] = useState<TabKey>(initialTab);

  // Sync URL when tab changes
  const handleTabChange = (tab: TabKey) => {
    setActiveTab(tab);
    if (tab === 'settings') {
      navigate('/settings', { replace: true });
      return;
    }
    navigate(`/tools/${tab}/use`, { replace: true });
  };

  if (!isAuthenticated) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen items-center justify-center px-4 pt-20 pb-20">
          <Card className="mx-auto w-full max-w-sm overflow-hidden border-border/50 shadow-xl shadow-primary/5">
            {/* Decorative header band */}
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
              <Button
                onClick={() => setShowLoginModal(true)}
                variant="outline"
                className="h-12 w-full gap-3 rounded-xl text-sm font-medium border-border hover:bg-muted/60 transition-colors"
              >
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 0 0 1 12c0 1.77.43 3.44 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </Button>
              <p className="mt-4 text-center text-[11px] text-muted-foreground/70">
                By continuing you agree to our Terms of Service
              </p>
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
        {/* Tab bar — sticky below navbar */}
        <div className="sticky top-20 z-40 border-b border-border bg-background/95 backdrop-blur-sm">
          <div className="mx-auto max-w-3xl">
            <div className="flex overflow-x-auto scrollbar-none">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => handleTabChange(tab.key)}
                  className={`flex-1 min-w-[70px] whitespace-nowrap px-3 py-3 text-sm font-medium transition-colors text-center ${
                    activeTab === tab.key
                      ? 'text-primary-foreground'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  <span
                    className={`inline-block rounded-full px-4 py-1.5 transition-all ${
                      activeTab === tab.key
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : ''
                    }`}
                  >
                    {tab.label}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Panel content */}
        <div className="mx-auto max-w-3xl px-3 py-4 sm:px-4 sm:py-6">
          {TOOL_HINTS[activeTab] && (
            <p className="mb-4 text-sm text-muted-foreground text-center">{TOOL_HINTS[activeTab]}</p>
          )}
          <PanelComponent />
        </div>
      </main>
    </>
  );
};

export default ToolWorkspacePage;
