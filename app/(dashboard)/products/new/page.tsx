"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Plus, X, ArrowLeft, ImagePlus } from "lucide-react";
import { createProduct, getCategories, getSizeTemplates } from "@/server/actions/products";
import { GST_RATES, GENDER_OPTIONS } from "@/lib/constants";
import { toast } from "sonner";
import Image from "next/image";
import { useEffect } from "react";

interface VariantInput {
  size: string;
  colour: string;
  purchasePrice?: number;
  sellingPrice?: number;
  initialStock?: number;
}

interface SelectedImage {
  file: File;
  preview: string;
}

async function uploadToCloudinary(file: File) {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error("Cloudinary is not configured. Add the Cloudinary environment variables first.");
  }

  const body = new FormData();
  body.append("file", file);
  body.append("upload_preset", uploadPreset);
  body.append("folder", "rai-footwear/products");

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
    method: "POST",
    body,
  });

  const result = (await response.json()) as {
    secure_url?: string;
    error?: { message?: string };
  };

  if (!response.ok) {
    throw new Error(result.error?.message || "Cloudinary could not upload the product image");
  }

  if (!result.secure_url) {
    throw new Error("Cloudinary returned no image URL");
  }

  return result.secure_url;
}

export default function NewProductPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>([]);
  const [sizeTemplates, setSizeTemplates] = useState<{ name: string; sizes: string[] }[]>([]);
  const [variants, setVariants] = useState<VariantInput[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [customSize, setCustomSize] = useState("");
  const [colour, setColour] = useState("Black");
  const [totalStockInput, setTotalStockInput] = useState("");
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);

  useEffect(() => {
    async function load() {
      const [cats, templates] = await Promise.all([getCategories(), getSizeTemplates()]);
      setCategories(cats);
      setSizeTemplates(templates);
    }
    load();
  }, []);

  function addSizesFromTemplate(templateName: string) {
    const template = sizeTemplates.find((t) => t.name === templateName);
    if (!template) return;
    
    const newVariants = template.sizes
      .filter((s) => !variants.some((v) => v.size === s && v.colour === colour))
      .map((s) => ({ size: s, colour, initialStock: 0 }));
    
    setVariants([...variants, ...newVariants]);
    setSelectedTemplate(templateName);
  }

  function addCustomSize() {
    if (!customSize.trim()) return;
    if (variants.some((v) => v.size === customSize && v.colour === colour)) return;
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

  function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    const nextImages = files.map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setSelectedImages((current) => [...current, ...nextImages]);
    e.target.value = "";
  }

  function removeImage(index: number) {
    setSelectedImages((current) => {
      URL.revokeObjectURL(current[index].preview);
      return current.filter((_, imageIndex) => imageIndex !== index);
    });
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
    if (selectedImages.length === 0) {
      toast.error("Please add at least one product image");
      return;
    }

    setLoading(true);
    const formData = new FormData(e.currentTarget);

    try {
      const imageUrls = await Promise.all(selectedImages.map(({ file }) => uploadToCloudinary(file)));

      await createProduct({
        name: formData.get("name") as string,
        categoryId: formData.get("categoryId") as string || null,
        brand: formData.get("brand") as string || undefined,
        gender: formData.get("gender") as string || undefined,
        material: formData.get("material") as string || undefined,
        purchasePrice: parseFloat(formData.get("purchasePrice") as string) || 0,
        sellingPrice: parseFloat(formData.get("sellingPrice") as string) || 0,
        mrp: parseFloat(formData.get("mrp") as string) || 0,
        gstPercent: parseFloat(formData.get("gstPercent") as string) || 5,
        unit: "pair",
        minStock: parseInt(formData.get("minStock") as string) || 10,
        imageUrls,
        description: formData.get("description") as string || undefined,
        isActive: true,
        variants: variants.map((v) => ({
          size: v.size,
          colour: v.colour,
          purchasePrice: v.purchasePrice,
          sellingPrice: v.sellingPrice,
          initialStock: v.initialStock || 0,
        })),
      });

      toast.success("Product created successfully");
      router.push("/products");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create product");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center gap-3">
        <LinkButton href="/products" variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></LinkButton>
        <h1 className="text-2xl font-bold">Add Product</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Basic Info */}
        <Card>
          <CardHeader><CardTitle className="text-base">Basic Information</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Product Name *</Label>
                <Input id="name" name="name" placeholder="e.g. School Shoe A" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="categoryId">Category</Label>
                <select name="categoryId" id="categoryId" className="w-full border rounded-md px-3 py-2 text-sm bg-white">
                  <option value="">Select category</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="brand">Brand</Label>
                <Input id="brand" name="brand" placeholder="Brand name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>
                <select name="gender" id="gender" className="w-full border rounded-md px-3 py-2 text-sm bg-white">
                  <option value="">Select</option>
                  {GENDER_OPTIONS.map((g) => (
                    <option key={g.value} value={g.value}>{g.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="material">Material</Label>
                <Input id="material" name="material" placeholder="e.g. Leather, PU" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Pricing */}
        <Card>
          <CardHeader><CardTitle className="text-base">Pricing</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="purchasePrice">Purchase Price (₹) *</Label>
                <Input id="purchasePrice" name="purchasePrice" type="number" step="0.01" min="0" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sellingPrice">Selling Price (₹) *</Label>
                <Input id="sellingPrice" name="sellingPrice" type="number" step="0.01" min="0" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="mrp">MRP (₹)</Label>
                <Input id="mrp" name="mrp" type="number" step="0.01" min="0" defaultValue="0" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gstPercent">GST %</Label>
                <select name="gstPercent" id="gstPercent" defaultValue="5" className="w-full border rounded-md px-3 py-2 text-sm bg-white">
                  {GST_RATES.map((r) => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4">
              <div className="space-y-2">
                <Label htmlFor="minStock">Min Stock Alert</Label>
                <Input id="minStock" name="minStock" type="number" min="0" defaultValue="10" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sizes/Variants */}
        <Card>
          <CardHeader><CardTitle className="text-base">Sizes & Variants</CardTitle></CardHeader>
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

        {/* Images */}
        <Card>
          <CardHeader><CardTitle className="text-base">Product Images *</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <label htmlFor="product-images" className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-6 text-center hover:bg-muted/40">
              <ImagePlus className="h-8 w-8 text-muted-foreground" />
              <span className="text-sm font-medium">Add one or more product images</span>
              <span className="text-xs text-muted-foreground">JPG, PNG, or WEBP</span>
              <input id="product-images" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleImageChange} className="sr-only" />
            </label>
            {selectedImages.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {selectedImages.map((image, index) => (
                  <div key={`${image.file.name}-${index}`} className="relative aspect-square overflow-hidden rounded-md border">
                    <Image src={image.preview} alt={image.file.name} fill sizes="(max-width: 640px) 50vw, 25vw" className="object-cover" unoptimized />
                    <button type="button" onClick={() => removeImage(index)} aria-label={`Remove ${image.file.name}`} className="absolute right-1 top-1 rounded-full bg-black/70 p-1 text-white hover:bg-black">
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Description */}
        <Card>
          <CardContent className="pt-6 space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" name="description" placeholder="Optional product description" rows={3} />
          </CardContent>
        </Card>

        <div className="flex gap-3">
          <Button type="submit" disabled={loading} size="lg">
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Create Product
          </Button>
          <Button type="button" variant="outline" size="lg" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
