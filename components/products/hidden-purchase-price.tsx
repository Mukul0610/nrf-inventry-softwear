"use client";

import { useState } from "react";
import { formatINR } from "@/lib/format";

interface HiddenPurchasePriceProps {
  value: number;
}

export function HiddenPurchasePrice({ value }: HiddenPurchasePriceProps) {
  const [revealed, setRevealed] = useState(false);

  return (
    <button
      type="button"
      onDoubleClick={() => setRevealed(true)}
      className="block cursor-pointer text-left text-lg font-bold"
      aria-label={revealed ? `Purchase price ${formatINR(value)}` : "Purchase price hidden; double-click to reveal"}
      title="Double-click to reveal"
    >
      {revealed ? formatINR(value) : "******"}
    </button>
  );
}
