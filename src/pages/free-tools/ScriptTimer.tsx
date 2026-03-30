import { useState, useEffect } from 'react';
import { Clock, AlertCircle } from 'lucide-react';

interface SceneBreakdown {
  scene: number;
  duration: string;
}

const ScriptTimer = () => {
  const [script, setScript] = useState('');
  const [language, setLanguage] = useState<'en' | 'cn'>('en');
  const [speed, setSpeed] = useState<'slow' | 'normal' | 'fast'>('normal');
  const [duration, setDuration] = useState(0);
  const [scenes, setScenes] = useState<SceneBreakdown[]>([]);
  const [wordCount, setWordCount] = useState(0);
  const [charCount, setCharCount] = useState(0);

  const WPM = {
    en: { slow: 120, normal: 150, fast: 180 },
    cn: { slow: 160, normal: 200, fast: 240 },
  };

  const calculateDuration = () => {
    if (!script.trim()) {
      setDuration(0);
      setScenes([]);
      setWordCount(0);
      setCharCount(0);
      return;
    }

    let count = 0;
    if (language === 'en') {
      count = script.trim().split(/\s+/).length;
      setWordCount(count);
      setCharCount(script.length);
    } else {
      count = script.replace(/\s+/g, '').length;
      setCharCount(count);
      setWordCount(Math.floor(count / 2.5));
    }

    const rate = language === 'en' ? WPM.en[speed] : WPM.cn[speed];
    const durationSeconds = (count / rate) * 60;

    setDuration(durationSeconds);

    const sceneDuration = 15;
    const totalScenes = Math.ceil(durationSeconds / sceneDuration);
    const scenesArray: SceneBreakdown[] = [];

    for (let i = 0; i < totalScenes; i++) {
      const startTime = i * sceneDuration;
      const endTime = Math.min((i + 1) * sceneDuration, durationSeconds);
      const duration = endTime - startTime;
      scenesArray.push({
        scene: i + 1,
        duration: formatTime(duration),
      });
    }

    setScenes(scenesArray);
  };

  useEffect(() => {
    calculateDuration();
  }, [script, language, speed]);

  const formatTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const getTikTokFormat = (): { label: string; color: string } => {
    if (duration < 15) return { label: '15s Format', color: 'bg-green-100 text-green-800 border-green-300' };
    if (duration < 60) return { label: '60s Format', color: 'bg-green-100 text-green-800 border-green-300' };
    if (duration < 180) return { label: '3min Format', color: 'bg-blue-100 text-blue-800 border-blue-300' };
    if (duration <= 600) return { label: '10min Format', color: 'bg-blue-100 text-blue-800 border-blue-300' };
    return { label: 'Exceeds Limit', color: 'bg-red-100 text-red-800 border-red-300' };
  };

  const exceedsLimit = duration > 600;
  const tiktokFormat = getTikTokFormat();

  return (
    <div className="space-y-4">
      {/* Hero Section */}
      <div className="text-center">
        <div className="mx-auto w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
          <Clock className="h-7 w-7 text-primary" />
        </div>
        <h2 className="text-2xl font-bold text-foreground text-center">Script Timer</h2>
        <p className="text-sm text-muted-foreground text-center">
          Estimate video duration from your script - supports English and Chinese
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Control Panel */}
        <div className="space-y-4">
          {/* Language Selection */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Language</h3>
            <div className="flex gap-2">
              {(['en', 'cn'] as const).map((lang) => (
                <button
                  key={lang}
                  onClick={() => setLanguage(lang)}
                  className={`flex-1 px-3 py-2 rounded-xl font-medium transition text-sm ${
                    language === lang
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground hover:bg-muted/80'
                  }`}
                >
                  {lang === 'en' ? 'English' : 'Chinese'}
                </button>
              ))}
            </div>
          </div>

          {/* Speed Control */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Speaking Speed</h3>
            <div className="space-y-2">
              {(['slow', 'normal', 'fast'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSpeed(s)}
                  className={`w-full px-3 py-2 rounded-xl font-medium transition text-sm ${
                    speed === s
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground hover:bg-muted/80'
                  }`}
                >
                  {s === 'slow'
                    ? `Slow (${language === 'en' ? '120 wpm' : '160 cpm'})`
                    : s === 'normal'
                      ? `Normal (${language === 'en' ? '150 wpm' : '200 cpm'})`
                      : `Fast (${language === 'en' ? '180 wpm' : '240 cpm'})`}
                </button>
              ))}
            </div>
          </div>

          {/* Statistics */}
          <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
            <h3 className="text-sm font-semibold text-foreground mb-3">Statistics</h3>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-muted-foreground">
                  {language === 'en' ? 'Words' : 'Characters'}
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {language === 'en' ? wordCount : charCount}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs font-medium text-muted-foreground">Total Characters</span>
                <span className="text-sm font-semibold text-foreground">{charCount}</span>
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
              placeholder="Paste your script here..."
              className="w-full h-48 px-4 py-3 rounded-xl border border-border bg-background text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/50 focus:ring-2 focus:ring-primary/10 transition resize-none font-mono text-sm"
            />
          </div>

          {/* Duration Estimate */}
          {script.trim() && (
            <>
              <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6">
                <div className="flex items-center gap-4">
                  <Clock className="w-6 h-6 text-primary flex-shrink-0" />
                  <div>
                    <p className="text-xs font-medium text-muted-foreground">Estimated Duration</p>
                    <p className="text-4xl font-bold text-foreground">{formatTime(duration)}</p>
                  </div>
                </div>

                {exceedsLimit && (
                  <div className="flex items-center gap-2 bg-red-50 rounded-lg p-4 border border-red-200 mt-4">
                    <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                    <p className="text-sm text-red-700 font-medium">
                      Exceeds TikTok 10-minute limit
                    </p>
                  </div>
                )}
              </div>

              {/* TikTok Format */}
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-3">TikTok Format</h3>
                <div
                  className={`inline-block px-4 py-2 rounded-xl font-medium text-sm border ${tiktokFormat.color}`}
                >
                  {tiktokFormat.label}
                </div>
              </div>

              {/* Scene Breakdown */}
              <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-5">
                <h3 className="text-sm font-semibold text-foreground mb-4">Scene Breakdown (15s per scene)</h3>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {scenes.map((scene) => (
                    <div
                      key={scene.scene}
                      className="bg-muted rounded-lg p-3 flex items-center justify-between"
                    >
                      <span className="text-sm font-medium text-foreground">
                        Scene {scene.scene}
                      </span>
                      <span className="text-xs font-mono text-muted-foreground">
                        {scene.duration}
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground mt-3">
                  Total {scenes.length} scenes (15s each) - one transition point per scene
                </p>
              </div>

              {/* Tip */}
              <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4">
                <p className="text-sm text-blue-900">
                  Each 15-second scene represents a natural transition point for camera cuts or scene changes.
                </p>
              </div>
            </>
          )}

          {/* Empty State */}
          {!script.trim() && (
            <div className="rounded-2xl border border-border/60 bg-card shadow-sm p-12 text-center">
              <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Enter your script to start timing</p>
            </div>
          )}
        </div>
      </div>

      {/* CTA Section */}
      <div className="rounded-2xl bg-primary/5 border border-primary/20 p-6 text-center">
        <h3 className="text-base font-bold text-foreground mb-1">Plan your video shots</h3>
        <p className="text-sm text-muted-foreground">Use scene breakdown to organize your shots and transitions →</p>
      </div>
    </div>
  );
};

export default ScriptTimer;
