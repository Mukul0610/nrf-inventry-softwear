import { getSales } from "@/server/actions/sales";
import { formatINR, formatDate, toNumber } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Link from "next/link";
import { Search, Receipt, Plus } from "lucide-react";

export default async function SalesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const { sales, total, page, totalPages } = await getSales({
    search: params.search,
    customerId: params.customerId,
    paymentStatus: params.paymentStatus,
    dateFrom: params.dateFrom,
    dateTo: params.dateTo,
    page: parseInt(params.page || "1"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Sales</h1>
          <p className="text-muted-foreground">{total} invoices</p>
        </div>
        <LinkButton href="/sales/new"><Plus className="mr-2 h-4 w-4" /> New Sale</LinkButton>
      </div>

      <Card>
        <CardContent className="p-4">
          <form className="flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input name="search" placeholder="Search invoice, customer..." defaultValue={params.search} className="pl-9" />
            </div>
            <Input name="dateFrom" type="date" defaultValue={params.dateFrom} className="w-auto" />
            <Input name="dateTo" type="date" defaultValue={params.dateTo} className="w-auto" />
            <select name="paymentStatus" defaultValue={params.paymentStatus || ""} className="border rounded-md px-3 py-2 text-sm bg-white">
              <option value="">All Status</option>
              <option value="PAID">Paid</option>
              <option value="PARTIAL">Partial</option>
              <option value="CREDIT">Credit</option>
            </select>
            <Button type="submit" variant="secondary">Filter</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {sales.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-muted-foreground">
              <Receipt className="h-12 w-12 mb-3" />
              <p className="text-lg font-medium">No sales yet</p>
              <LinkButton href="/sales/new" className="mt-4">Create First Sale</LinkButton>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right hidden sm:table-cell">Paid</TableHead>
                    <TableHead className="text-right hidden sm:table-cell">Balance</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell>
                        <Link href={`/sales/${sale.id}`} className="font-medium text-primary hover:underline">
                          {sale.invoiceNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="text-sm">{formatDate(sale.saleDate)}</TableCell>
                      <TableCell>
                        <p className="text-sm">{sale.customer?.name || sale.customerName || "Walk-in"}</p>
                        {sale.customer?.businessName && (
                          <p className="text-xs text-muted-foreground">{sale.customer.businessName}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-medium">{formatINR(toNumber(sale.grandTotal))}</TableCell>
                      <TableCell className="text-right hidden sm:table-cell">{formatINR(toNumber(sale.paidAmount))}</TableCell>
                      <TableCell className="text-right hidden sm:table-cell">{formatINR(toNumber(sale.balanceAmount))}</TableCell>
                      <TableCell>
                        <Badge variant={
                          sale.paymentStatus === "PAID" ? "default" :
                          sale.paymentStatus === "PARTIAL" ? "secondary" : "destructive"
                        }>
                          {sale.paymentStatus}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {page > 1 && (
            <LinkButton href={`/sales?page=${page - 1}&search=${params.search || ""}`} variant="outline" size="sm">
              Previous
            </LinkButton>
          )}
          <span className="flex items-center text-sm text-muted-foreground px-3">Page {page} of {totalPages}</span>
          {page < totalPages && (
            <LinkButton href={`/sales?page=${page + 1}&search=${params.search || ""}`} variant="outline" size="sm">
              Next
            </LinkButton>
          )}
        </div>
      )}
    </div>
  );
}
