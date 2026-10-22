"use client";

import { Search } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { buttonClass, inputClass } from "./classes";

type Props = { /** The checkboxes' name inside the same form */ name: string; placeholder: string; noun: string };

/**
 * Above a long list of checkboxes (Dhaka thanas): a search that hides the others, Select all and
 * Clear for the ones shown, and "18 of 50 ticked". Labels carry data-filter-text.
 */
export function CheckboxFilter({ name, placeholder, noun }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState("");
  const [ticked, setTicked] = useState({ on: 0, all: 0 });
  const boxes = () => [...(root.current?.closest("form")?.querySelectorAll<HTMLInputElement>(`input[type=checkbox][name="${name}"]`) ?? [])];

  useEffect(() => {
    const form = root.current?.closest("form");
    const update = () => {
      const all = boxes();
      const on = all.filter((b) => b.checked).length;
      setTicked((prev) => (prev.on === on && prev.all === all.length ? prev : { on, all: all.length }));
    };
    update();
    form?.addEventListener("change", update);
    // Discard resets the form without change events.
    form?.addEventListener("reset", () => setTimeout(update));
    return () => form?.removeEventListener("change", update);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reads the DOM; the list never changes while shown
  }, []);
  useEffect(() => {
    for (const box of boxes()) {
      const label = box.closest<HTMLElement>("[data-filter-text]");
      if (label) label.hidden = !!query && !label.dataset.filterText!.includes(query.toLowerCase());
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs when the search changes
  }, [query]);

  const setShown = (checked: boolean) => {
    for (const box of boxes()) if (!box.closest<HTMLElement>("[data-filter-text]")?.hidden && box.checked !== checked) {
      box.checked = checked;
      box.dispatchEvent(new Event("change", { bubbles: true }));
    }
  };

  return (
    <div ref={root} className="flex flex-wrap items-center gap-2">
      <label className="relative min-w-0 flex-1 basis-56">
        <span className="sr-only">{placeholder}</span>
        <Search aria-hidden size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={placeholder} className={`${inputClass} pl-10`} />
      </label>
      <button type="button" onClick={() => setShown(true)} className={buttonClass}>Select all</button>
      <button type="button" onClick={() => setShown(false)} className={buttonClass}>Clear</button>
      <p role="status" className="w-full text-sm text-text-muted">{ticked.on} of {ticked.all} {noun} ticked</p>
    </div>
  );
}
