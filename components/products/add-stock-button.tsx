"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { PlusCircle } from "lucide-react";
import { AddStockModal } from "./add-stock-modal";

interface VariantInfo {
  id: string;
  size: string;
  colour: string;
  sku: string;
  inventory?: {
    currentStock: number;
  } | null;
}

interface ProductInfo {
  id: string;
  name: string;
  productCode?: string | null;
  designNumber?: string | null;
  variants: VariantInfo[];
}

interface AddStockButtonProps {
  product: ProductInfo;
  variant?: "outline" | "default" | "ghost" | "secondary";
  size?: "default" | "sm" | "lg" | "icon";
  showLabel?: boolean;
}

export function AddStockButton({ product, variant = "outline", size = "sm", showLabel = true }: AddStockButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button variant={variant} size={size} onClick={() => setOpen(true)}>
        <PlusCircle className={`h-4 w-4 ${showLabel ? "mr-1" : ""}`} />
        {showLabel && "Add Stock"}
      </Button>

      {open && (
        <AddStockModal product={product} open={open} onOpenChange={setOpen} />
      )}
    </>
  );
}
