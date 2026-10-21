"use client";

import { ChevronDown } from "lucide-react";
import { useId, useState } from "react";

type FilterGroupProps = {
  title: string;
  /** Shows the group's Clear link */
  active: boolean;
  onClear: () => void;
  children: React.ReactNode;
};

/** Collapsible filter group (open by default) with its own Clear link. Content is a fieldset. */
export function FilterGroup({ title, active, onClear, children }: FilterGroupProps) {
  const [open, setOpen] = useState(true);
  const contentId = useId();
  return (
    <section className="border-b border-border py-3">
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={contentId}
          onClick={() => setOpen(!open)}
          className="flex min-h-11 flex-1 items-center gap-2 text-left text-sm font-semibold"
        >
          <ChevronDown aria-hidden size={16} className={`shrink-0 motion-safe:transition-transform ${open ? "" : "-rotate-90"}`} />
          {title}
        </button>
        {active ? (
          <button type="button" onClick={onClear} className="min-h-11 px-1 text-sm text-accent-text underline hover:text-primary">
            Clear<span className="sr-only"> {title}</span>
          </button>
        ) : null}
      </div>
      <fieldset id={contentId} hidden={!open} className="pb-1">
        <legend className="sr-only">{title}</legend>
        {children}
      </fieldset>
    </section>
  );
}
