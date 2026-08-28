import { prisma } from "@/lib/db";
import { Prisma, LedgerEntryType } from "@/lib/generated/prisma/client";
import { toNumber } from "@/lib/format";

/**
 * Record a sale in the customer ledger (debit - customer owes)
 */
export async function recordSale(
  tx: Prisma.TransactionClient,
  customerId: string,
  amount: number,
  invoiceNumber: string,
  saleId: string
) {
  const customer = await tx.customer.findUniqueOrThrow({
    where: { id: customerId },
  });

  const currentBalance = toNumber(customer.currentBalance);
  const newBalance = currentBalance + amount;

  await tx.customerLedger.create({
    data: {
      customerId,
      description: `Sale ${invoiceNumber}`,
      entryType: LedgerEntryType.SALE,
      debit: amount,
      credit: 0,
      balance: newBalance,
      referenceType: "SALE",
      referenceId: saleId,
    },
  });

  await tx.customer.update({
    where: { id: customerId },
    data: { currentBalance: newBalance },
  });

  return newBalance;
}

/**
 * Record a payment in the customer ledger (credit - customer paid)
 */
export async function recordPayment(
  tx: Prisma.TransactionClient,
  customerId: string,
  amount: number,
  paymentId: string,
  description?: string
) {
  const customer = await tx.customer.findUniqueOrThrow({
    where: { id: customerId },
  });

  const currentBalance = toNumber(customer.currentBalance);
  const newBalance = currentBalance - amount;

  await tx.customerLedger.create({
    data: {
      customerId,
      description: description || "Payment Received",
      entryType: LedgerEntryType.PAYMENT,
      debit: 0,
      credit: amount,
      balance: newBalance,
      referenceType: "PAYMENT",
      referenceId: paymentId,
    },
  });

  await tx.customer.update({
    where: { id: customerId },
    data: { currentBalance: newBalance },
  });

  return newBalance;
}

/**
 * Record a sales return in the customer ledger (credit - reduces outstanding)
 */
export async function recordReturn(
  tx: Prisma.TransactionClient,
  customerId: string,
  amount: number,
  returnId: string
) {
  const customer = await tx.customer.findUniqueOrThrow({
    where: { id: customerId },
  });

  const currentBalance = toNumber(customer.currentBalance);
  const newBalance = currentBalance - amount;

  await tx.customerLedger.create({
    data: {
      customerId,
      description: "Sales Return",
      entryType: LedgerEntryType.SALE_RETURN,
      debit: 0,
      credit: amount,
      balance: newBalance,
      referenceType: "SALES_RETURN",
      referenceId: returnId,
    },
  });

  await tx.customer.update({
    where: { id: customerId },
    data: { currentBalance: newBalance },
  });

  return newBalance;
}

/**
 * Get customer ledger entries
 */
export async function getCustomerLedger(
  customerId: string,
  dateFrom?: Date,
  dateTo?: Date,
  skip = 0,
  take = 50
) {
  const where: Prisma.CustomerLedgerWhereInput = { customerId };
  
  if (dateFrom || dateTo) {
    where.date = {};
    if (dateFrom) where.date.gte = dateFrom;
    if (dateTo) where.date.lte = dateTo;
  }

  const [entries, total] = await Promise.all([
    prisma.customerLedger.findMany({
      where,
      orderBy: { date: "desc" },
      skip,
      take,
    }),
    prisma.customerLedger.count({ where }),
  ]);

  return { entries, total };
}
