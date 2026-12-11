// ─── GST Calculation ────────────────────────────────────────

export interface GstResult {
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  totalWithTax: number;
}

/**
 * Calculate GST based on business and customer states
 * If same state → CGST + SGST (split equally)
 * If different states → IGST (full rate)
 */
export function calculateGST(
  amount: number,
  gstPercent: number,
  businessState: string,
  customerState: string | null | undefined,
  gstType: "INCLUSIVE" | "EXCLUSIVE" = "EXCLUSIVE"
): GstResult {
  let taxableAmount: number;
  let totalTax: number;

  if (gstType === "INCLUSIVE") {
    taxableAmount = (amount * 100) / (100 + gstPercent);
    totalTax = amount - taxableAmount;
  } else {
    taxableAmount = amount;
    totalTax = (amount * gstPercent) / 100;
  }

  const isSameState = !customerState || businessState.toLowerCase() === customerState.toLowerCase();

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (isSameState) {
    cgst = totalTax / 2;
    sgst = totalTax / 2;
  } else {
    igst = totalTax;
  }

  return {
    taxableAmount: roundTo2(taxableAmount),
    cgst: roundTo2(cgst),
    sgst: roundTo2(sgst),
    igst: roundTo2(igst),
    totalTax: roundTo2(totalTax),
    totalWithTax: roundTo2(taxableAmount + totalTax),
  };
}

// ─── Invoice Line Item Calculation ──────────────────────────

export interface LineItemCalc {
  quantity: number;
  rate: number;
  grossAmount: number;
  discountPercent: number;
  discountAmount: number;
  taxableAmount: number;
  gstPercent: number;
  gstAmount: number;
  total: number;
}

export function calculateLineItem(
  quantity: number,
  rate: number,
  discountPercent: number = 0,
  gstPercent: number = 0,
  gstType: "INCLUSIVE" | "EXCLUSIVE" = "EXCLUSIVE"
): LineItemCalc {
  const grossAmount = quantity * rate;
  const discountAmount = (grossAmount * discountPercent) / 100;
  const afterDiscount = grossAmount - discountAmount;

  let taxableAmount: number;
  let gstAmount: number;

  if (gstType === "INCLUSIVE") {
    taxableAmount = (afterDiscount * 100) / (100 + gstPercent);
    gstAmount = afterDiscount - taxableAmount;
  } else {
    taxableAmount = afterDiscount;
    gstAmount = (taxableAmount * gstPercent) / 100;
  }

  const total = taxableAmount + gstAmount;

  return {
    quantity,
    rate: roundTo2(rate),
    grossAmount: roundTo2(grossAmount),
    discountPercent: roundTo2(discountPercent),
    discountAmount: roundTo2(discountAmount),
    taxableAmount: roundTo2(taxableAmount),
    gstPercent,
    gstAmount: roundTo2(gstAmount),
    total: roundTo2(total),
  };
}

// ─── Invoice Total Calculation ──────────────────────────────

export interface InvoiceTotals {
  subtotal: number;
  totalDiscount: number;
  taxableAmount: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  logisticRent: number;
  roundOff: number;
  grandTotal: number;
}

export function calculateInvoiceTotals(
  items: LineItemCalc[],
  businessState: string,
  customerState: string | null | undefined,
  invoiceDiscount: number = 0,
  gstType: "INCLUSIVE" | "EXCLUSIVE" = "EXCLUSIVE",
  logisticRent: number = 0
): InvoiceTotals {
  const subtotal = items.reduce((sum, item) => sum + item.quantity * item.rate, 0);
  const totalItemDiscount = items.reduce((sum, item) => sum + item.discountAmount, 0);
  const totalDiscount = totalItemDiscount + invoiceDiscount;
  const taxableAmount = items.reduce((sum, item) => sum + item.taxableAmount, 0);
  const totalGstAmount = items.reduce((sum, item) => sum + item.gstAmount, 0);
  const safeLogisticRent = Math.max(0, Number(logisticRent) || 0);

  const isSameState = !customerState || businessState.toLowerCase() === customerState.toLowerCase();
  
  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (isSameState) {
    cgst = totalGstAmount / 2;
    sgst = totalGstAmount / 2;
  } else {
    igst = totalGstAmount;
  }

  const beforeRound = taxableAmount + totalGstAmount + safeLogisticRent;
  const roundOff = Math.round(beforeRound) - beforeRound;
  const grandTotal = Math.round(beforeRound);

  return {
    subtotal: roundTo2(subtotal),
    totalDiscount: roundTo2(totalDiscount),
    taxableAmount: roundTo2(taxableAmount),
    cgst: roundTo2(cgst),
    sgst: roundTo2(sgst),
    igst: roundTo2(igst),
    totalTax: roundTo2(totalGstAmount),
    logisticRent: roundTo2(safeLogisticRent),
    roundOff: roundTo2(roundOff),
    grandTotal,
  };
}

// ─── Weighted Average Cost ──────────────────────────────────

export function calculateWeightedAverageCost(
  existingStock: number,
  existingAvgCost: number,
  newQuantity: number,
  newPurchasePrice: number
): number {
  if (existingStock + newQuantity === 0) return 0;
  const totalCost = existingStock * existingAvgCost + newQuantity * newPurchasePrice;
  return roundTo2(totalCost / (existingStock + newQuantity));
}

// ─── Utility ────────────────────────────────────────────────

export function roundTo2(num: number): number {
  return Math.round((num + Number.EPSILON) * 100) / 100;
}
