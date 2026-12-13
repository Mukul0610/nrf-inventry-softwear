import { prisma } from "@/lib/db";
import { calculateLineItem, calculateInvoiceTotals } from "@/lib/calculations/invoice";
import { decreaseStock } from "./inventoryService";
import * as customerLedger from "./customerLedgerService";
import { toNumber, encodeLogisticRentInNotes } from "@/lib/format";
import type { CreateSaleData } from "@/lib/validations/schemas";

/**
 * Generate next invoice number atomically
 */
export async function generateInvoiceNumber(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  businessId: string,
  prefix: string = "INV"
): Promise<string> {
  const year = new Date().getFullYear();
  
  const counter = await tx.invoiceCounter.upsert({
    where: {
      businessId_prefix_year: { businessId, prefix, year },
    },
    update: {
      lastNumber: { increment: 1 },
    },
    create: {
      businessId,
      prefix,
      year,
      lastNumber: 1,
    },
  });

  const num = String(counter.lastNumber).padStart(5, "0");
  return `${prefix}-${year}-${num}`;
}

/**
 * Get or create a hidden placeholder ProductVariant for custom (non-DB) bill items
 * so SaleItem foreign key constraints are satisfied without modifying the schema.
 */
async function getOrCreateCustomVariantId(
  tx: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  businessId: string
): Promise<string> {
  const customSku = `CUSTOM-ITEM-${businessId.slice(0, 8).toUpperCase()}`;

  const existingVariant = await tx.productVariant.findUnique({
    where: { sku: customSku },
    select: { id: true },
  });

  if (existingVariant) {
    return existingVariant.id;
  }

  const product = await tx.product.create({
    data: {
      businessId,
      name: "Custom Item",
      productCode: "CUSTOM",
      isActive: false,
      variants: {
        create: {
          sku: customSku,
          size: "Custom",
          colour: "Default",
          isActive: false,
        },
      },
    },
    include: {
      variants: { select: { id: true } },
    },
  });

  return product.variants[0].id;
}

/**
 * Create a complete sale with all related records atomically
 */
export async function createSale(
  businessId: string,
  data: CreateSaleData,
  businessState: string,
  customerState: string | null | undefined,
  allowNegativeStock: boolean = false,
  userId?: string
) {
  return prisma.$transaction(async (tx) => {
    // 1. Get invoice settings
    const settings = await tx.businessSettings.findUnique({
      where: { businessId },
    });
    const prefix = settings?.invoicePrefix || "INV";

    // 2. Generate invoice number
    const invoiceNumber = await generateInvoiceNumber(tx, businessId, prefix);

    // 3. Calculate line items
    const calculatedItems = data.items.map((item) => ({
      ...item,
      calc: calculateLineItem(
        item.quantity,
        item.rate,
        item.discountPercent,
        item.gstPercent,
        data.gstType
      ),
    }));

    // 4. Calculate invoice totals
    const totals = calculateInvoiceTotals(
      calculatedItems.map((i) => i.calc),
      businessState,
      customerState,
      data.invoiceDiscount,
      data.gstType,
      data.logisticRent
    );

    // 5. Determine payment status
    const paidAmount = data.paidAmount || 0;
    const balanceAmount = totals.grandTotal - paidAmount;
    const paymentStatus =
      paidAmount >= totals.grandTotal ? "PAID" :
      paidAmount > 0 ? "PARTIAL" : "CREDIT";

    // 5.5 Resolve productVariantId for custom (non-DB) items
    const hasCustomItem = calculatedItems.some(
      (item) =>
        !item.productVariantId ||
        item.productVariantId === "00000000-0000-0000-0000-000000000000"
    );
    const customVariantId = hasCustomItem
      ? await getOrCreateCustomVariantId(tx, businessId)
      : null;

    const resolvedItems = calculatedItems.map((item) => {
      const isCustom =
        !item.productVariantId ||
        item.productVariantId === "00000000-0000-0000-0000-000000000000";
      return {
        ...item,
        isCustom,
        resolvedVariantId: isCustom ? customVariantId! : item.productVariantId!,
      };
    });

    // 6. Create sale record
    const sale = await tx.sale.create({
      data: {
        businessId,
        invoiceNumber,
        customerId: data.customerId || null,
        customerName: data.customerName || "Walk-in Customer",
        subtotal: totals.subtotal,
        discountAmount: totals.totalDiscount,
        taxableAmount: totals.taxableAmount,
        cgst: totals.cgst,
        sgst: totals.sgst,
        igst: totals.igst,
        roundOff: totals.roundOff,
        grandTotal: totals.grandTotal,
        paidAmount,
        balanceAmount: balanceAmount > 0 ? balanceAmount : 0,
        paymentMethod: data.paymentMethod,
        paymentStatus: paymentStatus as "PAID" | "PARTIAL" | "CREDIT",
        gstType: data.gstType,
        notes: encodeLogisticRentInNotes(data.notes, totals.logisticRent),
        createdBy: userId,
        items: {
          create: resolvedItems.map((item) => ({
            productVariantId: item.resolvedVariantId,
            productName: item.productName,
            sku: item.sku || "CUSTOM",
            size: item.size || "-",
            colour: item.colour || "Default",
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

    // 7. Decrease inventory only for DB-backed items (skip custom non-DB items)
    for (const item of resolvedItems) {
      if (item.isCustom) continue;
      await decreaseStock(
        tx,
        item.resolvedVariantId,
        item.quantity,
        "SALE",
        allowNegativeStock,
        "SALE",
        sale.id,
        userId
      );
    }

    // 8. Create customer ledger entry (for credit sales)
    if (data.customerId && balanceAmount > 0) {
      await customerLedger.recordSale(
        tx,
        data.customerId,
        totals.grandTotal,
        invoiceNumber,
        sale.id
      );
    }

    // 9. Record payment if any amount paid
    if (paidAmount > 0 && data.customerId) {
      const payment = await tx.payment.create({
        data: {
          businessId,
          customerId: data.customerId,
          amount: paidAmount,
          paymentMethod: data.paymentMethod || "CASH",
          paymentType: "RECEIVED",
          date: new Date(),
          createdBy: userId,
        },
      });

      // If customer had a ledger entry for the full amount, record payment
      if (balanceAmount > 0) {
        await customerLedger.recordPayment(
          tx,
          data.customerId,
          paidAmount,
          payment.id,
          `Payment for ${invoiceNumber}`
        );
      }
    }

    return sale;
  });
}
