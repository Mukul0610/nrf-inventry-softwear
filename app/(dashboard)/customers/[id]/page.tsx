import { notFound } from "next/navigation";
import { getCustomer } from "@/server/actions/customers";
import { formatINR, formatDate, toNumber, formatPhone } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import { ArrowLeft, IndianRupee, Receipt, ExternalLink } from "lucide-react";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const customer = await getCustomer(id);
  if (!customer) notFound();

  const balance = toNumber(customer.currentBalance);
  const totalPurchases = customer.sales.reduce((sum, s) => sum + toNumber(s.grandTotal), 0);
  const totalPaid = customer.payments.reduce((sum, p) => sum + toNumber(p.amount), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <LinkButton href="/customers" variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></LinkButton>
        <div>
          <h1 className="text-2xl font-bold">{customer.name}</h1>
          {customer.businessName && <p className="text-muted-foreground">{customer.businessName}</p>}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Total Purchases</p>
          <p className="text-lg font-bold">{formatINR(totalPurchases)}</p>
          <p className="text-xs text-muted-foreground">{customer._count.sales} invoices</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Total Paid</p>
          <p className="text-lg font-bold text-green-600">{formatINR(totalPaid)}</p>
          <p className="text-xs text-muted-foreground">{customer._count.payments} payments</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Outstanding / Udhari</p>
          <p className={`text-lg font-bold ${balance > 0 ? "text-orange-600" : "text-green-600"}`}>
            {formatINR(balance)}
          </p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground mb-1">Credit Limit</p>
          <p className="text-lg font-bold">{formatINR(toNumber(customer.creditLimit))}</p>
        </CardContent></Card>
      </div>

      {/* Contact Info */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div><p className="text-muted-foreground">Phone</p><p className="font-medium">{formatPhone(customer.phone) || "—"}</p></div>
            <div><p className="text-muted-foreground">WhatsApp</p><p className="font-medium">{formatPhone(customer.whatsapp) || "—"}</p></div>
            <div><p className="text-muted-foreground">City</p><p className="font-medium">{customer.city || "—"}</p></div>
            <div><p className="text-muted-foreground">GSTIN</p><p className="font-medium">{customer.gstin || "—"}</p></div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="sales">
        <TabsList>
          <TabsTrigger value="sales">Bills ({customer._count.sales})</TabsTrigger>
          <TabsTrigger value="ledger">Ledger</TabsTrigger>
          <TabsTrigger value="payments">Payments ({customer._count.payments})</TabsTrigger>
        </TabsList>

        <TabsContent value="ledger" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Debit</TableHead>
                      <TableHead className="text-right">Credit</TableHead>
                      <TableHead className="text-right">Balance</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customer.customerLedger.length === 0 ? (
                      <TableRow><TableCell colSpan={5} className="text-center py-8 text-muted-foreground">No ledger entries</TableCell></TableRow>
                    ) : (
                      customer.customerLedger.map((entry) => (
                        <TableRow key={entry.id}>
                          <TableCell className="text-sm">{formatDate(entry.date)}</TableCell>
                          <TableCell className="text-sm">
                            {entry.referenceType === "SALE" && entry.referenceId ? (
                              <Link
                                href={`/sales/${entry.referenceId}`}
                                className="text-primary hover:underline font-medium inline-flex items-center gap-1"
                              >
                                {entry.description}
                                <ExternalLink className="h-3 w-3" />
                              </Link>
                            ) : (
                              entry.description
                            )}
                          </TableCell>
                          <TableCell className="text-right text-sm">{toNumber(entry.debit) > 0 ? formatINR(toNumber(entry.debit)) : ""}</TableCell>
                          <TableCell className="text-right text-sm text-green-600">{toNumber(entry.credit) > 0 ? formatINR(toNumber(entry.credit)) : ""}</TableCell>
                          <TableCell className="text-right text-sm font-medium">{formatINR(toNumber(entry.balance))}</TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sales" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Bill</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead className="text-right">Paid</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customer.sales.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          No bills yet
                        </TableCell>
                      </TableRow>
                    ) : (
                      customer.sales.map((sale) => (
                        <TableRow key={sale.id}>
                          <TableCell>
                            <Link href={`/sales/${sale.id}`} className="text-primary hover:underline font-medium">
                              {sale.invoiceNumber}
                            </Link>
                          </TableCell>
                          <TableCell className="text-sm">{formatDate(sale.saleDate)}</TableCell>
                          <TableCell className="text-right">{formatINR(toNumber(sale.grandTotal))}</TableCell>
                          <TableCell className="text-right">{formatINR(toNumber(sale.paidAmount))}</TableCell>
                          <TableCell>
                            <Badge variant={sale.paymentStatus === "PAID" ? "default" : sale.paymentStatus === "PARTIAL" ? "secondary" : "destructive"}>
                              {sale.paymentStatus}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <LinkButton href={`/sales/${sale.id}`} variant="outline" size="sm">
                              <Receipt className="mr-1.5 h-3.5 w-3.5" /> View Bill
                            </LinkButton>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="mt-4">
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Method</TableHead>
                      <TableHead>Notes</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customer.payments.map((payment) => (
                      <TableRow key={payment.id}>
                        <TableCell className="text-sm">{formatDate(payment.date)}</TableCell>
                        <TableCell className="text-right font-medium text-green-600">{formatINR(toNumber(payment.amount))}</TableCell>
                        <TableCell><Badge variant="outline">{payment.paymentMethod}</Badge></TableCell>
                        <TableCell className="text-sm text-muted-foreground">{payment.notes || "—"}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Quick Actions */}
      <div className="flex gap-3 flex-wrap">
        <LinkButton href={`/sales/new?customerId=${customer.id}`}><Receipt className="mr-2 h-4 w-4" /> New Sale</LinkButton>
        <LinkButton href={`/payments?customerId=${customer.id}`} variant="outline"><IndianRupee className="mr-2 h-4 w-4" /> Receive Payment</LinkButton>
      </div>
    </div>
  );
}
