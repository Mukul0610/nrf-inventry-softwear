"use server";

import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { requireAuth } from "./auth";
import { supplierSchema } from "@/lib/validations/schemas";
import { revalidatePath } from "next/cache";

export async function getSuppliers(params: {
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const user = await requireAuth();
  const { search, page = 1, pageSize = 20 } = params;
  const skip = (page - 1) * pageSize;

  const where: Prisma.SupplierWhereInput = {
    businessId: user.businessId,
    isActive: true,
  };

  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { businessName: { contains: search, mode: "insensitive" } },
      { phone: { contains: search, mode: "insensitive" } },
    ];
  }

  const [suppliers, total] = await Promise.all([
    prisma.supplier.findMany({
      where,
      orderBy: { name: "asc" },
      skip,
      take: pageSize,
    }),
    prisma.supplier.count({ where }),
  ]);

  return { suppliers, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function getSupplier(id: string) {
  const user = await requireAuth();
  return prisma.supplier.findFirst({
    where: { id, businessId: user.businessId },
    include: {
      purchases: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true, invoiceNumber: true, purchaseDate: true,
          grandTotal: true, paidAmount: true, balanceAmount: true, paymentStatus: true,
        },
      },
      supplierLedger: {
        orderBy: { date: "desc" },
        take: 50,
      },
      _count: { select: { purchases: true } },
    },
  });
}

export async function createSupplier(data: unknown) {
  const user = await requireAuth();
  const parsed = supplierSchema.parse(data);

  const supplier = await prisma.supplier.create({
    data: {
      businessId: user.businessId,
      ...parsed,
      gstin: parsed.gstin || null,
    },
  });

  revalidatePath("/suppliers");
  return supplier;
}

export async function updateSupplier(id: string, data: unknown) {
  const user = await requireAuth();
  const parsed = supplierSchema.partial().parse(data);

  const supplier = await prisma.supplier.update({
    where: { id, businessId: user.businessId },
    data: parsed,
  });

  revalidatePath("/suppliers");
  revalidatePath(`/suppliers/${id}`);
  return supplier;
}

export async function searchSuppliers(query: string) {
  const user = await requireAuth();
  if (!query || query.length < 2) return [];

  return prisma.supplier.findMany({
    where: {
      businessId: user.businessId,
      isActive: true,
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { businessName: { contains: query, mode: "insensitive" } },
      ],
    },
    take: 10,
    orderBy: { name: "asc" },
  });
}
