import { useState, useEffect } from 'react';
import { Clock, AlertCircle, Zap, BarChart3, TrendingUp, ChevronDown } from 'lucide-react';
import FreeToolHero from '@/components/FreeToolHero';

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
  const [expandedTips, setExpandedTips] = useState(false);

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
    if (duration <= 15) formats.push({ name: '15s Story', fits: true, threshold: 15, color: 'from-emerald-500 to-emerald-600' });
    if (duration <= 60) formats.push({ name: '60s Standard', fits: true, threshold: 60, color: 'from-blue-500 to-blue-600' });
    if (duration <= 180) formats.push({ name: '3min Extended', fits: true, threshold: 180, color: 'from-purple-500 to-purple-600' });
    if (duration <= 600) formats.push({ name: '10min Long', fits: true, threshold: 600, color: 'from-rose-500 to-rose-600' });

    if (formats.length === 0) {
      formats.push({ name: 'Exceeds Limit', fits: false, threshold: 600, color: 'from-red-500 to-red-600' });
    }

    return formats;
  };

  // Get current format badge
  const getCurrentFormat = () => {
    if (duration <= 15) return { name: '15s Story', emoji: '⚡', color: 'emerald' };
    if (duration <= 60) return { name: '60s Standard', emoji: '⭐', color: 'blue' };
    if (duration <= 180) return { name: '3min Extended', emoji: '📱', color: 'purple' };
    if (duration <= 600) return { name: '10min Long', emoji: '🎬', color: 'rose' };
    return { name: 'Exceeds Limit', emoji: '⚠️', color: 'red' };
  };

  // Timeline segment colors
  const getSegmentColor = (range: string) => {
    const colors: { [key: string]: string } = {
      '0-15': 'from-emerald-400 to-emerald-500',
      '15-60': 'from-blue-400 to-blue-500',
      '60-180': 'from-purple-400 to-purple-500',
      '180-600': 'from-rose-400 to-rose-500',
    };
    return colors[range] || 'from-gray-400 to-gray-500';
  };

  // Engagement tips
  const getEngagementTips = () => {
    if (duration < 15) return [
      { icon: '🚀', text: 'Perfect for Stories! Short & impactful content gets 3x more engagement' },
      { icon: '⚡', text: 'Hook viewers immediately in first 2 seconds' },
      { icon: '📊', text: 'Story format has highest completion rates' },
    ];
    if (duration < 60) return [
      { icon: '⭐', text: 'Ideal Standard Format! Scripts under 60s get 2.5x more completions' },
      { icon: '🎯', text: 'Sweet spot for algorithm boost and viral potential' },
      { icon: '💫', text: 'Maintain energy throughout - avoid slow sections' },
    ];
    if (duration < 180) return [
      { icon: '📱', text: 'Extended Format! Good for deeper storytelling with solid retention' },
      { icon: '🎬', text: 'Split into chapters to maintain viewer interest' },
      { icon: '🔗', text: 'Use scene transitions every 30-45 seconds' },
    ];
    if (duration < 600) return [
      { icon: '🎬', text: 'Long-form Content! Best for education/entertainment series' },
      { icon: '📺', text: 'Consider breaking into multiple episodes' },
      { icon: '🎯', text: 'Add chapter markers and navigation text' },
    ];
    return [
      { icon: '⚠️', text: 'Exceeds Limits! Consider splitting into multiple videos' },
      { icon: '✂️', text: 'Break into 2-3 separate videos for better performance' },
      { icon: '🔄', text: 'Create a series for better audience retention' },
    ];
  };

  const exceedsLimit = duration > 600;
  const tiktokFormats = getTikTokFormats();
  const currentFormat = getCurrentFormat();
  const engagementTips = getEngagementTips();
  const wpmPresets = [
    { label: 'Slow', value: 100 },
    { label: 'Conversational', value: 130 },
    { label: 'Normal', value: 150 },
    { label: 'Fast', value: 170 },
    { label: 'Rapid', value: 200 },
  ];

  return (
    <div className="space-y-6">
      <FreeToolHero toolId="script-timer" />
      <style>{`
        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes scaleIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        @keyframes progressFill {
          from {
            width: 0%;
          }
          to {
            width: var(--target-width);
          }
        }

        @keyframes slideInRight {
          from {
            opacity: 0;
            transform: translateX(-12px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes pulseRing {
          0% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.7);
          }
          70% {
            box-shadow: 0 0 0 10px rgba(59, 130, 246, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
          }
        }

        @keyframes countUp {
          from {
            opacity: 0.5;
            transform: translateY(-4px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeInUp {
          animation: fadeInUp 0.5s ease-out;
        }

        .animate-scaleIn {
          animation: scaleIn 0.3s ease-out;
        }

        .animate-slideInRight {
          animation: slideInRight 0.4s ease-out;
        }

        .animate-pulseRing {
          animation: pulseRing 2s infinite;
        }

        .animate-countUp {
          animation: countUp 0.4s ease-out;
        }

        input[type='range'] {
          background: linear-gradient(to right, rgb(59, 130, 246) 0%, rgb(59, 130, 246) ${customWPM > 80 ? ((customWPM - 80) / 120) * 100 : 0}%, rgb(229, 231, 235) ${customWPM > 80 ? ((customWPM - 80) / 120) * 100 : 0}%, rgb(229, 231, 235) 100%);
        }

        input[type='range']::-webkit-slider-thumb {
          appearance: none;
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: linear-gradient(135deg, rgb(59, 130, 246), rgb(37, 99, 235));
          cursor: pointer;
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
          transition: all 0.2s ease;
        }

        input[type='range']::-webkit-slider-thumb:hover {
          transform: scale(1.15);
          box-shadow: 0 6px 16px rgba(59, 130, 246, 0.6);
        }

        input[type='range']::-moz-range-thumb {
          width: 20px;
          height: 20px;
          border-radius: 50%;
          background: linear-gradient(135deg, rgb(59, 130, 246), rgb(37, 99, 235));
          cursor: pointer;
          border: 3px solid white;
          box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
          transition: all 0.2s ease;
        }

        input[type='range']::-moz-range-thumb:hover {
          transform: scale(1.15);
          box-shadow: 0 6px 16px rgba(59, 130, 246, 0.6);
        }

        .gradient-text {
          background: linear-gradient(135deg, rgb(59, 130, 246), rgb(79, 70, 229));
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }

        .scene-card {
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .scene-card:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
        }

        .format-card {
          transition: all 0.3s ease;
          position: relative;
          overflow: hidden;
        }

        .format-card::before {
          content: '';
          position: absolute;
          top: 0;
          left: -100%;
          width: 100%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.1), transparent);
          transition: left 0.5s ease;
        }

        .format-card:hover::before {
          left: 100%;
        }

        .timeline-segment {
          transition: flex 0.4s ease, filter 0.3s ease;
          position: relative;
        }

        .timeline-segment::after {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          bottom: 0;
          background: linear-gradient(180deg, rgba(255, 255, 255, 0.3), transparent);
          border-radius: 12px;
          opacity: 0;
          transition: opacity 0.3s ease;
        }

        .timeline-segment:hover::after {
          opacity: 1;
        }
      `}</style>

      {/* Header Section - Main Timer Display */}
      {script.trim() && (
        <div className="animate-fadeInUp">
          <div className="relative rounded-2xl bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 border border-blue-200/50 shadow-xl overflow-hidden">
            {/* Background gradient effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-indigo-500/5 to-purple-500/5" />

            <div className="relative p-8 md:p-12 flex items-end justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-slate-600 mb-3 uppercase tracking-wider">Estimated Duration</p>
                <div className="flex items-baseline gap-4">
                  <p className="text-6xl md:text-7xl font-black text-transparent bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 bg-clip-text tabular-nums animate-countUp">
                    {formatTime(duration)}
                  </p>
                </div>

                {/* Current Format Badge */}
                {script.trim() && (
                  <div className="mt-6 inline-flex items-center gap-3 px-5 py-3 rounded-full bg-white/80 backdrop-blur-md border border-white/60 shadow-lg">
                    <span className="text-2xl">{currentFormat.emoji}</span>
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Perfect For</p>
                      <p className="text-sm font-bold text-slate-900">{currentFormat.name}</p>
                    </div>
                  </div>
                )}
              </div>

              <Clock className="w-16 h-16 text-blue-400/40 flex-shrink-0 animate-fadeInUp" style={{ animationDelay: '0.1s' }} />
            </div>

            {exceedsLimit && (
              <div className="relative mx-8 mb-8 p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 animate-slideInRight">
                <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm font-medium text-red-700">
                  Exceeds TikTok 10-minute limit. Consider splitting into {Math.ceil(duration / 600)} separate videos for maximum engagement.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Sidebar - Controls */}
        <div className="lg:col-span-1 space-y-6">
          {/* Language Detection Badge */}
          <div className="animate-fadeInUp rounded-2xl border border-slate-200/60 bg-white/50 backdrop-blur-sm shadow-md p-6 hover:shadow-lg transition-all duration-300">
            <div className="flex items-center gap-2 mb-4">
              <span className="text-2xl">{detectedLanguage === 'en' ? '🇬🇧' : '🇨🇳'}</span>
              <h3 className="text-sm font-bold text-slate-900">Language Detected</h3>
            </div>
            <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/50 text-sm font-semibold text-blue-700">
              {detectedLanguage === 'en' ? 'English (WPM)' : 'Chinese (CPM)'}
            </div>
            <p className="text-xs text-slate-600 mt-4 leading-relaxed">
              {detectedLanguage === 'en'
                ? 'Using Words Per Minute (130 WPM standard)'
                : 'Using Characters Per Minute (250 CPM standard)'}
            </p>
          </div>

          {/* Speaking Speed Control */}
          <div
            className="animate-fadeInUp rounded-2xl border border-slate-200/60 bg-white/50 backdrop-blur-sm shadow-md p-6 hover:shadow-lg transition-all duration-300"
            style={{ animationDelay: '0.1s' }}
          >
            <h3 className="text-sm font-bold text-slate-900 mb-6">Speaking Speed</h3>

            {/* Custom Slider */}
            <div className="space-y-5">
              <div className="relative pt-3 pb-1">
                <input
                  type="range"
                  min="80"
                  max="200"
                  step="5"
                  value={customWPM}
                  onChange={(e) => setCustomWPM(parseInt(e.target.value))}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:ring-offset-2"
                  style={{ '--target-width': `${((customWPM - 80) / 120) * 100}%` } as React.CSSProperties}
                />
                <div className="absolute top-0 left-0 right-0 flex justify-between text-xs font-semibold text-slate-500 px-1">
                  <span>80</span>
                  <span>200</span>
                </div>
              </div>

              {/* Current Speed Display */}
              <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/40">
                <span className="text-xs font-medium text-slate-600 uppercase tracking-wider">Current Speed</span>
                <span className="text-2xl font-black text-transparent bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text">
                  {customWPM}
                </span>
              </div>

              {/* Preset Speed Buttons */}
              <div className="grid grid-cols-2 gap-2">
                {wpmPresets.map((preset, idx) => (
                  <button
                    key={preset.value}
                    onClick={() => setCustomWPM(preset.value)}
                    className={`relative px-3 py-2.5 rounded-lg font-semibold text-xs transition-all duration-300 overflow-hidden group ${
                      customWPM === preset.value
                        ? 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-500/30'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200 border border-slate-300/50'
                    }`}
                    style={{ animationDelay: `${idx * 0.05}s` }}
                  >
                    <span className="relative z-10">{preset.label}</span>
                    {customWPM === preset.value && (
                      <div className="absolute inset-0 bg-white/20 animate-pulse" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Word Statistics */}
          <div
            className="animate-fadeInUp rounded-2xl border border-slate-200/60 bg-white/50 backdrop-blur-sm shadow-md p-6 hover:shadow-lg transition-all duration-300"
            style={{ animationDelay: '0.2s' }}
          >
            <div className="flex items-center gap-2 mb-6">
              <BarChart3 className="w-5 h-5 text-indigo-600" />
              <h3 className="text-sm font-bold text-slate-900">Content Analysis</h3>
            </div>
            <div className="space-y-4">
              {[
                {
                  label: detectedLanguage === 'en' ? 'Words' : 'Characters',
                  value: detectedLanguage === 'en' ? wordStats.words : wordStats.chars,
                  icon: '📝',
                },
                { label: 'Sentences', value: wordStats.sentences, icon: '📄' },
                { label: 'Paragraphs', value: wordStats.paragraphs, icon: '📑' },
                { label: 'Avg Words/Sent', value: wordStats.avgWordsPerSentence, icon: '⚡' },
              ].map((stat, idx) => (
                <div key={stat.label} className="flex items-center justify-between pb-3 border-b border-slate-200/50 last:border-0">
                  <span className="text-xs font-medium text-slate-600 flex items-center gap-2">
                    <span className="text-lg">{stat.icon}</span>
                    {stat.label}
                  </span>
                  <span className="text-lg font-bold text-slate-900">{stat.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Main Content Area */}
        <div className="lg:col-span-3 space-y-6">
          {/* Script Input */}
          <div className="animate-fadeInUp rounded-2xl border border-slate-200/60 bg-white/50 backdrop-blur-sm shadow-md overflow-hidden hover:shadow-lg transition-all duration-300">
            <div className="p-6 border-b border-slate-200/40 bg-gradient-to-r from-slate-50 to-transparent">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span className="text-lg">📝</span>
                Script Input
              </h3>
              {script.trim() && (
                <p className="text-xs text-slate-600 mt-2">
                  {detectedLanguage === 'en' ? wordStats.words : wordStats.chars} {detectedLanguage === 'en' ? 'words' : 'characters'} • {wordStats.paragraphs} scene{wordStats.paragraphs !== 1 ? 's' : ''}
                </p>
              )}
            </div>
            <div className="relative p-6">
              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder="Paste your script here... (separate paragraphs with blank lines for scene breakdown)"
                className="w-full min-h-[280px] px-5 py-4 rounded-xl border border-slate-300/40 bg-white/80 text-slate-900 placeholder:text-slate-500/60 outline-none focus:ring-2 focus:ring-blue-400/30 focus:border-blue-400 transition-all duration-200 resize-none font-mono text-sm leading-relaxed focus:bg-white"
              />
              {script.trim() && (
                <div className="absolute bottom-4 right-4 text-xs font-medium text-slate-500 bg-white/80 backdrop-blur-sm px-3 py-1 rounded-full">
                  {script.length} characters
                </div>
              )}
            </div>
          </div>

          {script.trim() && (
            <>
              {/* Timeline Visualization */}
              <div className="animate-fadeInUp rounded-2xl border border-slate-200/60 bg-white/50 backdrop-blur-sm shadow-md p-6 hover:shadow-lg transition-all duration-300" style={{ animationDelay: '0.15s' }}>
                <h3 className="text-sm font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <span className="text-lg">📊</span>
                  Timeline Progress
                </h3>

                {/* Segmented Timeline Bar */}
                <div className="space-y-4">
                  <div className="flex gap-1 h-14 rounded-2xl overflow-hidden border border-slate-300/40 shadow-md">
                    {[
                      { range: '0-15', width: 'flex-[0.5]', label: '15s', duration: 15 },
                      { range: '15-60', width: 'flex-[1.5]', label: '60s', duration: 60 },
                      { range: '60-180', width: 'flex-[2]', label: '3min', duration: 180 },
                      { range: '180-600', width: 'flex-[7]', label: '10min', duration: 600 },
                    ].map((segment) => {
                      const isCurrentSegment = duration <= segment.duration && (segment.range === '0-15' || duration > parseInt(segment.range.split('-')[0]));
                      return (
                        <div
                          key={segment.range}
                          className={`timeline-segment ${segment.width} bg-gradient-to-b from-transparent to-slate-100/50 border-r border-slate-300/20 flex items-center justify-center text-xs font-bold text-slate-700 hover:from-white hover:to-white/50 relative group`}
                        >
                          <div className={`absolute inset-0 bg-gradient-to-b ${getSegmentColor(segment.range)} opacity-0 group-hover:opacity-10 transition-opacity duration-300`} />
                          <span className="relative z-10 font-semibold text-slate-800 group-hover:text-slate-900">{segment.label}</span>

                          {/* Tooltip on hover */}
                          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-medium whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity duration-200 pointer-events-none">
                            {segment.label} format
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Progress Indicator */}
                  <div className="relative h-3 rounded-full bg-slate-200/50 border border-slate-300/40 overflow-hidden shadow-inner">
                    <div
                      className={`h-full bg-gradient-to-r ${
                        duration <= 15
                          ? 'from-emerald-400 to-emerald-500'
                          : duration <= 60
                            ? 'from-blue-400 to-blue-500'
                            : duration <= 180
                              ? 'from-purple-400 to-purple-500'
                              : 'from-rose-400 to-rose-500'
                      } rounded-full transition-all duration-300 relative shadow-lg`}
                      style={{ width: `${Math.min((duration / 600) * 100, 100)}%` }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-r from-white/40 to-transparent animate-pulse" />
                    </div>

                    {/* Marker Dot */}
                    <div
                      className="absolute top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-2 border-white bg-gradient-to-br from-blue-600 to-indigo-600 shadow-lg animate-pulseRing"
                      style={{ left: `calc(${Math.min((duration / 600) * 100, 100)}% - 8px)` }}
                    />
                  </div>

                  {/* Time Labels */}
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-600">
                    <span className="uppercase tracking-wider">0s</span>
                    <span className="uppercase tracking-wider">{formatTime(duration)}</span>
                    <span className="uppercase tracking-wider">10min</span>
                  </div>
                </div>
              </div>

              {/* Format Compatibility Cards */}
              <div className="animate-fadeInUp rounded-2xl border border-slate-200/60 bg-white/50 backdrop-blur-sm shadow-md p-6 hover:shadow-lg transition-all duration-300" style={{ animationDelay: '0.2s' }}>
                <h3 className="text-sm font-bold text-slate-900 mb-6 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-indigo-600" />
                  TikTok Format Fit
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {tiktokFormats.map((format, idx) => (
                    <div
                      key={format.name}
                      className={`format-card relative rounded-xl p-4 border transition-all duration-300 ${
                        format.fits
                          ? 'bg-gradient-to-br from-emerald-50 to-teal-50 border-emerald-300/60 shadow-md hover:shadow-lg hover:border-emerald-400'
                          : 'bg-gradient-to-br from-slate-100 to-slate-50 border-slate-300/40 opacity-50 shadow-none'
                      }`}
                      style={{ animationDelay: `${idx * 0.08}s` }}
                    >
                      <div className="text-3xl font-bold mb-2">{format.fits ? '✓' : '✗'}</div>
                      <p className="text-xs font-bold text-slate-900 mb-1">{format.name}</p>
                      <p className="text-xs text-slate-600">{format.threshold}s max</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Engagement Tips */}
              <div className="animate-fadeInUp rounded-2xl border border-slate-200/60 bg-white/50 backdrop-blur-sm shadow-md overflow-hidden hover:shadow-lg transition-all duration-300" style={{ animationDelay: '0.25s' }}>
                <button
                  onClick={() => setExpandedTips(!expandedTips)}
                  className="w-full p-6 flex items-center justify-between hover:bg-gradient-to-r hover:from-slate-50 hover:to-transparent transition-all duration-300"
                >
                  <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                    <span className="text-lg">💡</span>
                    Engagement Tips
                  </h3>
                  <ChevronDown
                    className={`w-5 h-5 text-slate-600 transition-transform duration-300 ${expandedTips ? 'rotate-180' : ''}`}
                  />
                </button>

                {expandedTips && (
                  <div className="border-t border-slate-200/40 p-6 space-y-3">
                    {engagementTips.map((tip, idx) => (
                      <div
                        key={idx}
                        className="flex gap-3 p-4 rounded-xl bg-gradient-to-r from-indigo-50/80 to-purple-50/80 border border-indigo-200/50 hover:border-indigo-300/80 transition-all duration-300 group"
                        style={{ animationDelay: `${idx * 0.1}s`, animation: expandedTips ? 'fadeInUp 0.4s ease-out' : 'none' }}
                      >
                        <span className="text-lg flex-shrink-0 group-hover:scale-125 transition-transform duration-300">{tip.icon}</span>
                        <p className="text-sm font-medium text-slate-800 leading-relaxed">{tip.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Scene Breakdown */}
              {scenes.length > 0 && (
                <div className="animate-fadeInUp rounded-2xl border border-slate-200/60 bg-white/50 backdrop-blur-sm shadow-md p-6 hover:shadow-lg transition-all duration-300" style={{ animationDelay: '0.3s' }}>
                  <h3 className="text-sm font-bold text-slate-900 mb-6 flex items-center gap-2">
                    <span className="text-lg">🎬</span>
                    Scene Breakdown
                  </h3>
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {scenes.map((scene, idx) => (
                      <div
                        key={scene.index}
                        className="scene-card rounded-xl p-4 border border-slate-300/40 bg-gradient-to-r from-slate-50/80 to-indigo-50/40 hover:border-indigo-400/60 hover:bg-gradient-to-r hover:from-indigo-50 hover:to-purple-50/50"
                        style={{ animationDelay: `${idx * 0.08}s`, animation: 'fadeInUp 0.5s ease-out' }}
                      >
                        <div className="flex items-start justify-between gap-4 mb-3">
                          <div className="flex-1">
                            <div className="inline-block px-3 py-1 rounded-lg bg-gradient-to-r from-indigo-500 to-purple-500 text-white text-xs font-bold mb-2">
                              Scene {scene.index}
                            </div>
                            <p className="text-sm font-medium text-slate-900 line-clamp-2">{scene.text}</p>
                            <div className="flex gap-3 mt-3 text-xs font-semibold text-slate-600">
                              <span className="px-2 py-1 rounded-md bg-blue-100/60 text-blue-700">{scene.words} words</span>
                              <span className="px-2 py-1 rounded-md bg-purple-100/60 text-purple-700">{scene.chars} chars</span>
                            </div>
                          </div>
                          <div className="text-right flex-shrink-0 text-white bg-gradient-to-br from-indigo-500 to-purple-600 rounded-lg p-3 shadow-md">
                            <p className="text-xs font-semibold opacity-90">Duration</p>
                            <p className="text-lg font-black font-mono">{formatTime(scene.duration)}</p>
                            <p className="text-xs opacity-80 mt-1">@ {formatTime(scene.cumulativeDuration)}</p>
                          </div>
                        </div>

                        {/* Scene Progress Bar */}
                        <div className="h-1.5 rounded-full overflow-hidden border border-slate-300/30 bg-slate-200/40">
                          <div
                            className={`h-full transition-all duration-500 bg-gradient-to-r ${
                              scene.cumulativeDuration <= 15
                                ? 'from-emerald-400 to-emerald-500'
                                : scene.cumulativeDuration <= 60
                                  ? 'from-blue-400 to-blue-500'
                                  : scene.cumulativeDuration <= 180
                                    ? 'from-purple-400 to-purple-500'
                                    : 'from-rose-400 to-rose-500'
                            } shadow-md`}
                            style={{ width: `${(scene.cumulativeDuration / Math.max(duration, 1)) * 100}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* CTA Section */}
              <div className="animate-fadeInUp rounded-2xl bg-gradient-to-br from-indigo-500/10 via-purple-500/10 to-rose-500/10 border border-indigo-300/40 p-8 text-center hover:shadow-lg transition-all duration-300" style={{ animationDelay: '0.35s' }}>
                <div className="flex items-center justify-center gap-3 mb-3">
                  <Zap className="w-6 h-6 text-indigo-600" />
                  <h3 className="text-lg font-bold text-slate-900">Ready to Optimize</h3>
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  Use the scene breakdown to plan shots, adjust pacing, or split into multiple videos for maximum engagement and algorithm performance.
                </p>
              </div>
            </>
          )}

          {/* Empty State */}
          {!script.trim() && (
            <div className="animate-fadeInUp rounded-2xl border-2 border-dashed border-slate-300/40 bg-gradient-to-br from-slate-50/80 to-indigo-50/40 p-16 text-center hover:border-indigo-300/60 transition-all duration-300">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-br from-indigo-100 to-purple-100 mb-6">
                <Clock className="w-10 h-10 text-indigo-500" />
              </div>
              <p className="text-lg font-bold text-slate-900 mb-2">No Script Yet</p>
              <p className="text-sm text-slate-600 max-w-sm mx-auto leading-relaxed">
                Paste your script above to instantly calculate duration, get smart TikTok format recommendations, and view detailed scene breakdown.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ScriptTimer;