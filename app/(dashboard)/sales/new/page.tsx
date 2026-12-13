"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Search, Plus, Trash2, ShoppingCart, User, FileSpreadsheet, Check } from "lucide-react";
import { searchProducts } from "@/server/actions/products";
import { searchCustomers, getCustomerBasic } from "@/server/actions/customers";
import { createSaleAction } from "@/server/actions/sales";
import { calculateLineItem, calculateInvoiceTotals } from "@/lib/calculations/invoice";
import { formatINR, formatDate, formatDay, numberToIndianWords } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/constants";
import { toast } from "sonner";

interface CustomerResult {
  id: string;
  name: string;
  businessName: string | null;
  phone: string | null;
}

interface ProductVariant {
  id: string;
  sku: string;
  size: string;
  colour: string;
  sellingPrice: unknown;
  inventory: { currentStock: number } | null;
}

interface ProductResult {
  id: string;
  name: string;
  productCode: string | null;
  designNumber: string | null;
  sellingPrice: unknown;
  gstPercent: unknown;
  category: { name: string } | null;
  variants: ProductVariant[];
}

interface SheetRow {
  id: string;
  productId: string;
  productVariantId: string;
  productName: string;
  sku: string;
  size: string; // Editable string e.g. "5-8"
  colour: string;
  sellingPrice: number | "";
  quantity: number | "";
  discountPercent: number;
  gstPercent: number;
  availableStock: number;
}

function extractSizeRange(variants: ProductVariant[]): string {
  if (!variants || variants.length === 0) return "";
  
  const numbers: number[] = [];
  variants.forEach((v) => {
    const matched = v.size.match(/\d+/);
    if (matched) {
      const num = parseInt(matched[0], 10);
      if (!isNaN(num)) numbers.push(num);
    }
  });

  if (numbers.length > 0) {
    const min = Math.min(...numbers);
    const max = Math.max(...numbers);
    if (min === max) return `${min}`;
    return `${min}-${max}`;
  }

  if (variants.length === 1) return variants[0].size;
  return `${variants[0].size}-${variants[variants.length - 1].size}`;
}

function createEmptyRow(index: number): SheetRow {
  return {
    id: `row-${Date.now()}-${index}-${Math.random()}`,
    productId: "",
    productVariantId: "",
    productName: "",
    sku: "",
    size: "",
    colour: "Default",
    sellingPrice: "",
    quantity: "",
    discountPercent: 0,
    gstPercent: 0,
    availableStock: 0,
  };
}

type BillPaymentType = "CASH" | "DEBIT" | "PARTIAL_CASH";

export default function NewSalePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(false);

  // Customer state
  const [customerQuery, setCustomerQuery] = useState("");
  const [customerResults, setCustomerResults] = useState<CustomerResult[]>([]);
  const [selectedCustomer, setSelectedCustomer] = useState<CustomerResult | null>(null);
  const [isWalkIn, setIsWalkIn] = useState(false);
  const [walkInName, setWalkInName] = useState("");

  // Products cache for dropdowns
  const [allProducts, setAllProducts] = useState<ProductResult[]>([]);

  // Sheet table rows (default 5 empty rows)
  const [sheetRows, setSheetRows] = useState<SheetRow[]>(() =>
    Array.from({ length: 5 }, (_, i) => createEmptyRow(i))
  );

  // Bill payment state
  const [logisticRent, setLogisticRent] = useState("");
  const [paymentType, setPaymentType] = useState<BillPaymentType>("CASH");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paidAmount, setPaidAmount] = useState("");
  const [gstType] = useState<"INCLUSIVE" | "EXCLUSIVE">("EXCLUSIVE");

  // Pre-select customer if customerId is in URL (e.g. from Customer Detail page)
  useEffect(() => {
    const customerIdParam = searchParams.get("customerId");
    if (!customerIdParam) return;
    getCustomerBasic(customerIdParam)
      .then((c) => {
        if (c) {
          setSelectedCustomer(c);
          setIsWalkIn(false);
        }
      })
      .catch((err) => console.error("Failed to pre-select customer:", err));
  }, [searchParams]);

  // Load initial product list
  useEffect(() => {
    async function loadProducts() {
      try {
        const results = await searchProducts("");
        setAllProducts(results as unknown as ProductResult[]);
      } catch (err) {
        console.error("Failed to load products:", err);
      }
    }
    loadProducts();
  }, []);

  // Debounced customer search
  useEffect(() => {
    if (!customerQuery || customerQuery.length < 2 || selectedCustomer) return;
    const timer = setTimeout(async () => {
      const results = await searchCustomers(customerQuery);
      setCustomerResults(results as unknown as CustomerResult[]);
    }, 300);
    return () => clearTimeout(timer);
  }, [customerQuery, selectedCustomer]);

  function selectCustomer(customer: CustomerResult) {
    setSelectedCustomer(customer);
    setCustomerQuery("");
    setCustomerResults([]);
    setIsWalkIn(false);
  }

  // Row updates
  function updateRowProduct(rowIndex: number, product: ProductResult) {
    const firstVariant = product.variants[0];
    const sizeRange = extractSizeRange(product.variants);
    const defaultPrice = Number(product.sellingPrice) || (firstVariant ? Number(firstVariant.sellingPrice) : 0);
    const defaultGst = 0;

    setSheetRows((prev) => {
      const newRows = [...prev];
      const currentQty = newRows[rowIndex].quantity;
      newRows[rowIndex] = {
        ...newRows[rowIndex],
        productId: product.id,
        productVariantId: firstVariant?.id || "",
        productName: product.name,
        sku: firstVariant?.sku || product.productCode || "SKU-PROD",
        size: sizeRange,
        colour: firstVariant?.colour || "Default",
        sellingPrice: defaultPrice,
        quantity: currentQty || 1,
        gstPercent: defaultGst,
        availableStock: firstVariant?.inventory?.currentStock ?? 0,
      };

      // Auto add new row if last row filled
      if (rowIndex === newRows.length - 1) {
        newRows.push(createEmptyRow(newRows.length));
      }
      return newRows;
    });
  }

  function updateRowCustomName(rowIndex: number, customName: string) {
    setSheetRows((prev) => {
      const newRows = [...prev];
      const existing = newRows[rowIndex];
      newRows[rowIndex] = {
        ...existing,
        productId: "",
        productVariantId: "",
        productName: customName,
        sku: customName.trim() ? "CUSTOM" : "",
        quantity: customName.trim() ? (existing.quantity || 1) : existing.quantity,
      };

      if (customName.trim() && rowIndex === newRows.length - 1) {
        newRows.push(createEmptyRow(newRows.length));
      }
      return newRows;
    });
  }

  function updateRowField<K extends keyof SheetRow>(rowIndex: number, field: K, value: SheetRow[K]) {
    setSheetRows((prev) => {
      const newRows = [...prev];
      newRows[rowIndex] = {
        ...newRows[rowIndex],
        [field]: value,
      };
      return newRows;
    });
  }

  function removeRow(rowIndex: number) {
    setSheetRows((prev) => {
      if (prev.length <= 1) {
        return [createEmptyRow(0)];
      }
      return prev.filter((_, i) => i !== rowIndex);
    });
  }

  function addRow() {
    setSheetRows((prev) => [...prev, createEmptyRow(prev.length)]);
  }

  // Active items calculation for invoice totals
  const activeItems = sheetRows.filter(
    (row) => row.productName.trim() !== "" && Number(row.quantity) > 0
  );

  const calculatedItems = activeItems.map((item) => {
    const qty = Number(item.quantity) || 0;
    const rate = Number(item.sellingPrice) || 0;
    return {
      ...item,
      calc: calculateLineItem(qty, rate, item.discountPercent, item.gstPercent, gstType),
    };
  });

  const logisticRentNum = Math.max(0, parseFloat(logisticRent) || 0);

  const totals = calculateInvoiceTotals(
    calculatedItems.map((i) => i.calc),
    "",
    null,
    0,
    gstType,
    logisticRentNum
  );

  const paid =
    paymentType === "CASH"
      ? totals.grandTotal
      : paymentType === "DEBIT"
        ? 0
        : Math.min(totals.grandTotal, Math.max(0, parseFloat(paidAmount) || 0));
  const balance = Math.max(0, totals.grandTotal - paid);
  const totalPairs = activeItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);

  async function handleSubmit() {
    if (activeItems.length === 0) {
      toast.error("Please add at least one product entry in the sheet");
      return;
    }
    if (!selectedCustomer && !isWalkIn) {
      toast.error("Please select a Customer or choose Walk-in Customer");
      return;
    }
    if (paymentType === "PARTIAL_CASH" && (paid <= 0 || paid >= totals.grandTotal)) {
      toast.error("For Partial Cash, enter an amount greater than 0 and less than Grand Total");
      return;
    }

    const effectivePaymentMethod =
      paymentType === "DEBIT" ? "CREDIT" : paymentMethod === "CREDIT" ? "CASH" : paymentMethod;

    setLoading(true);
    try {
      const result = await createSaleAction({
        customerId: selectedCustomer?.id || null,
        customerName: isWalkIn ? (walkInName.trim() || "Walk-in Customer") : selectedCustomer?.name,
        items: activeItems.map((item) => ({
          productVariantId: item.productVariantId || null,
          productName: item.productName.trim(),
          sku: item.sku || "CUSTOM",
          size: item.size.trim() || "-",
          colour: item.colour || "Default",
          quantity: Number(item.quantity) || 1,
          rate: Number(item.sellingPrice) || 0,
          discountPercent: Number(item.discountPercent) || 0,
          gstPercent: 0,
        })),
        logisticRent: logisticRentNum,
        paidAmount: paid,
        paymentMethod: effectivePaymentMethod,
        gstType,
      });

      if (result.success) {
        toast.success(`Invoice ${result.sale?.invoiceNumber} created successfully!`);
        router.push(`/sales/${result.sale?.id}`);
      } else {
        toast.error(result.error || "Failed to create sale");
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create sale");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto pb-10">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-6 w-6 text-primary" />
          <div>
            <h1 className="text-2xl font-bold tracking-tight">New Sale (Billing Sheet)</h1>
            <p className="text-xs text-muted-foreground">
              {formatDate(new Date())} • {formatDay(new Date())}
            </p>
          </div>
        </div>
        {activeItems.length > 0 && (
          <div className="flex items-center gap-3 bg-muted/50 px-3 py-1.5 rounded-lg border text-xs">
            <span>Items: <strong className="text-foreground">{activeItems.length}</strong></span>
            <span>Total Qty: <strong className="text-foreground">{totalPairs} pairs</strong></span>
            <span>Total Amount: <strong className="text-primary">{formatINR(totals.grandTotal)}</strong></span>
          </div>
        )}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr,340px]">
        {/* Main Sheet Grid */}
        <div className="space-y-4">
          {/* Customer Selection Card */}
          <Card className="shadow-sm">
            <CardContent className="p-3">
              <div className="flex items-center gap-2 mb-2">
                <User className="h-4 w-4 text-primary" />
                <Label className="font-semibold text-xs uppercase tracking-wider text-muted-foreground">
                  Customer Details
                </Label>
              </div>
              {selectedCustomer ? (
                <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-lg p-2.5">
                  <div>
                    <p className="font-semibold text-sm">{selectedCustomer.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedCustomer.businessName} {selectedCustomer.phone ? `• ${selectedCustomer.phone}` : ""}
                    </p>
                  </div>
                  <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => setSelectedCustomer(null)}>
                    Change Customer
                  </Button>
                </div>
              ) : isWalkIn ? (
                <div className="flex items-center justify-between gap-2 flex-wrap bg-secondary/50 border rounded-lg p-2.5">
                  <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                    <Input
                      type="text"
                      placeholder="Customer Name (optional, default: Walk-in Customer)"
                      value={walkInName}
                      onChange={(e) => setWalkInName(e.target.value)}
                      className="h-8 text-xs bg-background"
                    />
                    <Badge variant="outline" className="text-[10px] shrink-0">Counter Sale</Badge>
                  </div>
                  <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => { setIsWalkIn(false); setWalkInName(""); }}>
                    Change
                  </Button>
                </div>
              ) : (
                <div className="flex gap-2 flex-wrap items-center">
                  <div className="relative flex-1 min-w-[240px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                    <Input
                      placeholder="Search customer by name, phone, business..."
                      value={customerQuery}
                      onChange={(e) => setCustomerQuery(e.target.value)}
                      className="pl-8 h-9 text-xs"
                    />
                    {customerResults.length > 0 && (
                      <div className="absolute z-20 left-0 right-0 top-full mt-1 bg-popover border rounded-md shadow-md divide-y max-h-48 overflow-y-auto">
                        {customerResults.map((c) => (
                          <button
                            key={c.id}
                            className="w-full text-left px-3 py-2 hover:bg-accent text-xs transition-colors"
                            onClick={() => selectCustomer(c)}
                          >
                            <p className="font-medium">{c.name}</p>
                            <p className="text-[11px] text-muted-foreground">{c.businessName} {c.phone ? `• ${c.phone}` : ""}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                  <Button variant="secondary" size="sm" className="h-9 text-xs" onClick={() => setIsWalkIn(true)}>
                    Walk-in Customer
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Interactive Entry Sheet Table */}
          <Card className="shadow-sm overflow-hidden border">
            <CardHeader className="p-3 bg-muted/30 border-b flex flex-row items-center justify-between">
              <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Product Entry Sheet
              </CardTitle>
              <span className="text-[11px] text-muted-foreground">
                Select from dropdown or type any custom product name • Fully editable
              </span>
            </CardHeader>
            <CardContent className="p-0 overflow-x-auto">
              <Table className="w-full text-xs">
                <TableHeader className="bg-muted/50">
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="w-10 text-center font-bold">#</TableHead>
                    <TableHead className="min-w-[240px] font-bold">Product Name (Live Search)</TableHead>
                    <TableHead className="w-32 font-bold">Size / Range</TableHead>
                    <TableHead className="w-32 text-right font-bold">Selling Price (₹)</TableHead>
                    <TableHead className="w-28 text-center font-bold">Quantity</TableHead>
                    <TableHead className="w-36 text-right font-bold">Total Price (₹)</TableHead>
                    <TableHead className="w-12 text-center"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sheetRows.map((row, idx) => {
                    const price = Number(row.sellingPrice) || 0;
                    const qty = Number(row.quantity) || 0;
                    const lineTotal = price * qty;

                    return (
                      <TableRow key={row.id} className="hover:bg-muted/30 transition-colors">
                        {/* Row Index */}
                        <TableCell className="text-center font-semibold text-muted-foreground">
                          {idx + 1}
                        </TableCell>

                        {/* Product Live Select Dropdown Cell */}
                        <TableCell className="p-1">
                          <ProductSelectCell
                            value={row.productName}
                            isCustom={!row.productVariantId && row.productName.trim() !== ""}
                            allProducts={allProducts}
                            onSelectProduct={(product) => updateRowProduct(idx, product)}
                            onCustomChange={(text) => updateRowCustomName(idx, text)}
                            onClear={() => {
                              updateRowField(idx, "productName", "");
                              updateRowField(idx, "productId", "");
                              updateRowField(idx, "productVariantId", "");
                              updateRowField(idx, "sku", "");
                              updateRowField(idx, "size", "");
                              updateRowField(idx, "sellingPrice", "");
                            }}
                          />
                        </TableCell>

                        {/* Size Range Cell (Auto range e.g. 5-8, fully editable) */}
                        <TableCell className="p-1">
                          <Input
                            type="text"
                            placeholder="e.g. 5-8"
                            value={row.size}
                            onChange={(e) => updateRowField(idx, "size", e.target.value)}
                            className="h-8 text-xs font-semibold text-center uppercase"
                          />
                        </TableCell>

                        {/* Selling Price Cell (Editable) */}
                        <TableCell className="p-1">
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            placeholder="0.00"
                            value={row.sellingPrice}
                            onChange={(e) =>
                              updateRowField(idx, "sellingPrice", e.target.value === "" ? "" : parseFloat(e.target.value) || 0)
                            }
                            className="h-8 text-xs text-right font-mono"
                          />
                        </TableCell>

                        {/* Quantity Cell (Editable) */}
                        <TableCell className="p-1">
                          <Input
                            type="number"
                            min="1"
                            placeholder="1"
                            value={row.quantity}
                            onChange={(e) =>
                              updateRowField(idx, "quantity", e.target.value === "" ? "" : parseInt(e.target.value, 10) || 0)
                            }
                            className="h-8 text-xs text-center font-bold"
                          />
                        </TableCell>

                        {/* Total Price Cell (Auto Calculated) */}
                        <TableCell className="text-right font-bold text-sm px-3 font-mono text-foreground">
                          {lineTotal > 0 ? formatINR(lineTotal) : "₹0.00"}
                        </TableCell>

                        {/* Actions Cell */}
                        <TableCell className="text-center p-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => removeRow(idx)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
            <div className="p-2.5 bg-muted/20 border-t flex justify-between items-center">
              <Button type="button" variant="outline" size="sm" className="h-8 text-xs gap-1.5" onClick={addRow}>
                <Plus className="h-3.5 w-3.5" /> Add New Row
              </Button>
              <span className="text-[11px] text-muted-foreground">
                Showing {sheetRows.length} sheet rows ({activeItems.length} active)
              </span>
            </div>
          </Card>
        </div>

        {/* Right Sidebar: Bill Summary & Payment */}
        <div className="space-y-4">
          <Card className="sticky top-4 shadow-sm border">
            <CardHeader className="p-4 border-b bg-muted/30">
              <CardTitle className="text-sm font-bold flex items-center justify-between">
                <span>Bill Summary</span>
                <Badge variant="secondary" className="text-[10px]">{activeItems.length} items</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3">
              <div className="space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-semibold">{formatINR(totals.subtotal)}</span>
                </div>
                {totals.totalDiscount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>-{formatINR(totals.totalDiscount)}</span>
                  </div>
                )}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <Label htmlFor="logistic-rent" className="text-xs text-muted-foreground shrink-0">
                    Logistic Rent (₹)
                  </Label>
                  <Input
                    id="logistic-rent"
                    type="number"
                    min={0}
                    step="0.01"
                    value={logisticRent}
                    onChange={(e) => setLogisticRent(e.target.value)}
                    placeholder="0.00"
                    className="h-7 w-28 text-xs text-right font-mono"
                  />
                </div>
                {totals.roundOff !== 0 && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Round Off</span>
                    <span>{formatINR(totals.roundOff)}</span>
                  </div>
                )}
                <Separator className="my-1" />
                <div className="flex justify-between text-base font-bold text-foreground pt-1">
                  <span>Grand Total</span>
                  <span className="text-primary">{formatINR(totals.grandTotal)}</span>
                </div>
                {totals.grandTotal > 0 && (
                  <p className="text-[11px] text-muted-foreground italic leading-snug">
                    {numberToIndianWords(totals.grandTotal)}
                  </p>
                )}
              </div>

              <Separator />

              {/* Payment Section */}
              <div className="space-y-3 pt-1">
                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">Payment Type</Label>
                  <div className="grid grid-cols-3 gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant={paymentType === "CASH" ? "default" : "outline"}
                      className="h-8 text-xs px-2"
                      onClick={() => {
                        setPaymentType("CASH");
                        if (paymentMethod === "CREDIT") setPaymentMethod("CASH");
                      }}
                    >
                      Cash
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={paymentType === "DEBIT" ? "default" : "outline"}
                      className="h-8 text-xs px-2"
                      onClick={() => {
                        setPaymentType("DEBIT");
                        setPaidAmount("");
                      }}
                    >
                      Debit
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={paymentType === "PARTIAL_CASH" ? "default" : "outline"}
                      className="h-8 text-xs px-2"
                      onClick={() => {
                        setPaymentType("PARTIAL_CASH");
                        if (paymentMethod === "CREDIT") setPaymentMethod("CASH");
                      }}
                    >
                      Partial Cash
                    </Button>
                  </div>
                </div>

                {paymentType !== "DEBIT" && (
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Payment Mode</Label>
                    <select
                      value={paymentMethod === "CREDIT" ? "CASH" : paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                      className="w-full border rounded-md px-3 py-1.5 text-xs bg-background"
                    >
                      {PAYMENT_METHODS.filter((m) => m.value !== "CREDIT").map((m) => (
                        <option key={m.value} value={m.value}>{m.label}</option>
                      ))}
                    </select>
                  </div>
                )}

                {paymentType === "PARTIAL_CASH" && (
                  <div className="space-y-1">
                    <Label className="text-xs font-semibold">Cash Paid Now (₹)</Label>
                    <Input
                      type="number"
                      min={0}
                      max={totals.grandTotal}
                      step="0.01"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value)}
                      placeholder="Enter cash amount received"
                      className="h-8 text-xs font-mono"
                    />
                  </div>
                )}

                {paymentType === "CASH" && totals.grandTotal > 0 && (
                  <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-2.5">
                    <p className="text-xs text-green-700 dark:text-green-400">
                      Full Payment: <strong className="font-bold">{formatINR(totals.grandTotal)}</strong>
                    </p>
                  </div>
                )}

                {balance > 0 && (
                  <div className="bg-orange-500/10 border border-orange-500/20 rounded-lg p-2.5 space-y-0.5">
                    {paymentType === "PARTIAL_CASH" && paid > 0 && (
                      <p className="text-xs text-green-700 dark:text-green-400">
                        Cash Paid: <strong className="font-bold">{formatINR(paid)}</strong>
                      </p>
                    )}
                    <p className="text-xs text-orange-700 dark:text-orange-400">
                      Debit / Balance Due: <strong className="font-bold">{formatINR(balance)}</strong>
                    </p>
                  </div>
                )}

                <Button
                  onClick={handleSubmit}
                  disabled={loading || activeItems.length === 0}
                  className="w-full h-10 text-sm font-semibold mt-2"
                  size="lg"
                >
                  {loading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <ShoppingCart className="mr-2 h-4 w-4" />
                  )}
                  Generate Invoice — {formatINR(totals.grandTotal)}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// ─── Live Product Select Cell Component ─────────────────────

interface ProductSelectCellProps {
  value: string;
  isCustom: boolean;
  allProducts: ProductResult[];
  onSelectProduct: (product: ProductResult) => void;
  onCustomChange: (name: string) => void;
  onClear: () => void;
}

function ProductSelectCell({
  value,
  isCustom,
  allProducts,
  onSelectProduct,
  onCustomChange,
  onClear,
}: ProductSelectCellProps) {
  const [open, setOpen] = useState(false);
  const [prevValue, setPrevValue] = useState(value);
  const [searchTerm, setSearchTerm] = useState(value);
  const wrapperRef = useRef<HTMLDivElement>(null);

  if (prevValue !== value) {
    setPrevValue(value);
    setSearchTerm(value);
  }

  const filteredProducts = (!searchTerm || searchTerm.trim() === "")
    ? allProducts.slice(0, 30)
    : allProducts.filter((p) => {
        const q = searchTerm.toLowerCase().trim();
        return (
          p.name.toLowerCase().includes(q) ||
          (p.productCode && p.productCode.toLowerCase().includes(q)) ||
          (p.designNumber && p.designNumber.toLowerCase().includes(q))
        );
      }).slice(0, 30);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={wrapperRef} className="relative w-full">
      <div className="relative flex items-center">
        <Input
          type="text"
          placeholder="Select or type custom product..."
          value={searchTerm}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            const val = e.target.value;
            setSearchTerm(val);
            setOpen(true);
            if (val === "") {
              onClear();
            } else {
              onCustomChange(val);
            }
          }}
          className="h-8 text-xs font-medium pr-14"
        />
        {isCustom && (
          <span className="absolute right-6 text-[10px] bg-amber-100 text-amber-800 px-1 py-0.5 rounded font-medium pointer-events-none">
            Custom
          </span>
        )}
        {value && (
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              onClear();
            }}
            className="absolute right-2 text-muted-foreground hover:text-foreground text-xs"
          >
            ✕
          </button>
        )}
      </div>

      {open && (
        <div className="absolute z-30 left-0 right-0 top-full mt-1 bg-popover border rounded-md shadow-lg max-h-56 overflow-y-auto divide-y">
          {searchTerm.trim() !== "" && (
            <button
              type="button"
              className="w-full text-left px-3 py-2 text-xs hover:bg-accent bg-amber-50/60 flex items-center justify-between transition-colors"
              onClick={() => {
                onCustomChange(searchTerm.trim());
                setOpen(false);
              }}
            >
              <span className="font-medium text-foreground">
                Use custom item: <strong>&ldquo;{searchTerm.trim()}&rdquo;</strong>
              </span>
              <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                Not in DB
              </span>
            </button>
          )}
          {filteredProducts.length === 0 ? (
            <p className="p-2.5 text-xs text-muted-foreground text-center">
              No matching DB products — keep typing to bill as custom item
            </p>
          ) : (
            filteredProducts.map((p) => {
              const sizeStr = extractSizeRange(p.variants);
              const isSelected = p.name === value;

              return (
                <button
                  key={p.id}
                  type="button"
                  className={`w-full text-left px-3 py-2 text-xs hover:bg-accent flex items-center justify-between transition-colors ${
                    isSelected ? "bg-primary/10 font-semibold" : ""
                  }`}
                  onClick={() => {
                    onSelectProduct(p);
                    setSearchTerm(p.name);
                    setOpen(false);
                  }}
                >
                  <div>
                    <p className="font-medium text-foreground flex items-center gap-1.5">
                      {p.name}
                      {isSelected && <Check className="h-3 w-3 text-primary" />}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {p.productCode} {p.designNumber ? `• Design ${p.designNumber}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-primary">{formatINR(Number(p.sellingPrice) || 0)}</p>
                    {sizeStr && (
                      <span className="text-[10px] bg-muted px-1.5 py-0.5 rounded font-mono">
                        Size: {sizeStr}
                      </span>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
