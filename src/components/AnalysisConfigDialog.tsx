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

const STORAGE_KEY = 'creatop_analysis_config';

interface AnalysisConfigDialogProps {
  open: boolean;
  onClose: () => void;
  onSave: (config: AnalysisConfig) => void;
  currentConfig: AnalysisConfig;
}

const DIMENSION_LABELS: { key: keyof AnalysisConfig['dimensions']; label: string; description: string }[] = [
  { key: 'visualDescription', label: 'Visual Description', description: 'Scene and visual content description' },
  { key: 'characterActions', label: 'Character Actions', description: 'What characters are doing in each scene' },
  { key: 'originalDialogue', label: 'Original Dialogue', description: 'Transcription of spoken words' },
  { key: 'chineseTranslation', label: 'Chinese Translation', description: 'Chinese translation of dialogue' },
  { key: 'subtitleText', label: 'Subtitle Text', description: 'On-screen text and subtitles' },
  { key: 'productionTips', label: 'Production Tips', description: 'Tips for recreating the scene' },
  { key: 'keyFrame', label: 'Key Frame', description: 'Key frame visual characteristics' },
];

export function AnalysisConfigDialog({ open, onClose, onSave, currentConfig }: AnalysisConfigDialogProps) {
  const [config, setConfig] = useState<AnalysisConfig>(currentConfig);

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
            Analysis Configuration
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <h4 className="text-sm font-semibold text-foreground mb-2">Analysis Dimensions</h4>
            <div className="space-y-2">
              {DIMENSION_LABELS.map(({ key, label, description }) => (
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
              ))}
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-foreground mb-2">Custom Analysis Prompt (Optional)</h4>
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
          <Button variant="ghost" size="sm" onClick={handleReset}>Reset to Default</Button>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSave}>Save Config</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Load saved config from localStorage */
export function loadSavedAnalysisConfig(): AnalysisConfig {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return DEFAULT_ANALYSIS_CONFIG;
}
