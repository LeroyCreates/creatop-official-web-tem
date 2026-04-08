import { useState, useEffect, useCallback, useRef } from 'react';
import { Copy, RotateCcw, History, Check, X, QrCode, ExternalLink, ChevronDown, Download, Trash2 } from 'lucide-react';
import FreeToolHero from '@/components/FreeToolHero';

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

  return (
    <div className="space-y-4">
      <FreeToolHero toolId="utm-builder" />
      {/* Tabs for Single/Bulk Mode */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setShowBulkMode(false)}
          className={`px-4 py-2 rounded-xl font-medium text-sm transition ${
            !showBulkMode
              ? 'bg-primary text-primary-foreground'
              : 'border border-border/60 text-foreground hover:bg-muted'
          }`}
        >
          Single URL
        </button>
        <button
          onClick={() => setShowBulkMode(true)}
          className={`px-4 py-2 rounded-xl font-medium text-sm transition ${
            showBulkMode
              ? 'bg-primary text-primary-foreground'
              : 'border border-border/60 text-foreground hover:bg-muted'
          }`}
        >
          Bulk Builder
        </button>
      </div>

      {!showBulkMode ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-4">
            {/* Base URL */}
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Website URL</h3>
              <div className="relative">
                <input
                  type="text"
                  placeholder="https://example.com/page"
                  value={baseUrl}
                  onChange={(e) => setBaseUrl(e.target.value)}
                  className={`w-full rounded-xl border bg-background px-4 py-3 pr-10 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition ${
                    baseUrl && !urlValidationError ? 'border-green-500' : urlValidationError ? 'border-red-500' : 'border-border'
                  }`}
                />
                {baseUrl && (
                  <div className="absolute right-3 top-3">
                    {!urlValidationError ? (
                      <Check className="w-5 h-5 text-green-500" />
                    ) : (
                      <X className="w-5 h-5 text-red-500" />
                    )}
                  </div>
                )}
              </div>
              {urlValidationError && (
                <p className="text-xs text-red-600 mt-2">{urlValidationError}</p>
              )}
            </div>

            {/* URL Length Counter */}
            {finalUrl && (
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-foreground">URL Length</h3>
                  <span className={`text-sm font-mono ${urlDanger ? 'text-red-600' : urlWarning ? 'text-orange-600' : 'text-green-600'}`}>
                    {urlLength} / 2048
                  </span>
                </div>
                <div className={`w-full h-2 rounded-full ${urlDanger ? 'bg-red-200' : urlWarning ? 'bg-orange-200' : 'bg-green-200'}`}>
                  <div
                    className={`h-full rounded-full transition ${urlDanger ? 'bg-red-600' : urlWarning ? 'bg-orange-600' : 'bg-green-600'}`}
                    style={{ width: `${Math.min((urlLength / 2048) * 100, 100)}%` }}
                  />
                </div>
                {urlDanger && (
                  <p className="text-xs text-red-600 mt-2">Danger: URL exceeds 4096 characters</p>
                )}
                {urlWarning && !urlDanger && (
                  <p className="text-xs text-orange-600 mt-2">Warning: URL approaching maximum length</p>
                )}
              </div>
            )}

            {/* UTM Parameters */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Campaign Source
                </label>
                <input
                  type="text"
                  placeholder="tiktok, google, facebook..."
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                />
              </div>

              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Campaign Medium
                </label>
                <input
                  type="text"
                  placeholder="cpc, organic, email..."
                  value={medium}
                  onChange={(e) => setMedium(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                />
              </div>

              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Campaign Name
                </label>
                <input
                  type="text"
                  placeholder="spring_sale, product_launch..."
                  value={campaign}
                  onChange={(e) => setCampaign(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                />
              </div>

              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Campaign Content (optional)
                </label>
                <input
                  type="text"
                  placeholder="ad_variant_1"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                />
              </div>

              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 md:col-span-2">
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Campaign Term (optional)
                </label>
                <input
                  type="text"
                  placeholder="keyword, search_term..."
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                  className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                />
              </div>
            </div>

            {/* Platform Quick Templates */}
            {Object.entries(platformTemplates).map(([platform, templates]) => (
              <div key={platform} className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3 capitalize">{platform} Quick Templates</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {templates.map((template) => (
                    <button
                      key={template.key}
                      onClick={() => applyTemplate(template.key)}
                      className="rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition px-3 py-2"
                    >
                      {template.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {/* Generated URL */}
            {finalUrl && (
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3">Generated URL</h3>
                <div className="bg-muted rounded-xl p-4 border border-border break-all">
                  <p className="text-xs text-muted-foreground font-mono">{finalUrl}</p>
                </div>
              </div>
            )}

            {/* QR Code Section */}
            {finalUrl && (
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <button
                  onClick={() => setShowQR(!showQR)}
                  className="flex items-center justify-between w-full"
                >
                  <div className="flex items-center gap-2">
                    <QrCode className="w-4 h-4" />
                    <h3 className="text-sm font-semibold text-foreground">QR Code</h3>
                  </div>
                  <ChevronDown className={`w-4 h-4 transition ${showQR ? 'rotate-180' : ''}`} />
                </button>

                {showQR && qrCode && (
                  <div className="mt-4 flex flex-col items-center">
                    <img src={qrCode} alt="QR Code" className="w-40 h-40 border border-border rounded-lg" />
                    <a
                      href={`https://tinyurl.com/create.php?url=${encodeURIComponent(finalUrl)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:text-primary/80 mt-3 flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" />
                      Shorten with TinyURL
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={copyToClipboard}
                disabled={!finalUrl}
                className="h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition disabled:opacity-50"
              >
                <Copy className="w-4 h-4" />
                {copiedText}
              </button>
              <button
                onClick={reset}
                className="h-11 rounded-xl border border-border text-sm font-semibold text-foreground hover:bg-muted transition flex items-center justify-center gap-2 px-4"
              >
                <RotateCcw className="w-4 h-4" />
                Reset
              </button>
            </div>

            {/* Export Options */}
            {finalUrl && (
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
                  <Download className="w-4 h-4" />
                  Export Options
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={copyAsCSV}
                    className="rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition px-3 py-2"
                  >
                    Copy as CSV
                  </button>
                  <button
                    onClick={copyAsSpreadsheet}
                    className="rounded-xl border border-border text-sm font-medium text-foreground hover:bg-muted transition px-3 py-2"
                  >
                    Copy for Spreadsheet
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar - History & Guide */}
          <div className="space-y-4">
            {/* History */}
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5 sticky top-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <History className="w-4 h-4" />
                  History
                </h3>
                {history.length > 0 && (
                  <button
                    onClick={() => setShowHistory(!showHistory)}
                    className="text-xs font-medium text-primary hover:text-primary/80 transition"
                  >
                    {showHistory ? 'Hide' : 'Show'}
                  </button>
                )}
              </div>

              {showHistory && history.length > 0 && (
                <div className="space-y-2">
                  {history.map((entry) => (
                    <div
                      key={entry.id}
                      className="bg-muted rounded-xl p-3 group cursor-pointer hover:bg-muted/80 transition flex items-start justify-between gap-2"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-muted-foreground mb-1">
                          {new Date(entry.timestamp).toLocaleDateString()}
                        </p>
                        <p
                          onClick={() => copyFromHistory(entry.url)}
                          className="text-xs text-foreground truncate hover:text-primary transition"
                          title={entry.url}
                        >
                          {entry.url}
                        </p>
                      </div>
                      <button
                        onClick={() => deleteHistoryItem(entry.id)}
                        className="opacity-0 group-hover:opacity-100 transition"
                      >
                        <Trash2 className="w-3 h-3 text-muted-foreground hover:text-red-600" />
                      </button>
                    </div>
                  ))}

                  {history.length > 0 && (
                    <button
                      onClick={clearHistory}
                      className="w-full mt-3 px-3 py-2 rounded-xl border border-border text-foreground text-xs font-medium hover:bg-muted transition"
                    >
                      Clear History
                    </button>
                  )}
                </div>
              )}

              {history.length === 0 && (
                <p className="text-xs text-muted-foreground">No history yet</p>
              )}
            </div>

            {/* Parameter Guide */}
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h4 className="text-xs font-semibold text-foreground mb-3">Parameter Guide</h4>
              <div className="space-y-2">
                {parameterGuide.map((param) => (
                  <div key={param.key} className="border-b border-border/30 last:border-0 pb-2 last:pb-0">
                    <button
                      onClick={() => setExpandedGuide(expandedGuide === param.key ? null : param.key)}
                      className="w-full flex items-center justify-between text-left hover:opacity-70 transition"
                    >
                      <span className="text-xs font-semibold text-foreground">{param.name}</span>
                      <ChevronDown
                        className={`w-3 h-3 transition ${expandedGuide === param.key ? 'rotate-180' : ''}`}
                      />
                    </button>
                    {expandedGuide === param.key && (
                      <div className="mt-2 text-xs text-muted-foreground space-y-1">
                        <p>{param.description}</p>
                        <div>
                          <p className="font-medium text-foreground mt-1">Examples:</p>
                          <p className="font-mono text-muted-foreground">{param.examples.join(', ')}</p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Bulk Mode */
        <div className="space-y-4">
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Base URL</h3>
            <input
              type="text"
              placeholder="https://example.com/page"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              className={`w-full rounded-xl border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition ${
                baseUrl && !urlValidationError ? 'border-green-500' : urlValidationError ? 'border-red-500' : 'border-border'
              }`}
            />
          </div>

          <div className="space-y-3">
            {bulkEntries.map((entry, idx) => (
              <div key={idx} className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3 mb-3">
                  <input
                    type="text"
                    placeholder="Campaign"
                    value={entry.campaign}
                    onChange={(e) => updateBulkEntry(idx, 'campaign', e.target.value)}
                    className="rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                  />
                  <input
                    type="text"
                    placeholder="Source"
                    value={entry.source}
                    onChange={(e) => updateBulkEntry(idx, 'source', e.target.value)}
                    className="rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                  />
                  <input
                    type="text"
                    placeholder="Medium"
                    value={entry.medium}
                    onChange={(e) => updateBulkEntry(idx, 'medium', e.target.value)}
                    className="rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                  />
                  <input
                    type="text"
                    placeholder="Content (opt)"
                    value={entry.content || ''}
                    onChange={(e) => updateBulkEntry(idx, 'content', e.target.value)}
                    className="rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition"
                  />
                </div>
                {bulkEntries.length > 1 && (
                  <button
                    onClick={() => removeBulkEntry(idx)}
                    className="text-xs text-red-600 hover:text-red-700 font-medium flex items-center gap-1"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          <button
            onClick={addBulkEntry}
            className="w-full rounded-xl border border-dashed border-border text-sm font-medium text-foreground hover:bg-muted transition px-4 py-3"
          >
            + Add Campaign
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={generateBulkUrls}
              disabled={!baseUrl || bulkEntries.filter(e => e.campaign && e.source && e.medium).length === 0}
              className="h-11 rounded-xl bg-primary text-primary-foreground font-semibold text-sm flex items-center justify-center gap-2 shadow-md shadow-primary/20 hover:brightness-105 transition disabled:opacity-50"
            >
              <Download className="w-4 h-4" />
              Generate & Copy
            </button>
            <button
              onClick={() => setShowBulkMode(false)}
              className="h-11 rounded-xl border border-border text-sm font-semibold text-foreground hover:bg-muted transition"
            >
              Back
            </button>
          </div>
        </div>
      )}

      {/* CTA Section */}
      <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center">
        <h3 className="text-base font-bold text-foreground mb-1">Track all your campaigns</h3>
        <p className="text-sm text-muted-foreground">Integrate with analytics to monitor performance {"→"}</p>
      </div>

      <canvas ref={canvasRef} style={{ display: 'none' }} />
    </div>
  );
};

export default UtmBuilder;
