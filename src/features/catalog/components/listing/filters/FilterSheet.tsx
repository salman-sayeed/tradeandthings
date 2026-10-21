"use client";

import { X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { clearFilters, type ListingParams } from "../../../listing-params";
import type { ListingData, OptionGroup } from "../../../types";
import { FilterSidebar } from "./FilterSidebar";

type FilterSheetProps = {
  open: boolean;
  onClose: () => void;
  data: ListingData;
  sizeGroup: OptionGroup | null;
  params: ListingParams;
  onApply: (params: ListingParams) => void;
};

/**
 * Mobile filters: bottom sheet with the sidebar's groups. Changes stay in a draft until Apply
 * (one fetch, not one per tap). Dialog gives the focus trap, Esc and focus return (section 8).
 */
export function FilterSheet({ open, onClose, data, sizeGroup, params, onApply }: FilterSheetProps) {
  const titleId = useId();
  const [draft, setDraft] = useState(params);
  useEffect(() => {
    if (open) setDraft(params);
  }, [open, params]);

  return (
    <Dialog open={open} onClose={onClose} labelledBy={titleId} className="mb-0 mt-auto max-h-[90dvh]! w-full rounded-t-lg">
      <div className="flex items-center justify-between border-b border-border px-4">
        <h2 id={titleId} className="text-lg font-semibold">Filters</h2>
        <button type="button" onClick={onClose} aria-label="Close filters" className="flex min-h-11 min-w-11 items-center justify-center">
          <X aria-hidden size={22} />
        </button>
      </div>
      {/* Bounded here: the dialog's height is not, so the header and Apply always stay on screen */}
      <div className="max-h-[calc(90dvh-8rem-env(safe-area-inset-bottom))] overflow-y-auto px-4">
        <FilterSidebar
          data={data}
          sizeGroup={sizeGroup}
          params={draft}
          onChange={setDraft}
          onClearAll={() => setDraft(clearFilters(draft))}
          showHeading={false}
        />
      </div>
      <div className="grid grid-cols-2 gap-3 border-t border-border p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">
        <button
          type="button"
          onClick={() => setDraft({ ...clearFilters(draft), q: draft.q })}
          className="min-h-11 rounded-md border border-text px-3 text-sm font-semibold hover:bg-bg-subtle"
        >
          Clear all
        </button>
        <button
          type="button"
          onClick={() => {
            onApply(draft);
            onClose();
          }}
          className="min-h-11 rounded-md bg-accent px-3 text-sm font-semibold text-on-accent hover:bg-primary"
        >
          Apply
        </button>
      </div>
    </Dialog>
  );
}
