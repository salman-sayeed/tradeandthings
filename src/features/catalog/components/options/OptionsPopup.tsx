"use client";

import { X } from "lucide-react";
import { useId, useRef } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { formatPrice } from "@/lib/format-price";
import type { VariantOption } from "../../types";
import { SizeChartThumb } from "./SizeChartThumb";
import { useVariantSelection } from "./useVariantSelection";
import { VariantSelector } from "./VariantSelector";

type OptionsPopupProps = {
  open: boolean;
  onClose: () => void;
  productId: string;
  name: string;
  price: number;
  imageSrc: string;
  onBuyNow: (variant: VariantOption) => void;
  onAddToCart: (variant: VariantOption) => void;
};

const SWIPE_CLOSE_PX = 80;

/** "Select Options": bottom sheet on mobile, centered modal from 768 px (PRODUCT-CARD.md 5). */
export function OptionsPopup({ open, onClose, productId, name, price, imageSrc, onBuyNow, onAddToCart }: OptionsPopupProps) {
  const titleId = useId();
  const sizeLabelId = useId();
  const selection = useVariantSelection(productId, open);
  const swipeStart = useRef<number | null>(null);

  const run = (action: (variant: VariantOption) => void) => {
    const variant = selection.requireSelection();
    if (variant) action(variant);
  };
  const shownPrice = selection.selected?.price ?? price;
  const disabled = selection.soldOut || selection.status === "error";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      labelledBy={titleId}
      className="mb-0 mt-auto max-h-[90dvh] w-full rounded-t-lg md:m-auto md:w-[480px] md:rounded-lg"
    >
      <div
        className="flex flex-col items-center pt-2 md:hidden"
        onPointerDown={(e) => (swipeStart.current = e.clientY)}
        onPointerUp={(e) => {
          if (swipeStart.current !== null && e.clientY - swipeStart.current > SWIPE_CLOSE_PX) onClose();
          swipeStart.current = null;
        }}
        style={{ touchAction: "none" }}
      >
        <span aria-hidden className="h-1 w-10 rounded-full bg-border" />
      </div>
      <div className="flex items-center justify-between px-4 pt-2">
        <div>
          <h2 id={titleId} className="text-lg font-semibold">Select Options</h2>
          <p className="text-sm text-price tabular-nums">{formatPrice(shownPrice)}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="flex min-h-11 min-w-11 items-center justify-center">
          <X aria-hidden size={22} />
        </button>
      </div>

      <div className="flex flex-col gap-4 overflow-y-auto p-4">
        <div className={`grid gap-3 ${selection.sizeChartUrl ? "grid-cols-2" : "grid-cols-1"}`}>
          {selection.sizeChartUrl ? <SizeChartThumb src={selection.sizeChartUrl} alt={`Size chart for ${name}`} /> : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageSrc}
            alt={name}
            width={400}
            height={500}
            className={`aspect-[4/5] w-full rounded-md bg-bg-subtle object-cover ${selection.sizeChartUrl ? "" : "mx-auto max-w-60"}`}
          />
        </div>

        <div className="flex flex-col gap-2">
          <p id={sizeLabelId} className="text-sm font-semibold">Size</p>
          {selection.status === "error" ? (
            <p className="text-sm">
              Could not load sizes.{" "}
              <button type="button" onClick={() => void selection.retry()} className="min-h-11 text-accent-text underline">
                Try again
              </button>
            </p>
          ) : (
            <VariantSelector
              variants={selection.variants}
              selectedId={selection.selected?.id ?? null}
              onSelect={selection.select}
              loading={selection.status === "loading"}
              labelledBy={sizeLabelId}
            />
          )}
          {selection.soldOut ? <p className="text-sm font-semibold text-danger">Sold out</p> : null}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={disabled}
            onClick={() => run(onBuyNow)}
            className="min-h-11 rounded-md bg-accent px-3 text-sm font-semibold text-on-accent hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
          >
            Buy now
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => run(onAddToCart)}
            className="min-h-11 rounded-md border border-text px-3 text-sm font-semibold hover:bg-bg-subtle disabled:cursor-not-allowed disabled:opacity-50"
          >
            Add to cart
          </button>
        </div>
        {/* Space reserved so the sheet does not grow when the message appears */}
        <p role="alert" className="min-h-5 text-sm text-danger">{selection.needsSize ? "Please select a size" : ""}</p>
      </div>
    </Dialog>
  );
}
