"use server";

import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { requireAuth } from "./auth";
import { createPurchaseSchema } from "@/lib/validations/schemas";
import { createPurchase as createPurchaseService } from "@/server/services/purchaseService";
import { revalidatePath } from "next/cache";

export async function getPurchases(params: {
  search?: string;
  supplierId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}) {
  const user = await requireAuth();
  const { search, supplierId, dateFrom, dateTo, page = 1, pageSize = 20 } = params;
  const skip = (page - 1) * pageSize;

  const where: Prisma.PurchaseWhereInput = {
    businessId: user.businessId,
  };

  if (search) {
    where.OR = [
      { invoiceNumber: { contains: search, mode: "insensitive" } },
      { supplierName: { contains: search, mode: "insensitive" } },
    ];
  }
  if (supplierId) where.supplierId = supplierId;
  if (dateFrom || dateTo) {
    where.purchaseDate = {};
    if (dateFrom) where.purchaseDate.gte = new Date(dateFrom);
    if (dateTo) where.purchaseDate.lte = new Date(dateTo + "T23:59:59");
  }

  const [purchases, total] = await Promise.all([
    prisma.purchase.findMany({
      where,
      include: { supplier: { select: { name: true, businessName: true } } },
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.purchase.count({ where }),
  ]);

  return { purchases, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function getPurchase(id: string) {
  const user = await requireAuth();
  return prisma.purchase.findFirst({
    where: { id, businessId: user.businessId },
    include: {
      supplier: true,
      items: {
        include: { productVariant: { include: { product: true } } },
      },
    },
  });
}

export async function createPurchaseAction(data: unknown) {
  const user = await requireAuth();
  const parsed = createPurchaseSchema.parse(data);

  const business = await prisma.business.findUniqueOrThrow({
    where: { id: user.businessId },
  });

  const businessState = business.state || "Madhya Pradesh";
  let supplierState: string | null = null;

  if (parsed.supplierId) {
    const supplier = await prisma.supplier.findUnique({
      where: { id: parsed.supplierId },
      select: { state: true },
    });
    supplierState = supplier?.state || null;
  }

  try {
    const purchase = await createPurchaseService(
      user.businessId,
      parsed,
      businessState,
      supplierState,
      user.id
    );

    revalidatePath("/purchases");
    revalidatePath("/dashboard");
    revalidatePath("/inventory");

    return { success: true, purchase };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create purchase";
    return { success: false, error: message };
  }
}
