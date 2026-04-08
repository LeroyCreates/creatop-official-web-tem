import { useState, useCallback } from "react";
import { Volume2, Loader2, Download, Link as LinkIcon, ShieldCheck } from "lucide-react";
import { fetchEnhancedVideoData } from "@/services/aiProxyClient";
import { audioExtractor } from "@/services/audioExtractorService";
import { analytics } from "@/services/analyticsService";
import { useToast } from "@/hooks/use-toast";
import { ToolPanel, SuccessConfetti } from "@/components/free-tools";

const AudioExtract = () => {
  const [shareUrl, setShareUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [firstSuccess, setFirstSuccess] = useState(false);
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
        if (!firstSuccess) setFirstSuccess(true);
        toast({ title: "Audio downloaded", description: "Your WAV file has been saved." });
      } else {
        throw new Error(result.error || "Audio extraction failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to extract audio");
    } finally { setLoading(false); }
  }, [shareUrl, loading, firstSuccess, toast]);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <SuccessConfetti trigger={firstSuccess} />

      {/* Input panel */}
      <ToolPanel
        title="Extract audio from video"
        description="Paste a TikTok link and we'll pull a clean WAV track — entirely in your browser."
        icon={<Volume2 className="h-5 w-5" />}
      >
        <div className="space-y-4">
          {/* URL input */}
          <div className="relative">
            <LinkIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="w-full rounded-2xl border border-border/60 bg-background/80 backdrop-blur px-11 py-4 text-sm outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20 placeholder:text-muted-foreground/60"
              placeholder="https://www.tiktok.com/@user/video/..."
              value={shareUrl}
              onChange={e => { setShareUrl(e.target.value); setDone(false); setError(""); }}
              onKeyDown={e => e.key === "Enter" && handleExtract()}
            />
          </div>

          {/* CTA */}
          <button
            onClick={handleExtract}
            disabled={loading || !shareUrl.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:bg-violet-700 hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Volume2 className="h-4 w-4" />}
            {loading ? "Extracting audio..." : "Extract audio"}
          </button>

          {/* Privacy chip */}
          <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 ring-1 ring-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-800/60">
            <ShieldCheck className="h-3.5 w-3.5" />
            Processed in your browser · files never leave your device
          </div>

          {error && (
            <p className="rounded-xl bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-600 dark:text-red-400">
              {error}
            </p>
          )}
        </div>
      </ToolPanel>

      {/* Success result panel */}
      {done && (
        <ToolPanel
          title="Your audio is ready"
          description="WAV saved to your device. Extract another anytime."
          icon={<Download className="h-5 w-5" />}
        >
          <div className="space-y-4">
            {/* Big download button */}
            <button
              onClick={handleExtract}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-4 text-base font-semibold text-white shadow-lg shadow-violet-500/25 transition hover:bg-violet-700 hover:-translate-y-0.5"
            >
              <Download className="h-5 w-5" />
              Re-download WAV
            </button>

            {/* Privacy reassurance chip */}
            <div className="flex justify-center">
              <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 ring-1 ring-emerald-200 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 dark:ring-emerald-800/60">
                <ShieldCheck className="h-3.5 w-3.5" />
                Processed in your browser · files never leave your device
              </span>
            </div>
          </div>
        </ToolPanel>
      )}
    </div>
  );
};

export default AudioExtract;
