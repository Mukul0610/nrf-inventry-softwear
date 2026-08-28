import { prisma } from "@/lib/db";
import { calculateLineItem, calculateInvoiceTotals } from "@/lib/calculations/invoice";
import { increaseStock } from "./inventoryService";
import { toNumber } from "@/lib/format";
import type { CreatePurchaseData } from "@/lib/validations/schemas";
import { Prisma, LedgerEntryType } from "@/lib/generated/prisma/client";

/**
 * Create a complete purchase with all related records atomically
 */
export async function createPurchase(
  businessId: string,
  data: CreatePurchaseData,
  businessState: string,
  supplierState: string | null | undefined,
  userId?: string
) {
  return prisma.$transaction(async (tx) => {
    // 1. Calculate line items
    const calculatedItems = data.items.map((item) => ({
      ...item,
      calc: calculateLineItem(item.quantity, item.rate, item.discountPercent, item.gstPercent, "EXCLUSIVE"),
    }));

    // 2. Calculate totals
    const totals = calculateInvoiceTotals(
      calculatedItems.map((i) => i.calc),
      businessState,
      supplierState,
      0,
      "EXCLUSIVE"
    );

    const grandTotal = totals.grandTotal + (data.otherCharges || 0);
    const paidAmount = data.paidAmount || 0;
    const balanceAmount = grandTotal - paidAmount;
    const paymentStatus =
      paidAmount >= grandTotal ? "PAID" :
      paidAmount > 0 ? "PARTIAL" : "CREDIT";

    // 3. Create purchase record
    const purchase = await tx.purchase.create({
      data: {
        businessId,
        supplierId: data.supplierId || null,
        supplierName: data.supplierName,
        invoiceNumber: data.invoiceNumber,
        subtotal: totals.subtotal,
        discountAmount: totals.totalDiscount,
        taxableAmount: totals.taxableAmount,
        cgst: totals.cgst,
        sgst: totals.sgst,
        igst: totals.igst,
        otherCharges: data.otherCharges || 0,
        roundOff: totals.roundOff,
        grandTotal,
        paidAmount,
        balanceAmount: balanceAmount > 0 ? balanceAmount : 0,
        paymentMethod: data.paymentMethod,
        paymentStatus: paymentStatus as "PAID" | "PARTIAL" | "CREDIT",
        notes: data.notes,
        createdBy: userId,
        items: {
          create: calculatedItems.map((item) => ({
            productVariantId: item.productVariantId,
            productName: item.productName,
            sku: item.sku,
            size: item.size,
            colour: item.colour,
            quantity: item.quantity,
            rate: item.rate,
            discountPercent: item.calc.discountPercent,
            discountAmount: item.calc.discountAmount,
            taxableAmount: item.calc.taxableAmount,
            gstPercent: item.gstPercent,
            gstAmount: item.calc.gstAmount,
            total: item.calc.total,
          })),
        },
      },
    });

    // 4. Increase inventory for each item
    for (const item of calculatedItems) {
      await increaseStock(
        tx,
        item.productVariantId,
        item.quantity,
        "PURCHASE",
        item.rate,
        "PURCHASE",
        purchase.id,
        userId
      );
    }

    // 5. Update supplier ledger (if credit purchase)
    if (data.supplierId && balanceAmount > 0) {
      const supplier = await tx.supplier.findUniqueOrThrow({
        where: { id: data.supplierId },
      });

      const currentBalance = toNumber(supplier.currentBalance);
      const newBalance = currentBalance + balanceAmount;

      await tx.supplierLedger.create({
        data: {
          supplierId: data.supplierId,
          description: `Purchase ${data.invoiceNumber || purchase.id.slice(0, 8)}`,
          entryType: LedgerEntryType.SALE, // Using SALE as "PURCHASE" from supplier POV
          debit: grandTotal,
          credit: paidAmount,
          balance: newBalance,
          referenceType: "PURCHASE",
          referenceId: purchase.id,
        },
      });

      await tx.supplier.update({
        where: { id: data.supplierId },
        data: { currentBalance: newBalance },
      });
    }

    return purchase;
  });
}
