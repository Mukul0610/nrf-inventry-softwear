"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Search, IndianRupee } from "lucide-react";
import { searchCustomers } from "@/server/actions/customers";
import { receivePayment } from "@/server/actions/payments";
import { formatINR, toNumber } from "@/lib/format";
import { PAYMENT_METHODS } from "@/lib/constants";
import { toast } from "sonner";

interface CustomerResult {
  id: string;
  name: string;
  businessName: string | null;
  phone: string | null;
  currentBalance: unknown;
}

export default function PaymentsPage() {
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CustomerResult[]>([]);
  const [customer, setCustomer] = useState<CustomerResult | null>(null);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!query || query.length < 2 || customer) return;
    const timer = setTimeout(async () => {
      const res = await searchCustomers(query);
      setResults(res as unknown as CustomerResult[]);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, customer]);

  async function handleSubmit() {
    if (!customer) { toast.error("Select a customer"); return; }
    if (!amount || parseFloat(amount) <= 0) { toast.error("Enter a valid amount"); return; }

    setLoading(true);
    try {
      const result = await receivePayment({
        customerId: customer.id,
        amount: parseFloat(amount),
        paymentMethod: method,
        referenceNumber: reference || undefined,
        notes: notes || undefined,
        date: new Date(),
      });

      if (result.success) {
        toast.success(`Payment of ${formatINR(parseFloat(amount))} received from ${customer.name}`);
        setCustomer(null);
        setAmount("");
        setReference("");
        setNotes("");
        setQuery("");
      } else {
        toast.error(result.error || "Failed to record payment");
      }
    } catch (error) {
      toast.error("Failed to record payment");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4 max-w-xl">
      <h1 className="text-2xl font-bold">Receive Payment</h1>

      <Card>
        <CardHeader><CardTitle className="text-base">Customer</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {customer ? (
            <div className="flex items-center justify-between bg-accent rounded-lg p-3">
              <div>
                <p className="font-medium">{customer.name}</p>
                <p className="text-sm text-orange-600 font-medium">
                  Outstanding: {formatINR(toNumber(customer.currentBalance as number))}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setCustomer(null)}>Change</Button>
            </div>
          ) : (
            <>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Search customer..." value={query} onChange={(e) => setQuery(e.target.value)} className="pl-9" />
              </div>
              {results.length > 0 && (
                <div className="border rounded-lg divide-y max-h-40 overflow-y-auto">
                  {results.map((c) => (
                    <button key={c.id} className="w-full text-left px-3 py-2 hover:bg-accent text-sm" onClick={() => { setCustomer(c); setResults([]); setQuery(""); }}>
                      <p className="font-medium">{c.name}</p>
                      <p className="text-xs text-orange-600">Outstanding: {formatINR(toNumber(c.currentBalance as number))}</p>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="text-base">Payment Details</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Amount (₹)</Label>
            <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Enter amount" />
          </div>
          <div className="space-y-2">
            <Label>Payment Method</Label>
            <select value={method} onChange={(e) => setMethod(e.target.value)} className="w-full border rounded-md px-3 py-2 text-sm bg-white">
              {PAYMENT_METHODS.filter((m) => m.value !== "CREDIT").map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label>Reference Number</Label>
            <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="UPI ID, cheque no., etc." />
          </div>
          <div className="space-y-2">
            <Label>Notes</Label>
            <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional notes" />
          </div>
          <Button onClick={handleSubmit} disabled={loading || !customer} className="w-full" size="lg">
            {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <IndianRupee className="mr-2 h-4 w-4" />}
            Record Payment
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
