/**
 * AnalysisConfigDialog — Configure which analysis dimensions to include
 */
import { useState, useEffect } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Settings } from 'lucide-react';
import { type AnalysisConfig, DEFAULT_ANALYSIS_CONFIG } from '@/services/videoAnalyzerService';
import { useLanguage } from '@/contexts/LanguageContext';

const STORAGE_KEY = 'creatop_analysis_config';

interface AnalysisConfigDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (config: AnalysisConfig) => void;
  currentConfig: AnalysisConfig;
}

const DIMENSION_KEYS: (keyof AnalysisConfig['dimensions'])[] = [
  'visualDescription', 'characterActions', 'originalDialogue',
  'translatedDialogue', 'subtitleText', 'productionTips', 'keyFrame',
];

// Fallback English labels
const FALLBACK_LABELS: Record<string, { label: string; description: string }> = {
  visualDescription: { label: 'Visual Description', description: 'Scene and visual content description' },
  characterActions: { label: 'Character Actions', description: 'What characters are doing in each scene' },
  originalDialogue: { label: 'Original Dialogue', description: 'Transcription of spoken words' },
  translatedDialogue: { label: 'Translated Dialogue', description: 'Translate dialogue into your language' },
  subtitleText: { label: 'Subtitle Text', description: 'On-screen text and subtitles' },
  productionTips: { label: 'Production Tips', description: 'Tips for recreating the scene' },
  keyFrame: { label: 'Key Frame', description: 'Key frame visual characteristics' },
};

export function AnalysisConfigDialog({ open, onClose, onSave, currentConfig }: AnalysisConfigDialogProps) {
  const [config, setConfig] = useState<AnalysisConfig>(currentConfig);
  const { t } = useLanguage();
  const cl = (t.workspace?.videoAnalyzer as any)?.configLabels || {} as any;

  useEffect(() => {
    if (open) setConfig(currentConfig);
  }, [open, currentConfig]);

  const toggleDimension = (key: keyof AnalysisConfig['dimensions']) => {
    setConfig(prev => ({
      ...prev,
      dimensions: { ...prev.dimensions, [key]: !prev.dimensions[key] },
    }));
  };

  const handleSave = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    onSave(config);
    onClose();
  };

  const handleReset = () => {
    setConfig(DEFAULT_ANALYSIS_CONFIG);
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-primary" />
            {cl.title || 'Analysis Configuration'}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-semibold text-foreground mb-2">{cl.dimensions || 'Analysis Dimensions'}</h4>
            <div className="space-y-2">
              {DIMENSION_KEYS.map((key) => {
                const fb = FALLBACK_LABELS[key] || { label: key, description: '' };
                const label = cl[key] || fb.label;
                const description = cl[`${key}Desc`] || fb.description;
                return (
                <label
                  key={key}
                  className="flex items-start gap-3 rounded-lg border border-border p-3 cursor-pointer hover:bg-muted/30 transition"
                >
                  <Checkbox
                    checked={config.dimensions[key]}
                    onCheckedChange={() => toggleDimension(key)}
                    className="mt-0.5"
                  />
                  <div>
                    <div className="text-sm font-medium text-foreground">{label}</div>
                    <div className="text-xs text-muted-foreground">{description}</div>
                  </div>
                </label>
                );
              })}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-2">{cl.customPrompt || 'Custom Analysis Prompt (Optional)'}</h4>
            <Textarea
              placeholder="Add custom analysis instructions..."
              value={config.customPrompt || ''}
              onChange={(e) => setConfig(prev => ({ ...prev, customPrompt: e.target.value }))}
              rows={3}
              className="resize-none"
            />
          </div>
        </div>

        <div className="flex justify-between pt-3 border-t">
          <Button variant="ghost" size="sm" onClick={handleReset}>{cl.resetDefault || 'Reset to Default'}</Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>{cl.cancel || 'Cancel'}</Button>
            <Button onClick={handleSave}>{cl.saveConfig || 'Save Config'}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Load saved config from localStorage (with backward compat for chineseTranslation) */
export function loadSavedAnalysisConfig(): AnalysisConfig {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      // Migrate old chineseTranslation → translatedDialogue
      if (parsed.dimensions && 'chineseTranslation' in parsed.dimensions && !('translatedDialogue' in parsed.dimensions)) {
        parsed.dimensions.translatedDialogue = parsed.dimensions.chineseTranslation;
        delete parsed.dimensions.chineseTranslation;
      }
      return parsed;
    }
  } catch {}
  return DEFAULT_ANALYSIS_CONFIG;
}
