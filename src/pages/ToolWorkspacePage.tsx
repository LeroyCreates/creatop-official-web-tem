import { useState, useCallback, useRef, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { SEOHead } from '@/components/SEOHead';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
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

  const analyze = useCallback(async () => {
    if (!url.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await analyzeVideoByUrl(url.trim());
      setResult(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Analysis failed';
      setError(msg);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [url, toast]);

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

          {/* Scene Breakdown */}
          {result.sceneBreakdown.length > 0 && (
            <Card className="p-4 space-y-3">
              <h4 className="font-semibold text-foreground">Scene Breakdown</h4>
              <div className="space-y-3">
                {result.sceneBreakdown.map((scene, i) => (
                  <div key={i} className="border-l-2 border-primary/30 pl-3 space-y-1">
                    <Badge variant="outline" className="text-xs">{scene.timeRange}</Badge>
                    <p className="text-sm text-foreground">{scene.sceneDescription}</p>
                    {scene.originalDialogue && (
                      <p className="text-xs text-muted-foreground italic">"{scene.originalDialogue}"</p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Deep Insights */}
          {result.deepInsights?.comprehensiveAnalysis && (
            <Card className="p-4 space-y-2">
              <h4 className="font-semibold text-foreground">Deep Insights</h4>
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">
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
    audience: '',
    scene: '',
    notes: '',
    category: '',
    price: '',
  });
  const [duration, setDuration] = useState(30);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ScriptGenerationResult | null>(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const generate = useCallback(async () => {
    if (!productInfo.name.trim()) {
      toast({ title: 'Please enter product name', variant: 'destructive' });
      return;
    }
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await generateScript(productInfo, duration);
      setResult(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Generation failed';
      setError(msg);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [productInfo, duration, toast]);

  const copyScript = useCallback(() => {
    if (!result) return;
    const text = result.scenes
      .map((s) => `[${s.timeRange}]\n${s.dialogue}\n(${s.sceneDescription})`)
      .join('\n\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [result]);

  const update = (field: keyof ProductInfo, value: string) =>
    setProductInfo((prev) => ({ ...prev, [field]: value }));

  const durationOptions = [
    { value: 15, label: '15s - Quick' },
    { value: 30, label: '30s - Standard' },
    { value: 60, label: '60s - Detailed' },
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
          <div>
            <label className="text-sm font-medium text-foreground">Product Name *</label>
            <Input
              placeholder="Please enter product name"
              value={productInfo.name}
              onChange={(e) => update('name', e.target.value)}
              className="mt-1"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Product Features *</label>
            <Textarea
              placeholder="Please describe the core selling points and features in detail, e.g.: 1. Main benefits 2. Unique advantages 3. User experience"
              value={productInfo.features}
              onChange={(e) => update('features', e.target.value)}
              rows={3}
              className="mt-1"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-foreground">Target Audience</label>
            <Input
              placeholder="Who is this for?"
              value={productInfo.audience}
              onChange={(e) => update('audience', e.target.value)}
              className="mt-1"
            />
          </div>
        </div>
      </Card>

      {/* Notes */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-lg">📝</span>
          <h3 className="font-semibold text-foreground">Notes</h3>
        </div>
        <Textarea
          placeholder="Please enter script notes, such as target audience, filming environment, brand tone, notes, etc."
          value={productInfo.notes}
          onChange={(e) => update('notes', e.target.value)}
          rows={3}
        />
      </Card>

      {/* Duration selector */}
      <Card className="p-4 space-y-3">
        <label className="text-sm font-medium text-foreground">Script Duration</label>
        <select
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value))}
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:ring-2 focus:ring-ring"
        >
          {durationOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      </Card>

      {/* Generate button */}
      <Button onClick={generate} disabled={loading} className="w-full rounded-full bg-primary text-primary-foreground py-6 text-base">
        {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <FileText className="mr-2 h-5 w-5" />}
        {loading ? 'Generating…' : 'Generate Script'}
      </Button>

      {error && <p className="text-sm text-destructive px-1">{error}</p>}

      {result && (
        <Card className="p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-foreground">{result.scriptTitle}</h3>
            <Button size="sm" variant="outline" onClick={copyScript} className="rounded-full">
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span className="ml-1.5">{copied ? 'Copied' : 'Copy'}</span>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Target: {result.targetAudience} · {result.estimatedDuration}s
          </p>
          <div className="flex flex-wrap gap-1.5">
            {result.keyPoints.map((kp, i) => (
              <Badge key={i} variant="secondary" className="text-xs">{kp}</Badge>
            ))}
          </div>
          <div className="space-y-3">
            {result.scenes.map((scene, i) => (
              <div key={i} className="border-l-2 border-primary/30 pl-3 space-y-1">
                <Badge variant="outline" className="text-xs">{scene.timeRange}</Badge>
                <p className="text-sm text-foreground font-medium">{scene.dialogue}</p>
                <p className="text-xs text-muted-foreground">{scene.sceneDescription}</p>
                {scene.keyTechnique && (
                  <p className="text-xs text-primary">💡 {scene.keyTechnique}</p>
                )}
              </div>
            ))}
          </div>
          {result.productionGuide?.hashtagSuggestions && (
            <div className="flex flex-wrap gap-1.5 pt-2">
              {result.productionGuide.hashtagSuggestions.map((tag, i) => (
                <Badge key={i} className="bg-primary/10 text-primary text-xs">{tag}</Badge>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
};

/* ────────── Deep Chat ────────── */
const DeepChatPanel = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [context] = useState<DeepChatContext>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const send = useCallback(async () => {
    const q = input.trim();
    if (!q || loading) return;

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
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, type: 'ai', content: reply, timestamp: Date.now() },
      ]);
    } catch (err) {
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
  }, [input, loading, messages, context]);

  const quickPrompts = [
    "How can I raise this video's views?",
    "Who is the ideal audience for this video?",
    "Any better content ideas?",
  ];

  return (
    <div className="flex flex-col h-[calc(100dvh-140px)] sm:h-[calc(100vh-200px)]">
      {/* Chat header */}
      <Card className="flex-1 flex flex-col overflow-hidden">
        <div className="border-b border-border px-4 py-3 flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-primary" />
          <span className="font-semibold text-foreground">Deep Chat</span>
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
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BannedWordsResult | null>(null);
  const [error, setError] = useState('');
  const { toast } = useToast();

  const check = useCallback(async () => {
    if (!text.trim()) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const data = await checkBannedWords(text.trim());
      setResult(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Check failed';
      setError(msg);
      toast({ title: 'Error', description: msg, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  }, [text, toast]);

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
