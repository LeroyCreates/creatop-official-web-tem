/**
 * LibraryPage — Full resource library with Videos, Scripts, Products tabs
 * Includes: search, tag filtering, batch operations, pagination, thumbnails
 */
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { TagSelector, getTagColorClass } from '@/components/TagSelector';
import { TagManager } from '@/components/TagManager';
import { ProductFormDialog } from '@/components/ProductFormDialog';
import {
  resourceLibraryService,
  type VideoResource,
  type ScriptResource,
  type ProductResource,
  type TagInfo,
  type EntityTag,
} from '@/services/resourceLibraryService';
import {
  Search, Video, FileText, Package, Tag, Plus, Trash2, Loader2,
  Eye, Heart, MessageCircle, Clock, ChevronLeft, ChevronRight, ArrowUpDown, Tags,
  Download, Sparkles,
} from 'lucide-react';
import { recommendTags } from '@/services/tagRecommendationService';
import { useLanguage } from '@/contexts/LanguageContext';
import { getLocalizedPath } from '@/utils/i18n';

type TabKey = 'videos' | 'scripts' | 'products';

const PAGE_SIZE = 12;

function fmtNum(n?: number): string {
  if (!n) return '0';
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + 'M';
  if (n >= 1_000) return (n / 1_000).toFixed(1) + 'K';
  return n.toString();
}

export const LibraryPage = () => {
  const { isAuthenticated, setShowLoginModal } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const lp = (t as any).libraryPage || {} as any;

  const TABS: { key: TabKey; label: string; icon: React.ElementType }[] = [
    { key: 'videos', label: lp.videos || 'Videos', icon: Video },
    { key: 'scripts', label: lp.scripts || 'Scripts', icon: FileText },
    { key: 'products', label: lp.products || 'Products', icon: Package },
  ];

  const [activeTab, setActiveTab] = useState<TabKey>('videos');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTagIds, setFilterTagIds] = useState<number[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const [videos, setVideos] = useState<VideoResource[]>([]);
  const [scripts, setScripts] = useState<ScriptResource[]>([]);
  const [products, setProducts] = useState<ProductResource[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [entityTags, setEntityTags] = useState<EntityTag[]>([]);
  const [allTags, setAllTags] = useState<TagInfo[]>([]);

  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [sortBy, setSortBy] = useState<string>('createTime');
  const [batchTagging, setBatchTagging] = useState(false);

  const [tagManagerOpen, setTagManagerOpen] = useState(false);
  const [productFormOpen, setProductFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<ProductResource | null>(null);

  const loadData = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setSelectedIds(new Set());
    try {
      const params: Record<string, any> = { pageNo: page, pageSize: PAGE_SIZE };
      const resType = activeTab === 'videos' ? 'video' : activeTab === 'scripts' ? 'script' : 'product';

      if (activeTab === 'videos') {
        if (searchQuery) params.videoTitle = searchQuery;
        const res = await resourceLibraryService.getVideosWithAnalysis(params);
        setVideos(res.records); setTotalCount(res.total);
      } else if (activeTab === 'scripts') {
        if (searchQuery) params.scriptTitle = searchQuery;
        const res = await resourceLibraryService.getScripts(params);
        setScripts(res.records); setTotalCount(res.total);
      } else {
        if (searchQuery) params.productName = searchQuery;
        if (filterTagIds.length > 0) params.tagIds = filterTagIds.join(',');
        const res = await resourceLibraryService.getProducts(params);
        setProducts(res.records); setTotalCount(res.total);
      }

      const [tagRes, etRes] = await Promise.all([
        resourceLibraryService.getTags({ pageSize: 200 }),
        resourceLibraryService.getEntityTags({ resourceType: resType, pageSize: 500 }),
      ]);
      setAllTags(tagRes.records);
      setEntityTags(etRes.records);
    } catch (e: any) {
      toast({ title: 'Failed to load', description: e.message, variant: 'destructive' });
    } finally { setLoading(false); }
  }, [isAuthenticated, activeTab, page, searchQuery, filterTagIds, toast]);

  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => { setPage(1); setSelectedIds(new Set()); }, [activeTab, searchQuery, filterTagIds]);

  const getResourceTags = (resourceId: number): TagInfo[] => {
    const tagIds = entityTags.filter(et => et.resourceId === resourceId).map(et => et.tagId);
    return allTags.filter(t => tagIds.includes(t.id));
  };

  const currentItems: { id: number }[] = activeTab === 'videos' ? videos : activeTab === 'scripts' ? scripts : products;
  const allSelected = currentItems.length > 0 && currentItems.every(item => selectedIds.has(item.id));

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  };
  const toggleAll = () => {
    setSelectedIds(allSelected ? new Set() : new Set(currentItems.map(i => i.id)));
  };

  const batchDelete = async () => {
    if (selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    try {
      if (activeTab === 'videos') await resourceLibraryService.deleteVideos(ids);
      else if (activeTab === 'scripts') await resourceLibraryService.deleteScripts(ids);
      else await resourceLibraryService.deleteProducts(ids);
      toast({ title: `Deleted ${ids.length} items` });
      await loadData();
    } catch { toast({ title: 'Delete failed', variant: 'destructive' }); }
  };

  const batchAddTag = async (tagId: number) => {
    if (selectedIds.size === 0) return;
    const resType = activeTab === 'videos' ? 'video' : activeTab === 'scripts' ? 'script' : 'product';
    try {
      for (const resourceId of selectedIds) {
        await resourceLibraryService.createEntityTags([{ resourceId, resourceType: resType, tagId }]);
      }
      toast({ title: `Tagged ${selectedIds.size} items` });
      setBatchTagging(false);
      await loadData();
    } catch { toast({ title: 'Tagging failed', variant: 'destructive' }); }
  };

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  if (!isAuthenticated) {
    return (
      <><Navbar />
        <main className="flex min-h-[80vh] items-center justify-center px-4 pt-24">
          <Card className="w-full max-w-md text-center p-8">
            <h2 className="text-xl font-semibold mb-2">Sign in to access Library</h2>
            <p className="text-sm text-muted-foreground mb-6">Manage your videos, scripts, and products.</p>
            <Button className="w-full rounded-full" onClick={() => setShowLoginModal(true)}>Sign in with Google</Button>
          </Card>
        </main>
        <Footer /></>
    );
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 pb-20 pt-28 sm:px-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-foreground">Library</h1>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setTagManagerOpen(true)}>
              <Tag className="h-3.5 w-3.5 mr-1.5" /> Manage Tags
            </Button>
            {activeTab === 'products' && (
              <Button size="sm" onClick={() => { setEditingProduct(null); setProductFormOpen(true); }}>
                <Plus className="h-3.5 w-3.5 mr-1.5" /> Add Product
              </Button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 mb-4 bg-muted/50 rounded-xl p-1">
          {TABS.map(tab => {
            const Icon = tab.icon;
            return (
              <button key={tab.key} onClick={() => setActiveTab(tab.key)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-sm font-medium transition ${activeTab === tab.key ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                <Icon className="h-4 w-4" /> {tab.label}
              </button>
            );
          })}
        </div>

        {/* Resource Quota */}
        <div className="mb-4 rounded-xl border border-border/50 bg-muted/20 px-4 py-3">
          <div className="flex items-center gap-2 mb-2">
            <Package className="h-3.5 w-3.5 text-primary" />
            <span className="text-xs font-semibold text-foreground">Resource Quota</span>
            <span className="text-[10px] text-muted-foreground ml-auto">Current: {totalCount} {activeTab}</span>
          </div>
          <div className="h-1.5 bg-muted rounded-full overflow-hidden">
            <div className="h-full bg-primary/60 rounded-full transition-all" style={{ width: `${Math.min((totalCount / 500) * 100, 100)}%` }} />
          </div>
        </div>

        {/* Search & Filter & Sort */}
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder={`Search ${activeTab}...`} value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="pl-9 h-9" />
          </div>
          <TagSelector selectedTagIds={filterTagIds} onChange={setFilterTagIds} placeholder="Tags" className="w-40" />
          <select
            value={sortBy}
            onChange={e => setSortBy(e.target.value)}
            className="h-9 rounded-md border border-input bg-background px-2 text-xs focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="createTime">Newest</option>
            <option value="name">Name</option>
            {activeTab === 'videos' && <option value="viewCount">Most Viewed</option>}
            {activeTab === 'videos' && <option value="likeCount">Most Liked</option>}
          </select>
        </div>

        {/* Batch bar */}
        {selectedIds.size > 0 && (
          <div className="flex items-center gap-3 mb-3 px-3 py-2 bg-primary/5 border border-primary/20 rounded-xl">
            <Checkbox checked={allSelected} onCheckedChange={toggleAll} />
            <span className="text-sm font-medium text-foreground">{selectedIds.size} selected</span>
            <div className="flex-1" />
            {batchTagging ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">Select tag:</span>
                {allTags.slice(0, 5).map(t => (
                  <Button key={t.id} variant="outline" size="sm" className="h-6 text-[10px] px-2" onClick={() => batchAddTag(t.id)}>
                    {t.tagName}
                  </Button>
                ))}
                <Button variant="ghost" size="sm" className="h-6 text-[10px]" onClick={() => setBatchTagging(false)}>Cancel</Button>
              </div>
            ) : (
              <>
                <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => setBatchTagging(true)}>
                  <Tags className="h-3 w-3 mr-1" /> Tag
                </Button>
                <Button variant="destructive" size="sm" className="h-7 text-xs" onClick={batchDelete}>
                  <Trash2 className="h-3 w-3 mr-1" /> Delete
                </Button>
              </>
            )}
          </div>
        )}

        {/* Content grid */}
        {loading ? (
          <div className="flex items-center justify-center py-20"><Loader2 className="h-8 w-8 animate-spin text-muted-foreground" /></div>
        ) : currentItems.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground">No {activeTab} found</p>
            {searchQuery && <p className="text-xs text-muted-foreground mt-1">Try a different search term</p>}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {activeTab === 'videos' && videos.map(v => (
              <VideoCard key={v.id} video={v} tags={getResourceTags(v.id)} selected={selectedIds.has(v.id)} onSelect={() => toggleSelect(v.id)}
                onView={() => {
                  const aid = (v as any).analysisId;
                  const params = aid ? `analysisId=${aid}&videoId=${v.id}` : `videoId=${v.id}`;
                  navigate(getLocalizedPath(`/tools/video-analyzer/use?${params}`, language));
                }}
                onDownload={() => { resourceLibraryService.downloadVideo(v.id).catch(() => toast({ title: 'Download failed', variant: 'destructive' })); }}
                onAiTag={async () => {
                  try {
                    const suggested = await recommendTags({ title: v.videoTitle || '', description: v.videoDescription || '', type: 'video' });
                    toast({ title: 'AI Tags', description: suggested.join(', ') });
                  } catch (e: any) { toast({ title: 'Tag suggestion failed', description: e?.message, variant: 'destructive' }); }
                }}
              />
            ))}
            {activeTab === 'scripts' && scripts.map(s => (
              <ScriptCard key={s.id} script={s} tags={getResourceTags(s.id)} selected={selectedIds.has(s.id)} onSelect={() => toggleSelect(s.id)} />
            ))}
            {activeTab === 'products' && products.map(p => (
              <ProductCard key={p.id} product={p} tags={getResourceTags(p.id)} selected={selectedIds.has(p.id)} onSelect={() => toggleSelect(p.id)} onEdit={() => { setEditingProduct(p); setProductFormOpen(true); }} />
            ))}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft className="h-4 w-4" /></Button>
            <span className="text-sm text-muted-foreground">Page {page} of {totalPages}</span>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}><ChevronRight className="h-4 w-4" /></Button>
          </div>
        )}
      </main>
      <Footer />
      <TagManager open={tagManagerOpen} onClose={() => { setTagManagerOpen(false); loadData(); }} />
      <ProductFormDialog open={productFormOpen} onClose={() => setProductFormOpen(false)} product={editingProduct} onSaved={loadData} />
    </>
  );
};

// ─── Card Components ───

function VideoCard({ video, tags, selected, onSelect, onView, onDownload, onAiTag }: {
  video: VideoResource & { analysisId?: number | string }; tags: TagInfo[]; selected: boolean; onSelect: () => void;
  onView?: () => void; onDownload?: () => void; onAiTag?: () => void;
}) {
  // Use backend thumbnail proxy as primary source (CDN URLs expire), fall back to stored URL
  const proxyThumbUrl = resourceLibraryService.getVideoThumbnailUrl(video.id);
  const [thumbSrc, setThumbSrc] = useState(proxyThumbUrl);
  const [thumbFailed, setThumbFailed] = useState(false);

  return (
    <Card className={`overflow-hidden transition hover:shadow-md cursor-pointer ${selected ? 'ring-2 ring-primary' : ''}`} onClick={onView}>
      <div className="relative aspect-video bg-muted group">
        {!thumbFailed ? (
          <img
            src={thumbSrc}
            alt=""
            className="w-full h-full object-cover"
            onError={() => {
              // If proxy failed and we have a CDN URL, try that; otherwise show placeholder
              if (thumbSrc === proxyThumbUrl && video.thumbnailUrl) {
                setThumbSrc(video.thumbnailUrl);
              } else {
                setThumbFailed(true);
              }
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center"><Video className="h-8 w-8 text-muted-foreground/30" /></div>
        )}
        <div className="absolute top-2 left-2" onClick={(e) => e.stopPropagation()}><Checkbox checked={selected} onCheckedChange={onSelect} className="bg-background/80 border-border" /></div>
        {video.sourcePlatform && <Badge variant="secondary" className="absolute top-2 right-2 text-[9px] bg-background/80">{video.sourcePlatform}</Badge>}
        {/* Action buttons on hover */}
        <div className="absolute bottom-2 left-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          {onDownload && (
            <button onClick={(e) => { e.stopPropagation(); onDownload(); }} className="bg-black/70 text-white p-1.5 rounded-md hover:bg-black/90 transition" title="Download">
              <Download className="h-3 w-3" />
            </button>
          )}
          {onAiTag && (
            <button onClick={(e) => { e.stopPropagation(); onAiTag(); }} className="bg-black/70 text-white p-1.5 rounded-md hover:bg-black/90 transition" title="AI Tag">
              <Sparkles className="h-3 w-3" />
            </button>
          )}
        </div>
        {video.duration != null && video.duration > 0 && (
          <div className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded">
            {Math.floor(video.duration / 60)}:{String(video.duration % 60).padStart(2, '0')}
          </div>
        )}
      </div>
      <div className="p-3 space-y-2">
        <h4 className="text-sm font-medium text-foreground line-clamp-2">{video.videoTitle || 'Untitled'}</h4>
        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          <span className="flex items-center gap-0.5"><Eye className="h-3 w-3" /> {fmtNum(video.viewCount)}</span>
          <span className="flex items-center gap-0.5"><Heart className="h-3 w-3" /> {fmtNum(video.likeCount)}</span>
          <span className="flex items-center gap-0.5"><MessageCircle className="h-3 w-3" /> {fmtNum(video.commentCount)}</span>
        </div>
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {tags.slice(0, 3).map(t => (<Badge key={t.id} variant="outline" className={`text-[9px] px-1.5 py-0 ${getTagColorClass(t.tagColor)}`}>{t.tagName}</Badge>))}
            {tags.length > 3 && <span className="text-[9px] text-muted-foreground">+{tags.length - 3}</span>}
          </div>
        )}
        {video.createTime && <div className="flex items-center gap-1 text-[10px] text-muted-foreground"><Clock className="h-2.5 w-2.5" /> {new Date(video.createTime).toLocaleDateString()}</div>}
      </div>
    </Card>
  );
}

function ScriptCard({ script, tags, selected, onSelect }: { script: ScriptResource; tags: TagInfo[]; selected: boolean; onSelect: () => void }) {
  return (
    <Card className={`p-4 space-y-2 transition hover:shadow-md ${selected ? 'ring-2 ring-primary' : ''}`}>
      <div className="flex items-start gap-2">
        <Checkbox checked={selected} onCheckedChange={onSelect} className="mt-0.5" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-primary shrink-0" />
            <h4 className="text-sm font-medium text-foreground truncate">{script.scriptTitle || 'Untitled'}</h4>
          </div>
          {script.scriptType && <Badge variant="outline" className="text-[9px] mt-1">{script.scriptType}</Badge>}
        </div>
      </div>
      {script.scriptContent && <p className="text-xs text-muted-foreground line-clamp-3 pl-6">{script.scriptContent}</p>}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 pl-6">
          {tags.slice(0, 3).map(t => (<Badge key={t.id} variant="outline" className={`text-[9px] px-1.5 py-0 ${getTagColorClass(t.tagColor)}`}>{t.tagName}</Badge>))}
        </div>
      )}
      <div className="flex items-center gap-3 text-[10px] text-muted-foreground pl-6">
        {script.wordCount != null && <span>{script.wordCount} words</span>}
        {script.createTime && <span>{new Date(script.createTime).toLocaleDateString()}</span>}
      </div>
    </Card>
  );
}

function ProductCard({ product, tags, selected, onSelect, onEdit }: { product: ProductResource; tags: TagInfo[]; selected: boolean; onSelect: () => void; onEdit: () => void }) {
  const images: string[] = product.imageUrls ? (() => { try { return JSON.parse(product.imageUrls); } catch { return []; } })() : [];
  return (
    <Card className={`overflow-hidden transition hover:shadow-md ${selected ? 'ring-2 ring-primary' : ''}`}>
      <div className="relative aspect-[4/3] bg-muted">
        {images[0] ? (<img src={images[0]} alt="" className="w-full h-full object-cover" />) : (
          <div className="w-full h-full flex items-center justify-center"><Package className="h-8 w-8 text-muted-foreground/30" /></div>
        )}
        <div className="absolute top-2 left-2"><Checkbox checked={selected} onCheckedChange={onSelect} className="bg-background/80 border-border" /></div>
      </div>
      <div className="p-3 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <h4 className="text-sm font-medium text-foreground line-clamp-1">{product.productName || 'Untitled'}</h4>
          <Button variant="ghost" size="sm" className="h-6 text-[10px] px-2 shrink-0" onClick={onEdit}>Edit</Button>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          {product.brandName && <span className="font-medium">{product.brandName}</span>}
          {product.price != null && product.price > 0 && <span className="text-foreground font-semibold">${product.price}</span>}
          {product.productCategory && <Badge variant="outline" className="text-[9px]">{product.productCategory}</Badge>}
        </div>
        {product.productDescription && <p className="text-xs text-muted-foreground line-clamp-2">{product.productDescription}</p>}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {tags.slice(0, 3).map(t => (<Badge key={t.id} variant="outline" className={`text-[9px] px-1.5 py-0 ${getTagColorClass(t.tagColor)}`}>{t.tagName}</Badge>))}
          </div>
        )}
      </div>
    </Card>
  );
}

export default LibraryPage;
