"use client";

import { X } from "lucide-react";
import { SearchForm } from "../SearchForm";

/** Full-width search under the mobile header, input focused. Close button and Esc dismiss it. */
export function MobileSearchBar({ onClose }: { onClose: () => void }) {
  return (
    <div
      className="container-page flex items-center gap-2 border-t border-border bg-bg py-2 text-text"
      onKeyDown={(event) => event.key === "Escape" && onClose()}
    >
      <SearchForm autoFocus onSubmitted={onClose} className="flex-1" />
      <button type="button" onClick={onClose} aria-label="Close search" className="flex min-h-11 min-w-11 items-center justify-center">
        <X aria-hidden size={22} />
      </button>
    </div>
  );
}
