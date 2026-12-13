"use server";

import { prisma } from "@/lib/db";
import { requireAuth } from "./auth";
import { customerSchema } from "@/lib/validations/schemas";
import { serializeProduct } from "@/lib/format";
import { revalidatePath } from "next/cache";
import { LedgerEntryType, Prisma } from "@/lib/generated/prisma/client";

export async function getCustomers(params: {
  search?: string;
  page?: number;
  pageSize?: number;
}) {
  const user = await requireAuth();
  const { search, page = 1, pageSize = 20 } = params;
  const skip = (page - 1) * pageSize;

  const where: Prisma.CustomerWhereInput = {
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

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      orderBy: { name: "asc" },
      skip,
      take: pageSize,
    }),
    prisma.customer.count({ where }),
  ]);

  return { customers, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function getCustomer(id: string) {
  const user = await requireAuth();
  return prisma.customer.findFirst({
    where: { id, businessId: user.businessId },
    include: {
      sales: {
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true, invoiceNumber: true, saleDate: true,
          grandTotal: true, paidAmount: true, balanceAmount: true, paymentStatus: true,
        },
      },
      customerLedger: {
        orderBy: { date: "desc" },
        take: 50,
      },
      payments: {
        orderBy: { createdAt: "desc" },
        take: 20,
      },
      _count: { select: { sales: true, payments: true } },
    },
  });
}

export async function createCustomer(data: unknown) {
  try {
    const user = await requireAuth();
    const parsedResult = customerSchema.safeParse(data);
    if (!parsedResult.success) {
      const firstError = parsedResult.error.issues[0]?.message || "Invalid customer details";
      return { success: false as const, error: firstError };
    }

    const parsed = parsedResult.data;

    const customer = await prisma.$transaction(async (tx) => {
      const cust = await tx.customer.create({
        data: {
          businessId: user.businessId,
          name: parsed.name.trim(),
          businessName: parsed.businessName?.trim() || null,
          phone: parsed.phone?.trim() || null,
          whatsapp: parsed.whatsapp?.trim() || null,
          gstin: parsed.gstin?.trim() || null,
          address: parsed.address?.trim() || null,
          city: parsed.city?.trim() || null,
          state: parsed.state?.trim() || null,
          creditLimit: parsed.creditLimit,
          openingBalance: parsed.openingBalance,
          currentBalance: parsed.openingBalance,
          notes: parsed.notes?.trim() || null,
        },
      });

      // Create opening balance ledger entry if applicable
      if (parsed.openingBalance > 0) {
        await tx.customerLedger.create({
          data: {
            customerId: cust.id,
            description: "Opening Balance",
            entryType: LedgerEntryType.OPENING_BALANCE,
            debit: parsed.openingBalance,
            credit: 0,
            balance: parsed.openingBalance,
          },
        });
      }

      return cust;
    });

    revalidatePath("/customers");
    revalidatePath("/sales/new");
    return { success: true as const, customer: serializeProduct(customer) };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to create customer";
    return { success: false as const, error: message };
  }
}

export async function updateCustomer(id: string, data: unknown) {
  const user = await requireAuth();
  const parsed = customerSchema.partial().parse(data);

  const customer = await prisma.customer.update({
    where: { id, businessId: user.businessId },
    data: parsed,
  });

  revalidatePath("/customers");
  revalidatePath(`/customers/${id}`);
  return customer;
}

export async function getCustomerBasic(id: string) {
  const user = await requireAuth();
  return prisma.customer.findFirst({
    where: { id, businessId: user.businessId, isActive: true },
    select: {
      id: true,
      name: true,
      businessName: true,
      phone: true,
    },
  });
}

export async function searchCustomers(query: string) {
  const user = await requireAuth();
  if (!query || query.length < 2) return [];

  return prisma.customer.findMany({
    where: {
      businessId: user.businessId,
      isActive: true,
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { businessName: { contains: query, mode: "insensitive" } },
        { phone: { contains: query, mode: "insensitive" } },
      ],
    },
    select: {
      id: true,
      name: true,
      businessName: true,
      phone: true,
      whatsapp: true,
    },
    take: 10,
    orderBy: { name: "asc" },
  });
}
