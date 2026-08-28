import { getPurchases } from "@/server/actions/purchases";
import { formatINR, formatDate, toNumber } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Link from "next/link";
import { Search, Plus, Package } from "lucide-react";

export default async function PurchasesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const { purchases, total, page, totalPages } = await getPurchases({
    search: params.search,
    supplierId: params.supplierId,
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
    page: parseInt(params.page || "1"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Purchases</h1><p className="text-muted-foreground">{total} purchases</p></div>
        <LinkButton href="/purchases/new"><Plus className="mr-2 h-4 w-4" /> New Purchase</LinkButton>
      </div>
      <Card><CardContent className="p-4">
        <form className="flex gap-3 flex-wrap">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input name="search" placeholder="Search by invoice, supplier..." defaultValue={params.search} className="pl-9" />
          </div>
          <Input name="dateFrom" type="date" defaultValue={params.dateFrom} className="w-auto" />
          <Input name="dateTo" type="date" defaultValue={params.dateTo} className="w-auto" />
          <Button type="submit" variant="secondary">Filter</Button>
        </form>
      </CardContent></Card>
      <Card><CardContent className="p-0">
        {purchases.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-muted-foreground">
            <Package className="h-12 w-12 mb-3" /><p>No purchases yet</p>
            <LinkButton href="/purchases/new" className="mt-4">Create First Purchase</LinkButton>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right hidden sm:table-cell">Paid</TableHead>
                <TableHead>Status</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {purchases.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell><Link href={`/purchases/${p.id}`} className="font-medium text-primary hover:underline">{p.invoiceNumber || p.id.slice(0, 8)}</Link></TableCell>
                    <TableCell className="text-sm">{formatDate(p.purchaseDate)}</TableCell>
                    <TableCell>{p.supplier?.name || p.supplierName || "—"}</TableCell>
                    <TableCell className="text-right font-medium">{formatINR(toNumber(p.grandTotal))}</TableCell>
                    <TableCell className="text-right hidden sm:table-cell">{formatINR(toNumber(p.paidAmount))}</TableCell>
                    <TableCell>
                      <Badge variant={p.paymentStatus === "PAID" ? "default" : p.paymentStatus === "PARTIAL" ? "secondary" : "destructive"}>
                        {p.paymentStatus}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent></Card>
    </div>
  );
}
