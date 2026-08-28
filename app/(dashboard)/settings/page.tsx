"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Switch } from "@/components/ui/switch";
import { INDIAN_STATES } from "@/lib/constants";
import { toast } from "sonner";

export default function SettingsPage() {
  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold">Settings</h1>

      {/* Business Settings */}
      <Card>
        <CardHeader><CardTitle className="text-base">Business Information</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Business Name</Label>
              <Input placeholder="New Rai Footwear" />
            </div>
            <div className="space-y-2">
              <Label>Phone</Label>
              <Input placeholder="Phone number" />
            </div>
            <div className="space-y-2">
              <Label>WhatsApp</Label>
              <Input placeholder="WhatsApp number" />
            </div>
            <div className="space-y-2">
              <Label>GSTIN</Label>
              <Input placeholder="GST number" />
            </div>
            <div className="space-y-2 sm:col-span-2">
              <Label>Address</Label>
              <Input placeholder="Business address" />
            </div>
            <div className="space-y-2">
              <Label>City</Label>
              <Input placeholder="City" />
            </div>
            <div className="space-y-2">
              <Label>State</Label>
              <select className="w-full border rounded-md px-3 py-2 text-sm bg-white">
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
          <Button onClick={() => toast.success("Settings saved")}>Save Business Info</Button>
        </CardContent>
      </Card>

      {/* Invoice Settings */}
      <Card>
        <CardHeader><CardTitle className="text-base">Invoice Settings</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Invoice Prefix</Label>
              <Input defaultValue="INV" />
            </div>
            <div className="space-y-2">
              <Label>Starting Number</Label>
              <Input type="number" defaultValue="1" min="1" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Invoice Footer</Label>
            <Input defaultValue="Thank you for your business!" />
          </div>
          <div className="flex items-center gap-3">
            <Switch defaultChecked id="gst-enabled" />
            <Label htmlFor="gst-enabled">GST Enabled</Label>
          </div>
          <Button onClick={() => toast.success("Invoice settings saved")}>Save Invoice Settings</Button>
        </CardContent>
      </Card>

      {/* Inventory Settings */}
      <Card>
        <CardHeader><CardTitle className="text-base">Inventory Settings</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-3">
            <Switch id="negative-stock" />
            <Label htmlFor="negative-stock">Allow Negative Stock</Label>
          </div>
          <div className="space-y-2">
            <Label>Default Low Stock Threshold</Label>
            <Input type="number" defaultValue="10" min="0" />
          </div>
          <div className="space-y-2">
            <Label>Costing Method</Label>
            <select className="w-full border rounded-md px-3 py-2 text-sm bg-white">
              <option value="WEIGHTED_AVERAGE">Weighted Average</option>
              <option value="FIFO">FIFO</option>
            </select>
          </div>
          <Button onClick={() => toast.success("Inventory settings saved")}>Save Inventory Settings</Button>
        </CardContent>
      </Card>
    </div>
  );
}
