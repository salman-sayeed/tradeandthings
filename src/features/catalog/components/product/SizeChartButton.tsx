"use client";

import { Ruler } from "lucide-react";
import { useState } from "react";
import { SizeChartDialog } from "../options/SizeChartDialog";

/** "Size chart" link-style button that opens the chart full size (PRODUCT-PAGE.md section 5) */
export function SizeChartButton({ src, productName }: { src: string; productName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 items-center gap-1.5 self-start text-sm text-accent-text underline hover:text-primary"
      >
        <Ruler aria-hidden size={16} />
        Size chart
      </button>
      <SizeChartDialog open={open} onClose={() => setOpen(false)} src={src} alt={`Size chart for ${productName}`} />
    </>
  );
}
