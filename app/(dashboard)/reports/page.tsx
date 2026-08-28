import { requireAuth } from "@/server/actions/auth";
import { prisma } from "@/lib/db";
import { formatINR, toNumber } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export default async function ReportsPage() {
  const user = await requireAuth();
  const businessId = user.businessId;

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - 7);

  const [
    monthlySales,
    weeklySales,
    topProducts,
    topCustomers,
    stockSummary,
  ] = await Promise.all([
    prisma.sale.aggregate({
      where: { businessId, saleDate: { gte: startOfMonth }, status: "COMPLETED" },
      _sum: { grandTotal: true, paidAmount: true },
      _count: true,
    }),
    prisma.sale.aggregate({
      where: { businessId, saleDate: { gte: startOfWeek }, status: "COMPLETED" },
      _sum: { grandTotal: true },
      _count: true,
    }),
    prisma.$queryRaw<Array<{ product_name: string; total_qty: number; total_amount: unknown }>>`
      SELECT si."productName" as product_name, SUM(si.quantity)::int as total_qty, SUM(si.total) as total_amount
      FROM "SaleItem" si
      JOIN "Sale" s ON s.id = si."saleId"
      WHERE s."businessId" = ${businessId} AND s.status = 'COMPLETED' AND s."saleDate" >= ${startOfMonth}
      GROUP BY si."productName"
      ORDER BY total_qty DESC
      LIMIT 10
    `,
    prisma.customer.findMany({
      where: { businessId, currentBalance: { gt: 0 } },
      orderBy: { currentBalance: "desc" },
      take: 10,
      select: { name: true, businessName: true, currentBalance: true },
    }),
    prisma.$queryRaw<[{ total_stock: number; total_value: unknown; low_count: number; out_count: number }]>`
      SELECT 
        COALESCE(SUM(i."currentStock"), 0)::int as total_stock,
        COALESCE(SUM(i."currentStock" * i."averageCost"), 0) as total_value,
        COUNT(CASE WHEN i."currentStock" > 0 AND i."currentStock" <= p."minStock" THEN 1 END)::int as low_count,
        COUNT(CASE WHEN i."currentStock" <= 0 THEN 1 END)::int as out_count
      FROM "Inventory" i
      JOIN "ProductVariant" pv ON pv.id = i."productVariantId"
      JOIN "Product" p ON p.id = pv."productId"
      WHERE p."businessId" = ${businessId}
    `,
  ]);

  const stock = stockSummary[0];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Reports</h1>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">This Month Sales</p>
          <p className="text-lg font-bold">{formatINR(toNumber(monthlySales._sum.grandTotal))}</p>
          <p className="text-xs text-muted-foreground">{monthlySales._count} invoices</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Last 7 Days</p>
          <p className="text-lg font-bold">{formatINR(toNumber(weeklySales._sum.grandTotal))}</p>
          <p className="text-xs text-muted-foreground">{weeklySales._count} invoices</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Total Stock</p>
          <p className="text-lg font-bold">{Number(stock?.total_stock ?? 0)} pairs</p>
          <p className="text-xs text-muted-foreground">Value: {formatINR(toNumber(stock?.total_value))}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Stock Alerts</p>
          <p className="text-lg font-bold text-yellow-600">{Number(stock?.low_count ?? 0)} low</p>
          <p className="text-xs text-red-600">{Number(stock?.out_count ?? 0)} out of stock</p>
        </CardContent></Card>
      </div>

      <Tabs defaultValue="products">
        <TabsList>
          <TabsTrigger value="products">Top Products</TabsTrigger>
          <TabsTrigger value="outstanding">Outstanding</TabsTrigger>
        </TabsList>

        <TabsContent value="products" className="mt-4">
          <Card><CardContent className="p-0">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Product</TableHead>
                <TableHead className="text-right">Qty Sold</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {topProducts.map((p, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-medium">{p.product_name}</TableCell>
                    <TableCell className="text-right">{Number(p.total_qty)}</TableCell>
                    <TableCell className="text-right">{formatINR(toNumber(p.total_amount))}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="outstanding" className="mt-4">
          <Card><CardContent className="p-0">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Customer</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {topCustomers.map((c, i) => (
                  <TableRow key={i}>
                    <TableCell>
                      <p className="font-medium">{c.name}</p>
                      {c.businessName && <p className="text-xs text-muted-foreground">{c.businessName}</p>}
                    </TableCell>
                    <TableCell className="text-right font-medium text-orange-600">
                      {formatINR(toNumber(c.currentBalance))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent></Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
