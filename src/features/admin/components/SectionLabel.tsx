"use client";

import { ChevronRight } from "lucide-react";
import { usePathname } from "next/navigation";
import { sectionFor } from "../nav";

/** "Catalog › Products" in the top bar; only the page label on phones (ADMIN-UI.md 2.3). */
export function SectionLabel() {
  const section = sectionFor(usePathname());
  if (!section) return <span className="flex-1" />;
  return (
    <p className="flex min-w-0 flex-1 items-center gap-1 text-sm">
      <span className="hidden text-text-muted sm:inline">{section.group}</span>
      <ChevronRight aria-hidden size={16} className="hidden shrink-0 text-text-muted sm:inline" />
      <span className="truncate font-semibold">{section.label}</span>
    </p>
  );
}
