import { useState, useCallback } from "react";
import { Download, Loader2, CheckCircle2, Link as LinkIcon } from "lucide-react";
import { fetchEnhancedVideoData } from "@/services/aiProxyClient";
import { analytics } from "@/services/analyticsService";
import { useToast } from "@/hooks/use-toast";
import { ToolPanel, SuccessConfetti } from "@/components/free-tools";

const FREE_DL_KEY = () => `creatop_free_dl_${new Date().toISOString().slice(0, 10)}`;
const FREE_DL_LIMIT = 5;

const VideoDownload = () => {
  const [shareUrl, setShareUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloadedInfo, setDownloadedInfo] = useState<{ title?: string; author?: string; duration?: number } | null>(null);
  const [firstSuccess, setFirstSuccess] = useState(false);
  const { toast } = useToast();
  const getDailyCount = () => parseInt(localStorage.getItem(FREE_DL_KEY()) || "0", 10);
  const [dailyCount, setDailyCount] = useState(getDailyCount);
  const dailyRemaining = FREE_DL_LIMIT - dailyCount;

  const handleDownload = useCallback(async () => {
    const url = shareUrl.trim();
    if (!url || loading) return;
    const count = getDailyCount();
    if (count >= FREE_DL_LIMIT) {
      toast({ title: "Daily limit reached", description: "Up to 5 free downloads per day. Try again tomorrow.", variant: "destructive" });
      return;
    }
    setLoading(true); setError(""); setDownloadedInfo(null);
    try {
      const data = await fetchEnhancedVideoData(url);
      if (!data.videoPlayUrl) throw new Error("Could not retrieve video URL. Please check the link.");
      const a = document.createElement("a");
      a.href = data.videoPlayUrl;
      a.download = `${data.title || "tiktok_video"}.mp4`;
      a.target = "_blank"; a.rel = "noopener"; a.click();
      localStorage.setItem(FREE_DL_KEY(), String(count + 1));
      setDailyCount(count + 1);
      setDownloadedInfo({ title: data.title, author: data.author?.uniqueId, duration: data.duration });
      setFirstSuccess(true);
      analytics.videoDownload("free-tools", "video");
      analytics.toolUse("video-download");
      const left = FREE_DL_LIMIT - count - 1;
      toast({ title: "Download started", description: left > 0 ? `${left} free downloads remaining today` : "No more free downloads today" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch video");
    } finally { setLoading(false); }
  }, [shareUrl, loading, toast]);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <SuccessConfetti trigger={firstSuccess} />

      <ToolPanel
        title="Download TikTok video"
        description="Paste a TikTok link to download the video without watermark."
        icon={<Download className="h-5 w-5" />}
      >
        <div className="space-y-4">
          {/* URL Input */}
          <div className="relative">
            <LinkIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="w-full rounded-2xl border border-border/60 bg-background/80 backdrop-blur px-11 py-4 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20 placeholder:text-muted-foreground/60"
              placeholder="https://www.tiktok.com/@user/video/..."
              value={shareUrl}
              onChange={e => { setShareUrl(e.target.value); setDownloadedInfo(null); setError(""); }}
              onKeyDown={e => e.key === "Enter" && handleDownload()}
            />
          </div>

          {/* Daily quota chip */}
          <div className="flex items-center gap-2">
            <span
              className={[
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ring-1",
                dailyRemaining > 0
                  ? "bg-emerald-50 ring-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-800/60"
                  : "bg-amber-50 ring-amber-200 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 dark:ring-amber-800/60",
              ].join(" ")}
            >
              {dailyRemaining > 0
                ? `${dailyRemaining} of ${FREE_DL_LIMIT} free downloads left today`
                : "Daily limit reached — resets at midnight"}
            </span>
          </div>

          {/* CTA */}
          <button
            onClick={handleDownload}
            disabled={loading || !shareUrl.trim() || dailyRemaining <= 0}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:bg-violet-700 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {loading ? "Downloading..." : dailyRemaining <= 0 ? "Daily limit reached" : "Download video"}
          </button>

          {error && (
            <p className="rounded-xl bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
        </div>
      </ToolPanel>

      {/* Result card */}
      {downloadedInfo && (
        <ToolPanel
          title="Download started"
          icon={<CheckCircle2 className="h-5 w-5" />}
        >
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-medium">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              Video saved successfully
            </div>
            {downloadedInfo.title && (
              <p className="text-sm text-muted-foreground line-clamp-2">{downloadedInfo.title}</p>
            )}
            {downloadedInfo.author && (
              <p className="text-xs text-muted-foreground">
                @{downloadedInfo.author}{downloadedInfo.duration ? ` · ${downloadedInfo.duration}s` : ""}
              </p>
            )}
            {/* Format chips */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl border border-border/60 bg-background/80 p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-violet-100 dark:bg-violet-950/40 text-violet-600 flex items-center justify-center shrink-0">
                  <Download className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">MP4</p>
                  <p className="text-xs text-muted-foreground">No watermark</p>
                </div>
              </div>
              <div className="rounded-2xl border border-border/60 bg-background/80 p-4 flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-emerald-100 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">Original quality</p>
                  <p className="text-xs text-muted-foreground">Full resolution</p>
                </div>
              </div>
            </div>
          </div>
        </ToolPanel>
      )}
    </div>
  );
};

export default VideoDownload;
