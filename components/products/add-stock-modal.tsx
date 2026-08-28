"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addStockToProduct } from "@/server/actions/products";
import { toast } from "sonner";
import { Loader2, PackagePlus } from "lucide-react";
import { useRouter } from "next/navigation";

interface VariantInfo {
  id: string;
  size: string;
  colour: string;
  sku: string;
  inventory?: {
    currentStock: number;
  } | null;
}

interface ProductInfo {
  id: string;
  name: string;
  productCode?: string | null;
  designNumber?: string | null;
  variants: VariantInfo[];
}

interface AddStockModalProps {
  product: ProductInfo;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AddStockModal({ product, open, onOpenChange }: AddStockModalProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [notes, setNotes] = useState("");
  const [totalQtyToDivide, setTotalQtyToDivide] = useState("");

  const handleQuantityChange = (variantId: string, value: string) => {
    const qty = parseInt(value, 10);
    setQuantities((prev) => ({
      ...prev,
      [variantId]: isNaN(qty) ? 0 : Math.max(0, qty),
    }));
  };

  const handleQuickAddAll = (qty: number) => {
    const updated: Record<string, number> = {};
    product.variants.forEach((v) => {
      updated[v.id] = (quantities[v.id] || 0) + qty;
    });
    setQuantities(updated);
  };

  const handleDivideEqually = () => {
    const total = parseInt(totalQtyToDivide, 10);
    if (isNaN(total) || total <= 0) {
      toast.error("Please enter a total quantity greater than 0");
      return;
    }
    if (!product.variants || product.variants.length === 0) return;

    const count = product.variants.length;
    const baseQty = Math.floor(total / count);
    const remainder = total % count;

    const updated: Record<string, number> = {};
    product.variants.forEach((v, idx) => {
      updated[v.id] = baseQty + (idx < remainder ? 1 : 0);
    });
    setQuantities(updated);
    toast.success(`Divided ${total} pairs equally across ${count} size variants!`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const items = Object.entries(quantities)
      .map(([variantId, quantityToAdd]) => ({ variantId, quantityToAdd }))
      .filter((item) => item.quantityToAdd > 0);

    if (items.length === 0) {
      toast.error("Please enter a stock quantity for at least one size variant.");
      return;
    }

    setLoading(true);
    try {
      await addStockToProduct({
        productId: product.id,
        items,
        notes: notes || undefined,
      });

      toast.success("Stock added successfully!");
      setQuantities({});
      setNotes("");
      onOpenChange(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add stock");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-h-[85vh] flex flex-col p-0">
        <div className="p-6 pb-2 border-b">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-semibold">
              <PackagePlus className="h-5 w-5 text-primary" />
              Add Stock - {product.name}
            </DialogTitle>
            <DialogDescription>
              Enter stock quantity to add for each size variant below.
            </DialogDescription>
          </DialogHeader>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-6 space-y-4 overflow-y-auto flex-1">
            {/* Equal Division Input */}
            <div className="p-3 bg-muted/40 border rounded-lg space-y-2">
              <Label className="text-xs font-semibold">Divide Total Quantity Equally</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  min="1"
                  placeholder="Total qty to add (e.g. 100)"
                  value={totalQtyToDivide}
                  onChange={(e) => setTotalQtyToDivide(e.target.value)}
                  className="h-8 text-xs"
                />
                <Button type="button" variant="secondary" size="sm" onClick={handleDivideEqually} className="h-8 text-xs whitespace-nowrap">
                  Divide Equally
                </Button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center justify-between text-xs text-muted-foreground bg-muted/40 p-2.5 rounded-lg border">
              <span>Quick add to all:</span>
              <div className="flex gap-1.5">
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs px-2" onClick={() => handleQuickAddAll(10)}>
                  +10 pairs
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs px-2" onClick={() => handleQuickAddAll(20)}>
                  +20 pairs
                </Button>
                <Button type="button" variant="outline" size="sm" className="h-7 text-xs px-2" onClick={() => handleQuickAddAll(50)}>
                  +50 pairs
                </Button>
              </div>
            </div>

            {/* Variants Table/List */}
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {product.variants.map((v) => {
                const currentStock = v.inventory?.currentStock ?? 0;
                const addQty = quantities[v.id] || "";

                return (
                  <div key={v.id} className="flex items-center justify-between gap-3 p-2.5 rounded-lg border bg-card hover:bg-accent/50 transition-colors">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">Size {v.size}</span>
                        <span className="text-xs text-muted-foreground">({v.colour})</span>
                      </div>
                      <p className="text-xs text-muted-foreground">Current Stock: <span className="font-semibold text-foreground">{currentStock}</span> pairs</p>
                    </div>

                    <div className="flex items-center gap-1.5 w-32">
                      <Input
                        type="number"
                        min="0"
                        placeholder="+ Qty"
                        value={addQty}
                        onChange={(e) => handleQuantityChange(v.id, e.target.value)}
                        className="text-right h-9 font-medium"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Note field */}
            <div className="space-y-1.5">
              <Label htmlFor="stock-notes" className="text-xs">Notes / Supplier reference (optional)</Label>
              <Input
                id="stock-notes"
                placeholder="e.g. Received new stock batch from supplier"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          <DialogFooter className="p-4 border-t bg-muted/30">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Stock
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
