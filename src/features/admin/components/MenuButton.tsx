"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

type Props = {
  /** What the button shows (an icon, a name) */
  trigger: React.ReactNode;
  /** Accessible name when the trigger has no text */
  label?: string;
  triggerClassName?: string;
  align?: "start" | "end";
  children: React.ReactNode;
};

const GAP_PX = 4; // between the button and the panel
const EDGE_PX = 8; // kept free at the viewport edges

/**
 * A small dropdown (staff menu, row "More" menus). Closes on Esc, an outside click, a link tap,
 * a scroll or a resize. The panel is position fixed at the button, so a card with
 * overflow-hidden (DataList) cannot clip it; it opens upward when there is no room below and
 * stays inside the viewport. It stays mounted while closed, so a form inside it (with its
 * confirm dialog) keeps working after the menu closes.
 */
export function MenuButton({ trigger, label, triggerClassName = "", align = "end", children }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();

  // Before paint, so the panel never shows in the wrong place.
  useLayoutEffect(() => {
    const el = panel.current;
    const anchor = button.current;
    if (!open || !el || !anchor) return;
    const b = anchor.getBoundingClientRect();
    const viewW = document.documentElement.clientWidth;
    const viewH = window.innerHeight;
    const { offsetWidth: w, offsetHeight: h } = el;
    const roomBelow = viewH - b.bottom - GAP_PX - EDGE_PX;
    const roomAbove = b.top - GAP_PX - EDGE_PX;
    let top = roomBelow < h && roomAbove > roomBelow ? b.top - GAP_PX - h : b.bottom + GAP_PX;
    top = Math.max(EDGE_PX, Math.min(top, viewH - h - EDGE_PX));
    let left = align === "end" ? b.right - w : b.left;
    left = Math.max(EDGE_PX, Math.min(left, viewW - w - EDGE_PX));
    el.style.top = `${top}px`;
    el.style.left = `${left}px`;
  }, [open, align]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      close();
      button.current?.focus();
    };
    const onScroll = (event: Event) => {
      if (!panel.current?.contains(event.target as Node)) close(); // the page moved, not the panel
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", close);
    };
  }, [open]);

  return (
    <div ref={root}>
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      <div
        ref={panel}
        id={panelId}
        hidden={!open}
        onClick={(event) => {
          const target = event.target as HTMLElement;
          // A link or a plain button closes the menu; a submit opens its own confirm first.
          if (target.closest("a") || target.closest("button[data-close-menu]")) setOpen(false);
        }}
        className="fixed z-[var(--z-dropdown)] max-h-[calc(100dvh-16px)] min-w-56 overflow-y-auto rounded-md border border-border bg-bg py-1 shadow-popover"
      >
        {children}
      </div>
    </div>
  );
}
