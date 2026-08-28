import { Plus, Search, Package, Edit } from "lucide-react";
import Link from "next/link";
import { LinkButton } from "@/components/ui/link-button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatINR, toNumber } from "@/lib/format";
import { getProducts, getCategories } from "@/server/actions/products";
import { AddStockButton } from "@/components/products/add-stock-button";

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const [{ products, total, page, totalPages }, categories] = await Promise.all([
    getProducts({
      search: params.search,
      categoryId: params.categoryId,
      page: parseInt(params.page || "1"),
    }),
    getCategories(),
  ]);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Products</h1>
          <p className="text-muted-foreground">{total} products</p>
        </div>
        <LinkButton href="/products/new">
            <Plus className="mr-2 h-4 w-4" /> Add Product
          </LinkButton>
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="p-4">
          <form className="flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                name="search"
                placeholder="Search products, SKU, design..."
                defaultValue={params.search}
                className="pl-9"
              />
            </div>
            <select
              name="categoryId"
              defaultValue={params.categoryId || ""}
              className="border rounded-md px-3 py-2 text-sm bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
            <Button type="submit" variant="secondary">Filter</Button>
          </form>
        </CardContent>
      </Card>

      {/* Products Table */}
      <Card>
        <CardContent className="p-0">
          {products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <Package className="h-12 w-12 mb-3" />
              <p className="text-lg font-medium">No products found</p>
              <p className="text-sm">Add your first product to get started.</p>
              <LinkButton href="/products/new" className="mt-4">Add Product</LinkButton>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead className="hidden md:table-cell">Category</TableHead>
                    <TableHead className="hidden lg:table-cell">Sizes</TableHead>
                    <TableHead className="text-right">Stock</TableHead>
                    <TableHead className="text-right hidden sm:table-cell">Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => {
                    const totalStock = product.variants.reduce(
                      (sum, v) => sum + (v.inventory?.currentStock ?? 0), 0
                    );
                    const minStock = product.minStock;
                    const stockStatus = totalStock <= 0 ? "OUT" : totalStock <= minStock ? "LOW" : "OK";

                    return (
                      <TableRow key={product.id}>
                        <TableCell>
                          <Link href={`/products/${product.id}`} className="hover:underline">
                            <div>
                              <p className="font-medium">{product.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {product.productCode} {product.designNumber ? `• Design ${product.designNumber}` : ""}
                              </p>
                            </div>
                          </Link>
                        </TableCell>
                        <TableCell className="hidden md:table-cell">
                          {product.category?.name || "—"}
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <div className="flex gap-1 flex-wrap">
                            {product.variants.slice(0, 6).map((v) => (
                              <Badge key={v.id} variant="outline" className="text-xs">
                                {v.size}
                              </Badge>
                            ))}
                            {product.variants.length > 6 && (
                              <Badge variant="outline" className="text-xs">
                                +{product.variants.length - 6}
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {totalStock}
                        </TableCell>
                        <TableCell className="text-right hidden sm:table-cell">
                          {formatINR(toNumber(product.sellingPrice))}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={stockStatus === "OK" ? "default" : stockStatus === "LOW" ? "secondary" : "destructive"}
                          >
                            {stockStatus === "OK" ? "In Stock" : stockStatus === "LOW" ? "Low Stock" : "Out"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <AddStockButton product={product} />
                            <LinkButton href={`/products/${product.id}/edit`} variant="outline" size="sm">
                              <Edit className="h-4 w-4 mr-1" /> Edit
                            </LinkButton>
                          </div>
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

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center gap-2">
          {page > 1 && (
            <LinkButton href={`/products?page=${page - 1}&search=${params.search || ""}`} variant="outline" size="sm">Previous</LinkButton>
          )}
          <span className="flex items-center text-sm text-muted-foreground px-3">
            Page {page} of {totalPages}
          </span>
          {page < totalPages && (
            <LinkButton href={`/products?page=${page + 1}&search=${params.search || ""}`} variant="outline" size="sm">Next</LinkButton>
          )}
        </div>
      )}
    </div>
  );
}
