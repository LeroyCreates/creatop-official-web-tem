import { useState, useEffect, useCallback, useRef } from 'react';
import { RotateCcw, History, Check, X, QrCode, ExternalLink, ChevronDown, Download, Trash2, Link as LinkIcon } from 'lucide-react';
import FreeToolHero from '@/components/FreeToolHero';
import {
  ToolPanel,
  CopyButton,
  SuccessConfetti,
  EmptyState,
} from '@/components/free-tools';

interface HistoryEntry {
  url: string;
  timestamp: number;
  id: string;
}

interface BulkEntry {
  campaign: string;
  source: string;
  medium: string;
  content?: string;
}

interface ParameterGuideItem {
  key: string;
  name: string;
  description: string;
  examples: string[];
}

// Simple QR Code generator using canvas
const generateQRCode = (text: string, size: number = 200): string => {
  try {
    // Fallback to placeholder QR - in production use qrcode.js or similar library
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';

    // Draw simple QR-like pattern based on text hash
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#000000';

    // Position markers (3x3 squares)
    const drawMarker = (x: number, y: number) => {
      ctx.fillRect(x, y, 7, 7);
      ctx.clearRect(x + 2, y + 2, 3, 3);
    };
    drawMarker(0, 0);
    drawMarker(size - 21, 0);
    drawMarker(0, size - 21);

    // Simple hash-based pattern
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      hash = ((hash << 5) - hash) + text.charCodeAt(i);
      hash = hash & hash; // Convert to 32bit integer
    }

    const random = Math.abs(hash) % 256;
    for (let i = 0; i < size; i += 8) {
      for (let j = 0; j < size; j += 8) {
        if ((Math.random() * 256) < random && i > 21 && j > 21 && i < size - 21 && j < size - 21) {
          ctx.fillRect(i, j, 8, 8);
        }
      }
    }

    return canvas.toDataURL();
  } catch {
    return '';
  }
};

const UtmBuilder = () => {
  const [baseUrl, setBaseUrl] = useState('');
  const [source, setSource] = useState('');
  const [medium, setMedium] = useState('');
  const [campaign, setCampaign] = useState('');
  const [content, setContent] = useState('');
  const [term, setTerm] = useState('');
  const [finalUrl, setFinalUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [urlValidationError, setUrlValidationError] = useState('');
  const [expandedGuide, setExpandedGuide] = useState<string | null>(null);
  const [showBulkMode, setShowBulkMode] = useState(false);
  const [bulkEntries, setBulkEntries] = useState<BulkEntry[]>([
    { campaign: '', source: '', medium: '' }
  ]);
  const [qrCode, setQrCode] = useState('');
  const [showQR, setShowQR] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const parameterGuide: ParameterGuideItem[] = [
    {
      key: 'source',
      name: 'Campaign Source',
      description: 'The referrer of the traffic (e.g., search engine, website, social platform)',
      examples: ['google', 'facebook', 'tiktok', 'instagram', 'newsletter']
    },
    {
      key: 'medium',
      name: 'Campaign Medium',
      description: 'The marketing medium used (e.g., organic search, paid search, email, social)',
      examples: ['cpc', 'organic', 'email', 'social', 'referral', 'display']
    },
    {
      key: 'campaign',
      name: 'Campaign Name',
      description: 'The specific name of the campaign (required for tracking)',
      examples: ['spring_sale', 'product_launch', 'q1_2024', 'seasonal_promo']
    },
    {
      key: 'content',
      name: 'Campaign Content',
      description: 'Used to track different versions/variants of the same ad or call-to-action',
      examples: ['banner_v1', 'video_ad', 'button_blue', 'copy_variant_a']
    },
    {
      key: 'term',
      name: 'Campaign Term',
      description: 'Identifies the paid search keywords or identifiers being used',
      examples: ['ai_tools', 'tiktok_growth', 'video_editing', 'creator_platform']
    }
  ];

  const platformTemplates = {
    tiktok: [
      { label: 'TikTok Bio', key: 'tiktok-bio', source: 'tiktok', medium: 'bio' },
      { label: 'TikTok Comment', key: 'tiktok-comment', source: 'tiktok', medium: 'comment' },
      { label: 'TikTok Shop', key: 'tiktok-shop', source: 'tiktok', medium: 'shop' },
      { label: 'TikTok Ad', key: 'tiktok-ad', source: 'tiktok', medium: 'cpc' },
    ],
    instagram: [
      { label: 'Instagram Bio', key: 'instagram-bio', source: 'instagram', medium: 'bio' },
      { label: 'Instagram Story', key: 'instagram-story', source: 'instagram', medium: 'story' },
      { label: 'Instagram Post', key: 'instagram-post', source: 'instagram', medium: 'social' },
      { label: 'Instagram Ad', key: 'instagram-ad', source: 'instagram', medium: 'cpc' },
    ],
    youtube: [
      { label: 'YouTube Video', key: 'youtube-video', source: 'youtube', medium: 'video' },
      { label: 'YouTube Channel', key: 'youtube-channel', source: 'youtube', medium: 'organic' },
      { label: 'YouTube Ad', key: 'youtube-ad', source: 'youtube', medium: 'cpc' },
      { label: 'YouTube Shorts', key: 'youtube-shorts', source: 'youtube', medium: 'shorts' },
    ],
    twitter: [
      { label: 'Twitter Organic', key: 'twitter-organic', source: 'twitter', medium: 'social' },
      { label: 'Twitter Ad', key: 'twitter-ad', source: 'twitter', medium: 'cpc' },
      { label: 'Twitter Reply', key: 'twitter-reply', source: 'twitter', medium: 'reply' },
    ],
    facebook: [
      { label: 'Facebook Organic', key: 'facebook-organic', source: 'facebook', medium: 'social' },
      { label: 'Facebook Ad', key: 'facebook-ad', source: 'facebook', medium: 'cpc' },
      { label: 'Facebook Group', key: 'facebook-group', source: 'facebook', medium: 'group' },
    ],
    email: [
      { label: 'Email Newsletter', key: 'email-newsletter', source: 'email', medium: 'newsletter' },
      { label: 'Email Campaign', key: 'email-campaign', source: 'email', medium: 'campaign' },
      { label: 'Email Promotion', key: 'email-promo', source: 'email', medium: 'promo' },
    ],
    googleads: [
      { label: 'Google Search', key: 'google-search', source: 'google', medium: 'cpc' },
      { label: 'Google Display', key: 'google-display', source: 'google', medium: 'display' },
      { label: 'Google Shopping', key: 'google-shopping', source: 'google', medium: 'shopping' },
    ],
  };

  // Build URL whenever parameters change
  useEffect(() => {
    if (!baseUrl) {
      setFinalUrl('');
      setUrlValidationError('');
      return;
    }

    const isValid = validateUrl(baseUrl);
    if (!isValid) {
      setUrlValidationError('Please enter a valid URL');
      setFinalUrl('');
      return;
    }

    setUrlValidationError('');
    let url = baseUrl;
    const params = [];

    if (source) params.push(`utm_source=${encodeURIComponent(source)}`);
    if (medium) params.push(`utm_medium=${encodeURIComponent(medium)}`);
    if (campaign) params.push(`utm_campaign=${encodeURIComponent(campaign)}`);
    if (content) params.push(`utm_content=${encodeURIComponent(content)}`);
    if (term) params.push(`utm_term=${encodeURIComponent(term)}`);

    if (params.length > 0) {
      url += (baseUrl.includes('?') ? '&' : '?') + params.join('&');
    }

    setFinalUrl(url);

    // Generate QR code if URL is ready
    if (url && showQR) {
      const qr = generateQRCode(url);
      setQrCode(qr);
    }
  }, [baseUrl, source, medium, campaign, content, term, showQR]);

  const validateUrl = useCallback((url: string): boolean => {
    try {
      new URL(url.split('?')[0]);
      return true;
    } catch {
      return false;
    }
  }, []);

  const validateUtmParams = useCallback((str: string): { valid: boolean; message?: string } => {
    if (!str) return { valid: true };
    if (str.includes(' ')) return { valid: false, message: 'Spaces not allowed' };
    if (/[<>\"{}|\\^`]/.test(str)) return { valid: false, message: 'Invalid special characters' };
    return { valid: true };
  }, []);

  const applyTemplate = useCallback((template: string) => {
    const allTemplates: { [key: string]: { source: string; medium: string } } = {};
    Object.values(platformTemplates).forEach(templates => {
      templates.forEach(t => {
        allTemplates[t.key] = { source: t.source, medium: t.medium };
      });
    });

    const config = allTemplates[template];
    if (config) {
      setSource(config.source);
      setMedium(config.medium);
    }
  }, []);

  const copyToClipboard = useCallback(() => {
    if (!finalUrl) return;
    navigator.clipboard.writeText(finalUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);

    const newEntry: HistoryEntry = {
      url: finalUrl,
      timestamp: Date.now(),
      id: Math.random().toString(36).substr(2, 9),
    };
    const newHistory = [newEntry, ...history].slice(0, 10);
    setHistory(newHistory);
  }, [finalUrl, history]);

  const copyFromHistory = useCallback((url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, []);

  const deleteHistoryItem = useCallback((id: string) => {
    setHistory(history.filter(item => item.id !== id));
  }, [history]);

  const clearHistory = useCallback(() => {
    setHistory([]);
  }, []);

  const copyAsCSV = useCallback(() => {
    if (!finalUrl) return;
    const csvRow = `"${campaign}","${source}","${medium}","${content}","${term}","${finalUrl}"`;
    navigator.clipboard.writeText(csvRow);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [finalUrl, campaign, source, medium, content, term]);

  const copyAsSpreadsheet = useCallback(() => {
    if (!finalUrl) return;
    const spreadsheetFormat = `${campaign}\t${source}\t${medium}\t${content}\t${term}\t${finalUrl}`;
    navigator.clipboard.writeText(spreadsheetFormat);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [finalUrl, campaign, source, medium, content, term]);

  const reset = useCallback(() => {
    setBaseUrl('');
    setSource('');
    setMedium('');
    setCampaign('');
    setContent('');
    setTerm('');
    setFinalUrl('');
    setShowQR(false);
    setQrCode('');
  }, []);

  const generateBulkUrls = useCallback(() => {
    const urls = bulkEntries
      .filter(entry => entry.campaign && entry.source && entry.medium)
      .map(entry => {
        if (!baseUrl || !validateUrl(baseUrl)) return null;
        let url = baseUrl;
        const params = [
          `utm_source=${encodeURIComponent(entry.source)}`,
          `utm_medium=${encodeURIComponent(entry.medium)}`,
          `utm_campaign=${encodeURIComponent(entry.campaign)}`,
        ];
        if (entry.content) params.push(`utm_content=${encodeURIComponent(entry.content)}`);
        if (url.includes('?')) {
          url += '&' + params.join('&');
        } else {
          url += '?' + params.join('&');
        }
        return url;
      })
      .filter(Boolean);

    if (urls.length > 0) {
      const csvContent = urls.map((url, idx) => {
        const entry = bulkEntries[idx];
        return `"${entry.campaign}","${entry.source}","${entry.medium}","${entry.content || ''}","${url}"`;
      }).join('\n');

      navigator.clipboard.writeText(csvContent);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);

      urls.forEach(url => {
        const newEntry: HistoryEntry = {
          url,
          timestamp: Date.now(),
          id: Math.random().toString(36).substr(2, 9),
        };
        setHistory(prev => [newEntry, ...prev].slice(0, 10));
      });
    }
  }, [baseUrl, bulkEntries, validateUrl]);

  const addBulkEntry = useCallback(() => {
    setBulkEntries([...bulkEntries, { campaign: '', source: '', medium: '' }]);
  }, [bulkEntries]);

  const updateBulkEntry = useCallback((idx: number, field: keyof BulkEntry, value: string) => {
    const updated = [...bulkEntries];
    updated[idx] = { ...updated[idx], [field]: value };
    setBulkEntries(updated);
  }, [bulkEntries]);

  const removeBulkEntry = useCallback((idx: number) => {
    setBulkEntries(bulkEntries.filter((_, i) => i !== idx));
  }, [bulkEntries]);

  const urlLength = finalUrl.length;
  const urlWarning = urlLength > 2048;
  const urlDanger = urlLength > 4096;

  const copiedText = copied ? 'Copied!' : 'Copy Link';

  const hasUrl = Boolean(finalUrl);

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <SuccessConfetti trigger={hasUrl} />
      <FreeToolHero toolId="utm-builder" />

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setShowBulkMode(false)}
          className={`rounded-xl px-4 py-2 text-sm font-semibold border transition-all ${
            !showBulkMode
              ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-500/25"
              : "border-border/60 bg-background text-foreground hover:border-violet-400/60"
          }`}
        >
          Single URL
        </button>
        <button
          type="button"
          onClick={() => setShowBulkMode(true)}
          className={`rounded-xl px-4 py-2 text-sm font-semibold border transition-all ${
            showBulkMode
              ? "bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-500/25"
              : "border-border/60 bg-background text-foreground hover:border-violet-400/60"
          }`}
        >
          Bulk Builder
        </button>
      </div>

      {!showBulkMode ? (
        <div className="grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <ToolPanel
              title="Campaign Parameters"
              description="Build a tagged URL for your campaign"
              icon={<LinkIcon className="h-5 w-5" />}
              toolbar={
                <button
                  type="button"
                  onClick={reset}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-border/60 hover:border-violet-400/60 text-xs font-semibold text-foreground transition-colors"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              }
            >
              <div className="space-y-5">
                <div>
                  <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Website URL *</label>
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="https://example.com/page"
                      value={baseUrl}
                      onChange={(e) => setBaseUrl(e.target.value)}
                      className={`w-full rounded-xl border bg-background px-4 py-3 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 ${
                        baseUrl && !urlValidationError ? "border-emerald-500" : urlValidationError ? "border-red-500" : "border-border/60"
                      }`}
                    />
                    {baseUrl && (
                      <div className="absolute right-3 top-1/2 -translate-y-1/2">
                        {!urlValidationError ? <Check className="w-4 h-4 text-emerald-500" /> : <X className="w-4 h-4 text-red-500" />}
                      </div>
                    )}
                  </div>
                  {urlValidationError && <p className="text-xs text-red-600 mt-1">{urlValidationError}</p>}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Source *</label>
                    <input
                      type="text"
                      placeholder="tiktok, google..."
                      value={source}
                      onChange={(e) => setSource(e.target.value)}
                      className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                    />
                  </div>
                  <div>
                    <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Medium *</label>
                    <input
                      type="text"
                      placeholder="cpc, organic..."
                      value={medium}
                      onChange={(e) => setMedium(e.target.value)}
                      className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                    />
                  </div>
                  <div>
                    <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Campaign *</label>
                    <input
                      type="text"
                      placeholder="spring_sale"
                      value={campaign}
                      onChange={(e) => setCampaign(e.target.value)}
                      className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                    />
                  </div>
                  <div>
                    <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Content</label>
                    <input
                      type="text"
                      placeholder="ad_variant_1"
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Term</label>
                    <input
                      type="text"
                      placeholder="keyword"
                      value={term}
                      onChange={(e) => setTerm(e.target.value)}
                      className="w-full rounded-xl border border-border/60 bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                    />
                  </div>
                </div>

                <div>
                  <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Quick Templates</label>
                  <div className="space-y-3">
                    {Object.entries(platformTemplates).map(([platform, templates]) => (
                      <div key={platform}>
                        <p className="text-[11px] font-semibold text-muted-foreground capitalize mb-1.5">{platform}</p>
                        <div className="flex flex-wrap gap-1.5">
                          {templates.map((template) => (
                            <button
                              key={template.key}
                              type="button"
                              onClick={() => applyTemplate(template.key)}
                              className="rounded-xl border border-border/60 hover:border-violet-400/60 hover:bg-violet-50 dark:hover:bg-violet-950/20 px-2.5 py-1 text-xs font-medium text-foreground transition-colors"
                            >
                              {template.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </ToolPanel>
          </div>

          <div className="lg:col-span-2 space-y-6">
            <ToolPanel
              title="Generated URL"
              description={hasUrl ? `${urlLength} characters` : "Fill the form to generate"}
              icon={<LinkIcon className="h-5 w-5" />}
              toolbar={hasUrl ? <CopyButton value={finalUrl} label={copied ? "Copied" : "Copy URL"} /> : undefined}
            >
              {hasUrl ? (
                <>
                  <div className="rounded-2xl border border-border/60 bg-muted/30 p-4 break-all">
                    <p className="text-xs font-mono text-foreground leading-relaxed">{finalUrl}</p>
                  </div>
                  <div className="mt-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Length</span>
                      <span className={`text-xs font-mono font-semibold ${urlDanger ? "text-red-600" : urlWarning ? "text-amber-600" : "text-emerald-600"}`}>
                        {urlLength} / 2048
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted/40 overflow-hidden">
                      <div
                        className={`h-full transition-all ${urlDanger ? "bg-red-500" : urlWarning ? "bg-amber-500" : "bg-gradient-to-r from-violet-500 to-fuchsia-600"}`}
                        style={{ width: `${Math.min((urlLength / 2048) * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={copyAsCSV}
                      className="rounded-xl border border-border/60 hover:border-violet-400/60 px-3 py-2 text-xs font-semibold text-foreground transition-colors"
                    >
                      Copy as CSV
                    </button>
                    <button
                      type="button"
                      onClick={copyAsSpreadsheet}
                      className="rounded-xl border border-border/60 hover:border-violet-400/60 px-3 py-2 text-xs font-semibold text-foreground transition-colors"
                    >
                      Copy for Sheet
                    </button>
                  </div>
                </>
              ) : (
                <EmptyState
                  icon={<LinkIcon className="h-5 w-5" />}
                  title="No URL yet"
                  description="Enter a website URL and at least source/medium/campaign."
                />
              )}
            </ToolPanel>

            {hasUrl && (
              <ToolPanel
                title="QR Code"
                icon={<QrCode className="h-5 w-5" />}
                size="compact"
                toolbar={
                  <button
                    type="button"
                    onClick={() => setShowQR(!showQR)}
                    className="flex items-center gap-1 text-xs font-semibold text-violet-600"
                  >
                    {showQR ? "Hide" : "Show"}
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showQR ? "rotate-180" : ""}`} />
                  </button>
                }
              >
                {showQR && qrCode ? (
                  <div className="flex flex-col items-center gap-3">
                    <img src={qrCode} alt="QR Code" className="w-40 h-40 rounded-xl border border-border/60" />
                    <a
                      href={`https://tinyurl.com/create.php?url=${encodeURIComponent(finalUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-violet-600 hover:text-violet-700 flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" /> Shorten with TinyURL
                    </a>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground text-center">Toggle to render QR</p>
                )}
              </ToolPanel>
            )}

            <ToolPanel
              title="History"
              icon={<History className="h-5 w-5" />}
              size="compact"
              toolbar={
                history.length > 0 ? (
                  <button
                    type="button"
                    onClick={clearHistory}
                    className="text-xs text-muted-foreground hover:text-red-500 transition-colors"
                  >
                    Clear
                  </button>
                ) : undefined
              }
            >
              {history.length === 0 ? (
                <p className="text-xs text-muted-foreground">No history yet</p>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {history.map((entry) => (
                    <div
                      key={entry.id}
                      className="rounded-xl border border-border/60 bg-background p-2.5 group flex items-start justify-between gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-[11px] text-muted-foreground">{new Date(entry.timestamp).toLocaleString()}</p>
                        <button
                          type="button"
                          onClick={() => copyFromHistory(entry.url)}
                          className="text-xs text-foreground truncate hover:text-violet-600 transition-colors block w-full text-left"
                          title={entry.url}
                        >
                          {entry.url}
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteHistoryItem(entry.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <Trash2 className="w-3 h-3 text-muted-foreground hover:text-red-600" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </ToolPanel>

            <ToolPanel
              title="Parameter Guide"
              size="compact"
            >
              <div className="space-y-2">
                {parameterGuide.map((param) => (
                  <div key={param.key} className="border-b border-border/40 last:border-0 pb-2 last:pb-0">
                    <button
                      type="button"
                      onClick={() => setExpandedGuide(expandedGuide === param.key ? null : param.key)}
                      className="w-full flex items-center justify-between text-left hover:opacity-70 transition-opacity"
                    >
                      <span className="text-xs font-semibold text-foreground">{param.name}</span>
                      <ChevronDown className={`w-3 h-3 transition-transform ${expandedGuide === param.key ? "rotate-180" : ""}`} />
                    </button>
                    {expandedGuide === param.key && (
                      <div className="mt-2 text-xs text-muted-foreground space-y-1">
                        <p>{param.description}</p>
                        <p className="font-mono">{param.examples.join(", ")}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </ToolPanel>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <ToolPanel title="Base URL" icon={<LinkIcon className="h-5 w-5" />}>
            <input
              type="text"
              placeholder="https://example.com/page"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              className={`w-full rounded-xl border bg-background px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30 ${
                baseUrl && !urlValidationError ? "border-emerald-500" : urlValidationError ? "border-red-500" : "border-border/60"
              }`}
            />
          </ToolPanel>

          <ToolPanel title="Bulk Campaigns" icon={<LinkIcon className="h-5 w-5" />}>
            <div className="space-y-3">
              {bulkEntries.map((entry, idx) => (
                <div key={idx} className="rounded-2xl border border-border/60 bg-background/80 p-4">
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-2">
                    <input
                      type="text"
                      placeholder="Campaign"
                      value={entry.campaign}
                      onChange={(e) => updateBulkEntry(idx, "campaign", e.target.value)}
                      className="rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                    />
                    <input
                      type="text"
                      placeholder="Source"
                      value={entry.source}
                      onChange={(e) => updateBulkEntry(idx, "source", e.target.value)}
                      className="rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                    />
                    <input
                      type="text"
                      placeholder="Medium"
                      value={entry.medium}
                      onChange={(e) => updateBulkEntry(idx, "medium", e.target.value)}
                      className="rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                    />
                    <input
                      type="text"
                      placeholder="Content (opt)"
                      value={entry.content || ""}
                      onChange={(e) => updateBulkEntry(idx, "content", e.target.value)}
                      className="rounded-xl border border-border/60 bg-background px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500/30"
                    />
                  </div>
                  {bulkEntries.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeBulkEntry(idx)}
                      className="text-xs text-red-600 hover:text-red-700 font-medium flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" /> Remove
                    </button>
                  )}
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={addBulkEntry}
              className="w-full mt-3 rounded-xl border border-dashed border-border/60 text-sm font-medium text-foreground hover:bg-muted/40 transition-colors px-4 py-3"
            >
              + Add Campaign
            </button>

            <div className="grid grid-cols-2 gap-3 mt-4">
              <button
                type="button"
                onClick={generateBulkUrls}
                disabled={!baseUrl || bulkEntries.filter((e) => e.campaign && e.source && e.medium).length === 0}
                className="bg-violet-600 hover:bg-violet-700 text-white rounded-xl shadow-lg shadow-violet-500/25 px-6 py-3 font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Download className="w-4 h-4" /> Generate & Copy
              </button>
              <button
                type="button"
                onClick={() => setShowBulkMode(false)}
                className="rounded-xl border border-border/60 hover:border-violet-400/60 text-sm font-semibold text-foreground transition-colors"
              >
                Back
              </button>
            </div>
          </ToolPanel>
        </div>
      )}

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
};


export default UtmBuilder;
