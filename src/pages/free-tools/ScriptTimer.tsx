import { useState, useEffect } from 'react';
import { Clock, AlertCircle, Zap, BarChart3, TrendingUp } from 'lucide-react';

interface SceneBreakdown {
  index: number;
  text: string;
  words: number;
  chars: number;
  duration: number;
  cumulativeDuration: number;
}

interface WordStats {
  words: number;
  chars: number;
  sentences: number;
  paragraphs: number;
  avgWordsPerSentence: number;
}

const ScriptTimer = () => {
  const [script, setScript] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState<'en' | 'cn'>('en');
  const [customWPM, setCustomWPM] = useState(130);
  const [duration, setDuration] = useState(0);
  const [scenes, setScenes] = useState<SceneBreakdown[]>([]);
  const [wordStats, setWordStats] = useState<WordStats>({
    words: 0,
    chars: 0,
    sentences: 0,
    paragraphs: 0,
    avgWordsPerSentence: 0,
  });

  // Language detection
  const detectLanguage = (text: string): 'en' | 'cn' => {
    const chineseRegex = /[\u4e00-\u9fff]/g;
    const matches = text.match(chineseRegex);
    const chineseRatio = matches ? matches.length / text.length : 0;
    return chineseRatio > 0.1 ? 'cn' : 'en';
  };

  // Calculate word stats
  const calculateStats = (text: string): WordStats => {
    const detected = detectLanguage(text);
    setDetectedLanguage(detected);

    let wordCount = 0;
    let charCount = text.length;
    let sentenceCount = 0;
    let paragraphCount = text.split(/\n\n+/).filter((p) => p.trim()).length;

    if (detected === 'en') {
      const words = text.trim().split(/\s+/).filter((w) => w.length > 0);
      wordCount = words.length;
      sentenceCount = text.split(/[.!?]+/).filter((s) => s.trim()).length;
    } else {
      charCount = text.replace(/\s+/g, '').length;
      wordCount = Math.floor(charCount / 2.5);
      sentenceCount = (text.match(/[。！？]/g) || []).length;
      if (sentenceCount === 0) {
        sentenceCount = text.split(/[.!?]+/).filter((s) => s.trim()).length;
      }
    }

    const avgWordsPerSentence = sentenceCount > 0 ? Math.round(wordCount / sentenceCount) : 0;

    return {
      words: wordCount,
      chars: charCount,
      sentences: sentenceCount || 1,
      paragraphs: Math.max(paragraphCount, 1),
      avgWordsPerSentence,
    };
  };

  // Paragraph-based scene breakdown
  const generateSceneBreakdown = (text: string, wpm: number): SceneBreakdown[] => {
    const detected = detectLanguage(text);
    const rate = detected === 'cn' ? 250 : wpm;

    const paragraphs = text
      .split(/\n\n+/)
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    let cumulativeTime = 0;
    const scenes: SceneBreakdown[] = [];

    paragraphs.forEach((para, idx) => {
      let paraWordCount = 0;
      if (detected === 'en') {
        paraWordCount = para.split(/\s+/).length;
      } else {
        const charCount = para.replace(/\s+/g, '').length;
        paraWordCount = Math.floor(charCount / 2.5);
      }

      const paraDuration = (paraWordCount / rate) * 60;
      cumulativeTime += paraDuration;

      scenes.push({
        index: idx + 1,
        text: para.substring(0, 60) + (para.length > 60 ? '...' : ''),
        words: paraWordCount,
        chars: para.replace(/\s+/g, '').length,
        duration: paraDuration,
        cumulativeDuration: cumulativeTime,
      });
    });

    return scenes;
  };

  const calculateDuration = () => {
    if (!script.trim()) {
      setDuration(0);
      setScenes([]);
      setWordStats({ words: 0, chars: 0, sentences: 0, paragraphs: 0, avgWordsPerSentence: 0 });
      return;
    }

    const stats = calculateStats(script);
    setWordStats(stats);

    const scenes = generateSceneBreakdown(script, customWPM);
    setScenes(scenes);

    const totalDuration = scenes.length > 0 ? scenes[scenes.length - 1].cumulativeDuration : 0;
    setDuration(totalDuration);
  };

  useEffect(() => {
    calculateDuration();
  }, [script, customWPM]);

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // TikTok format detection
  const getTikTokFormats = () => {
    const formats = [];
    if (duration <= 15) formats.push({ name: '15s Story', fits: true, threshold: 15 });
    if (duration <= 60) formats.push({ name: '60s Standard', fits: true, threshold: 60 });
    if (duration <= 180) formats.push({ name: '3min Extended', fits: true, threshold: 180 });
    if (duration <= 600) formats.push({ name: '10min Long', fits: true, threshold: 600 });

    if (formats.length === 0) {
      formats.push({ name: 'Exceeds Limit', fits: false, threshold: 600 });
    }

    return formats;
  };

  // Timeline visualization - colored zones
  const getTimelineColor = (seconds: number) => {
    if (seconds <= 15) return 'bg-green-500';
    if (seconds <= 60) return 'bg-yellow-500';
    if (seconds <= 180) return 'bg-orange-500';
    if (seconds <= 600) return 'bg-blue-500';
    return 'bg-red-500';
  };

  const getTimelineLabel = (seconds: number) => {
    if (seconds <= 15) return 'Green Zone';
    if (seconds <= 60) return 'Yellow Zone';
    if (seconds <= 180) return 'Orange Zone';
    if (seconds <= 600) return 'Blue Zone';
    return 'Red Zone';
  };

  // Engagement tips
  const getEngagementTip = () => {
    if (duration < 15) return { tip: 'Perfect for Stories! Short & impactful content gets 3x more engagement', color: 'bg-green-50 border-green-200 text-green-900' };
    if (duration < 60) return { tip: 'Ideal Standard Format! Scripts under 60s get 2.5x more completions', color: 'bg-yellow-50 border-yellow-200 text-yellow-900' };
    if (duration < 180) return { tip: 'Extended Format! Good for deeper storytelling with solid retention', color: 'bg-orange-50 border-orange-200 text-orange-900' };
    if (duration < 600) return { tip: 'Long-form Content! Best for education/entertainment series', color: 'bg-blue-50 border-blue-200 text-blue-900' };
    return { tip: 'Exceeds Limits! Consider splitting into multiple videos', color: 'bg-red-50 border-red-200 text-red-900' };
  };

  const exceedsLimit = duration > 600;
  const tiktokFormats = getTikTokFormats();
  const engagementTip = getEngagementTip();
  const wpmPresets = [
    { label: 'Slow', value: 100 },
    { label: 'Conversational', value: 130 },
    { label: 'Normal', value: 150 },
    { label: 'Fast', value: 170 },
    { label: 'Rapid', value: 200 },
  ];

  return (
    <div className="space-y-4">
      {/* Header Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Control Panel */}
        <div className="space-y-4">
          {/* Language Detection Badge */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-3">Auto Detected</h3>
            <div className="inline-block px-3 py-1 rounded-full bg-primary/10 border border-primary/30 text-primary font-medium text-sm">
              {detectedLanguage === 'en' ? 'English (WPM)' : 'Chinese (CPM)'}
            </div>
            <p className="text-xs text-muted-foreground mt-3">
              Auto-detected from your script. {detectedLanguage === 'en' ? 'Using WPM (words per minute)' : 'Using CPM (characters per minute) at 250'}
            </p>
          </div>

          {/* WPM Slider Control */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-4">Speaking Speed</h3>

            {/* Visual Slider */}
            <div className="space-y-4">
              <div className="relative pt-2">
                <input
                  type="range"
                  min="80"
                  max="200"
                  step="5"
                  value={customWPM}
                  onChange={(e) => setCustomWPM(parseInt(e.target.value))}
                  className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                />
                <div className="absolute top-0 left-0 right-0 flex justify-between text-xs text-muted-foreground px-1">
                  <span>80</span>
                  <span>200</span>
                </div>
              </div>

              {/* Current WPM Display */}
              <div className="flex items-center justify-between bg-primary/5 rounded-xl p-3">
                <span className="text-sm font-medium text-foreground">Current Speed</span>
                <span className="text-lg font-bold text-primary">{customWPM} {detectedLanguage === 'en' ? 'WPM' : 'CPM'}</span>
              </div>

              {/* Preset Buttons */}
              <div className="grid grid-cols-2 gap-2">
                {wpmPresets.map((preset) => (
                  <button
                    key={preset.value}
                    onClick={() => setCustomWPM(preset.value)}
                    className={`px-2 py-2 rounded-lg text-xs font-medium transition ${
                      customWPM === preset.value
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-foreground hover:bg-muted/80'
                    }`}
                  >
                    {preset.label}
                    <div className="text-xs opacity-75">{preset.value}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Word Statistics Panel */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-4 h-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">Word Stats</h3>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <span className="text-xs font-medium text-muted-foreground">
                  {detectedLanguage === 'en' ? 'Words' : 'Characters'}
                </span>
                <span className="text-lg font-bold text-foreground">{detectedLanguage === 'en' ? wordStats.words : wordStats.chars}</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <span className="text-xs font-medium text-muted-foreground">Sentences</span>
                <span className="text-sm font-semibold text-foreground">{wordStats.sentences}</span>
              </div>
              <div className="flex justify-between items-center pb-2 border-b border-border/40">
                <span className="text-xs font-medium text-muted-foreground">Paragraphs</span>
                <span className="text-sm font-semibold text-foreground">{wordStats.paragraphs}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-muted-foreground">Avg Words/Sentence</span>
                <span className="text-sm font-semibold text-foreground">{wordStats.avgWordsPerSentence}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Content */}
        <div className="lg:col-span-2 space-y-4">
          {/* Script Input */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Script Content</h3>
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder="Paste your script here... (separate paragraphs with blank lines for scene breakdown)"
              className="w-full h-56 px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition resize-none font-mono text-sm"
            />
          </div>

          {/* Duration Estimate - Big Display */}
          {script.trim() && (
            <div className="rounded-2xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 p-8">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-2">Estimated Duration</p>
                  <p className="text-5xl font-bold text-primary tabular-nums">{formatTime(duration)}</p>
                </div>
                <Clock className="w-12 h-12 text-primary/40 flex-shrink-0" />
              </div>

              {exceedsLimit && (
                <div className="flex items-center gap-2 bg-red-50 rounded-lg p-4 border border-red-200 mt-6">
                  <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                  <p className="text-sm text-red-700 font-medium">
                    Exceeds TikTok 10-minute limit. Consider splitting into multiple videos.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Engagement Tip */}
          {script.trim() && (
            <div className={`rounded-2xl border p-4 ${engagementTip.color}`}>
              <p className="text-sm font-medium">{engagementTip.tip}</p>
            </div>
          )}
        </div>
      </div>

      {/* Timeline Visualization */}
      {script.trim() && (
        <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
          <h3 className="text-sm font-semibold text-foreground mb-4">Video Duration Timeline</h3>
          <div className="space-y-3">
            {/* Color Timeline Bar */}
            <div className="flex h-10 rounded-xl overflow-hidden border border-border/60 bg-muted/20">
              {/* Green Zone (0-15s) */}
              <div className="flex-1 flex items-center justify-center bg-green-500/20 border-r border-border/40 text-xs font-semibold text-green-700">
                15s
              </div>
              {/* Yellow Zone (15-60s) */}
              <div className="flex-[2.5] flex items-center justify-center bg-yellow-500/20 border-r border-border/40 text-xs font-semibold text-yellow-700">
                60s
              </div>
              {/* Orange Zone (60-180s) */}
              <div className="flex-[2] flex items-center justify-center bg-orange-500/20 border-r border-border/40 text-xs font-semibold text-orange-700">
                3min
              </div>
              {/* Blue Zone (180-600s) */}
              <div className="flex-[7] flex items-center justify-center bg-blue-500/20 text-xs font-semibold text-blue-700">
                10min
              </div>
            </div>

            {/* Current Position Indicator */}
            <div className="relative h-8 bg-muted/30 rounded-lg flex items-center px-3">
              <div
                className={`absolute h-full ${getTimelineColor(duration)} opacity-30 rounded-lg transition-all duration-300`}
                style={{ width: `${Math.min((duration / 600) * 100, 100)}%` }}
              />
              <div className="absolute left-3 text-xs font-medium text-foreground">
                Your script: <span className="font-bold">{getTimelineLabel(duration)}</span>
              </div>
              <div className="absolute right-3 text-xs font-mono text-muted-foreground">
                {formatTime(duration)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TikTok Format Fit Indicators */}
      {script.trim() && (
        <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">TikTok Format Compatibility</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {tiktokFormats.map((format) => (
              <div
                key={format.name}
                className={`rounded-xl p-4 border transition ${
                  format.fits
                    ? 'bg-green-50 border-green-200 text-green-900'
                    : 'bg-red-50 border-red-200 text-red-900 opacity-60'
                }`}
              >
                <div className="text-xl font-bold mb-1">{format.fits ? '✓' : '✗'}</div>
                <p className="text-xs font-semibold">{format.name}</p>
                <p className="text-xs opacity-75 mt-1">{format.threshold}s max</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scene Breakdown by Paragraph */}
      {script.trim() && scenes.length > 0 && (
        <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-6">
          <h3 className="text-sm font-semibold text-foreground mb-4">Scene Breakdown (by Paragraph)</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {scenes.map((scene) => (
              <div
                key={scene.index}
                className="bg-muted/40 rounded-lg p-4 border border-border/40 hover:border-primary/30 transition"
              >
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div className="flex-1">
                    <p className="text-xs font-bold text-primary mb-1">Scene {scene.index}</p>
                    <p className="text-sm text-foreground break-words">{scene.text}</p>
                    <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                      <span>{scene.words} words</span>
                      <span>{scene.chars} chars</span>
                    </div>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-xs font-medium text-muted-foreground">Duration</p>
                    <p className="text-lg font-bold text-foreground font-mono">{formatTime(scene.duration)}</p>
                    <p className="text-xs text-muted-foreground mt-1">@ {formatTime(scene.cumulativeDuration)}</p>
                  </div>
                </div>
                {/* Scene progress bar */}
                <div className="h-1 bg-border/40 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${getTimelineColor(scene.cumulativeDuration)}`}
                    style={{ width: `${(scene.cumulativeDuration / Math.max(duration, 1)) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {!script.trim() && (
        <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-16 text-center">
          <Clock className="w-16 h-16 text-muted-foreground/30 mx-auto mb-4" />
          <p className="text-lg font-medium text-foreground mb-2">No Script Yet</p>
          <p className="text-sm text-muted-foreground">Paste your script above to calculate duration, get TikTok format recommendations, and view scene breakdown</p>
        </div>
      )}

      {/* CTA Section */}
      {script.trim() && (
        <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Zap className="w-5 h-5 text-primary" />
            <h3 className="text-base font-bold text-foreground">Optimize Your Video</h3>
          </div>
          <p className="text-sm text-muted-foreground">Use the scene breakdown to plan shots, adjust pacing, or split into multiple videos for better performance</p>
        </div>
      )}
    </div>
  );
};

export default ScriptTimer;