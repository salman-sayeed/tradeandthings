"use client";

import { useState } from "react";
import { SizeChartDialog } from "./SizeChartDialog";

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
      <SizeChartDialog open={open} onClose={() => setOpen(false)} src={src} alt={alt} />
    </>
  );
}
