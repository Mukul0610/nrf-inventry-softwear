"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, X, ArrowLeft } from "lucide-react";
import { updateProduct } from "@/server/actions/products";
import { GST_RATES, GENDER_OPTIONS } from "@/lib/constants";
import { toast } from "sonner";
import { toNumber } from "@/lib/format";

interface VariantInput {
  id?: string;
  size: string;
  colour: string;
  purchasePrice?: number;
  sellingPrice?: number;
  initialStock?: number;
}

interface ProductWithRelations {
  id: string;
  name: string;
  productCode: string | null;
  designNumber: string | null;
  categoryId: string | null;
  brand: string | null;
  gender: string | null;
  material: string | null;
  purchasePrice: unknown;
  sellingPrice: unknown;
  mrp: unknown;
  gstPercent: unknown;
  hsnCode: string | null;
  unit: string;
  minStock: number;
  description: string | null;
  isActive: boolean;
  variants: Array<{
    id: string;
    size: string;
    colour: string;
    purchasePrice: unknown;
    sellingPrice: unknown;
    mrp: unknown;
    inventory?: {
      currentStock: number;
    } | null;
  }>;
}

interface EditProductFormProps {
  product: ProductWithRelations;
  categories: { id: string; name: string }[];
  sizeTemplates: { id: string; name: string; sizes: string[] }[];
}

export function EditProductForm({ product, categories, sizeTemplates }: EditProductFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [variants, setVariants] = useState<VariantInput[]>(
    product.variants.map((v) => ({
      id: v.id,
      size: v.size,
      colour: v.colour,
      purchasePrice: toNumber(v.purchasePrice),
      sellingPrice: toNumber(v.sellingPrice),
      initialStock: v.inventory?.currentStock ?? 0,
    }))
  );
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [customSize, setCustomSize] = useState("");
  const [colour, setColour] = useState("Black");
  const [totalStockInput, setTotalStockInput] = useState("");

  function addSizesFromTemplate(templateName: string) {
    const template = sizeTemplates.find((t) => t.name === templateName);
    if (!template) return;

    const newVariants = template.sizes
      .filter((s) => !variants.some((v) => v.size === s && v.colour.toLowerCase() === colour.toLowerCase()))
      .map((s) => ({ size: s, colour, initialStock: 0 }));

    setVariants([...variants, ...newVariants]);
    setSelectedTemplate(templateName);
  }

  function addCustomSize() {
    if (!customSize.trim()) return;
    if (variants.some((v) => v.size === customSize.trim() && v.colour.toLowerCase() === colour.toLowerCase())) return;
    setVariants([...variants, { size: customSize.trim(), colour, initialStock: 0 }]);
    setCustomSize("");
  }

  function removeVariant(index: number) {
    setVariants(variants.filter((_, i) => i !== index));
  }

  function updateVariantStock(index: number, stock: number) {
    setVariants(
      variants.map((v, i) => (i === index ? { ...v, initialStock: Math.max(0, stock) } : v))
    );
  }

  function divideStockEqually() {
    const total = parseInt(totalStockInput, 10);
    if (isNaN(total) || total <= 0) {
      toast.error("Please enter a valid total stock quantity greater than 0");
      return;
    }
    if (variants.length === 0) {
      toast.error("Please add size variants first");
      return;
    }

    const count = variants.length;
    const baseQty = Math.floor(total / count);
    const remainder = total % count;

    setVariants(
      variants.map((v, idx) => ({
        ...v,
        initialStock: baseQty + (idx < remainder ? 1 : 0),
      }))
    );

    toast.success(`Divided ${total} pairs equally across ${count} size variants!`);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (variants.length === 0) {
      toast.error("Please add at least one size variant");
      return;
    }

    setLoading(true);
    const formData = new FormData(e.currentTarget);

    try {
      await updateProduct(product.id, {
        name: formData.get("name") as string,
        productCode: (formData.get("productCode") as string) || undefined,
        designNumber: (formData.get("designNumber") as string) || undefined,
        categoryId: (formData.get("categoryId") as string) || null,
        brand: (formData.get("brand") as string) || undefined,
        gender: (formData.get("gender") as string) || undefined,
        material: (formData.get("material") as string) || undefined,
        purchasePrice: parseFloat(formData.get("purchasePrice") as string) || 0,
        sellingPrice: parseFloat(formData.get("sellingPrice") as string) || 0,
        mrp: parseFloat(formData.get("mrp") as string) || 0,
        gstPercent: parseFloat(formData.get("gstPercent") as string) || 5,
        hsnCode: (formData.get("hsnCode") as string) || undefined,
        unit: "pair",
        minStock: parseInt(formData.get("minStock") as string) || 10,
        description: (formData.get("description") as string) || undefined,
        variants: variants.map((v) => ({
          size: v.size,
          colour: v.colour,
          purchasePrice: v.purchasePrice,
          sellingPrice: v.sellingPrice,
          initialStock: v.initialStock ?? 0,
        })),
      });

      toast.success("Product updated successfully");
      router.push(`/products/${product.id}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update product");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center gap-3">
        <LinkButton href={`/products/${product.id}`} variant="ghost" size="icon">
          <ArrowLeft className="h-4 w-4" />
        </LinkButton>
        <div>
          <h1 className="text-2xl font-bold">Edit Product</h1>
          <p className="text-sm text-muted-foreground">{product.name}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Basic Info */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Basic Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name *</Label>
                <Input id="name" name="name" defaultValue={product.name} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="designNumber">Design Number</Label>
                <Input id="designNumber" name="designNumber" defaultValue={product.designNumber || ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="productCode">Product Code</Label>
                <Input id="productCode" name="productCode" defaultValue={product.productCode || ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="categoryId">Category</Label>
                <select
                  name="categoryId"
                  id="categoryId"
                  defaultValue={product.categoryId || ""}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="brand">Brand</Label>
                <Input id="brand" name="brand" defaultValue={product.brand || ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <select
                  name="gender"
                  id="gender"
                  defaultValue={product.gender || ""}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select</option>
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g.value} value={g.value}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="material">Material</Label>
                <Input id="material" name="material" defaultValue={product.material || ""} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pricing */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pricing & Stock</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="purchasePrice">Purchase Price (₹) *</Label>
                <Input
                  id="purchasePrice"
                  name="purchasePrice"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={toNumber(product.purchasePrice)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sellingPrice">Selling Price (₹) *</Label>
                <Input
                  id="sellingPrice"
                  name="sellingPrice"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={toNumber(product.sellingPrice)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mrp">MRP (₹)</Label>
                <Input
                  id="mrp"
                  name="mrp"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={toNumber(product.mrp)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gstPercent">GST %</Label>
                <select
                  name="gstPercent"
                  id="gstPercent"
                  defaultValue={toNumber(product.gstPercent).toString()}
                  className="w-full border rounded-md px-3 py-2 text-sm bg-white"
                >
                  {GST_RATES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="hsnCode">HSN Code</Label>
                <Input id="hsnCode" name="hsnCode" defaultValue={product.hsnCode || ""} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="minStock">Min Stock Alert</Label>
                <Input id="minStock" name="minStock" type="number" min="0" defaultValue={product.minStock} />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sizes/Variants */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Sizes & Variants</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Colour</Label>
              <Input value={colour} onChange={(e) => setColour(e.target.value)} placeholder="e.g. Black" />
            </div>

            <div className="space-y-2">
              <Label>Quick Add from Template</Label>
              <div className="flex gap-2 flex-wrap">
                {sizeTemplates.map((t) => (
                  <Button
                    key={t.name}
                    type="button"
                    variant={selectedTemplate === t.name ? "default" : "outline"}
                    size="sm"
                    onClick={() => addSizesFromTemplate(t.name)}
                  >
                    {t.name}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex gap-2">
              <Input
                value={customSize}
                onChange={(e) => setCustomSize(e.target.value)}
                placeholder="Custom size (e.g. 11)"
                onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustomSize())}
              />
              <Button type="button" variant="outline" onClick={addCustomSize}>
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            {variants.length > 0 && (
              <div className="p-3 bg-muted/40 border rounded-lg space-y-2">
                <Label className="text-xs font-semibold">Divide Total Stock Quantity Equally</Label>
                <div className="flex gap-2">
                  <Input
                    type="number"
                    min="1"
                    placeholder="Enter total stock (e.g. 120)"
                    value={totalStockInput}
                    onChange={(e) => setTotalStockInput(e.target.value)}
                    className="h-9 text-sm"
                  />
                  <Button type="button" variant="secondary" size="sm" onClick={divideStockEqually} className="whitespace-nowrap">
                    Divide Equally
                  </Button>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Distributes the total quantity evenly across all {variants.length} added size variants.
                </p>
              </div>
            )}

            {variants.length > 0 ? (
              <div className="space-y-2 pt-2">
                <Label className="text-xs font-semibold">Added Sizes & Stock</Label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {variants.map((v, i) => (
                    <div key={i} className="flex items-center justify-between gap-2 p-2 border rounded-md bg-card">
                      <div className="text-sm">
                        <span className="font-medium">Size {v.size}</span>
                        <span className="text-xs text-muted-foreground ml-1.5">({v.colour})</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs text-muted-foreground">Stock:</span>
                        <Input
                          type="number"
                          min="0"
                          value={v.initialStock ?? 0}
                          onChange={(e) => updateVariantStock(i, parseInt(e.target.value, 10) || 0)}
                          className="w-20 h-8 text-right text-xs"
                        />
                        <button type="button" onClick={() => removeVariant(i)} className="text-muted-foreground hover:text-destructive p-1">
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Select a size template or add custom sizes. At least one size is required.
              </p>
            )}
          </CardContent>
        </Card>

        {/* Description */}
        <Card>
          <CardContent className="pt-6 space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              name="description"
              defaultValue={product.description || ""}
              placeholder="Optional product description"
              rows={3}
            />
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" disabled={loading} size="lg">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
