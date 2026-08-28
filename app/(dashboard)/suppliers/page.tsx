import { getSuppliers } from "@/server/actions/suppliers";
import { formatINR, toNumber, formatPhone } from "@/lib/format";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Link from "next/link";
import { Search, Plus, Truck } from "lucide-react";

export default async function SuppliersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const { suppliers, total, page, totalPages } = await getSuppliers({
    search: params.search,
    page: parseInt(params.page || "1"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold">Suppliers</h1><p className="text-muted-foreground">{total} suppliers</p></div>
        <LinkButton href="/suppliers?new=true"><Plus className="mr-2 h-4 w-4" /> Add Supplier</LinkButton>
      </div>
      <Card><CardContent className="p-4">
        <form className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input name="search" placeholder="Search suppliers..." defaultValue={params.search} className="pl-9" />
          </div>
          <Button type="submit" variant="secondary">Search</Button>
        </form>
      </CardContent></Card>
      <Card><CardContent className="p-0">
        {suppliers.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-muted-foreground">
            <Truck className="h-12 w-12 mb-3" /><p className="text-lg font-medium">No suppliers yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader><TableRow>
                <TableHead>Supplier</TableHead>
                <TableHead className="hidden sm:table-cell">Phone</TableHead>
                <TableHead className="hidden md:table-cell">City</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {suppliers.map((s) => (
                  <TableRow key={s.id}>
                    <TableCell>
                      <Link href={`/suppliers/${s.id}`} className="hover:underline">
                        <p className="font-medium">{s.name}</p>
                        {s.businessName && <p className="text-xs text-muted-foreground">{s.businessName}</p>}
                      </Link>
                    </TableCell>
                    <TableCell className="hidden sm:table-cell">{formatPhone(s.phone)}</TableCell>
                    <TableCell className="hidden md:table-cell">{s.city || "—"}</TableCell>
                    <TableCell className="text-right font-medium">{formatINR(toNumber(s.currentBalance))}</TableCell>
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
