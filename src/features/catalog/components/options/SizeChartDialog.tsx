"use client";

import { X } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";

type SizeChartDialogProps = { open: boolean; onClose: () => void; src: string; alt: string };

/** The size chart full size, shared by the size popup and the product page */
export function SizeChartDialog({ open, onClose, src, alt }: SizeChartDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} label="Size chart" className="m-auto h-fit max-h-[95dvh] w-[95vw] max-w-[1200px] rounded-md">
      <div className="flex justify-end">
        <button type="button" onClick={onClose} aria-label="Close size chart" className="flex min-h-11 min-w-11 items-center justify-center">
          <X aria-hidden size={22} />
        </button>
      </div>
      <div className="overflow-auto px-2 pb-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={alt} className="mx-auto h-auto max-w-full" />
      </div>
    </Dialog>
  );
}
