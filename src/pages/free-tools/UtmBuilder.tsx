import { useState, useEffect } from 'react';
import { Copy, RotateCcw, History, Link as LinkIcon } from 'lucide-react';

interface HistoryEntry {
  url: string;
  timestamp: number;
}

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

  // Build URL whenever parameters change
  useEffect(() => {
    if (!baseUrl) {
      setFinalUrl('');
      return;
    }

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
  }, [baseUrl, source, medium, campaign, content, term]);

  const applyTemplate = (template: string) => {
    const templates: { [key: string]: { source: string; medium: string; campaign: string } } = {
      'tiktok-bio': {
        source: 'tiktok',
        medium: 'bio',
        campaign: '',
      },
      'tiktok-comment': {
        source: 'tiktok',
        medium: 'comment',
        campaign: '',
      },
      'tiktok-shop': {
        source: 'tiktok',
        medium: 'shop',
        campaign: '',
      },
      'tiktok-ad': {
        source: 'tiktok',
        medium: 'cpc',
        campaign: '',
      },
    };

    const config = templates[template];
    if (config) {
      setSource(config.source);
      setMedium(config.medium);
      setCampaign(config.campaign);
    }
  };

  const copyToClipboard = () => {
    if (!finalUrl) return;
    navigator.clipboard.writeText(finalUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);

    const newEntry: HistoryEntry = {
      url: finalUrl,
      timestamp: Date.now(),
    };
    const newHistory = [newEntry, ...history].slice(0, 5);
    setHistory(newHistory);
  };

  const copyFromHistory = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const clearHistory = () => {
    setHistory([]);
  };

  const reset = () => {
    setBaseUrl('');
    setSource('');
    setMedium('');
    setCampaign('');
    setContent('');
    setTerm('');
    setFinalUrl('');
  };

  const validateUrl = (url: string): boolean => {
    try {
      new URL(url.split('?')[0]);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <div className="space-y-4">
      {/* Hero Section */}
      <div className="text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
          <LinkIcon className="h-7 w-7 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-foreground text-center">UTM Link Builder</h2>
        <p className="text-sm text-muted-foreground text-center">
          Build trackable campaign URLs with UTM parameters
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Main Form */}
        <div className="lg:col-span-2 space-y-4">
          {/* Base URL */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Website URL</h3>
            <input
              type="text"
              placeholder="https://example.com/page"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              className={`w-full rounded-xl border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition ${
                baseUrl && !validateUrl(baseUrl)
                  ? 'border-red-500 focus:ring-red-500/10'
                  : 'border-border'
              }`}
            />
            {baseUrl && !validateUrl(baseUrl) && (
              <p className="text-xs text-red-600 mt-2">Please enter a valid URL</p>
            )}
          </div>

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

          {/* Quick Templates */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">TikTok Quick Templates</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[
                { label: 'TikTok Bio', key: 'tiktok-bio' },
                { label: 'TikTok Comment', key: 'tiktok-comment' },
                { label: 'TikTok Shop', key: 'tiktok-shop' },
                { label: 'TikTok Ad', key: 'tiktok-ad' },
              ].map((template) => (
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

          {/* Generated URL */}
          {finalUrl && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
              <h3 className="text-sm font-semibold text-foreground mb-3">Generated URL</h3>
              <div className="bg-muted rounded-xl p-4 border border-border break-all">
                <p className="text-xs text-muted-foreground font-mono">{finalUrl}</p>
              </div>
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
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
            <button
              onClick={reset}
              className="h-11 rounded-xl border border-border text-sm font-semibold text-foreground hover:bg-muted transition flex items-center justify-center gap-2 px-4"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        </div>

        {/* Right Sidebar - History */}
        <div className="space-y-4">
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
                {history.map((entry, index) => (
                  <div
                    key={index}
                    className="bg-muted rounded-xl p-3 group cursor-pointer hover:bg-muted/80 transition"
                  >
                    <p className="text-xs text-muted-foreground truncate mb-1">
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
            <ul className="text-xs text-muted-foreground space-y-1">
              <li>
                <span className="font-medium text-foreground">source:</span> Traffic source
              </li>
              <li>
                <span className="font-medium text-foreground">medium:</span> Marketing medium
              </li>
              <li>
                <span className="font-medium text-foreground">campaign:</span> Campaign name
              </li>
              <li>
                <span className="font-medium text-foreground">content:</span> Content variant
              </li>
              <li>
                <span className="font-medium text-foreground">term:</span> Keyword
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center">
        <h3 className="text-base font-bold text-foreground mb-1">Track all your campaigns</h3>
        <p className="text-sm text-muted-foreground">Integrate with analytics to monitor performance →</p>
      </div>
    </div>
  );
};

export default UtmBuilder;
