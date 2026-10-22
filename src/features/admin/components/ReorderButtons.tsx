"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { useEffect, useRef } from "react";
import { iconButtonClass } from "./classes";
import type { FormAction } from "./RowActionButton";
import { useToast } from "./Toaster";
import { useActionForm } from "./useActionForm";

type Props = { move: FormAction; field: string; id: string | number; name: string; isFirst: boolean; isLast: boolean };

/**
 * Up and down for lists whose order shows in the shop (ADMIN-UI.md 3.3). Each press posts
 * { id, direction }; the server swaps sort_order with the neighbour. Focus follows the row.
 */
export function ReorderButtons({ move, field, id, name, isFirst, isLast }: Props) {
  const pressed = useRef<"up" | "down" | null>(null);
  const toast = useToast();
  const { state, pending, formRef, onSubmit } = useActionForm(move, { error: null }, {
    reset: false,
    onSaved: () => {
      // After the refresh the row sits one place up or down: put focus on the same button there.
      const direction = pressed.current;
      // The table and the phone cards both hold the buttons: focus the visible one.
      requestAnimationFrame(() =>
        [...document.querySelectorAll<HTMLButtonElement>(`[data-move="${id}-${direction}"]:not(:disabled)`)]
          .find((b) => b.offsetParent !== null)?.focus(),
      );
    },
  });
  useEffect(() => {
    if (state.error) toast?.({ tone: "danger", text: state.error });
  }, [state, toast]);
  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex items-center">
      <input type="hidden" name={field} value={id} />
      <button type="submit" name="direction" value="up" data-move={`${id}-up`} disabled={isFirst || pending}
        onClick={() => (pressed.current = "up")} aria-label={`Move ${name} up`} className={iconButtonClass}>
        <ArrowUp aria-hidden size={18} />
      </button>
      <button type="submit" name="direction" value="down" data-move={`${id}-down`} disabled={isLast || pending}
        onClick={() => (pressed.current = "down")} aria-label={`Move ${name} down`} className={iconButtonClass}>
        <ArrowDown aria-hidden size={18} />
      </button>
    </form>
  );
}
