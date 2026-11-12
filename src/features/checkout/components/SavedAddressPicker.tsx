import { Check, Plus } from "lucide-react";
import type { CheckoutAddress } from "../types";

export type SavedAddressPickerProps = {
  addresses: CheckoutAddress[];
  /** the picked address id, or "new" */
  selected: number | "new";
  onSelect: (choice: number | "new") => void;
};

/**
 * Logged in with saved addresses (ACCOUNT.md section 7): one button per address; a click fills
 * the form. The server still recalculates delivery from the district and area. Presentational.
 */
export function SavedAddressPicker({ addresses, selected, onSelect }: SavedAddressPickerProps) {
  const base = "flex min-h-14 min-w-0 flex-col items-start justify-center rounded-md border px-3 py-2 text-left";
  return (
    <div role="radiogroup" aria-label="Saved addresses" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {addresses.map((a) => {
        const on = selected === a.id;
        return (
          <button key={a.id} type="button" role="radio" aria-checked={on} onClick={() => onSelect(a.id)}
            className={`${base} ${on ? "border-primary bg-success-subtle" : "border-border hover:bg-bg-subtle"}`}>
            <span className="flex w-full items-center gap-1 font-semibold">
              <span className="truncate">{a.label}</span>
              {on ? <Check size={16} aria-hidden className="shrink-0 text-accent-text" /> : null}
            </span>
            <span className="w-full truncate text-xs text-text-muted">{a.areaName}, {a.districtName}</span>
          </button>
        );
      })}
      <button type="button" role="radio" aria-checked={selected === "new"} onClick={() => onSelect("new")}
        className={`${base} ${selected === "new" ? "border-primary bg-success-subtle" : "border-border hover:bg-bg-subtle"}`}>
        <span className="flex items-center gap-1 font-semibold"><Plus size={16} aria-hidden /> New address</span>
      </button>
    </div>
  );
}
