import { notFound } from "next/navigation";
import { getProduct } from "@/server/actions/products";
import { formatINR, toNumber } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LinkButton } from "@/components/ui/link-button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Link from "next/link";
import { ArrowLeft, Edit } from "lucide-react";
import { AddStockButton } from "@/components/products/add-stock-button";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = await getProduct(id);
  if (!product) notFound();

  const totalStock = product.variants.reduce((sum, v) => sum + (v.inventory?.currentStock ?? 0), 0);
  const totalValue = product.variants.reduce(
    (sum, v) => sum + (v.inventory?.currentStock ?? 0) * toNumber(v.inventory?.averageCost), 0
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <LinkButton href="/products" variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></LinkButton>
          <div>
            <h1 className="text-2xl font-bold">{product.name}</h1>
            <p className="text-muted-foreground">{product.productCode} {product.designNumber ? `• Design ${product.designNumber}` : ""}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <AddStockButton product={product} variant="default" size="default" />
          <LinkButton href={`/products/${id}/edit`} variant="outline">
            <Edit className="mr-2 h-4 w-4" /> Edit Product
          </LinkButton>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Total Stock</p>
          <p className="text-lg font-bold">{totalStock} pairs</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Stock Value</p>
          <p className="text-lg font-bold">{formatINR(totalValue)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Purchase Price</p>
          <p className="text-lg font-bold">{formatINR(toNumber(product.purchasePrice))}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Selling Price</p>
          <p className="text-lg font-bold">{formatINR(toNumber(product.sellingPrice))}</p>
        </CardContent></Card>
      </div>

      {/* Product Info */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div><p className="text-muted-foreground">Category</p><p className="font-medium">{product.category?.name || "—"}</p></div>
            <div><p className="text-muted-foreground">Brand</p><p className="font-medium">{product.brand || "—"}</p></div>
            <div><p className="text-muted-foreground">Gender</p><p className="font-medium">{product.gender || "—"}</p></div>
            <div><p className="text-muted-foreground">Material</p><p className="font-medium">{product.material || "—"}</p></div>
            <div><p className="text-muted-foreground">GST</p><p className="font-medium">{toNumber(product.gstPercent)}%</p></div>
            <div><p className="text-muted-foreground">HSN</p><p className="font-medium">{product.hsnCode || "—"}</p></div>
            <div><p className="text-muted-foreground">MRP</p><p className="font-medium">{formatINR(toNumber(product.mrp))}</p></div>
            <div><p className="text-muted-foreground">Min Stock</p><p className="font-medium">{product.minStock}</p></div>
          </div>
        </CardContent>
      </Card>

      {/* Stock by Size */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Stock by Size</CardTitle>
          <AddStockButton product={product} variant="outline" size="sm" />
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader><TableRow>
              <TableHead>SKU</TableHead>
              <TableHead>Size</TableHead>
              <TableHead>Colour</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead className="text-right">Avg Cost</TableHead>
              <TableHead>Status</TableHead>
            </TableRow></TableHeader>
            <TableBody>
              {product.variants.map((v) => {
                const stock = v.inventory?.currentStock ?? 0;
                const status = stock <= 0 ? "OUT" : stock <= product.minStock ? "LOW" : "OK";
                return (
                  <TableRow key={v.id}>
                    <TableCell className="font-mono text-sm">{v.sku}</TableCell>
                    <TableCell className="font-medium">{v.size}</TableCell>
                    <TableCell>{v.colour}</TableCell>
                    <TableCell className="text-right font-bold">{stock}</TableCell>
                    <TableCell className="text-right">{formatINR(toNumber(v.inventory?.averageCost))}</TableCell>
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
        </CardContent>
      </Card>
    </div>
  );
}
