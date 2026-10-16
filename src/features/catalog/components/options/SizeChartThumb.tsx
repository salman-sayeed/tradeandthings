"use client";

import { X } from "lucide-react";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";

/** Size chart thumbnail; tapping it opens the chart full size (a thumbnail is unreadable). */
export function SizeChartThumb({ src, alt }: { src: string; alt: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative aspect-[4/5] overflow-hidden rounded-md border border-border"
        aria-label="Open size chart full size"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="size-full object-contain" />
        <span className="absolute inset-x-0 bottom-0 bg-bg/90 py-1 text-xs">Size chart (tap to enlarge)</span>
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Size chart" className="m-auto h-fit max-h-[95dvh] w-[95vw] max-w-[1200px] rounded-md">
        <div className="flex justify-end">
          <button type="button" onClick={() => setOpen(false)} aria-label="Close size chart" className="flex min-h-11 min-w-11 items-center justify-center">
            <X aria-hidden size={22} />
          </button>
        </div>
        <div className="overflow-auto px-2 pb-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={src} alt={alt} className="mx-auto h-auto max-w-full" />
        </div>
      </Dialog>
    </>
  );
}
