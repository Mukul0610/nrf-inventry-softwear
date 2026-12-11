"use client";

import { useState } from "react";
import { SHOP_DETAILS } from "@/lib/constants";
import {
  formatDate,
  formatDay,
  formatINR,
  formatPhone,
  getWhatsAppShareUrl,
  getWhatsAppUrl,
  numberToIndianWords,
} from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LinkButton } from "@/components/ui/link-button";
import { ArrowLeft, Download, IndianRupee, Loader2, MessageCircle, Printer } from "lucide-react";
import { toast } from "sonner";
import { buildWhatsAppBillMessage, type PrintableBillData } from "./bill-types";

interface PrintableBillProps {
  bill: PrintableBillData;
}

export function PrintableBill({ bill }: PrintableBillProps) {
  const [downloading, setDownloading] = useState(false);
  const [logisticRentInput, setLogisticRentInput] = useState<string>(
    bill.logisticRent > 0 ? String(bill.logisticRent) : ""
  );

  const currentLogisticRent = Math.max(0, parseFloat(logisticRentInput) || 0);
  const logisticDelta = currentLogisticRent - bill.logisticRent;
  const effectiveGrandTotal = Math.round(bill.grandTotal + logisticDelta);
  const effectiveBalance = Math.max(0, effectiveGrandTotal - bill.paidAmount);

  const effectiveBill: PrintableBillData = {
    ...bill,
    logisticRent: currentLogisticRent,
    grandTotal: effectiveGrandTotal,
    balanceAmount: effectiveBalance,
  };

  const totalPairs = effectiveBill.items.reduce((sum, item) => sum + item.quantity, 0);
  const dateStr = formatDate(effectiveBill.saleDate);
  const dayStr = formatDay(effectiveBill.saleDate);
  const grandTotalWords = numberToIndianWords(effectiveBill.grandTotal);

  const whatsappMessage = buildWhatsAppBillMessage(effectiveBill);
  const phoneForWhatsApp = effectiveBill.customerWhatsapp || effectiveBill.customerPhone;
  const whatsappUrl = phoneForWhatsApp
    ? getWhatsAppUrl(phoneForWhatsApp, whatsappMessage)
    : getWhatsAppShareUrl(whatsappMessage);

  function handlePrint() {
    window.print();
  }

  async function handleDownloadPdf() {
    setDownloading(true);
    try {
      const [{ pdf }, { BillPdfDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("./bill-pdf"),
      ]);

      const blob = await pdf(<BillPdfDocument bill={effectiveBill} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `Bill-${bill.invoiceNumber}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success(`Downloaded Bill-${bill.invoiceNumber}.pdf`);
    } catch (error) {
      console.error("Failed to generate PDF:", error);
      toast.error("Failed to download PDF. You can also use Print → Save as PDF.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      {/* Top Bar (Hidden in Print) */}
      <div className="flex items-center gap-3 flex-wrap no-print">
        <LinkButton href="/sales" variant="ghost" size="icon" aria-label="Back to Sales">
          <ArrowLeft className="h-4 w-4" />
        </LinkButton>
        <div className="flex-1 min-w-[180px]">
          <h1 className="text-2xl font-bold">{bill.invoiceNumber}</h1>
          <p className="text-sm text-muted-foreground">
            {dateStr} ({dayStr})
          </p>
        </div>
        <Badge
          variant={
            bill.paymentStatus === "PAID"
              ? "default"
              : bill.paymentStatus === "PARTIAL"
                ? "secondary"
                : "destructive"
          }
          className="text-sm"
        >
          {bill.paymentStatus}
        </Badge>
      </div>

      {/* Action Buttons (Hidden in Print) */}
      <div className="flex gap-2 flex-wrap items-center justify-between no-print">
        <div className="flex gap-2 flex-wrap">
          <Button onClick={handlePrint} variant="default" size="sm">
            <Printer className="mr-2 h-4 w-4" /> Print Bill
          </Button>

          <Button onClick={handleDownloadPdf} variant="outline" size="sm" disabled={downloading}>
            {downloading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Download PDF
          </Button>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-green-600/30 bg-green-600 text-white hover:bg-green-700 h-8 px-3 transition-colors"
          >
            <MessageCircle className="mr-2 h-4 w-4" /> Share on WhatsApp
          </a>

          {bill.paymentStatus !== "PAID" && bill.customerId && (
            <LinkButton href={`/payments?customerId=${bill.customerId}`} variant="secondary" size="sm">
              <IndianRupee className="mr-2 h-4 w-4" /> Record Payment
            </LinkButton>
          )}
        </div>

        <div className="flex items-center gap-2 bg-muted/40 border rounded-md px-2.5 py-1">
          <Label htmlFor="bill-logistic-rent" className="text-xs font-medium text-muted-foreground whitespace-nowrap">
            Logistic Rent (₹):
          </Label>
          <Input
            id="bill-logistic-rent"
            type="number"
            min={0}
            step="0.01"
            value={logisticRentInput}
            onChange={(e) => setLogisticRentInput(e.target.value)}
            placeholder="0.00"
            className="h-7 w-24 text-xs text-right font-mono bg-background"
          />
        </div>
      </div>

      {/* Printable Bill Sheet */}
      <div
        id="invoice-content"
        className="bg-white text-black border-2 border-neutral-900 rounded-sm shadow-sm print:shadow-none print:rounded-none"
      >
        {/* Shop Header */}
        <div className="border-b-2 border-neutral-900 bg-neutral-50 print:bg-white px-6 py-4 text-center">
          <p className="text-[11px] uppercase tracking-[0.2em] text-neutral-600 font-medium">
            Cash / Credit Memo
          </p>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-neutral-950 mt-0.5">
            {SHOP_DETAILS.name}
          </h2>
          <p className="text-sm sm:text-base font-semibold text-neutral-800 mt-1">
            Mobile Number: {SHOP_DETAILS.mobile}
          </p>
        </div>

        {/* Customer & Date/Day Info */}
        <div className="grid grid-cols-1 sm:grid-cols-12 border-b-2 border-neutral-900">
          <div className="sm:col-span-7 p-4 sm:border-r-2 border-b sm:border-b-0 border-neutral-900">
            <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">
              Customer Name
            </p>
            <p className="text-base font-bold text-neutral-950 mt-0.5">{bill.customerName}</p>
            {bill.customerBusinessName && (
              <p className="text-sm text-neutral-700">{bill.customerBusinessName}</p>
            )}
            {bill.customerPhone && (
              <p className="text-sm text-neutral-700">Phone: {formatPhone(bill.customerPhone)}</p>
            )}
            {bill.customerAddress && (
              <p className="text-sm text-neutral-600">{bill.customerAddress}</p>
            )}
            {bill.customerGstin && (
              <p className="text-xs text-neutral-700 mt-0.5">GSTIN: {bill.customerGstin}</p>
            )}
          </div>

          <div className="sm:col-span-5 p-4 space-y-1.5 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-neutral-600">Bill No:</span>
              <span className="font-bold text-neutral-950">{bill.invoiceNumber}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-600">Date:</span>
              <span className="font-semibold text-neutral-950">{dateStr}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-600">Day:</span>
              <span className="font-semibold text-neutral-950">{dayStr}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-neutral-600">Payment:</span>
              <span className="font-semibold text-neutral-950">
                {bill.paymentStatus}
                {bill.paymentMethod ? ` (${bill.paymentMethod})` : ""}
              </span>
            </div>
          </div>
        </div>

        {/* Items Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-neutral-100 print:bg-neutral-100 border-b-2 border-neutral-900 text-neutral-900">
                <th className="py-2.5 px-3 text-center font-bold border-r border-neutral-300 w-10">
                  #
                </th>
                <th className="py-2.5 px-3 text-left font-bold border-r border-neutral-300">
                  Item Name
                </th>
                <th className="py-2.5 px-3 text-center font-bold border-r border-neutral-300 w-20">
                  Pairs
                </th>
                <th className="py-2.5 px-3 text-center font-bold border-r border-neutral-300 w-24">
                  Size
                </th>
                <th className="py-2.5 px-3 text-right font-bold border-r border-neutral-300 w-28">
                  Rate
                </th>
                <th className="py-2.5 px-3 text-right font-bold w-32">Amount</th>
              </tr>
            </thead>
            <tbody>
              {bill.items.map((item, idx) => (
                <tr key={item.id} className="border-b border-neutral-300">
                  <td className="py-2.5 px-3 text-center text-neutral-700 border-r border-neutral-300">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-neutral-950 border-r border-neutral-300">
                    {item.productName}
                  </td>
                  <td className="py-2.5 px-3 text-center font-semibold border-r border-neutral-300">
                    {item.quantity}
                  </td>
                  <td className="py-2.5 px-3 text-center uppercase border-r border-neutral-300">
                    {item.size}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono border-r border-neutral-300">
                    {formatINR(item.rate)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-neutral-950">
                    {formatINR(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary & Grand Total in Words */}
        <div className="grid grid-cols-1 sm:grid-cols-12 border-t-2 border-neutral-900">
          {/* Left: Grand Total in Words & Total Pairs */}
          <div className="sm:col-span-7 p-4 sm:border-r-2 border-b sm:border-b-0 border-neutral-900 flex flex-col justify-between gap-3">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-neutral-500 font-semibold">
                Grand Total (In Words)
              </p>
              <p className="text-sm font-bold text-neutral-950 mt-1 leading-relaxed">
                {grandTotalWords}
              </p>
            </div>
            <div className="text-sm text-neutral-700 pt-2 border-t border-dashed border-neutral-300">
              Total Pairs: <span className="font-bold text-neutral-950">{totalPairs}</span>
            </div>
          </div>

          {/* Right: Totals Breakdown */}
          <div className="sm:col-span-5 p-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-neutral-600">Subtotal</span>
              <span className="font-mono font-medium">{formatINR(bill.subtotal)}</span>
            </div>

            {bill.discountAmount > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Discount</span>
                <span className="font-mono">-{formatINR(bill.discountAmount)}</span>
              </div>
            )}

            {bill.cgst > 0 && (
              <>
                <div className="flex justify-between">
                  <span className="text-neutral-600">CGST</span>
                  <span className="font-mono">{formatINR(bill.cgst)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">SGST</span>
                  <span className="font-mono">{formatINR(bill.sgst)}</span>
                </div>
              </>
            )}

            {bill.igst > 0 && (
              <div className="flex justify-between">
                <span className="text-neutral-600">IGST</span>
                <span className="font-mono">{formatINR(bill.igst)}</span>
              </div>
            )}

            <div className="flex justify-between">
              <span className="text-neutral-600">Logistic Rent</span>
              <span className="font-mono font-medium">{formatINR(effectiveBill.logisticRent)}</span>
            </div>

            {effectiveBill.roundOff !== 0 && (
              <div className="flex justify-between">
                <span className="text-neutral-600">Round Off</span>
                <span className="font-mono">{formatINR(effectiveBill.roundOff)}</span>
              </div>
            )}

            <div className="flex justify-between items-center border-y-2 border-neutral-900 py-2 my-1 bg-neutral-50 print:bg-white px-2 -mx-2">
              <span className="text-base font-extrabold text-neutral-950">Grand Total</span>
              <span className="text-lg font-extrabold font-mono text-neutral-950">
                {formatINR(effectiveBill.grandTotal)}
              </span>
            </div>

            <div className="flex justify-between text-xs pt-1">
              <span className="text-neutral-600">Paid Amount</span>
              <span className="font-mono font-semibold text-green-700">
                {formatINR(effectiveBill.paidAmount)}
              </span>
            </div>

            {effectiveBill.balanceAmount > 0 && (
              <div className="flex justify-between text-xs font-semibold text-orange-700">
                <span>Balance Due</span>
                <span className="font-mono">{formatINR(effectiveBill.balanceAmount)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer & Signature */}
        <div className="border-t-2 border-neutral-900 px-5 py-4 flex items-end justify-between gap-4">
          <p className="text-xs text-neutral-600">{SHOP_DETAILS.footer}</p>
          <div className="text-center min-w-[180px]">
            <div className="border-t border-neutral-700 mt-8 pt-1">
              <p className="text-xs font-bold text-neutral-900">For {SHOP_DETAILS.name}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
