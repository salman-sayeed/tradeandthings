"use client";

import { useEffect, useId, useRef, useState } from "react";

type Props = {
  /** What the button shows (an icon, a name) */
  trigger: React.ReactNode;
  /** Accessible name when the trigger has no text */
  label?: string;
  triggerClassName?: string;
  align?: "start" | "end";
  children: React.ReactNode;
};

/**
 * A small dropdown (staff menu, row "More" menus). Closes on Esc, an outside click, or a link
 * tap. The panel stays mounted while closed, so a form inside it (with its confirm dialog)
 * keeps working after the menu closes.
 */
export function MenuButton({ trigger, label, triggerClassName = "", align = "end", children }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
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
        id={panelId}
        hidden={!open}
        onClick={(event) => {
          const target = event.target as HTMLElement;
          // A link or a plain button closes the menu; a submit opens its own confirm first.
          if (target.closest("a") || target.closest("button[data-close-menu]")) setOpen(false);
        }}
        className={`absolute top-full z-[var(--z-dropdown)] mt-1 min-w-56 rounded-md border border-border bg-bg py-1 shadow-popover ${
          align === "end" ? "right-0" : "left-0"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
