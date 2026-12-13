import { getCustomers } from "@/server/actions/customers";
import { formatINR, toNumber, formatPhone } from "@/lib/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AddCustomerDialog } from "@/components/customers/add-customer-dialog";
import Link from "next/link";
import { Search, Users } from "lucide-react";

export default async function CustomersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const params = await searchParams;
  const { customers, total, page, totalPages } = await getCustomers({
    search: params.search,
    page: parseInt(params.page || "1"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Customers</h1>
          <p className="text-muted-foreground">{total} customers</p>
        </div>
        <AddCustomerDialog defaultOpen={params.new === "true"} />
      </div>

      <Card>
        <CardContent className="p-4">
          <form className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input name="search" placeholder="Search by name, phone, business..." defaultValue={params.search} className="pl-9" />
            </div>
            <Button type="submit" variant="secondary">Search</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {customers.length === 0 ? (
            <div className="flex flex-col items-center py-16 text-muted-foreground gap-3">
              <Users className="h-12 w-12" />
              <p className="text-lg font-medium">No customers yet</p>
              <AddCustomerDialog triggerLabel="Add First Customer" />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead className="hidden sm:table-cell">Phone</TableHead>
                    <TableHead className="hidden md:table-cell">City</TableHead>
                    <TableHead className="text-right">Outstanding</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {customers.map((customer) => {
                    const balance = toNumber(customer.currentBalance);
                    return (
                      <TableRow key={customer.id}>
                        <TableCell>
                          <Link href={`/customers/${customer.id}`} className="hover:underline">
                            <p className="font-medium">{customer.name}</p>
                            {customer.businessName && (
                              <p className="text-xs text-muted-foreground">{customer.businessName}</p>
                            )}
                          </Link>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">{formatPhone(customer.phone)}</TableCell>
                        <TableCell className="hidden md:table-cell">{customer.city || "—"}</TableCell>
                        <TableCell className="text-right">
                          {balance > 0 ? (
                            <span className="font-medium text-orange-600">{formatINR(balance)}</span>
                          ) : (
                            <span className="text-green-600">Clear</span>
                          )}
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
          {page > 1 && <LinkButton href={`/customers?page=${page - 1}`} variant="outline" size="sm">Previous</LinkButton>}
          <span className="flex items-center text-sm text-muted-foreground px-3">Page {page} of {totalPages}</span>
          {page < totalPages && <LinkButton href={`/customers?page=${page + 1}`} variant="outline" size="sm">Next</LinkButton>}
        </div>
      )}
    </div>
  );
}
