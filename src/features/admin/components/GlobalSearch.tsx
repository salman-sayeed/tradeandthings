"use client";

import { Search, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { iconButtonClass, inputClass } from "./classes";

/**
 * The top bar's search (ADMIN-UI.md 3.9): orders, phones, products and SKUs. A plain GET form to
 * /admin/search. "/" or Ctrl/Cmd+K focuses it; on phones a button opens it over the bar.
 */
export function GlobalSearch() {
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  // Bumped on every request to focus, so the effect runs after the field is shown.
  const [focusRequest, setFocusRequest] = useState(0);
  const current = useSearchParams().get("q") ?? "";

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const typing = event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable=true]");
      const shortcut = (event.key === "k" && (event.metaKey || event.ctrlKey)) || (event.key === "/" && !typing);
      if (!shortcut || document.querySelector("dialog[open]")) return;
      event.preventDefault();
      setOpen(true);
      setFocusRequest((n) => n + 1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (focusRequest) input.current?.focus();
  }, [focusRequest]);

  return (
    <>
      <button type="button" onClick={() => { setOpen(true); setFocusRequest((n) => n + 1); }}
        aria-label="Search" className={`${iconButtonClass} md:hidden`}>
        <Search aria-hidden size={20} />
      </button>
      <form method="get" action="/admin/search" role="search"
        className={`${open ? "absolute inset-x-0 top-0 z-10 flex h-full items-center gap-1 bg-bg px-2" : "hidden"} md:static md:flex md:w-full md:max-w-sm md:px-0`}>
        <label className="relative flex-1">
          <span className="sr-only">Search orders, phones, products and SKUs</span>
          <Search aria-hidden size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input ref={input} name="q" type="search" defaultValue={current} maxLength={60} required
            placeholder="Search orders, phones, products, SKUs" onBlur={(e) => !e.currentTarget.value && setOpen(false)}
            className={`${inputClass} bg-bg-subtle pl-10 md:pr-10`} />
          <kbd aria-hidden className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-sm border border-border px-1.5 text-xs text-text-muted md:inline">/</kbd>
        </label>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close search" className={`${iconButtonClass} md:hidden`}>
          <X aria-hidden size={20} />
        </button>
      </form>
    </>
  );
}
