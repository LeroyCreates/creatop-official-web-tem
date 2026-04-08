import { useState, useCallback } from "react";
import { Download, Loader2, CheckCircle2 } from "lucide-react";
import { fetchEnhancedVideoData } from "@/services/aiProxyClient";
import { analytics } from "@/services/analyticsService";
import { useToast } from "@/hooks/use-toast";
import { Card } from "@/components/ui/card";

const FREE_DL_KEY = () => `creatop_free_dl_${new Date().toISOString().slice(0, 10)}`;
const FREE_DL_LIMIT = 5;

const VideoDownload = () => {
  const [shareUrl, setShareUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloadedInfo, setDownloadedInfo] = useState<{ title?: string; author?: string; duration?: number } | null>(null);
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
      analytics.videoDownload("free-tools", "video");
      analytics.toolUse("video-download");
      const left = FREE_DL_LIMIT - count - 1;
      toast({ title: "Download started", description: left > 0 ? `${left} free downloads remaining today` : "No more free downloads today" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch video");
    } finally { setLoading(false); }
  }, [shareUrl, loading, toast]);

  return (
    <div className="space-y-3 max-w-2xl mx-auto">
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">
        <input
          className="w-full bg-transparent border-0 outline-none text-sm px-4 pt-4 pb-3 placeholder:text-muted-foreground/50"
          placeholder="Paste TikTok video URL..."
          value={shareUrl}
          onChange={e => { setShareUrl(e.target.value); setDownloadedInfo(null); setError(""); }}
          onKeyDown={e => e.key === "Enter" && handleDownload()}
        />
        <div className="flex items-center gap-2 px-3 py-2 border-t border-border/30">
          <span className="text-[10px] text-muted-foreground">
            {dailyRemaining > 0 ? `${dailyRemaining} of ${FREE_DL_LIMIT} free downloads left today` : "Daily limit reached — resets at midnight"}
          </span>
        </div>
      </div>
      <button
        onClick={handleDownload}
        disabled={loading || !shareUrl.trim() || dailyRemaining <= 0}
        className="btn-press btn-shine w-full h-11 rounded-xl bg-primary text-primary-foreground text-sm font-semibold disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
        {loading ? "Downloading..." : dailyRemaining <= 0 ? "Daily limit reached" : "Download Video"}
      </button>
      {error && <p className="text-sm text-destructive px-1">{error}</p>}
      {downloadedInfo && (
        <Card className="p-4 space-y-2">
          <div className="flex items-center gap-2 text-emerald-600 text-sm font-medium">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> Download started successfully
          </div>
          {downloadedInfo.title && <p className="text-xs text-muted-foreground line-clamp-2">{downloadedInfo.title}</p>}
          {downloadedInfo.author && (
            <p className="text-xs text-muted-foreground">@{downloadedInfo.author}{downloadedInfo.duration ? ` · ${downloadedInfo.duration}s` : ""}</p>
          )}
        </Card>
      )}
    </div>
  );
};

export default VideoDownload;
