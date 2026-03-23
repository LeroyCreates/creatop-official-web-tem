import { useState, useCallback } from 'react';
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
  ArrowLeft,
  Search,
  FileText,
  MessageCircle,
  ShieldAlert,
  Loader2,
  Send,
  Copy,
  Check,
} from 'lucide-react';
import { analyzeVideoByUrl, type VideoAnalysisResult } from '@/services/videoAnalyzerService';
import { generateScript, type ProductInfo, type ScriptGenerationResult } from '@/services/scriptGeneratorService';
import { sendDeepChat, type ChatMessage, type DeepChatContext } from '@/services/deepChatService';
import { checkBannedWords, type BannedWordsResult } from '@/services/bannedWordsService';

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
    <div className="space-y-6">
      <div className="flex gap-3">
        <Input
          placeholder="Paste TikTok video URL..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && analyze()}
          className="flex-1"
        />
        <Button onClick={analyze} disabled={loading || !url.trim()}>
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
          <span className="ml-2">{loading ? 'Analyzing…' : 'Analyze'}</span>
        </Button>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {result && (
        <div className="space-y-4">
          {/* Overview */}
          <Card className="p-6 space-y-3">
            <h3 className="text-lg font-semibold text-foreground">{result.videoOverview.title}</h3>
            <div className="flex flex-wrap gap-2">
              {result.videoOverview.contentTags.map((tag, i) => (
                <Badge key={i} variant="secondary">{tag}</Badge>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">{result.videoOverview.contentSummary}</p>

            {result.videoOverview.performance && (
              <div className="grid grid-cols-4 gap-3 pt-2">
                {Object.entries(result.videoOverview.performance).map(([k, v]) => (
                  <div key={k} className="text-center">
                    <div className="text-sm font-medium text-foreground">{v}</div>
                    <div className="text-xs text-muted-foreground capitalize">{k}</div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Core Analysis */}
          <Card className="p-6 space-y-3">
            <h4 className="font-semibold text-foreground">Core Hotspots</h4>
            <p className="text-sm text-muted-foreground">{result.videoOverview.coreHotspots}</p>
            <h4 className="font-semibold text-foreground">Popular Factors</h4>
            <p className="text-sm text-muted-foreground">{result.videoOverview.popularFactors}</p>
          </Card>

          {/* Scene Breakdown */}
          {result.sceneBreakdown.length > 0 && (
            <Card className="p-6 space-y-3">
              <h4 className="font-semibold text-foreground">Scene Breakdown</h4>
              <div className="space-y-3">
                {result.sceneBreakdown.map((scene, i) => (
                  <div key={i} className="border-l-2 border-primary/30 pl-4 space-y-1">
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

          {/* Suggestions */}
          <Card className="p-6 space-y-3">
            <h4 className="font-semibold text-foreground">Optimization Advice</h4>
            {result.videoSuggestions.optimizationAdvice.map((adv, i) => (
              <div key={i} className="space-y-1">
                <p className="text-sm font-medium text-foreground">{adv.title}</p>
                <p className="text-xs text-muted-foreground">{adv.description}</p>
                <p className="text-xs text-primary">{adv.implementation}</p>
              </div>
            ))}
          </Card>

          {/* Deep Insights */}
          {result.deepInsights?.comprehensiveAnalysis && (
            <Card className="p-6 space-y-2">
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
      toast({ title: 'Please enter a product name', variant: 'destructive' });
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

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input placeholder="Product name *" value={productInfo.name} onChange={(e) => update('name', e.target.value)} />
        <Input placeholder="Category" value={productInfo.category} onChange={(e) => update('category', e.target.value)} />
        <Input placeholder="Price" value={productInfo.price} onChange={(e) => update('price', e.target.value)} />
        <Input
          type="number"
          placeholder="Duration (seconds)"
          value={duration}
          onChange={(e) => setDuration(Number(e.target.value) || 30)}
        />
      </div>
      <Textarea
        placeholder="Core features & selling points"
        value={productInfo.features}
        onChange={(e) => update('features', e.target.value)}
        rows={2}
      />
      <Textarea
        placeholder="Target audience"
        value={productInfo.audience}
        onChange={(e) => update('audience', e.target.value)}
        rows={2}
      />
      <Textarea
        placeholder="Additional notes (optional)"
        value={productInfo.notes}
        onChange={(e) => update('notes', e.target.value)}
        rows={2}
      />

      <Button onClick={generate} disabled={loading}>
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
        {loading ? 'Generating…' : 'Generate Script'}
      </Button>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {result && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">{result.scriptTitle}</h3>
            <Button size="sm" variant="outline" onClick={copyScript}>
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span className="ml-1.5">{copied ? 'Copied' : 'Copy'}</span>
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Target: {result.targetAudience} · {result.estimatedDuration}s
          </p>
          <div className="flex flex-wrap gap-2">
            {result.keyPoints.map((kp, i) => (
              <Badge key={i} variant="secondary">{kp}</Badge>
            ))}
          </div>
          <div className="space-y-3">
            {result.scenes.map((scene, i) => (
              <div key={i} className="border-l-2 border-primary/30 pl-4 space-y-1">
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
            <div className="flex flex-wrap gap-2 pt-2">
              {result.productionGuide.hashtagSuggestions.map((tag, i) => (
                <Badge key={i} className="bg-primary/10 text-primary">{tag}</Badge>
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

  return (
    <div className="flex flex-col h-[60vh]">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-4">
        {messages.length === 0 && (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-muted-foreground">
              Ask any question about TikTok content strategy…
            </p>
          </div>
        )}
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${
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
      </div>

      {/* Input */}
      <div className="flex gap-3 pt-3 border-t border-border">
        <Input
          placeholder="Type your question…"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
          className="flex-1"
        />
        <Button onClick={send} disabled={loading || !input.trim()} size="icon">
          <Send className="h-4 w-4" />
        </Button>
      </div>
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
    <div className="space-y-6">
      <Textarea
        placeholder="Paste your script or caption here to check for banned words..."
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={6}
      />
      <Button onClick={check} disabled={loading || !text.trim()}>
        {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ShieldAlert className="mr-2 h-4 w-4" />}
        {loading ? 'Scanning…' : 'Scan for Banned Words'}
      </Button>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {result && (
        <Card className="p-6 space-y-4">
          {/* Score */}
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">
              {result.status === 'clean' ? '✅ Content is Clean' : '⚠️ Violations Found'}
            </h3>
            <Badge
              className={
                result.summary.overallRisk === 'low'
                  ? 'bg-green-100 text-green-800'
                  : result.summary.overallRisk === 'medium'
                    ? 'bg-yellow-100 text-yellow-800'
                    : 'bg-destructive text-destructive-foreground'
              }
            >
              Score: {result.summary.complianceScore}/100
            </Badge>
          </div>

          {/* Violations */}
          {result.violations.length > 0 && (
            <div className="space-y-2">
              {result.violations.map((v, i) => (
                <div key={i} className="flex items-start gap-3 rounded-lg border border-border p-3">
                  <Badge className={severityColor[v.severity] || ''} variant="secondary">
                    {v.severity}
                  </Badge>
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium text-foreground">"{v.word}"</p>
                    <p className="text-xs text-muted-foreground">{v.category}</p>
                    <p className="text-xs text-primary">→ {v.suggestion}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Suggestions */}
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

/* ────────── Tool Config ────────── */
const TOOL_CONFIG: Record<
  string,
  { title: string; icon: typeof Search; component: React.FC }
> = {
  'video-analyzer': { title: 'Video Analyzer', icon: Search, component: VideoAnalyzerPanel },
  'script-generator': { title: 'Script Generator', icon: FileText, component: ScriptGeneratorPanel },
  'deep-chat': { title: 'Deep Chat', icon: MessageCircle, component: DeepChatPanel },
  'banned-words': { title: 'Banned Words Checker', icon: ShieldAlert, component: BannedWordsPanel },
};

/* ────────── Page ────────── */
const ToolWorkspacePage = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, setShowLoginModal } = useAuth();
  const tool = slug ? TOOL_CONFIG[slug] : null;

  if (!tool) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen items-center justify-center pt-20">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-foreground">Tool not found</h1>
            <Button asChild variant="outline" className="mt-4 rounded-full">
              <Link to="/tools">← Back to Tools</Link>
            </Button>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <Navbar />
        <main className="flex min-h-screen flex-col items-center justify-center gap-4 pt-20">
          <p className="text-muted-foreground">Please sign in to use this tool.</p>
          <Button onClick={() => setShowLoginModal(true)}>Sign In</Button>
        </main>
        <Footer />
      </>
    );
  }

  const Icon = tool.icon;
  const ToolComponent = tool.component;

  return (
    <>
      <SEOHead title={`${tool.title} — Creatop.ai`} description={`Use ${tool.title} to level up your TikTok content.`} />
      <Navbar />
      <main className="min-h-screen pt-20 pb-16">
        <div className="container mx-auto max-w-3xl px-4">
          {/* Header */}
          <div className="mb-8 pt-6">
            <button
              onClick={() => navigate(`/tools/${slug}`)}
              className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to {tool.title}
            </button>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Icon className="h-5 w-5" />
              </div>
              <h1 className="text-2xl font-bold text-foreground">{tool.title}</h1>
            </div>
          </div>

          {/* Tool workspace */}
          <ToolComponent />
        </div>
      </main>
      <Footer />
    </>
  );
};

export default ToolWorkspacePage;
