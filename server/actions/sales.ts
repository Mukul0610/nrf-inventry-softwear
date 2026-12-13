"use server";

import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { requireAuth } from "./auth";
import { createSaleSchema } from "@/lib/validations/schemas";
import { createSale as createSaleService } from "@/server/services/saleService";
import { revalidatePath } from "next/cache";

export async function getSales(params: {
  search?: string;
  customerId?: string;
  paymentStatus?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}) {
  const user = await requireAuth();
  const { search, customerId, paymentStatus, dateFrom, dateTo, page = 1, pageSize = 20 } = params;
  const skip = (page - 1) * pageSize;

  const where: Prisma.SaleWhereInput = {
    businessId: user.businessId,
  };

  if (search) {
    where.OR = [
      { invoiceNumber: { contains: search, mode: "insensitive" } },
      { customerName: { contains: search, mode: "insensitive" } },
      { customer: { name: { contains: search, mode: "insensitive" } } },
    ];
  }
  if (customerId) where.customerId = customerId;
  if (paymentStatus) where.paymentStatus = paymentStatus as "PAID" | "PARTIAL" | "CREDIT";
  if (dateFrom || dateTo) {
    where.saleDate = {};
    if (dateFrom) where.saleDate.gte = new Date(dateFrom);
    if (dateTo) where.saleDate.lte = new Date(dateTo + "T23:59:59");
  }

  const [sales, total] = await Promise.all([
    prisma.sale.findMany({
      where,
      include: { customer: { select: { name: true, businessName: true } } },
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.sale.count({ where }),
  ]);

  return { sales, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function getSale(id: string) {
  const user = await requireAuth();
  return prisma.sale.findFirst({
    where: { id, businessId: user.businessId },
    include: {
      customer: true,
      items: {
        include: { productVariant: { include: { product: true } } },
      },
      salesReturns: {
        include: { items: true },
      },
    },
  });
}

export async function createSaleAction(data: unknown) {
  const user = await requireAuth();
  const parsed = createSaleSchema.parse(data);

  // Get business settings
  const business = await prisma.business.findUniqueOrThrow({
    where: { id: user.businessId },
    include: { businessSettings: true },
  });

  const businessState = business.state || "Madhya Pradesh";
  let customerState: string | null = null;

  if (parsed.customerId) {
    const customer = await prisma.customer.findUnique({
      where: { id: parsed.customerId },
      select: { state: true },
    });
    customerState = customer?.state || null;
  }

  const allowNegative = business.businessSettings?.allowNegativeStock || false;

  try {
    const sale = await createSaleService(
      user.businessId,
      parsed,
      businessState,
      customerState,
      allowNegative,
      user.id
    );

    revalidatePath("/sales");
    revalidatePath("/dashboard");
    revalidatePath("/inventory");
    if (parsed.customerId) {
      revalidatePath(`/customers/${parsed.customerId}`);
    }

    return {
      success: true,
      sale: {
        id: sale.id,
        invoiceNumber: sale.invoiceNumber,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create sale";
    return { success: false, error: message };
  }
}
