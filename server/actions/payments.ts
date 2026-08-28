"use server";

import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/db";
import { requireAuth } from "./auth";
import { paymentSchema } from "@/lib/validations/schemas";
import * as customerLedger from "@/server/services/customerLedgerService";
import { revalidatePath } from "next/cache";

export async function getPayments(params: {
  search?: string;
  customerId?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: number;
  pageSize?: number;
}) {
  const user = await requireAuth();
  const { search, customerId, dateFrom, dateTo, page = 1, pageSize = 20 } = params;
  const skip = (page - 1) * pageSize;

  const where: Prisma.PaymentWhereInput = {
    businessId: user.businessId,
  };

  if (customerId) where.customerId = customerId;
  if (dateFrom || dateTo) {
    where.date = {};
    if (dateFrom) where.date.gte = new Date(dateFrom);
    if (dateTo) where.date.lte = new Date(dateTo + "T23:59:59");
  }

  const [payments, total] = await Promise.all([
    prisma.payment.findMany({
      where,
      include: { customer: { select: { name: true, businessName: true } } },
      orderBy: { createdAt: "desc" },
      skip,
      take: pageSize,
    }),
    prisma.payment.count({ where }),
  ]);

  return { payments, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function receivePayment(data: unknown) {
  const user = await requireAuth();
  const parsed = paymentSchema.parse(data);

  if (!parsed.customerId) {
    return { success: false, error: "Customer is required" };
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          businessId: user.businessId,
          customerId: parsed.customerId!,
          amount: parsed.amount,
          paymentMethod: parsed.paymentMethod,
          paymentType: "RECEIVED",
          referenceNumber: parsed.referenceNumber,
          date: parsed.date,
          notes: parsed.notes,
          createdBy: user.id,
        },
      });

      await customerLedger.recordPayment(
        tx,
        parsed.customerId!,
        parsed.amount,
        payment.id,
        parsed.notes || "Payment Received"
      );

      return payment;
    });

    revalidatePath("/payments");
    revalidatePath("/customers");
    revalidatePath("/dashboard");
    
    return { success: true, payment: result };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to record payment";
    return { success: false, error: message };
  }
}
