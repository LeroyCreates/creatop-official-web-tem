/**
 * TagManager — Dialog for managing tags and tag categories
 */
import { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Edit2, Check, X, FolderOpen, Tag } from 'lucide-react';
import { resourceLibraryService, type TagInfo, type TagCategory } from '@/services/resourceLibraryService';
import { getTagColorClass } from './TagSelector';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';

const PRESET_COLORS = ['red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink', 'gray'];

interface TagManagerProps {
  open: boolean;
  onClose: () => void;
}

export const TagManager = ({ open, onClose }: TagManagerProps) => {
  const { toast } = useToast();
  const { t } = useLanguage();
  const tm = (t as any).tagManager || {} as any;
  const [categories, setCategories] = useState<TagCategory[]>([]);
  const [tags, setTags] = useState<TagInfo[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  // New item forms
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('blue');
  const [editingTagId, setEditingTagId] = useState<number | null>(null);
  const [editingTagName, setEditingTagName] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [catRes, tagRes] = await Promise.all([
        resourceLibraryService.getTagCategories({ pageSize: 50 }),
        resourceLibraryService.getTags({ pageSize: 200 }),
      ]);
      setCategories(catRes.records);
      setTags(tagRes.records);
    } catch { toast({ title: tm.failedToLoadTags || 'Failed to load tags', variant: 'destructive' }); }
    finally { setLoading(false); }
  }, [toast]);

  useEffect(() => { if (open) loadData(); }, [open, loadData]);

  const filteredTags = selectedCategoryId
    ? tags.filter(t => t.tagCategoryId === selectedCategoryId)
    : tags;

  // ── Category CRUD ──
  const addCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      await resourceLibraryService.createTagCategories([{ tagCategoryName: newCategoryName.trim(), status: 1 }]);
      setNewCategoryName('');
      await loadData();
      toast({ title: tm.categoryCreated || 'Category created' });
    } catch { toast({ title: tm.failed || 'Failed', variant: 'destructive' }); }
  };

  const deleteCategory = async (id: number) => {
    try {
      await resourceLibraryService.deleteTagCategories([id]);
      if (selectedCategoryId === id) setSelectedCategoryId(null);
      await loadData();
    } catch { toast({ title: tm.failed || 'Failed', variant: 'destructive' }); }
  };

  // ── Tag CRUD ──
  const addTag = async () => {
    if (!newTagName.trim()) return;
    try {
      await resourceLibraryService.createTags([{
        tagName: newTagName.trim(),
        tagColor: newTagColor,
        tagCategoryId: selectedCategoryId || undefined,
        status: 1,
      }]);
      setNewTagName('');
      await loadData();
      toast({ title: tm.tagCreated || 'Tag created' });
    } catch { toast({ title: tm.failed || 'Failed', variant: 'destructive' }); }
  };

  const deleteTag = async (id: number) => {
    try {
      await resourceLibraryService.deleteTags([id]);
      await loadData();
    } catch { toast({ title: tm.failed || 'Failed', variant: 'destructive' }); }
  };

  const saveTagEdit = async (id: number) => {
    if (!editingTagName.trim()) return;
    try {
      await resourceLibraryService.updateTags([{ id, tagName: editingTagName.trim() }]);
      setEditingTagId(null);
      await loadData();
    } catch { toast({ title: tm.failed || 'Failed', variant: 'destructive' }); }
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><Tag className="h-5 w-5" /> {tm.title || "Manage Tags"}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex gap-4 min-h-0 overflow-hidden">
          {/* Left: Categories */}
          <div className="w-48 shrink-0 flex flex-col border-r border-border pr-3 overflow-y-auto">
            <div className="text-xs font-semibold text-muted-foreground uppercase mb-2 flex items-center gap-1">
              <FolderOpen className="h-3 w-3" /> {tm.categories || "Categories"}
            </div>

            <button
              onClick={() => setSelectedCategoryId(null)}
              className={`text-left text-xs px-2 py-1.5 rounded-md mb-0.5 transition ${selectedCategoryId === null ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted text-foreground'}`}
            >
              {tm.allTags || "All Tags"} ({tags.length})
            </button>

            {categories.map(cat => (
              <div key={cat.id} className={`group flex items-center gap-1 text-xs px-2 py-1.5 rounded-md mb-0.5 transition cursor-pointer ${selectedCategoryId === cat.id ? 'bg-primary/10 text-primary font-medium' : 'hover:bg-muted text-foreground'}`}>
                <span className="flex-1 truncate" onClick={() => setSelectedCategoryId(cat.id)}>{cat.tagCategoryName}</span>
                <button onClick={() => deleteCategory(cat.id)} className="opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            ))}

            <div className="flex gap-1 mt-2">
              <Input
                placeholder={tm.newCategoryPlaceholder || "New category..."}
                value={newCategoryName}
                onChange={e => setNewCategoryName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addCategory()}
                className="h-7 text-xs"
              />
              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 shrink-0" onClick={addCategory}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          {/* Right: Tags */}
          <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
            <div className="text-xs font-semibold text-muted-foreground uppercase mb-2">
              Tags {selectedCategoryId ? `in "${categories.find(c => c.id === selectedCategoryId)?.tagCategoryName}"` : '(All)'}
            </div>

            <div className="flex flex-wrap gap-1.5 mb-3">
              {filteredTags.map(tag => (
                <div key={tag.id} className="group relative">
                  {editingTagId === tag.id ? (
                    <div className="flex items-center gap-1">
                      <Input
                        value={editingTagName}
                        onChange={e => setEditingTagName(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && saveTagEdit(tag.id)}
                        className="h-6 w-24 text-xs"
                        autoFocus
                      />
                      <button onClick={() => saveTagEdit(tag.id)}><Check className="h-3 w-3 text-emerald-500" /></button>
                      <button onClick={() => setEditingTagId(null)}><X className="h-3 w-3 text-muted-foreground" /></button>
                    </div>
                  ) : (
                    <Badge
                      variant="outline"
                      className={`text-xs cursor-default pr-1 ${getTagColorClass(tag.tagColor)}`}
                    >
                      {tag.tagName}
                      <button
                        onClick={() => { setEditingTagId(tag.id); setEditingTagName(tag.tagName); }}
                        className="ml-1 opacity-0 group-hover:opacity-100"
                      >
                        <Edit2 className="h-2.5 w-2.5" />
                      </button>
                      <button onClick={() => deleteTag(tag.id)} className="ml-0.5 opacity-0 group-hover:opacity-100 text-destructive">
                        <X className="h-2.5 w-2.5" />
                      </button>
                    </Badge>
                  )}
                </div>
              ))}
              {filteredTags.length === 0 && <p className="text-xs text-muted-foreground py-4">{tm.noTagsYet || "No tags yet"}</p>}
            </div>

            {/* Add new tag */}
            <div className="border-t border-border pt-3 mt-auto">
              <div className="flex items-center gap-2">
                <Input
                  placeholder={tm.newTagPlaceholder || "New tag name..."}
                  value={newTagName}
                  onChange={e => setNewTagName(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addTag()}
                  className="h-8 text-xs flex-1"
                />
                <Button size="sm" className="h-8 text-xs" onClick={addTag}>
                  <Plus className="h-3 w-3 mr-1" /> {tm.add || "Add"}
                </Button>
              </div>
              <div className="flex items-center gap-1.5 mt-2">
                <span className="text-[10px] text-muted-foreground">{tm.colorLabel || "Color:"}</span>
                {PRESET_COLORS.map(c => (
                  <button
                    key={c}
                    onClick={() => setNewTagColor(c)}
                    className={`h-5 w-5 rounded-full border-2 transition ${getTagColorClass(c).split(' ')[0]} ${newTagColor === c ? 'border-foreground scale-110' : 'border-transparent'}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
