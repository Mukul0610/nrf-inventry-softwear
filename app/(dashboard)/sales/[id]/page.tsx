import { notFound } from "next/navigation";
import { getSale } from "@/server/actions/sales";
import { formatINR, formatDate, toNumber, formatPhone, getWhatsAppShareUrl } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import Link from "next/link";
import { ArrowLeft, Printer, Download, MessageCircle, IndianRupee } from "lucide-react";

export default async function SaleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const sale = await getSale(id);
  if (!sale) notFound();

  const whatsappMsg = `Invoice ${sale.invoiceNumber}\nCustomer: ${sale.customer?.name || sale.customerName || "Walk-in"}\nAmount: ${formatINR(toNumber(sale.grandTotal))}\nPaid: ${formatINR(toNumber(sale.paidAmount))}\nBalance: ${formatINR(toNumber(sale.balanceAmount))}`;
  const whatsappUrl = sale.customer?.whatsapp 
    ? `https://wa.me/91${sale.customer.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(whatsappMsg)}`
    : getWhatsAppShareUrl(whatsappMsg);

  return (
    <div className="space-y-4 max-w-3xl">
      <div className="flex items-center gap-3">
        <LinkButton href="/sales" variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></LinkButton>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{sale.invoiceNumber}</h1>
          <p className="text-muted-foreground">{formatDate(sale.saleDate)}</p>
        </div>
        <Badge variant={sale.paymentStatus === "PAID" ? "default" : sale.paymentStatus === "PARTIAL" ? "secondary" : "destructive"} className="text-sm">
          {sale.paymentStatus}
        </Badge>
      </div>

      {/* Actions */}
      <div className="flex gap-2 flex-wrap no-print">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-md text-sm font-medium border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 px-3"
        >
          <MessageCircle className="mr-2 h-4 w-4" /> WhatsApp
        </a>
        <Button variant="outline" size="sm" onClick={() => { if (typeof window !== 'undefined') window.print(); }}>
          <Printer className="mr-2 h-4 w-4" /> Print
        </Button>
        {sale.paymentStatus !== "PAID" && (
          <LinkButton href={`/payments?customerId=${sale.customerId}`} size="sm">
            <IndianRupee className="mr-2 h-4 w-4" /> Record Payment
          </LinkButton>
        )}
      </div>

      {/* Invoice Content (printable) */}
      <div className="print-p-8" id="invoice-content">
        {/* Customer Info */}
        <Card className="print-border-0 print-shadow-none">
          <CardContent className="p-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Bill To:</p>
                <p className="font-medium">{sale.customer?.name || sale.customerName || "Walk-in Customer"}</p>
                {sale.customer?.businessName && <p className="text-sm">{sale.customer.businessName}</p>}
                {sale.customer?.phone && <p className="text-sm">{formatPhone(sale.customer.phone)}</p>}
                {sale.customer?.address && <p className="text-sm text-muted-foreground">{sale.customer.address}</p>}
                {sale.customer?.gstin && <p className="text-sm">GSTIN: {sale.customer.gstin}</p>}
              </div>
              <div className="text-right">
                <p className="text-xs text-muted-foreground mb-1">Invoice Details:</p>
                <p className="font-medium">{sale.invoiceNumber}</p>
                <p className="text-sm">{formatDate(sale.saleDate)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Items */}
        <Card className="print-border-0 print-shadow-none mt-4">
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8">#</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead className="text-right">Qty</TableHead>
                  <TableHead className="text-right">Rate</TableHead>
                  <TableHead className="text-right hidden sm:table-cell">Disc</TableHead>
                  <TableHead className="text-right hidden sm:table-cell">GST</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sale.items.map((item, i) => (
                  <TableRow key={item.id}>
                    <TableCell className="text-sm">{i + 1}</TableCell>
                    <TableCell>
                      <p className="text-sm font-medium">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">{item.sku}</p>
                    </TableCell>
                    <TableCell>{item.size}</TableCell>
                    <TableCell className="text-right">{item.quantity}</TableCell>
                    <TableCell className="text-right">{formatINR(toNumber(item.rate))}</TableCell>
                    <TableCell className="text-right hidden sm:table-cell">{toNumber(item.discountAmount) > 0 ? formatINR(toNumber(item.discountAmount)) : "—"}</TableCell>
                    <TableCell className="text-right hidden sm:table-cell">{formatINR(toNumber(item.gstAmount))}</TableCell>
                    <TableCell className="text-right font-medium">{formatINR(toNumber(item.total))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Totals */}
        <Card className="print-border-0 print-shadow-none mt-4">
          <CardContent className="p-4">
            <div className="w-full max-w-xs ml-auto space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatINR(toNumber(sale.subtotal))}</span></div>
              {toNumber(sale.discountAmount) > 0 && (
                <div className="flex justify-between text-green-600"><span>Discount</span><span>-{formatINR(toNumber(sale.discountAmount))}</span></div>
              )}
              <div className="flex justify-between"><span className="text-muted-foreground">Taxable</span><span>{formatINR(toNumber(sale.taxableAmount))}</span></div>
              {toNumber(sale.cgst) > 0 && (
                <>
                  <div className="flex justify-between"><span className="text-muted-foreground">CGST</span><span>{formatINR(toNumber(sale.cgst))}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">SGST</span><span>{formatINR(toNumber(sale.sgst))}</span></div>
                </>
              )}
              {toNumber(sale.igst) > 0 && (
                <div className="flex justify-between"><span className="text-muted-foreground">IGST</span><span>{formatINR(toNumber(sale.igst))}</span></div>
              )}
              {toNumber(sale.roundOff) !== 0 && (
                <div className="flex justify-between"><span className="text-muted-foreground">Round Off</span><span>{formatINR(toNumber(sale.roundOff))}</span></div>
              )}
              <Separator />
              <div className="flex justify-between text-lg font-bold"><span>Grand Total</span><span>{formatINR(toNumber(sale.grandTotal))}</span></div>
              <Separator />
              <div className="flex justify-between"><span className="text-muted-foreground">Paid</span><span className="text-green-600">{formatINR(toNumber(sale.paidAmount))}</span></div>
              {toNumber(sale.balanceAmount) > 0 && (
                <div className="flex justify-between font-medium"><span className="text-orange-600">Balance</span><span className="text-orange-600">{formatINR(toNumber(sale.balanceAmount))}</span></div>
              )}
            </div>
          </CardContent>
        </Card>

        <p className="text-center text-sm text-muted-foreground mt-4 print-mt-8">
          Thank you for your business!
        </p>
      </div>
    </div>
  );
}
