"use server";

import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { requireAuth } from "./auth";
import { createProductSchema, categorySchema } from "@/lib/validations/schemas";
import { generateSKU, generateProductCode } from "@/lib/utils/sku";
import { revalidatePath } from "next/cache";
import { serializeProduct } from "@/lib/format";

export async function getProducts(params: {
  search?: string;
  categoryId?: string;
  supplierId?: string;
  stockStatus?: string;
  page?: number;
  pageSize?: number;
}) {
  const user = await requireAuth();
  const { search, categoryId, supplierId, page = 1, pageSize = 20 } = params;
  const skip = (page - 1) * pageSize;

  const where: Prisma.ProductWhereInput = {
    businessId: user.businessId,
    isActive: true,
  };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { productCode: { contains: search, mode: "insensitive" } },
      { designNumber: { contains: search, mode: "insensitive" } },
      { variants: { some: { sku: { contains: search, mode: "insensitive" } } } },
    ];
  }
  if (categoryId) where.categoryId = categoryId;
  if (supplierId) where.supplierId = supplierId;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { select: { name: true } },
        supplier: { select: { name: true } },
        variants: {
          include: { inventory: true },
          where: { isActive: true },
        },
      },
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.product.count({ where }),
  ]);

  return serializeProduct({ products, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
}

export async function getProduct(id: string) {
  const user = await requireAuth();
  const product = await prisma.product.findFirst({
    where: { id, businessId: user.businessId },
    include: {
      category: true,
      supplier: true,
      variants: {
        include: {
          inventory: true,
          inventoryTransactions: { orderBy: { createdAt: "desc" }, take: 20 },
        },
        where: { isActive: true },
        orderBy: { size: "asc" },
      },
    },
  });

  return serializeProduct(product);
}

export async function createProduct(data: unknown) {
  const user = await requireAuth();
  const parsed = createProductSchema.parse(data);
  
  const productCode = parsed.productCode || generateProductCode(parsed.name, parsed.designNumber || undefined);

  const product = await prisma.$transaction(async (tx) => {
    const prod = await tx.product.create({
      data: {
        businessId: user.businessId,
        name: parsed.name,
        productCode,
        designNumber: parsed.designNumber,
        categoryId: parsed.categoryId || null,
        brand: parsed.brand,
        gender: parsed.gender,
        material: parsed.material,
        supplierId: parsed.supplierId || null,
        purchasePrice: parsed.purchasePrice,
        sellingPrice: parsed.sellingPrice,
        mrp: parsed.mrp,
        gstPercent: parsed.gstPercent,
        hsnCode: parsed.hsnCode,
        unit: parsed.unit,
        minStock: parsed.minStock,
        imageUrl: parsed.imageUrls[0],
        imageUrls: parsed.imageUrls,
        description: parsed.description,
      },
    });

    // Create variants with auto-generated SKUs
    for (const variant of parsed.variants) {
      const sku = variant.sku || generateSKU(productCode, variant.colour, variant.size);
      const initialStock = variant.initialStock ?? 0;
      
      const pv = await tx.productVariant.create({
        data: {
          productId: prod.id,
          sku,
          size: variant.size,
          colour: variant.colour,
          purchasePrice: variant.purchasePrice ?? parsed.purchasePrice,
          sellingPrice: variant.sellingPrice ?? parsed.sellingPrice,
          mrp: variant.mrp ?? parsed.mrp,
        },
      });

      // Create inventory record
      await tx.inventory.create({
        data: {
          productVariantId: pv.id,
          currentStock: initialStock,
          averageCost: variant.purchasePrice ?? parsed.purchasePrice,
        },
      });

      if (initialStock > 0) {
        await tx.inventoryTransaction.create({
          data: {
            productVariantId: pv.id,
            transactionType: "OPENING_STOCK",
            quantity: initialStock,
            previousQuantity: 0,
            newQuantity: initialStock,
            notes: "Initial stock upon product creation",
            userId: user.id,
          },
        });
      }
    }

    return prod;
  }, {
    maxWait: 10_000,
    timeout: 30_000,
  });

  revalidatePath("/products");
  revalidatePath("/inventory");
  return product;
}

export async function updateProduct(id: string, data: unknown) {
  const user = await requireAuth();
  const parsed = createProductSchema.partial().parse(data);

  const existingProduct = await prisma.product.findFirst({
    where: { id, businessId: user.businessId },
    include: { variants: { include: { inventory: true } } },
  });

  if (!existingProduct) {
    throw new Error("Product not found");
  }

  const productCode = parsed.productCode ?? existingProduct.productCode ?? generateProductCode(parsed.name || existingProduct.name, (parsed.designNumber !== undefined ? parsed.designNumber : existingProduct.designNumber) || undefined);

  const product = await prisma.$transaction(async (tx) => {
    const updated = await tx.product.update({
      where: { id, businessId: user.businessId },
      data: {
        name: parsed.name,
        productCode,
        designNumber: parsed.designNumber,
        categoryId: parsed.categoryId,
        brand: parsed.brand,
        gender: parsed.gender,
        material: parsed.material,
        supplierId: parsed.supplierId,
        purchasePrice: parsed.purchasePrice,
        sellingPrice: parsed.sellingPrice,
        mrp: parsed.mrp,
        gstPercent: parsed.gstPercent,
        hsnCode: parsed.hsnCode,
        unit: parsed.unit,
        minStock: parsed.minStock,
        description: parsed.description,
        isActive: parsed.isActive,
      },
    });

    if (parsed.variants && parsed.variants.length > 0) {
      const existingVariantsMap = new Map(
        existingProduct.variants.map((v) => [`${v.colour.toLowerCase()}-${v.size.toLowerCase()}`, v])
      );

      for (const variant of parsed.variants) {
        const key = `${variant.colour.toLowerCase()}-${variant.size.toLowerCase()}`;
        const existing = existingVariantsMap.get(key);

        const purchasePrice = variant.purchasePrice ?? parsed.purchasePrice ?? Number(existingProduct.purchasePrice);
        const sellingPrice = variant.sellingPrice ?? parsed.sellingPrice ?? Number(existingProduct.sellingPrice);
        const mrp = variant.mrp ?? parsed.mrp ?? Number(existingProduct.mrp);
        const newStock = variant.initialStock;

        if (existing) {
          await tx.productVariant.update({
            where: { id: existing.id },
            data: {
              purchasePrice,
              sellingPrice,
              mrp,
              isActive: true,
            },
          });

          if (newStock !== undefined) {
            const currentInv = existing.inventory;
            const previousQuantity = currentInv?.currentStock ?? 0;
            if (newStock !== previousQuantity) {
              const diff = newStock - previousQuantity;
              if (currentInv) {
                await tx.inventory.update({
                  where: { productVariantId: existing.id },
                  data: { currentStock: newStock },
                });
              } else {
                await tx.inventory.create({
                  data: {
                    productVariantId: existing.id,
                    currentStock: newStock,
                    averageCost: purchasePrice,
                  },
                });
              }

              await tx.inventoryTransaction.create({
                data: {
                  productVariantId: existing.id,
                  transactionType: diff > 0 ? "OPENING_STOCK" : "ADJUSTMENT",
                  quantity: diff,
                  previousQuantity,
                  newQuantity: newStock,
                  notes: "Stock updated via Product Edit",
                  userId: user.id,
                },
              });
            }
          }
        } else {
          const sku = variant.sku || generateSKU(productCode, variant.colour, variant.size);
          const initialStock = newStock ?? 0;
          const pv = await tx.productVariant.create({
            data: {
              productId: updated.id,
              sku,
              size: variant.size,
              colour: variant.colour,
              purchasePrice,
              sellingPrice,
              mrp,
            },
          });

          await tx.inventory.create({
            data: {
              productVariantId: pv.id,
              currentStock: initialStock,
              averageCost: purchasePrice,
            },
          });

          if (initialStock > 0) {
            await tx.inventoryTransaction.create({
              data: {
                productVariantId: pv.id,
                transactionType: "OPENING_STOCK",
                quantity: initialStock,
                previousQuantity: 0,
                newQuantity: initialStock,
                notes: "Initial stock for new variant added via Product Edit",
                userId: user.id,
              },
            });
          }
        }
      }
    }

    return updated;
  }, {
    maxWait: 10_000,
    timeout: 30_000,
  });

  revalidatePath("/products");
  revalidatePath(`/products/${id}`);
  revalidatePath(`/products/${id}/edit`);
  return product;
}

// ─── Categories ─────────────────────────────────────────────

export async function getCategories() {
  const user = await requireAuth();
  return prisma.category.findMany({
    where: { businessId: user.businessId, isActive: true },
    orderBy: { sortOrder: "asc" },
  });
}

export async function createCategory(data: unknown) {
  const user = await requireAuth();
  const parsed = categorySchema.parse(data);
  
  const category = await prisma.category.create({
    data: {
      businessId: user.businessId,
      name: parsed.name,
      parentId: parsed.parentId,
    },
  });

  revalidatePath("/products");
  return category;
}

// ─── Size Templates ─────────────────────────────────────────

export async function getSizeTemplates() {
  const user = await requireAuth();
  return prisma.sizeTemplate.findMany({
    where: { businessId: user.businessId },
  });
}

// ─── Search Products (for billing) ──────────────────────────

export async function searchProducts(query: string = "") {
  const user = await requireAuth();

  const where: Prisma.ProductWhereInput = {
    businessId: user.businessId,
    isActive: true,
  };

  if (query && query.trim().length > 0) {
    const q = query.trim();
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { productCode: { contains: q, mode: "insensitive" } },
      { designNumber: { contains: q, mode: "insensitive" } },
      { variants: { some: { sku: { contains: q, mode: "insensitive" } } } },
    ];
  }

  const products = await prisma.product.findMany({
    where,
    include: {
      variants: {
        where: { isActive: true },
        include: { inventory: true },
        orderBy: { size: "asc" },
      },
      category: { select: { name: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });

  return serializeProduct(products);
}

// ─── Add Stock to Product ───────────────────────────────────

export async function addStockToProduct(params: {
  productId: string;
  items: Array<{ variantId: string; quantityToAdd: number }>;
  notes?: string;
}) {
  const user = await requireAuth();
  const { productId, items, notes } = params;

  const product = await prisma.product.findFirst({
    where: { id: productId, businessId: user.businessId },
  });

  if (!product) {
    throw new Error("Product not found");
  }

  const validItems = items.filter((item) => item.quantityToAdd > 0);
  if (validItems.length === 0) {
    throw new Error("Please enter at least one quantity greater than 0");
  }

  await prisma.$transaction(async (tx) => {
    for (const item of validItems) {
      const inventory = await tx.inventory.findUnique({
        where: { productVariantId: item.variantId },
      });

      const previousQuantity = inventory?.currentStock ?? 0;
      const newQuantity = previousQuantity + item.quantityToAdd;

      if (inventory) {
        await tx.inventory.update({
          where: { productVariantId: item.variantId },
          data: { currentStock: newQuantity },
        });
      } else {
        await tx.inventory.create({
          data: {
            productVariantId: item.variantId,
            currentStock: newQuantity,
            averageCost: product.purchasePrice,
          },
        });
      }

      await tx.inventoryTransaction.create({
        data: {
          productVariantId: item.variantId,
          transactionType: "OPENING_STOCK",
          quantity: item.quantityToAdd,
          previousQuantity,
          newQuantity,
          notes: notes || "Stock added via Product Page",
          userId: user.id,
        },
      });
    }
  });

  revalidatePath("/products");
  revalidatePath(`/products/${productId}`);
  revalidatePath("/inventory");
  return { success: true };
}
