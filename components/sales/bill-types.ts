import { SHOP_DETAILS } from "@/lib/constants";
import { formatDate, formatDay, formatINR, numberToIndianWords } from "@/lib/format";

export interface PrintableBillItem {
  id: string;
  productName: string;
  sku: string;
  size: string;
  colour: string;
  quantity: number;
  rate: number;
  discountAmount: number;
  gstAmount: number;
  total: number;
}

export interface PrintableBillData {
  id: string;
  invoiceNumber: string;
  saleDate: string; // ISO string
  customerId: string | null;
  customerName: string;
  customerBusinessName?: string | null;
  customerPhone?: string | null;
  customerWhatsapp?: string | null;
  customerAddress?: string | null;
  customerGstin?: string | null;
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  logisticRent: number;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  balanceAmount: number;
  paymentStatus: "PAID" | "PARTIAL" | "CREDIT";
  paymentMethod?: string | null;
  notes?: string | null;
  items: PrintableBillItem[];
}

export function buildWhatsAppBillMessage(bill: PrintableBillData): string {
  const dateStr = formatDate(bill.saleDate);
  const dayStr = formatDay(bill.saleDate);
  const totalPairs = bill.items.reduce((sum, item) => sum + item.quantity, 0);

  const lines: string[] = [
    `*${SHOP_DETAILS.name}*`,
    `Mobile: ${SHOP_DETAILS.mobile}`,
    `━━━━━━━━━━━━━━━━━━━━`,
    `*Bill No:* ${bill.invoiceNumber}`,
    `*Date:* ${dateStr} (${dayStr})`,
    `*Customer:* ${bill.customerName}`,
  ];

  if (bill.customerBusinessName) {
    lines.push(`*Shop/Firm:* ${bill.customerBusinessName}`);
  }

  lines.push(`━━━━━━━━━━━━━━━━━━━━`, `*Items:*`);

  bill.items.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. ${item.productName} | Size: ${item.size} | ${item.quantity} Pairs x ${formatINR(item.rate)} = ${formatINR(item.total)}`
    );
  });

  lines.push(`━━━━━━━━━━━━━━━━━━━━`);
  lines.push(`*Total Pairs:* ${totalPairs}`);
  lines.push(`*Subtotal:* ${formatINR(bill.subtotal)}`);

  if (bill.discountAmount > 0) {
    lines.push(`*Discount:* -${formatINR(bill.discountAmount)}`);
  }
  if (bill.cgst > 0) {
    lines.push(`*CGST:* ${formatINR(bill.cgst)}`);
    lines.push(`*SGST:* ${formatINR(bill.sgst)}`);
  }
  if (bill.igst > 0) {
    lines.push(`*IGST:* ${formatINR(bill.igst)}`);
  }

  lines.push(`*Logistic Rent:* ${formatINR(bill.logisticRent)}`);

  if (bill.roundOff !== 0) {
    lines.push(`*Round Off:* ${formatINR(bill.roundOff)}`);
  }

  lines.push(`*Grand Total:* ${formatINR(bill.grandTotal)}`);
  lines.push(`*In Words:* ${numberToIndianWords(bill.grandTotal)}`);
  lines.push(`━━━━━━━━━━━━━━━━━━━━`);
  lines.push(`*Paid:* ${formatINR(bill.paidAmount)}`);
  if (bill.balanceAmount > 0) {
    lines.push(`*Balance Due:* ${formatINR(bill.balanceAmount)}`);
  }
  lines.push(``, SHOP_DETAILS.footer);

  return lines.join("\n");
}
