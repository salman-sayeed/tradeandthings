"use client";

import { useEffect, useRef } from "react";

type DialogProps = {
  open: boolean;
  onClose: () => void;
  /** id of the element that names the dialog (its title) */
  labelledBy?: string;
  /** aria-label when there is no visible title */
  label?: string;
  /** Position and size of the panel: drawer, bottom sheet or centered modal. No padding
   *  here: put it inside the children, so a click on the panel is never read as the backdrop */
  className: string;
  children: React.ReactNode;
};

/**
 * Modal built on the native <dialog>: showModal() makes the rest of the page inert
 * (focus stays inside), Esc closes it, the browser returns focus to the opener.
 * Adds what the element lacks: backdrop click to close and page scroll lock.
 */
export function Dialog({ open, onClose, labelledBy, label, className, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      const previous = document.documentElement.style.overflow;
      document.documentElement.style.overflow = "hidden";
      return () => {
        document.documentElement.style.overflow = previous;
        if (dialog.open) dialog.close();
      };
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-label={label}
      className={`m-0 max-h-none max-w-none bg-bg p-0 text-text ${className}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // A click on the <dialog> itself (not its content) is a click on the backdrop.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex h-full flex-col">{open ? children : null}</div>
    </dialog>
  );
}
