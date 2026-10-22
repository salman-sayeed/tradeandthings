"use client";

import { SlidersHorizontal } from "lucide-react";
import { useId, useState } from "react";
import { buttonClass } from "./classes";

type Props = { active: number; children: React.ReactNode };

/** Below 768 px the Toolbar's filters fold behind a "Filters (2)" button; always open from 768 px. */
export function FiltersToggle({ active, children }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className={`${buttonClass} md:hidden`}>
        <SlidersHorizontal aria-hidden size={16} />
        Filters{active ? ` (${active})` : ""}
      </button>
      <div id={id} className={`${open ? "flex" : "hidden"} w-full flex-col gap-3 md:flex md:w-auto md:flex-row md:flex-wrap md:items-end`}>
        {children}
      </div>
    </>
  );
}
