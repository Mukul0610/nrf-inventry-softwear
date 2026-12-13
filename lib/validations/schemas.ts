import { z } from "zod";

// ─── Product Validation ─────────────────────────────────────

export const productSchema = z.object({
  name: z.string().min(1, "Product name is required").max(200),
  productCode: z.string().max(50).optional(),
  designNumber: z.string().max(50).optional(),
  categoryId: z.string().uuid().optional().nullable(),
  brand: z.string().max(100).optional(),
  gender: z.string().optional(),
  material: z.string().max(100).optional(),
  supplierId: z.string().uuid().optional().nullable(),
  purchasePrice: z.coerce.number().min(0, "Purchase price must be 0 or more"),
  sellingPrice: z.coerce.number().min(0, "Selling price must be 0 or more"),
  mrp: z.coerce.number().min(0, "MRP must be 0 or more"),
  gstPercent: z.coerce.number().min(0).max(100),
  hsnCode: z.string().max(20).optional(),
  unit: z.string().default("pair"),
  minStock: z.coerce.number().int().min(0).default(10),
  imageUrls: z.array(z.string().url()).default([]),
  description: z.string().max(1000).optional(),
  isActive: z.boolean().default(true),
});

export const productVariantSchema = z.object({
  id: z.string().optional(),
  size: z.string().min(1, "Size is required"),
  colour: z.string().min(1, "Colour is required").default("Default"),
  purchasePrice: z.coerce.number().min(0).optional(),
  sellingPrice: z.coerce.number().min(0).optional(),
  mrp: z.coerce.number().min(0).optional(),
  sku: z.string().optional(),
  initialStock: z.coerce.number().int().min(0).default(0),
});

export const createProductSchema = productSchema.extend({
  variants: z.array(productVariantSchema).min(1, "At least one size variant is required"),
});

export type ProductFormData = z.infer<typeof productSchema>;
export type CreateProductData = z.infer<typeof createProductSchema>;
export type ProductVariantData = z.infer<typeof productVariantSchema>;

// ─── Category Validation ────────────────────────────────────

export const categorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(100),
  parentId: z.string().uuid().optional().nullable(),
});

export type CategoryFormData = z.infer<typeof categorySchema>;

// ─── Customer Validation ────────────────────────────────────

export const customerSchema = z.object({
  name: z.string().min(1, "Customer name is required").max(200),
  businessName: z.string().max(200).optional(),
  phone: z.string().max(15).optional(),
  whatsapp: z.string().max(15).optional(),
  gstin: z.string().max(15).regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, "Invalid GSTIN format").optional().or(z.literal("")),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  creditLimit: z.coerce.number().min(0).default(0),
  openingBalance: z.coerce.number().min(0).default(0),
  notes: z.string().max(1000).optional(),
});

export type CustomerFormData = z.infer<typeof customerSchema>;

// ─── Supplier Validation ────────────────────────────────────

export const supplierSchema = z.object({
  name: z.string().min(1, "Supplier name is required").max(200),
  businessName: z.string().max(200).optional(),
  phone: z.string().max(15).optional(),
  whatsapp: z.string().max(15).optional(),
  gstin: z.string().max(15).regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, "Invalid GSTIN format").optional().or(z.literal("")),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  notes: z.string().max(1000).optional(),
});

export type SupplierFormData = z.infer<typeof supplierSchema>;

// ─── Sale Item Validation ───────────────────────────────────

export const saleItemSchema = z.object({
  productVariantId: z.string().uuid().optional().nullable().or(z.literal("")),
  productName: z.string().min(1, "Product name is required"),
  sku: z.string().default("CUSTOM"),
  size: z.string().default("-"),
  colour: z.string().default("Default"),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  rate: z.coerce.number().min(0, "Rate must be 0 or more"),
  discountPercent: z.coerce.number().min(0).max(100).default(0),
  gstPercent: z.coerce.number().min(0).max(100).default(0),
});

export const createSaleSchema = z.object({
  customerId: z.string().uuid().optional().nullable(),
  customerName: z.string().optional(),
  items: z.array(saleItemSchema).min(1, "At least one item is required"),
  invoiceDiscount: z.coerce.number().min(0).default(0),
  logisticRent: z.coerce.number().min(0).default(0),
  paidAmount: z.coerce.number().min(0).default(0),
  paymentMethod: z.string().default("CASH"),
  gstType: z.enum(["INCLUSIVE", "EXCLUSIVE"]).default("EXCLUSIVE"),
  notes: z.string().max(1000).optional(),
});

export type SaleItemData = z.infer<typeof saleItemSchema>;
export type CreateSaleData = z.infer<typeof createSaleSchema>;

// ─── Purchase Validation ────────────────────────────────────

export const purchaseItemSchema = z.object({
  productVariantId: z.string().uuid(),
  productName: z.string(),
  sku: z.string(),
  size: z.string(),
  colour: z.string(),
  quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
  rate: z.coerce.number().min(0, "Rate must be 0 or more"),
  discountPercent: z.coerce.number().min(0).max(100).default(0),
  gstPercent: z.coerce.number().min(0).max(100).default(0),
});

export const createPurchaseSchema = z.object({
  supplierId: z.string().uuid().optional().nullable(),
  supplierName: z.string().optional(),
  invoiceNumber: z.string().optional(),
  items: z.array(purchaseItemSchema).min(1, "At least one item is required"),
  otherCharges: z.coerce.number().min(0).default(0),
  paidAmount: z.coerce.number().min(0).default(0),
  paymentMethod: z.string().default("CASH"),
  notes: z.string().max(1000).optional(),
});

export type PurchaseItemData = z.infer<typeof purchaseItemSchema>;
export type CreatePurchaseData = z.infer<typeof createPurchaseSchema>;

// ─── Payment Validation ─────────────────────────────────────

export const paymentSchema = z.object({
  customerId: z.string().uuid().optional().nullable(),
  supplierId: z.string().uuid().optional().nullable(),
  amount: z.coerce.number().min(0.01, "Amount must be greater than 0"),
  paymentMethod: z.string().default("CASH"),
  paymentType: z.enum(["RECEIVED", "MADE"]).default("RECEIVED"),
  referenceNumber: z.string().max(100).optional(),
  date: z.coerce.date().default(() => new Date()),
  notes: z.string().max(1000).optional(),
});

export type PaymentFormData = z.infer<typeof paymentSchema>;

// ─── Settings Validation ────────────────────────────────────

export const businessSettingsSchema = z.object({
  name: z.string().min(1).max(200),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(100).optional(),
  phone: z.string().max(15).optional(),
  whatsapp: z.string().max(15).optional(),
  gstin: z.string().max(15).optional(),
  gstEnabled: z.boolean().default(true),
  defaultGstRate: z.coerce.number().min(0).max(100).default(5),
  invoicePrefix: z.string().max(10).default("INV"),
  invoiceStartNumber: z.coerce.number().int().min(1).default(1),
  allowNegativeStock: z.boolean().default(false),
  lowStockThreshold: z.coerce.number().int().min(0).default(10),
  invoiceFooter: z.string().max(500).optional(),
});

export type BusinessSettingsData = z.infer<typeof businessSettingsSchema>;
