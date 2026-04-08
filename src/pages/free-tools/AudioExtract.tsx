import { useState, useCallback } from "react";
import { Volume2, Loader2, CheckCircle2 } from "lucide-react";
import { fetchEnhancedVideoData } from "@/services/aiProxyClient";
import { audioExtractor } from "@/services/audioExtractorService";
import { analytics } from "@/services/analyticsService";
import { useToast } from "@/hooks/use-toast";

const AudioExtract = () => {
  const [shareUrl, setShareUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const { toast } = useToast();

  const handleExtract = useCallback(async () => {
    const url = shareUrl.trim();
    if (!url || loading) return;
    setLoading(true); setError(""); setDone(false);
    try {
      const data = await fetchEnhancedVideoData(url);
      if (!data.videoPlayUrl) throw new Error("Could not retrieve video URL. Please check the link.");
      const result = await audioExtractor.extractAudioFromVideoUrl(
        data.videoPlayUrl, `${data.title || "audio"}_${Date.now()}.wav`
      );
      if (result.success && result.audioBlob) {
        audioExtractor.downloadAudioBlob(result.audioBlob, result.fileName!);
        analytics.videoDownload("free-tools", "audio");
        analytics.toolUse("audio-extract");
        setDone(true);
        toast({ title: "Audio downloaded", description: "Your WAV file has been saved." });
      } else {
        throw new Error(result.error || "Audio extraction failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to extract audio");
    } finally { setLoading(false); }
  }, [shareUrl, loading, toast]);

  return (
    <div className="space-y-3 max-w-2xl mx-auto">
      <div className="rounded-2xl border border-border/60 bg-card shadow-sm overflow-hidden">
        <input
          className="w-full bg-transparent border-0 outline-none text-sm px-4 pt-4 pb-3 placeholder:text-muted-foreground/50"
          placeholder="Paste TikTok video URL..."
          value={shareUrl}
          onChange={e => { setShareUrl(e.target.value); setDone(false); setError(""); }}
          onKeyDown={e => e.key === "Enter" && handleExtract()}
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
        {loading ? "Extracting..." : "Extract Audio"}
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

export default AudioExtract;
