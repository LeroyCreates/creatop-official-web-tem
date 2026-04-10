/**
 * ProductPickerDialog — Select a product from the library to auto-fill script generation
 */
import { useState, useEffect, useCallback } from 'react';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Loader2, Search, Package, Check } from 'lucide-react';
import { resourceLibraryService, type ProductResource } from '@/services/resourceLibraryService';
import { useLanguage } from '@/contexts/LanguageContext';

interface ProductPickerDialogProps {
  open: boolean;
  onClose: () => void;
  onSelect: (product: ProductResource) => void;
}

export function ProductPickerDialog({ open, onClose, onSelect }: ProductPickerDialogProps) {
  const { t } = useLanguage();
  const pp = (t as any).productPicker || {} as any;
  const [products, setProducts] = useState<ProductResource[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<number | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, any> = { pageNo: 1, pageSize: 50 };
      if (search.trim()) params.productName = search.trim();
      const res = await resourceLibraryService.getProducts(params);
      setProducts(res.records || []);
    } catch (e) {
      console.warn('Failed to load products:', e);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    if (open) {
      loadProducts();
      setSelected(null);
    }
  }, [open, loadProducts]);

  const handleConfirm = () => {
    const product = products.find(p => p.id === selected);
    if (product) {
      onSelect(product);
      onClose();
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            {pp.title || "Select Product from Library"}
          </DialogTitle>
        </DialogHeader>

        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={pp.searchPlaceholder || "Search products..."}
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
          ) : products.length === 0 ? (
            <div className="text-center py-10 text-sm text-muted-foreground">
              {pp.noProducts || "No products found. Add products in the Library first."}
            </div>
          ) : (
            products.map(p => {
              const isSelected = selected === p.id;
              let images: string[] = [];
              try { if (p.imageUrls) images = JSON.parse(p.imageUrls); } catch {}

              return (
                <Card
                  key={p.id}
                  className={`p-3 cursor-pointer transition-all hover:shadow-md ${isSelected ? 'ring-2 ring-primary bg-primary/5' : ''}`}
                  onClick={() => setSelected(p.id)}
                >
                  <div className="flex gap-3">
                    <div className="w-14 h-14 rounded-lg bg-muted shrink-0 overflow-hidden">
                      {images[0] ? (
                        <img src={images[0]} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <Package className="h-5 w-5 text-muted-foreground/30" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-medium text-foreground truncate">{p.productName || (pp.untitled || 'Untitled')}</h4>
                        {isSelected && <Check className="h-4 w-4 text-primary shrink-0" />}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-xs text-muted-foreground">
                        {p.brandName && <span>{p.brandName}</span>}
                        {p.price != null && p.price > 0 && <span className="font-semibold text-foreground">${p.price}</span>}
                        {p.productCategory && <Badge variant="outline" className="text-[9px]">{p.productCategory}</Badge>}
                      </div>
                      {p.productDescription && (
                        <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">{p.productDescription}</p>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t">
          <Button variant="outline" onClick={onClose}>{pp.cancel || "Cancel"}</Button>
          <Button onClick={handleConfirm} disabled={!selected}>
            {pp.selectProduct || "Select Product"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
