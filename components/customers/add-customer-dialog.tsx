"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { INDIAN_STATES } from "@/lib/constants";
import { createCustomer } from "@/server/actions/customers";
import { Loader2, Plus, UserPlus } from "lucide-react";
import { toast } from "sonner";

interface AddCustomerDialogProps {
  defaultOpen?: boolean;
  triggerLabel?: string;
}

const initialForm = {
  name: "",
  businessName: "",
  phone: "",
  whatsapp: "",
  city: "",
  state: "Madhya Pradesh",
  address: "",
  gstin: "",
  openingBalance: "",
  creditLimit: "",
  notes: "",
};

export function AddCustomerDialog({
  defaultOpen = false,
  triggerLabel = "Add Customer",
}: AddCustomerDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(defaultOpen);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState(initialForm);

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen && defaultOpen) {
      router.replace("/customers");
    }
  }

  function updateField(field: keyof typeof initialForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!form.name.trim()) {
      toast.error("Customer name is required");
      return;
    }

    setLoading(true);
    try {
      const result = await createCustomer({
        name: form.name.trim(),
        businessName: form.businessName.trim() || undefined,
        phone: form.phone.trim() || undefined,
        whatsapp: (form.whatsapp.trim() || form.phone.trim()) || undefined,
        city: form.city.trim() || undefined,
        state: form.state || undefined,
        address: form.address.trim() || undefined,
        gstin: form.gstin.trim().toUpperCase() || undefined,
        openingBalance: form.openingBalance ? parseFloat(form.openingBalance) || 0 : 0,
        creditLimit: form.creditLimit ? parseFloat(form.creditLimit) || 0 : 0,
        notes: form.notes.trim() || undefined,
      });

      if (!result.success) {
        toast.error(result.error || "Failed to add customer");
        return;
      }

      toast.success(`Customer "${form.name.trim()}" added successfully!`);
      setForm(initialForm);
      setOpen(false);
      if (defaultOpen) {
        router.replace("/customers");
      }
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to add customer");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="mr-2 h-4 w-4" /> {triggerLabel}
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col p-0">
          <div className="p-5 pb-3 border-b">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
                <UserPlus className="h-5 w-5 text-primary" />
                Add New Customer
              </DialogTitle>
              <DialogDescription>
                Enter customer details below. Only Customer Name is required.
              </DialogDescription>
            </DialogHeader>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="cust-name">Customer Name *</Label>
                  <Input
                    id="cust-name"
                    placeholder="e.g. Rajesh Kumar"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    required
                    autoFocus
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cust-business">Shop / Business Name</Label>
                  <Input
                    id="cust-business"
                    placeholder="e.g. Rajesh Footwear"
                    value={form.businessName}
                    onChange={(e) => updateField("businessName", e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cust-phone">Mobile Number</Label>
                  <Input
                    id="cust-phone"
                    type="tel"
                    maxLength={15}
                    placeholder="e.g. 9876543210"
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cust-whatsapp">WhatsApp Number</Label>
                  <Input
                    id="cust-whatsapp"
                    type="tel"
                    maxLength={15}
                    placeholder="Same as mobile if blank"
                    value={form.whatsapp}
                    onChange={(e) => updateField("whatsapp", e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cust-city">City</Label>
                  <Input
                    id="cust-city"
                    placeholder="e.g. Sagar"
                    value={form.city}
                    onChange={(e) => updateField("city", e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cust-state">State</Label>
                  <select
                    id="cust-state"
                    value={form.state}
                    onChange={(e) => updateField("state", e.target.value)}
                    className="w-full h-9 border rounded-md px-3 py-1.5 text-sm bg-background"
                  >
                    <option value="">Select state</option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="cust-address">Address</Label>
                  <Input
                    id="cust-address"
                    placeholder="Street / Area address"
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cust-opening">Opening Balance (₹)</Label>
                  <Input
                    id="cust-opening"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={form.openingBalance}
                    onChange={(e) => updateField("openingBalance", e.target.value)}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cust-credit">Credit Limit (₹)</Label>
                  <Input
                    id="cust-credit"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={form.creditLimit}
                    onChange={(e) => updateField("creditLimit", e.target.value)}
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="cust-gstin">GSTIN (optional)</Label>
                  <Input
                    id="cust-gstin"
                    maxLength={15}
                    placeholder="15-character GSTIN"
                    value={form.gstin}
                    onChange={(e) => updateField("gstin", e.target.value)}
                    className="uppercase"
                  />
                </div>

                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="cust-notes">Notes (optional)</Label>
                  <Textarea
                    id="cust-notes"
                    rows={2}
                    placeholder="Any additional notes..."
                    value={form.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
                  />
                </div>
              </div>
            </div>

            <DialogFooter className="mx-0 mb-0 p-4 border-t bg-muted/30">
              <Button
                type="button"
                variant="outline"
                onClick={() => handleOpenChange(false)}
                disabled={loading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Customer
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
