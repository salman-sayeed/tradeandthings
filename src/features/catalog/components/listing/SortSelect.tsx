"use client";

import { useId } from "react";
import type { SortKey } from "../../schemas";

const OPTIONS: { value: SortKey; label: string }[] = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "name_asc", label: "Name: A to Z" },
  { value: "name_desc", label: "Name: Z to A" },
  { value: "popular", label: "Most popular" },
];

type SortSelectProps = { value: SortKey; onChange: (value: SortKey) => void; compact?: boolean };

/** Native select on every device, with a visible "Sort by" label (sections 5 and 13) */
export function SortSelect({ value, onChange, compact = false }: SortSelectProps) {
  const id = useId();
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label htmlFor={id} className={`shrink-0 text-sm ${compact ? "sr-only" : "text-text-muted"}`}>
        Sort by
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as SortKey)}
        className="min-h-11 min-w-0 rounded-md border border-border bg-bg px-2 text-sm outline-none transition-colors hover:border-accent focus:border-accent focus:ring-1 focus:ring-inset focus:ring-accent"
      >
        {OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {compact && o.value === value ? `Sort: ${o.label}` : o.label}
          </option>
        ))}
      </select>
    </div>
  );
}
