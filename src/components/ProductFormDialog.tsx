/**
 * ProductFormDialog — Create/Edit product resource
 */
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Loader2, Package, Plus, X } from 'lucide-react';
import { resourceLibraryService, type ProductResource } from '@/services/resourceLibraryService';
import { useToast } from '@/hooks/use-toast';
import { useLanguage } from '@/contexts/LanguageContext';

interface ProductFormDialogProps {
  open: boolean;
  onClose: () => void;
  product?: ProductResource | null; // null = create mode
  onSaved?: () => void;
}

function parseJsonArray(val?: string): string[] {
  if (!val) return [];
  try { const arr = JSON.parse(val); return Array.isArray(arr) ? arr : []; }
  catch { return val ? [val] : []; }
}

export const ProductFormDialog = ({ open, onClose, product, onSaved }: ProductFormDialogProps) => {
  const { toast } = useToast();
  const { t } = useLanguage();
  const pf = (t as any).productForm || {} as any;
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [advantage, setAdvantage] = useState('');
  const [audience, setAudience] = useState('');
  const [price, setPrice] = useState('');
  const [brand, setBrand] = useState('');
  const [url, setUrl] = useState('');
  const [features, setFeatures] = useState<string[]>(['']);
  const [sellingPoints, setSellingPoints] = useState<string[]>(['']);

  useEffect(() => {
    if (open && product) {
      setName(product.productName || '');
      setCategory(product.productCategory || '');
      setDescription(product.productDescription || '');
      setAdvantage(product.productAdvantage || '');
      setAudience(product.targetAudience || '');
      setPrice(product.price != null ? String(product.price) : '');
      setBrand(product.brandName || '');
      setUrl(product.productUrl || '');
      setFeatures(parseJsonArray(product.productFeatures));
      setSellingPoints(parseJsonArray(product.sellingPoints));
    } else if (open) {
      setName(''); setCategory(''); setDescription(''); setAdvantage('');
      setAudience(''); setPrice(''); setBrand(''); setUrl('');
      setFeatures(['']); setSellingPoints(['']);
    }
  }, [open, product]);

  const addItem = (arr: string[], set: (v: string[]) => void) => set([...arr, '']);
  const removeItem = (arr: string[], set: (v: string[]) => void, i: number) => set(arr.filter((_, idx) => idx !== i));
  const updateItem = (arr: string[], set: (v: string[]) => void, i: number, v: string) => {
    const copy = [...arr]; copy[i] = v; set(copy);
  };

  const save = async () => {
    if (!name.trim()) { toast({ title: pf.productNameRequired || 'Product name required', variant: 'destructive' }); return; }
    setSaving(true);
    try {
      const data: Partial<ProductResource> = {
        productName: name.trim(),
        productCategory: category.trim(),
        productDescription: description.trim(),
        productAdvantage: advantage.trim(),
        targetAudience: audience.trim(),
        price: price ? Number(price) : undefined,
        brandName: brand.trim(),
        productUrl: url.trim(),
        productFeatures: JSON.stringify(features.filter(Boolean)),
        sellingPoints: JSON.stringify(sellingPoints.filter(Boolean)),
        status: 1,
      };

      if (product?.id) {
        await resourceLibraryService.updateProducts([{ ...data, id: product.id }]);
        toast({ title: pf.productUpdated || 'Product updated' });
      } else {
        await resourceLibraryService.createProducts([data]);
        toast({ title: pf.productCreated || 'Product created' });
      }
      onSaved?.();
      onClose();
    } catch (e: any) {
      toast({ title: pf.failedToSave || 'Failed to save', description: e.message, variant: 'destructive' });
    } finally { setSaving(false); }
  };

  const ListEditor = ({ items, setItems, label, placeholder }: { items: string[]; setItems: (v: string[]) => void; label: string; placeholder: string }) => (
    <div>
      <Label className="text-xs">{label}</Label>
      <div className="space-y-1.5 mt-1">
        {items.map((item, i) => (
          <div key={i} className="flex gap-1.5">
            <Input
              value={item}
              onChange={e => updateItem(items, setItems, i, e.target.value)}
              placeholder={placeholder}
              className="h-8 text-xs"
            />
            {items.length > 1 && (
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 shrink-0 text-muted-foreground" onClick={() => removeItem(items, setItems, i)}>
                <X className="h-3 w-3" />
              </Button>
            )}
          </div>
        ))}
        <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => addItem(items, setItems)}>
          <Plus className="h-3 w-3 mr-1" /> {pf.add || 'Add'}
        </Button>
      </div>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" /> {product ? (pf.editProduct || 'Edit Product') : (pf.addProduct || 'Add Product')}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">{pf.productNameLabel || "Product Name *"}</Label>
              <Input value={name} onChange={e => setName(e.target.value)} placeholder={pf.productNamePlaceholder || "Product name"} className="h-8 text-xs mt-1" />
            </div>
            <div>
              <Label className="text-xs">{pf.brand || "Brand"}</Label>
              <Input value={brand} onChange={e => setBrand(e.target.value)} placeholder={pf.brandPlaceholder || "Brand name"} className="h-8 text-xs mt-1" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">{pf.category || "Category"}</Label>
              <Input value={category} onChange={e => setCategory(e.target.value)} placeholder={pf.categoryPlaceholder || "e.g. Beauty"} className="h-8 text-xs mt-1" />
            </div>
            <div>
              <Label className="text-xs">{pf.price || "Price"}</Label>
              <Input value={price} onChange={e => setPrice(e.target.value)} placeholder={pf.pricePlaceholder || "0.00"} type="number" className="h-8 text-xs mt-1" />
            </div>
          </div>

          <div>
            <Label className="text-xs">{pf.description || "Description"}</Label>
            <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder={pf.descriptionPlaceholder || "Product description..."} className="text-xs mt-1 resize-none" rows={2} />
          </div>

          <div>
            <Label className="text-xs">{pf.targetAudience || "Target Audience"}</Label>
            <Input value={audience} onChange={e => setAudience(e.target.value)} placeholder={pf.targetAudiencePlaceholder || "Who is this for?"} className="h-8 text-xs mt-1" />
          </div>

          <div>
            <Label className="text-xs">{pf.competitiveAdvantage || "Competitive Advantage"}</Label>
            <Textarea value={advantage} onChange={e => setAdvantage(e.target.value)} placeholder={pf.competitiveAdvantagePlaceholder || "What makes it special?"} className="text-xs mt-1 resize-none" rows={2} />
          </div>

          <div>
            <Label className="text-xs">{pf.productUrl || "Product URL"}</Label>
            <Input value={url} onChange={e => setUrl(e.target.value)} placeholder={pf.productUrlPlaceholder || "https://..."} className="h-8 text-xs mt-1" />
          </div>

          <ListEditor items={features} setItems={setFeatures} label={pf.features || "Features"} placeholder={pf.featurePlaceholder || "Feature..."} />
          <ListEditor items={sellingPoints} setItems={setSellingPoints} label={pf.sellingPoints || "Selling Points"} placeholder={pf.sellingPointPlaceholder || "Selling point..."} />

          <div className="flex justify-end gap-2 pt-2 border-t border-border">
            <Button variant="outline" size="sm" onClick={onClose}>{pf.cancel || "Cancel"}</Button>
            <Button size="sm" onClick={save} disabled={saving}>
              {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null}
              {product ? (pf.saveChanges || 'Save Changes') : (pf.createProduct || 'Create Product')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
