"use client";

import { Check } from "lucide-react";
import type { VariantOption } from "../../types";

type VariantSelectorProps = {
  variants: VariantOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  loading: boolean;
  /** id of the visible "Size" label */
  labelledBy: string;
  /** number of skeleton buttons while loading */
  skeletonCount?: number;
};

/** Size buttons as a radio group. Sold out: crossed out and disabled. Presentational. */
export function VariantSelector({ variants, selectedId, onSelect, loading, labelledBy, skeletonCount = 5 }: VariantSelectorProps) {
  if (loading) {
    return (
      <div className="flex flex-wrap gap-2" aria-busy="true" aria-label="Loading sizes">
        {Array.from({ length: skeletonCount }, (_, i) => (
          <span key={i} className="h-11 w-14 rounded-md bg-bg-subtle" />
        ))}
      </div>
    );
  }
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="flex flex-wrap gap-2">
      {variants.map((v) => {
        const soldOut = v.stock <= 0;
        const checked = v.id === selectedId;
        return (
          <button
            key={v.id}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-disabled={soldOut}
            disabled={soldOut}
            onClick={() => onSelect(v.id)}
            className={`relative flex h-11 min-w-14 items-center justify-center gap-1 rounded-md border px-3 text-sm ${
              checked ? "border-text bg-accent text-on-accent" : "border-border"
            } ${soldOut ? "cursor-not-allowed text-text-muted line-through" : "hover:border-text"}`}
          >
            {checked ? <Check aria-hidden size={14} /> : null}
            {v.sizeLabel}
            {soldOut ? <span className="sr-only"> (sold out)</span> : null}
          </button>
        );
      })}
    </div>
  );
}
