/**
 * TagSelector — Reusable multi-select tag dropdown
 * Used in: library search filter, bulk tagging, resource card tagging
 */
import { useState, useEffect, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Check, ChevronDown, X } from 'lucide-react';
import { resourceLibraryService, type TagInfo } from '@/services/resourceLibraryService';

const TAG_COLORS: Record<string, string> = {
  red: 'bg-red-100 text-red-700 border-red-200',
  orange: 'bg-orange-100 text-orange-700 border-orange-200',
  yellow: 'bg-yellow-100 text-yellow-700 border-yellow-200',
  green: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  blue: 'bg-blue-100 text-blue-700 border-blue-200',
  purple: 'bg-purple-100 text-purple-700 border-purple-200',
  pink: 'bg-pink-100 text-pink-700 border-pink-200',
  gray: 'bg-gray-100 text-gray-700 border-gray-200',
};

export function getTagColorClass(color?: string): string {
  return TAG_COLORS[color || ''] || TAG_COLORS.blue;
}

interface TagSelectorProps {
  selectedTagIds: number[];
  onChange: (tagIds: number[]) => void;
  placeholder?: string;
  className?: string;
}

export const TagSelector = ({ selectedTagIds, onChange, placeholder = 'Filter by tags...', className }: TagSelectorProps) => {
  const [open, setOpen] = useState(false);
  const [tags, setTags] = useState<TagInfo[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    resourceLibraryService.getTags({ pageSize: 200 }).then(res => setTags(res.records)).catch(() => {});
  }, []);

  const toggle = useCallback((id: number) => {
    onChange(
      selectedTagIds.includes(id)
        ? selectedTagIds.filter(t => t !== id)
        : [...selectedTagIds, id]
    );
  }, [selectedTagIds, onChange]);

  const filtered = tags.filter(t =>
    !search || t.tagName.toLowerCase().includes(search.toLowerCase())
  );

  const selectedTags = tags.filter(t => selectedTagIds.includes(t.id));

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className={`h-9 gap-1 justify-between font-normal ${className || ''}`}>
          {selectedTags.length > 0 ? (
            <div className="flex items-center gap-1 overflow-hidden">
              {selectedTags.slice(0, 2).map(t => (
                <Badge key={t.id} variant="secondary" className={`text-[10px] px-1.5 py-0 ${getTagColorClass(t.tagColor)}`}>
                  {t.tagName}
                </Badge>
              ))}
              {selectedTags.length > 2 && <span className="text-[10px] text-muted-foreground">+{selectedTags.length - 2}</span>}
            </div>
          ) : (
            <span className="text-muted-foreground">{placeholder}</span>
          )}
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-60 p-2" align="start">
        <Input
          placeholder="Search tags..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="h-8 text-xs mb-2"
        />
        <div className="max-h-48 overflow-y-auto space-y-0.5">
          {filtered.length === 0 && <p className="text-xs text-muted-foreground text-center py-3">No tags found</p>}
          {filtered.map(tag => {
            const selected = selectedTagIds.includes(tag.id);
            return (
              <button
                key={tag.id}
                onClick={() => toggle(tag.id)}
                className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-md text-xs transition hover:bg-muted ${selected ? 'bg-muted' : ''}`}
              >
                <div className={`h-2.5 w-2.5 rounded-full shrink-0 ${getTagColorClass(tag.tagColor).split(' ')[0]}`} />
                <span className="flex-1 text-left truncate text-foreground">{tag.tagName}</span>
                {selected && <Check className="h-3 w-3 text-primary shrink-0" />}
              </button>
            );
          })}
        </div>
        {selectedTagIds.length > 0 && (
          <Button variant="ghost" size="sm" className="w-full mt-1 h-7 text-xs" onClick={() => onChange([])}>
            <X className="h-3 w-3 mr-1" /> Clear all
          </Button>
        )}
      </PopoverContent>
    </Popover>
  );
};
