/**
 * TikTok Preview — Dynamic mockup component for script preview
 * Shows how a generated script would look on TikTok
 * Supports scene navigation, caption, hashtags
 */
import { useState } from 'react';
import { Heart, MessageCircle, Share2, Bookmark, Music, ChevronLeft, ChevronRight } from 'lucide-react';
import { type ScriptGenerationResult } from '@/services/scriptGeneratorService';

interface TikTokPreviewProps {
  script: ScriptGenerationResult;
  caption?: string;
  hashtags?: string[];
  username?: string;
}

export function TikTokPreview({ script, caption, hashtags, username = '@creatop_user' }: TikTokPreviewProps) {
  const scenes = script.scriptContent?.scenes || [];
  const [activeScene, setActiveScene] = useState(0);
  const scene = scenes[activeScene];

  const displayCaption = caption || script.executionGuidance?.publishStrategy?.caption || '';
  const displayHashtags = hashtags || script.executionGuidance?.publishStrategy?.hashtags || [];

  const prev = () => setActiveScene(i => Math.max(0, i - 1));
  const next = () => setActiveScene(i => Math.min(scenes.length - 1, i + 1));

  if (!scene) return null;

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Phone frame */}
      <div className="relative w-[264px] h-[468px] bg-gradient-to-b from-slate-800 to-slate-900 rounded-[2rem] overflow-hidden border-2 border-slate-700 shadow-2xl">
        {/* Status bar */}
        <div className="flex items-center justify-between px-5 pt-3 pb-1 text-[9px] text-white/60">
          <span>9:41</span>
          <div className="flex gap-1">
            <div className="w-3 h-1.5 bg-white/40 rounded-sm" />
            <div className="w-1.5 h-1.5 bg-white/40 rounded-full" />
          </div>
        </div>

        {/* TikTok header */}
        <div className="flex items-center justify-center gap-6 py-2 text-[11px] text-white/50">
          <span>Following</span>
          <span className="text-white font-semibold border-b border-white pb-0.5">For You</span>
          <span>Shop</span>
        </div>

        {/* Scene content area */}
        <div className="absolute inset-0 top-16 bottom-24 flex flex-col items-center justify-center px-4">
          {/* Scene type badge */}
          <div className="bg-white/10 backdrop-blur-sm rounded-full px-3 py-1 mb-3">
            <span className="text-[10px] text-white/80 font-medium">{scene.sceneType}</span>
          </div>

          {/* Visual direction */}
          <p className="text-[10px] text-white/50 text-center mb-2 italic">
            🎬 {scene.visualDirection || scene.visualDescription}
          </p>

          {/* Dialogue / subtitle */}
          <div className="bg-black/40 backdrop-blur-sm rounded-xl px-3 py-2 max-w-full">
            <p className="text-white text-xs text-center font-medium leading-relaxed">
              "{scene.originalDialogue || scene.subtitleText || '...'}"
            </p>
          </div>

          {/* Time range */}
          <span className="text-[9px] text-white/30 mt-2">{scene.timeRange}</span>
        </div>

        {/* Right sidebar — interaction buttons */}
        <div className="absolute right-3 bottom-28 flex flex-col items-center gap-4">
          {[
            { icon: Heart, label: '185K', color: 'text-white' },
            { icon: MessageCircle, label: '12.3K', color: 'text-white' },
            { icon: Share2, label: '8.9K', color: 'text-white' },
            { icon: Bookmark, label: '', color: 'text-white' },
          ].map(({ icon: Icon, label, color }, i) => (
            <div key={i} className="flex flex-col items-center gap-0.5">
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                <Icon className={`h-4 w-4 ${color}`} />
              </div>
              {label && <span className="text-[8px] text-white/70">{label}</span>}
            </div>
          ))}
        </div>

        {/* Bottom info */}
        <div className="absolute bottom-3 left-3 right-12 space-y-1">
          <p className="text-white text-[11px] font-semibold">{username}</p>
          <p className="text-white/80 text-[9px] leading-tight line-clamp-2">
            {displayCaption}
          </p>
          {displayHashtags.length > 0 && (
            <p className="text-[9px] text-white/60 truncate">
              {displayHashtags.join(' ')}
            </p>
          )}
          <div className="flex items-center gap-1 mt-1">
            <Music className="h-2.5 w-2.5 text-white/50" />
            <span className="text-[8px] text-white/40">Original Sound</span>
          </div>
        </div>
      </div>

      {/* Scene navigation */}
      {scenes.length > 1 && (
        <div className="flex items-center gap-3">
          <button onClick={prev} disabled={activeScene === 0}
            className="h-7 w-7 rounded-full border border-border flex items-center justify-center disabled:opacity-30 hover:bg-muted transition">
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <div className="flex gap-1">
            {scenes.map((_, i) => (
              <button key={i} onClick={() => setActiveScene(i)}
                className={`h-1.5 rounded-full transition-all ${i === activeScene ? 'w-4 bg-primary' : 'w-1.5 bg-muted-foreground/30'}`} />
            ))}
          </div>
          <button onClick={next} disabled={activeScene === scenes.length - 1}
            className="h-7 w-7 rounded-full border border-border flex items-center justify-center disabled:opacity-30 hover:bg-muted transition">
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Scene info */}
      <div className="text-center">
        <p className="text-xs font-medium text-foreground">Scene {activeScene + 1} of {scenes.length}</p>
        <p className="text-[10px] text-muted-foreground">{scene.emotionalTone || scene.sceneType}</p>
      </div>
    </div>
  );
}
