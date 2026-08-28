import { requireAuth } from "@/server/actions/auth";
import { prisma } from "@/lib/db";
import { formatINR, toNumber } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import {
  ShoppingCart, Package, IndianRupee, AlertTriangle,
  TrendingUp, Users, Plus, Receipt, Truck, Box, CreditCard,
} from "lucide-react";

export default async function DashboardPage() {
  const user = await requireAuth();
  const businessId = user.businessId;
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Fetch dashboard data in parallel
  const [
    todaySales,
    todayPurchases,
    todayPayments,
    totalOutstanding,
    totalProducts,
    lowStockCount,
    outOfStockCount,
    recentSales,
    recentPurchases,
    topOutstanding,
  ] = await Promise.all([
    // Today's sales total
    prisma.sale.aggregate({
      where: { businessId, saleDate: { gte: today }, status: "COMPLETED" },
      _sum: { grandTotal: true },
      _count: true,
    }),
    // Today's purchases total
    prisma.purchase.aggregate({
      where: { businessId, purchaseDate: { gte: today }, status: "COMPLETED" },
      _sum: { grandTotal: true },
      _count: true,
    }),
    // Today's payments received
    prisma.payment.aggregate({
      where: { businessId, date: { gte: today }, paymentType: "RECEIVED" },
      _sum: { amount: true },
    }),
    // Total customer outstanding
    prisma.customer.aggregate({
      where: { businessId, currentBalance: { gt: 0 } },
      _sum: { currentBalance: true },
    }),
    // Total products
    prisma.product.count({ where: { businessId, isActive: true } }),
    // Low stock (variants with stock > 0 but below threshold)
    prisma.$queryRaw<[{ count: bigint }]>`
      SELECT COUNT(*)::bigint as count FROM "Inventory" i
      JOIN "ProductVariant" pv ON pv.id = i."productVariantId"
      JOIN "Product" p ON p.id = pv."productId"
      WHERE p."businessId" = ${businessId}
      AND i."currentStock" > 0 AND i."currentStock" <= p."minStock"
    `,
    // Out of stock
    prisma.$queryRaw<[{ count: bigint }]>`
      SELECT COUNT(*)::bigint as count FROM "Inventory" i
      JOIN "ProductVariant" pv ON pv.id = i."productVariantId"
      JOIN "Product" p ON p.id = pv."productId"
      WHERE p."businessId" = ${businessId}
      AND i."currentStock" <= 0
    `,
    // Recent sales
    prisma.sale.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { customer: { select: { name: true } } },
    }),
    // Recent purchases
    prisma.purchase.findMany({
      where: { businessId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: { supplier: { select: { name: true } } },
    }),
    // Top outstanding customers
    prisma.customer.findMany({
      where: { businessId, currentBalance: { gt: 0 } },
      orderBy: { currentBalance: "desc" },
      take: 5,
      select: { id: true, name: true, businessName: true, currentBalance: true },
    }),
  ]);

  const lowStock = Number(lowStockCount[0]?.count ?? 0);
  const outOfStock = Number(outOfStockCount[0]?.count ?? 0);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">Welcome back! Here&apos;s your business overview.</p>
      </div>

      {/* Top Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <ShoppingCart className="h-4 w-4" />
              <span className="text-xs font-medium">Today&apos;s Sales</span>
            </div>
            <p className="text-lg font-bold">{formatINR(toNumber(todaySales._sum.grandTotal))}</p>
            <p className="text-xs text-muted-foreground">{todaySales._count} invoices</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Package className="h-4 w-4" />
              <span className="text-xs font-medium">Today&apos;s Purchases</span>
            </div>
            <p className="text-lg font-bold">{formatINR(toNumber(todayPurchases._sum.grandTotal))}</p>
            <p className="text-xs text-muted-foreground">{todayPurchases._count} purchases</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <IndianRupee className="h-4 w-4" />
              <span className="text-xs font-medium">Today&apos;s Collection</span>
            </div>
            <p className="text-lg font-bold">{formatINR(toNumber(todayPayments._sum.amount))}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <CreditCard className="h-4 w-4" />
              <span className="text-xs font-medium">Outstanding</span>
            </div>
            <p className="text-lg font-bold text-orange-600">{formatINR(toNumber(totalOutstanding._sum.currentBalance))}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <Box className="h-4 w-4" />
              <span className="text-xs font-medium">Products</span>
            </div>
            <p className="text-lg font-bold">{totalProducts}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-1">
              <AlertTriangle className="h-4 w-4" />
              <span className="text-xs font-medium">Low Stock</span>
            </div>
            <p className="text-lg font-bold text-yellow-600">{lowStock}</p>
            <p className="text-xs text-red-600">{outOfStock} out of stock</p>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Quick Actions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <LinkButton href="/sales/new" size="lg">
                <Receipt className="mr-2 h-5 w-5" /> New Sale
              </LinkButton>
            <LinkButton href="/purchases/new" variant="outline" size="lg">
                <Package className="mr-2 h-5 w-5" /> New Purchase
              </LinkButton>
            <LinkButton href="/customers?new=true" variant="outline" size="lg">
                <Users className="mr-2 h-5 w-5" /> Add Customer
              </LinkButton>
            <LinkButton href="/products/new" variant="outline" size="lg">
                <Plus className="mr-2 h-5 w-5" /> Add Product
              </LinkButton>
            <LinkButton href="/payments" variant="outline" size="lg">
                <IndianRupee className="mr-2 h-5 w-5" /> Receive Payment
              </LinkButton>
          </div>
        </CardContent>
      </Card>

      {/* Two Column Layout */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Sales */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Recent Sales</CardTitle>
            <LinkButton href="/sales" variant="ghost" size="sm">View all</LinkButton>
          </CardHeader>
          <CardContent>
            {recentSales.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No sales yet</p>
            ) : (
              <div className="space-y-3">
                {recentSales.map((sale) => (
                  <Link
                    key={sale.id}
                    href={`/sales/${sale.id}`}
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-accent transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium">{sale.invoiceNumber}</p>
                      <p className="text-xs text-muted-foreground">
                        {sale.customer?.name || sale.customerName || "Walk-in"}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{formatINR(toNumber(sale.grandTotal))}</p>
                      <Badge variant={
                        sale.paymentStatus === "PAID" ? "default" :
                        sale.paymentStatus === "PARTIAL" ? "secondary" : "destructive"
                      } className="text-[10px]">
                        {sale.paymentStatus}
                      </Badge>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Outstanding */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle className="text-base">Top Outstanding</CardTitle>
            <LinkButton href="/customers" variant="ghost" size="sm">View all</LinkButton>
          </CardHeader>
          <CardContent>
            {topOutstanding.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No outstanding balances</p>
            ) : (
              <div className="space-y-3">
                {topOutstanding.map((customer) => (
                  <Link
                    key={customer.id}
                    href={`/customers/${customer.id}`}
                    className="flex items-center justify-between p-2 rounded-lg hover:bg-accent transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium">{customer.name}</p>
                      {customer.businessName && (
                        <p className="text-xs text-muted-foreground">{customer.businessName}</p>
                      )}
                    </div>
                    <p className="text-sm font-bold text-orange-600">
                      {formatINR(toNumber(customer.currentBalance))}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
