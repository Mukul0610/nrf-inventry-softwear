import { Prisma } from "@/lib/generated/prisma/client";
import { requireAuth } from "@/server/actions/auth";
import { prisma } from "@/lib/db";
import { formatINR, toNumber } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Link from "next/link";
import { Search, Warehouse, Upload } from "lucide-react";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const user = await requireAuth();
  const params = await searchParams;
  const search = params.search || "";
  const page = parseInt(params.page || "1");
  const pageSize = 30;
  const skip = (page - 1) * pageSize;

  const where: Prisma.ProductVariantWhereInput = {
    isActive: true,
    product: { businessId: user.businessId, isActive: true },
  };

  if (search) {
    where.OR = [
      { sku: { contains: search, mode: "insensitive" } },
      { product: { name: { contains: search, mode: "insensitive" } } },
      { product: { productCode: { contains: search, mode: "insensitive" } } },
    ];
  }

  const [variants, total] = await Promise.all([
    prisma.productVariant.findMany({
      where,
      include: {
        product: { select: { name: true, productCode: true, designNumber: true, minStock: true } },
        inventory: true,
      },
      orderBy: [{ product: { name: "asc" } }, { size: "asc" }],
      skip,
      take: pageSize,
    }),
    prisma.productVariant.count({ where }),
  ]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Inventory</h1>
          <p className="text-muted-foreground">{total} variants</p>
        </div>
        <LinkButton href="/inventory/opening-stock" variant="outline"><Upload className="mr-2 h-4 w-4" /> Opening Stock</LinkButton>
      </div>

      <Card>
        <CardContent className="p-4">
          <form className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input name="search" placeholder="Search by product, SKU..." defaultValue={search} className="pl-9" />
            </div>
            <Button type="submit" variant="secondary">Search</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {variants.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-muted-foreground">
              <Warehouse className="h-12 w-12 mb-3" />
              <p className="text-lg font-medium">No inventory data</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead className="hidden md:table-cell">Colour</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="text-right hidden sm:table-cell">Avg Cost</TableHead>
                    <TableHead className="text-right hidden lg:table-cell">Value</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {variants.map((v) => {
                    const stock = v.inventory?.currentStock ?? 0;
                    const avgCost = toNumber(v.inventory?.averageCost);
                    const value = stock * avgCost;
                    const minStock = v.product.minStock;
                    const status = stock <= 0 ? "OUT" : stock <= minStock ? "LOW" : "OK";

                    return (
                      <TableRow key={v.id}>
                        <TableCell>
                          <p className="font-medium text-sm">{v.product.name}</p>
                          <p className="text-xs text-muted-foreground">{v.product.productCode}</p>
                        </TableCell>
                        <TableCell className="text-sm font-mono">{v.sku}</TableCell>
                        <TableCell className="font-medium">{v.size}</TableCell>
                        <TableCell className="hidden md:table-cell">{v.colour}</TableCell>
                        <TableCell className="text-right font-bold">{stock}</TableCell>
                        <TableCell className="text-right hidden sm:table-cell">{formatINR(avgCost)}</TableCell>
                        <TableCell className="text-right hidden lg:table-cell">{formatINR(value)}</TableCell>
                        <TableCell>
                          <Badge variant={status === "OK" ? "default" : status === "LOW" ? "secondary" : "destructive"}>
                            {status === "OK" ? "In Stock" : status === "LOW" ? "Low" : "Out"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {page > 1 && <LinkButton href={`/inventory?page=${page - 1}&search=${search}`} variant="outline" size="sm">Previous</LinkButton>}
          <span className="flex items-center text-sm text-muted-foreground px-3">Page {page} of {totalPages}</span>
          {page < totalPages && <LinkButton href={`/inventory?page=${page + 1}&search=${search}`} variant="outline" size="sm">Next</LinkButton>}
        </div>
      )}
    </div>
  );
}
