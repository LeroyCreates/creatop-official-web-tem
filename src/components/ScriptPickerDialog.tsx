/**
 * ScriptPickerDialog — Select a script from the library for reference mode
 */
import { useState, useEffect, useCallback } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Loader2, Search, FileText, Check } from 'lucide-react';
import { resourceLibraryService, type ScriptResource } from '@/services/resourceLibraryService';
import { useLanguage } from '@/contexts/LanguageContext';

interface ScriptPickerDialogProps {
  open: boolean;
  onClose: () => void;
  onSelect: (scriptContent: string, scriptTitle: string) => void;
}

export function ScriptPickerDialog({ open, onClose, onSelect }: ScriptPickerDialogProps) {
  const { t } = useLanguage();
  const sp = (t as any).scriptPicker || {} as any;
  const [scripts, setScripts] = useState<ScriptResource[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<number | null>(null);

  const loadScripts = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { pageNo: 1, pageSize: 50 };
      if (search.trim()) params.scriptTitle = search.trim();
      const res = await resourceLibraryService.getScripts(params);
      setScripts(res.records || []);
    } catch (e) {
      console.warn('Failed to load scripts:', e);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    if (open) {
      loadScripts();
      setSelected(null);
    }
  }, [open, loadScripts]);

  const handleConfirm = () => {
    const script = scripts.find(s => s.id === selected);
    if (script?.scriptContent) {
      onSelect(script.scriptContent, script.scriptTitle || 'Reference Script');
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-primary" />
            {sp.title || "Select Reference Script"}
          </DialogTitle>
        </DialogHeader>

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={sp.searchPlaceholder || "Search scripts..."}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 min-h-[200px]">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : scripts.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground">
              {sp.noScripts || "No scripts found. Generate scripts first to build your library."}
            </div>
          ) : (
            scripts.map(s => {
              const isSelected = selected === s.id;
              return (
                <Card
                  key={s.id}
                  className={`p-3 cursor-pointer transition-all hover:shadow-md ${isSelected ? 'ring-2 ring-primary bg-primary/5' : ''}`}
                  onClick={() => setSelected(s.id)}
                >
                  <div className="flex items-start gap-2">
                    <FileText className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-medium text-foreground truncate">{s.scriptTitle || (sp.untitled || 'Untitled')}</h4>
                        {isSelected && <Check className="h-4 w-4 text-primary shrink-0" />}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        {s.scriptType && <Badge variant="outline" className="text-[9px]">{s.scriptType}</Badge>}
                        {s.wordCount != null && <span className="text-[10px] text-muted-foreground">{s.wordCount} {sp.words || "words"}</span>}
                        {s.createTime && <span className="text-[10px] text-muted-foreground">{new Date(s.createTime).toLocaleDateString()}</span>}
                      </div>
                      {s.scriptContent && (
                        <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{s.scriptContent}</p>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t">
          <Button variant="outline" onClick={onClose}>{sp.cancel || "Cancel"}</Button>
          <Button onClick={handleConfirm} disabled={!selected}>
            {sp.useAsReference || "Use as Reference"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
