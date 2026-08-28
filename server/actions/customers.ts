"use server";

import { prisma } from "@/lib/db";
import { requireAuth } from "./auth";
import { customerSchema } from "@/lib/validations/schemas";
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
  const user = await requireAuth();
  const parsed = customerSchema.parse(data);

  const customer = await prisma.$transaction(async (tx) => {
    const cust = await tx.customer.create({
      data: {
        businessId: user.businessId,
        name: parsed.name,
        businessName: parsed.businessName,
        phone: parsed.phone,
        whatsapp: parsed.whatsapp,
        gstin: parsed.gstin || null,
        address: parsed.address,
        city: parsed.city,
        state: parsed.state,
        creditLimit: parsed.creditLimit,
        openingBalance: parsed.openingBalance,
        currentBalance: parsed.openingBalance,
        notes: parsed.notes,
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
  return customer;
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
    take: 10,
    orderBy: { name: "asc" },
  });
}
