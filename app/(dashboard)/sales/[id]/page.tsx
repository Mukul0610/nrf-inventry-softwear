import { notFound } from "next/navigation";
import { getSale } from "@/server/actions/sales";
import { toNumber, parseLogisticRentFromNotes } from "@/lib/format";
import { PrintableBill } from "@/components/sales/printable-bill";
import type { PrintableBillData } from "@/components/sales/bill-types";

export default async function SaleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sale = await getSale(id);
  if (!sale) notFound();

  const { logisticRent, cleanNotes } = parseLogisticRentFromNotes(sale.notes);

  const billData: PrintableBillData = {
    id: sale.id,
    invoiceNumber: sale.invoiceNumber,
    saleDate: sale.saleDate.toISOString(),
    customerId: sale.customerId,
    customerName: sale.customer?.name || sale.customerName || "Walk-in Customer",
    customerBusinessName: sale.customer?.businessName ?? null,
    customerPhone: sale.customer?.phone ?? null,
    customerWhatsapp: sale.customer?.whatsapp ?? null,
    customerAddress: sale.customer?.address ?? null,
    customerGstin: sale.customer?.gstin ?? null,
    subtotal: toNumber(sale.subtotal),
    discountAmount: toNumber(sale.discountAmount),
    taxableAmount: toNumber(sale.taxableAmount),
    cgst: toNumber(sale.cgst),
    sgst: toNumber(sale.sgst),
    igst: toNumber(sale.igst),
    logisticRent,
    roundOff: toNumber(sale.roundOff),
    grandTotal: toNumber(sale.grandTotal),
    paidAmount: toNumber(sale.paidAmount),
    balanceAmount: toNumber(sale.balanceAmount),
    paymentStatus: sale.paymentStatus,
    paymentMethod: sale.paymentMethod ?? null,
    notes: cleanNotes,
    items: sale.items.map((item) => ({
      id: item.id,
      productName: item.productName,
      sku: item.sku,
      size: item.size,
      colour: item.colour,
      quantity: item.quantity,
      rate: toNumber(item.rate),
      discountAmount: toNumber(item.discountAmount),
      gstAmount: toNumber(item.gstAmount),
      total: toNumber(item.total),
    })),
  };

  return <PrintableBill bill={billData} />;
}
