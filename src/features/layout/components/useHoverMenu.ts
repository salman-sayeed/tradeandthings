"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const OPEN_DELAY_MS = 120;
const CLOSE_DELAY_MS = 200;

/**
 * Menus that open on hover (with intent delays, so a diagonal move does not flicker) and on
 * click or tap; close on Esc (focus back to the trigger) and on a click outside (NAVBAR.md section 3).
 */
export function useHoverMenu<Root extends HTMLElement, Trigger extends HTMLElement = HTMLButtonElement>() {
  const [open, setOpen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const rootRef = useRef<Root>(null);
  const triggerRef = useRef<Trigger>(null);

  const schedule = useCallback((next: boolean, delay: number) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setOpen(next), delay);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  useEffect(() => () => clearTimeout(timer.current), []);

  return {
    open,
    setOpen,
    rootRef,
    triggerRef,
    /** Spread on the element that wraps trigger and panel */
    hoverProps: {
      onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && schedule(true, OPEN_DELAY_MS),
      onPointerLeave: (e: React.PointerEvent) => e.pointerType === "mouse" && schedule(false, CLOSE_DELAY_MS),
    },
    close: () => {
      clearTimeout(timer.current);
      setOpen(false);
    },
  };
}
